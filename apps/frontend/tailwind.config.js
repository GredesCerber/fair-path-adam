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
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        display: ['"Manrope"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        soft: '24px',
      },
      boxShadow: {
        soft: '0 12px 30px rgba(15, 23, 42, 0.08)',
        inset: 'inset 0 2px 4px rgba(15, 23, 42, 0.06)',
      },
    },
  },
  plugins: [],
};
