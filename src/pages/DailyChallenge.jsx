// C:\Users\PC\Desktop\DuoLearn\src\pages\DailyChallenge.jsx

import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { db } from '../lib/db'
import { useUser } from '../hooks/useUser'

// ─── Helpers ────────────────────────────────────────────────────────────────

function getToday() {
  return new Date().toISOString().split('T')[0]
}

function getMsUntilMidnight() {
  const now = new Date()
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  return midnight - now
}

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00'
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':')
}

const DEFAULT_TOPIC = 'General Knowledge'

const LOADING_MESSAGES = [
  'Crafting your challenge...',
  'Selecting today\'s topic...',
  'Building exercises...',
  'Adding difficulty boost...',
  'Almost ready...',
]

// ─── API ─────────────────────────────────────────────────────────────────────

async function generateChallengeExercises(topicName) {
  const apiKey = localStorage.getItem('anthropicKey') || ''
  const prompt = `Generate exactly 5 exercises for a Daily Challenge on the topic: "${topicName}".
Return ONLY valid JSON — an array of 5 objects. Mix the types:
- type "multiple_choice": { "type": "multiple_choice", "question": "...", "options": ["A","B","C","D"], "correct": 0, "explanation": "..." }
- type "true_false":       { "type": "true_false",       "statement": "...", "correct": true, "explanation": "..." }
- type "fill_blank":       { "type": "fill_blank",        "template": "The ___ is ...", "blank": "answer", "hint": "starts with..." }
Provide at least 2 multiple_choice, 1 true_false, and 1 fill_blank. Make them genuinely challenging and educational.`

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 1800,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message || `API error ${res.status}`)
  }

  const data = await res.json()
  const text = data.content?.[0]?.text || ''
  const jsonMatch = text.match(/\[[\s\S]*\]/)
  if (!jsonMatch) throw new Error('Invalid response format from API')
  return JSON.parse(jsonMatch[0])
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function CountdownBadge({ label, ms }) {
  const [remaining, setRemaining] = useState(ms)

  useEffect(() => {
    const id = setInterval(() => {
      setRemaining(prev => Math.max(0, prev - 1000))
    }, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="flex flex-col items-center gap-1">
      <span style={{ color: 'var(--color-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</span>
      <span style={{ color: 'var(--color-gold)', fontVariantNumeric: 'tabular-nums', fontSize: 28, fontWeight: 900, letterSpacing: '0.05em' }}>
        {formatCountdown(remaining)}
      </span>
    </div>
  )
}

function MultipleChoiceExercise({ exercise, onAnswer }) {
  const [selected, setSelected] = useState(null)
  const [confirmed, setConfirmed] = useState(false)

  function handleSelect(idx) {
    if (confirmed) return
    setSelected(idx)
  }

  function handleConfirm() {
    if (selected === null) return
    setConfirmed(true)
    const correct = selected === exercise.correct
    setTimeout(() => onAnswer(correct), 1100)
  }

  return (
    <div>
      <p style={{ color: 'var(--color-text)', fontSize: 18, fontWeight: 700, lineHeight: 1.5, marginBottom: 20 }}>
        {exercise.question}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {exercise.options.map((opt, i) => {
          let bg = 'var(--color-bg-elevated)'
          let border = 'var(--color-border)'
          let textColor = 'var(--color-text)'
          if (confirmed) {
            if (i === exercise.correct) { bg = 'rgba(88,204,2,0.15)'; border = 'var(--color-green)'; textColor = 'var(--color-green)' }
            else if (i === selected && i !== exercise.correct) { bg = 'rgba(255,75,75,0.15)'; border = 'var(--color-red)'; textColor = 'var(--color-red)' }
          } else if (selected === i) {
            bg = 'rgba(201,168,76,0.15)'; border = 'var(--color-gold)'; textColor = 'var(--color-gold)'
          }

          return (
            <motion.button
              key={i}
              whileTap={!confirmed ? { scale: 0.97 } : {}}
              onClick={() => handleSelect(i)}
              style={{
                background: bg,
                border: `2px solid ${border}`,
                borderRadius: 14,
                padding: '14px 16px',
                textAlign: 'left',
                color: textColor,
                fontSize: 16,
                fontWeight: 600,
                cursor: confirmed ? 'default' : 'pointer',
                minHeight: 44,
                transition: 'background 0.2s, border-color 0.2s, color 0.2s',
              }}
            >
              <span style={{ color: 'var(--color-text-muted)', marginRight: 10, fontWeight: 800 }}>
                {String.fromCharCode(65 + i)}.
              </span>
              {opt}
            </motion.button>
          )
        })}
      </div>
      {!confirmed && (
        <motion.button
          whileTap={{ scale: 0.97, y: 2 }}
          onClick={handleConfirm}
          disabled={selected === null}
          style={{
            marginTop: 20,
            width: '100%',
            padding: '15px',
            borderRadius: 14,
            fontWeight: 800,
            fontSize: 17,
            color: selected === null ? 'var(--color-text-muted)' : '#1A1A1A',
            background: selected === null ? 'var(--color-bg-elevated)' : 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
            boxShadow: selected === null ? 'none' : '0 4px 0 var(--color-gold-pressed)',
            border: selected === null ? '2px solid var(--color-border)' : 'none',
            cursor: selected === null ? 'not-allowed' : 'pointer',
            minHeight: 54,
            transition: 'all 0.2s',
          }}
        >
          Confirm Answer
        </motion.button>
      )}
      {confirmed && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginTop: 14,
            padding: '12px 14px',
            borderRadius: 12,
            background: selected === exercise.correct ? 'rgba(88,204,2,0.1)' : 'rgba(255,75,75,0.1)',
            border: `1px solid ${selected === exercise.correct ? 'var(--color-green)' : 'var(--color-red)'}`,
            color: 'var(--color-text-secondary)',
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          <span style={{ fontWeight: 700, color: selected === exercise.correct ? 'var(--color-green)' : 'var(--color-red)' }}>
            {selected === exercise.correct ? '✓ Correct! ' : '✗ Incorrect. '}
          </span>
          {exercise.explanation}
        </motion.div>
      )}
    </div>
  )
}

function TrueFalseExercise({ exercise, onAnswer }) {
  const [selected, setSelected] = useState(null)

  function handleSelect(val) {
    if (selected !== null) return
    setSelected(val)
    const correct = val === exercise.correct
    setTimeout(() => onAnswer(correct), 1100)
  }

  return (
    <div>
      <p style={{ color: 'var(--color-text)', fontSize: 18, fontWeight: 700, lineHeight: 1.5, marginBottom: 24 }}>
        {exercise.statement}
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {[true, false].map(val => {
          let bg = 'var(--color-bg-elevated)'
          let border = 'var(--color-border)'
          let textColor = 'var(--color-text)'
          if (selected !== null) {
            if (val === exercise.correct) { bg = 'rgba(88,204,2,0.15)'; border = 'var(--color-green)'; textColor = 'var(--color-green)' }
            else if (val === selected) { bg = 'rgba(255,75,75,0.15)'; border = 'var(--color-red)'; textColor = 'var(--color-red)' }
          }
          return (
            <motion.button
              key={String(val)}
              whileTap={selected === null ? { scale: 0.95 } : {}}
              onClick={() => handleSelect(val)}
              style={{
                background: bg,
                border: `2px solid ${border}`,
                borderRadius: 16,
                padding: '20px 12px',
                color: textColor,
                fontSize: 18,
                fontWeight: 800,
                cursor: selected !== null ? 'default' : 'pointer',
                minHeight: 70,
                transition: 'all 0.2s',
              }}
            >
              {val ? '✓ True' : '✗ False'}
            </motion.button>
          )
        })}
      </div>
      {selected !== null && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginTop: 14,
            padding: '12px 14px',
            borderRadius: 12,
            background: selected === exercise.correct ? 'rgba(88,204,2,0.1)' : 'rgba(255,75,75,0.1)',
            border: `1px solid ${selected === exercise.correct ? 'var(--color-green)' : 'var(--color-red)'}`,
            color: 'var(--color-text-secondary)',
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          <span style={{ fontWeight: 700, color: selected === exercise.correct ? 'var(--color-green)' : 'var(--color-red)' }}>
            {selected === exercise.correct ? '✓ Correct! ' : '✗ Incorrect. '}
          </span>
          {exercise.explanation}
        </motion.div>
      )}
    </div>
  )
}

function FillBlankExercise({ exercise, onAnswer }) {
  const [input, setInput] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [correct, setCorrect] = useState(false)

  function handleConfirm() {
    if (!input.trim() || confirmed) return
    const isCorrect = input.trim().toLowerCase() === exercise.blank.toLowerCase()
    setCorrect(isCorrect)
    setConfirmed(true)
    setTimeout(() => onAnswer(isCorrect), 1200)
  }

  const parts = exercise.template.split('___')

  return (
    <div>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: 14, marginBottom: 8 }}>
        Fill in the blank:
      </p>
      <div style={{ background: 'var(--color-bg-elevated)', borderRadius: 14, padding: '16px 14px', marginBottom: 16, border: '1px solid var(--color-border)', lineHeight: 1.8 }}>
        <span style={{ color: 'var(--color-text)', fontSize: 17, fontWeight: 600 }}>{parts[0]}</span>
        <span style={{
          display: 'inline-block', borderBottom: `2px solid ${confirmed ? (correct ? 'var(--color-green)' : 'var(--color-red)') : 'var(--color-gold)'}`,
          minWidth: 80, padding: '0 4px', margin: '0 4px', color: confirmed ? (correct ? 'var(--color-green)' : 'var(--color-red)') : 'var(--color-gold)', fontWeight: 700, fontSize: 17,
        }}>
          {confirmed ? (correct ? exercise.blank : exercise.blank) : (input || '\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0')}
        </span>
        <span style={{ color: 'var(--color-text)', fontSize: 17, fontWeight: 600 }}>{parts[1] || ''}</span>
      </div>
      <p style={{ color: 'var(--color-text-muted)', fontSize: 13, marginBottom: 12 }}>
        Hint: {exercise.hint}
      </p>
      <input
        type="text"
        value={input}
        onChange={e => !confirmed && setInput(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && handleConfirm()}
        placeholder="Type your answer..."
        disabled={confirmed}
        style={{
          width: '100%',
          padding: '14px 16px',
          borderRadius: 12,
          border: `2px solid ${confirmed ? (correct ? 'var(--color-green)' : 'var(--color-red)') : 'var(--color-border)'}`,
          background: 'var(--color-bg-elevated)',
          color: 'var(--color-text)',
          fontSize: 16,
          fontWeight: 600,
          outline: 'none',
          boxSizing: 'border-box',
          transition: 'border-color 0.2s',
        }}
      />
      {!confirmed && (
        <motion.button
          whileTap={{ scale: 0.97, y: 2 }}
          onClick={handleConfirm}
          disabled={!input.trim()}
          style={{
            marginTop: 14,
            width: '100%',
            padding: '15px',
            borderRadius: 14,
            fontWeight: 800,
            fontSize: 17,
            color: !input.trim() ? 'var(--color-text-muted)' : '#1A1A1A',
            background: !input.trim() ? 'var(--color-bg-elevated)' : 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
            boxShadow: !input.trim() ? 'none' : '0 4px 0 var(--color-gold-pressed)',
            border: !input.trim() ? '2px solid var(--color-border)' : 'none',
            cursor: !input.trim() ? 'not-allowed' : 'pointer',
            minHeight: 54,
          }}
        >
          Submit Answer
        </motion.button>
      )}
      {confirmed && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginTop: 12,
            padding: '12px 14px',
            borderRadius: 12,
            background: correct ? 'rgba(88,204,2,0.1)' : 'rgba(255,75,75,0.1)',
            border: `1px solid ${correct ? 'var(--color-green)' : 'var(--color-red)'}`,
            color: 'var(--color-text-secondary)',
            fontSize: 14,
          }}
        >
          <span style={{ fontWeight: 700, color: correct ? 'var(--color-green)' : 'var(--color-red)' }}>
            {correct ? '✓ Correct! ' : `✗ Answer: "${exercise.blank}". `}
          </span>
        </motion.div>
      )}
    </div>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function DailyChallenge() {
  const navigate = useNavigate()
  const { user, addXP, addGems } = useUser()

  const [phase, setPhase] = useState('idle') // idle | generating | active | done | already_done
  const [exercises, setExercises] = useState([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0])
  const [loadingStep, setLoadingStep] = useState(0)
  const [error, setError] = useState('')
  const [topicName, setTopicName] = useState('')
  const [xpEarned, setXpEarned] = useState(0)
  const [gemsEarned, setGemsEarned] = useState(0)
  const [floatKey, setFloatKey] = useState(0)
  const [showFloat, setShowFloat] = useState(null) // 'correct' | 'wrong'

  const msUntilMidnight = getMsUntilMidnight()

  useEffect(() => {
    const stored = localStorage.getItem('dailyChallenge')
    if (stored) {
      const data = JSON.parse(stored)
      if (data.date === getToday() && data.completed) {
        setXpEarned(data.xpEarned || 0)
        setGemsEarned(data.gemsEarned || 0)
        setPhase('already_done')
      }
    }
  }, [])

  useEffect(() => {
    if (phase !== 'generating') return
    let step = 0
    const id = setInterval(() => {
      step = (step + 1) % LOADING_MESSAGES.length
      setLoadingStep(step)
      setLoadingMsg(LOADING_MESSAGES[step])
    }, 700)
    return () => clearInterval(id)
  }, [phase])

  async function handleStart() {
    setError('')
    setPhase('generating')

    let topic = DEFAULT_TOPIC
    try {
      const topics = await db.topics.toArray()
      if (topics.length > 0) {
        topic = topics[Math.floor(Math.random() * topics.length)].name
      }
    } catch (_) {}

    setTopicName(topic)

    try {
      const exs = await generateChallengeExercises(topic)
      setExercises(exs)
      setCurrentIdx(0)
      setCorrectCount(0)
      setPhase('active')
    } catch (e) {
      setError(e.message || 'Failed to generate challenge. Check your API key in Settings.')
      setPhase('idle')
    }
  }

  function handleAnswer(correct) {
    setShowFloat(correct ? 'correct' : 'wrong')
    setFloatKey(k => k + 1)
    if (correct) setCorrectCount(c => c + 1)

    setTimeout(() => {
      setShowFloat(null)
      if (currentIdx + 1 >= exercises.length) {
        finishChallenge(correct ? correctCount + 1 : correctCount)
      } else {
        setCurrentIdx(i => i + 1)
      }
    }, 1200)
  }

  async function finishChallenge(finalCorrect) {
    const xp = finalCorrect * 20
    const perfect = finalCorrect === exercises.length
    const gems = perfect ? 50 : Math.floor(finalCorrect * 5)

    localStorage.setItem('dailyChallenge', JSON.stringify({
      date: getToday(),
      completed: true,
      xpEarned: xp,
      gemsEarned: gems,
    }))

    if (user) {
      await addXP(xp)
      await addGems(gems)
    }

    navigate('/lesson-complete', {
      state: {
        xp,
        gems,
        perfect,
        mistakes: exercises.length - finalCorrect,
        lessonTitle: 'Daily Challenge',
      },
    })
  }

  const exercise = exercises[currentIdx]

  // ── Render: already completed ────────────────────────────────────────────
  if (phase === 'already_done') {
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 0)', paddingBottom: 'env(safe-area-inset-bottom, 24px)', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid var(--color-border)' }}>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate('/home')}
            style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text)', cursor: 'pointer' }}
          >
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>
          <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-text)' }}>Daily Challenge</span>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px', textAlign: 'center' }}>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200 }}
            style={{ fontSize: 80, marginBottom: 24 }}
          >
            🏆
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            style={{ fontSize: 26, fontWeight: 900, color: 'var(--color-text)', marginBottom: 8 }}
          >
            Challenge Complete!
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            style={{ color: 'var(--color-text-secondary)', fontSize: 15, marginBottom: 28 }}
          >
            You already crushed today's challenge.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: '100%', maxWidth: 300, marginBottom: 32 }}
          >
            <div style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-accent)', borderRadius: 16, padding: '16px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 28, marginBottom: 4 }}>⚡</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--color-gold)' }}>+{xpEarned}</div>
              <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>XP Earned</div>
            </div>
            <div style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-accent)', borderRadius: 16, padding: '16px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 28, marginBottom: 4 }}>💎</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--color-purple)' }}>+{gemsEarned}</div>
              <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Gems Earned</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
            style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border-accent)', borderRadius: 20, padding: '20px 28px', textAlign: 'center', marginBottom: 28 }}
          >
            <p style={{ color: 'var(--color-text-muted)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
              Come back tomorrow in
            </p>
            <CountdownBadge label="" ms={msUntilMidnight} />
          </motion.div>

          <motion.button
            whileTap={{ scale: 0.97, y: 2 }}
            onClick={() => navigate('/home')}
            style={{ padding: '15px 40px', borderRadius: 14, fontWeight: 800, fontSize: 16, background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))', color: '#1A1A1A', boxShadow: '0 4px 0 var(--color-gold-pressed)', minHeight: 54, cursor: 'pointer', border: 'none' }}
          >
            Back to Home
          </motion.button>
        </div>
      </div>
    )
  }

  // ── Render: active challenge ─────────────────────────────────────────────
  if (phase === 'active' && exercise) {
    const progress = (currentIdx / exercises.length) * 100

    return (
      <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 0)', paddingBottom: 'env(safe-area-inset-bottom, 24px)', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ padding: '14px 16px 10px', borderBottom: '1px solid var(--color-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate('/home')}
              style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text)', fontSize: 20, cursor: 'pointer' }}
            >
              ×
            </motion.button>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-gold)' }}>
              🔥 {currentIdx + 1} / {exercises.length}
            </span>
            <div style={{ width: 44, height: 44 }} />
          </div>
          <div style={{ height: 6, background: 'var(--color-bg-elevated)', borderRadius: 99, overflow: 'hidden' }}>
            <motion.div
              animate={{ width: `${progress}%` }}
              transition={{ type: 'spring', stiffness: 120 }}
              style={{ height: '100%', borderRadius: 99, background: 'linear-gradient(90deg, var(--color-gold), var(--color-gold-hover))' }}
            />
          </div>
        </div>

        {/* Exercise */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px' }}>
          {/* Topic chip */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 99, background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.3)', marginBottom: 16 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-gold)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              🔥 Daily — {topicName}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentIdx}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
            >
              {exercise.type === 'multiple_choice' && (
                <MultipleChoiceExercise exercise={exercise} onAnswer={handleAnswer} />
              )}
              {exercise.type === 'true_false' && (
                <TrueFalseExercise exercise={exercise} onAnswer={handleAnswer} />
              )}
              {exercise.type === 'fill_blank' && (
                <FillBlankExercise exercise={exercise} onAnswer={handleAnswer} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Floating XP feedback */}
        <AnimatePresence>
          {showFloat && (
            <motion.div
              key={floatKey}
              initial={{ opacity: 1, y: 0, scale: 1 }}
              animate={{ opacity: 0, y: -60, scale: 1.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9 }}
              style={{
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontSize: 28,
                fontWeight: 900,
                color: showFloat === 'correct' ? 'var(--color-green)' : 'var(--color-red)',
                pointerEvents: 'none',
                zIndex: 100,
                textShadow: '0 2px 12px rgba(0,0,0,0.4)',
              }}
            >
              {showFloat === 'correct' ? '+20 XP ✓' : '✗'}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  // ── Render: idle / error ─────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 0)', paddingBottom: 'env(safe-area-inset-bottom, 24px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid var(--color-border)' }}>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/home')}
          style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text)', fontSize: 20, cursor: 'pointer' }}
        >
          ←
        </motion.button>
        <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-text)' }}>Daily Challenge</span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 0 24px' }}>
        {/* Banner */}
        <div style={{ position: 'relative', overflow: 'hidden', margin: '0 0 0', padding: '36px 24px 32px', background: 'linear-gradient(135deg, #1A1208 0%, #2E1F08 40%, #3A2510 100%)', borderBottom: '1px solid var(--color-border-accent)' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 70% 50%, rgba(201,168,76,0.18) 0%, transparent 65%)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', top: -30, right: -30, fontSize: 120, opacity: 0.08, pointerEvents: 'none', userSelect: 'none' }}>🔥</div>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ fontSize: 48, marginBottom: 10 }}>🔥</div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: 'var(--color-gold)', marginBottom: 6, lineHeight: 1.2 }}>
              Daily Challenge
            </h1>
            <p style={{ color: 'rgba(201,168,76,0.7)', fontSize: 15, lineHeight: 1.5, maxWidth: 280 }}>
              5 special exercises — 2× XP reward! Resets at midnight.
            </p>
          </div>
        </div>

        <div style={{ padding: '24px 16px' }}>
          {/* Rewards info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 28 }}>
            {[
              { emoji: '⚡', label: 'Up to XP', value: '100', color: 'var(--color-gold)' },
              { emoji: '💎', label: 'Bonus Gems', value: '+50', color: 'var(--color-purple)' },
              { emoji: '🔥', label: 'Multiplier', value: '×2', color: 'var(--color-red)' },
            ].map(r => (
              <div key={r.label} style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 14, padding: '14px 10px', textAlign: 'center' }}>
                <div style={{ fontSize: 22, marginBottom: 4 }}>{r.emoji}</div>
                <div style={{ fontSize: 19, fontWeight: 900, color: r.color }}>{r.value}</div>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{r.label}</div>
              </div>
            ))}
          </div>

          {/* Countdown */}
          <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 16, padding: '16px 20px', marginBottom: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-text-secondary)', fontSize: 14, fontWeight: 600 }}>Resets in</span>
            <CountdownBadge label="" ms={msUntilMidnight} />
          </div>

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ background: 'rgba(255,75,75,0.1)', border: '1px solid var(--color-red)', borderRadius: 12, padding: '12px 14px', marginBottom: 20, color: 'var(--color-red)', fontSize: 14 }}
            >
              {error}
            </motion.div>
          )}

          {/* Start button / Loading */}
          <AnimatePresence mode="wait">
            {phase === 'generating' ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '32px 24px' }}
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                  style={{ width: 48, height: 48, borderRadius: '50%', border: '3px solid var(--color-border)', borderTopColor: 'var(--color-gold)' }}
                />
                <AnimatePresence mode="wait">
                  <motion.p
                    key={loadingStep}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    style={{ color: 'var(--color-text-secondary)', fontSize: 15, fontWeight: 600 }}
                  >
                    {loadingMsg}
                  </motion.p>
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.button
                key="start"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                whileTap={{ scale: 0.97, y: 3 }}
                onClick={handleStart}
                style={{
                  width: '100%',
                  padding: '18px',
                  borderRadius: 16,
                  fontWeight: 900,
                  fontSize: 18,
                  color: '#1A1A1A',
                  background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
                  boxShadow: '0 6px 0 var(--color-gold-pressed)',
                  border: 'none',
                  cursor: 'pointer',
                  minHeight: 60,
                  letterSpacing: '0.02em',
                }}
              >
                <motion.span
                  animate={{ scale: [1, 1.04, 1] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ display: 'inline-block' }}
                >
                  Start Challenge 🔥
                </motion.span>
              </motion.button>
            )}
          </AnimatePresence>

          <p style={{ color: 'var(--color-text-muted)', fontSize: 13, textAlign: 'center', marginTop: 14 }}>
            Requires an API key in Settings
          </p>
        </div>
      </div>
    </div>
  )
}
