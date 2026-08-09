/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: "#05080c",
          panel: "#0b1118",
          border: "#1c2733",
          accent: "#22d3ee",
          accent2: "#34d399",
          danger: "#f87171",
          warn: "#fbbf24",
          purple: "#a78bfa",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 20px rgba(34, 211, 238, 0.35)",
      },
    },
  },
  plugins: [],
};
