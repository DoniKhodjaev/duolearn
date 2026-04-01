// C:\Users\PC\Desktop\DuoLearn\src\pages\Shop.jsx
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { useUser } from '../hooks/useUser'

// ─── Data definitions ────────────────────────────────────────────────────────

const POWER_UPS = [
  {
    id: 'heart_refill',
    emoji: '❤️',
    name: 'Heart Refill',
    description: 'Instantly refill all 5 hearts and get back in the game.',
    price: 350,
  },
  {
    id: 'streak_freeze',
    emoji: '🛡️',
    name: 'Streak Freeze',
    description: 'Protect your streak for 1 day even if you miss practice.',
    price: 200,
  },
  {
    id: 'hint_token',
    emoji: '💡',
    name: 'Hint Token',
    description: 'Skip one tough question during any lesson — no penalty.',
    price: 50,
  },
  {
    id: 'double_xp',
    emoji: '⚡',
    name: 'Double XP',
    description: '2× XP on every answer for the next 30 minutes.',
    price: 500,
  },
]

const THEMES = [
  {
    id: 'default_dark',
    name: 'Default Dark',
    description: 'The classic Goldman Sachs night aesthetic.',
    price: 0,
    accent: '#C9A84C',
    preview: ['#0A0A0A', '#111111', '#C9A84C'],
  },
  {
    id: 'ocean_blue',
    name: 'Ocean Blue',
    description: 'Deep ocean vibes with icy blue accents.',
    price: 300,
    accent: '#1CB0F6',
    preview: ['#050D1A', '#0A1929', '#1CB0F6'],
  },
  {
    id: 'forest_green',
    name: 'Forest Green',
    description: 'Lush forest energy with vibrant green highlights.',
    price: 300,
    accent: '#58CC02',
    preview: ['#050F05', '#0A1A0A', '#58CC02'],
  },
  {
    id: 'royal_purple',
    name: 'Royal Purple',
    description: 'Regal dark purple — fit for language royalty.',
    price: 400,
    accent: '#CE82FF',
    preview: ['#0A0510', '#120A1E', '#CE82FF'],
  },
  {
    id: 'midnight_gold',
    name: 'Midnight Gold',
    description: 'Ultra-premium dark with blazing gold accents.',
    price: 500,
    accent: '#FFD700',
    preview: ['#050400', '#0F0D00', '#FFD700'],
  },
]

const AVATARS = [
  { emoji: '🦁', name: 'Lion', price: 0 },
  { emoji: '🐺', name: 'Wolf', price: 0 },
  { emoji: '🦊', name: 'Fox', price: 100 },
  { emoji: '🐉', name: 'Dragon', price: 100 },
  { emoji: '🦅', name: 'Eagle', price: 100 },
  { emoji: '🐯', name: 'Tiger', price: 100 },
  { emoji: '🦄', name: 'Unicorn', price: 200 },
  { emoji: '🤖', name: 'Robot', price: 200 },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getOwnedThemes() {
  try {
    return JSON.parse(localStorage.getItem('ownedThemes') || '["default_dark"]')
  } catch {
    return ['default_dark']
  }
}

function saveOwnedThemes(arr) {
  localStorage.setItem('ownedThemes', JSON.stringify(arr))
}

function getActiveTheme() {
  return localStorage.getItem('activeTheme') || 'default_dark'
}

function getActiveAvatar() {
  return localStorage.getItem('activeAvatar') || '🦁'
}

function getPowerUpCount(id) {
  try {
    const store = JSON.parse(localStorage.getItem('powerUps') || '{}')
    return store[id] || 0
  } catch {
    return 0
  }
}

function setPowerUpCount(id, count) {
  try {
    const store = JSON.parse(localStorage.getItem('powerUps') || '{}')
    store[id] = count
    localStorage.setItem('powerUps', JSON.stringify(store))
  } catch {}
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ children }) {
  return (
    <h2
      style={{
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: 'var(--color-text-muted)',
        margin: '0 0 12px 0',
        paddingLeft: '4px',
      }}
    >
      {children}
    </h2>
  )
}

function GemPrice({ price, color }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        fontSize: '14px',
        fontWeight: 700,
        color: color || 'var(--color-gold)',
      }}
    >
      💎 {price.toLocaleString()}
    </span>
  )
}

