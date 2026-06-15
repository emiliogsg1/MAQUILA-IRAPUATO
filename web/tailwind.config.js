/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#5BBD2F',
          dark: '#4aa825',
        },
        ink: '#1A1A1A',
        canvas: '#f5f5f3',
        'status-process-bg': '#FAEEDA',
        'status-process-text': '#854F0B',
        'status-delivered-bg': '#EAF3DE',
        'status-delivered-text': '#3B6D11',
        'status-special-bg': '#E6F1FB',
        'status-special-text': '#185FA5',
        'status-partial-bg': '#EEEDFE',
        'status-partial-text': '#3C3489',
        'status-overdue-bg': '#FCEBEB',
        'status-overdue-text': '#A32D2D',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.04)',
      },
    },
  },
  plugins: [],
};
