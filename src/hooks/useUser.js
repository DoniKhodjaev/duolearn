import { useState, useEffect, useCallback } from 'react'
import { db, getOrCreateUser, updateUser } from '../lib/db'
import { getLevelInfo, updateStreak } from '../lib/gamification'

const MAX_HEARTS = 5
const REFILL_MS = 4 * 60 * 60 * 1000

export function useUser() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadUser()
  }, [])

  async function loadUser() {
    try {
      const u = await getOrCreateUser()
      const withRefill = autoRefillHearts(u)
      setUser(withRefill)
    } catch (e) {
      console.error('Failed to load user', e)
    } finally {
      setLoading(false)
    }
  }

  // Auto-refill hearts based on time passed
  function autoRefillHearts(u) {
    if ((u.hearts ?? 5) >= MAX_HEARTS) return u
    const lastLost = parseInt(localStorage.getItem('heartLastLost') || '0')
    if (!lastLost) return u
    const elapsed = Date.now() - lastLost
    const toRefill = Math.floor(elapsed / REFILL_MS)
    if (toRefill > 0) {
      const newHearts = Math.min(MAX_HEARTS, (u.hearts ?? 0) + toRefill)
      updateUser({ hearts: newHearts })
      localStorage.setItem('heartLastLost', String(Date.now()))
      return { ...u, hearts: newHearts }
    }
    return u
  }

  const addXP = useCallback(async (xp) => {
    if (!user) return
    const newXP = (user.xp || 0) + xp
    const levelInfo = getLevelInfo(newXP)
    const updated = { xp: newXP, level: levelInfo.name }

    const today = new Date().toISOString().split('T')[0]
    const streakAction = updateStreak(user.lastActiveDate)

    if (streakAction === 'increment') {
      updated.streak = (user.streak || 0) + 1
      updated.lastActiveDate = today
    } else if (streakAction === 'reset') {
      // Check streak freeze
      const freezeActive = localStorage.getItem('streakFreeze') === today
      if (freezeActive) {
        // Freeze used — keep streak, reset freeze
        updated.streak = user.streak || 1
        updated.lastActiveDate = today
        localStorage.removeItem('streakFreeze')
      } else {
        updated.streak = 1
        updated.lastActiveDate = today
      }
    }

    await updateUser(updated)
    const newUser = { ...user, ...updated }
    setUser(newUser)
    return newUser
  }, [user])

  const addGems = useCallback(async (gems) => {
    if (!user) return
    const newGems = (user.gems || 0) + gems
    await updateUser({ gems: newGems })
    setUser(prev => ({ ...prev, gems: newGems }))
  }, [user])

  const spendGems = useCallback(async (amount) => {
    if (!user || (user.gems || 0) < amount) return false
    const newGems = user.gems - amount
    await updateUser({ gems: newGems })
    setUser(prev => ({ ...prev, gems: newGems }))
    return true
  }, [user])

  const refillHearts = useCallback(async () => {
    if (!user) return false
    const success = await spendGems(350)
    if (success) {
      await updateUser({ hearts: MAX_HEARTS })
      setUser(prev => ({ ...prev, hearts: MAX_HEARTS }))
      localStorage.removeItem('heartLastLost')
    }
    return success
  }, [user, spendGems])

  const loseHeart = useCallback(async () => {
    if (!user) return
    const newHearts = Math.max(0, (user.hearts ?? MAX_HEARTS) - 1)
    await updateUser({ hearts: newHearts })
    if (newHearts < MAX_HEARTS) {
      localStorage.setItem('heartLastLost', String(Date.now()))
    }
    setUser(prev => ({ ...prev, hearts: newHearts }))
    return newHearts
  }, [user])

  const buyStreakFreeze = useCallback(async () => {
    if (!user) return false
    const success = await spendGems(200)
    if (success) {
      const today = new Date().toISOString().split('T')[0]
      localStorage.setItem('streakFreeze', today)
    }
    return success
  }, [user, spendGems])

  const refreshUser = useCallback(async () => {
    const u = await db.user.toCollection().first()
    if (u) setUser(autoRefillHearts(u))
  }, [])

  return {
    user, loading,
    addXP, addGems, spendGems,
    refillHearts, loseHeart,
    buyStreakFreeze, refreshUser,
  }
}
