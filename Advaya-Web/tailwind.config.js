/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        abyss: '#0B0F19',
        panel: 'rgba(255,255,255,0.05)',
        line: 'rgba(148,163,184,0.16)',
        cyan: '#58F2FF',
        electric: '#3B82F6',
        mint: '#78FFBF',
        warning: '#FF7A18',
        danger: '#FF4D6D',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(88, 242, 255, 0.14), 0 18px 50px rgba(13, 148, 255, 0.22)',
        panel:
          '0 24px 60px rgba(2, 8, 23, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
      },
      backgroundImage: {
        'panel-sheen':
          'linear-gradient(135deg, rgba(88,242,255,0.15) 0%, rgba(59,130,246,0.03) 42%, rgba(120,255,191,0.10) 100%)',
        'dashboard-grid':
          'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};

