import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import { HeartIcon } from './Icon'

export function HeartDisplay({ hearts, max = 5 }) {
  const [prevHearts, setPrevHearts] = useState(hearts)
  const [floating, setFloating] = useState(false)

  useEffect(() => {
    if (hearts < prevHearts) {
      setFloating(true)
      setTimeout(() => setFloating(false), 1000)
    }
    setPrevHearts(hearts)
  }, [hearts])

  return (
    <div className="flex items-center gap-0.5 relative">
      {Array.from({ length: max }).map((_, i) => (
        <motion.div
          key={i}
          animate={i === hearts && floating ? { y: [0, -30], opacity: [1, 0], scale: [1, 1.3] } : {}}
          transition={{ duration: 0.8 }}
        >
          <HeartIcon size={18} color={i < hearts ? '#FF4B4B' : 'var(--color-border)'} />
        </motion.div>
      ))}
    </div>
  )
}
