import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { updateUser, db } from '../lib/db'
import { useUser } from '../hooks/useUser'
import { useTheme } from '../context/ThemeContext'
import { t } from '../lib/i18n'
import { EyeIcon, EyeOffIcon, LockIcon, SunIcon, MoonIcon } from '../components/ui/Icon'

export function Settings({ lang, onLangChange }) {
  const { user, refreshUser } = useUser()
  const { theme, toggle: toggleTheme } = useTheme()
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [sound, setSound] = useState(localStorage.getItem('soundEnabled') !== 'false')
  const [saved, setSaved] = useState(false)
  const [name, setName] = useState(user?.name || 'Learner')

  useEffect(() => {
    const key = localStorage.getItem('anthropicKey') || ''
    setApiKey(key)
    setName(user?.name || 'Learner')
  }, [user])

  async function handleSave(e) {
    e.preventDefault()
    if (apiKey) localStorage.setItem('anthropicKey', apiKey)
    localStorage.setItem('soundEnabled', sound.toString())
    localStorage.setItem('appLanguage', lang)
    await updateUser({ name, language: lang })
    await refreshUser()
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function maskKey(key) {
    if (!key) return ''
    return key.slice(0, 10) + '••••••••••••••••' + key.slice(-4)
  }

  const Row = ({ label, children }) => (
    <div className="flex items-center justify-between py-4 border-b border-border-subtle">
      <span className="text-white font-medium">{label}</span>
      {children}
    </div>
  )

  return (
    <div className="flex flex-col min-h-dvh bg-bg-primary"
      style={{ paddingTop: 'env(safe-area-inset-top, 0)' }}>

      <div className="sticky top-0 z-10 bg-bg-primary border-b border-border-subtle px-4 py-4"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}>
        <h1 className="text-2xl font-black text-white">{t(lang, 'settings')}</h1>
      </div>

      <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-4 pb-28">
        {/* Profile section */}
        <div className="mt-6 mb-2 text-text-muted text-xs font-semibold uppercase tracking-wider">Profile</div>
        <div className="bg-bg-elevated rounded-2xl border border-border-subtle overflow-hidden">
          <div className="p-4 border-b border-border-subtle">
            <label className="text-text-secondary text-sm block mb-2">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-bg-primary border border-border-subtle rounded-input p-3 text-white focus:border-gold outline-none"
            />
          </div>
        </div>

        {/* Language */}
        <div className="mt-6 mb-2 text-text-muted text-xs font-semibold uppercase tracking-wider">{t(lang, 'language')}</div>
        <div className="bg-bg-elevated rounded-2xl border border-border-subtle p-4">
          <div className="grid grid-cols-2 gap-3">
            {['en', 'ru'].map(l => (
              <button
                key={l}
                type="button"
                onClick={() => onLangChange(l)}
                className={`p-3 rounded-xl border-2 font-bold transition-all ${
                  lang === l ? 'border-gold bg-gold/10 text-gold' : 'border-border-subtle text-text-secondary'
                }`}
              >
                {l === 'en' ? '🇺🇸 English' : '🇷🇺 Русский'}
              </button>
            ))}
          </div>
        </div>

        {/* API Key */}
        <div className="mt-6 mb-2 text-text-muted text-xs font-semibold uppercase tracking-wider">{t(lang, 'apiKey')}</div>
        <div className="bg-bg-elevated rounded-2xl border border-border-subtle p-4">
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder="sk-ant-..."
              className="w-full bg-bg-primary border border-border-subtle rounded-input p-3 text-white font-mono text-sm focus:border-gold outline-none pr-16"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted text-sm"
              onClick={() => setShowKey(!showKey)}
            >
              {showKey
                ? <EyeOffIcon size={18} color="var(--color-text-muted)" />
                : <EyeIcon size={18} color="var(--color-text-muted)" />}
            </button>
          </div>
          <p className="text-text-muted text-xs mt-2 flex items-center gap-1">
            <LockIcon size={12} color="var(--color-text-muted)" /> Stored locally · Never sent to our servers
          </p>
        </div>

        {/* Sound */}
        <div className="mt-6 mb-2 text-text-muted text-xs font-semibold uppercase tracking-wider">Preferences</div>
        <div className="bg-bg-elevated rounded-2xl border border-border-subtle divide-y divide-border-subtle">
          <div className="flex items-center justify-between p-4 border-b border-border-subtle">
            <div>
              <div className="font-medium text-text-primary">{t(lang, 'sound')}</div>
              <div className="text-text-muted text-sm">Correct/wrong answer sounds</div>
            </div>
            <button
              type="button"
              onClick={() => setSound(!sound)}
              className="w-14 h-7 rounded-full relative transition-all"
              style={{ background: sound ? 'var(--color-green)' : 'var(--color-bg-primary)', border: '1px solid var(--color-border)' }}
            >
              <div className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-all ${sound ? 'left-8' : 'left-1'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between p-4">
            <div>
              <div className="font-medium text-text-primary">Theme</div>
              <div className="text-text-muted text-sm flex items-center gap-1">
                {theme === 'dark'
                  ? <><MoonIcon size={14} color="var(--color-text-muted)" /> Dark mode</>
                  : <><SunIcon size={14} color="var(--color-text-muted)" /> Light mode</>}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="w-14 h-7 rounded-full relative transition-all"
              style={{
                background: theme === 'light' ? 'var(--color-gold)' : 'var(--color-bg-primary)',
                border: '1px solid var(--color-border)',
              }}
            >
              <div className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-all ${theme === 'light' ? 'left-8' : 'left-1'}`}>
                <span className="flex items-center justify-center h-full">
                  {theme === 'dark'
                    ? <MoonIcon size={12} color="#666" />
                    : <SunIcon size={12} color="#C9A84C" />}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Save */}
        <motion.button
          type="submit"
          className="w-full mt-8 p-4 rounded-btn font-bold text-bg-primary text-lg"
          style={{ background: 'linear-gradient(135deg, #C9A84C, #E8C96A)', boxShadow: '0 4px 0 #8B6914' }}
          whileTap={{ scale: 0.97, y: 2 }}
        >
          {saved ? '✓ Saved!' : t(lang, 'saveSettings')}
        </motion.button>

        {/* Danger zone */}
        <div className="mt-8 p-4 rounded-2xl border border-red-duo/30 bg-red-duo/5">
          <div className="text-red-duo font-bold mb-2">Danger Zone</div>
          <button
            type="button"
            className="text-red-duo text-sm underline"
            onClick={async () => {
              if (confirm('Reset all progress? This cannot be undone.')) {
                await db.delete()
                localStorage.clear()
                window.location.reload()
              }
            }}
          >
            Reset All Progress
          </button>
        </div>
      </form>
    </div>
  )
}
