import { motion, AnimatePresence } from 'framer-motion'
import { ShieldIcon, GemIcon, FlameIcon, CheckIcon } from './Icon'

export function StreakFreezeModal({ show, streak, gems, onBuy, onClose }) {
  const COST = 200
  const canAfford = gems >= COST
  const isActive = !!localStorage.getItem('streakFreeze')

  return (
    <AnimatePresence>
      {show && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-black/60"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose} />

          <motion.div
            className="fixed left-4 right-4 bottom-0 z-50 rounded-t-3xl p-6"
            style={{
              background: 'var(--color-bg-card)',
              paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)',
            }}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            <div className="text-center mb-6">
              <motion.div
                className="flex justify-center mb-3"
                animate={{ rotate: [0, -10, 10, 0] }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <ShieldIcon size={56} color="#1CB0F6" />
              </motion.div>
              <h3 className="text-xl font-black text-text-primary mb-1">Streak Freeze</h3>
              <p className="text-text-secondary text-sm">
                Protect your <span className="font-bold flex items-center gap-1 inline-flex" style={{ color: 'var(--color-gold)' }}>
                  <FlameIcon size={14} color="var(--color-gold)" /> {streak}-day streak
                </span> from breaking
              </p>
              <p className="text-text-muted text-xs mt-2">
                If you miss a day, your streak won't reset
              </p>
            </div>

            {isActive ? (
              <div className="p-4 rounded-2xl text-center mb-4"
                style={{ background: 'rgba(88,204,2,0.1)', border: '1px solid var(--color-green)' }}>
                <div className="flex justify-center mb-1"><CheckIcon size={28} color="var(--color-green)" /></div>
                <div className="font-bold" style={{ color: 'var(--color-green)' }}>Streak Freeze Active!</div>
                <div className="text-text-muted text-sm">Your streak is protected for today</div>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  className="w-full p-4 rounded-btn font-bold text-white text-lg touch-manipulation disabled:opacity-50"
                  style={{
                    background: canAfford
                      ? 'linear-gradient(135deg, #1CB0F6, #0E86C0)'
                      : 'var(--color-bg-elevated)',
                    boxShadow: canAfford ? '0 4px 0 #0A5F85' : 'none',
                    color: canAfford ? 'white' : 'var(--color-text-muted)',
                    minHeight: 56,
                  }}
                  disabled={!canAfford}
                  onClick={() => { onBuy(); onClose() }}
                >
                  <span className="flex items-center gap-2">
                    <ShieldIcon size={18} color="white" /> Activate —
                    <GemIcon size={16} color="white" /> {COST} Gems
                  </span>
                </button>
                {!canAfford && (
                  <p className="text-center text-xs" style={{ color: 'var(--color-red)' }}>
                    Not enough gems (you have {gems})
                  </p>
                )}
                <button className="w-full p-4 text-text-secondary font-semibold touch-manipulation" onClick={onClose}>
                  Cancel
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
