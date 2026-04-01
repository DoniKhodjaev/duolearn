import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export function PushNotificationsBanner() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const dismissed = localStorage.getItem('notifDismissed')
    if (dismissed) return
    if ('Notification' in window && Notification.permission === 'default') {
      setTimeout(() => setShow(true), 5000)
    }
  }, [])

  async function requestPermission() {
    if (!('Notification' in window)) return
    const perm = await Notification.requestPermission()
    if (perm === 'granted') {
      localStorage.setItem('notifEnabled', 'true')
      scheduleReminder()
    }
    localStorage.setItem('notifDismissed', 'true')
    setShow(false)
  }

  function dismiss() {
    localStorage.setItem('notifDismissed', 'true')
    setShow(false)
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed bottom-24 left-4 right-4 z-40 rounded-2xl p-4 max-w-sm mx-auto"
          style={{
            background: 'var(--color-bg-elevated)',
            border: '1px solid var(--color-gold)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          }}
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
        >
          <div className="flex items-start gap-3">
            <span className="text-3xl">🔔</span>
            <div className="flex-1">
              <div className="font-bold text-text-primary text-sm">Enable reminders?</div>
              <div className="text-text-muted text-xs mt-0.5">Get a daily nudge to keep your streak alive</div>
            </div>
            <button onClick={dismiss} className="text-text-muted">✕</button>
          </div>
          <div className="flex gap-2 mt-3">
            <motion.button
              className="flex-1 py-2.5 rounded-xl font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))', color: '#1A1A1A' }}
              whileTap={{ scale: 0.97 }}
              onClick={requestPermission}
            >
              Enable 🔔
            </motion.button>
            <button className="flex-1 py-2.5 rounded-xl text-sm text-text-muted"
              style={{ background: 'var(--color-bg-primary)' }}
              onClick={dismiss}>
              Not now
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function scheduleReminder() {
  // PWA doesn't support background scheduling without a SW push server
  // Instead we use a visible notification when the app is open after 8pm
  const hour = new Date().getHours()
  if (hour >= 20 && Notification.permission === 'granted') {
    new Notification('🔥 Keep your streak alive!', {
      body: 'Complete a quick lesson today — your streak is counting on you!',
      icon: '/duolearn-ai/icons/icon-192.png',
      badge: '/duolearn-ai/icons/icon-192.png',
    })
  }
}
