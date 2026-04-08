/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        fuel: {
          petrol: '#22c55e',
          diesel: '#3b82f6',
          super: '#a855f7',
          premium: '#f59e0b',
          ev: '#06b6d4',
        },
        dark: {
          bg: '#1a1a2e',
          surface: '#16213e',
          card: '#0f3460',
          border: '#1e3a5f',
        },
      },
    },
  },
  plugins: [],
}
