import { motion } from 'framer-motion'
import { FlameIcon } from './Icon'

export function StreakFlame({ streak, size = 'md' }) {
  const iconSizes = { sm: 22, md: 32, lg: 48 }
  const numSizes = { sm: 'text-sm', md: 'text-lg', lg: 'text-2xl' }

  return (
    <div className="flex items-center gap-1">
      <motion.div
        animate={{ scale: [1, 1.05, 0.97, 1], rotate: [-2, 2, -1, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ filter: 'drop-shadow(0 0 8px rgba(255,165,0,0.6))' }}
      >
        <FlameIcon size={iconSizes[size]} color="#FF9500" />
      </motion.div>
      <span className={`font-bold text-white ${numSizes[size]}`}>{streak}</span>
    </div>
  )
}
