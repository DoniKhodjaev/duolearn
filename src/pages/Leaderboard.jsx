import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { db } from '../lib/db'
import { getLevelEmoji } from '../lib/gamification'
import { t } from '../lib/i18n'

// Simulated leaderboard entries
const MOCK_ENTRIES = [
  { name: 'Alex K.', xp: 4250, level: 'Gold V', streak: 45 },
  { name: 'Maria S.', xp: 3100, level: 'Gold II', streak: 30 },
  { name: 'David L.', xp: 2800, level: 'Gold I', streak: 21 },
  { name: 'Emma W.', xp: 1950, level: 'Silver V', streak: 14 },
  { name: 'Chris P.', xp: 1200, level: 'Silver II', streak: 9 },
  { name: 'Sofia R.', xp: 850, level: 'Silver I', streak: 7 },
  { name: 'James T.', xp: 420, level: 'Bronze V', streak: 3 },
]

export function Leaderboard({ lang }) {
  const [myXP, setMyXP] = useState(0)
  const [myLevel, setMyLevel] = useState('Bronze I')
  const [myStreak, setMyStreak] = useState(0)
  const [myName, setMyName] = useState('You')
  const [entries, setEntries] = useState([])

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const user = await db.user.toCollection().first()
    if (user) {
      setMyXP(user.xp || 0)
      setMyLevel(user.level || 'Bronze I')
      setMyStreak(user.streak || 0)
      setMyName(user.name || 'You')
    }

    const myEntry = { name: user?.name || 'You', xp: user?.xp || 0, level: user?.level || 'Bronze I', streak: user?.streak || 0, isMe: true }
    const all = [...MOCK_ENTRIES, myEntry].sort((a, b) => b.xp - a.xp)
    setEntries(all)
  }

  const medals = ['🥇', '🥈', '🥉']

  return (
    <div className="flex flex-col min-h-dvh bg-bg-primary"
      style={{ paddingTop: 'env(safe-area-inset-top, 0)' }}>

      <div className="sticky top-0 z-10 bg-bg-primary border-b border-border-subtle px-4 py-4"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}>
        <h1 className="text-2xl font-black text-white">{t(lang, 'leaderboard')}</h1>
        <p className="text-text-muted text-sm">Weekly Rankings</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-28">
        {/* Top 3 podium */}
        <div className="flex items-end justify-center gap-3 py-8">
          {entries.slice(0, 3).map((entry, i) => {
            const order = [1, 0, 2][i] // 2nd, 1st, 3rd
            const heights = ['h-24', 'h-32', 'h-20']
            const actual = entries[order]
            if (!actual) return null
            return (
              <motion.div
                key={order}
                className="flex flex-col items-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: order * 0.1 }}
              >
                <div className="text-3xl mb-1">{medals[order]}</div>
                <div className="text-white text-xs font-bold mb-1 max-w-16 text-center truncate">{actual.name}</div>
                <div
                  className={`w-16 ${heights[i]} rounded-t-xl flex items-center justify-center text-2xl border-t-2 ${
                    order === 0 ? 'bg-gold/20 border-gold' : order === 1 ? 'bg-text-secondary/10 border-text-secondary' : 'bg-amber-900/20 border-amber-800'
                  }`}
                >
                  {getLevelEmoji(actual.level)}
                </div>
                <div className="text-text-secondary text-xs">{actual.xp} XP</div>
              </motion.div>
            )
          })}
        </div>

        {/* Full leaderboard */}
        <div className="space-y-3">
          {entries.map((entry, i) => (
            <motion.div
              key={i}
              className={`flex items-center gap-4 p-4 rounded-2xl border ${
                entry.isMe
                  ? 'border-gold bg-gold/10'
                  : 'border-border-subtle bg-bg-elevated'
              }`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <div className="text-xl w-8 text-center font-black text-text-secondary">
                {i < 3 ? medals[i] : `#${i + 1}`}
              </div>
              <div className="text-2xl">{getLevelEmoji(entry.level)}</div>
              <div className="flex-1">
                <div className={`font-bold ${entry.isMe ? 'text-gold' : 'text-white'}`}>
                  {entry.name} {entry.isMe && '(You)'}
                </div>
                <div className="text-text-muted text-sm">{entry.level} · 🔥{entry.streak}</div>
              </div>
              <div className="text-right">
                <div className="text-gold font-black">{entry.xp.toLocaleString()}</div>
                <div className="text-text-muted text-xs">XP</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
