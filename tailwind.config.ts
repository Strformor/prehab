import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        pitch: "#08090b",
        surface: "#111316",
        elevation: "#1a1d23",
        lime: "#c8f53c",
        offwhite: "#eef0ec",
        slate: "#7a8090",
        danger: "#e84040",
        aqua: "#40c8a0",
        amber: "#f5a23c",
      },
      fontFamily: {
        display: ["var(--font-display)", "ui-sans-serif", "sans-serif"],
        sans: ["var(--font-sans)", "ui-sans-serif", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderColor: {
        DEFAULT: "rgba(122,128,144,0.16)",
      },
    },
  },
  plugins: [],
};

export default config;
