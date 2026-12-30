/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        midnight: {
          950: '#03060f',
          900: '#050a18',
          850: '#081024',
          800: '#0c1630',
          700: '#132042',
          600: '#1e305e',
        },
        signal: {
          cyan: '#22d3ee',
          teal: '#2dd4bf',
          indigo: '#818cf8',
          violet: '#a78bfa',
          amber: '#f59e0b',
          rose: '#fb7185',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      backgroundImage: {
        'radial-glow':
          'radial-gradient(ellipse at center, rgba(34, 211, 238, 0.14) 0%, rgba(129, 140, 248, 0.06) 40%, transparent 72%)',
        'grid-subtle':
          'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(2, 6, 23, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.07)',
        'signal-sm': '0 0 20px rgba(34, 211, 238, 0.18)',
        'signal-lg': '0 0 44px rgba(34, 211, 238, 0.22)',
      },
      animation: {
        'pulse-slow': 'pulse 3.6s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'radar-ping': 'radarPing 2.8s cubic-bezier(0, 0, 0.2, 1) infinite',
        float: 'float 6s ease-in-out infinite',
      },
      keyframes: {
        radarPing: {
          '0%': { transform: 'scale(0.65)', opacity: '0.65' },
          '80%, 100%': { transform: 'scale(2.15)', opacity: '0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};