function BuyButton({ price, userGems, onBuy, label = 'Buy', disabled = false }) {
  const canAfford = userGems >= price
  const shortfall = price - userGems

  if (disabled) {
    return (
      <button
        disabled
        style={{
          minHeight: '44px',
          padding: '10px 20px',
          borderRadius: '12px',
          border: '1px solid var(--color-border)',
          background: 'transparent',
          color: 'var(--color-text-muted)',
          fontSize: '13px',
          fontWeight: 600,
          cursor: 'default',
          width: '100%',
        }}
      >
        {label}
      </button>
    )
  }

  if (!canAfford) {
    return (
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            fontSize: '11px',
            fontWeight: 600,
            color: 'var(--color-red)',
            marginBottom: '6px',
          }}
        >
          Need {shortfall.toLocaleString()} more 💎
        </div>
        <button
          disabled
          style={{
            minHeight: '44px',
            padding: '10px 20px',
            borderRadius: '12px',
            border: '1px solid rgba(255,75,75,0.3)',
            background: 'rgba(255,75,75,0.08)',
            color: 'rgba(255,75,75,0.5)',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'not-allowed',
            width: '100%',
          }}
        >
          Not Enough Gems
        </button>
      </div>
    )
  }

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onBuy}
      style={{
        minHeight: '44px',
        padding: '10px 20px',
        borderRadius: '12px',
        border: '2px solid var(--color-gold)',
        background: 'var(--color-gold)',
        color: '#000',
        fontSize: '13px',
        fontWeight: 700,
        cursor: 'pointer',
        width: '100%',
        letterSpacing: '0.02em',
      }}
    >
      {label}
    </motion.button>
  )
}

