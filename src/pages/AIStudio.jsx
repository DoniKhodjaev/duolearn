import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { db } from '../lib/db'

const LESSON_TYPES = [
  { id: 'guide', emoji: '📖', label: 'Step-by-Step Guide', desc: 'Sequential walkthrough with checkpoints' },
  { id: 'quiz', emoji: '🎯', label: 'Quiz Lesson', desc: 'Questions and exercises from your material' },
  { id: 'summary', emoji: '⚡', label: 'Quick Summary', desc: 'Key points as flashcard-style cards' },
  { id: 'mixed', emoji: '🔀', label: 'Mixed Lesson', desc: 'Theory + exercises (recommended)' },
]

const GENERATING_STEPS = [
  'Reading your content...', 'Identifying key concepts...', 'Building lesson structure...',
  'Creating exercises...', 'Adding theory cards...', 'Finalizing your lesson...',
]

export function AIStudio({ lang }) {
  const navigate = useNavigate()
  const fileRef = useRef(null)

  const [mode, setMode] = useState('text') // text | file
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [filePreview, setFilePreview] = useState(null)
  const [lessonType, setLessonType] = useState('mixed')
  const [title, setTitle] = useState('')
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stepMsg, setStepMsg] = useState('')
  const [error, setError] = useState('')

  function handleFileChange(e) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setError('')

    const reader = new FileReader()

    if (f.type.startsWith('image/')) {
      reader.onload = () => setFilePreview({ type: 'image', src: reader.result, name: f.name })
      reader.readAsDataURL(f)
    } else if (f.type === 'application/pdf') {
      setFilePreview({ type: 'pdf', name: f.name, size: (f.size / 1024).toFixed(1) + ' KB' })
      reader.readAsDataURL(f)
      reader.onload = () => setFilePreview(p => ({ ...p, data: reader.result }))
    } else {
      // text, markdown, etc.
      reader.onload = () => {
        const content = reader.result
        setFilePreview({ type: 'text', name: f.name, preview: content.slice(0, 300) })
        setText(content) // populate text field too
      }
      reader.readAsText(f)
    }
  }

  async function buildMessages(apiKey) {
    const appLang = localStorage.getItem('appLanguage') || lang
    const langNote = appLang === 'ru' ? 'Write ALL lesson content in Russian.' : 'Write ALL lesson content in English.'

    const typeInstructions = {
      guide: 'Create a step-by-step guide lesson. Each exercise should be a step with clear instructions and a verification question.',
      quiz: 'Focus on quiz exercises: multiple choice and true/false questions testing understanding of the material.',
      summary: 'Create concise summary cards. Use fill-in-the-blank exercises with key terms.',
      mixed: 'Create a balanced lesson: theory explanation + mixed exercises (multiple choice, true/false, fill-blank).',
    }

    const systemPrompt = `You are an expert curriculum designer. Convert provided content into a structured lesson.
${typeInstructions[lessonType]}
${langNote}
Return ONLY valid JSON, no markdown. Use this exact structure:
{
  "title": "Lesson title",
  "theory": {
    "title": "Core concept",
    "explanation": "Clear explanation of the main concepts from the provided material",
    "codeExample": "relevant code if any, else empty string",
    "keyPoints": ["key point 1", "key point 2", "key point 3", "key point 4"]
  },
  "exercises": [
    {
      "type": "multiple_choice",
      "question": "...",
      "options": ["A", "B", "C", "D"],
      "correct": 0,
      "explanation": "..."
    },
    {
      "type": "true_false",
      "statement": "...",
      "correct": true,
      "explanation": "..."
    },
    {
      "type": "fill_blank",
      "template": "The ___ does X",
      "blank": "answer",
      "hint": "hint text"
    }
  ]
}`

    if (filePreview?.type === 'image') {
      // Vision API
      return {
        system: systemPrompt,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: file.type,
                data: filePreview.src.split(',')[1],
              },
            },
            {
              type: 'text',
              text: `Convert this image content into a lesson. Title: "${title || 'Custom Lesson'}"`,
            },
          ],
        }],
      }
    }

    if (filePreview?.type === 'pdf' && filePreview.data) {
      // PDF document API
      return {
        system: systemPrompt,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'document',
              source: {
                type: 'base64',
                media_type: 'application/pdf',
                data: filePreview.data.split(',')[1],
              },
            },
            {
              type: 'text',
              text: `Convert this PDF document into a lesson. Title: "${title || 'Custom Lesson'}"`,
            },
          ],
        }],
      }
    }

    // Plain text
    const content = text.trim()
    return {
      system: systemPrompt,
      messages: [{
        role: 'user',
        content: `Convert this content into a lesson. Title: "${title || 'Custom Lesson'}"\n\nContent:\n${content}`,
      }],
    }
  }

  async function handleGenerate(e) {
    e.preventDefault()
    const apiKey = localStorage.getItem('anthropicKey')
    if (!apiKey) { setError('Please set your API key in Settings first.'); return }
    if (!text.trim() && !file) { setError('Add some text or upload a file first.'); return }

    setGenerating(true)
    setError('')
    let stepIdx = 0

    const interval = setInterval(() => {
      stepIdx++
      setStepMsg(GENERATING_STEPS[Math.min(stepIdx, GENERATING_STEPS.length - 1)])
      setProgress(Math.min(90, stepIdx * 15))
    }, 1200)

    try {
      setStepMsg(GENERATING_STEPS[0])
      setProgress(5)

      const { system, messages } = await buildMessages(apiKey)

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
          max_tokens: 4000,
          system,
          messages,
          ...(filePreview?.type === 'pdf' ? { betas: ['pdfs-2024-09-25'] } : {}),
        }),
      })

      clearInterval(interval)

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error?.message || `API error ${res.status}`)
      }

      const data = await res.json()
      let rawText = data.content?.[0]?.text || '{}'
      rawText = rawText.replace(/```json?\n?/g, '').replace(/\n?```/g, '').trim()
      const lesson = JSON.parse(rawText)

      setProgress(100)
      setStepMsg('Lesson created!')

      // Save to DB under "AI Studio" topic
      let studioTopic = await db.topics.where('name').equals('AI Studio').first()
      if (!studioTopic) {
        const tid = await db.topics.add({
          name: 'AI Studio',
          language: localStorage.getItem('appLanguage') || 'en',
          level: 'Custom',
          createdAt: new Date().toISOString(),
          lessonsGenerated: 0,
          course: { units: [{ id: 1, title: 'My Lessons', emoji: '🎨', lessons: [] }] },
        })
        studioTopic = await db.topics.get(tid)
      }

      // Add lesson to topic's course
      const lessonId = Date.now()
      const finalLesson = {
        id: lessonId,
        title: title || lesson.title || 'Custom Lesson',
        emoji: '📝',
        type: lessonType,
        theory: lesson.theory,
        exercises: lesson.exercises || [],
      }

      const course = studioTopic.course
      course.units[0].lessons.push(finalLesson)
      await db.topics.update(studioTopic.id, { course, lessonsGenerated: course.units[0].lessons.length })

      await new Promise(r => setTimeout(r, 500))
      navigate('/home')
    } catch (err) {
      clearInterval(interval)
      setError(err.message || 'Generation failed. Please try again.')
    } finally {
      setGenerating(false)
      setProgress(0)
    }
  }

  if (generating) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-8"
        style={{ background: 'var(--color-bg-primary)', paddingTop: 'env(safe-area-inset-top, 24px)' }}>
        <motion.div
          className="w-24 h-24 rounded-full border-4 mb-8"
          style={{ borderColor: 'var(--color-border)', borderTopColor: 'var(--color-gold)' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
        <div className="text-5xl font-black mb-4" style={{ color: 'var(--color-gold)' }}>{progress}%</div>
        <div className="font-bold text-xl text-text-primary mb-2">Creating your lesson</div>
        <motion.div
          key={stepMsg}
          className="text-text-secondary text-center"
          initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
        >
          {stepMsg}
        </motion.div>
        <div className="w-full max-w-xs mt-8 h-2 rounded-full overflow-hidden"
          style={{ background: 'var(--color-bg-elevated)' }}>
          <motion.div className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, var(--color-gold), var(--color-gold-hover))' }}
            animate={{ width: `${progress}%` }} transition={{ duration: 0.5 }} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-dvh" style={{ background: 'var(--color-bg-primary)' }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b"
        style={{
          borderColor: 'var(--color-border)',
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)',
        }}>
        <button className="p-2 touch-manipulation" onClick={() => navigate(-1)}>
          <BackIcon size={20} color="var(--color-text-secondary)" />
        </button>
        <div>
          <h1 className="text-xl font-black text-text-primary">AI Studio</h1>
          <p className="text-text-muted text-xs">Turn any content into a lesson</p>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="flex-1 overflow-y-auto px-4 pb-32 space-y-5 pt-4">

        {/* Lesson title */}
        <div>
          <label className="text-text-muted text-xs font-semibold uppercase tracking-wider block mb-2">
            Lesson Title (optional)
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Auto-detected from content..."
            className="w-full rounded-input px-4 py-3 text-text-primary outline-none"
            style={{
              background: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-border)',
              fontSize: 16,
              color: 'var(--color-text)',
            }}
          />
        </div>

        {/* Mode toggle */}
        <div>
          <label className="text-text-muted text-xs font-semibold uppercase tracking-wider block mb-2">
            Content Source
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'text', emoji: '✏️', label: 'Type / Paste' },
              { id: 'file', emoji: '📎', label: 'Upload File' },
            ].map(m => (
              <button key={m.id} type="button" onClick={() => setMode(m.id)}
                className="p-3 rounded-2xl border-2 font-bold text-sm transition-all touch-manipulation"
                style={{
                  borderColor: mode === m.id ? 'var(--color-gold)' : 'var(--color-border)',
                  background: mode === m.id ? 'rgba(201,168,76,0.1)' : 'var(--color-bg-card)',
                  color: mode === m.id ? 'var(--color-gold)' : 'var(--color-text-secondary)',
                }}>
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Text input */}
        <AnimatePresence mode="wait">
          {mode === 'text' && (
            <motion.div key="text"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <label className="text-text-muted text-xs font-semibold uppercase tracking-wider block mb-2">
                Your Content
              </label>
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Paste notes, an article, documentation, lecture summary... anything you want to learn from!"
                className="w-full rounded-2xl px-4 py-3 text-text-primary outline-none resize-none"
                style={{
                  background: 'var(--color-bg-elevated)',
                  border: '1px solid var(--color-border)',
                  fontSize: 16,
                  color: 'var(--color-text)',
                  minHeight: 160,
                }}
                rows={7}
              />
              <div className="text-right text-xs text-text-muted mt-1">{text.length} chars</div>
            </motion.div>
          )}

          {mode === 'file' && (
            <motion.div key="file"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <label className="text-text-muted text-xs font-semibold uppercase tracking-wider block mb-2">
                Upload File
              </label>

              {/* Supported formats */}
              <div className="flex flex-wrap gap-2 mb-3">
                {['📄 PDF', '🖼️ Image', '📝 TXT', '📋 Markdown'].map(f => (
                  <span key={f} className="text-xs px-2 py-1 rounded-full"
                    style={{ background: 'var(--color-bg-elevated)', color: 'var(--color-text-secondary)' }}>
                    {f}
                  </span>
                ))}
              </div>

              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp,.gif"
                onChange={handleFileChange}
                className="hidden"
              />

              {!filePreview ? (
                <motion.button
                  type="button"
                  className="w-full py-10 rounded-2xl border-2 border-dashed flex flex-col items-center gap-3 touch-manipulation"
                  style={{ borderColor: 'var(--color-border)' }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => fileRef.current?.click()}
                >
                  <span className="text-4xl">📎</span>
                  <span className="font-semibold text-text-secondary">Tap to choose file</span>
                  <span className="text-xs text-text-muted">PDF, Image, TXT, Markdown</span>
                </motion.button>
              ) : (
                <div className="rounded-2xl p-4 border"
                  style={{ background: 'var(--color-bg-elevated)', borderColor: 'var(--color-gold)' }}>
                  {filePreview.type === 'image' && (
                    <img src={filePreview.src} alt="preview" className="w-full h-40 object-cover rounded-xl mb-3" />
                  )}
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">
                      {filePreview.type === 'image' ? '🖼️' : filePreview.type === 'pdf' ? '📄' : '📝'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-text-primary truncate">{filePreview.name}</div>
                      {filePreview.size && <div className="text-xs text-text-muted">{filePreview.size}</div>}
                      {filePreview.preview && (
                        <div className="text-xs text-text-muted mt-1 line-clamp-2">{filePreview.preview}</div>
                      )}
                    </div>
                    <button type="button" onClick={() => { setFile(null); setFilePreview(null) }}
                      className="text-text-muted text-lg p-1 touch-manipulation">✕</button>
                  </div>
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="mt-2 text-xs w-full text-center touch-manipulation"
                    style={{ color: 'var(--color-gold)' }}>
                    Change file
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Lesson type */}
        <div>
          <label className="text-text-muted text-xs font-semibold uppercase tracking-wider block mb-2">
            Lesson Format
          </label>
          <div className="grid grid-cols-2 gap-2">
            {LESSON_TYPES.map(lt => (
              <button key={lt.id} type="button" onClick={() => setLessonType(lt.id)}
                className="p-3 rounded-2xl border-2 text-left transition-all touch-manipulation"
                style={{
                  borderColor: lessonType === lt.id ? 'var(--color-gold)' : 'var(--color-border)',
                  background: lessonType === lt.id ? 'rgba(201,168,76,0.08)' : 'var(--color-bg-card)',
                }}>
                <div className="text-xl mb-1">{lt.emoji}</div>
                <div className="font-bold text-sm text-text-primary">{lt.label}</div>
                <div className="text-xs text-text-muted leading-tight">{lt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Example prompts */}
        <div>
          <div className="text-text-muted text-xs font-semibold uppercase tracking-wider mb-2">
            Quick Starters
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              'Explain how React hooks work',
              'Summary of SQL JOIN types',
              'How Git branching works',
              'Python pandas basics',
              'Shortcuts in Excel',
            ].map(prompt => (
              <button key={prompt} type="button"
                className="px-3 py-2 rounded-full text-sm touch-manipulation"
                style={{
                  background: 'var(--color-bg-elevated)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
                onClick={() => { setMode('text'); setText(prompt) }}>
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <motion.div className="p-4 rounded-xl text-sm"
            style={{ background: 'rgba(255,75,75,0.1)', border: '1px solid var(--color-red)', color: 'var(--color-red)' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {error}
          </motion.div>
        )}

        <motion.button
          type="submit"
          className="w-full p-5 rounded-btn font-black text-xl touch-manipulation"
          style={{
            background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
            boxShadow: '0 6px 0 var(--color-gold-pressed)',
            color: '#1A1A1A',
          }}
          whileTap={{ scale: 0.97, y: 3 }}
          disabled={!text.trim() && !file}
        >
          ✨ Create Lesson
        </motion.button>
      </form>
    </div>
  )
}
