import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export function OfflineIndicator() {
  const [offline, setOffline] = useState(!navigator.onLine)
  const [showBack, setShowBack] = useState(false)

  useEffect(() => {
    function onOffline() { setOffline(true); setShowBack(false) }
    function onOnline() { setOffline(false); setShowBack(true); setTimeout(() => setShowBack(false), 3000) }
    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)
    return () => { window.removeEventListener('offline', onOffline); window.removeEventListener('online', onOnline) }
  }, [])

  return (
    <AnimatePresence>
      {(offline || showBack) && (
        <motion.div
          className="fixed top-0 left-0 right-0 z-[100] flex items-center justify-center py-2 text-sm font-bold"
          style={{
            background: offline ? 'var(--color-red)' : 'var(--color-green)',
            paddingTop: 'calc(env(safe-area-inset-top, 0px) + 8px)',
            color: 'white',
          }}
          initial={{ y: -50 }} animate={{ y: 0 }} exit={{ y: -50 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          {offline ? '📵 Offline — lessons still work!' : '✅ Back online'}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
