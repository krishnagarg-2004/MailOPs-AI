/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fey: {
          bg: "#000000",
          surface: "#0f0f12",
          "surface-elevated": "#15151a",
          "surface-highlight": "#1c1c22",
          border: "rgba(255, 255, 255, 0.08)",
          "border-subtle": "rgba(255, 255, 255, 0.04)",
          "border-hover": "rgba(6, 182, 212, 0.35)",
          muted: "#71717a",
          text: "#f4f4f5",
          accent: "#06B6D4",
          indigo: "#6366F1",
          emerald: "#10B981",
        },
      },
      boxShadow: {
        "fey-card": "inset 0 1px 0 0 rgba(255, 255, 255, 0.06), 0 4px 20px -2px rgba(0, 0, 0, 0.5)",
        "fey-card-hover": "inset 0 1px 0 0 rgba(255, 255, 255, 0.10), 0 8px 30px -4px rgba(0, 0, 0, 0.6)",
        "fey-glass": "inset 0 1px 0 0 rgba(255, 255, 255, 0.08)",
        "fey-glow": "0 0 24px -4px rgba(6, 182, 212, 0.25)",
        "cyan-glow": "0 0 20px -3px rgba(6, 182, 212, 0.3)",
        "indigo-glow": "0 0 20px -3px rgba(99, 102, 241, 0.28)",
      },
      letterSpacing: {
        tighter: "-0.03em",
        tight: "-0.015em",
      },
    },
  },
  plugins: [],
}
