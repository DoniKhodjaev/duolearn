import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { db } from '../lib/db'
import { useNavigate } from 'react-router-dom'

// Hardcoded seed cards — always available offline
const SEED_CARDS = [
  { id: 's1', emoji: '⚡', category: 'Tip', color: '#C9A84C', title: 'The 2-Minute Rule', body: 'If a task takes less than 2 minutes — do it immediately. This eliminates small tasks from piling up and saves hours of mental overhead each week.', tag: 'Productivity' },
  { id: 's2', emoji: '🧠', category: 'Fact', color: '#1CB0F6', title: 'The Forgetting Curve', body: 'Hermann Ebbinghaus discovered we forget ~50% of new info within an hour. Reviewing material at 1h, 1d, 1w, and 1mo intervals locks it into long-term memory permanently.', tag: 'Learning Science' },
  { id: 's3', emoji: '💡', category: 'Trick', color: '#58CC02', title: 'Excel Hidden Power', body: 'Press Ctrl+Shift+L to instantly toggle filters on any dataset. Combine with Alt+↓ to browse unique values without touching the mouse. Speed up your workflow 3x.', tag: 'Excel' },
  { id: 's4', emoji: '🔥', category: 'Challenge', color: '#FF4B4B', title: '5-Day SQL Challenge', body: 'Day 1: Write a SELECT with 3 JOINs. Day 2: Use a subquery. Day 3: Write a CTE. Day 4: Use window functions. Day 5: Optimize a slow query. Can you do it?', tag: 'SQL' },
  { id: 's5', emoji: '🐍', category: 'Trick', color: '#CE82FF', title: 'Python List Comprehension', body: 'Replace 5 lines with 1:\n[x**2 for x in range(10) if x % 2 == 0]\nOutputs [0, 4, 16, 36, 64]. Cleaner, faster, and more "Pythonic" than a for-loop.', tag: 'Python' },
  { id: 's6', emoji: '📊', category: 'Fact', color: '#1CB0F6', title: '80/20 Rule in Data', body: '80% of insights come from 20% of your data. Before building complex models, always do a simple frequency analysis — you will find the key patterns immediately.', tag: 'Data Analysis' },
  { id: 's7', emoji: '🎯', category: 'Tip', color: '#C9A84C', title: 'Deep Work Blocks', body: 'Cal Newport\'s research shows 90-minute focused sessions beat 8 hours of distracted work. Block calendar, silence notifications, single task. Elite performers do 4h of deep work max per day.', tag: 'Productivity' },
  { id: 's8', emoji: '⚛️', category: 'Trick', color: '#58CC02', title: 'React useMemo Secret', body: 'Only memoize when: (1) the calculation is genuinely expensive, or (2) the value is a dependency of useEffect/useCallback. Over-using useMemo adds overhead without benefit.', tag: 'React' },
  { id: 's9', emoji: '🔧', category: 'Trick', color: '#CE82FF', title: 'Git Stash Magic', body: 'git stash -u saves ALL changes including untracked files. Use git stash list to see all stashes, git stash pop to restore. Never lose work while switching branches again.', tag: 'Git' },
  { id: 's10', emoji: '📈', category: 'Fact', color: '#FF4B4B', title: 'Compound Learning', body: 'Learning 1% more each day = 37x more knowledge in a year. The math: 1.01^365 = 37.78. But 0.99^365 = 0.03. Consistency beats intensity every single time.', tag: 'Motivation' },
  { id: 's11', emoji: '🌐', category: 'Trick', color: '#1CB0F6', title: 'JS Destructuring Power', body: 'const { name, age = 25, ...rest } = user — extracts name, age (with default), and all remaining props in one line. Add renaming: const { name: userName } = user', tag: 'JavaScript' },
  { id: 's12', emoji: '🤖', category: 'Tip', color: '#C9A84C', title: 'Better AI Prompts', body: 'Structure: Role + Context + Task + Format. Example: "As a senior data scientist [role], given sales data [context], find the top 3 anomalies [task] in a numbered list [format]." Outputs improve 10x.', tag: 'AI / Prompts' },
]

const CATEGORY_COLORS = {
  Tip: '#C9A84C', Fact: '#1CB0F6', Trick: '#58CC02', Challenge: '#FF4B4B', Quote: '#CE82FF',
}

