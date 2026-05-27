/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-arm-sans)", "Noto Sans Armenian", "sans-serif"],
        serif: ["var(--font-arm-serif)", "Noto Serif Armenian", "serif"],
      },
      colors: {
        brand: {
          DEFAULT: "#2563eb",
          dark: "#3b82f6",
        },
      },
      keyframes: {
        fade: {
          "0%": { opacity: 0, transform: "translateY(12px)" },
          "100%": { opacity: 1, transform: "none" },
        },
      },
      animation: {
        fade: "fade .5s ease both",
      },
    },
  },
  plugins: [],
};
