import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Syne", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      colors: {
        bg: {
          1: "#0a0a0f",
          2: "#111118",
          3: "#1a1a24",
          4: "#22222f",
        },
        border: {
          1: "#2a2a3a",
          2: "#3a3a50",
        },
        accent: {
          purple: "#6c5ce7",
          teal: "#00cec9",
          pink: "#fd79a8",
          yellow: "#fdcb6e",
          green: "#00b894",
          orange: "#e17055",
          blue: "#0984e3",
        },
        txt: {
          1: "#e8e8f0",
          2: "#9898b0",
          3: "#5a5a70",
        },
        gray: {
          750: "#2d3748",
          950: "#0a0a0f",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
