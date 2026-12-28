import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Night-field ink ramp
        ink: {
          950: "#07080d",
          900: "#0b0d14",
          850: "#11141c",
          800: "#1a1e28",
        },
        fg: {
          DEFAULT: "#eef0f5",
          2: "#a3a9b8",
          3: "#7a8296",
        },
        // Tan and bronze, the one accent
        lamp: {
          DEFAULT: "#c9a47e",
          hover: "#d8b791",
          ink: "#b58a5c",
        },
        pass: "#4cc38a",
        fail: "#e5484d",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      transitionTimingFunction: {
        field: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};
export default config;
