/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f7ff',
          500: '#0284c7',
          600: '#0284c7',
          700: '#0369a1',
        },
        // Palette "Dark Premium" — bleu-noir profond pour les fonds et surfaces du
        // mode sombre. Mêmes paliers (100-950) que la palette slate native de
        // Tailwind pour un remplacement direct dans tout le design system
        // (dark:bg-slate-900 -> dark:bg-navy-900, etc.), avec une teinte bleu nuit
        // cohérente plutôt qu'un gris neutre générique.
        navy: {
          50: '#eef1fb',
          100: '#dfe4f5',
          200: '#c2caea',
          300: '#a4aecb',
          400: '#7e8bb3',
          500: '#5f6b93',
          600: '#454f74',
          700: '#2f3759',
          800: '#1a2040',
          900: '#0f1330',
          950: '#080a1c',
        },
      },
      keyframes: {
        blob: {
          '0%, 100%': { transform: 'translate(0px, 0px) scale(1)' },
          '33%': { transform: 'translate(24px, -18px) scale(1.08)' },
          '66%': { transform: 'translate(-16px, 14px) scale(0.94)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        blob: 'blob 9s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
}
