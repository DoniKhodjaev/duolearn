import { motion, AnimatePresence } from 'framer-motion'

export function XPBurst({ amount, visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none"
          initial={{ opacity: 0, y: 0, scale: 0.5 }}
          animate={{ opacity: 1, y: -80, scale: 1.2 }}
          exit={{ opacity: 0, y: -120, scale: 0.8 }}
          transition={{ duration: 1, ease: 'easeOut' }}
        >
          <div className="text-3xl font-bold text-gold" style={{ textShadow: '0 0 20px rgba(201,168,76,0.8)' }}>
            +{amount} XP ⚡
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
