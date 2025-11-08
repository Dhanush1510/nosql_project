/* CSS utilities gathering */

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],  // Tailwind tells to refer this file for css and html
  theme: {
    extend: {
      fontFamily: {
        'arial': ['Arial', 'sans-serif'],
      },
      animation: {
        'pulse': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin': 'spin 1s linear infinite',
      }
    },
  },
  plugins: [],
};

// This file tells which file to be referred for styling and layout of website
// Tailwind CSS - gives low level utility classes like text-center, bg-color-blue: 500 which can be used for styling using css
