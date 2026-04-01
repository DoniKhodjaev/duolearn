import { useState } from 'react'
import { motion } from 'framer-motion'

export function FillBlank({ exercise, onAnswer, answered, isCorrect, listening, onVoice }) {
  const [value, setValue] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!answered && value.trim()) onAnswer(value.trim())
  }

  const parts = exercise.template.split('___')
  const hasSpeech = !!(window.SpeechRecognition || window.webkitSpeechRecognition)

  let borderColor = 'var(--color-gold)'
  if (answered) borderColor = isCorrect ? 'var(--color-green)' : 'var(--color-red)'

  return (
    <div>
      <div className="text-xl font-semibold mb-2 flex flex-wrap items-center gap-2"
        style={{ color: 'var(--color-text)' }}>
        <span>{parts[0]}</span>
        <span className="border-b-2 min-w-24 text-center px-2 font-mono"
          style={{ borderColor, color: answered ? borderColor : 'var(--color-text)' }}>
          {answered ? exercise.blank : value || '_____'}
        </span>
        <span>{parts[1]}</span>
      </div>
      {exercise.hint && (
        <p className="text-sm mb-6 italic" style={{ color: 'var(--color-text-muted)' }}>💡 {exercise.hint}</p>
      )}
      {!answered && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={value}
              onChange={e => setValue(e.target.value)}
              className="flex-1 rounded-input p-4 font-mono outline-none"
              style={{
                background: 'var(--color-bg-elevated)',
                border: `2px solid var(--color-border)`,
                color: 'var(--color-text)',
                fontSize: 16,
              }}
              placeholder="Type your answer..."
              autoFocus
            />
            {hasSpeech && onVoice && (
              <motion.button
                type="button"
                className="w-14 h-14 rounded-input flex items-center justify-center flex-shrink-0 touch-manipulation"
                style={{
                  background: listening ? 'var(--color-red)' : 'var(--color-bg-elevated)',
                  border: `2px solid ${listening ? 'var(--color-red)' : 'var(--color-border)'}`,
                }}
                whileTap={{ scale: 0.9 }}
                animate={listening ? { scale: [1, 1.1, 1] } : {}}
                transition={{ duration: 0.5, repeat: listening ? Infinity : 0 }}
                onClick={onVoice}
              >
                🎤
              </motion.button>
            )}
          </div>
          <motion.button
            type="submit"
            className="w-full p-4 rounded-btn font-bold text-lg touch-manipulation"
            style={{
              background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
              boxShadow: '0 4px 0 var(--color-gold-pressed)',
              color: '#1A1A1A',
              minHeight: 56,
            }}
            whileTap={{ scale: 0.97, y: 2 }}
            disabled={!value.trim()}
          >
            Check Answer
          </motion.button>
        </form>
      )}
      {answered && !isCorrect && (
        <div className="mt-4 p-3 rounded-xl"
          style={{ background: 'rgba(88,204,2,0.1)', border: '1px solid var(--color-green)' }}>
          <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Correct answer: </span>
          <span className="font-bold font-mono" style={{ color: 'var(--color-green)' }}>{exercise.blank}</span>
        </div>
      )}
    </div>
  )
}
