import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { db } from '../lib/db'
import { t } from '../lib/i18n'

const PREMADE_TOPICS = [
  { emoji: '📊', name: 'Microsoft Excel', levels: ['Beginner', 'Intermediate', 'Advanced'] },
  { emoji: '💻', name: 'VBA Programming', levels: ['Beginner', 'Intermediate'] },
  { emoji: '🗄️', name: 'SQL & Databases', levels: ['Beginner', 'Intermediate', 'Advanced'] },
  { emoji: '🐍', name: 'Python Basics', levels: ['Beginner', 'Intermediate', 'Advanced'] },
  { emoji: '⚛️', name: 'React Development', levels: ['Intermediate', 'Advanced'] },
  { emoji: '📈', name: 'Power BI & Data Viz', levels: ['Beginner', 'Intermediate'] },
  { emoji: '🔧', name: 'Git & Version Control', levels: ['Beginner', 'Intermediate'] },
  { emoji: '🌐', name: 'JavaScript ES6+', levels: ['Beginner', 'Intermediate', 'Advanced'] },
  { emoji: '📱', name: 'TypeScript', levels: ['Beginner', 'Intermediate'] },
  { emoji: '🤖', name: 'Prompt Engineering', levels: ['Beginner', 'Intermediate'] },
  { emoji: '☁️', name: 'AWS Cloud Basics', levels: ['Beginner', 'Intermediate'] },
  { emoji: '📐', name: 'System Design', levels: ['Intermediate', 'Advanced'] },
]

export function TopicBrowser({ lang }) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [myTopics, setMyTopics] = useState([])

  useEffect(() => {
    db.topics.toArray().then(setMyTopics)
  }, [])

  const filtered = PREMADE_TOPICS.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="flex flex-col min-h-dvh bg-bg-primary"
      style={{ paddingTop: 'env(safe-area-inset-top, 0)' }}>

      {/* Header */}
      <div className="sticky top-0 z-10 bg-bg-primary/90 backdrop-blur-md border-b border-border-subtle px-4 py-4"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}>
        <h1 className="text-2xl font-black text-white mb-3">{t(lang, 'explore')}</h1>
        <input
          type="search"
          placeholder="Search topics..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-bg-elevated border border-border-subtle rounded-input p-3 text-white placeholder-text-muted focus:border-gold outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-28 space-y-6">
        {/* Create custom topic */}
        <motion.button
          className="w-full p-4 rounded-2xl border-2 border-dashed flex items-center gap-4 touch-manipulation"
          style={{ borderColor: 'var(--color-border-accent)', background: 'rgba(201,168,76,0.05)' }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate('/create-topic')}
        >
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
            style={{ background: 'rgba(201,168,76,0.15)' }}>✨</div>
          <div className="text-left">
            <div className="font-bold text-text-primary">Create Custom Topic</div>
            <div className="text-sm text-text-secondary">Generate any course with AI</div>
          </div>
          <div className="ml-auto text-xl" style={{ color: 'var(--color-gold)' }}>→</div>
        </motion.button>

        {/* AI Studio */}
        <motion.button
          className="w-full p-4 rounded-2xl border-2 border-dashed flex items-center gap-4 touch-manipulation"
          style={{ borderColor: 'var(--color-purple)', background: 'rgba(206,130,255,0.05)' }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate('/studio')}
        >
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
            style={{ background: 'rgba(206,130,255,0.15)' }}>🎨</div>
          <div className="text-left">
            <div className="font-bold text-text-primary">AI Studio</div>
            <div className="text-sm text-text-secondary">Upload file or paste text → instant lesson</div>
          </div>
          <div className="ml-auto text-xl" style={{ color: 'var(--color-purple)' }}>→</div>
        </motion.button>

        {/* My topics */}
        {myTopics.length > 0 && (
          <div>
            <h2 className="text-text-secondary text-sm font-semibold uppercase tracking-wider mb-3">My Courses</h2>
            <div className="space-y-3">
              {myTopics.map(topic => (
                <motion.button
                  key={topic.id}
                  className="w-full p-4 rounded-2xl border border-border-accent bg-bg-elevated flex items-center gap-4 touch-manipulation"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate(`/home`)}
                >
                  <div className="w-12 h-12 rounded-2xl bg-gold/20 flex items-center justify-center text-2xl">📚</div>
                  <div className="text-left flex-1">
                    <div className="text-white font-bold truncate">{topic.name}</div>
                    <div className="text-text-secondary text-sm">{topic.level} · {topic.language?.toUpperCase()}</div>
                  </div>
                  <div className="text-green-duo text-xs font-bold">ACTIVE</div>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* Premade topics */}
        <div>
          <h2 className="text-text-secondary text-sm font-semibold uppercase tracking-wider mb-3">Popular Topics</h2>
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((topic, i) => (
              <motion.button
                key={topic.name}
                className="p-4 rounded-2xl border border-border-subtle bg-bg-card text-left touch-manipulation relative overflow-hidden"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/create-topic', { state: { prefill: topic } })}
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-gold to-transparent rounded-t-2xl" />
                <div className="text-3xl mb-2">{topic.emoji}</div>
                <div className="text-white font-semibold text-sm leading-tight">{topic.name}</div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {topic.levels.map(l => (
                    <span key={l} className="text-xs text-text-muted bg-bg-elevated px-2 py-0.5 rounded-full">{l}</span>
                  ))}
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
