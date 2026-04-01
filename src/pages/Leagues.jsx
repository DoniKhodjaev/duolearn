// C:\Users\PC\Desktop\DuoLearn\src\pages\Leagues.jsx
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { useUser } from '../hooks/useUser'

// ─── League config ────────────────────────────────────────────────────────────

const LEAGUES = [
  {
    id: 'bronze',
    name: 'Bronze',
    emoji: '🥉',
    color: '#CD7F32',
    gradient: 'linear-gradient(135deg, #8B5E3C, #CD7F32)',
    minXP: 0,
    maxXP: 499,
    nextName: 'Silver',
    nextMinXP: 500,
  },
  {
    id: 'silver',
    name: 'Silver',
    emoji: '🥈',
    color: '#A8A9AD',
    gradient: 'linear-gradient(135deg, #6E7177, #C0C0C0)',
    minXP: 500,
    maxXP: 1999,
    nextName: 'Gold',
    nextMinXP: 2000,
  },
  {
    id: 'gold',
    name: 'Gold',
    emoji: '🥇',
    color: '#C9A84C',
    gradient: 'linear-gradient(135deg, #8B6914, #E8C96A)',
    minXP: 2000,
    maxXP: 4999,
    nextName: 'Platinum',
    nextMinXP: 5000,
  },
  {
    id: 'platinum',
    name: 'Platinum',
    emoji: '💎',
    color: '#1CB0F6',
    gradient: 'linear-gradient(135deg, #0A7AB8, #4DC8FF)',
    minXP: 5000,
    maxXP: 14999,
    nextName: 'Diamond',
    nextMinXP: 15000,
  },
  {
    id: 'diamond',
    name: 'Diamond',
    emoji: '👑',
    color: '#CE82FF',
    gradient: 'linear-gradient(135deg, #8A3FBF, #CE82FF)',
    minXP: 15000,
    maxXP: Infinity,
    nextName: null,
    nextMinXP: null,
  },
]

function getLeagueForXP(xp) {
  if (xp >= 15000) return LEAGUES[4]
  if (xp >= 5000) return LEAGUES[3]
  if (xp >= 2000) return LEAGUES[2]
  if (xp >= 500) return LEAGUES[1]
  return LEAGUES[0]
}

// ─── Mock leaderboard generator ───────────────────────────────────────────────

const MOCK_NAMES = [
  'AlphaLex', 'PolyglotPro', 'WordWizard', 'LinguaKing', 'SpeedReader',
  'VocabViper', 'SyntaxSage', 'FluentFox', 'GrammarGuru', 'EchoElite',
  'NovaNative', 'ZenZealot', 'IronLearner', 'PeakPhrase',
]

const MOCK_AVATARS = ['🦁', '🐺', '🦊', '🐉', '🦅', '🐯', '🦄', '🤖', '🐻', '🦋', '🐸', '🦈']

function generateMockPlayers(league, userWeeklyXP, userName, userAvatar) {
  const baseXP = {
    bronze: [320, 285, 260, 240, 210, 190, 170, 145, 120, 80],
    silver: [880, 820, 770, 720, 680, 630, 580, 520, 470, 410],
    gold: [1450, 1380, 1290, 1200, 1110, 1020, 940, 860, 760, 640],
    platinum: [3200, 2950, 2700, 2450, 2200, 1950, 1700, 1450, 1200, 950],
    diamond: [6800, 6200, 5700, 5300, 4900, 4400, 3900, 3400, 2900, 2400],
  }[league.id]

  const players = baseXP.map((xp, i) => ({
    id: `mock_${i}`,
    name: MOCK_NAMES[i % MOCK_NAMES.length],
    avatar: MOCK_AVATARS[i % MOCK_AVATARS.length],
    weeklyXP: xp + Math.floor(Math.random() * 40 - 20),
    isUser: false,
  }))

  // Insert user at appropriate position
  const user = {
    id: 'user',
    name: userName || 'You',
    avatar: userAvatar || '🦁',
    weeklyXP: userWeeklyXP,
    isUser: true,
  }

  players.push(user)
  players.sort((a, b) => b.weeklyXP - a.weeklyXP)

  return players.slice(0, 10)
}

// ─── Get current week ISO string ─────────────────────────────────────────────

