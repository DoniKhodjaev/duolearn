import { useState, useEffect, lazy, Suspense } from 'react'
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { HomeIcon, ExploreIcon, DiscoverIcon, StudioIcon, ProfileIcon } from './components/ui/Icon'
import { Home }           from './pages/Home'
import { TopicBrowser }   from './pages/TopicBrowser'
import { TopicCreator }   from './pages/TopicCreator'
import { LessonPage }     from './pages/LessonPage'
import { LessonComplete } from './pages/LessonComplete'
import { Profile }        from './pages/Profile'
import { Settings }       from './pages/Settings'
import { Leaderboard }    from './pages/Leaderboard'
import { DiscoverFeed }   from './pages/DiscoverFeed'
import { AIStudio }       from './pages/AIStudio'
import { DailyChallenge } from './pages/DailyChallenge'
import { PracticeMode }   from './pages/PracticeMode'
import { SpacedRepetition } from './pages/SpacedRepetition'
import { Shop }           from './pages/Shop'
import { Leagues }        from './pages/Leagues'
import { Analytics }      from './pages/Analytics'
import { AICoach }        from './pages/AICoach'
import { CourseShare }    from './pages/CourseShare'
import { MultiProfile }   from './pages/MultiProfile'
import { Splash }         from './pages/Splash'
import { AchievementToast }      from './components/ui/AchievementToast'
import { AITutor }               from './components/ui/AITutor'
import { OfflineIndicator }      from './components/ui/OfflineIndicator'
import { PushNotificationsBanner } from './components/ui/PushNotifications'
import { useAchievementsCtx }    from './context/AchievementsContext'
import { getOrCreateUser }       from './lib/db'

const NAV_TABS = [
  { path: '/home',     label: 'Learn',    Icon: HomeIcon,     labelRu: 'Учиться' },
  { path: '/explore',  label: 'Explore',  Icon: ExploreIcon,  labelRu: 'Темы'    },
  { path: '/discover', label: 'Discover', Icon: DiscoverIcon, labelRu: 'Открыть' },
  { path: '/studio',   label: 'Studio',   Icon: StudioIcon,   labelRu: 'Студия'  },
  { path: '/profile',  label: 'Profile',  Icon: ProfileIcon,  labelRu: 'Профиль' },
]

const HIDE_NAV = ['/lesson/', '/lesson-complete', '/create-topic', '/splash',
                  '/studio', '/discover', '/daily', '/practice', '/review',
                  '/shop', '/leagues', '/analytics', '/coach', '/share', '/profiles']

function BottomNav({ lang }) {
  const navigate  = useNavigate()
  const location  = useLocation()
  const shouldHide = HIDE_NAV.some(p => location.pathname.startsWith(p))
  if (shouldHide) return null

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t"
      style={{
        background:          'var(--color-bg-primary)',
        borderColor:         'var(--color-border)',
        paddingBottom:       'env(safe-area-inset-bottom, 8px)',
        backdropFilter:      'blur(16px)',
        WebkitBackdropFilter:'blur(16px)',
      }}
    >
      <div className="flex">
        {NAV_TABS.map(tab => {
          const active = location.pathname === tab.path ||
                         (tab.path === '/profile' && ['/leaderboard','/settings'].includes(location.pathname))
          return (
            <motion.button
              key={tab.path}
              className="flex-1 flex flex-col items-center py-2 touch-manipulation"
              style={{ minHeight: 56 }}
              whileTap={{ scale: 0.85 }}
              onClick={() => navigate(tab.path)}
            >
              <motion.span
                animate={active ? { scale: [1, 1.25, 1] } : {}}
                transition={{ duration: 0.3 }}>
                <tab.Icon size={24} color={active ? 'var(--color-gold)' : 'var(--color-text-muted)'} />
              </motion.span>
              <span className="text-xs mt-0.5 font-semibold"
                style={{ color: active ? 'var(--color-gold)' : 'var(--color-text-muted)' }}>
                {lang === 'ru' ? tab.labelRu : tab.label}
              </span>
              {active && (
                <motion.div className="w-1 h-1 rounded-full mt-0.5"
                  style={{ background: 'var(--color-gold)' }}
                  layoutId="nav-dot" />
              )}
            </motion.button>
          )
        })}
      </div>
    </nav>
  )
}

