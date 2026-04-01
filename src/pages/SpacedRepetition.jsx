// C:\Users\PC\Desktop\DuoLearn\src\pages\SpacedRepetition.jsx

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { db } from '../lib/db'
import { useUser } from '../hooks/useUser'

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_CARDS = 15
const REVIEW_SCHEDULE_KEY = 'spacedRepetitionSchedule'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getSchedule() {
  try { return JSON.parse(localStorage.getItem(REVIEW_SCHEDULE_KEY) || '{}') }
  catch { return {} }
}

function saveSchedule(schedule) {
  localStorage.setItem(REVIEW_SCHEDULE_KEY, JSON.stringify(schedule))
}

function addDays(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

function isDue(exerciseId, schedule) {
  const next = schedule[exerciseId]
  if (!next) return true
  return new Date(next) <= new Date()
}

function extractExercisesFromLessons(lessons) {
  const exercises = []
  for (const lesson of lessons) {
    const content = lesson.content
    if (!content) continue

    const tryAdd = (ex) => {
      if (!ex || !ex.type) return
      exercises.push({
        ...ex,
        _id: ex.id || `${lesson.id}_${exercises.length}`,
        _lessonTitle: lesson.title || 'Lesson',
        _lessonId: lesson.id,
        _topicId: lesson.topicId,
      })
    }

    if (Array.isArray(content.exercises)) {
      content.exercises.forEach(tryAdd)
    }

    if (Array.isArray(content.units)) {
      for (const unit of content.units) {
        if (Array.isArray(unit.lessons)) {
          for (const ul of unit.lessons) {
            if (Array.isArray(ul.exercises)) ul.exercises.forEach(tryAdd)
          }
        }
      }
    }
  }
  return exercises
}

function getQuestionText(ex) {
  if (!ex) return ''
  if (ex.type === 'multiple_choice') return ex.question || ''
  if (ex.type === 'true_false') return ex.statement || ''
  if (ex.type === 'fill_blank') return ex.template?.replace('___', '______') || ''
  return ex.question || ex.statement || ''
}

function getAnswerText(ex) {
  if (!ex) return ''
  if (ex.type === 'multiple_choice') {
    const ans = ex.options?.[ex.correct]
    return ans ? `${String.fromCharCode(65 + ex.correct)}. ${ans}` : ''
  }
  if (ex.type === 'true_false') return ex.correct ? 'True ✓' : 'False ✗'
  if (ex.type === 'fill_blank') return ex.blank || ''
  return ''
}

function getTypeLabel(type) {
  if (type === 'multiple_choice') return 'Multiple Choice'
  if (type === 'true_false') return 'True / False'
  if (type === 'fill_blank') return 'Fill in the Blank'
  return 'Exercise'
}

// ─── Flashcard ────────────────────────────────────────────────────────────────

function Flashcard({ exercise, isFlipped, onFlip }) {
  return (
    <div
      onClick={onFlip}
      style={{ perspective: 1200, width: '100%', maxWidth: 400, aspectRatio: '3/2', cursor: 'pointer', margin: '0 auto' }}
    >
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 160, damping: 22 }}
        style={{ width: '100%', height: '100%', position: 'relative', transformStyle: 'preserve-3d' }}
      >
        {/* Front */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          borderRadius: 24,
          background: 'var(--color-bg-card)',
          border: '2px solid var(--color-gold)',
          boxShadow: '0 0 0 1px rgba(201,168,76,0.15), 0 8px 32px rgba(0,0,0,0.35)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px 20px',
          overflow: 'hidden',
        }}>
          {/* Glow overlay */}
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,76,0.08) 0%, transparent 60%)', pointerEvents: 'none', borderRadius: 24 }} />

          <div style={{ position: 'absolute', top: 14, left: 16, fontSize: 11, fontWeight: 700, color: 'var(--color-gold)', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.7 }}>
            {getTypeLabel(exercise.type)}
          </div>

          <p style={{ color: 'var(--color-text)', fontSize: 17, fontWeight: 700, textAlign: 'center', lineHeight: 1.55, zIndex: 1 }}>
            {getQuestionText(exercise)}
          </p>

          {exercise._lessonTitle && (
            <div style={{ position: 'absolute', bottom: 14, right: 16, fontSize: 11, color: 'var(--color-text-muted)', fontWeight: 600 }}>
              {exercise._lessonTitle}
            </div>
          )}

          <div style={{ position: 'absolute', bottom: 14, left: 16, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Tap to reveal</span>
          </div>
        </div>

        {/* Back */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
          borderRadius: 24,
          background: 'linear-gradient(145deg, var(--color-bg-elevated) 0%, var(--color-bg-card) 100%)',
          border: '2px solid var(--color-border-accent)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px 20px',
          overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 100%, rgba(88,204,2,0.06) 0%, transparent 65%)', borderRadius: 24, pointerEvents: 'none' }} />

          <div style={{ position: 'absolute', top: 14, left: 16, fontSize: 11, fontWeight: 700, color: 'var(--color-green)', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.7 }}>
            Answer
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: isFlipped ? 1 : 0, scale: isFlipped ? 1 : 0.92 }}
            transition={{ delay: 0.18, duration: 0.3 }}
          >
            <p style={{ color: 'var(--color-green)', fontSize: 20, fontWeight: 900, textAlign: 'center', lineHeight: 1.45, zIndex: 1 }}>
              {getAnswerText(exercise)}
            </p>
            {exercise.explanation && (
              <p style={{ color: 'var(--color-text-secondary)', fontSize: 13, textAlign: 'center', marginTop: 10, lineHeight: 1.5, fontWeight: 500 }}>
                {exercise.explanation}
              </p>
            )}
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}

