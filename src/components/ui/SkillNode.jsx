import { motion } from 'framer-motion'

export function SkillNode({ lesson, index, isUnlocked, isCurrent, onClick }) {
  const isBonus = (index + 1) % 5 === 0

  const nodeClass = isBonus
    ? 'w-16 h-16'
    : 'w-14 h-14'

  let bg, border, shadow
  if (lesson.completed) {
    bg = 'bg-gold'
    border = 'border-gold-pressed'
    shadow = '0 4px 16px rgba(201,168,76,0.4)'
  } else if (isCurrent) {
    bg = 'bg-bg-elevated'
    border = 'border-gold'
    shadow = '0 0 0 4px rgba(201,168,76,0.3)'
  } else if (isUnlocked) {
    bg = 'bg-bg-card'
    border = 'border-border-subtle'
    shadow = 'none'
  } else {
    bg = 'bg-bg-primary'
    border = 'border-border-subtle'
    shadow = 'none'
  }

  return (
    <motion.button
      className={`${nodeClass} rounded-full border-2 ${bg} ${border} flex items-center justify-center relative cursor-pointer touch-manipulation`}
      style={{ boxShadow: shadow, minHeight: 56, minWidth: 56 }}
      whileTap={isUnlocked || isCurrent ? { scale: 0.9 } : {}}
      animate={isCurrent ? { boxShadow: ['0 0 0 0 rgba(201,168,76,0.4)', '0 0 0 12px rgba(201,168,76,0)', '0 0 0 0 rgba(201,168,76,0.4)'] } : {}}
      transition={isCurrent ? { duration: 2, repeat: Infinity } : {}}
      onClick={onClick}
      disabled={!isUnlocked && !isCurrent && !lesson.completed}
    >
      <span className="text-2xl">
        {lesson.completed ? '✓' : (!isUnlocked && !isCurrent) ? '🔒' : isBonus ? '⭐' : lesson.emoji || '📖'}
      </span>
    </motion.button>
  )
}
