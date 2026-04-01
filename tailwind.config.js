/** @type {import('tailwindcss').Config} */
export default {
  // Dark mode via class strategy — we always add 'dark' to <html>
  darkMode: 'class',
  content: ['./src/renderer/**/*.{html,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // App-specific dark palette
        surface: {
          DEFAULT: '#0f1117',   // deepest background
          raised: '#161b22',    // panels
          overlay: '#1c2230',   // hover / selected rows
          border: '#2a3240',    // borders
        },
        accent: {
          DEFAULT: '#4c9cf8',   // primary blue accent
          hover: '#71b3ff',
          muted: '#2a4a70',
        },
        text: {
          primary: '#e6edf3',
          secondary: '#8b949e',
          muted: '#484f58',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
