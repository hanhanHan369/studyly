// tailwind.config.ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        bg:        'var(--bg)',
        surface:   'var(--surface)',
        border:    'var(--border)',
        primary:   'var(--primary)',
        success:   'var(--success)',
        warning:   'var(--warning)',
      },
      animation: {
        breathe:      'breathe 3s ease-in-out infinite',
        'pulse-dot':  'pulse-dot 1.5s ease-in-out infinite',
        'streak-glow': 'streak-glow 2s ease-in-out infinite',
        'slide-up':   'slide-up 0.3s ease-out forwards',
      },
    },
  },
  plugins: [],
}

export default config
