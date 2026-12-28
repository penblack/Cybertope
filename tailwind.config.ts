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
        // Lamp amber, the one accent
        lamp: {
          DEFAULT: "#f0b44c",
          hover: "#f5c46c",
          ink: "#d99a2b",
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
