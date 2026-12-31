/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        midnight: {
          950: '#050505',
          900: '#0a0707',
          850: '#0e0808',
          800: '#140909',
          700: '#1f0b0b',
          600: '#301010',
        },
        signal: {
          cyan: '#ef4444',
          teal: '#f87171',
          indigo: '#dc2626',
          violet: '#b91c1c',
          amber: '#fca5a5',
          rose: '#fb7185',
        },
      },
      fontFamily: {
        display: ["Segoe UI", "Segoe UI Variable", 'Plus Jakarta Sans', 'sans-serif', 'Outfit'],
        sans: ["Segoe UI", "Segoe UI Variable", 'Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ["Segoe UI", "Segoe UI Variable", "JetBrains Mono", 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      backgroundImage: {
        'radial-glow':
          'radial-gradient(ellipse at center, rgba(239, 68, 68, 0.14) 0%, rgba(185, 28, 28, 0.06) 40%, transparent 72%)',
        'grid-subtle':
          'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(2, 6, 23, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.07)',
        'signal-sm': '0 0 20px rgba(239, 68, 68, 0.18)',
        'signal-lg': '0 0 44px rgba(239, 68, 68, 0.22)',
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