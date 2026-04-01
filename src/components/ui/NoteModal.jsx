import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { saveNote } from '../../lib/db'

export function NoteModal({ show, onClose, topicId, lessonId, questionIndex, existingNote }) {
  const [text, setText] = useState(existingNote || '')
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    if (!text.trim()) return
    await saveNote(topicId, lessonId, questionIndex, text.trim())
    setSaved(true)
    setTimeout(() => { setSaved(false); onClose() }, 800)
  }

  return (
    <AnimatePresence>
      {show && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-black/60"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose} />
          <motion.div
            className="fixed left-4 right-4 bottom-0 z-50 rounded-t-3xl p-5"
            style={{
              background: 'var(--color-bg-card)',
              paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)',
              border: '1px solid var(--color-border)',
            }}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black text-lg" style={{ color: 'var(--color-text)' }}>📝 Add Note</h3>
              <button onClick={onClose} className="text-text-muted text-xl w-8 h-8 flex items-center justify-center">✕</button>
            </div>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Write your note about this question..."
              className="w-full rounded-2xl p-4 resize-none outline-none"
              style={{
                background: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text)',
                fontSize: 16,
                minHeight: 120,
              }}
              autoFocus
            />
            <motion.button
              className="w-full mt-4 p-4 rounded-btn font-bold text-lg"
              style={{
                background: saved ? 'var(--color-green)' : 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))',
                boxShadow: `0 4px 0 ${saved ? '#2d6e00' : 'var(--color-gold-pressed)'}`,
                color: '#1A1A1A',
              }}
              whileTap={{ scale: 0.97, y: 2 }}
              onClick={handleSave}
            >
              {saved ? '✓ Saved!' : 'Save Note'}
            </motion.button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
