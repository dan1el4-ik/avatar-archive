/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        tg: {
          bg: 'var(--tg-bg)',
          card: 'var(--card)',
          text: 'var(--tg-text)',
          hint: 'var(--tg-hint)',
          link: 'var(--tg-link)',
          button: 'var(--tg-button)',
          'button-text': 'var(--tg-button-text)',
        },
        flash: 'var(--accent)',
        lime: 'var(--accent-2)',
        accent: 'var(--accent-text)',
      },
      fontFamily: {
        display: ['"Unbounded Variable"', 'Unbounded', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Onest Variable"', 'Onest', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: [
          '"JetBrains Mono Variable"',
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        card: '0 30px 70px -30px rgba(0, 0, 0, 0.9)',
        stamp: '0 16px 50px -18px rgba(255, 106, 61, 0.6)',
      },
      keyframes: {
        'frame-in': {
          '0%': { opacity: '0', transform: 'translateX(26px) rotate(0.6deg) scale(0.985)' },
          '100%': { opacity: '1', transform: 'translateX(0) rotate(0) scale(1)' },
        },
        develop: {
          '0%': {
            opacity: '0',
            filter: 'blur(18px) brightness(0.45) saturate(0.15)',
            transform: 'scale(1.045)',
          },
          '55%': { opacity: '1' },
          '100%': {
            opacity: '1',
            filter: 'blur(0) brightness(1) saturate(1)',
            transform: 'scale(1)',
          },
        },
        'stamp-in': {
          '0%': { opacity: '0', transform: 'scale(1.6) rotate(-10deg)' },
          '60%': { opacity: '1', transform: 'scale(0.95) rotate(-2deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(-3deg)' },
        },
        'flash-out': {
          '0%': { opacity: '0' },
          '18%': { opacity: '0.8' },
          '100%': { opacity: '0' },
        },
        'rec-blink': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.2' },
        },
        gallop: {
          '0%': { transform: 'translateX(-140%) rotate(-3deg)' },
          '50%': { transform: 'translateX(110%) rotate(2deg)' },
          '100%': { transform: 'translateX(360%) rotate(-3deg)' },
        },
        'float-soft': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.94)' },
          '60%': { opacity: '1', transform: 'scale(1.015)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        sheen: {
          '0%': { transform: 'translateX(-130%) skewX(-12deg)' },
          '100%': { transform: 'translateX(230%) skewX(-12deg)' },
        },
      },
      animation: {
        'frame-in': 'frame-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
        develop: 'develop 0.95s cubic-bezier(0.22, 1, 0.36, 1) both',
        'stamp-in': 'stamp-in 0.5s cubic-bezier(0.22, 1.4, 0.36, 1) both',
        'flash-out': 'flash-out 0.55s ease-out both',
        'rec-blink': 'rec-blink 1.15s steps(2, end) infinite',
        gallop: 'gallop 1.6s linear infinite',
        'float-soft': 'float-soft 5s ease-in-out infinite',
        'fade-up': 'fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.4s ease-out both',
        'pop-in': 'pop-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        sheen: 'sheen 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
