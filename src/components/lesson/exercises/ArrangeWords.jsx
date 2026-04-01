import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export function ArrangeWords({ exercise, onAnswer, answered, isCorrect }) {
  const originalWords = exercise.words
  const [arranged, setArranged] = useState([])
  const [remaining, setRemaining] = useState(originalWords.map((w, i) => ({ word: w, id: i })))

  function addWord(item) {
    setArranged(prev => [...prev, item])
    setRemaining(prev => prev.filter(r => r.id !== item.id))
  }

  function removeWord(item) {
    setRemaining(prev => [...prev, item])
    setArranged(prev => prev.filter(a => a.id !== item.id))
  }

  function checkAnswer() {
    const correct = exercise.correctOrder
    const arrangedIds = arranged.map(a => a.id)
    const isRight = correct.every((id, i) => arrangedIds[i] === id)
    onAnswer(isRight)
  }

  const dropZoneBorder = answered
    ? isCorrect ? 'border-green-duo' : 'border-red-duo'
    : 'border-gold/40'

  return (
    <div>
      {exercise.hint && <p className="text-text-muted text-sm mb-3 italic">💡 {exercise.hint}</p>}

      {/* Drop zone */}
      <div className={`min-h-16 rounded-xl border-2 border-dashed ${dropZoneBorder} p-3 mb-4 flex flex-wrap gap-2 bg-bg-elevated`}>
        {arranged.length === 0 && <span className="text-text-muted text-sm self-center mx-auto">Tap words to arrange them here</span>}
        <AnimatePresence>
          {arranged.map((item, i) => (
            <motion.button
              key={item.id}
              className="px-3 py-2 rounded-xl bg-gold text-bg-primary font-semibold font-mono text-sm touch-manipulation"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              whileTap={!answered ? { scale: 0.9 } : {}}
              onClick={() => !answered && removeWord(item)}
              style={{ minHeight: 40 }}
            >
              {item.word}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {/* Word bank */}
      <div className="flex flex-wrap gap-2 mb-6">
        <AnimatePresence>
          {remaining.map(item => (
            <motion.button
              key={item.id}
              className="px-3 py-2 rounded-xl bg-bg-elevated border border-border-subtle text-white font-mono text-sm touch-manipulation"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              whileTap={!answered ? { scale: 0.9 } : {}}
              onClick={() => !answered && addWord(item)}
              style={{ minHeight: 40 }}
            >
              {item.word}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {!answered && arranged.length > 0 && (
        <motion.button
          className="w-full p-4 rounded-btn font-bold text-bg-primary text-lg touch-manipulation"
          style={{ background: 'linear-gradient(135deg, #C9A84C, #E8C96A)', boxShadow: '0 4px 0 #8B6914', minHeight: 56 }}
          whileTap={{ scale: 0.97, y: 2 }}
          onClick={checkAnswer}
        >
          Check Answer
        </motion.button>
      )}
    </div>
  )
}
