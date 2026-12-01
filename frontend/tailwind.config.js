/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#05070f",
          panel: "#0a0e1a",
          raised: "#101527",
          elevated: "#161c30",
          inset: "#05070f",
        },
        aurora: {
          DEFAULT: "#38bdf8",
          soft: "#7dd3fc",
          deep: "#0284c7",
          bright: "#38bdf8",
        },
        glass: {
          DEFAULT: "rgba(15, 19, 32, 0.55)",
          strong: "rgba(13, 17, 29, 0.78)",
          border: "rgba(255, 255, 255, 0.09)",
          soft: "rgba(255, 255, 255, 0.055)",
        },
        line: "rgba(255, 255, 255, 0.07)",
        frost: "rgba(255, 255, 255, 0.07)",
      },
      boxShadow: {
        glass: "0 18px 48px -20px rgba(0, 0, 0, 0.75), inset 0 1px 0 0 rgba(255, 255, 255, 0.07)",
        "glass-strong": "0 24px 70px -24px rgba(0, 0, 0, 0.85), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)",
        glow: "0 0 32px -6px rgba(56, 189, 248, 0.45)",
        glowSoft: "0 0 24px -8px rgba(129, 140, 248, 0.35)",
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      letterSpacing: {
        tighter: "-0.03em",
        tight: "-0.015em",
      },
      keyframes: {
        auroraDrift1: {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "33%": { transform: "translate3d(6%, 8%, 0) scale(1.12)" },
          "66%": { transform: "translate3d(-5%, 4%, 0) scale(0.95)" },
        },
        auroraDrift2: {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "40%": { transform: "translate3d(-8%, 6%, 0) scale(1.15)" },
          "70%": { transform: "translate3d(5%, -5%, 0) scale(0.92)" },
        },
        auroraDrift3: {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "50%": { transform: "translate3d(7%, -7%, 0) scale(1.08)" },
        },
        shimmerSweep: {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(220%)" },
        },
        softPulse: {
          "0%, 100%": { opacity: 0.55 },
          "50%": { opacity: 1 },
        },
      },
      animation: {
        "aurora-1": "auroraDrift1 26s ease-in-out infinite",
        "aurora-2": "auroraDrift2 34s ease-in-out infinite",
        "aurora-3": "auroraDrift3 30s ease-in-out infinite",
        "soft-pulse": "softPulse 2.4s ease-in-out infinite",
        "shimmer": "shimmerSweep 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
