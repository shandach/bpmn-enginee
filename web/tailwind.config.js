/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dbe8ff',
          200: '#bdd3ff',
          300: '#90b4ff',
          400: '#5b8bfb',
          500: '#3666f2',
          600: '#1f48e0',
          700: '#1a39c4',
          800: '#1c33a0',
          900: '#1d317f',
          950: '#161f4d',
        },
        navy: {
          800: '#16243d',
          900: '#101a2e',
          950: '#0a1220',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(16 24 40 / 0.04), 0 1px 3px 0 rgb(16 24 40 / 0.06)',
        pop: '0 10px 30px -10px rgb(16 24 40 / 0.25)',
      },
    },
  },
  plugins: [],
};
