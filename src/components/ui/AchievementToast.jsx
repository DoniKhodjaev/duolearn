import { motion, AnimatePresence } from 'framer-motion'

export function AchievementToast({ achievement }) {
  return (
    <AnimatePresence>
      {achievement && (
        <motion.div
          className="fixed top-20 left-4 right-4 z-50 mx-auto max-w-sm"
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          <div className="bg-bg-elevated border border-gold rounded-2xl p-4 flex items-center gap-4 shadow-2xl"
            style={{ boxShadow: '0 8px 32px rgba(201,168,76,0.3)' }}>
            <motion.div
              className="text-4xl"
              animate={{ rotate: [0, -10, 10, -5, 5, 0], scale: [1, 1.2, 1] }}
              transition={{ duration: 0.6 }}
            >
              {achievement.emoji}
            </motion.div>
            <div>
              <div className="text-xs text-gold font-semibold uppercase tracking-wider">Achievement Unlocked!</div>
              <div className="text-white font-bold text-lg">{achievement.title}</div>
              <div className="text-text-secondary text-sm">{achievement.description}</div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
