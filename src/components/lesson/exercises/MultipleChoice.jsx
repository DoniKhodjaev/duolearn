import { motion } from 'framer-motion'

export function MultipleChoice({ exercise, onAnswer, answered, selectedIndex }) {
  return (
    <div className="space-y-3">
      <h3 className="text-white text-xl font-semibold mb-6">{exercise.question}</h3>
      {exercise.options.map((option, i) => {
        let style = 'border-border-subtle bg-bg-card'
        if (answered) {
          if (i === exercise.correct) style = 'border-green-duo bg-green-duo/10'
          else if (i === selectedIndex) style = 'border-red-duo bg-red-duo/10'
        } else if (i === selectedIndex) {
          style = 'border-gold bg-gold/10'
        }

        return (
          <motion.button
            key={i}
            className={`w-full text-left p-4 rounded-2xl border-2 ${style} text-white font-medium transition-colors touch-manipulation`}
            style={{ minHeight: 56 }}
            whileTap={!answered ? { scale: 0.97 } : {}}
            onClick={() => !answered && onAnswer(i)}
          >
            <span className="text-text-secondary mr-3">{String.fromCharCode(65 + i)}.</span>
            {option}
          </motion.button>
        )
      })}
    </div>
  )
}
