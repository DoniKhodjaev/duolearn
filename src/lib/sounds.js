let audioCtx = null

function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)()
  return audioCtx
}

function playTone(frequency, duration, type = 'sine', gainValue = 0.3, startTime = 0) {
  const ctx = getCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.type = type
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + startTime)
  gain.gain.setValueAtTime(gainValue, ctx.currentTime + startTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration)
  osc.start(ctx.currentTime + startTime)
  osc.stop(ctx.currentTime + startTime + duration)
}

function isSoundEnabled() {
  return localStorage.getItem('soundEnabled') !== 'false'
}

export const sounds = {
  correct() {
    if (!isSoundEnabled()) return
    playTone(523.25, 0.1, 'sine', 0.3, 0)
    playTone(659.25, 0.15, 'sine', 0.3, 0.1)
  },

  wrong() {
    if (!isSoundEnabled()) return
    playTone(200, 0.15, 'sawtooth', 0.2, 0)
    playTone(150, 0.2, 'sawtooth', 0.15, 0.15)
  },

  levelUp() {
    if (!isSoundEnabled()) return
    const notes = [261.63, 329.63, 392, 523.25, 659.25]
    notes.forEach((freq, i) => playTone(freq, 0.15, 'sine', 0.3, i * 0.12))
  },

  streak() {
    if (!isSoundEnabled()) return
    const notes = [880, 1100, 1320, 1760]
    notes.forEach((freq, i) => playTone(freq, 0.08, 'triangle', 0.2, i * 0.08))
  },

  click() {
    if (!isSoundEnabled()) return
    playTone(1200, 0.05, 'square', 0.1, 0)
  },

  heartLost() {
    if (!isSoundEnabled()) return
    playTone(300, 0.1, 'sine', 0.25, 0)
    playTone(200, 0.2, 'sine', 0.2, 0.1)
  },

  lessonComplete() {
    if (!isSoundEnabled()) return
    const melody = [
      [523.25, 0.1, 0], [659.25, 0.1, 0.12], [783.99, 0.1, 0.24],
      [1046.5, 0.2, 0.36], [783.99, 0.1, 0.58], [1046.5, 0.4, 0.7],
    ]
    melody.forEach(([freq, dur, start]) => playTone(freq, dur, 'sine', 0.3, start))
  },

  xpEarned() {
    if (!isSoundEnabled()) return
    playTone(880, 0.05, 'triangle', 0.2, 0)
    playTone(1100, 0.08, 'triangle', 0.2, 0.06)
  },
}
