import Dexie from 'dexie'

export const db = new Dexie('DuoLearnAI')

db.version(2).stores({
  topics:       '++id, name, language, level, createdAt, lessonsGenerated',
  lessons:      '++id, topicId, index, title, type, content, completed, score',
  progress:     '++id, topicId, lessonId, completedAt, xpEarned, mistakes',
  user:         '++id, name, xp, level, streak, lastActiveDate, hearts, gems, language',
  achievements: '++id, key, unlockedAt',
  dailyGoal:    '++id, date, xpEarned, goalXP',
  notes:        '++id, topicId, lessonId, questionIndex, text, createdAt',
  glossary:     '++id, topicId, term, definition, createdAt',
})

export async function getOrCreateUser() {
  let user = await db.user.toCollection().first()
  if (!user) {
    const id = await db.user.add({
      name: 'Learner',
      xp: 0,
      level: 'Bronze I',
      streak: 0,
      lastActiveDate: null,
      hearts: 5,
      gems: 100,
      language: 'en',
    })
    user = await db.user.get(id)
  }
  return user
}

export async function updateUser(data) {
  const user = await db.user.toCollection().first()
  if (user) {
    await db.user.update(user.id, data)
    return { ...user, ...data }
  }
}

export async function saveProgress(topicId, lessonId, xpEarned, mistakes) {
  await db.progress.add({
    topicId, lessonId,
    completedAt: new Date().toISOString(),
    xpEarned, mistakes,
  })
  const today = new Date().toISOString().split('T')[0]
  const dailyGoal = await db.dailyGoal.where('date').equals(today).first()
  if (dailyGoal) {
    await db.dailyGoal.update(dailyGoal.id, { xpEarned: dailyGoal.xpEarned + xpEarned })
  } else {
    await db.dailyGoal.add({ date: today, xpEarned, goalXP: 50 })
  }
  // Track weekly XP
  const weekKey = getISOWeek()
  const weekly = JSON.parse(localStorage.getItem('weeklyXP') || '{}')
  if (weekly.week !== weekKey) {
    localStorage.setItem('weeklyXP', JSON.stringify({ week: weekKey, xp: xpEarned }))
  } else {
    localStorage.setItem('weeklyXP', JSON.stringify({ week: weekKey, xp: (weekly.xp || 0) + xpEarned }))
  }
}

function getISOWeek() {
  const now = new Date()
  const start = new Date(now.getFullYear(), 0, 1)
  return `${now.getFullYear()}-W${Math.ceil(((now - start) / 86400000 + start.getDay() + 1) / 7)}`
}

export async function getTodayProgress() {
  const today = new Date().toISOString().split('T')[0]
  return await db.dailyGoal.where('date').equals(today).first()
}

export async function getAllProgress() {
  return await db.progress.toArray()
}

export async function saveNote(topicId, lessonId, questionIndex, text) {
  const existing = await db.notes
    .where({ topicId, lessonId, questionIndex }).first()
  if (existing) {
    await db.notes.update(existing.id, { text, createdAt: new Date().toISOString() })
  } else {
    await db.notes.add({ topicId, lessonId, questionIndex, text, createdAt: new Date().toISOString() })
  }
}

export async function getNotes(topicId, lessonId) {
  return db.notes.where({ topicId, lessonId }).toArray()
}
