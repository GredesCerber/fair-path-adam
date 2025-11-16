/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2563eb',
        secondary: '#64748b',
        accent: '#fbbf24',
        brand: {
          trust: {
            light: '#c7e8ff',
            DEFAULT: '#5ab5f5',
            dark: '#1d6fb8',
          },
          fairness: {
            light: '#ffe6b3',
            DEFAULT: '#f4b740',
            dark: '#b07904',
          },
          responsibility: {
            light: '#c4f5e6',
            DEFAULT: '#3cc4a0',
            dark: '#177f64',
          },
        },
        surface: {
          base: '#f5f7fb',
          elevated: '#ffffff',
          muted: '#e4e9f4',
        },
        ink: {
          base: '#111827',
          muted: '#475569',
          subtle: '#94a3b8',
        },
        // Phase-specific colors for game flow
        phase: {
          answer: {
            light: '#dbeafe',
            DEFAULT: '#3b82f6',
            dark: '#1e40af',
          },
          review: {
            light: '#fef3c7',
            DEFAULT: '#f59e0b',
            dark: '#b45309',
          },
          appeal: {
            light: '#fce7f3',
            DEFAULT: '#ec4899',
            dark: '#be185d',
          },
          results: {
            light: '#d1fae5',
            DEFAULT: '#10b981',
            dark: '#047857',
          },
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        display: ['"Manrope"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        soft: '24px',
        card: '16px',
        button: '12px',
      },
      boxShadow: {
        soft: '0 12px 30px rgba(15, 23, 42, 0.08)',
        inset: 'inset 0 2px 4px rgba(15, 23, 42, 0.06)',
        card: '0 4px 12px rgba(15, 23, 42, 0.12)',
        'card-hover': '0 8px 24px rgba(15, 23, 42, 0.16)',
      },
      spacing: {
        'section': '2rem',
        'card-padding': '1.5rem',
      },
    },
  },
  plugins: [],
};
