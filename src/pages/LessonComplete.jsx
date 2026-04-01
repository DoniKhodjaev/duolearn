import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ConfettiCanvas } from '../components/ui/ConfettiCanvas'
import { useSound } from '../hooks/useSound'

export function LessonComplete() {
  const navigate = useNavigate()
  const location = useLocation()
  const sounds = useSound()
  const { xp, gems, perfect, mistakes, lessonTitle, topicId, unitId, lessonId } = location.state || {}
  const [showConfetti, setShowConfetti] = useState(true)

  useEffect(() => {
    sounds.lessonComplete()
    const t = setTimeout(() => setShowConfetti(false), 4000)
    return () => clearTimeout(t)
  }, [])

  const stats = [
    { label: 'XP Earned', value: `+${xp || 0}`, color: 'text-gold', emoji: '⚡' },
    { label: 'Gems Earned', value: `+${gems || 0}`, color: 'text-purple-duo', emoji: '💎' },
    { label: 'Mistakes', value: mistakes || 0, color: mistakes === 0 ? 'text-green-duo' : 'text-red-duo', emoji: '💔' },
  ]

  return (
    <div className="min-h-dvh bg-bg-primary flex flex-col items-center justify-center p-6 text-center"
      style={{ paddingTop: 'env(safe-area-inset-top, 24px)', paddingBottom: 'env(safe-area-inset-bottom, 24px)' }}>
      <ConfettiCanvas active={showConfetti} />

      <motion.div
        className="text-8xl mb-6"
        initial={{ scale: 0, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
      >
        {perfect ? '🏆' : '🎉'}
      </motion.div>

      <motion.h1
        className="text-3xl font-black text-white mb-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        Lesson Complete!
      </motion.h1>

      {perfect && (
        <motion.div
          className="px-4 py-2 rounded-full bg-gold/20 border border-gold text-gold font-bold mb-4"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6 }}
        >
          ✨ Perfect Lesson! +50 Bonus XP
        </motion.div>
      )}

      <motion.p className="text-text-secondary mb-8 truncate max-w-xs"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        {lessonTitle}
      </motion.p>

      {/* Stats */}
      <motion.div
        className="w-full max-w-xs grid grid-cols-3 gap-3 mb-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            className="bg-bg-elevated rounded-2xl p-4 border border-border-subtle"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.8 + i * 0.1 }}
          >
            <div className="text-2xl mb-1">{stat.emoji}</div>
            <div className={`text-xl font-black ${stat.color}`}>{stat.value}</div>
            <div className="text-text-muted text-xs">{stat.label}</div>
          </motion.div>
        ))}
      </motion.div>

      {/* Buttons */}
      <motion.div
        className="w-full max-w-xs space-y-3"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1 }}
      >
        <motion.button
          className="w-full p-4 rounded-btn font-black text-bg-primary text-lg"
          style={{ background: 'linear-gradient(135deg, #C9A84C, #E8C96A)', boxShadow: '0 6px 0 #8B6914' }}
          whileTap={{ scale: 0.97, y: 3 }}
          onClick={() => navigate('/home')}
        >
          Keep Going! 🚀
        </motion.button>
        <button
          className="w-full p-4 text-text-secondary font-semibold"
          onClick={() => navigate('/home')}
        >
          Back to Home
        </button>
      </motion.div>
    </div>
  )
}
