import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'

export function AITutor({ context }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', text: context
        ? `Hi! I'm your AI tutor for **${context}**. Ask me anything! 🎓`
        : 'Hi! I\'m your AI tutor. Ask me anything about your lessons! 🎓'
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const { isDark } = useTheme()

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
        // Small delay for iOS keyboard
        setTimeout(() => inputRef.current?.focus(), 300)
      }, 100)
    }
  }, [open, messages])

  async function sendMessage(e) {
    e?.preventDefault()
    const text = input.trim()
    if (!text || loading) return

    const apiKey = localStorage.getItem('anthropicKey')
    if (!apiKey) {
      setMessages(m => [...m, { role: 'assistant', text: '⚠️ Please set your API key in Settings first.' }])
      return
    }

    setInput('')
    setMessages(m => [...m, { role: 'user', text }])
    setLoading(true)

    try {
      const history = messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role, content: m.text }))
      history.push({ role: 'user', content: text })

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
          max_tokens: 600,
          system: context
            ? `You are a friendly, concise AI tutor helping a student learn about: "${context}". Give short, clear answers (2-4 sentences max). Use emojis sparingly. Answer in the same language as the user's question.`
            : 'You are a friendly, concise AI learning tutor. Give short, clear answers. Answer in the same language as the user\'s question.',
          messages: history,
        }),
      })

      const data = await res.json()
      const reply = data.content?.[0]?.text || 'Sorry, I could not get a response.'
      setMessages(m => [...m, { role: 'assistant', text: reply }])
    } catch (err) {
      setMessages(m => [...m, { role: 'assistant', text: '❌ Connection error. Check your internet and API key.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            className="fixed bottom-24 right-4 z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-2xl touch-manipulation"
            style={{
              background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
              boxShadow: '0 4px 20px rgba(201,168,76,0.5)',
              marginBottom: 'env(safe-area-inset-bottom, 0)',
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setOpen(true)}
          >
            <span className="text-2xl">🤖</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat sheet */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 z-40 bg-black/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />

            {/* Sheet */}
            <motion.div
              className="fixed left-0 right-0 bottom-0 z-50 flex flex-col rounded-t-3xl overflow-hidden"
              style={{
                background: 'var(--color-bg-card)',
                borderTop: '1px solid var(--color-border)',
                maxHeight: '75dvh',
                paddingBottom: 'env(safe-area-inset-bottom, 0)',
              }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              {/* Handle + header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-xl"
                    style={{ background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))' }}>
                    🤖
                  </div>
                  <div>
                    <div className="font-bold text-text-primary text-sm">AI Tutor</div>
                    <div className="text-text-muted text-xs">
                      {context ? context : 'Ask anything'}
                    </div>
                  </div>
                </div>
                <button
                  className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted touch-manipulation"
                  style={{ background: 'var(--color-bg-elevated)' }}
                  onClick={() => setOpen(false)}
                >
                  ✕
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
                {messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div
                      className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'rounded-br-md text-white'
                          : 'rounded-bl-md text-text-primary'
                      }`}
                      style={{
                        background: msg.role === 'user'
                          ? 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))'
                          : 'var(--color-bg-elevated)',
                        color: msg.role === 'user' ? '#1A1A1A' : 'var(--color-text)',
                      }}
                    >
                      {msg.text}
                    </div>
                  </motion.div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="px-4 py-3 rounded-2xl rounded-bl-md"
                      style={{ background: 'var(--color-bg-elevated)' }}>
                      <div className="flex gap-1">
                        {[0,1,2].map(i => (
                          <motion.div key={i} className="w-2 h-2 rounded-full"
                            style={{ background: 'var(--color-text-muted)' }}
                            animate={{ y: [0, -6, 0] }}
                            transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="px-4 py-3 border-t border-border-subtle flex gap-2 items-end">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(e)}
                  placeholder="Ask a question..."
                  className="flex-1 rounded-2xl px-4 py-3 text-text-primary outline-none resize-none"
                  style={{
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid var(--color-border)',
                    fontSize: '16px',
                    color: 'var(--color-text)',
                  }}
                />
                <motion.button
                  className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 touch-manipulation"
                  style={{
                    background: input.trim()
                      ? 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))'
                      : 'var(--color-bg-elevated)',
                  }}
                  whileTap={{ scale: 0.9 }}
                  onClick={sendMessage}
                  disabled={!input.trim() || loading}
                >
                  <span className="text-lg">↑</span>
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