function CardItem({ card, isActive, onLike, isLiked }) {
  const [expanded, setExpanded] = useState(false)
  const isCode = card.body.includes('\n') && (card.tag === 'Python' || card.tag === 'React' || card.tag === 'JavaScript' || card.tag === 'Git' || card.tag === 'SQL')

  return (
    <div className="w-full h-full flex flex-col items-center justify-center px-5 py-8 relative">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at 50% 40%, ${card.color}15 0%, transparent 70%)` }} />

      <motion.div
        className="w-full max-w-sm rounded-3xl overflow-hidden relative"
        style={{
          background: 'var(--color-bg-card)',
          border: `1px solid ${card.color}40`,
          boxShadow: `0 8px 40px ${card.color}20`,
        }}
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      >
        {/* Top accent */}
        <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${card.color}, ${card.color}80)` }} />

        <div className="p-6">
          {/* Category badge */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold px-3 py-1 rounded-full"
              style={{ background: `${card.color}20`, color: card.color }}>
              {card.category}
            </span>
            <span className="text-xs px-2 py-1 rounded-full text-text-muted"
              style={{ background: 'var(--color-bg-elevated)' }}>
              {card.tag}
            </span>
          </div>

          {/* Emoji + Title */}
          <div className="text-5xl mb-3">{card.emoji}</div>
          <h2 className="text-xl font-black text-text-primary mb-4 leading-tight">{card.title}</h2>

          {/* Body */}
          {isCode ? (
            <pre className="font-mono text-sm rounded-xl p-3 leading-relaxed overflow-x-auto"
              style={{ background: 'var(--color-bg-elevated)', color: card.color }}>
              {card.body}
            </pre>
          ) : (
            <p className="text-text-secondary leading-relaxed text-sm">{card.body}</p>
          )}
        </div>
      </motion.div>

      {/* Action buttons */}
      <div className="absolute right-5 bottom-32 flex flex-col items-center gap-5">
        <motion.button
          className="flex flex-col items-center gap-1 touch-manipulation"
          whileTap={{ scale: 0.8 }}
          onClick={() => onLike(card.id)}
        >
          <motion.div
            className="w-12 h-12 rounded-full flex items-center justify-center"
            style={{ background: 'var(--color-bg-elevated)' }}
            animate={isLiked ? { scale: [1, 1.3, 1], rotate: [0, -10, 10, 0] } : {}}
          >
            <span className="text-2xl">{isLiked ? '❤️' : '🤍'}</span>
          </motion.div>
          <span className="text-xs text-text-muted">Save</span>
        </motion.button>

        <motion.button className="flex flex-col items-center gap-1 touch-manipulation" whileTap={{ scale: 0.8 }}>
          <div className="w-12 h-12 rounded-full flex items-center justify-center"
            style={{ background: 'var(--color-bg-elevated)' }}>
            <span className="text-2xl">🔗</span>
          </div>
          <span className="text-xs text-text-muted">Share</span>
        </motion.button>
      </div>

      {/* Swipe hint */}
      <div className="absolute bottom-24 left-0 right-0 flex justify-center">
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-text-muted text-xs flex items-center gap-1"
        >
          <span>↕</span> Swipe for more
        </motion.div>
      </div>
    </div>
  )
}

