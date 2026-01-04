/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#050505', // Your dashboard background color
        'logic-blue': '#0070f3', // SignalR Active node color
        'tech-gray': '#111111', // Card background for Synthi and DotLink
      },
      // Essential for the Achievement Ledger and Tech Radar glass effect
      backdropBlur: {
        'system': '12px',
      }
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}