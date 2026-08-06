module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'gray': {
          '950': '#0f172a',
        },
      },
      animation: {
        bounce: 'bounce 1.4s infinite',
      }
    },
  },
  plugins: [],
}
