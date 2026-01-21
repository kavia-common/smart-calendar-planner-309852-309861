import defaultTheme from 'tailwindcss/defaultTheme'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,ts,tsx,js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        // Sky Party theme
        primary: '#3B82F6',
        secondary: '#A855F7',
        success: '#22C55E',
        error: '#EF4444',
        skyParty: {
          bg: '#0B1220',
          surface: '#111A2E',
          surface2: '#172242',
          text: '#F9FAFB',
          muted: '#9CA3AF',
          ring: 'rgba(59, 130, 246, 0.35)',
        },
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.25rem',
      },
      boxShadow: {
        pop: '0 12px 28px rgba(0,0,0,0.28)',
        glow: '0 0 0 4px rgba(59, 130, 246, 0.20)',
      },
      backgroundImage: {
        'sky-party': 'radial-gradient(1200px circle at 20% 10%, rgba(59,130,246,0.22), transparent 35%), radial-gradient(900px circle at 90% 20%, rgba(168,85,247,0.20), transparent 40%), linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0))',
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
}
