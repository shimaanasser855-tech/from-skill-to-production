import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        snow: '#F8FAFC',
        navy: '#173B52',
        teal: {
          DEFAULT: '#28AFC0',
          dark: '#1E8D9B',
        },
        sky: '#9DDBE8',
        cyanSoft: '#E5F7FA',
        peach: '#F4B68B',
        ink: '#263D4A',
        muted: '#788A96',
        borderLight: '#E7EEF2',
      },
      fontFamily: {
        sans: ['var(--font-ibm-arabic)', 'var(--font-tajawal)', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 30px -12px rgba(23, 59, 82, 0.08)',
        elevated: '0 16px 40px -16px rgba(23, 59, 82, 0.14)',
      },
    },
  },
  plugins: [],
};

export default config;
