export const LEVELS = [
  { name: 'Bronze I', min: 0, max: 100 },
  { name: 'Bronze II', min: 100, max: 200 },
  { name: 'Bronze III', min: 200, max: 300 },
  { name: 'Bronze IV', min: 300, max: 400 },
  { name: 'Bronze V', min: 400, max: 500 },
  { name: 'Silver I', min: 500, max: 750 },
  { name: 'Silver II', min: 750, max: 1000 },
  { name: 'Silver III', min: 1000, max: 1250 },
  { name: 'Silver IV', min: 1250, max: 1500 },
  { name: 'Silver V', min: 1500, max: 2000 },
  { name: 'Gold I', min: 2000, max: 2500 },
  { name: 'Gold II', min: 2500, max: 3000 },
  { name: 'Gold III', min: 3000, max: 3500 },
  { name: 'Gold IV', min: 3500, max: 4000 },
  { name: 'Gold V', min: 4000, max: 5000 },
  { name: 'Platinum I', min: 5000, max: 7000 },
  { name: 'Platinum II', min: 7000, max: 9000 },
  { name: 'Platinum III', min: 9000, max: 11000 },
  { name: 'Platinum IV', min: 11000, max: 13000 },
  { name: 'Platinum V', min: 13000, max: 15000 },
  { name: 'Diamond I', min: 15000, max: 20000 },
  { name: 'Diamond II', min: 20000, max: 30000 },
  { name: 'Diamond III', min: 30000, max: 50000 },
  { name: 'Diamond IV', min: 50000, max: 100000 },
  { name: 'Diamond V', min: 100000, max: Infinity },
]

export function getLevelInfo(xp) {
  const level = LEVELS.find(l => xp >= l.min && xp < l.max) || LEVELS[LEVELS.length - 1]
  const progress = level.max === Infinity ? 100 : ((xp - level.min) / (level.max - level.min)) * 100
  return { ...level, progress, xp }
}

export function getLevelEmoji(name) {
  if (name.startsWith('Bronze')) return '🥉'
  if (name.startsWith('Silver')) return '🥈'
  if (name.startsWith('Gold')) return '🥇'
  if (name.startsWith('Platinum')) return '💎'
  if (name.startsWith('Diamond')) return '👑'
  return '⭐'
}

export function calculateXP(mistakes, totalQuestions) {
  const base = totalQuestions * 10
  const perfect = mistakes === 0 ? 50 : 0
  return base + perfect
}

export function calculateGems(mistakes) {
  return mistakes === 0 ? 15 : 5
}

export function updateStreak(lastActiveDate) {
  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]

  if (lastActiveDate === today) {
    return null // already active today, no change
  } else if (lastActiveDate === yesterday) {
    return 'increment' // increment streak
  } else {
    return 'reset' // streak broken
  }
}

export const ACHIEVEMENTS = [
  { key: 'first_lesson', title: 'First Steps', description: 'Complete your first lesson', emoji: '🎯', condition: (stats) => stats.lessonsCompleted >= 1 },
  { key: 'five_lessons', title: 'Getting Started', description: 'Complete 5 lessons', emoji: '📚', condition: (stats) => stats.lessonsCompleted >= 5 },
  { key: 'twenty_lessons', title: 'Dedicated Learner', description: 'Complete 20 lessons', emoji: '🎓', condition: (stats) => stats.lessonsCompleted >= 20 },
  { key: 'perfect_lesson', title: 'Perfectionist', description: 'Complete a lesson with no mistakes', emoji: '✨', condition: (stats) => stats.perfectLessons >= 1 },
  { key: 'five_perfect', title: 'Flawless', description: 'Complete 5 perfect lessons', emoji: '💫', condition: (stats) => stats.perfectLessons >= 5 },
  { key: 'week_streak', title: 'Week Warrior', description: 'Maintain a 7-day streak', emoji: '🔥', condition: (stats) => stats.streak >= 7 },
  { key: 'month_streak', title: 'Month Master', description: 'Maintain a 30-day streak', emoji: '🌟', condition: (stats) => stats.streak >= 30 },
  { key: 'century_streak', title: 'Centurion', description: 'Maintain a 100-day streak', emoji: '👑', condition: (stats) => stats.streak >= 100 },
  { key: 'first_topic', title: 'Creator', description: 'Create your first custom topic', emoji: '🎨', condition: (stats) => stats.topicsCreated >= 1 },
  { key: 'ai_explorer', title: 'AI Explorer', description: 'Create 5 custom topics', emoji: '🤖', condition: (stats) => stats.topicsCreated >= 5 },
  { key: 'xp_hunter_100', title: 'XP Hunter', description: 'Earn 100 XP', emoji: '⚡', condition: (stats) => stats.totalXP >= 100 },
  { key: 'xp_hunter_1000', title: 'XP Champion', description: 'Earn 1000 XP', emoji: '🏆', condition: (stats) => stats.totalXP >= 1000 },
  { key: 'xp_hunter_5000', title: 'XP Legend', description: 'Earn 5000 XP', emoji: '💎', condition: (stats) => stats.totalXP >= 5000 },
  { key: 'gem_collector', title: 'Gem Collector', description: 'Collect 500 gems', emoji: '💍', condition: (stats) => stats.totalGems >= 500 },
  { key: 'speed_learner', title: 'Speed Learner', description: 'Complete 3 lessons in one day', emoji: '⚡', condition: (stats) => stats.lessonsToday >= 3 },
  { key: 'night_owl', title: 'Night Owl', description: 'Complete a lesson after midnight', emoji: '🦉', condition: (stats) => stats.isNightOwl },
  { key: 'early_bird', title: 'Early Bird', description: 'Complete a lesson before 7am', emoji: '🐦', condition: (stats) => stats.isEarlyBird },
  { key: 'gold_level', title: 'Gold Status', description: 'Reach Gold level', emoji: '🥇', condition: (stats) => stats.totalXP >= 2000 },
  { key: 'diamond_level', title: 'Diamond Status', description: 'Reach Diamond level', emoji: '💠', condition: (stats) => stats.totalXP >= 15000 },
  { key: 'comeback', title: 'Comeback Kid', description: 'Return after a streak break', emoji: '💪', condition: (stats) => stats.comebackUsed },
]

export function checkAchievements(stats, unlockedKeys) {
  return ACHIEVEMENTS.filter(a => !unlockedKeys.includes(a.key) && a.condition(stats))
}