function Toast({ message, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2400)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <motion.div
      initial={{ opacity: 0, y: 80, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 40, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      style={{
        position: 'fixed',
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)',
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'var(--color-bg-elevated)',
        border: '1.5px solid var(--color-gold)',
        borderRadius: '16px',
        padding: '14px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        zIndex: 9999,
        whiteSpace: 'nowrap',
        maxWidth: 'calc(100vw - 48px)',
      }}
    >
      <span style={{ fontSize: '20px' }}>✅</span>
      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text)' }}>
        {message}
      </span>
    </motion.div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function Shop() {
  const { user, spendGems, refillHearts, buyStreakFreeze, refreshUser } = useUser()
  const navigate = useNavigate()

  const [ownedThemes, setOwnedThemes] = useState(getOwnedThemes)
  const [activeTheme, setActiveTheme] = useState(getActiveTheme)
  const [activeAvatar, setActiveAvatar] = useState(getActiveAvatar)
  const [toast, setToast] = useState(null)
  const [xpBoostActive, setXpBoostActive] = useState(false)

  useEffect(() => {
    const expiry = parseInt(localStorage.getItem('xpBoostExpiry') || '0')
    setXpBoostActive(expiry > Date.now())
  }, [])

  const gems = user?.gems ?? 0

  const showToast = useCallback((msg) => {
    setToast(msg)
  }, [])

  // Power-up purchase handler
  async function handleBuyPowerUp(item) {
    if (item.id === 'heart_refill') {
      const ok = await refillHearts()
      if (ok) showToast('Hearts fully refilled! ❤️')
      return
    }
    if (item.id === 'streak_freeze') {
      const ok = await buyStreakFreeze()
      if (ok) showToast('Streak Freeze activated! 🛡️')
      return
    }
    const ok = await spendGems(item.price)
    if (!ok) return
    await refreshUser()
    if (item.id === 'hint_token') {
      const cur = getPowerUpCount('hint_token')
      setPowerUpCount('hint_token', cur + 1)
      showToast('Hint Token added to your wallet! 💡')
    } else if (item.id === 'double_xp') {
      const expiry = Date.now() + 30 * 60 * 1000
      localStorage.setItem('xpBoostExpiry', String(expiry))
      setXpBoostActive(true)
      showToast('Double XP activated for 30 minutes! ⚡')
    }
  }

  // Theme purchase / activate handler
  async function handleThemeAction(theme) {
    if (ownedThemes.includes(theme.id)) {
      setActiveTheme(theme.id)
      localStorage.setItem('activeTheme', theme.id)
      showToast(`${theme.name} theme applied!`)
      return
    }
    const ok = await spendGems(theme.price)
    if (!ok) return
    await refreshUser()
    const updated = [...ownedThemes, theme.id]
    setOwnedThemes(updated)
    saveOwnedThemes(updated)
    setActiveTheme(theme.id)
    localStorage.setItem('activeTheme', theme.id)
    showToast(`${theme.name} theme unlocked & applied! 🎨`)
  }

  // Avatar purchase / select handler
  async function handleAvatarAction(av) {
    const owned = JSON.parse(localStorage.getItem('ownedAvatars') || '["🦁","🐺"]')
    if (owned.includes(av.emoji)) {
      setActiveAvatar(av.emoji)
      localStorage.setItem('activeAvatar', av.emoji)
      showToast(`${av.name} selected as your avatar!`)
      return
    }
    const ok = await spendGems(av.price)
    if (!ok) return
    await refreshUser()
    const updated = [...owned, av.emoji]
    localStorage.setItem('ownedAvatars', JSON.stringify(updated))
    setActiveAvatar(av.emoji)
    localStorage.setItem('activeAvatar', av.emoji)
    showToast(`${av.emoji} ${av.name} unlocked!`)
  }

  function getAvatarOwned(av) {
    try {
      const owned = JSON.parse(localStorage.getItem('ownedAvatars') || '["🦁","🐺"]')
      return owned.includes(av.emoji)
    } catch {
      return av.price === 0
    }
  }

  // XP boost remaining time
  const [boostRemaining, setBoostRemaining] = useState('')
  useEffect(() => {
    if (!xpBoostActive) return
    const tick = () => {
      const expiry = parseInt(localStorage.getItem('xpBoostExpiry') || '0')
      const rem = expiry - Date.now()
      if (rem <= 0) {
        setXpBoostActive(false)
        setBoostRemaining('')
        return
      }
      const m = Math.floor(rem / 60000)
      const s = Math.floor((rem % 60000) / 1000)
      setBoostRemaining(`${m}:${s.toString().padStart(2, '0')} remaining`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [xpBoostActive])

  if (!user) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          background: 'var(--color-bg-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '36px',
            height: '36px',
            border: '3px solid var(--color-gold)',
            borderTopColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
      </div>
    )
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'var(--color-bg-primary)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 32px)',
      }}
    >
      {/* Header */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          background: 'var(--color-bg-primary)',
          borderBottom: '1px solid var(--color-border)',
          paddingTop: 'env(safe-area-inset-top, 0px)',
        }}
      >
        <div
          style={{
            maxWidth: '680px',
            margin: '0 auto',
            padding: '0 16px',
            height: '60px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate(-1)}
              style={{
                minWidth: '44px',
                minHeight: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'none',
                border: 'none',
                color: 'var(--color-text-secondary)',
                cursor: 'pointer',
                borderRadius: '10px',
              }}
            >
              <BackIcon size={20} color="var(--color-text-secondary)" />
            </motion.button>
            <h1
              style={{
                fontSize: '20px',
                fontWeight: 800,
                color: 'var(--color-text)',
                margin: 0,
                letterSpacing: '-0.02em',
              }}
            >
              💎 Shop
            </h1>
          </div>

          {/* Gems balance */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--color-bg-elevated)',
              border: '1.5px solid var(--color-border-accent)',
              borderRadius: '24px',
              padding: '8px 14px',
              minHeight: '44px',
            }}
          >
            <span style={{ fontSize: '16px' }}>💎</span>
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: 'var(--color-gold)',
                letterSpacing: '-0.01em',
              }}
            >
              {gems.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div
        style={{
          maxWidth: '680px',
          margin: '0 auto',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '36px',
        }}
      >
        {/* ── POWER-UPS ── */}
        <section>
          <SectionHeader>Power-Ups</SectionHeader>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '12px',
            }}
          >
            {POWER_UPS.map((item) => {
              const isBoostActive = item.id === 'double_xp' && xpBoostActive
              const hintCount = item.id === 'hint_token' ? getPowerUpCount('hint_token') : 0
              const freezeActive =
                item.id === 'streak_freeze' &&
                localStorage.getItem('streakFreeze') === new Date().toISOString().split('T')[0]

              const isDisabled = isBoostActive || freezeActive

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    background: 'var(--color-bg-card)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '18px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                    <div
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '14px',
                        background: 'var(--color-bg-elevated)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '26px',
                        flexShrink: 0,
                      }}
                    >
                      {item.emoji}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '15px',
                            fontWeight: 700,
                            color: 'var(--color-text)',
                          }}
                        >
                          {item.name}
                        </span>
                        {isBoostActive && (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              color: '#000',
                              background: 'var(--color-gold)',
                              borderRadius: '6px',
                              padding: '2px 6px',
                              letterSpacing: '0.04em',
                            }}
                          >
                            ACTIVE
                          </span>
                        )}
                        {freezeActive && (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              color: '#000',
                              background: 'var(--color-blue)',
                              borderRadius: '6px',
                              padding: '2px 6px',
                              letterSpacing: '0.04em',
                            }}
                          >
                            ACTIVE
                          </span>
                        )}
                        {item.id === 'hint_token' && hintCount > 0 && (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              color: 'var(--color-text-secondary)',
                              background: 'var(--color-bg-elevated)',
                              borderRadius: '6px',
                              padding: '2px 6px',
                            }}
                          >
                            ×{hintCount}
                          </span>
                        )}
                      </div>
                      <p
                        style={{
                          margin: '4px 0 0',
                          fontSize: '13px',
                          color: 'var(--color-text-secondary)',
                          lineHeight: 1.4,
                        }}
                      >
                        {item.id === 'double_xp' && isBoostActive
                          ? boostRemaining
                          : item.description}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      borderTop: '1px solid var(--color-border)',
                      paddingTop: '12px',
                    }}
                  >
                    <GemPrice price={item.price} />
                    <div style={{ minWidth: '120px' }}>
                      <BuyButton
                        price={item.price}
                        userGems={gems}
                        onBuy={() => handleBuyPowerUp(item)}
                        label={isDisabled ? (isBoostActive ? 'Active' : 'Active') : 'Buy'}
                        disabled={isDisabled}
                      />
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* ── THEMES ── */}
        <section>
          <SectionHeader>Themes</SectionHeader>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '12px',
            }}
          >
            {THEMES.map((theme) => {
              const owned = ownedThemes.includes(theme.id)
              const isActive = activeTheme === theme.id

              return (
                <motion.div
                  key={theme.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    background: 'var(--color-bg-card)',
                    border: isActive
                      ? '2px solid var(--color-gold)'
                      : '1px solid var(--color-border)',
                    borderRadius: '18px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {/* Active indicator shine */}
                  {isActive && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '2px',
                        background: `linear-gradient(90deg, transparent, var(--color-gold), transparent)`,
                      }}
                    />
                  )}

                  {/* Color preview swatches */}
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {theme.preview.map((color, i) => (
                      <div
                        key={i}
                        style={{
                          width: i === 2 ? '28px' : '20px',
                          height: i === 2 ? '28px' : '20px',
                          borderRadius: '50%',
                          background: color,
                          border: '2px solid rgba(255,255,255,0.1)',
                          flexShrink: 0,
                        }}
                      />
                    ))}
                    <div style={{ flex: 1 }} />
                    {owned && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          letterSpacing: '0.06em',
                          color: isActive ? '#000' : 'var(--color-gold)',
                          background: isActive ? 'var(--color-gold)' : 'rgba(201,168,76,0.15)',
                          borderRadius: '6px',
                          padding: '3px 8px',
                        }}
                      >
                        {isActive ? 'ACTIVE' : 'OWNED'}
                      </span>
                    )}
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '15px',
                        fontWeight: 700,
                        color: 'var(--color-text)',
                      }}
                    >
                      {theme.name}
                    </div>
                    <p
                      style={{
                        margin: '4px 0 0',
                        fontSize: '13px',
                        color: 'var(--color-text-secondary)',
                        lineHeight: 1.4,
                      }}
                    >
                      {theme.description}
                    </p>
                  </div>

                  <div
                    style={{
                      borderTop: '1px solid var(--color-border)',
                      paddingTop: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    {theme.price === 0 ? (
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: 'var(--color-green)',
                        }}
                      >
                        Free
                      </span>
                    ) : (
                      <GemPrice price={theme.price} />
                    )}
                    <div style={{ minWidth: '120px' }}>
                      {isActive ? (
                        <button
                          disabled
                          style={{
                            minHeight: '44px',
                            padding: '10px 20px',
                            borderRadius: '12px',
                            border: '1px solid var(--color-border)',
                            background: 'transparent',
                            color: 'var(--color-text-muted)',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: 'default',
                            width: '100%',
                          }}
                        >
                          Applied
                        </button>
                      ) : owned ? (
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleThemeAction(theme)}
                          style={{
                            minHeight: '44px',
                            padding: '10px 20px',
                            borderRadius: '12px',
                            border: '2px solid var(--color-border-accent)',
                            background: 'transparent',
                            color: 'var(--color-gold)',
                            fontSize: '13px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            width: '100%',
                          }}
                        >
                          Apply
                        </motion.button>
                      ) : (
                        <BuyButton
                          price={theme.price}
                          userGems={gems}
                          onBuy={() => handleThemeAction(theme)}
                          label="Buy"
                        />
                      )}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* ── AVATARS ── */}
        <section>
          <SectionHeader>Avatars</SectionHeader>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '12px',
            }}
          >
            {AVATARS.map((av) => {
              const owned = getAvatarOwned(av)
              const isActive = activeAvatar === av.emoji
              const canAfford = gems >= av.price

              return (
                <motion.button
                  key={av.emoji}
                  whileTap={{ scale: 0.93 }}
                  onClick={() => handleAvatarAction(av)}
                  style={{
                    background: 'var(--color-bg-card)',
                    border: isActive
                      ? '2px solid var(--color-gold)'
                      : '1px solid var(--color-border)',
                    borderRadius: '18px',
                    padding: '16px 8px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    minHeight: '100px',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {isActive && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '2px',
                        background: 'linear-gradient(90deg, transparent, var(--color-gold), transparent)',
                      }}
                    />
                  )}
                  <span style={{ fontSize: '32px', lineHeight: 1 }}>{av.emoji}</span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: isActive ? 'var(--color-gold)' : 'var(--color-text-secondary)',
                    }}
                  >
                    {av.name}
                  </span>
                  {av.price === 0 || owned ? (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        color: 'var(--color-green)',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {isActive ? '✓ Active' : 'Free'}
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: canAfford ? 'var(--color-gold)' : 'var(--color-red)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '2px',
                      }}
                    >
                      💎 {av.price}
                    </span>
                  )}
                </motion.button>
              )
            })}
          </div>
        </section>

        {/* ── BOOSTS (informational summary) ── */}
        <section>
          <SectionHeader>Active Boosts</SectionHeader>
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '18px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {xpBoostActive ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: 'rgba(201,168,76,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '22px',
                    flexShrink: 0,
                  }}
                >
                  ⚡
                </div>
                <div>
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: 700,
                      color: 'var(--color-gold)',
                    }}
                  >
                    Double XP Active
                  </div>
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-text-secondary)',
                      marginTop: '2px',
                    }}
                  >
                    {boostRemaining}
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '16px 0',
                }}
              >
                <span style={{ fontSize: '28px' }}>💤</span>
                <span
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-text-muted)',
                    textAlign: 'center',
                  }}
                >
                  No active boosts. Buy a power-up to supercharge your learning!
                </span>
              </div>
            )}

            {/* Hint tokens count */}
            {getPowerUpCount('hint_token') > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  borderTop: '1px solid var(--color-border)',
                  paddingTop: '12px',
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: 'rgba(201,168,76,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '22px',
                    flexShrink: 0,
                  }}
                >
                  💡
                </div>
                <div>
                  <div
                    style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text)' }}
                  >
                    Hint Tokens
                  </div>
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-text-secondary)',
                      marginTop: '2px',
                    }}
                  >
                    {getPowerUpCount('hint_token')} available — use in any lesson
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && <Toast message={toast} onDone={() => setToast(null)} />}
      </AnimatePresence>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