// ─── Rating Buttons ──────────────────────────────────────────────────────────

function RatingButtons({ onRate }) {
  const buttons = [
    { key: 'hard', emoji: '✗', label: 'Forgot', sublabel: '+2 XP · retry soon', color: 'var(--color-red)', bg: 'rgba(255,75,75,0.1)', border: 'var(--color-red)' },
    { key: 'medium', emoji: '🤔', label: 'Almost', sublabel: '+5 XP · 2 days', color: 'var(--color-gold)', bg: 'rgba(201,168,76,0.1)', border: 'var(--color-gold)' },
    { key: 'easy', emoji: '✓', label: 'Got it', sublabel: '+15 XP · 7 days', color: 'var(--color-green)', bg: 'rgba(88,204,2,0.1)', border: 'var(--color-green)' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, padding: '0 16px' }}
    >
      {buttons.map(btn => (
        <motion.button
          key={btn.key}
          whileTap={{ scale: 0.94, y: 2 }}
          onClick={() => onRate(btn.key)}
          style={{
            background: btn.bg,
            border: `2px solid ${btn.border}`,
            borderRadius: 16,
            padding: '14px 8px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            cursor: 'pointer',
            minHeight: 80,
          }}
        >
          <span style={{ fontSize: 22 }}>{btn.emoji}</span>
          <span style={{ fontSize: 14, fontWeight: 800, color: btn.color }}>{btn.label}</span>
          <span style={{ fontSize: 10, color: 'var(--color-text-muted)', fontWeight: 600, textAlign: 'center', lineHeight: 1.3 }}>{btn.sublabel}</span>
        </motion.button>
      ))}
    </motion.div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function SpacedRepetition() {
  const navigate = useNavigate()
  const { user, addXP } = useUser()

  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [phase, setPhase] = useState('reviewing') // reviewing | done

  const [easyCount, setEasyCount] = useState(0)
  const [mediumCount, setMediumCount] = useState(0)
  const [hardCount, setHardCount] = useState(0)
  const [totalXP, setTotalXP] = useState(0)
  const [retryQueue, setRetryQueue] = useState([])

  useEffect(() => { loadCards() }, [])

  async function loadCards() {
    setLoading(true)
    try {
      const schedule = getSchedule()
      const today = new Date().toISOString().split('T')[0]
      const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString()

      // Get progress entries with mistakes
      const progressEntries = await db.progress.toArray()
      const weakLessonIds = new Set(
        progressEntries.filter(p => (p.mistakes || 0) > 0).map(p => p.lessonId)
      )

      const allLessons = await db.lessons.toArray()
      const exercises = extractExercisesFromLessons(allLessons)

      // Priority 1: exercises from lessons with mistakes
      // Priority 2: exercises due for review (not seen in 3+ days)
      const priority = []
      const secondary = []

      for (const ex of exercises) {
        const exId = String(ex._id)
        const lessonIdStr = String(ex._lessonId)

        if (weakLessonIds.has(lessonIdStr) || weakLessonIds.has(parseInt(lessonIdStr))) {
          if (isDue(exId, schedule)) priority.push(ex)
        } else {
          const nextReview = schedule[exId]
          if (!nextReview || nextReview < threeDaysAgo) {
            secondary.push(ex)
          }
        }
      }

      // Shuffle and limit
      const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b }
      const combined = [...shuffle(priority), ...shuffle(secondary)]
      const picked = combined.slice(0, MAX_CARDS)

      setCards(picked)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleRate(rating) {
    const card = cards[currentIdx]
    if (!card) return

    const exId = String(card._id)
    const schedule = getSchedule()

    let xpGain = 0
    let nextDate = null

    if (rating === 'easy') {
      xpGain = 15
      nextDate = addDays(7)
      setEasyCount(c => c + 1)
      schedule[exId] = nextDate
    } else if (rating === 'medium') {
      xpGain = 5
      nextDate = addDays(2)
      setMediumCount(c => c + 1)
      schedule[exId] = nextDate
    } else {
      xpGain = 2
      setHardCount(c => c + 1)
      // Hard: add to retry queue (don't update schedule yet)
      setRetryQueue(q => [...q, card])
    }

    saveSchedule(schedule)
    setTotalXP(x => x + xpGain)

    // Move to next
    const nextIdx = currentIdx + 1

    if (nextIdx >= cards.length) {
      // Check retry queue
      if (retryQueue.length > 0 && rating !== 'hard') {
        // Append retry cards
        setCards(prev => [...prev, ...retryQueue])
        setRetryQueue([])
        setCurrentIdx(nextIdx)
        setIsFlipped(false)
      } else if (rating === 'hard') {
        // Hard card added to queue — continue
        setCurrentIdx(nextIdx)
        setIsFlipped(false)
      } else {
        // Done
        if (user && totalXP + xpGain > 0) await addXP(totalXP + xpGain)
        setPhase('done')
      }
    } else {
      setCurrentIdx(nextIdx)
      setIsFlipped(false)
    }
  }

  const currentCard = cards[currentIdx]
  const progress = cards.length > 0 ? (currentIdx / Math.min(cards.length, MAX_CARDS)) * 100 : 0
  const displayIdx = Math.min(currentIdx + 1, MAX_CARDS)
  const displayTotal = Math.min(cards.length, MAX_CARDS)

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 'env(safe-area-inset-top, 0)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            style={{ width: 44, height: 44, borderRadius: '50%', border: '3px solid var(--color-border)', borderTopColor: 'var(--color-purple)' }} />
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 15 }}>Loading your review deck...</p>
        </div>
      </div>
    )
  }

  // ── Empty state ───────────────────────────────────────────────────────────
  if (!loading && cards.length === 0) {
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 0)', paddingBottom: 'env(safe-area-inset-bottom, 24px)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid var(--color-border)' }}>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate('/home')}
            style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text)', cursor: 'pointer' }}>
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>
          <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-text)' }}>🧠 Review</span>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px', textAlign: 'center' }}>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 180 }}
            style={{ fontSize: 80, marginBottom: 20 }}>
            🎉
          </motion.div>
          <motion.h2 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            style={{ fontSize: 26, fontWeight: 900, color: 'var(--color-text)', marginBottom: 10 }}>
            All caught up!
          </motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
            style={{ color: 'var(--color-text-secondary)', fontSize: 15, lineHeight: 1.65, maxWidth: 290, marginBottom: 28 }}>
            Your memory is sharp. No cards need review right now — check back after completing more lessons or making a few mistakes!
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 280 }}>
            <motion.button whileTap={{ scale: 0.97, y: 2 }} onClick={() => navigate('/home')}
              style={{ padding: '15px', borderRadius: 14, fontWeight: 800, fontSize: 17, color: '#1A1A1A', background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))', boxShadow: '0 4px 0 var(--color-gold-pressed)', border: 'none', cursor: 'pointer', minHeight: 54 }}>
              Back to Home
            </motion.button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => navigate('/practice')}
              style={{ padding: '15px', borderRadius: 14, fontWeight: 700, fontSize: 16, color: 'var(--color-text)', background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', cursor: 'pointer', minHeight: 44 }}>
              ⚡ Practice Mode instead
            </motion.button>
          </motion.div>
        </div>
      </div>
    )
  }

  // ── Session done ──────────────────────────────────────────────────────────
  if (phase === 'done') {
    const total = easyCount + mediumCount + hardCount
    const retentionPct = total > 0 ? Math.round(((easyCount + mediumCount) / total) * 100) : 0

    return (
      <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 0)', paddingBottom: 'env(safe-area-inset-bottom, 24px)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid var(--color-border)' }}>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate('/home')}
            style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text)', cursor: 'pointer' }}>
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>
          <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-text)' }}>Session Summary</span>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px', textAlign: 'center' }}>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}
            style={{ fontSize: 70, marginBottom: 16 }}>
            🧠
          </motion.div>
          <motion.h2 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            style={{ fontSize: 26, fontWeight: 900, color: 'var(--color-text)', marginBottom: 6 }}>
            Review Complete!
          </motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
            style={{ color: 'var(--color-text-secondary)', fontSize: 15, marginBottom: 28 }}>
            {retentionPct >= 80 ? 'Excellent retention!' : retentionPct >= 50 ? 'Good progress!' : 'Keep reviewing — you\'ll get there!'}
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            style={{ width: '100%', maxWidth: 320, marginBottom: 28 }}>

            {/* Retention bar */}
            <div style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-accent)', borderRadius: 20, padding: '18px 20px', marginBottom: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 40, fontWeight: 900, color: retentionPct >= 70 ? 'var(--color-green)' : 'var(--color-gold)' }}>
                {retentionPct}%
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>Retention Rate</div>
              <div style={{ height: 8, background: 'var(--color-bg-primary)', borderRadius: 99, overflow: 'hidden' }}>
                <motion.div initial={{ width: 0 }} animate={{ width: `${retentionPct}%` }} transition={{ delay: 0.6, duration: 0.9 }}
                  style={{ height: '100%', borderRadius: 99, background: retentionPct >= 70 ? 'var(--color-green)' : 'linear-gradient(90deg, var(--color-gold), var(--color-gold-hover))' }} />
              </div>
            </div>

            {/* Stats grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 14 }}>
              {[
                { emoji: '✓', label: 'Got it', value: easyCount, color: 'var(--color-green)' },
                { emoji: '🤔', label: 'Almost', value: mediumCount, color: 'var(--color-gold)' },
                { emoji: '✗', label: 'Forgot', value: hardCount, color: 'var(--color-red)' },
              ].map(s => (
                <div key={s.label} style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 14, padding: '14px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 20, marginBottom: 2 }}>{s.emoji}</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* XP */}
            <div style={{ background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.3)', borderRadius: 14, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <span style={{ fontSize: 22 }}>⚡</span>
              <span style={{ fontSize: 20, fontWeight: 900, color: 'var(--color-gold)' }}>+{totalXP} XP Earned</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 300 }}>
            <motion.button whileTap={{ scale: 0.97, y: 2 }} onClick={() => { loadCards(); setPhase('reviewing'); setEasyCount(0); setMediumCount(0); setHardCount(0); setTotalXP(0); setRetryQueue([]) }}
              style={{ padding: '15px', borderRadius: 14, fontWeight: 800, fontSize: 17, color: '#1A1A1A', background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))', boxShadow: '0 4px 0 var(--color-gold-pressed)', border: 'none', cursor: 'pointer', minHeight: 54 }}>
              Review Again 🧠
            </motion.button>
            <button onClick={() => navigate('/home')}
              style={{ padding: '15px', borderRadius: 14, fontWeight: 600, fontSize: 16, color: 'var(--color-text-secondary)', background: 'transparent', border: 'none', cursor: 'pointer', minHeight: 44 }}>
              Back to Home
            </button>
          </motion.div>
        </div>
      </div>
    )
  }

  // ── Reviewing ─────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 0)', paddingBottom: 'env(safe-area-inset-bottom, 24px)', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <div style={{ borderBottom: '1px solid var(--color-border)', padding: '12px 16px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate('/home')}
            style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text)', cursor: 'pointer' }}>
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>
          <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--color-text)' }}>🧠 Review</span>
          <div style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 99, padding: '6px 12px' }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--color-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
              {displayIdx} / {displayTotal}
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ height: 6, background: 'var(--color-bg-elevated)', borderRadius: 99, overflow: 'hidden' }}>
          <motion.div
            animate={{ width: `${progress}%` }}
            transition={{ type: 'spring', stiffness: 120 }}
            style={{ height: '100%', borderRadius: 99, background: 'linear-gradient(90deg, var(--color-purple), var(--color-blue))' }}
          />
        </div>
      </div>

      {/* Card area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px 16px 16px', gap: 24, overflowY: 'auto' }}>

        {/* Mini stats */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
          {[
            { label: 'Easy', count: easyCount, color: 'var(--color-green)' },
            { label: 'Medium', count: mediumCount, color: 'var(--color-gold)' },
            { label: 'Hard', count: hardCount, color: 'var(--color-red)' },
          ].map(s => (
            <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: 16, fontWeight: 900, color: s.color }}>{s.count}</span>
              <span style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 600 }}>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Flashcard */}
        <AnimatePresence mode="wait">
          {currentCard && (
            <motion.div
              key={currentIdx}
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -18, scale: 0.97 }}
              transition={{ duration: 0.22 }}
            >
              <Flashcard
                exercise={currentCard}
                isFlipped={isFlipped}
                onFlip={() => setIsFlipped(f => !f)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Flip hint or rating buttons */}
        <AnimatePresence mode="wait">
          {!isFlipped ? (
            <motion.div
              key="hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ textAlign: 'center' }}
            >
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setIsFlipped(true)}
                style={{
                  padding: '14px 32px',
                  borderRadius: 14,
                  fontWeight: 700,
                  fontSize: 16,
                  color: 'var(--color-text)',
                  background: 'var(--color-bg-elevated)',
                  border: '2px solid var(--color-border-accent)',
                  cursor: 'pointer',
                  minHeight: 50,
                }}
              >
                Reveal Answer ↓
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="rating"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13, fontWeight: 600, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                How did you do?
              </p>
              <RatingButtons onRate={handleRate} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Spacer for bottom padding */}
        <div style={{ height: 8 }} />
      </div>
    </div>
  )
}
