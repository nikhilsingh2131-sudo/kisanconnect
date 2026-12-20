export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#14532D', 700: '#166534', 600: '#15803d', 500: '#22c55e', 100: '#dcfce7', 50: '#f0fdf4' },
        cream: { DEFAULT: '#FBF7EE', 200: '#F3ECDA' },
        earth: '#B45309'
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgba(20,83,45,.06), 0 8px 24px rgba(20,83,45,.07)' },
      keyframes: { rise: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'none' } } },
      animation: { rise: 'rise .5s ease-out both' }
    }
  },
  plugins: []
}
