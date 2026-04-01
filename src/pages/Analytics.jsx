// C:\Users\PC\Desktop\DuoLearn\src\pages\Analytics.jsx
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { db } from '../lib/db'
import { useUser } from '../hooks/useUser'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function getDayLabel(dateStr) {
  return DAY_LABELS[new Date(dateStr).getDay()]
}

function formatDate(date) {
  return date.toISOString().split('T')[0]
}

function getLastNDays(n) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (n - 1 - i))
    return formatDate(d)
  })
}

function getISOWeekBounds(weeksAgo = 0) {
  const now = new Date()
  const day = now.getDay() // 0=Sun
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((day + 6) % 7) - weeksAgo * 7)
  monday.setHours(0, 0, 0, 0)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  sunday.setHours(23, 59, 59, 999)
  return { start: monday, end: sunday }
}

function accuracyColor(acc) {
  if (acc >= 80) return 'var(--color-green)'
  if (acc >= 50) return 'var(--color-gold)'
  return 'var(--color-red)'
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionTitle({ children }) {
  return (
    <h2
      style={{
        margin: '0 0 16px',
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: 'var(--color-text-muted)',
      }}
    >
      {children}
    </h2>
  )
}

function StatCard({ emoji, label, value, sub, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: 'var(--color-bg-card)',
        border: '1px solid var(--color-border)',
        borderRadius: '18px',
        padding: '18px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        flex: 1,
        minWidth: 0,
      }}
    >
      <span style={{ fontSize: '20px' }}>{emoji}</span>
      <div
        style={{
          fontSize: '22px',
          fontWeight: 800,
          color: color || 'var(--color-text)',
          letterSpacing: '-0.02em',
          lineHeight: 1,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
        {label}
      </div>
      {sub && (
        <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{sub}</div>
      )}
    </motion.div>
  )
}

function CircularProgress({ pct, color, size = 64, strokeWidth = 6 }) {
  const r = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * r
  const offset = circumference * (1 - pct / 100)

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--color-bg-elevated)"
        strokeWidth={strokeWidth}
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1, ease: 'easeOut' }}
      />
    </svg>
  )
}

function ProgressBar({ value, max, color, label, sublabel }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text)' }}>
          {label}
        </span>
        <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>{sublabel}</span>
      </div>
      <div
        style={{
          height: '8px',
          background: 'var(--color-bg-elevated)',
          borderRadius: '8px',
          overflow: 'hidden',
        }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{
            height: '100%',
            background: color,
            borderRadius: '8px',
          }}
        />
      </div>
    </div>
  )
}

