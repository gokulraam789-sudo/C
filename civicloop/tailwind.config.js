/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#14306b', 50: '#eef2fa', 100: '#dce5f5', 600: '#1c3f8a', 700: '#0f2556', 800: '#0a1b3f' },
      },
      fontFamily: {
        heading: ['Tinos', 'Georgia', 'serif'],
        body: ['Arimo', 'Arial', 'sans-serif'],
      },
      borderRadius: { DEFAULT: '3px', sm: '2px', md: '3px', lg: '4px', xl: '4px', '2xl': '4px', full: '9999px' },
      boxShadow: { DEFAULT: 'none', sm: 'none', md: 'none', lg: 'none' },
    },
  },
  plugins: [],
};