export function DiscoverFeed({ lang }) {
  const navigate = useNavigate()
  const [cards, setCards] = useState(SEED_CARDS)
  const [current, setCurrent] = useState(0)
  const [liked, setLiked] = useState(() => {
    try { return JSON.parse(localStorage.getItem('likedCards') || '[]') } catch { return [] }
  })
  const [generating, setGenerating] = useState(false)
  const containerRef = useRef(null)
  const startY = useRef(null)
  const dragging = useRef(false)

  // Load AI-generated cards from DB
  useEffect(() => {
    const stored = localStorage.getItem('discoverCards')
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        setCards([...SEED_CARDS, ...parsed])
      } catch {}
    }
  }, [])

  // Touch swipe handling
  function onTouchStart(e) {
    startY.current = e.touches[0].clientY
  }

  function onTouchEnd(e) {
    if (startY.current === null) return
    const diff = startY.current - e.changedTouches[0].clientY
    if (Math.abs(diff) > 50) {
      if (diff > 0 && current < cards.length - 1) setCurrent(c => c + 1)
      else if (diff < 0 && current > 0) setCurrent(c => c - 1)
    }
    startY.current = null
  }

  function onWheel(e) {
    if (dragging.current) return
    dragging.current = true
    setTimeout(() => { dragging.current = false }, 600)
    if (e.deltaY > 0 && current < cards.length - 1) setCurrent(c => c + 1)
    else if (e.deltaY < 0 && current > 0) setCurrent(c => c - 1)
  }

  function handleLike(id) {
    const next = liked.includes(id) ? liked.filter(l => l !== id) : [...liked, id]
    setLiked(next)
    localStorage.setItem('likedCards', JSON.stringify(next))
  }

  async function generateMoreCards() {
    const apiKey = localStorage.getItem('anthropicKey')
    if (!apiKey) return
    setGenerating(true)
    try {
      const topics = await db.topics.toArray()
      const topicNames = topics.map(t => t.name).join(', ') || 'programming, productivity, data analysis'
      const appLang = localStorage.getItem('appLanguage') || lang
      const langNote = appLang === 'ru' ? 'Write all content in Russian.' : 'Write all content in English.'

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
          max_tokens: 2000,
          system: `You generate educational micro-content cards. Return ONLY valid JSON array, no markdown. ${langNote}`,
          messages: [{
            role: 'user',
            content: `Generate 6 educational cards related to: ${topicNames}. Each card is a bite-sized tip, trick, fact, or challenge.
Return JSON array:
[
  {
    "id": "ai_1",
    "emoji": "🔥",
    "category": "Tip",
    "color": "#C9A84C",
    "title": "Short catchy title",
    "body": "2-3 sentences of valuable insight. Can include a short code snippet if relevant.",
    "tag": "Topic name"
  }
]
Categories: Tip, Fact, Trick, Challenge. Colors: #C9A84C (gold), #1CB0F6 (blue), #58CC02 (green), #FF4B4B (red), #CE82FF (purple).`
          }],
        }),
      })
      const data = await res.json()
      let text = data.content?.[0]?.text || '[]'
      text = text.replace(/```json?\n?/g, '').replace(/\n?```/g, '').trim()
      const newCards = JSON.parse(text)
      const merged = [...SEED_CARDS, ...newCards]
      setCards(merged)
      localStorage.setItem('discoverCards', JSON.stringify(newCards))
    } catch (e) {
      console.error('Card generation failed', e)
    } finally {
      setGenerating(false)
    }
  }

  const savedCards = cards.filter(c => liked.includes(c.id))

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={{ background: 'var(--color-bg-primary)', paddingBottom: 'env(safe-area-inset-bottom, 0)' }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onWheel={onWheel}
    >
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-3"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
        <h1 className="text-lg font-black text-text-primary">✨ Discover</h1>
        <div className="flex gap-2">
          {savedCards.length > 0 && (
            <div className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold"
              style={{ background: 'var(--color-bg-elevated)', color: 'var(--color-red)' }}>
              ❤️ {savedCards.length}
            </div>
          )}
          <motion.button
            className="px-3 py-1.5 rounded-full text-xs font-bold touch-manipulation"
            style={{ background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))', color: '#1A1A1A' }}
            whileTap={{ scale: 0.95 }}
            onClick={generateMoreCards}
            disabled={generating}
          >
            {generating ? '⏳' : '🤖 More'}
          </motion.button>
        </div>
      </div>

      {/* Card counter */}
      <div className="absolute top-16 left-0 right-0 z-20 flex justify-center gap-1"
        style={{ paddingTop: 'env(safe-area-inset-top, 0)' }}>
        {cards.slice(Math.max(0, current - 2), Math.min(cards.length, current + 3)).map((_, i) => {
          const idx = Math.max(0, current - 2) + i
          return (
            <div key={idx} className="h-1 rounded-full transition-all"
              style={{
                width: idx === current ? 24 : 6,
                background: idx === current ? 'var(--color-gold)' : 'var(--color-border)',
              }} />
          )
        })}
      </div>

      {/* Cards stack */}
      <div className="w-full h-full relative" ref={containerRef}>
        <AnimatePresence mode="popLayout">
          <motion.div
            key={current}
            className="absolute inset-0 flex items-center justify-center"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <CardItem
              card={cards[current]}
              isActive
              onLike={handleLike}
              isLiked={liked.includes(cards[current]?.id)}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom nav spacer */}
      <div className="absolute bottom-0 left-0 right-0 h-20" />
    </div>
  )
}
