import { useState, useEffect } from 'react'
import { db } from '../lib/db'

export function useLessons(topicId) {
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!topicId) { setLoading(false); return }
    db.lessons.where('topicId').equals(topicId).sortBy('index')
      .then(setLessons)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [topicId])

  return { lessons, loading }
}
