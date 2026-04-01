import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MultipleChoice } from './exercises/MultipleChoice'
import { TrueFalse } from './exercises/TrueFalse'
import { FillBlank } from './exercises/FillBlank'
import { MatchPairs } from './exercises/MatchPairs'
import { ArrangeWords } from './exercises/ArrangeWords'
import { TheoryCard } from './TheoryCard'
import { HeartDisplay } from '../ui/HeartDisplay'
import { ProgressBar } from '../ui/ProgressBar'
import { XPBurst } from '../ui/XPBurst'
import { NoteModal } from '../ui/NoteModal'
import { useSound } from '../../hooks/useSound'
import { CloseIcon, NoteIcon, RobotIcon } from '../ui/Icon'

export function LessonFlow({ lesson, hearts, onHeartLost, onComplete, onQuit, topicId, xpMultiplier = 1 }) {
  const [phase, setPhase] = useState('theory')
  const [currentEx, setCurrentEx] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [isCorrect, setIsCorrect] = useState(null)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [selectedValue, setSelectedValue] = useState(null)
  const [mistakes, setMistakes] = useState(0)
  const [showXP, setShowXP] = useState(false)
  const [shaking, setShaking] = useState(false)
  const [showNote, setShowNote] = useState(false)
  const [aiExplaining, setAiExplaining] = useState(false)
  const [aiExplanation, setAiExplanation] = useState('')
  const [listening, setListening] = useState(false)
  const sounds = useSound()

  const exercises = lesson.exercises || []
  const total = exercises.length

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e) {
      if (phase !== 'exercises') return
      const ex = exercises[currentEx]
      if (!ex || answered) {
        if (e.key === 'Enter' || e.key === 'ArrowRight') handleNext()
        return
      }
      if (ex.type === 'multiple_choice') {
        const idx = parseInt(e.key) - 1
        if (idx >= 0 && idx < (ex.options?.length || 0)) handleAnswer(idx)
      }
      if (ex.type === 'true_false') {
        if (e.key === 't' || e.key === 'T' || e.key === '1') handleAnswer(true)
        if (e.key === 'f' || e.key === 'F' || e.key === '2') handleAnswer(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, currentEx, answered, exercises])

  function handleAnswer(value) {
    const ex = exercises[currentEx]
    let correct = false

    if (ex.type === 'multiple_choice') { setSelectedIndex(value); correct = value === ex.correct }
    else if (ex.type === 'true_false') { setSelectedValue(value); correct = value === ex.correct }
    else if (ex.type === 'fill_blank') correct = value.toLowerCase().trim() === ex.blank?.toLowerCase().trim()
    else if (ex.type === 'arrange_words') correct = value
    else if (ex.type === 'match_pairs') correct = value

    setIsCorrect(correct)
    setAnswered(true)

    if (correct) {
      sounds.correct()
      if (navigator.vibrate) navigator.vibrate(50)
      setShowXP(true)
      setTimeout(() => setShowXP(false), 1200)
    } else {
      sounds.wrong()
      if (navigator.vibrate) navigator.vibrate([100, 50, 100])
      setMistakes(m => m + 1)
      onHeartLost()
      setShaking(true)
      setTimeout(() => setShaking(false), 500)
    }
  }

  async function getAIExplanation() {
    const apiKey = localStorage.getItem('anthropicKey')
    if (!apiKey || aiExplaining || aiExplanation) return
    const ex = exercises[currentEx]
    setAiExplaining(true)
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 200,
          system: 'You are a friendly tutor. Explain why the correct answer is right in 2-3 sentences. Be concise and clear. Match the language of the question.',
          messages: [{
            role: 'user',
            content: `Question: ${ex.question || ex.statement || ex.template}\nCorrect answer: ${
              ex.type === 'multiple_choice' ? ex.options?.[ex.correct] :
              ex.type === 'true_false' ? (ex.correct ? 'TRUE' : 'FALSE') :
              ex.blank || ''
            }\nExplain why this is correct.`,
          }],
        }),
      })
      const data = await res.json()
      setAiExplanation(data.content?.[0]?.text || '')
    } catch {
      setAiExplanation('Could not load explanation.')
    } finally {
      setAiExplaining(false)
    }
  }

  function startVoiceInput() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return
    const recognition = new SR()
    recognition.lang = localStorage.getItem('appLanguage') === 'ru' ? 'ru-RU' : 'en-US'
    recognition.onstart = () => setListening(true)
    recognition.onend = () => setListening(false)
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      handleAnswer(transcript)
    }
    recognition.start()
  }

  function handleNext() {
    if (currentEx + 1 >= total) {
      sounds.lessonComplete()
      onComplete(mistakes)
    } else {
      setCurrentEx(c => c + 1)
      setAnswered(false)
      setIsCorrect(null)
      setSelectedIndex(null)
      setSelectedValue(null)
      setAiExplanation('')
    }
  }

  const ex = exercises[currentEx]
  const xpAmount = 10 * xpMultiplier

  if (phase === 'theory') {
    return (
      <div className="flex flex-col h-full p-4" style={{ paddingTop: 'env(safe-area-inset-top, 16px)' }}>
        <div className="flex items-center gap-4 mb-6">
          <button className="p-2 touch-manipulation" style={{ color: 'var(--color-text-secondary)' }} onClick={onQuit}>
            <CloseIcon size={20} color="var(--color-text-secondary)" />
          </button>
          <h2 className="font-bold text-lg flex-1 truncate" style={{ color: 'var(--color-text)' }}>{lesson.title}</h2>
        </div>
        <TheoryCard theory={lesson.theory} onContinue={() => setPhase('exercises')} />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full" style={{ paddingTop: 'env(safe-area-inset-top, 0)', background: 'var(--color-bg-primary)' }}>
      <XPBurst amount={xpAmount} visible={showXP} />

      {/* Note modal */}
      <NoteModal
        show={showNote}
        onClose={() => setShowNote(false)}
        topicId={topicId}
        lessonId={lesson.id}
        questionIndex={currentEx}
      />

      {/* Header */}
      <div className="flex items-center gap-3 p-4 pb-2">
        <button className="p-2 touch-manipulation" style={{ color: 'var(--color-text-secondary)', minWidth: 44, minHeight: 44 }} onClick={onQuit}>
          <CloseIcon size={20} color="var(--color-text-secondary)" />
        </button>
        <ProgressBar value={currentEx} max={total} className="flex-1" />
        <div className="flex items-center gap-2">
          {xpMultiplier > 1 && (
            <span className="text-xs font-bold px-2 py-1 rounded-full"
              style={{ background: 'var(--color-gold)', color: '#1A1A1A' }}>×{xpMultiplier}</span>
          )}
          <HeartDisplay hearts={hearts} />
          <button className="p-1 touch-manipulation" onClick={() => setShowNote(true)} title="Add note (N)">
            <NoteIcon size={20} color="var(--color-text-secondary)" />
          </button>
        </div>
      </div>

      {/* Exercise */}
      <div className="flex-1 overflow-y-auto p-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentEx}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0, ...(shaking ? { x: [-10, 10, -10, 0] } : {}) }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.25 }}
          >
            {ex && renderExercise(ex, answered, isCorrect, selectedIndex, selectedValue, handleAnswer, listening, startVoiceInput)}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Keyboard hint (desktop) */}
      {ex?.type === 'multiple_choice' && !answered && (
        <div className="px-4 pb-2 text-center hidden md:block">
          <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Press 1–{ex.options?.length} to answer · Enter to continue</span>
        </div>
      )}

      {/* Feedback footer */}
      <AnimatePresence>
        {answered && (
          <motion.div
            className="rounded-t-3xl border-t-2 p-4"
            style={{
              background: isCorrect ? 'rgba(88,204,2,0.08)' : 'rgba(255,75,75,0.08)',
              borderColor: isCorrect ? 'var(--color-green)' : 'var(--color-red)',
            }}
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
          >
            <div className="flex items-start gap-3 mb-3">
              <span className="text-3xl flex-shrink-0">{isCorrect ? '🎉' : '💔'}</span>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-lg" style={{ color: isCorrect ? 'var(--color-green)' : 'var(--color-red)' }}>
                  {isCorrect ? 'Correct!' : 'Incorrect'}
                </div>
                {ex.explanation && (
                  <div className="text-sm mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>{ex.explanation}</div>
                )}
                {/* AI explanation */}
                {!isCorrect && (
                  <div className="mt-2">
                    {aiExplanation ? (
                      <motion.div
                        className="text-sm p-3 rounded-xl"
                        style={{ background: 'var(--color-bg-elevated)', color: 'var(--color-text-secondary)' }}
                        initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                      >
                        🤖 {aiExplanation}
                      </motion.div>
                    ) : (
                      <button
                        className="text-xs px-3 py-1.5 rounded-full touch-manipulation"
                        style={{ background: 'var(--color-bg-elevated)', color: 'var(--color-blue)' }}
                        onClick={getAIExplanation}
                        disabled={aiExplaining}
                      >
                        {aiExplaining ? '⏳ Explaining...' : '🤖 Explain why'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
            <motion.button
              className="w-full p-4 rounded-btn font-bold text-white text-lg touch-manipulation"
              style={{
                background: isCorrect ? 'var(--color-green)' : 'var(--color-red)',
                boxShadow: `0 4px 0 ${isCorrect ? '#2d6e00' : '#a02020'}`,
                minHeight: 56,
              }}
              whileTap={{ scale: 0.97, y: 2 }}
              onClick={handleNext}
            >
              {currentEx + 1 >= total ? 'Finish Lesson 🎓' : 'Continue →'}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function renderExercise(ex, answered, isCorrect, selectedIndex, selectedValue, onAnswer, listening, onVoice) {
  switch (ex.type) {
    case 'multiple_choice':
      return <MultipleChoice exercise={ex} onAnswer={onAnswer} answered={answered} selectedIndex={selectedIndex} />
    case 'true_false':
      return <TrueFalse exercise={ex} onAnswer={onAnswer} answered={answered} selectedValue={selectedValue} />
    case 'fill_blank':
      return <FillBlank exercise={ex} onAnswer={onAnswer} answered={answered} isCorrect={isCorrect} listening={listening} onVoice={onVoice} />
    case 'match_pairs':
      return <MatchPairs exercise={ex} onAnswer={onAnswer} answered={answered} />
    case 'arrange_words':
      return <ArrangeWords exercise={ex} onAnswer={onAnswer} answered={answered} isCorrect={isCorrect} />
    default:
      return <MultipleChoice exercise={ex} onAnswer={onAnswer} answered={answered} selectedIndex={selectedIndex} />
  }
}
