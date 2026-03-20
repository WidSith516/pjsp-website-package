/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // 工业黑背景系统
        'ind-black': '#0D1117',
        'ind-dark': '#161B22',
        'ind-mid': '#21262D',
        'ind-panel': '#2D3748',
        // 冷灰边框
        'ind-border': '#4A5568',
        'ind-border-light': '#718096',
        // 冷白文字
        'ind-white': '#F7FAFC',
        'ind-gray': '#E2E8F0',
        'ind-muted': '#A0AEC0',
        // 强调色
        'ind-orange': '#DD6B20',
        'ind-green': '#38A169',
        'ind-blue': '#3182CE',
        'ind-red': '#E53E3E',
        // 保留兼容
        'deep-space': '#0D1117',
        'space-blue': '#161B22',
        'space-mid': '#21262D',
        'aerospace-white': '#F7FAFC',
        'alert-orange': '#DD6B20',
        'research-green': '#38A169',
        'hud-cyan': '#A0AEC0',
        'warning-red': '#E53E3E',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'SF Mono', 'Cascadia Code', 'Consolas', 'Liberation Mono', 'Menlo', 'monospace'],
        display: ['Orbitron', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'scan': 'scan 2s linear infinite',
        'industrial-pulse': 'industrial-pulse 2s ease-in-out infinite',
        'pipe-flow': 'pipe-flow 1s linear infinite',
        'dial-spin': 'dial-spin 10s linear infinite',
        'scan-line': 'scan-line 2s linear infinite',
        'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        'industrial-pulse': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.7', transform: 'scale(1.02)' },
        },
        'pipe-flow': {
          '0%': { backgroundPosition: '0 0' },
          '100%': { backgroundPosition: '20px 0' },
        },
        'dial-spin': {
          'from': { transform: 'rotate(-90deg)' },
          'to': { transform: 'rotate(270deg)' },
        },
        'scan-line': {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '50%': { opacity: '1' },
          '100%': { transform: 'translateY(100%)', opacity: '0' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 5px rgba(221, 107, 32, 0.3)' },
          '50%': { boxShadow: '0 0 20px rgba(221, 107, 32, 0.6)' },
        },
      },
      backgroundImage: {
        'grid-industrial': 'repeating-linear-gradient(90deg, transparent, transparent 4px, #4A5568 4px, #4A5568 5px)',
        'metal-texture': 'linear-gradient(135deg, #4A5568 0%, #2D3748 100%)',
        'metal-brushed': 'linear-gradient(90deg, #2D3748 0%, #4A5568 50%, #2D3748 100%)',
        'metal-hammered': 'repeating-linear-gradient(45deg, #4A5568 0px, #4A5568 2px, #2D3748 2px, #2D3748 4px)',
        'pipe-texture': 'repeating-linear-gradient(0deg, #4A5568 0px, #4A5568 3px, #2D3748 3px, #2D3748 6px)',
        'vent-texture': 'repeating-linear-gradient(90deg, transparent 0px, transparent 8px, #2D3748 8px, #2D3748 10px)',
        'dial-texture': 'radial-gradient(circle at center, #4A5568 0%, #2D3748 70%, #1A202C 100%)',
      },
      boxShadow: {
        'industrial': '0 0 20px rgba(221, 107, 32, 0.3), inset 0 1px 0 rgba(240, 245, 249, 0.1), inset 0 -1px 0 rgba(45, 55, 72, 0.3)',
        'neon-orange': '0 0 5px #DD6B20, 0 0 10px #DD6B20, 0 0 15px #DD6B20',
      },
    },
  },
  plugins: [],
}
