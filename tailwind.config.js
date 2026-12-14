/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        purple: {
          50: '#F5F3FF',
          100: '#EDE7F6',
          200: '#D1C4E9',
          300: '#B39DDB',
          400: '#9575CD',
          500: '#7E57C2',
          600: '#673AB7',
          700: '#5E35B1',
          800: '#512DA8',
          900: '#4527A0',
        },
        dark: {
          bg: '#1E1E2E',
          card: '#282838',
          border: '#374151',
          input: '#2D2D3D',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 8px rgba(0, 0, 0, 0.1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'fadeIn': 'fadeIn 0.8s ease-in-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
  safelist: [
    'text-2xl',
    'bg-purple-600',
    'text-white',
    'bg-purple-100',
    'text-purple-700',
    'bg-purple-200',
    'text-purple-600',
    'bg-purple-50',
    'bg-green-100',
    'text-green-800',
    'bg-blue-100',
    'text-blue-800',
    'bg-yellow-100',
    'text-yellow-800',
    'bg-indigo-100',
    'text-indigo-800',
    'bg-red-100',
    'text-red-800',
    'dark:bg-dark-bg',
    'dark:bg-dark-card',
    'dark:text-white',
    'dark:text-gray-100',
    'dark:border-dark-border',
    'dark:bg-purple-500',
    'dark:text-purple-300',
    'dark:bg-purple-900',
  ]
}
