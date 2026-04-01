import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { db } from '../lib/db'

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_PROFILES = 5

const AVATAR_OPTIONS = ['🦁', '🐺', '🦊', '🐉', '🦅', '🐯', '🦄', '🤖']

// Five gradient combos cycling per profile index
const PROFILE_GRADIENTS = [
  { from: '#C9A84C', to: '#8B6914', text: '#1A1A1A' },   // gold
  { from: '#1CB0F6', to: '#0E7AC4', text: '#ffffff' },   // blue
  { from: '#CE82FF', to: '#8B3FCA', text: '#ffffff' },   // purple
  { from: '#58CC02', to: '#3A9600', text: '#ffffff' },   // green
  { from: '#FF6B6B', to: '#CC2A2A', text: '#ffffff' },   // red
]

function gradientFor(index) {
  return PROFILE_GRADIENTS[index % PROFILE_GRADIENTS.length]
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function generateId() {
  return `profile_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}

function loadProfiles() {
  try {
    const raw = localStorage.getItem('profiles')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveProfiles(profiles) {
  localStorage.setItem('profiles', JSON.stringify(profiles))
}

// ─── Level calculation (mirrors gamification.js roughly) ─────────────────────

function xpToLevel(xp) {
  const tiers = [
    { name: 'Bronze I',    min: 0     },
    { name: 'Bronze II',   min: 200   },
    { name: 'Bronze III',  min: 500   },
    { name: 'Silver I',    min: 900   },
    { name: 'Silver II',   min: 1400  },
    { name: 'Gold I',      min: 2000  },
    { name: 'Gold II',     min: 3000  },
    { name: 'Platinum',    min: 5000  },
    { name: 'Diamond',     min: 8000  },
    { name: 'Legendary',   min: 12000 },
  ]
  let level = tiers[0].name
  for (const tier of tiers) {
    if (xp >= tier.min) level = tier.name
    else break
  }
  return level
}

// ─── Profile Card ─────────────────────────────────────────────────────────────

function ProfileCard({ profile, index, isActive, onSwitch, onDelete, deletable }) {
  const grad = gradientFor(index)
  const [showDelete, setShowDelete] = useState(false)
  const longPressTimer = useRef(null)
  const touchStartX   = useRef(null)

  function startLongPress() {
    longPressTimer.current = setTimeout(() => {
      if (deletable) setShowDelete(true)
    }, 500)
  }

  function cancelLongPress() {
    clearTimeout(longPressTimer.current)
  }

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX
    startLongPress()
  }

  function handleTouchEnd(e) {
    cancelLongPress()
    if (touchStartX.current !== null) {
      const dx = (e.changedTouches?.[0]?.clientX ?? touchStartX.current) - touchStartX.current
      if (dx < -60 && deletable) setShowDelete(true)
      touchStartX.current = null
    }
  }

  return (
    <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 20 }}>
      <AnimatePresence>
        {showDelete && (
          <motion.div
            key="del-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'absolute',
              inset: 0,
              background: 'var(--color-red)',
              borderRadius: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              paddingRight: 20,
              zIndex: 0,
            }}
          >
            <span style={{ fontSize: 22 }}>🗑</span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        drag={deletable ? 'x' : false}
        dragConstraints={{ left: showDelete ? -80 : 0, right: 0 }}
        dragElastic={0.15}
        onDragEnd={(_, info) => {
          if (info.offset.x < -50 && deletable) setShowDelete(true)
          else if (info.offset.x > 30) setShowDelete(false)
        }}
        onMouseDown={startLongPress}
        onMouseUp={cancelLongPress}
        onMouseLeave={cancelLongPress}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        whileTap={{ scale: 0.985 }}
        style={{
          position: 'relative',
          zIndex: 1,
          borderRadius: 20,
          border: isActive
            ? '2px solid var(--color-gold)'
            : '1px solid var(--color-border)',
          background: 'var(--color-bg-card)',
          overflow: 'hidden',
          boxShadow: isActive
            ? '0 0 0 2px var(--color-gold), var(--shadow-card)'
            : 'var(--shadow-card)',
        }}
      >
        {/* Color strip at top */}
        <div
          style={{
            height: 4,
            background: `linear-gradient(90deg, ${grad.from}, ${grad.to})`,
          }}
        />

        <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* Avatar */}
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${grad.from}, ${grad.to})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 28,
              flexShrink: 0,
            }}
          >
            {profile.avatar}
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 800, fontSize: 16, color: 'var(--color-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {profile.name}
              </span>
              {isActive && (
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 20,
                    background: 'var(--color-gold)',
                    color: '#1A1A1A',
                    fontSize: 10,
                    fontWeight: 800,
                    letterSpacing: 0.5,
                    textTransform: 'uppercase',
                    flexShrink: 0,
                  }}
                >
                  Active
                </span>
              )}
            </div>
            <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 3, display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>⭐ {profile.level || xpToLevel(profile.xp || 0)}</span>
              <span>·</span>
              <span>✨ {(profile.xp || 0).toLocaleString()} XP</span>
              <span>·</span>
              <span>🔥 {profile.streak || 0}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
            {!isActive && (
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => onSwitch(profile.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 12,
                  border: 'none',
                  background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
                  color: '#1A1A1A',
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: 'pointer',
                  minHeight: 44,
                  minWidth: 72,
                }}
              >
                Switch
              </motion.button>
            )}

            {showDelete && deletable && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => onDelete(profile.id)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 12,
                  border: '1px solid var(--color-red)',
                  background: 'rgba(255,75,75,0.12)',
                  color: 'var(--color-red)',
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: 'pointer',
                  minHeight: 44,
                }}
              >
                🗑 Delete
              </motion.button>
            )}

            {!showDelete && deletable && (
              <button
                onClick={() => setShowDelete(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-text-muted)',
                  fontSize: 18,
                  cursor: 'pointer',
                  padding: 4,
                  minHeight: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ···
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

// ─── Create Profile Form ──────────────────────────────────────────────────────

function CreateProfileForm({ onCreated, onCancel }) {
  const [name, setName]     = useState('')
  const [avatar, setAvatar] = useState('🦁')
  const [error, setError]   = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) { setError('Please enter a name.'); return }
    if (trimmed.length > 24) { setError('Name must be 24 chars or less.'); return }
    onCreated({ name: trimmed, avatar })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      style={{
        padding: 20,
        borderRadius: 20,
        border: '1.5px solid var(--color-border-accent)',
        background: 'var(--color-bg-card)',
        marginTop: 8,
      }}
    >
      <div style={{ fontWeight: 800, fontSize: 17, color: 'var(--color-text)', marginBottom: 16 }}>
        ✨ New Profile
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Name input */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 6 }}>
            Name
          </label>
          <input
            type="text"
            value={name}
            onChange={e => { setName(e.target.value); setError('') }}
            placeholder="Enter your name..."
            maxLength={24}
            autoFocus
            style={{
              width: '100%',
              fontSize: 16,
              padding: '12px 14px',
              borderRadius: 12,
              border: `1px solid ${error ? 'var(--color-red)' : 'var(--color-border)'}`,
              background: 'var(--color-bg-elevated)',
              color: 'var(--color-text)',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          {error && (
            <div style={{ color: 'var(--color-red)', fontSize: 12, marginTop: 4 }}>{error}</div>
          )}
        </div>

        {/* Avatar picker */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 8 }}>
            Avatar
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 8 }}>
            {AVATAR_OPTIONS.map(em => (
              <motion.button
                key={em}
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => setAvatar(em)}
                style={{
                  aspectRatio: '1',
                  minHeight: 44,
                  borderRadius: 12,
                  border: avatar === em
                    ? '2px solid var(--color-gold)'
                    : '1px solid var(--color-border)',
                  background: avatar === em
                    ? 'rgba(201,168,76,0.15)'
                    : 'var(--color-bg-elevated)',
                  fontSize: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s, background 0.15s',
                }}
              >
                {em}
              </motion.button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onCancel}
            style={{
              padding: '13px',
              borderRadius: 14,
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg-elevated)',
              color: 'var(--color-text-secondary)',
              fontWeight: 700,
              fontSize: 15,
              cursor: 'pointer',
              minHeight: 44,
            }}
          >
            Cancel
          </motion.button>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.97, y: 2 }}
            style={{
              padding: '13px',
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
            Create →
          </motion.button>
        </div>
      </form>
    </motion.div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function MultiProfile() {
  const navigate = useNavigate()
  const [profiles, setProfiles]     = useState([])
  const [showForm, setShowForm]     = useState(false)
  const [switching, setSwitching]   = useState(false)

  // ── Init profiles ────────────────────────────────────────────────────────
  useEffect(() => {
    initProfiles()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function initProfiles() {
    const stored = loadProfiles()
    if (stored && stored.length > 0) {
      setProfiles(stored)
      return
    }

    // Bootstrap from current db user
    const dbUser = await db.user.toCollection().first()
    const initial = [{
      id:        generateId(),
      name:      dbUser?.name      || 'Learner',
      avatar:    '🦁',
      xp:        dbUser?.xp        || 0,
      level:     dbUser?.level     || 'Bronze I',
      streak:    dbUser?.streak    || 0,
      createdAt: new Date().toISOString(),
      isActive:  true,
    }]
    saveProfiles(initial)
    setProfiles(initial)
  }

  // ── Refresh profile stats from db for active ─────────────────────────────
  async function refreshActiveFromDb(ps) {
    const dbUser = await db.user.toCollection().first()
    if (!dbUser) return ps
    const updated = ps.map(p =>
      p.isActive
        ? { ...p, xp: dbUser.xp || 0, level: dbUser.level || p.level, streak: dbUser.streak || 0 }
        : p
    )
    saveProfiles(updated)
    return updated
  }

  // ── Switch profile ───────────────────────────────────────────────────────
  async function handleSwitch(targetId) {
    if (switching) return
    setSwitching(true)
    try {
      // 1. Save current active profile's stats from db
      let ps = [...profiles]
      const dbUser = await db.user.toCollection().first()
      ps = ps.map(p => {
        if (p.isActive && dbUser) {
          return { ...p, xp: dbUser.xp || p.xp, level: dbUser.level || p.level, streak: dbUser.streak || p.streak }
        }
        return p
      })

      // 2. Flip active flag
      const target = ps.find(p => p.id === targetId)
      if (!target) return
      ps = ps.map(p => ({ ...p, isActive: p.id === targetId }))
      saveProfiles(ps)
      setProfiles(ps)

      // 3. Write target's stats into db user
      if (dbUser) {
        await db.user.update(dbUser.id, {
          name:   target.name,
          xp:     target.xp   || 0,
          level:  target.level || xpToLevel(target.xp || 0),
          streak: target.streak || 0,
        })
      }

      // Brief visual pause then go home
      setTimeout(() => navigate('/home'), 500)
    } finally {
      setSwitching(false)
    }
  }

  // ── Delete profile ───────────────────────────────────────────────────────
  function handleDelete(id) {
    if (!window.confirm('Delete this profile? XP progress for this profile will be lost.')) return
    const updated = profiles.filter(p => p.id !== id)
    saveProfiles(updated)
    setProfiles(updated)
  }

  // ── Create new profile ───────────────────────────────────────────────────
  function handleCreate({ name, avatar }) {
    if (profiles.length >= MAX_PROFILES) return
    const newProfile = {
      id:        generateId(),
      name,
      avatar,
      xp:        0,
      level:     'Bronze I',
      streak:    0,
      createdAt: new Date().toISOString(),
      isActive:  false,
    }
    const updated = [...profiles, newProfile]
    saveProfiles(updated)
    setProfiles(updated)
    setShowForm(false)
  }

  const activeProfile  = profiles.find(p => p.isActive)
  const canAddMore     = profiles.length < MAX_PROFILES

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
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: 'var(--color-text)' }}>
              Profiles
            </h1>
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 1 }}>
              {profiles.length} / {MAX_PROFILES} profiles
            </div>
          </div>
        </div>
      </div>

      {/* ── Switching overlay ── */}
      <AnimatePresence>
        {switching && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 100,
              background: 'rgba(0,0,0,0.6)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
            }}
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              style={{ fontSize: 40 }}
            >
              ⚙️
            </motion.div>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>Switching profile...</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Content ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px 48px' }}>

        {/* Active profile hero */}
        {activeProfile && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              marginBottom: 20,
              padding: 20,
              borderRadius: 22,
              background: `linear-gradient(135deg, ${gradientFor(profiles.findIndex(p => p.isActive)).from}22, ${gradientFor(profiles.findIndex(p => p.isActive)).to}11)`,
              border: '1.5px solid var(--color-gold)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Decorative glow */}
            <div style={{
              position: 'absolute',
              top: -30,
              right: -30,
              width: 120,
              height: 120,
              borderRadius: '50%',
              background: 'radial-gradient(circle, var(--color-gold) 0%, transparent 70%)',
              opacity: 0.12,
              pointerEvents: 'none',
            }} />

            <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 70,
                  height: 70,
                  borderRadius: '50%',
                  background: `linear-gradient(135deg, ${gradientFor(profiles.findIndex(p => p.isActive)).from}, ${gradientFor(profiles.findIndex(p => p.isActive)).to})`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 36,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                  flexShrink: 0,
                }}
              >
                {activeProfile.avatar}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 900, fontSize: 20, color: 'var(--color-text)' }}>
                    {activeProfile.name}
                  </span>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: 20,
                      background: 'var(--color-gold)',
                      color: '#1A1A1A',
                      fontSize: 10,
                      fontWeight: 800,
                      letterSpacing: 0.8,
                      textTransform: 'uppercase',
                    }}
                  >
                    Active
                  </span>
                </div>
                <div style={{ fontSize: 14, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                  {activeProfile.level} · {(activeProfile.xp || 0).toLocaleString()} XP · 🔥 {activeProfile.streak}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Profile list */}
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
          All Profiles
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {profiles.map((profile, index) => (
            <motion.div
              key={profile.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
            >
              <ProfileCard
                profile={profile}
                index={index}
                isActive={profile.isActive}
                onSwitch={handleSwitch}
                onDelete={handleDelete}
                deletable={!profile.isActive}
              />
            </motion.div>
          ))}
        </div>

        {/* Create form or button */}
        <AnimatePresence mode="wait">
          {showForm ? (
            <CreateProfileForm
              key="form"
              onCreated={handleCreate}
              onCancel={() => setShowForm(false)}
            />
          ) : (
            <motion.div
              key="add-btn"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {canAddMore ? (
                <motion.button
                  whileTap={{ scale: 0.97, y: 2 }}
                  onClick={() => setShowForm(true)}
                  style={{
                    width: '100%',
                    padding: '15px',
                    borderRadius: 18,
                    border: '2px dashed var(--color-border)',
                    background: 'transparent',
                    color: 'var(--color-text-secondary)',
                    fontWeight: 700,
                    fontSize: 15,
                    cursor: 'pointer',
                    minHeight: 54,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    transition: 'border-color 0.2s, color 0.2s',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = 'var(--color-gold)'
                    e.currentTarget.style.color = 'var(--color-gold)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = 'var(--color-border)'
                    e.currentTarget.style.color = 'var(--color-text-secondary)'
                  }}
                >
                  <span style={{ fontSize: 20 }}>＋</span>
                  Create New Profile
                </motion.button>
              ) : (
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 14,
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid var(--color-border)',
                    textAlign: 'center',
                    fontSize: 13,
                    color: 'var(--color-text-muted)',
                  }}
                >
                  Maximum {MAX_PROFILES} profiles reached. Delete one to add another.
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tip */}
        <div
          style={{
            marginTop: 20,
            padding: '10px 14px',
            borderRadius: 12,
            background: 'var(--color-bg-elevated)',
            fontSize: 12,
            color: 'var(--color-text-muted)',
            lineHeight: 1.6,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
          }}
        >
          <span>💡</span>
          <span>
            Swipe left or long-press a profile card to reveal the delete option.
            Profiles share the same courses but have separate XP, streaks, and levels.
          </span>
        </div>
      </div>
    </div>
  )
}
