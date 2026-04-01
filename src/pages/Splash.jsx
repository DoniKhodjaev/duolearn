import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { validateApiKey } from '../lib/ai'
import { updateUser } from '../lib/db'

export function Splash({ onComplete }) {
  const [step, setStep] = useState('welcome') // welcome | apikey
  const [apiKey, setApiKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [lang, setLang] = useState('en')

  async function handleApiKey(e) {
    e.preventDefault()
    if (!apiKey.startsWith('sk-ant-')) {
      setError('API key should start with sk-ant-')
      return
    }
    setLoading(true)
    setError('')
    try {
      const valid = await validateApiKey(apiKey)
      if (!valid) { setError('Invalid API key. Please check and try again.'); setLoading(false); return }
      localStorage.setItem('anthropicKey', apiKey)
      localStorage.setItem('appLanguage', lang)
      await updateUser({ language: lang })
      onComplete()
    } catch (e) {
      setError('Connection failed. Check your API key and internet.')
    } finally {
      setLoading(false)
    }
  }

  function skipApiKey() {
    localStorage.setItem('appLanguage', lang)
    onComplete()
  }

  return (
    <div className="min-h-dvh bg-bg-primary flex flex-col items-center justify-center p-6"
      style={{ paddingTop: 'env(safe-area-inset-top, 24px)', paddingBottom: 'env(safe-area-inset-bottom, 24px)' }}>

      <AnimatePresence mode="wait">
        {step === 'welcome' && (
          <motion.div key="welcome" className="w-full max-w-sm text-center"
            initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -40 }}>

            {/* Logo */}
            <motion.div
              className="w-28 h-28 rounded-3xl mx-auto mb-8 flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #C9A84C, #8B6914)', boxShadow: '0 8px 32px rgba(201,168,76,0.4)' }}
              animate={{ scale: [1, 1.05, 1], rotate: [0, 2, -2, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <span className="text-6xl font-black text-bg-primary font-sans">D</span>
            </motion.div>

            <motion.h1 className="text-4xl font-black text-white mb-2"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
              DuoLearn <span className="text-gold">AI</span>
            </motion.h1>

            <motion.p className="text-text-secondary text-lg mb-10"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
              {lang === 'en' ? 'Learn anything with AI-powered lessons' : 'Учитесь чему угодно с AI-уроками'}
            </motion.p>

            {/* Language toggle */}
            <div className="flex rounded-2xl bg-bg-elevated border border-border-subtle p-1 mb-8 mx-auto max-w-xs">
              {['en', 'ru'].map(l => (
                <button key={l} onClick={() => setLang(l)}
                  className={`flex-1 py-3 rounded-xl font-bold transition-all ${lang === l ? 'bg-gold text-bg-primary' : 'text-text-secondary'}`}>
                  {l === 'en' ? '🇺🇸 English' : '🇷🇺 Русский'}
                </button>
              ))}
            </div>

            <motion.button
              className="w-full p-5 rounded-btn font-black text-bg-primary text-xl"
              style={{ background: 'linear-gradient(135deg, #C9A84C, #E8C96A)', boxShadow: '0 6px 0 #8B6914' }}
              whileTap={{ scale: 0.97, y: 3 }}
              onClick={() => setStep('apikey')}
            >
              {lang === 'en' ? 'Get Started →' : 'Начать →'}
            </motion.button>
          </motion.div>
        )}

        {step === 'apikey' && (
          <motion.div key="apikey" className="w-full max-w-sm"
            initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -80 }}>

            <div className="text-center mb-8">
              <div className="text-5xl mb-4">🔑</div>
              <h2 className="text-2xl font-black text-white mb-2">
                {lang === 'en' ? 'Enter API Key' : 'Введите API ключ'}
              </h2>
              <p className="text-text-secondary text-sm">
                {lang === 'en' ? 'Required for AI-powered lesson generation' : 'Нужен для генерации уроков с AI'}
              </p>
            </div>

            <form onSubmit={handleApiKey} className="space-y-4">
              <div>
                <input
                  type="password"
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  placeholder="sk-ant-..."
                  className="w-full bg-bg-elevated border-2 border-border-subtle rounded-input p-4 text-white font-mono focus:border-gold outline-none text-sm"
                  autoComplete="off"
                />
                <p className="text-text-muted text-xs mt-2">
                  {lang === 'en' ? '🔒 Stored locally on your device' : '🔒 Хранится локально на устройстве'}
                </p>
              </div>

              {error && (
                <motion.div className="p-3 rounded-xl bg-red-duo/10 border border-red-duo text-red-duo text-sm"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  {error}
                </motion.div>
              )}

              <motion.button type="submit" disabled={loading || !apiKey}
                className="w-full p-4 rounded-btn font-bold text-bg-primary text-lg disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #C9A84C, #E8C96A)', boxShadow: '0 4px 0 #8B6914' }}
                whileTap={{ scale: 0.97, y: 2 }}>
                {loading ? '⏳ Validating...' : (lang === 'en' ? 'Start Learning' : 'Начать учиться')}
              </motion.button>

              <button type="button" onClick={skipApiKey}
                className="w-full p-4 text-text-muted text-sm">
                {lang === 'en' ? 'Skip for now (limited features)' : 'Пропустить (ограниченный функционал)'}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
