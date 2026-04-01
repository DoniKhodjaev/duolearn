import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { db } from '../lib/db'

// ─── Helpers ────────────────────────────────────────────────────────────────

function PulsingDots() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: 'var(--color-gold)',
          }}
          animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.25 }}
        />
      ))}
    </div>
  )
}

const SECTION_META = [
  { key: 'strengths',  emoji: '💪', title: 'Strengths',         color: 'var(--color-green)'  },
  { key: 'weaknesses', emoji: '🎯', title: 'Weaknesses',        color: 'var(--color-red)'    },
  { key: 'focus',      emoji: '📅', title: "This Week's Focus", color: 'var(--color-blue)'   },
  { key: 'tip',        emoji: '💡', title: 'Daily Tip',         color: 'var(--color-purple)' },
]

/** Very light parser: splits the raw AI text into 4 section blobs */
function parseSections(text) {
  const labels = [
    /1[).\s]+strengths?/i,
    /2[).\s]+weaknesses?/i,
    /3[).\s]+this\s+week/i,
    /4[).\s]+daily\s+tip/i,
  ]
  const indices = labels.map(re => {
    const m = text.search(re)
    return m === -1 ? null : m
  })

  const out = {}
  SECTION_META.forEach(({ key }, idx) => {
    const start = indices[idx]
    if (start === null) { out[key] = ''; return }
    const nextStarts = indices.slice(idx + 1).filter(v => v !== null)
    const end = nextStarts.length ? Math.min(...nextStarts) : text.length
    // strip the header line itself
    const raw = text.slice(start, end).replace(labels[idx], '').trim()
    out[key] = raw
  })
  return out
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function AICoach() {
  const navigate = useNavigate()

  // Data
  const [userData, setUserData]       = useState(null)
  const [stats, setStats]             = useState(null)

  // API key
  const [apiKey, setApiKey]           = useState(() => localStorage.getItem('anthropicKey') || '')
  const [keyInput, setKeyInput]       = useState('')
  const [showKeySetup, setShowKeySetup] = useState(false)

  // Coaching report
  const [sections, setSections]       = useState(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState('')

  // Chat
  const [chatMessages, setChatMessages] = useState([])
  const [chatInput, setChatInput]     = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatBottomRef = useRef(null)
  const chatInputRef  = useRef(null)

  // ── Load data on mount ──────────────────────────────────────────────────
  useEffect(() => {
    loadUserData()
  }, [])

  useEffect(() => {
    if (stats && apiKey) generateReport()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, apiKey])

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  async function loadUserData() {
    const user     = await db.user.toCollection().first()
    const progress = await db.progress.toArray()
    const topics   = await db.topics.toArray()
    setUserData({ user, topics })

    // Calculate stats
    const totalLessons  = progress.length
    const totalMistakes = progress.reduce((s, p) => s + (p.mistakes || 0), 0)
    const totalAnswers  = totalLessons * 10 // approx
    const accuracy      = totalAnswers > 0
      ? Math.max(0, Math.round(((totalAnswers - totalMistakes) / totalAnswers) * 100))
      : 100

    // Weakest topic: most mistakes
    const topicMistakeMap = {}
    progress.forEach(p => {
      topicMistakeMap[p.topicId] = (topicMistakeMap[p.topicId] || 0) + (p.mistakes || 0)
    })
    let weakestTopic = 'N/A'
    if (Object.keys(topicMistakeMap).length) {
      const worstId = Object.entries(topicMistakeMap).sort((a, b) => b[1] - a[1])[0][0]
      const found = topics.find(t => String(t.id) === String(worstId))
      if (found) weakestTopic = found.name
    }

    const s = {
      lessonsCompleted: totalLessons,
      accuracy,
      streak:        user?.streak      || 0,
      level:         user?.level       || 'Bronze I',
      xp:            user?.xp          || 0,
      topicsStudied: topics.map(t => t.name),
      weakestTopic,
    }
    setStats(s)
  }

  // ── Claude API call ─────────────────────────────────────────────────────
  async function callClaude(systemPrompt, userMessage) {
    const key = localStorage.getItem('anthropicKey')
    if (!key) throw new Error('NO_KEY')
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5',
        max_tokens: 900,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error?.message || `API error ${res.status}`)
    }
    const data = await res.json()
    return data.content?.[0]?.text || ''
  }

  // ── Generate coaching report ────────────────────────────────────────────
  async function generateReport() {
    if (!stats) return
    setReportLoading(true)
    setReportError('')
    setSections(null)
    try {
      const systemPrompt =
        'You are an AI learning coach. Analyze student data and give personalized advice in 4 sections: ' +
        '1) Strengths 2) Weaknesses 3) This week\'s focus 4) Daily tip. ' +
        'Be encouraging, specific, concise. Use emojis. Keep each section 2-3 sentences.'
      const userMessage = `Here is my learning data: ${JSON.stringify(stats)}`
      const raw = await callClaude(systemPrompt, userMessage)
      setSections(parseSections(raw))
    } catch (err) {
      if (err.message === 'NO_KEY') {
        setShowKeySetup(true)
      } else {
        setReportError(err.message)
      }
    } finally {
      setReportLoading(false)
    }
  }

  // ── Chat ────────────────────────────────────────────────────────────────
  async function handleSendChat(e) {
    e.preventDefault()
    const text = chatInput.trim()
    if (!text || chatLoading) return
    const newMsg = { role: 'user', text }
    setChatMessages(prev => [...prev, newMsg])
    setChatInput('')
    setChatLoading(true)
    try {
      const systemPrompt =
        'You are a friendly AI learning coach for a language/skills app. Answer the student\'s questions concisely and encouragingly. Use emojis sparingly.'
      const history = [...chatMessages, newMsg]
        .map(m => `${m.role === 'user' ? 'Student' : 'Coach'}: ${m.text}`)
        .join('\n')
      const reply = await callClaude(systemPrompt, history + '\nCoach:')
      setChatMessages(prev => [...prev, { role: 'coach', text: reply }])
    } catch (err) {
      setChatMessages(prev => [...prev, { role: 'coach', text: `⚠️ ${err.message}` }])
    } finally {
      setChatLoading(false)
      setTimeout(() => chatInputRef.current?.focus(), 100)
    }
  }

  // ── Save API key ─────────────────────────────────────────────────────────
  function handleSaveKey(e) {
    e.preventDefault()
    const k = keyInput.trim()
    if (!k) return
    localStorage.setItem('anthropicKey', k)
    setApiKey(k)
    setShowKeySetup(false)
    setKeyInput('')
    if (stats) generateReport()
  }

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100dvh',
        background: 'var(--color-bg-primary)',
        paddingBottom: 'env(safe-area-inset-bottom, 0)',
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'var(--color-bg-primary)',
          borderBottom: '1px solid var(--color-border)',
          paddingTop: 'env(safe-area-inset-top, 0)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={() => navigate(-1)}
            style={{
              minWidth: 44,
              minHeight: 44,
              borderRadius: '50%',
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg-elevated)',
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: 'var(--color-text)', flex: 1 }}>
            AI Coach
          </h1>
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={generateReport}
            disabled={reportLoading || !stats}
            style={{
              minHeight: 44,
              padding: '0 16px',
              borderRadius: 22,
              border: 'none',
              background: reportLoading
                ? 'var(--color-bg-elevated)'
                : 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
              color: reportLoading ? 'var(--color-text-muted)' : '#1A1A1A',
              fontWeight: 700,
              fontSize: 13,
              cursor: reportLoading ? 'default' : 'pointer',
              opacity: (!stats || reportLoading) ? 0.6 : 1,
              transition: 'opacity 0.2s',
            }}
          >
            {reportLoading ? '...' : '↻ Refresh'}
          </motion.button>
        </div>
      </div>

      {/* ── Scrollable content ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 0 120px' }}>

        {/* ── Avatar ── */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 32, paddingBottom: 24 }}>
          <div style={{ position: 'relative' }}>
            {/* Gold ring */}
            <motion.div
              animate={{ scale: [1, 1.08, 1], opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                position: 'absolute',
                inset: -6,
                borderRadius: '50%',
                border: '3px solid var(--color-gold)',
                boxShadow: '0 0 24px var(--color-gold)',
              }}
            />
            {/* Outer pulse */}
            <motion.div
              animate={{ scale: [1, 1.25, 1], opacity: [0.3, 0, 0.3] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                inset: -16,
                borderRadius: '50%',
                background: 'radial-gradient(circle, var(--color-gold) 0%, transparent 70%)',
              }}
            />
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                width: 96,
                height: 96,
                borderRadius: '50%',
                background: 'var(--color-bg-elevated)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 52,
                position: 'relative',
                zIndex: 1,
              }}
            >
              🤖
            </motion.div>
          </div>
          <div style={{ marginTop: 20, textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--color-text)' }}>
              {userData?.user?.name ? `Hey, ${userData.user.name}!` : 'Your Personal Coach'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 4 }}>
              {stats
                ? `${stats.lessonsCompleted} lessons · ${stats.accuracy}% accuracy · ${stats.streak}🔥 streak`
                : 'Loading your stats...'}
            </div>
          </div>
        </div>

        {/* ── API Key Setup ── */}
        <AnimatePresence>
          {showKeySetup && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              style={{
                margin: '0 16px 24px',
                padding: 20,
                borderRadius: 20,
                border: '1px solid var(--color-border-accent)',
                background: 'var(--color-bg-card)',
              }}
            >
              <div style={{ fontSize: 22, marginBottom: 8 }}>🔑</div>
              <div style={{ fontWeight: 800, fontSize: 17, color: 'var(--color-text)', marginBottom: 6 }}>
                Connect Your AI Coach
              </div>
              <div style={{ fontSize: 14, color: 'var(--color-text-secondary)', marginBottom: 16 }}>
                Add your Claude API key to unlock personalized coaching. Your key is stored locally and never leaves your device.
              </div>
              <form onSubmit={handleSaveKey} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                  type="password"
                  value={keyInput}
                  onChange={e => setKeyInput(e.target.value)}
                  placeholder="sk-ant-..."
                  style={{
                    fontSize: 16,
                    padding: '12px 16px',
                    borderRadius: 12,
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-bg-elevated)',
                    color: 'var(--color-text)',
                    outline: 'none',
                    fontFamily: 'monospace',
                  }}
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97, y: 2 }}
                  style={{
                    padding: '14px',
                    borderRadius: 14,
                    border: 'none',
                    background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
                    boxShadow: '0 4px 0 var(--color-gold-pressed)',
                    color: '#1A1A1A',
                    fontWeight: 800,
                    fontSize: 15,
                    cursor: 'pointer',
                    minHeight: 44,
                  }}
                >
                  Activate Coach
                </motion.button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Loading state ── */}
        <AnimatePresence>
          {reportLoading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 14,
                padding: '32px 16px',
              }}
            >
              <PulsingDots />
              <div style={{ color: 'var(--color-text-secondary)', fontSize: 15, fontWeight: 600 }}>
                Analyzing your progress...
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Error ── */}
        {reportError && !reportLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              margin: '0 16px 16px',
              padding: 16,
              borderRadius: 14,
              background: 'rgba(255,75,75,0.1)',
              border: '1px solid var(--color-red)',
              color: 'var(--color-red)',
              fontSize: 14,
            }}
          >
            ⚠️ {reportError}
          </motion.div>
        )}

        {/* ── Coaching sections ── */}
        <AnimatePresence>
          {sections && !reportLoading && (
            <motion.div
              key="sections"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '0 16px 8px' }}
            >
              {SECTION_META.map(({ key, emoji, title, color }, idx) => (
                <motion.div
                  key={key}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  style={{
                    borderRadius: 20,
                    border: `1px solid ${color}33`,
                    background: 'var(--color-bg-card)',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  {/* Color accent stripe */}
                  <div style={{ height: 3, background: color }} />
                  <div style={{ padding: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 10,
                          background: `${color}22`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 18,
                          flexShrink: 0,
                        }}
                      >
                        {emoji}
                      </div>
                      <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--color-text)' }}>
                        {title}
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: 14,
                        color: 'var(--color-text-secondary)',
                        lineHeight: 1.65,
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {sections[key] || '—'}
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Chat section ── */}
        {!showKeySetup && (
          <div style={{ padding: '16px 16px 0' }}>
            {/* Divider */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16,
            }}>
              <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }} />
              <span style={{ fontSize: 13, color: 'var(--color-text-muted)', fontWeight: 600 }}>
                💬 Ask Coach
              </span>
              <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }} />
            </div>

            {/* Chat messages */}
            {chatMessages.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {chatMessages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      display: 'flex',
                      justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <div
                      style={{
                        maxWidth: '80%',
                        padding: '10px 14px',
                        borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                        background: msg.role === 'user'
                          ? 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))'
                          : 'var(--color-bg-elevated)',
                        color: msg.role === 'user' ? '#1A1A1A' : 'var(--color-text)',
                        fontSize: 14,
                        lineHeight: 1.6,
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      {msg.text}
                    </div>
                  </motion.div>
                ))}
                {chatLoading && (
                  <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <div
                      style={{
                        padding: '10px 16px',
                        borderRadius: '18px 18px 18px 4px',
                        background: 'var(--color-bg-elevated)',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <PulsingDots />
                    </div>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>
            )}

            {chatMessages.length === 0 && (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: 'var(--color-bg-elevated)',
                  color: 'var(--color-text-muted)',
                  fontSize: 13,
                  marginBottom: 12,
                  border: '1px dashed var(--color-border)',
                  textAlign: 'center',
                }}
              >
                Ask me anything — study tips, motivation, explanations...
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Sticky chat input ── */}
      {!showKeySetup && (
        <div
          style={{
            position: 'sticky',
            bottom: 0,
            background: 'var(--color-bg-primary)',
            borderTop: '1px solid var(--color-border)',
            padding: '10px 16px',
            paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 0))',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          <form onSubmit={handleSendChat} style={{ display: 'flex', gap: 10 }}>
            <input
              ref={chatInputRef}
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              placeholder="Ask your coach..."
              disabled={chatLoading}
              style={{
                flex: 1,
                fontSize: 16,
                padding: '12px 16px',
                borderRadius: 24,
                border: '1px solid var(--color-border)',
                background: 'var(--color-bg-elevated)',
                color: 'var(--color-text)',
                outline: 'none',
                minHeight: 44,
              }}
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.88 }}
              disabled={!chatInput.trim() || chatLoading}
              style={{
                minWidth: 44,
                minHeight: 44,
                borderRadius: '50%',
                border: 'none',
                background: chatInput.trim() && !chatLoading
                  ? 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))'
                  : 'var(--color-bg-elevated)',
                color: chatInput.trim() && !chatLoading ? '#1A1A1A' : 'var(--color-text-muted)',
                fontSize: 18,
                cursor: chatInput.trim() && !chatLoading ? 'pointer' : 'default',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.2s',
                flexShrink: 0,
              }}
            >
              ↑
            </motion.button>
          </form>
        </div>
      )}
    </div>
  )
}
