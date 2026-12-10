import colors from 'tailwindcss/colors'

/** @type {import('tailwindcss').Config} */
const config = {
  darkMode: 'class',
  content: [
    './resources/views/**/*.blade.php',
    './resources/js/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        // Body — Inter (latin) + Hind Siliguri (Bangla), both self-hosted via @fontsource
        sans: ['BnDigits', 'Inter', '"Hind Siliguri"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // Display — same family as body. Playfair has no Bangla glyphs, so a serif
        // heading made Bangla/English pages look mismatched. One calm sans everywhere.
        display: ['BnDigits', 'Inter', '"Hind Siliguri"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      // ── Fluid display type ── clamp() so headings scale with the viewport.
      fontSize: {
        'display-sm': ['clamp(1.875rem, 1.2rem + 3vw, 2.5rem)',  { lineHeight: '1.15', letterSpacing: '-0.02em' }],
        'display':    ['clamp(2.25rem, 1.1rem + 5vw, 3.75rem)',  { lineHeight: '1.1',  letterSpacing: '-0.02em' }],
        'display-lg': ['clamp(2.75rem, 1.0rem + 6vw, 4.5rem)',   { lineHeight: '1.05', letterSpacing: '-0.025em' }],
      },
      colors: {
        // Warm neutrals instead of cold blue-grey slate — softer on the eyes.
        slate: colors.stone,
        // ── HeavenlyMatch "Ethereal Modern" brand palette ──
        // Primary — brand blue from the HeavenlyMatch logo (Deep Royal Blue #02359E → Electric Blue). primary-600 is the brand.
        primary: {
          50:  '#eef4ff',
          100: '#dce8ff',
          200: '#bad2ff',
          300: '#86b2fb',
          400: '#4d8aee',
          500: '#1d68dc',
          600: '#0a47b8',   // main brand blue (white text = 8:1 contrast)
          700: '#02359e',   // Deep Royal Blue — logo "Heavenly" text
          800: '#022a7d',
          900: '#031f5c',
          950: '#020f33',
        },
        // Love — soft rose reserved for the heart: interest, shortlist, likes.
        love: {
          50:  '#fdf0fb',
          100: '#fbe0f7',
          200: '#f8c2f0',
          300: '#f593e6',
          400: '#f138d8',   // Vibrant Pink — logo heart (left)
          500: '#d41fc0',
          600: '#9d04a0',   // Magenta Purple — logo "Match" text
          700: '#820385',
          800: '#6a0a6d',
          900: '#560c58',
        },
        // Secondary — slate (trust, depth, premium feel). secondary-900 = #0f172a.
        secondary: {
          DEFAULT: '#0f172a',
          50:  '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
        // Accent — amber (highlights, CTAs, celebration). accent-400 = #fbbf24.
        accent: {
          DEFAULT: '#fbbf24',
          50:  '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        // Surface — page background.
        surface: '#f8fafc',
        // Refined gold accent for premium / celebration moments (distinct from amber-*)
        gold: {
          50:  '#FBF6E9',
          100: '#F5EAC7',
          300: '#E8CE7D',
          500: '#C9A24B',
          600: '#AD8636',
          700: '#8C6A29',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        // Soft, diffused card shadow — the "Ethereal Modern" resting elevation.
        card: '0 8px 30px rgb(0 0 0 / 0.04)',
        // Hover elevation — pairs with the `.card-hover` lift utility.
        'card-hover': '0 8px 30px rgb(0 0 0 / 0.08)',
        // Glassmorphism panels.
        glass: '0 8px 32px rgb(0 0 0 / 0.08)',
        modal: '0 20px 60px -10px rgb(0 0 0 / 0.25)',
      },
      transitionTimingFunction: {
        // Playful overshoot for hover lifts / entrances.
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      transitionDuration: {
        fast: '150ms',
        normal: '300ms',
        slow: '500ms',
      },
      keyframes: {
        'ring-draw': {
          '0%':   { 'stroke-dashoffset': '251' },
          '100%': { 'stroke-dashoffset': 'var(--target-offset)' },
        },
        'slide-in-right': {
          '0%':   { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)',    opacity: '1' },
        },
        'fade-in': {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // Subtle entrance for stat numbers (paired with a JS count-up hook)
        'count-up': {
          '0%':   { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // Hover lift for cards (also available as the .card-hover utility)
        'card-lift': {
          '0%':   { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-4px)' },
        },
        // Skeleton loading sweep
        'shimmer': {
          '0%':   { 'background-position': '-200% 0' },
          '100%': { 'background-position': '200% 0' },
        },
        // Gentle attention pulse for a freshly received interest heart
        'heart-pulse': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%':      { transform: 'scale(1.15)' },
        },
        // Mobile bottom-sheet slide up
        'sheet-up': {
          '0%':   { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        // Wizard: shake a card/field on validation error
        'shake': {
          '10%, 90%':        { transform: 'translateX(-1px)' },
          '20%, 80%':        { transform: 'translateX(2px)' },
          '30%, 50%, 70%':   { transform: 'translateX(-4px)' },
          '40%, 60%':        { transform: 'translateX(4px)' },
        },
        // Modal panel: scale + fade entrance/exit (spring on the way in)
        'modal-in': {
          '0%':   { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'modal-out': {
          '0%':   { opacity: '1', transform: 'scale(1)' },
          '100%': { opacity: '0', transform: 'scale(0.95)' },
        },
        // Gentle idle bob for hero art / floating accents.
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        // Pop-in for badges / freshly added items.
        'pop': {
          '0%':   { transform: 'scale(0)', opacity: '0' },
          '70%':  { transform: 'scale(1.2)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        // Subtle page entrance (fade + rise), paired with Inertia navigation.
        'page-in': {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'ring-draw':       'ring-draw 1s ease-out forwards',
        'slide-in-right':  'slide-in-right 0.3s ease-out',
        'fade-in':         'fade-in 0.2s ease-out',
        'count-up':        'count-up 0.5s ease-out forwards',
        'card-lift':       'card-lift 0.3s ease-out forwards',
        'shimmer':         'shimmer 1.5s linear infinite',
        'heart-pulse':     'heart-pulse 0.4s ease-in-out 2',
        'sheet-up':        'sheet-up 0.3s ease-out',
        'shake':           'shake 0.4s ease-in-out',
        'modal-in':        'modal-in 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'modal-out':       'modal-out 0.15s ease-in forwards',
        'float':           'float 6s ease-in-out infinite',
        'pop':             'pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'page-in':         'page-in 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
}

// Older screens used emerald-* for green; fold it into the single brand green.
config.theme.extend.colors.emerald = config.theme.extend.colors.primary

export default config
