export const translations = {
  en: {
    // Nav
    home: 'Learn',
    explore: 'Explore',
    profile: 'Profile',
    settings: 'Settings',
    leaderboard: 'Leaderboard',
    // Home
    dailyGoal: 'Daily Goal',
    streak: 'Day Streak',
    hearts: 'Hearts',
    gems: 'Gems',
    continue: 'Continue',
    startLesson: 'Start Lesson',
    locked: 'Locked',
    // Lesson
    checkAnswer: 'Check Answer',
    correct: 'Correct!',
    incorrect: 'Incorrect',
    next: 'Next',
    skip: 'Skip',
    explanation: 'Explanation',
    xpEarned: 'XP Earned',
    // Topic
    createTopic: 'Create Topic',
    topicName: 'Topic Name',
    level: 'Level',
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
    generating: 'Generating your course...',
    generated: 'Course Generated!',
    // Settings
    apiKey: 'Anthropic API Key',
    language: 'Language',
    sound: 'Sound Effects',
    dailyGoalXP: 'Daily Goal (XP)',
    saveSettings: 'Save Settings',
    // Profile
    totalXP: 'Total XP',
    currentLevel: 'Level',
    lessonsCompleted: 'Lessons Completed',
    achievements: 'Achievements',
    // Errors
    noApiKey: 'Please set your API key in Settings first.',
    generationError: 'Failed to generate course. Please try again.',
    // Onboarding
    welcome: 'Welcome to DuoLearn AI',
    subtitle: 'Learn anything with AI-powered lessons',
    getStarted: 'Get Started',
    enterApiKey: 'Enter your Anthropic API Key',
    apiKeyHint: 'Get your key at console.anthropic.com',
    // Exercises
    selectAnswer: 'Select an answer',
    typeAnswer: 'Type your answer',
    arrangeWords: 'Arrange the words in the correct order',
    matchPairs: 'Match the pairs',
    // Complete
    lessonComplete: 'Lesson Complete!',
    perfectLesson: 'Perfect Lesson!',
    bonusXP: 'Bonus XP!',
    keepGoing: 'Keep Going',
    backToHome: 'Back to Home',
  },
  ru: {
    // Nav
    home: 'Учиться',
    explore: 'Исследовать',
    profile: 'Профиль',
    settings: 'Настройки',
    leaderboard: 'Рейтинг',
    // Home
    dailyGoal: 'Дневная цель',
    streak: 'Дней подряд',
    hearts: 'Жизни',
    gems: 'Кристаллы',
    continue: 'Продолжить',
    startLesson: 'Начать урок',
    locked: 'Закрыто',
    // Lesson
    checkAnswer: 'Проверить ответ',
    correct: 'Верно!',
    incorrect: 'Неверно',
    next: 'Далее',
    skip: 'Пропустить',
    explanation: 'Объяснение',
    xpEarned: 'Получено XP',
    // Topic
    createTopic: 'Создать тему',
    topicName: 'Название темы',
    level: 'Уровень',
    beginner: 'Начинающий',
    intermediate: 'Средний',
    advanced: 'Продвинутый',
    generating: 'Генерируем ваш курс...',
    generated: 'Курс создан!',
    // Settings
    apiKey: 'API ключ Anthropic',
    language: 'Язык',
    sound: 'Звуковые эффекты',
    dailyGoalXP: 'Дневная цель (XP)',
    saveSettings: 'Сохранить',
    // Profile
    totalXP: 'Всего XP',
    currentLevel: 'Уровень',
    lessonsCompleted: 'Уроков пройдено',
    achievements: 'Достижения',
    // Errors
    noApiKey: 'Сначала укажите API ключ в настройках.',
    generationError: 'Не удалось создать курс. Попробуйте ещё раз.',
    // Onboarding
    welcome: 'Добро пожаловать в DuoLearn AI',
    subtitle: 'Учитесь чему угодно с AI-уроками',
    getStarted: 'Начать',
    enterApiKey: 'Введите ваш Anthropic API ключ',
    apiKeyHint: 'Получите ключ на console.anthropic.com',
    // Exercises
    selectAnswer: 'Выберите ответ',
    typeAnswer: 'Введите ответ',
    arrangeWords: 'Расставьте слова в правильном порядке',
    matchPairs: 'Соедините пары',
    // Complete
    lessonComplete: 'Урок завершён!',
    perfectLesson: 'Идеальный урок!',
    bonusXP: 'Бонусный XP!',
    keepGoing: 'Продолжить',
    backToHome: 'На главную',
  },
}

export function t(lang, key) {
  return translations[lang]?.[key] || translations.en[key] || key
}
