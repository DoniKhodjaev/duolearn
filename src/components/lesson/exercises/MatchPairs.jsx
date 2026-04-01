import { useState } from 'react'
import { motion } from 'framer-motion'

export function MatchPairs({ exercise, onAnswer, answered }) {
  const [selected, setSelected] = useState(null)
  const [matched, setMatched] = useState([])
  const [wrong, setWrong] = useState([])

  const pairs = exercise.pairs
  const lefts = pairs.map(p => p.left)
  const rights = pairs.map((p, i) => ({ text: p.right, pairIndex: i }))

  function handleLeft(text, idx) {
    if (answered || matched.some(m => m.left === idx)) return
    setSelected({ side: 'left', text, idx })
    setWrong([])
  }

  function handleRight(text, pairIndex, idx) {
    if (answered || matched.some(m => m.right === idx)) return
    if (!selected || selected.side !== 'left') {
      setSelected({ side: 'right', text, pairIndex, idx })
      setWrong([])
      return
    }
    // Check if match
    const leftPairIndex = pairs.findIndex(p => p.left === selected.text)
    if (leftPairIndex === pairIndex) {
      const newMatched = [...matched, { left: selected.idx, right: idx }]
      setMatched(newMatched)
      setSelected(null)
      if (newMatched.length === pairs.length) {
        setTimeout(() => onAnswer(true), 300)
      }
    } else {
      setWrong([selected.idx, idx])
      setTimeout(() => { setWrong([]); setSelected(null) }, 800)
    }
  }

  function getBtnStyle(side, idx, pairIndex) {
    const isMatched = side === 'left'
      ? matched.some(m => m.left === idx)
      : matched.some(m => m.right === idx)
    const isWrong = wrong.includes(idx)
    const isSelected = selected?.side === side && selected?.idx === idx

    if (isMatched) return 'border-green-duo bg-green-duo/20 text-green-duo'
    if (isWrong) return 'border-red-duo bg-red-duo/20 text-red-duo'
    if (isSelected) return 'border-gold bg-gold/20 text-white'
    return 'border-border-subtle bg-bg-card text-white'
  }

  return (
    <div>
      <h3 className="text-white text-lg font-semibold mb-6">Match the pairs</h3>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-3">
          {lefts.map((left, i) => (
            <motion.button
              key={i}
              className={`w-full p-3 rounded-xl border-2 text-sm font-medium touch-manipulation ${getBtnStyle('left', i)}`}
              style={{ minHeight: 48 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleLeft(left, i)}
            >
              {left}
            </motion.button>
          ))}
        </div>
        <div className="space-y-3">
          {rights.map((right, i) => (
            <motion.button
              key={i}
              className={`w-full p-3 rounded-xl border-2 text-sm font-medium touch-manipulation ${getBtnStyle('right', i, right.pairIndex)}`}
              style={{ minHeight: 48 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleRight(right.text, right.pairIndex, i)}
            >
              {right.text}
            </motion.button>
          ))}
        </div>
      </div>
      <p className="text-text-muted text-xs mt-4 text-center">
        {matched.length}/{pairs.length} pairs matched
      </p>
    </div>
  )
}
