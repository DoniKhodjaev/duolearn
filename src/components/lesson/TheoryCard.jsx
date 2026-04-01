import { motion } from 'framer-motion'

export function TheoryCard({ theory, onContinue }) {
  return (
    <motion.div
      className="flex flex-col h-full"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex-1 overflow-y-auto pb-4">
        <div className="bg-blue-duo/10 border border-blue-duo/30 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">💡</span>
            <h3 className="text-blue-duo font-bold text-lg">{theory.title}</h3>
          </div>
          <p className="text-white leading-relaxed">{theory.explanation}</p>
        </div>

        {theory.codeExample && (
          <div className="bg-bg-primary rounded-xl p-4 mb-4 border border-border-subtle">
            <div className="text-text-muted text-xs mb-2 font-mono uppercase">Example</div>
            <pre className="text-gold font-mono text-sm overflow-x-auto whitespace-pre-wrap">{theory.codeExample}</pre>
          </div>
        )}

        {theory.keyPoints?.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-text-secondary text-sm font-semibold uppercase tracking-wider">Key Points</h4>
            {theory.keyPoints.map((point, i) => (
              <motion.div
                key={i}
                className="flex items-start gap-3 p-3 rounded-xl bg-bg-elevated border border-border-subtle"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <span className="text-gold text-lg mt-0.5">◆</span>
                <span className="text-white text-sm">{point}</span>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <motion.button
        className="w-full p-4 rounded-btn font-bold text-bg-primary text-lg mt-4 touch-manipulation"
        style={{ background: 'linear-gradient(135deg, #C9A84C, #E8C96A)', boxShadow: '0 4px 0 #8B6914', minHeight: 56 }}
        whileTap={{ scale: 0.97, y: 2 }}
        onClick={onContinue}
      >
        Got it! Start Exercises →
      </motion.button>
    </motion.div>
  )
}
