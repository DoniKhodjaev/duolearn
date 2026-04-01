import { motion } from 'framer-motion'

export function ProgressBar({ value, max, className = '' }) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div className={`h-4 bg-bg-elevated rounded-full overflow-hidden ${className}`}>
      <motion.div
        className="h-full rounded-full relative"
        style={{ background: 'linear-gradient(90deg, #C9A84C, #E8C96A)' }}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div className="absolute inset-0 rounded-full" style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.2) 0%, transparent 100%)' }} />
      </motion.div>
    </div>
  )
}

export function XPProgressBar({ current, min, max, label }) {
  const pct = max === Infinity ? 100 : Math.min(100, ((current - min) / (max - min)) * 100)
  return (
    <div className="w-full">
      {label && <div className="flex justify-between text-xs text-text-secondary mb-1">
        <span>{label}</span>
        <span>{current} XP</span>
      </div>}
      <div className="h-3 bg-bg-elevated rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #C9A84C, #E8C96A)', boxShadow: '0 0 8px rgba(201,168,76,0.5)' }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}
