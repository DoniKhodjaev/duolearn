import { motion } from 'framer-motion'

export function TrueFalse({ exercise, onAnswer, answered, selectedValue }) {
  const trueCorrect = exercise.correct === true
  const falseCorrect = exercise.correct === false

  function getBtnStyle(value) {
    const isTrue = value === true
    const correct = isTrue ? trueCorrect : falseCorrect
    const selected = selectedValue === value

    if (answered) {
      if (correct) return 'border-green-duo bg-green-duo/20 text-green-duo'
      if (selected && !correct) return 'border-red-duo bg-red-duo/20 text-red-duo'
      return 'border-border-subtle bg-bg-card text-text-secondary'
    }
    if (selected) return isTrue ? 'border-green-duo bg-green-duo/10 text-white' : 'border-red-duo bg-red-duo/10 text-white'
    return 'border-border-subtle bg-bg-card text-white'
  }

  return (
    <div>
      <h3 className="text-white text-xl font-semibold mb-8 leading-relaxed">{exercise.statement}</h3>
      <div className="grid grid-cols-2 gap-4">
        <motion.button
          className={`p-6 rounded-2xl border-2 font-bold text-xl transition-colors touch-manipulation ${getBtnStyle(true)}`}
          style={{ minHeight: 80 }}
          whileTap={!answered ? { scale: 0.95 } : {}}
          onClick={() => !answered && onAnswer(true)}
        >
          ✓ TRUE
        </motion.button>
        <motion.button
          className={`p-6 rounded-2xl border-2 font-bold text-xl transition-colors touch-manipulation ${getBtnStyle(false)}`}
          style={{ minHeight: 80 }}
          whileTap={!answered ? { scale: 0.95 } : {}}
          onClick={() => !answered && onAnswer(false)}
        >
          ✗ FALSE
        </motion.button>
      </div>
    </div>
  )
}