// Full-screen pages that need their own nav overlay
function FullScreenNav({ lang }) {
  const navigate = useNavigate()
  const location = useLocation()
  const fullScreenPaths = ['/discover', '/studio']
  if (!fullScreenPaths.some(p => location.pathname.startsWith(p))) return null
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t"
      style={{
        background: 'var(--color-bg-primary)',
        borderColor: 'var(--color-border)',
        paddingBottom: 'env(safe-area-inset-bottom, 8px)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}>
      <div className="flex">
        {NAV_TABS.map(tab => {
          const active = location.pathname === tab.path
          return (
            <motion.button key={tab.path}
              className="flex-1 flex flex-col items-center py-2 touch-manipulation"
              style={{ minHeight: 56 }}
              whileTap={{ scale: 0.85 }}
              onClick={() => navigate(tab.path)}>
              <tab.Icon size={24} color={active ? 'var(--color-gold)' : 'var(--color-text-muted)'} />
              <span className="text-xs mt-0.5 font-semibold"
                style={{ color: active ? 'var(--color-gold)' : 'var(--color-text-muted)' }}>
                {lang === 'ru' ? tab.labelRu : tab.label}
              </span>
              {active && <div className="w-1 h-1 rounded-full mt-0.5" style={{ background: 'var(--color-gold)' }} />}
            </motion.button>
          )
        })}
      </div>
    </nav>
  )
}

const Spinner = () => (
  <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--color-bg-primary)' }}>
    <motion.div className="w-10 h-10 rounded-full border-4"
      style={{ borderColor: 'var(--color-border)', borderTopColor: 'var(--color-gold)' }}
      animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
  </div>
)

export default function App() {
  const [onboarded, setOnboarded]   = useState(null)
  const [lang, setLang]             = useState('en')
  const { toast }                   = useAchievementsCtx()
  const location                    = useLocation()

  useEffect(() => {
    const key = localStorage.getItem('anthropicKey')
    const storedLang = localStorage.getItem('appLanguage') || 'en'
    setLang(storedLang)
    getOrCreateUser().then(() => {
      setOnboarded(localStorage.getItem('onboarded') === 'true' || !!key)
    })
  }, [])

  function handleSplashComplete() {
    localStorage.setItem('onboarded', 'true')
    setLang(localStorage.getItem('appLanguage') || 'en')
    setOnboarded(true)
  }

  if (onboarded === null) return <Spinner />
  if (!onboarded) return <Splash onComplete={handleSplashComplete} />

  const hideTutor = ['/lesson/', '/lesson-complete', '/studio', '/daily', '/practice'].some(p => location.pathname.startsWith(p))
  const hidePush  = ['/lesson/', '/splash'].some(p => location.pathname.startsWith(p))

  return (
    <div className="relative">
      <OfflineIndicator />
      <AchievementToast achievement={toast} />
      {!hideTutor && <AITutor />}
      {!hidePush  && <PushNotificationsBanner />}

      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/"              element={<Navigate to="/home" replace />} />
          <Route path="/home"          element={<Home lang={lang} />} />
          <Route path="/explore"       element={<TopicBrowser lang={lang} />} />
          <Route path="/create-topic"  element={<TopicCreator lang={lang} />} />
          <Route path="/discover"      element={<DiscoverFeed lang={lang} />} />
          <Route path="/studio"        element={<AIStudio lang={lang} />} />
          <Route path="/daily"         element={<DailyChallenge lang={lang} />} />
          <Route path="/practice"      element={<PracticeMode lang={lang} />} />
          <Route path="/review"        element={<SpacedRepetition lang={lang} />} />
          <Route path="/shop"          element={<Shop lang={lang} />} />
          <Route path="/leagues"       element={<Leagues lang={lang} />} />
          <Route path="/analytics"     element={<Analytics lang={lang} />} />
          <Route path="/coach"         element={<AICoach lang={lang} />} />
          <Route path="/share"         element={<CourseShare lang={lang} />} />
          <Route path="/profiles"      element={<MultiProfile lang={lang} />} />
          <Route path="/lesson/:topicId/:unitId/:lessonId" element={<LessonPage />} />
          <Route path="/lesson-complete" element={<LessonComplete />} />
          <Route path="/profile"       element={<Profile lang={lang} />} />
          <Route path="/settings"      element={<Settings lang={lang} onLangChange={l => { setLang(l); localStorage.setItem('appLanguage', l) }} />} />
          <Route path="/leaderboard"   element={<Leaderboard lang={lang} />} />
        </Routes>
      </AnimatePresence>

      <BottomNav lang={lang} />
      <FullScreenNav lang={lang} />
    </div>
  )
}