function getISOWeek(date = new Date()) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7))
  const week1 = new Date(d.getFullYear(), 0, 4)
  return (
    d.getFullYear() +
    '-W' +
    String(1 + Math.round(((d - week1) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7)).padStart(2, '0')
  )
}

function getWeeklyXP() {
  try {
    const data = JSON.parse(localStorage.getItem('weeklyXP') || 'null')
    const currentWeek = getISOWeek()
    if (data && data.week === currentWeek) return data.xp
    return 0
  } catch {
    return 0
  }
}

function getNextMondayMidnight() {
  const now = new Date()
  const day = now.getDay()
  const daysUntilMonday = day === 0 ? 1 : 8 - day
  const next = new Date(now)
  next.setDate(now.getDate() + daysUntilMonday)
  next.setHours(0, 0, 0, 0)
  return next
}

function formatCountdown(ms) {
  if (ms <= 0) return '0d 0h 0m'
  const days = Math.floor(ms / 86400000)
  const hours = Math.floor((ms % 86400000) / 3600000)
  const mins = Math.floor((ms % 3600000) / 60000)
  if (days > 0) return `${days}d ${hours}h ${mins}m`
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m`
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ShineEffect() {
  return (
    <motion.div
      animate={{ x: ['-100%', '200%'] }}
      transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 3, ease: 'easeInOut' }}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '50%',
        height: '100%',
        background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)',
        pointerEvents: 'none',
      }}
    />
  )
}

function LeagueBadge({ league, size = 'lg' }) {
  const isLg = size === 'lg'
  return (
    <motion.div
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      style={{
        position: 'relative',
        width: isLg ? '120px' : '56px',
        height: isLg ? '120px' : '56px',
        borderRadius: '50%',
        background: league.gradient,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        boxShadow: `0 0 ${isLg ? '40px' : '16px'} ${league.color}55`,
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: isLg ? '52px' : '26px', position: 'relative', zIndex: 1 }}>
        {league.emoji}
      </span>
      <ShineEffect />
    </motion.div>
  )
}

function RankRow({ player, rank, league }) {
  const isPromotion = rank <= 3
  const isDemotion = rank >= 8
  const isUser = player.isUser

  let rowBg = 'transparent'
  if (isUser) rowBg = 'rgba(201,168,76,0.08)'
  else if (isPromotion) rowBg = 'rgba(88,204,2,0.06)'
  else if (isDemotion) rowBg = 'rgba(255,75,75,0.06)'

  let leftBorder = 'transparent'
  if (isUser) leftBorder = 'var(--color-gold)'
  else if (isPromotion) leftBorder = 'var(--color-green)'
  else if (isDemotion) leftBorder = 'var(--color-red)'

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.04 }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 16px',
        borderRadius: '14px',
        background: rowBg,
        borderLeft: `3px solid ${leftBorder}`,
        marginLeft: leftBorder !== 'transparent' ? '0' : '3px',
      }}
    >
      {/* Rank number */}
      <div
        style={{
          width: '32px',
          flexShrink: 0,
          textAlign: 'center',
        }}
      >
        {rank <= 3 ? (
          <span style={{ fontSize: '18px' }}>
            {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
          </span>
        ) : (
          <span
            style={{
              fontSize: '14px',
              fontWeight: 700,
              color: isUser ? 'var(--color-gold)' : 'var(--color-text-muted)',
            }}
          >
            {rank}
          </span>
        )}
      </div>

      {/* Avatar */}
      <div
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          background: isUser
            ? 'rgba(201,168,76,0.2)'
            : 'var(--color-bg-elevated)',
          border: isUser ? '2px solid var(--color-gold)' : '2px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '20px',
          flexShrink: 0,
        }}
      >
        {player.avatar}
      </div>

      {/* Name */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: '14px',
            fontWeight: isUser ? 700 : 500,
            color: isUser ? 'var(--color-gold)' : 'var(--color-text)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {player.name}
          {isUser && (
            <span
              style={{
                marginLeft: '6px',
                fontSize: '10px',
                fontWeight: 700,
                color: '#000',
                background: 'var(--color-gold)',
                borderRadius: '4px',
                padding: '1px 5px',
                letterSpacing: '0.04em',
              }}
            >
              YOU
            </span>
          )}
        </div>
        {isPromotion && !isUser && (
          <div style={{ fontSize: '10px', color: 'var(--color-green)', marginTop: '1px', fontWeight: 600 }}>
            Promoting →
          </div>
        )}
        {isDemotion && !isUser && (
          <div style={{ fontSize: '10px', color: 'var(--color-red)', marginTop: '1px', fontWeight: 600 }}>
            At risk
          </div>
        )}
      </div>

      {/* XP */}
      <div
        style={{
          textAlign: 'right',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            fontSize: '15px',
            fontWeight: 700,
            color: isUser ? 'var(--color-gold)' : 'var(--color-text)',
          }}
        >
          {player.weeklyXP.toLocaleString()}
        </div>
        <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginTop: '1px' }}>
          XP
        </div>
      </div>
    </motion.div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function Leagues() {
  const { user } = useUser()
  const navigate = useNavigate()

  const [countdown, setCountdown] = useState('')
  const [weeklyXP, setWeeklyXP] = useState(0)

  useEffect(() => {
    setWeeklyXP(getWeeklyXP())
  }, [])

  useEffect(() => {
    const tick = () => {
      const target = getNextMondayMidnight()
      const rem = target - Date.now()
      setCountdown(formatCountdown(rem))
    }
    tick()
    const id = setInterval(tick, 60000)
    return () => clearInterval(id)
  }, [])

  const totalXP = user?.xp ?? 0
  const league = getLeagueForXP(totalXP)
  const activeAvatar = localStorage.getItem('activeAvatar') || '🦁'

  const players = generateMockPlayers(league, weeklyXP, user?.name || 'You', activeAvatar)
  const userRank = players.findIndex((p) => p.isUser) + 1

  const xpToNext = league.nextMinXP ? league.nextMinXP - totalXP : 0
  const leagueProgress =
    league.maxXP === Infinity
      ? 100
      : Math.min(100, ((totalXP - league.minXP) / (league.maxXP - league.minXP)) * 100)

  if (!user) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          background: 'var(--color-bg-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '36px',
            height: '36px',
            border: '3px solid var(--color-gold)',
            borderTopColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'var(--color-bg-primary)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 32px)',
      }}
    >
      {/* Header */}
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
            maxWidth: '680px',
            margin: '0 auto',
            padding: '0 16px',
            height: '60px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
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
              🏆 Leagues
            </h1>
          </div>

          {/* Current league badge chip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--color-bg-elevated)',
              border: `1.5px solid ${league.color}`,
              borderRadius: '24px',
              padding: '6px 12px',
              minHeight: '44px',
            }}
          >
            <span style={{ fontSize: '16px' }}>{league.emoji}</span>
            <span
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: league.color,
              }}
            >
              {league.name}
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div
        style={{
          maxWidth: '680px',
          margin: '0 auto',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {/* ── League Hero Card ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'var(--color-bg-card)',
            border: `1.5px solid ${league.color}40`,
            borderRadius: '24px',
            padding: '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '20px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Background glow */}
          <div
            style={{
              position: 'absolute',
              top: '-40px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '200px',
              height: '200px',
              borderRadius: '50%',
              background: `${league.color}15`,
              filter: 'blur(40px)',
              pointerEvents: 'none',
            }}
          />

          <LeagueBadge league={league} size="lg" />

          <div style={{ textAlign: 'center' }}>
            <h2
              style={{
                margin: '0 0 4px',
                fontSize: '22px',
                fontWeight: 800,
                color: league.color,
                letterSpacing: '-0.02em',
              }}
            >
              {league.name} League
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: '14px',
                color: 'var(--color-text-secondary)',
              }}
            >
              Rank #{userRank} this week
            </p>
          </div>

          {/* XP progress to next league */}
          {league.nextName && (
            <div style={{ width: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                  {league.name}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                  {league.nextName}
                </span>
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
                  animate={{ width: `${leagueProgress}%` }}
                  transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
                  style={{
                    height: '100%',
                    background: league.gradient,
                    borderRadius: '8px',
                  }}
                />
              </div>
              <p
                style={{
                  margin: '8px 0 0',
                  fontSize: '13px',
                  color: 'var(--color-text-secondary)',
                  textAlign: 'center',
                }}
              >
                Complete{' '}
                <strong style={{ color: league.color }}>
                  {xpToNext.toLocaleString()} more XP
                </strong>{' '}
                to reach {league.nextName}
              </p>
            </div>
          )}

          {!league.nextName && (
            <p style={{ fontSize: '14px', color: league.color, fontWeight: 700, margin: 0 }}>
              👑 You're at the top — Diamond League!
            </p>
          )}
        </motion.div>

        {/* ── Stats row ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '18px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <span style={{ fontSize: '22px' }}>📅</span>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-gold)' }}>
              {weeklyXP.toLocaleString()}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
              Your XP this week
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '18px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <span style={{ fontSize: '22px' }}>⏳</span>
            <div
              style={{
                fontSize: '17px',
                fontWeight: 800,
                color: 'var(--color-text)',
                letterSpacing: '-0.01em',
              }}
            >
              {countdown}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
              Week ends in
            </div>
          </motion.div>
        </div>

        {/* ── Zone legend ── */}
        <div
          style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(88,204,2,0.08)',
              border: '1px solid rgba(88,204,2,0.25)',
              borderRadius: '10px',
              padding: '8px 12px',
              flex: 1,
              minWidth: '160px',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: 'var(--color-green)',
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: '12px', color: 'var(--color-green)', fontWeight: 600 }}>
              Top 3 — Promote to {league.nextName || 'Top'}!
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(255,75,75,0.08)',
              border: '1px solid rgba(255,75,75,0.25)',
              borderRadius: '10px',
              padding: '8px 12px',
              flex: 1,
              minWidth: '160px',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: 'var(--color-red)',
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: '12px', color: 'var(--color-red)', fontWeight: 600 }}>
              Bottom 3 — At risk of demotion
            </span>
          </div>
        </div>

        {/* ── Leaderboard ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderRadius: '24px',
            overflow: 'hidden',
          }}
        >
          {/* Card header */}
          <div
            style={{
              padding: '18px 16px 14px',
              borderBottom: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: '15px',
                fontWeight: 700,
                color: 'var(--color-text)',
              }}
            >
              Weekly Leaderboard
            </h3>
            <span
              style={{
                fontSize: '12px',
                color: 'var(--color-text-muted)',
              }}
            >
              Top 10 players
            </span>
          </div>

          {/* Rows */}
          <div style={{ padding: '8px' }}>
            {players.map((player, i) => (
              <RankRow
                key={player.id}
                player={player}
                rank={i + 1}
                league={league}
              />
            ))}
          </div>
        </motion.div>

        {/* ── League tiers overview ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderRadius: '24px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '18px 16px 14px',
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: '15px',
                fontWeight: 700,
                color: 'var(--color-text)',
              }}
            >
              All Leagues
            </h3>
          </div>

          <div style={{ padding: '8px' }}>
            {LEAGUES.map((lg) => {
              const isCurrent = lg.id === league.id
              const isUnlocked = totalXP >= lg.minXP

              return (
                <div
                  key={lg.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '12px',
                    borderRadius: '14px',
                    background: isCurrent ? `${lg.color}10` : 'transparent',
                    border: isCurrent ? `1px solid ${lg.color}30` : '1px solid transparent',
                    marginBottom: '4px',
                    opacity: isUnlocked ? 1 : 0.45,
                  }}
                >
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      background: isUnlocked ? lg.gradient : 'var(--color-bg-elevated)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '22px',
                      flexShrink: 0,
                    }}
                  >
                    {lg.emoji}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: '14px',
                        fontWeight: 700,
                        color: isCurrent ? lg.color : 'var(--color-text)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      {lg.name}
                      {isCurrent && (
                        <span
                          style={{
                            fontSize: '9px',
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            color: '#000',
                            background: lg.color,
                            borderRadius: '4px',
                            padding: '2px 5px',
                          }}
                        >
                          CURRENT
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--color-text-muted)',
                        marginTop: '2px',
                      }}
                    >
                      {lg.maxXP === Infinity
                        ? `${lg.minXP.toLocaleString()}+ XP`
                        : `${lg.minXP.toLocaleString()} – ${lg.maxXP.toLocaleString()} XP`}
                    </div>
                  </div>
                  {!isUnlocked && (
                    <span style={{ fontSize: '16px' }}>🔒</span>
                  )}
                </div>
              )
            })}
          </div>
        </motion.div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
