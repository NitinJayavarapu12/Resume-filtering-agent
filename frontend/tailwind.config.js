/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0B0F1A",
        surface: "#131929",
        card: "#1A2236",
        border: "#232E45",
        teal: {
          DEFAULT: "#00C8A0",
          dim: "#00A885",
          glow: "rgba(0,200,160,0.15)",
        },
        cream: "#F0EDE8",
        muted: "#7A8DAD",
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        body: ["'Outfit'", "sans-serif"],
      },
      boxShadow: {
        teal: "0 0 30px rgba(0,200,160,0.25)",
        card: "0 4px 24px rgba(0,0,0,0.4)",
      },
      animation: {
        "fade-up": "fadeUp 0.5s ease forwards",
        pulse2: "pulse2 2s ease-in-out infinite",
        shimmer: "shimmer 1.5s infinite",
        "spin-slow": "spin 3s linear infinite",
      },
      keyframes: {
        fadeUp: {
          from: { opacity: 0, transform: "translateY(16px)" },
          to: { opacity: 1, transform: "translateY(0)" },
        },
        pulse2: {
          "0%, 100%": { opacity: 1 },
          "50%": { opacity: 0.5 },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};