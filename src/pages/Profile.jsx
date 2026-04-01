import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { db, getAllProgress } from '../lib/db'
import { useUser } from '../hooks/useUser'
import { getLevelInfo, getLevelEmoji, ACHIEVEMENTS } from '../lib/gamification'
import { StreakFlame } from '../components/ui/StreakFlame'
import { XPProgressBar } from '../components/ui/ProgressBar'
import { BrainIcon, TrophyIcon, ChartIcon, GemIcon, TargetIcon, LinkIcon, UsersIcon, MedalIcon } from '../components/ui/Icon'
import { t } from '../lib/i18n'

const FEATURE_HUBS = [
  { Icon: BrainIcon,  label: 'Spaced Review',  path: '/review',      color: '#1CB0F6', desc: 'Review weak spots' },
  { Icon: TrophyIcon, label: 'Leagues',         path: '/leagues',     color: '#C9A84C', desc: 'Weekly competition' },
  { Icon: ChartIcon,  label: 'Analytics',       path: '/analytics',   color: '#CE82FF', desc: 'Your stats' },
  { Icon: GemIcon,    label: 'Shop',            path: '/shop',        color: '#58CC02', desc: 'Spend gems' },
  { Icon: TargetIcon, label: 'AI Coach',        path: '/coach',       color: '#FF4B4B', desc: 'Personalized tips' },
  { Icon: LinkIcon,   label: 'Share Courses',   path: '/share',       color: '#1CB0F6', desc: 'Import / Export' },
  { Icon: UsersIcon,  label: 'Profiles',        path: '/profiles',    color: '#C9A84C', desc: 'Switch profiles' },
  { Icon: MedalIcon,  label: 'Leaderboard',     path: '/leaderboard', color: '#CE82FF', desc: 'Global ranks' },
]

