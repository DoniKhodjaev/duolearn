/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary:  'var(--color-bg-primary)',
          card:     'var(--color-bg-card)',
          elevated: 'var(--color-bg-elevated)',
        },
        gold: {
          DEFAULT: 'var(--color-gold)',
          hover:   'var(--color-gold-hover)',
          pressed: 'var(--color-gold-pressed)',
        },
        green:  { duo: 'var(--color-green)' },
        red:    { duo: 'var(--color-red)' },
        blue:   { duo: 'var(--color-blue)' },
        purple: { duo: 'var(--color-purple)' },
        text: {
          primary:   'var(--color-text)',
          secondary: 'var(--color-text-secondary)',
          muted:     'var(--color-text-muted)',
        },
        border: {
          subtle: 'var(--color-border)',
          accent: 'var(--color-border-accent)',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        card: '16px',
        btn:  '24px',
        input:'12px',
      },
      animation: {
        'pulse-gold': 'pulseGold 2s ease-in-out infinite',
        'flicker':    'flicker 1.5s ease-in-out infinite',
        'float-up':   'floatUp 1s ease-out forwards',
        'shake':      'shake 0.4s ease-in-out',
      },
      keyframes: {
        pulseGold: {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(201,168,76,0.4)' },
          '50%':     { boxShadow: '0 0 0 8px rgba(201,168,76,0)' },
        },
        flicker: {
          '0%,100%': { opacity:'1', transform:'scale(1)' },
          '50%':     { opacity:'0.8', transform:'scale(0.97)' },
        },
        floatUp: {
          '0%':   { opacity:'1', transform:'translateY(0)' },
          '100%': { opacity:'0', transform:'translateY(-60px)' },
        },
        shake: {
          '0%,100%': { transform:'translateX(0)' },
          '25%':     { transform:'translateX(-10px)' },
          '75%':     { transform:'translateX(10px)' },
        },
      },
    },
  },
  plugins: [],
}
