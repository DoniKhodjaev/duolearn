// C:\Users\PC\Desktop\DuoLearn\src\pages\PracticeMode.jsx

import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { db } from '../lib/db'
import { useUser } from '../hooks/useUser'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function extractExercises(lessons) {
  const exercises = []
  for (const lesson of lessons) {
    const content = lesson.content
    if (!content) continue

    // Support both content.exercises and content.units[].lessons[].exercises
    if (Array.isArray(content.exercises)) {
      for (const ex of content.exercises) {
        if (ex.type === 'multiple_choice' || ex.type === 'true_false') {
          exercises.push({ ...ex, _lessonTitle: lesson.title, _topicId: lesson.topicId })
        }
      }
    }
    if (Array.isArray(content.units)) {
      for (const unit of content.units) {
        if (Array.isArray(unit.lessons)) {
          for (const ul of unit.lessons) {
            if (Array.isArray(ul.exercises)) {
              for (const ex of ul.exercises) {
                if (ex.type === 'multiple_choice' || ex.type === 'true_false') {
                  exercises.push({ ...ex, _lessonTitle: lesson.title, _topicId: lesson.topicId })
                }
              }
            }
          }
        }
      }
    }
  }
  return exercises
}

const SESSION_SIZE = 10

// ─── Sub-components ──────────────────────────────────────────────────────────