export function Profile({ lang }) {
  const { user } = useUser()
  const navigate = useNavigate()
  const [stats, setStats] = useState({ lessonsCompleted: 0, perfectLessons: 0 })
  const [unlockedAchievements, setUnlockedAchievements] = useState([])
  const [streakDays, setStreakDays] = useState({})
  const [weeklyXP, setWeeklyXP] = useState(0)

  useEffect(() => { loadStats() }, [])

  async function loadStats() {
    const progress = await getAllProgress()
    const achiev = await db.achievements.toArray()
    setUnlockedAchievements(achiev.map(a => a.key))
    setStats({
      lessonsCompleted: progress.length,
      perfectLessons: progress.filter(p => p.mistakes === 0).length,
    })
    const heatmap = {}
    progress.forEach(p => {
      if (p.completedAt) {
        const day = p.completedAt.split('T')[0]
        heatmap[day] = (heatmap[day] || 0) + 1
      }
    })
    setStreakDays(heatmap)
    const weekly = JSON.parse(localStorage.getItem('weeklyXP') || '{}')
    setWeeklyXP(weekly.xp || 0)
  }

  async function shareProgress() {
    const text = `🎓 DuoLearn AI — ${user?.name || 'Learner'}\n⚡ ${user?.xp || 0} XP · 🔥 ${user?.streak || 0} streak · ${user?.level || 'Bronze I'}\n📚 ${stats.lessonsCompleted} lessons completed`
    if (navigator.share) {
      await navigator.share({ title: 'My DuoLearn Progress', text })
    } else {
      await navigator.clipboard.writeText(text)
    }
  }

  const levelInfo = user ? getLevelInfo(user.xp || 0) : null
  const heatmapDates = Array.from({ length: 84 }, (_, i) =>
    new Date(Date.now() - (83 - i) * 86400000).toISOString().split('T')[0])

  return (
    <div className="flex flex-col min-h-dvh" style={{ background: 'var(--color-bg-primary)' }}>
      <div className="overflow-y-auto pb-28">

        {/* Profile hero */}
        <div className="p-6 border-b" style={{
          borderColor: 'var(--color-border)',
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 24px)',
          background: 'linear-gradient(180deg, var(--color-bg-elevated) 0%, var(--color-bg-primary) 100%)',
        }}>
          <div className="flex items-center gap-4 mb-4">
            <motion.div
              className="w-20 h-20 rounded-3xl border-2 flex items-center justify-center text-4xl relative"
              style={{ background: 'var(--color-bg-card)', borderColor: 'var(--color-gold)' }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/profiles')}
            >
              {localStorage.getItem('activeAvatar') || (user ? getLevelEmoji(user.level || 'Bronze I') : '👤')}
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs"
                style={{ background: 'var(--color-gold)', color: '#1A1A1A' }}>✎</div>
            </motion.div>
            <div className="flex-1">
              <h1 className="text-2xl font-black" style={{ color: 'var(--color-text)' }}>{user?.name || 'Learner'}</h1>
              <div className="font-semibold" style={{ color: 'var(--color-gold)' }}>{user?.level || 'Bronze I'}</div>
              <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                {user?.xp || 0} XP total · 📅 This week: {weeklyXP} XP
              </div>
            </div>
            <motion.button
              className="p-3 rounded-2xl touch-manipulation"
              style={{ background: 'var(--color-bg-elevated)' }}
              whileTap={{ scale: 0.9 }}
              onClick={shareProgress}
            >
              📤
            </motion.button>
          </div>

          {levelInfo && <XPProgressBar current={user?.xp || 0} min={levelInfo.min} max={levelInfo.max} label={`Progress to next level`} />}
        </div>

        {/* Quick stats */}
        <div className="p-4 grid grid-cols-3 gap-3">
          {[
            { emoji: '🔥', label: t(lang, 'streak'), value: user?.streak || 0 },
            { emoji: '📚', label: 'Lessons', value: stats.lessonsCompleted },
            { emoji: '✨', label: 'Perfect', value: stats.perfectLessons },
            { emoji: '❤️', label: 'Hearts', value: user?.hearts ?? 5 },
            { emoji: '💎', label: 'Gems', value: user?.gems || 0 },
            { emoji: '⚡', label: 'Total XP', value: user?.xp || 0 },
          ].map((stat, i) => (
            <motion.div key={stat.label}
              className="rounded-2xl p-3 border text-center"
              style={{ background: 'var(--color-bg-elevated)', borderColor: 'var(--color-border)' }}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}>
              <div className="text-2xl mb-1">{stat.emoji}</div>
              <div className="font-black text-lg" style={{ color: 'var(--color-text)' }}>{stat.value}</div>
              <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{stat.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Feature hubs */}
        <div className="px-4 mb-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider mb-3"
            style={{ color: 'var(--color-text-muted)' }}>Features</h2>
          <div className="grid grid-cols-4 gap-3">
            {FEATURE_HUBS.map((f, i) => (
              <motion.button key={f.path}
                className="flex flex-col items-center gap-1.5 p-3 rounded-2xl border touch-manipulation"
                style={{ background: 'var(--color-bg-elevated)', borderColor: 'var(--color-border)' }}
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => navigate(f.path)}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: `${f.color}20` }}>
                  <f.Icon size={22} color={f.color} />
                </div>
                <span className="text-xs font-semibold text-center leading-tight"
                  style={{ color: 'var(--color-text-secondary)' }}>{f.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Heatmap */}
        <div className="px-4 mb-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider mb-3"
            style={{ color: 'var(--color-text-muted)' }}>Activity</h2>
          <div className="rounded-2xl p-3 border overflow-x-auto"
            style={{ background: 'var(--color-bg-elevated)', borderColor: 'var(--color-border)' }}>
            <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(12, 1fr)', minWidth: 280 }}>
              {heatmapDates.map(date => {
                const count = streakDays[date] || 0
                const opacity = count === 0 ? 0 : count === 1 ? 0.3 : count < 4 ? 0.6 : 1
                return (
                  <div key={date}
                    className="aspect-square rounded-sm"
                    style={{ background: opacity > 0 ? `rgba(201,168,76,${opacity})` : 'var(--color-bg-primary)' }}
                    title={`${date}: ${count} lessons`}
                  />
                )
              })}
            </div>
          </div>
        </div>

        {/* Achievements */}
        <div className="px-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--color-text-muted)' }}>
              {t(lang, 'achievements')} · {unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {ACHIEVEMENTS.map((achievement, i) => {
              const unlocked = unlockedAchievements.includes(achievement.key)
              return (
                <motion.div key={achievement.key}
                  className="p-4 rounded-2xl border flex items-center gap-3"
                  style={{
                    borderColor: unlocked ? `${achievement.color || 'var(--color-gold)'}40` : 'var(--color-border)',
                    background: unlocked ? `${achievement.color || 'var(--color-gold)'}08` : 'var(--color-bg-card)',
                    opacity: unlocked ? 1 : 0.5,
                  }}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: unlocked ? 1 : 0.5, scale: 1 }}
                  transition={{ delay: i * 0.02 }}>
                  <div className="text-3xl" style={{ filter: unlocked ? 'none' : 'grayscale(1)' }}>
                    {achievement.emoji}
                  </div>
                  <div>
                    <div className="font-bold text-sm" style={{ color: unlocked ? 'var(--color-text)' : 'var(--color-text-muted)' }}>
                      {achievement.title}
                    </div>
                    <div className="text-xs leading-tight" style={{ color: 'var(--color-text-muted)' }}>
                      {achievement.description}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

      </div>
    </div>
  )
}