function CompareArrow({ current, previous, unit = '' }) {
  if (previous === 0 && current === 0) return null
  const delta = current - previous
  const pct = previous > 0 ? Math.round(Math.abs((delta / previous) * 100)) : 100
  const up = delta >= 0

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        fontSize: '12px',
        fontWeight: 700,
        color: up ? 'var(--color-green)' : 'var(--color-red)',
        background: up ? 'rgba(88,204,2,0.1)' : 'rgba(255,75,75,0.1)',
        borderRadius: '6px',
        padding: '2px 8px',
      }}
    >
      <span>{up ? '↑' : '↓'}</span>
      <span>{pct}%</span>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function Analytics() {
  const { user } = useUser()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState([])
  const [topics, setTopics] = useState([])
  const [lessons, setLessons] = useState([])

  useEffect(() => {
    async function load() {
      try {
        const [p, t, l] = await Promise.all([
          db.progress.toArray(),
          db.topics.toArray(),
          db.lessons.toArray(),
        ])
        setProgress(p)
        setTopics(t)
        setLessons(l)
      } catch (e) {
        console.error('Analytics load error', e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // ── Computed stats ────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const totalXP = user?.xp ?? 0
    const totalLessons = progress.length
    const bestStreak = user?.streak ?? 0

    const totalQ = progress.reduce((sum, p) => {
      const total = (p.mistakes ?? 0) + (p.score ?? 10)
      return sum + total
    }, 0)
    const totalCorrect = progress.reduce((sum, p) => {
      return sum + (p.score ?? 10)
    }, 0)
    const avgAccuracy = totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0

    return { totalXP, totalLessons, bestStreak, avgAccuracy }
  }, [progress, user])

  // ── Accuracy over last 7 days ─────────────────────────────────────────────

  const last7Days = useMemo(() => {
    const days = getLastNDays(7)
    return days.map((date) => {
      const dayProgress = progress.filter(
        (p) => p.completedAt && p.completedAt.startsWith(date)
      )
      if (dayProgress.length === 0) return { date, accuracy: null, label: getDayLabel(date) }
      const totalQ = dayProgress.reduce((s, p) => s + (p.mistakes ?? 0) + (p.score ?? 10), 0)
      const correct = dayProgress.reduce((s, p) => s + (p.score ?? 10), 0)
      const accuracy = totalQ > 0 ? Math.round((correct / totalQ) * 100) : 0
      return { date, accuracy, label: getDayLabel(date) }
    })
  }, [progress])

  const maxAccuracy = 100

  // ── XP per day last 14 days ───────────────────────────────────────────────

  const last14Days = useMemo(() => {
    const days = getLastNDays(14)
    return days.map((date) => {
      const dayXP = progress
        .filter((p) => p.completedAt && p.completedAt.startsWith(date))
        .reduce((sum, p) => sum + (p.xpEarned ?? 0), 0)
      return { date, xp: dayXP, label: getDayLabel(date) }
    })
  }, [progress])

  const maxDayXP = useMemo(
    () => Math.max(...last14Days.map((d) => d.xp), 1),
    [last14Days]
  )

  // ── Topic breakdown ───────────────────────────────────────────────────────

  const topicBreakdown = useMemo(() => {
    return topics.map((topic) => {
      const topicLessons = lessons.filter((l) => l.topicId === topic.id)
      const topicProgress = progress.filter((p) => p.topicId === topic.id)
      const completed = topicProgress.length
      const total = topicLessons.length || 1
      const pct = Math.round((completed / total) * 100)

      const totalQ = topicProgress.reduce((s, p) => s + (p.mistakes ?? 0) + (p.score ?? 10), 0)
      const correct = topicProgress.reduce((s, p) => s + (p.score ?? 10), 0)
      const acc = totalQ > 0 ? Math.round((correct / totalQ) * 100) : 0

      return { topic, completed, total, pct, acc }
    })
  }, [topics, lessons, progress])

  // ── Heatmap: lessons by hour ──────────────────────────────────────────────

  const hourlyData = useMemo(() => {
    const hours = Array(24).fill(0)
    progress.forEach((p) => {
      if (p.completedAt) {
        const h = new Date(p.completedAt).getHours()
        if (h >= 0 && h < 24) hours[h]++
      }
    })
    return hours
  }, [progress])

  const maxHour = useMemo(() => Math.max(...hourlyData, 1), [hourlyData])

  // ── Achievements ─────────────────────────────────────────────────────────

  const achievementThresholds = useMemo(() => {
    const total = stats.totalLessons
    const xp = stats.totalXP
    return [
      {
        label: 'First Steps',
        desc: 'Complete your first lesson',
        value: Math.min(total, 1),
        max: 1,
        color: 'var(--color-green)',
      },
      {
        label: 'Getting Started',
        desc: `${Math.min(total, 10)} / 10 lessons`,
        value: Math.min(total, 10),
        max: 10,
        color: 'var(--color-blue)',
      },
      {
        label: 'Dedicated Learner',
        desc: `${Math.min(total, 50)} / 50 lessons`,
        value: Math.min(total, 50),
        max: 50,
        color: 'var(--color-gold)',
      },
      {
        label: 'XP Hunter',
        desc: `${Math.min(xp, 1000).toLocaleString()} / 1,000 XP`,
        value: Math.min(xp, 1000),
        max: 1000,
        color: 'var(--color-purple)',
      },
      {
        label: 'Scholar',
        desc: `${Math.min(total, 100)} / 100 lessons`,
        value: Math.min(total, 100),
        max: 100,
        color: 'var(--color-gold)',
      },
      {
        label: 'XP Master',
        desc: `${Math.min(xp, 5000).toLocaleString()} / 5,000 XP`,
        value: Math.min(xp, 5000),
        max: 5000,
        color: 'var(--color-purple)',
      },
    ]
  }, [stats])

  // ── Weekly comparison ─────────────────────────────────────────────────────

  const weeklyComparison = useMemo(() => {
    const thisWeek = getISOWeekBounds(0)
    const lastWeek = getISOWeekBounds(1)

    const filter = (bounds) =>
      progress.filter((p) => {
        if (!p.completedAt) return false
        const d = new Date(p.completedAt)
        return d >= bounds.start && d <= bounds.end
      })

    const tw = filter(thisWeek)
    const lw = filter(lastWeek)

    const xp = (arr) => arr.reduce((s, p) => s + (p.xpEarned ?? 0), 0)
    const acc = (arr) => {
      const totalQ = arr.reduce((s, p) => s + (p.mistakes ?? 0) + (p.score ?? 10), 0)
      const correct = arr.reduce((s, p) => s + (p.score ?? 10), 0)
      return totalQ > 0 ? Math.round((correct / totalQ) * 100) : 0
    }

    return {
      thisWeek: { lessons: tw.length, xp: xp(tw), acc: acc(tw) },
      lastWeek: { lessons: lw.length, xp: xp(lw), acc: acc(lw) },
    }
  }, [progress])

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          background: 'var(--color-bg-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            border: '3px solid var(--color-gold)',
            borderTopColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <span style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
          Loading analytics…
        </span>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  const isEmpty = progress.length === 0

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'var(--color-bg-primary)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 40px)',
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          background: 'var(--color-bg-primary)',
          borderBottom: '1px solid var(--color-border)',
          paddingTop: 'env(safe-area-inset-top, 0px)',
        }}
      >
        <div
          style={{
            maxWidth: '720px',
            margin: '0 auto',
            padding: '0 16px',
            height: '60px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(-1)}
            style={{
              minWidth: '44px',
              minHeight: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'none',
              border: 'none',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              borderRadius: '10px',
            }}
          >
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>
          <h1
            style={{
              fontSize: '20px',
              fontWeight: 800,
              color: 'var(--color-text)',
              margin: 0,
              letterSpacing: '-0.02em',
            }}
          >
            📊 Analytics
          </h1>
        </div>
      </div>

      {/* ── Content ── */}
      <div
        style={{
          maxWidth: '720px',
          margin: '0 auto',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '32px',
        }}
      >
        {isEmpty && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '20px',
              padding: '40px 24px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📈</div>
            <div
              style={{
                fontSize: '16px',
                fontWeight: 700,
                color: 'var(--color-text)',
                marginBottom: '8px',
              }}
            >
              No data yet
            </div>
            <div style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
              Complete your first lesson to start seeing your analytics.
            </div>
          </motion.div>
        )}

        {/* ── Section 1: Overview cards ── */}
        <section>
          <SectionTitle>Overview</SectionTitle>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '10px',
            }}
          >
            <StatCard
              emoji="⚡"
              label="Total XP"
              value={stats.totalXP.toLocaleString()}
              color="var(--color-gold)"
            />
            <StatCard
              emoji="📚"
              label="Total Lessons"
              value={stats.totalLessons.toLocaleString()}
              color="var(--color-blue)"
            />
            <StatCard
              emoji="🎯"
              label="Avg Accuracy"
              value={`${stats.avgAccuracy}%`}
              color={accuracyColor(stats.avgAccuracy)}
            />
            <StatCard
              emoji="🔥"
              label="Best Streak"
              value={`${stats.bestStreak}d`}
              color="var(--color-red)"
            />
          </div>
        </section>

        {/* ── Section 2: Accuracy chart (last 7 days) ── */}
        <section>
          <SectionTitle>Accuracy — Last 7 Days</SectionTitle>
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '20px',
              padding: '20px 16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: '6px',
                height: '120px',
              }}
            >
              {last7Days.map((day, i) => {
                const hasData = day.accuracy !== null
                const barH = hasData
                  ? Math.max(6, Math.round((day.accuracy / maxAccuracy) * 100))
                  : 0
                const color = hasData ? accuracyColor(day.accuracy) : 'var(--color-border)'

                return (
                  <div
                    key={day.date}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px',
                      height: '100%',
                      justifyContent: 'flex-end',
                    }}
                  >
                    {hasData && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: color,
                          marginBottom: '2px',
                        }}
                      >
                        {day.accuracy}%
                      </span>
                    )}
                    <div
                      style={{
                        width: '100%',
                        background: 'var(--color-bg-elevated)',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        height: `${Math.max(6, barH)}%`,
                        minHeight: '6px',
                        position: 'relative',
                      }}
                    >
                      {hasData && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: '100%' }}
                          transition={{ duration: 0.6, delay: i * 0.08, ease: 'easeOut' }}
                          style={{
                            width: '100%',
                            background: color,
                            borderRadius: '6px',
                            position: 'absolute',
                            bottom: 0,
                          }}
                        />
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: '10px',
                        color: 'var(--color-text-muted)',
                        fontWeight: 600,
                        marginTop: '4px',
                      }}
                    >
                      {day.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── Section 3: XP per day (last 14 days) ── */}
        <section>
          <SectionTitle>XP Per Day — Last 14 Days</SectionTitle>
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '20px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {last14Days.map((day, i) => {
              const pct = maxDayXP > 0 ? (day.xp / maxDayXP) * 100 : 0
              const isToday = day.date === formatDate(new Date())

              return (
                <div
                  key={day.date}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: isToday ? 700 : 500,
                      color: isToday ? 'var(--color-gold)' : 'var(--color-text-muted)',
                      width: '28px',
                      flexShrink: 0,
                      textAlign: 'right',
                    }}
                  >
                    {day.label}
                  </span>
                  <div
                    style={{
                      flex: 1,
                      height: '22px',
                      background: 'var(--color-bg-elevated)',
                      borderRadius: '6px',
                      overflow: 'hidden',
                      position: 'relative',
                    }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(pct, day.xp > 0 ? 2 : 0)}%` }}
                      transition={{ duration: 0.7, delay: i * 0.04, ease: 'easeOut' }}
                      style={{
                        height: '100%',
                        background: isToday
                          ? 'var(--color-gold)'
                          : 'linear-gradient(90deg, var(--color-blue), var(--color-purple))',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        paddingLeft: '8px',
                        minWidth: day.xp > 0 ? '28px' : 0,
                      }}
                    >
                      {day.xp > 0 && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            color: '#fff',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {day.xp}
                        </span>
                      )}
                    </motion.div>
                  </div>
                  {day.xp === 0 && (
                    <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', width: '24px' }}>
                      —
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* ── Section 4: Topic breakdown ── */}
        {topicBreakdown.length > 0 && (
          <section>
            <SectionTitle>Topic Breakdown</SectionTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {topicBreakdown.map(({ topic, completed, total, pct, acc }) => (
                <motion.div
                  key={topic.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    background: 'var(--color-bg-card)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '18px',
                    padding: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                  }}
                >
                  {/* Circular ring */}
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <CircularProgress
                      pct={pct}
                      color={accuracyColor(acc)}
                      size={64}
                      strokeWidth={6}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'column',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: 800,
                          color: 'var(--color-text)',
                        }}
                      >
                        {pct}%
                      </span>
                    </div>
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '14px',
                        fontWeight: 700,
                        color: 'var(--color-text)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        marginBottom: '6px',
                      }}
                    >
                      {topic.name}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontSize: '12px',
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          Lessons:{' '}
                        </span>
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: 'var(--color-text-secondary)',
                          }}
                        >
                          {completed}/{total}
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                          Accuracy:{' '}
                        </span>
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 700,
                            color: accuracyColor(acc),
                          }}
                        >
                          {acc}%
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* ── Section 5: Time of day heatmap ── */}
        <section>
          <SectionTitle>Activity Heatmap — By Hour</SectionTitle>
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '20px',
              padding: '20px',
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(12, 1fr)',
                gap: '5px',
                marginBottom: '10px',
              }}
            >
              {hourlyData.map((count, hour) => {
                const intensity = maxHour > 0 ? count / maxHour : 0
                const bg =
                  count === 0
                    ? 'var(--color-bg-elevated)'
                    : `rgba(201,168,76,${0.15 + intensity * 0.85})`

                return (
                  <div
                    key={hour}
                    title={`${hour}:00 — ${count} lesson${count !== 1 ? 's' : ''}`}
                    style={{
                      aspectRatio: '1',
                      borderRadius: '6px',
                      background: bg,
                      border: count > 0 ? '1px solid rgba(201,168,76,0.2)' : '1px solid var(--color-border)',
                      cursor: 'default',
                      transition: 'transform 0.15s',
                      position: 'relative',
                    }}
                  >
                    {count > 0 && (
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '9px',
                          fontWeight: 700,
                          color: intensity > 0.5 ? '#000' : 'var(--color-gold)',
                        }}
                      >
                        {count}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            {/* Hour labels row */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(12, 1fr)',
                gap: '5px',
              }}
            >
              {[0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22].map((h) => (
                <div
                  key={h}
                  style={{
                    textAlign: 'center',
                    fontSize: '9px',
                    color: 'var(--color-text-muted)',
                    fontWeight: 600,
                  }}
                >
                  {h}h
                </div>
              ))}
            </div>
            <div
              style={{
                marginTop: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                justifyContent: 'center',
              }}
            >
              <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>Less</span>
              {[0.15, 0.35, 0.55, 0.75, 1.0].map((op) => (
                <div
                  key={op}
                  style={{
                    width: '14px',
                    height: '14px',
                    borderRadius: '3px',
                    background: `rgba(201,168,76,${op})`,
                  }}
                />
              ))}
              <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>More</span>
            </div>
          </div>
        </section>

        {/* ── Section 6: Achievement progress ── */}
        <section>
          <SectionTitle>Achievement Progress</SectionTitle>
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '20px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            {achievementThresholds.map((a) => (
              <ProgressBar
                key={a.label}
                value={a.value}
                max={a.max}
                color={a.color}
                label={a.label}
                sublabel={a.desc}
              />
            ))}
          </div>
        </section>

        {/* ── Section 7: Weekly report card ── */}
        <section>
          <SectionTitle>Weekly Report Card</SectionTitle>
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '20px',
              overflow: 'hidden',
            }}
          >
            {/* Column headers */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr auto',
                padding: '12px 20px',
                background: 'var(--color-bg-elevated)',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-muted)', letterSpacing: '0.08em' }}>
                METRIC
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: 'var(--color-text-muted)',
                  letterSpacing: '0.08em',
                  textAlign: 'center',
                }}
              >
                THIS WEEK
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: 'var(--color-text-muted)',
                  letterSpacing: '0.08em',
                  textAlign: 'center',
                }}
              >
                LAST WEEK
              </span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-muted)', letterSpacing: '0.08em' }}>
                TREND
              </span>
            </div>

            {[
              {
                label: 'XP Earned',
                emoji: '⚡',
                cur: weeklyComparison.thisWeek.xp,
                prev: weeklyComparison.lastWeek.xp,
                fmt: (v) => v.toLocaleString(),
              },
              {
                label: 'Lessons',
                emoji: '📚',
                cur: weeklyComparison.thisWeek.lessons,
                prev: weeklyComparison.lastWeek.lessons,
                fmt: (v) => String(v),
              },
              {
                label: 'Accuracy',
                emoji: '🎯',
                cur: weeklyComparison.thisWeek.acc,
                prev: weeklyComparison.lastWeek.acc,
                fmt: (v) => `${v}%`,
              },
            ].map((row, i) => (
              <div
                key={row.label}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr auto',
                  padding: '16px 20px',
                  borderBottom: i < 2 ? '1px solid var(--color-border)' : 'none',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span style={{ fontSize: '16px' }}>{row.emoji}</span>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--color-text)',
                    }}
                  >
                    {row.label}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '15px',
                    fontWeight: 800,
                    color: 'var(--color-gold)',
                    textAlign: 'center',
                  }}
                >
                  {row.fmt(row.cur)}
                </span>
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: 'var(--color-text-secondary)',
                    textAlign: 'center',
                  }}
                >
                  {row.fmt(row.prev)}
                </span>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <CompareArrow current={row.cur} previous={row.prev} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
