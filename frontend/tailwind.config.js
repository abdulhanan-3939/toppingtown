/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#1E3A8A',
          navy: '#0A1F44',
          yellow: '#FBBF24',
          gold: '#F59E0B',
          cream: '#FFFDF7',
        },
        primary: {
          DEFAULT: '#1E3A8A',
          foreground: '#FFFFFF',
          50: '#EFF6FF',
          100: '#DBEAFE',
          500: '#3B82F6',
          600: '#1E3A8A',
          700: '#1E40AF',
          900: '#0A1F44',
        },
        accent: {
          DEFAULT: '#FBBF24',
          foreground: '#0A1F44',
          400: '#FBBF24',
          500: '#F59E0B',
        },
        success: { DEFAULT: '#22C55E', light: '#DCFCE7' },
        warning: { DEFAULT: '#F97316', light: '#FFEDD5' },
        danger: { DEFAULT: '#EF4444', light: '#FEE2E2' },
        surface: '#FFFDF7',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '12px',
        xl: '16px',
        '2xl': '20px',
        '3xl': '24px',
      },
      boxShadow: {
        card: '0 4px 20px rgba(30, 58, 138, 0.08)',
        'card-hover': '0 8px 30px rgba(30, 58, 138, 0.15)',
        yellow: '0 4px 20px rgba(251, 191, 36, 0.4)',
        blue: '0 4px 20px rgba(30, 58, 138, 0.3)',
      },
      animation: {
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
        'bounce-in': 'bounceIn 0.4s ease-out',
        'pulse-slow': 'pulse 3s infinite',
      },
      keyframes: {
        slideIn: { from: { transform: 'translateX(-20px)', opacity: '0' }, to: { transform: 'translateX(0)', opacity: '1' } },
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        bounceIn: { '0%': { transform: 'scale(0.9)', opacity: '0' }, '60%': { transform: 'scale(1.02)' }, '100%': { transform: 'scale(1)', opacity: '1' } },
      },
    },
  },
  plugins: [],
};
