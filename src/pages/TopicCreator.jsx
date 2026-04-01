import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { generateCourse } from '../lib/ai'
import { db } from '../lib/db'
import { t } from '../lib/i18n'

const LEVELS = ['Beginner', 'Intermediate', 'Advanced']
const FUN_MESSAGES = [
  'Designing your curriculum...', 'Building lesson structure...', 'Crafting exercises...',
  'Adding theory cards...', 'Generating quiz questions...', 'Polishing the course...',
  'Almost done!', 'Finalizing...',
]

export function TopicCreator({ lang }) {
  const navigate = useNavigate()
  const location = useLocation()
  const prefill = location.state?.prefill

  const [topicName, setTopicName] = useState(prefill?.name || '')
  const [level, setLevel] = useState('Beginner')
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const msgInterval = { current: null }

  async function handleGenerate(e) {
    e.preventDefault()
    const apiKey = localStorage.getItem('anthropicKey')
    if (!apiKey) { setError(t(lang, 'noApiKey')); return }
    if (!topicName.trim()) return

    setGenerating(true)
    setError('')
    let msgIdx = 0

    const interval = setInterval(() => {
      setMessage(FUN_MESSAGES[msgIdx % FUN_MESSAGES.length])
      msgIdx++
    }, 1200)

    try {
      const appLang = localStorage.getItem('appLanguage') || lang
      const course = await generateCourse(
        topicName, level, appLang, apiKey,
        (pct, msg) => { setProgress(pct); setMessage(msg) }
      )

      clearInterval(interval)
      setProgress(100)
      setMessage('Course ready!')

      // Save to DB
      const topicId = await db.topics.add({
        name: topicName,
        language: appLang,
        level,
        createdAt: new Date().toISOString(),
        lessonsGenerated: course.units?.reduce((acc, u) => acc + u.lessons.length, 0) || 0,
        course,
      })

      // Save individual lessons
      let index = 0
      for (const unit of (course.units || [])) {
        for (const lesson of unit.lessons) {
          await db.lessons.add({
            topicId,
            index: index++,
            title: lesson.title,
            type: lesson.type,
            content: lesson,
            completed: false,
            score: 0,
          })
        }
      }

      await new Promise(r => setTimeout(r, 600))
      navigate('/home')
    } catch (err) {
      clearInterval(interval)
      setError(err.message || t(lang, 'generationError'))
    } finally {
      setGenerating(false)
    }
  }

  if (generating) {
    return (
      <div className="min-h-dvh bg-bg-primary flex flex-col items-center justify-center p-8"
        style={{ paddingTop: 'env(safe-area-inset-top, 24px)' }}>
        <motion.div
          className="w-24 h-24 rounded-full border-4 border-gold/20 border-t-gold mb-8"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
        <div className="text-5xl font-black text-gold mb-4">{progress}%</div>
        <div className="text-white font-bold text-xl mb-2">Generating your course</div>
        <motion.div
          key={message}
          className="text-text-secondary text-center"
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {message}
        </motion.div>

        <div className="w-full max-w-xs mt-8 h-2 bg-bg-elevated rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gold"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-dvh bg-bg-primary"
      style={{ paddingTop: 'env(safe-area-inset-top, 0)' }}>

      {/* Header */}
      <div className="flex items-center gap-4 px-4 py-4 border-b border-border-subtle"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}>
        <button className="p-2 touch-manipulation" onClick={() => navigate(-1)}>
          <BackIcon size={20} color="var(--color-text-secondary)" />
        </button>
        <h1 className="text-xl font-black text-white">{t(lang, 'createTopic')}</h1>
      </div>

      <form onSubmit={handleGenerate} className="flex-1 p-6 space-y-6">
        {/* Topic name */}
        <div>
          <label className="text-text-secondary text-sm font-semibold uppercase tracking-wider block mb-2">
            {t(lang, 'topicName')}
          </label>
          <input
            type="text"
            value={topicName}
            onChange={e => setTopicName(e.target.value)}
            placeholder={lang === 'en' ? 'e.g., Machine Learning Basics' : 'напр., Основы машинного обучения'}
            className="w-full bg-bg-elevated border-2 border-border-subtle rounded-input p-4 text-white placeholder-text-muted focus:border-gold outline-none text-lg"
            required
          />
        </div>

        {/* Level */}
        <div>
          <label className="text-text-secondary text-sm font-semibold uppercase tracking-wider block mb-2">
            {t(lang, 'level')}
          </label>
          <div className="grid grid-cols-3 gap-3">
            {LEVELS.map(l => (
              <button
                key={l}
                type="button"
                onClick={() => setLevel(l)}
                className={`p-3 rounded-xl border-2 font-bold text-sm transition-all ${
                  level === l ? 'border-gold bg-gold/10 text-gold' : 'border-border-subtle bg-bg-card text-text-secondary'
                }`}
              >
                {l === 'Beginner' ? '🌱' : l === 'Intermediate' ? '🚀' : '🔥'} {t(lang, l.toLowerCase())}
              </button>
            ))}
          </div>
        </div>

        {/* Info card */}
        <div className="p-4 rounded-2xl bg-blue-duo/10 border border-blue-duo/30">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🤖</span>
            <div>
              <div className="text-white font-bold mb-1">AI-powered generation</div>
              <div className="text-text-secondary text-sm">
                Claude AI will generate a complete 10-lesson course with theory and interactive exercises tailored to your level.
              </div>
            </div>
          </div>
        </div>

        {error && (
          <motion.div className="p-4 rounded-xl bg-red-duo/10 border border-red-duo text-red-duo text-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {error}
          </motion.div>
        )}

        <motion.button
          type="submit"
          className="w-full p-5 rounded-btn font-black text-bg-primary text-xl"
          style={{ background: 'linear-gradient(135deg, #C9A84C, #E8C96A)', boxShadow: '0 6px 0 #8B6914' }}
          whileTap={{ scale: 0.97, y: 3 }}
          disabled={!topicName.trim()}
        >
          ✨ Generate Course
        </motion.button>
      </form>
    </div>
  )
}