function FloatingText({ text, color, trigger }) {
  const [visible, setVisible] = useState(false)
  const [key, setKey] = useState(0)

  useEffect(() => {
    if (!trigger) return
    setKey(k => k + 1)
    setVisible(true)
    const t = setTimeout(() => setVisible(false), 900)
    return () => clearTimeout(t)
  }, [trigger])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={key}
          initial={{ opacity: 1, y: 0, scale: 1 }}
          animate={{ opacity: 0, y: -56, scale: 1.25 }}
          exit={{}}
          transition={{ duration: 0.85 }}
          style={{
            position: 'fixed',
            top: '45%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            fontSize: 30,
            fontWeight: 900,
            color,
            pointerEvents: 'none',
            zIndex: 200,
            textShadow: '0 2px 14px rgba(0,0,0,0.5)',
          }}
        >
          {text}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function MultipleChoiceCard({ exercise, onAnswer, disabled }) {
  const [selected, setSelected] = useState(null)
  const [revealed, setRevealed] = useState(false)

  function handleSelect(idx) {
    if (revealed || disabled) return
    setSelected(idx)
    setRevealed(true)
    const correct = idx === exercise.correct
    setTimeout(() => onAnswer(correct), 900)
  }

  const optionLabels = ['A', 'B', 'C', 'D']

  return (
    <div>
      <p style={{ color: 'var(--color-text)', fontSize: 18, fontWeight: 700, lineHeight: 1.55, marginBottom: 20 }}>
        {exercise.question}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {exercise.options.map((opt, i) => {
          let bg = 'var(--color-bg-elevated)'
          let border = 'var(--color-border)'
          let col = 'var(--color-text)'

          if (revealed) {
            if (i === exercise.correct) { bg = 'rgba(88,204,2,0.15)'; border = 'var(--color-green)'; col = 'var(--color-green)' }
            else if (i === selected && i !== exercise.correct) { bg = 'rgba(255,75,75,0.15)'; border = 'var(--color-red)'; col = 'var(--color-red)' }
          }

          return (
            <motion.button
              key={i}
              whileTap={!revealed ? { scale: 0.97 } : {}}
              onClick={() => handleSelect(i)}
              style={{
                background: bg,
                border: `2px solid ${border}`,
                borderRadius: 14,
                padding: '14px 16px',
                textAlign: 'left',
                color: col,
                fontSize: 16,
                fontWeight: 600,
                cursor: revealed ? 'default' : 'pointer',
                minHeight: 50,
                transition: 'background 0.18s, border-color 0.18s, color 0.18s',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <span style={{ color: 'var(--color-text-muted)', fontWeight: 800, fontSize: 13, flexShrink: 0 }}>
                {optionLabels[i]}.
              </span>
              {opt}
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

function TrueFalseCard({ exercise, onAnswer, disabled }) {
  const [selected, setSelected] = useState(null)

  function handleSelect(val) {
    if (selected !== null || disabled) return
    setSelected(val)
    const correct = val === exercise.correct
    setTimeout(() => onAnswer(correct), 900)
  }

  return (
    <div>
      <div style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-accent)', borderRadius: 16, padding: '20px 16px', marginBottom: 24 }}>
        <p style={{ color: 'var(--color-text)', fontSize: 17, fontWeight: 700, lineHeight: 1.55, textAlign: 'center' }}>
          {exercise.statement}
        </p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {[true, false].map(val => {
          let bg = 'var(--color-bg-elevated)'
          let border = 'var(--color-border)'
          let col = 'var(--color-text)'
          if (selected !== null) {
            if (val === exercise.correct) { bg = 'rgba(88,204,2,0.15)'; border = 'var(--color-green)'; col = 'var(--color-green)' }
            else if (val === selected) { bg = 'rgba(255,75,75,0.15)'; border = 'var(--color-red)'; col = 'var(--color-red)' }
          }
          return (
            <motion.button
              key={String(val)}
              whileTap={selected === null ? { scale: 0.94 } : {}}
              onClick={() => handleSelect(val)}
              style={{
                background: bg,
                border: `2px solid ${border}`,
                borderRadius: 16,
                padding: '20px 10px',
                color: col,
                fontSize: 18,
                fontWeight: 800,
                cursor: selected !== null ? 'default' : 'pointer',
                minHeight: 70,
                transition: 'all 0.18s',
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
            background: selected === exercise.correct ? 'rgba(88,204,2,0.08)' : 'rgba(255,75,75,0.08)',
            border: `1px solid ${selected === exercise.correct ? 'var(--color-green)' : 'var(--color-red)'}`,
            color: 'var(--color-text-secondary)',
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          <span style={{ fontWeight: 700, color: selected === exercise.correct ? 'var(--color-green)' : 'var(--color-red)' }}>
            {selected === exercise.correct ? '✓ Correct! ' : `✗ Answer: ${exercise.correct ? 'True' : 'False'}. `}
          </span>
          {exercise.explanation || ''}
        </motion.div>
      )}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function PracticeMode() {
  const navigate = useNavigate()
  const { user, addXP } = useUser()

  const [allExercises, setAllExercises] = useState([])    // all available
  const [topics, setTopics] = useState([])
  const [selectedTopicId, setSelectedTopicId] = useState('all')
  const [loading, setLoading] = useState(true)

  const [sessionExercises, setSessionExercises] = useState([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [lastCorrect, setLastCorrect] = useState(null)

  const [sessionCorrect, setSessionCorrect] = useState(0)
  const [sessionTotal, setSessionTotal] = useState(0)
  const [sessionXP, setSessionXP] = useState(0)
  const [phase, setPhase] = useState('playing') // playing | session_done

  // Floating feedback triggers
  const [correctTrigger, setCorrectTrigger] = useState(0)
  const [wrongTrigger, setWrongTrigger] = useState(0)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    setLoading(true)
    try {
      const allTopics = await db.topics.toArray()
      setTopics(allTopics)

      const allLessons = await db.lessons.toArray()
      const exs = extractExercises(allLessons)
      setAllExercises(exs)
      startSession(exs, 'all')
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  function startSession(exercises, topicId) {
    let pool = exercises
    if (topicId !== 'all') {
      pool = exercises.filter(e => String(e._topicId) === String(topicId))
    }
    if (pool.length === 0) {
      setSessionExercises([])
      return
    }
    const picked = shuffle(pool).slice(0, SESSION_SIZE)
    setSessionExercises(picked)
    setCurrentIdx(0)
    setAnswered(false)
    setLastCorrect(null)
    setSessionCorrect(0)
    setSessionTotal(0)
    setSessionXP(0)
    setPhase('playing')
  }

  function handleTopicChange(topicId) {
    setSelectedTopicId(topicId)
    startSession(allExercises, topicId)
  }

  async function handleAnswer(correct) {
    if (answered) return
    setAnswered(true)
    setLastCorrect(correct)

    const newTotal = sessionTotal + 1
    const newCorrect = correct ? sessionCorrect + 1 : sessionCorrect
    const xp = correct ? 10 : 0
    const newXP = sessionXP + xp

    setSessionTotal(newTotal)
    setSessionCorrect(newCorrect)
    setSessionXP(newXP)

    if (correct) setCorrectTrigger(t => t + 1)
    else setWrongTrigger(t => t + 1)

    if (newTotal >= SESSION_SIZE) {
      setTimeout(async () => {
        if (user && newXP > 0) await addXP(newXP)
        setPhase('session_done')
      }, 1100)
    }
  }

  function handleNext() {
    if (currentIdx + 1 >= sessionExercises.length) {
      setPhase('session_done')
      return
    }
    setCurrentIdx(i => i + 1)
    setAnswered(false)
    setLastCorrect(null)
  }

  async function handleKeepGoing() {
    if (user && sessionXP > 0) await addXP(sessionXP)
    startSession(allExercises, selectedTopicId)
  }

  const exercise = sessionExercises[currentIdx]
  const accuracy = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 0
  const progressPct = sessionTotal > 0 ? (sessionTotal / SESSION_SIZE) * 100 : 0

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 'env(safe-area-inset-top, 0)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            style={{ width: 44, height: 44, borderRadius: '50%', border: '3px solid var(--color-border)', borderTopColor: 'var(--color-gold)' }}
          />
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 15 }}>Loading exercises...</p>
        </div>
      </div>
    )
  }

  // ── Empty state ───────────────────────────────────────────────────────────
  if (!loading && allExercises.length === 0) {
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 0)', paddingBottom: 'env(safe-area-inset-bottom, 24px)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid var(--color-border)' }}>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate('/home')}
            style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text)', cursor: 'pointer' }}>
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>
          <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-text)' }}>⚡ Practice Mode</span>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px', textAlign: 'center' }}>
          <div style={{ fontSize: 72, marginBottom: 20 }}>📚</div>
          <h2 style={{ fontSize: 24, fontWeight: 900, color: 'var(--color-text)', marginBottom: 10 }}>No exercises yet</h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 15, lineHeight: 1.6, maxWidth: 280, marginBottom: 28 }}>
            Create your first topic and generate a course to start practicing.
          </p>
          <motion.button
            whileTap={{ scale: 0.97, y: 2 }}
            onClick={() => navigate('/explore')}
            style={{ padding: '15px 36px', borderRadius: 14, fontWeight: 800, fontSize: 17, color: '#1A1A1A', background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))', boxShadow: '0 4px 0 var(--color-gold-pressed)', border: 'none', cursor: 'pointer', minHeight: 54 }}
          >
            Explore Topics →
          </motion.button>
        </div>
      </div>
    )
  }

  // ── Session complete ──────────────────────────────────────────────────────
  if (phase === 'session_done') {
    const acc = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 0
    const grade = acc >= 90 ? { emoji: '🏆', label: 'Excellent!', color: 'var(--color-gold)' }
      : acc >= 70 ? { emoji: '🎉', label: 'Great job!', color: 'var(--color-green)' }
      : acc >= 50 ? { emoji: '👍', label: 'Keep going!', color: 'var(--color-blue)' }
      : { emoji: '💪', label: 'Keep practicing!', color: 'var(--color-text-secondary)' }

    return (
      <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 0)', paddingBottom: 'env(safe-area-inset-bottom, 24px)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid var(--color-border)' }}>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate('/home')}
            style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text)', cursor: 'pointer' }}>
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>
          <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-text)' }}>Session Complete</span>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px', textAlign: 'center' }}>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }} style={{ fontSize: 72, marginBottom: 16 }}>
            {grade.emoji}
          </motion.div>
          <motion.h2 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            style={{ fontSize: 26, fontWeight: 900, color: grade.color, marginBottom: 6 }}>
            {grade.label}
          </motion.h2>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
            style={{ width: '100%', maxWidth: 300, marginBottom: 28 }}>
            {/* Accuracy ring */}
            <div style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-accent)', borderRadius: 20, padding: '20px', marginBottom: 16 }}>
              <div style={{ fontSize: 48, fontWeight: 900, color: 'var(--color-gold)' }}>{acc}%</div>
              <div style={{ fontSize: 13, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Accuracy</div>
              <div style={{ height: 8, background: 'var(--color-bg-primary)', borderRadius: 99, marginTop: 12, overflow: 'hidden' }}>
                <motion.div initial={{ width: 0 }} animate={{ width: `${acc}%` }} transition={{ delay: 0.5, duration: 0.8 }}
                  style={{ height: '100%', borderRadius: 99, background: 'linear-gradient(90deg, var(--color-gold), var(--color-gold-hover))' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { emoji: '✓', label: 'Correct', value: sessionCorrect, color: 'var(--color-green)' },
                { emoji: '✗', label: 'Wrong', value: sessionTotal - sessionCorrect, color: 'var(--color-red)' },
                { emoji: '⚡', label: 'XP Earned', value: `+${sessionXP}`, color: 'var(--color-gold)' },
                { emoji: '📊', label: 'Answered', value: sessionTotal, color: 'var(--color-blue)' },
              ].map(s => (
                <div key={s.label} style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 14, padding: '14px 10px', textAlign: 'center' }}>
                  <div style={{ fontSize: 20 }}>{s.emoji}</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 300 }}>
            <motion.button
              whileTap={{ scale: 0.97, y: 2 }}
              onClick={handleKeepGoing}
              style={{ padding: '15px', borderRadius: 14, fontWeight: 800, fontSize: 17, color: '#1A1A1A', background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))', boxShadow: '0 4px 0 var(--color-gold-pressed)', border: 'none', cursor: 'pointer', minHeight: 54 }}
            >
              Keep Going ⚡
            </motion.button>
            <button
              onClick={() => navigate('/home')}
              style={{ padding: '15px', borderRadius: 14, fontWeight: 600, fontSize: 16, color: 'var(--color-text-secondary)', background: 'transparent', border: 'none', cursor: 'pointer', minHeight: 44 }}
            >
              Finish
            </button>
          </motion.div>
        </div>
      </div>
    )
  }

  // ── Playing ───────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 0)', paddingBottom: 'env(safe-area-inset-bottom, 24px)', display: 'flex', flexDirection: 'column' }}>
      {/* Floating feedback */}
      <FloatingText text="+10 XP ✓" color="var(--color-green)" trigger={correctTrigger} />
      <FloatingText text="✗" color="var(--color-red)" trigger={wrongTrigger} />

      {/* Header */}
      <div style={{ borderBottom: '1px solid var(--color-border)', padding: '12px 16px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate('/home')}
            style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text)', cursor: 'pointer' }}>
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--color-text)' }}>⚡ Practice</span>
          </div>

          {/* Topic filter dropdown */}
          <select
            value={selectedTopicId}
            onChange={e => handleTopicChange(e.target.value)}
            style={{
              background: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-border)',
              borderRadius: 10,
              color: 'var(--color-text)',
              fontSize: 13,
              fontWeight: 600,
              padding: '6px 10px',
              cursor: 'pointer',
              maxWidth: 120,
              outline: 'none',
              minHeight: 36,
            }}
          >
            <option value="all">All Topics</option>
            {topics.map(t => (
              <option key={t.id} value={String(t.id)}>{t.name}</option>
            ))}
          </select>
        </div>

        {/* Stats bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
            Q {sessionTotal + 1}
          </span>
          <div style={{ flex: 1, height: 6, background: 'var(--color-bg-elevated)', borderRadius: 99, overflow: 'hidden' }}>
            <motion.div
              animate={{ width: `${progressPct}%` }}
              transition={{ type: 'spring', stiffness: 100 }}
              style={{ height: '100%', borderRadius: 99, background: accuracy >= 70 ? 'var(--color-green)' : accuracy >= 40 ? 'var(--color-gold)' : 'var(--color-red)' }}
            />
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: sessionCorrect > 0 ? 'var(--color-green)' : 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
            {sessionCorrect}/{sessionTotal}
          </span>
        </div>
      </div>

      {/* Exercise */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px 16px' }}>
        {sessionExercises.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🔍</div>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 16 }}>No exercises for this topic.</p>
            <button onClick={() => handleTopicChange('all')}
              style={{ marginTop: 16, padding: '10px 24px', borderRadius: 12, border: 'none', background: 'var(--color-bg-elevated)', color: 'var(--color-gold)', fontWeight: 700, cursor: 'pointer', fontSize: 15 }}>
              Show All Topics
            </button>
          </div>
        ) : exercise ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIdx}
              initial={{ opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -28 }}
              transition={{ duration: 0.22 }}
            >
              {/* Source label */}
              {exercise._lessonTitle && (
                <div style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', background: 'var(--color-bg-elevated)', padding: '3px 10px', borderRadius: 99, border: '1px solid var(--color-border)' }}>
                    {exercise._lessonTitle}
                  </span>
                </div>
              )}

              {exercise.type === 'multiple_choice' && (
                <MultipleChoiceCard exercise={exercise} onAnswer={handleAnswer} disabled={answered} />
              )}
              {exercise.type === 'true_false' && (
                <TrueFalseCard exercise={exercise} onAnswer={handleAnswer} disabled={answered} />
              )}
            </motion.div>
          </AnimatePresence>
        ) : null}
      </div>

      {/* Next button */}
      <AnimatePresence>
        {answered && phase === 'playing' && sessionTotal < SESSION_SIZE && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            style={{ padding: '12px 16px', borderTop: '1px solid var(--color-border)' }}
          >
            <motion.button
              whileTap={{ scale: 0.97, y: 2 }}
              onClick={handleNext}
              style={{
                width: '100%',
                padding: '15px',
                borderRadius: 14,
                fontWeight: 800,
                fontSize: 17,
                color: '#1A1A1A',
                background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
                boxShadow: '0 4px 0 var(--color-gold-pressed)',
                border: 'none',
                cursor: 'pointer',
                minHeight: 54,
              }}
            >
              Next →
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
