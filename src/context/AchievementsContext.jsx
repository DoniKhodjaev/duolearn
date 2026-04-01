import { createContext, useContext, useState, useCallback } from 'react'
import { db } from '../lib/db'
import { checkAchievements } from '../lib/gamification'

const AchievementsContext = createContext(null)

export function AchievementsProvider({ children }) {
  const [toast, setToast] = useState(null)

  const checkAndUnlock = useCallback(async (stats) => {
    try {
      const existing = await db.achievements.toArray()
      const unlockedKeys = existing.map(a => a.key)
      const newAchievements = checkAchievements(stats, unlockedKeys)

      for (const achievement of newAchievements) {
        await db.achievements.add({ key: achievement.key, unlockedAt: new Date().toISOString() })
        setToast(achievement)
        await new Promise(r => setTimeout(r, 3500))
      }
      setToast(null)
    } catch (e) {
      console.error('Achievement check failed', e)
    }
  }, [])

  return (
    <AchievementsContext.Provider value={{ toast, checkAndUnlock }}>
      {children}
    </AchievementsContext.Provider>
  )
}

export function useAchievementsCtx() {
  return useContext(AchievementsContext)
}
