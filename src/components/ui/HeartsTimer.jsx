import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HeartIcon, GemIcon } from './Icon'

const MAX_HEARTS = 5
const REFILL_MS = 4 * 60 * 60 * 1000 // 4 hours

function pad(n) { return String(n).padStart(2, '0') }

function formatTime(ms) {
  if (ms <= 0) return '00:00'
  const totalSec = Math.ceil(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`
  return `${pad(m)}:${pad(s)}`
}

export function HeartsTimer({ hearts, onRefill }) {
  const [timeLeft, setTimeLeft] = useState(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    if (hearts >= MAX_HEARTS) { setTimeLeft(null); return }

    function tick() {
      const lastLost = parseInt(localStorage.getItem('heartLastLost') || '0')
      if (!lastLost) return
      const elapsed = Date.now() - lastLost
      const remaining = REFILL_MS - (elapsed % REFILL_MS)
      setTimeLeft(remaining)

      // Auto-refill check
      const heartsToRefill = Math.floor(elapsed / REFILL_MS)
      if (heartsToRefill > 0) {
        const newHearts = Math.min(MAX_HEARTS, hearts + heartsToRefill)
        if (newHearts > hearts) {
          localStorage.setItem('heartLastLost', String(Date.now()))
          onRefill?.(newHearts)
        }
      }
    }

    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [hearts])

  if (hearts >= MAX_HEARTS || timeLeft === null) return null

  return (
    <>
      <motion.button
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full touch-manipulation"
        style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)' }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowModal(true)}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <HeartIcon size={16} color="var(--color-red)" />
        <span className="text-xs font-bold" style={{ color: 'var(--color-red)' }}>
          {hearts}/{MAX_HEARTS}
        </span>
        <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          {formatTime(timeLeft)}
        </span>
      </motion.button>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-black/60"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)} />

            <motion.div
              className="fixed left-4 right-4 bottom-0 z-50 rounded-t-3xl p-6"
              style={{ background: 'var(--color-bg-card)', paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)' }}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              <div className="text-center mb-6">
                <div className="flex items-center justify-center gap-1 mb-3">
                  {Array.from({ length: MAX_HEARTS }).map((_, i) => (
                    <HeartIcon key={i} size={28} color={i < hearts ? '#FF4B4B' : 'var(--color-border)'} />
                  ))}
                </div>
                <h3 className="text-xl font-black text-text-primary mb-1">
                  {hearts === 0 ? 'No Hearts Left!' : `${hearts} Heart${hearts !== 1 ? 's' : ''} Remaining`}
                </h3>
                <p className="text-text-secondary text-sm">
                  Next heart in <span className="font-bold" style={{ color: 'var(--color-red)' }}>{formatTime(timeLeft)}</span>
                </p>
                <p className="text-text-muted text-xs mt-1">
                  Hearts refill 1 every 4 hours automatically
                </p>
              </div>

              <div className="space-y-3">
                <button
                  className="w-full p-4 rounded-btn font-bold text-white text-lg touch-manipulation"
                  style={{
                    background: 'linear-gradient(135deg, var(--color-purple), #A855F7)',
                    boxShadow: '0 4px 0 #7C3AED',
                    minHeight: 56,
                  }}
                  onClick={() => {
                    onRefill?.('gems')
                    setShowModal(false)
                  }}
                >
                  <span className="flex items-center gap-2"><GemIcon size={18} color="white" /> Refill Now — 350 Gems</span>
                </button>
                <button
                  className="w-full p-4 rounded-btn font-semibold text-text-secondary text-base touch-manipulation"
                  onClick={() => setShowModal(false)}
                >
                  Wait for free refill
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
