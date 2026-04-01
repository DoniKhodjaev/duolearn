import { motion } from 'framer-motion'
import { SkillNode } from './SkillNode'

export function SkillTree({ units, completedLessonIds, onLessonClick }) {
  let globalIndex = 0

  return (
    <div className="flex flex-col items-center pb-24">
      {units.map((unit, ui) => (
        <div key={unit.id} className="w-full max-w-sm">
          {/* Unit header */}
          <motion.div
            className="mx-4 mb-6 rounded-2xl p-4 border border-border-subtle relative overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #1A1A1A, #111111)' }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: ui * 0.1 }}
          >
            <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl bg-gold" />
            <div className="pl-3">
              <div className="text-2xl mb-1">{unit.emoji}</div>
              <div className="text-white font-bold text-lg">{unit.title}</div>
              <div className="text-text-secondary text-sm">
                {unit.lessons.filter(l => completedLessonIds.includes(l.id + '_' + unit.id)).length} / {unit.lessons.length} lessons
              </div>
            </div>
          </motion.div>

          {/* Skill path */}
          <div className="relative">
            {unit.lessons.map((lesson, li) => {
              const lessonKey = lesson.id + '_' + unit.id
              const completed = completedLessonIds.includes(lessonKey)
              const prevCompleted = li === 0 || completedLessonIds.includes(unit.lessons[li - 1].id + '_' + unit.id)
              const isCurrent = !completed && prevCompleted
              const isUnlocked = completed || isCurrent

              // Zigzag pattern
              const positions = [
                'self-center',
                'self-end mr-8',
                'self-center',
                'self-start ml-8',
                'self-center',
              ]
              const pos = positions[li % positions.length]

              const idx = globalIndex++

              return (
                <motion.div
                  key={lesson.id}
                  className={`flex flex-col ${pos} mb-4`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: ui * 0.15 + li * 0.05 }}
                >
                  <SkillNode
                    lesson={{ ...lesson, completed }}
                    index={idx}
                    isUnlocked={isUnlocked}
                    isCurrent={isCurrent}
                    onClick={() => isUnlocked && onLessonClick(unit, lesson)}
                  />
                  <span className="text-xs text-text-muted text-center mt-1 max-w-16 truncate">{lesson.title}</span>
                </motion.div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
