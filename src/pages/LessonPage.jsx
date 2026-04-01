import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { db, saveProgress } from '../lib/db'
import { useUser } from '../hooks/useUser'
import { useAchievementsCtx } from '../context/AchievementsContext'
import { LessonFlow } from '../components/lesson/LessonFlow'
import { calculateXP, calculateGems } from '../lib/gamification'

export function LessonPage() {
  const { topicId, unitId, lessonId } = useParams()
  const navigate = useNavigate()
  const { user, addXP, addGems, loseHeart } = useUser()
  const { checkAndUnlock } = useAchievementsCtx()
  const [lesson, setLesson] = useState(null)
  const [hearts, setHearts] = useState(5)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadLesson()
  }, [topicId, unitId, lessonId])

  useEffect(() => {
    if (user) setHearts(user.hearts ?? 5)
  }, [user])

  async function loadLesson() {
    try {
      const topic = await db.topics.get(parseInt(topicId))
      if (!topic?.course) { navigate('/home'); return }

      const unit = topic.course.units.find(u => u.id === parseInt(unitId))
      const lesson = unit?.lessons.find(l => l.id === parseInt(lessonId))
      if (!lesson) { navigate('/home'); return }

      setLesson(lesson)
    } catch (e) {
      console.error(e)
      navigate('/home')
    } finally {
      setLoading(false)
    }
  }

  async function handleHeartLost() {
    const newHearts = await loseHeart()
    setHearts(newHearts ?? hearts - 1)
    if ((newHearts ?? hearts - 1) <= 0) {
      // Out of hearts - go to failure screen
      setTimeout(() => navigate('/home'), 500)
    }
  }

  async function handleComplete(mistakes) {
    const total = lesson.exercises?.length || 3
    const xp = calculateXP(mistakes, total)
    const gems = calculateGems(mistakes)
    const perfect = mistakes === 0

    await saveProgress(parseInt(topicId), `${lessonId}_${unitId}`, xp, mistakes)
    const updatedUser = await addXP(xp)
    await addGems(gems)

    // Check achievements
    const progress = await db.progress.toArray()
    await checkAndUnlock({
      lessonsCompleted: progress.length,
      perfectLessons: progress.filter(p => p.mistakes === 0).length,
      streak: updatedUser?.streak || 0,
      totalXP: updatedUser?.xp || 0,
      topicsCreated: await db.topics.count(),
    })

    navigate('/lesson-complete', {
      state: { xp, gems, perfect, mistakes, lessonTitle: lesson.title, topicId, unitId, lessonId }
    })
  }

  if (loading) return (
    <div className="min-h-dvh bg-bg-primary flex items-center justify-center">
      <div className="text-gold text-2xl animate-pulse">Loading lesson...</div>
    </div>
  )

  if (!lesson) return null

  return (
    <motion.div
      className="flex flex-col h-dvh bg-bg-primary overflow-hidden"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '-100%' }}
      transition={{ type: 'tween', duration: 0.3 }}
    >
      <LessonFlow
        lesson={lesson}
        hearts={hearts}
        onHeartLost={handleHeartLost}
        onComplete={handleComplete}
        onQuit={() => navigate('/home')}
      />
    </motion.div>
  )
}
