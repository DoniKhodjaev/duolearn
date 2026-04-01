import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { db, getTodayProgress } from '../lib/db'
import { useUser } from '../hooks/useUser'
import { useTheme } from '../context/ThemeContext'
import { getLevelInfo } from '../lib/gamification'
import { StreakFlame } from '../components/ui/StreakFlame'
import { XPProgressBar } from '../components/ui/ProgressBar'
import { SkillTree } from '../components/ui/SkillTree'
import { HeartsTimer } from '../components/ui/HeartsTimer'
import { StreakFreezeModal } from '../components/ui/StreakFreezeModal'
import { SunIcon, MoonIcon, ShieldIcon, GemIcon } from '../components/ui/Icon'
import { t } from '../lib/i18n'

export function Home({ lang }) {
  const { user, refillHearts, buyStreakFreeze } = useUser()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [topics, setTopics] = useState([])
  const [activeTopic, setActiveTopic] = useState(null)
  const [completedLessonIds, setCompletedLessonIds] = useState([])
  const [todayXP, setTodayXP] = useState(0)
  const [showFreezeModal, setShowFreezeModal] = useState(false)
  const goalXP = 50

  useEffect(() => { loadData() }, [user])

  async function loadData() {
    const allTopics = await db.topics.toArray()
    setTopics(allTopics)
    if (allTopics.length > 0) {
      const topic = allTopics[allTopics.length - 1]
      setActiveTopic(topic)
      const progress = await db.progress.where('topicId').equals(topic.id).toArray()
      setCompletedLessonIds(progress.map(p => p.lessonId))
    }
    const daily = await getTodayProgress()
    setTodayXP(daily?.xpEarned || 0)
  }

  function handleLessonClick(unit, lesson) {
    if (!activeTopic) return
    navigate(`/lesson/${activeTopic.id}/${unit.id}/${lesson.id}`)
  }

  async function handleHeartsAction(action) {
    if (action === 'gems') await refillHearts()
  }

  async function handleBuyFreeze() {
    await buyStreakFreeze()
    setShowFreezeModal(false)
  }

  const levelInfo = user ? getLevelInfo(user.xp || 0) : null
  const course = activeTopic?.course

  return (
    <div className="flex flex-col min-h-dvh" style={{ background: 'var(--color-bg-primary)' }}>

      {/* Header */}
      <div
        className="sticky top-0 z-10 border-b"
        style={{
          background: 'var(--color-bg-primary)',
          borderColor: 'var(--color-border)',
          paddingTop: 'env(safe-area-inset-top, 0)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
      >
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))' }}>
              <span className="font-black text-sm" style={{ color: '#1A1A1A' }}>D</span>
            </div>
            <span className="font-bold text-text-primary">DuoLearn AI</span>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Theme toggle */}
            <motion.button
              className="w-9 h-9 rounded-full flex items-center justify-center touch-manipulation"
              style={{ background: 'var(--color-bg-elevated)' }}
              whileTap={{ scale: 0.9 }}
              onClick={toggle}
            >
              {theme === 'dark'
                ? <SunIcon size={20} color="var(--color-text-secondary)" />
                : <MoonIcon size={20} color="var(--color-text-secondary)" />}
            </motion.button>

            {/* Streak freeze */}
            <motion.button
              className="flex items-center gap-1 px-2 py-1.5 rounded-full touch-manipulation"
              style={{ background: 'var(--color-bg-elevated)' }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowFreezeModal(true)}
            >
              <ShieldIcon size={20} color="var(--color-text-secondary)" />
            </motion.button>

            {/* Streak */}
            <StreakFlame streak={user?.streak || 0} size="sm" />

            {/* Gems */}
            <div className="flex items-center gap-1">
              <GemIcon size={18} color="var(--color-gold)" />
              <span className="font-bold text-sm text-text-primary">{user?.gems || 0}</span>
            </div>
          </div>
        </div>

        {/* Hearts timer + XP bar */}
        <div className="px-4 pb-3 space-y-2">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              {levelInfo && (
                <XPProgressBar
                  current={user?.xp || 0}
                  min={levelInfo.min}
                  max={levelInfo.max}
                  label={`${levelInfo.name}`}
                />
              )}
            </div>
            <HeartsTimer
              hearts={user?.hearts ?? 5}
              onRefill={handleHeartsAction}
            />
          </div>
          {levelInfo && (
            <div className="flex justify-between text-xs" style={{ color: 'var(--color-text-muted)' }}>
              <span>Today: {todayXP} / {goalXP} XP</span>
              <span>{Math.round(levelInfo.progress)}% to next</span>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {topics.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center mt-20">
            <motion.div className="text-8xl mb-6"
              animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }}>
              🎓
            </motion.div>
            <h2 className="text-2xl font-black text-text-primary mb-3">Ready to learn?</h2>
            <p className="mb-8 max-w-xs text-text-secondary">
              Explore topics and create your first AI-powered course.
            </p>
            <motion.button
              className="px-8 py-4 rounded-btn font-bold text-lg"
              style={{
                background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
                boxShadow: '0 4px 0 var(--color-gold-pressed)',
                color: '#1A1A1A',
              }}
              whileTap={{ scale: 0.97, y: 2 }}
              onClick={() => navigate('/explore')}
            >
              Explore Topics →
            </motion.button>
          </div>
        ) : (
          <>
            {activeTopic && (
              <motion.div
                className="mx-4 my-4 p-4 rounded-2xl relative overflow-hidden"
                style={{
                  border: '1px solid var(--color-border-accent)',
                  background: 'var(--color-bg-elevated)',
                }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="absolute inset-0 opacity-5 pointer-events-none"
                  style={{ background: 'radial-gradient(circle at top right, var(--color-gold), transparent 60%)' }} />
                <div className="text-xs font-semibold uppercase tracking-wider mb-1"
                  style={{ color: 'var(--color-gold)' }}>Current Course</div>
                <div className="font-bold text-lg text-text-primary">{activeTopic.name}</div>
                <div className="text-sm text-text-secondary">{activeTopic.level}</div>
                {topics.length > 1 && (
                  <button className="mt-2 text-xs" style={{ color: 'var(--color-gold)' }}
                    onClick={() => navigate('/explore')}>Switch topic →</button>
                )}
              </motion.div>
            )}

            {/* Quick actions */}
            <div className="mx-4 mb-3 grid grid-cols-2 gap-3">
              <motion.button
                className="p-3 rounded-2xl flex items-center gap-3 touch-manipulation"
                style={{ background: 'rgba(255,75,75,0.1)', border: '1px solid rgba(255,75,75,0.25)' }}
                whileTap={{ scale: 0.96 }}
                onClick={() => navigate('/daily')}>
                <span className="text-2xl">🔥</span>
                <div className="text-left">
                  <div className="font-bold text-sm" style={{ color: 'var(--color-text)' }}>Daily Challenge</div>
                  <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>×2 XP today</div>
                </div>
              </motion.button>
              <motion.button
                className="p-3 rounded-2xl flex items-center gap-3 touch-manipulation"
                style={{ background: 'rgba(88,204,2,0.1)', border: '1px solid rgba(88,204,2,0.25)' }}
                whileTap={{ scale: 0.96 }}
                onClick={() => navigate('/practice')}>
                <span className="text-2xl">⚡</span>
                <div className="text-left">
                  <div className="font-bold text-sm" style={{ color: 'var(--color-text)' }}>Practice</div>
                  <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>No hearts lost</div>
                </div>
              </motion.button>
            </div>

            {course?.units ? (
              <SkillTree
                units={course.units}
                completedLessonIds={completedLessonIds}
                onLessonClick={handleLessonClick}
              />
            ) : (
              <div className="p-8 text-center text-text-muted">Loading course...</div>
            )}
          </>
        )}
      </div>

      {/* Streak Freeze Modal */}
      <StreakFreezeModal
        show={showFreezeModal}
        streak={user?.streak || 0}
        gems={user?.gems || 0}
        onBuy={handleBuyFreeze}
        onClose={() => setShowFreezeModal(false)}
      />
    </div>
  )
}
