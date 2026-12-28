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
        // Warm soil blacks: the night field
        ink: {
          950: "#080706",
          900: "#0e0d0b",
          850: "#161411",
          800: "#201d19",
          700: "#2c2822",
        },
        // Bone white and two quieter steps (all pass 4.5:1 on ink-900)
        fg: {
          DEFAULT: "#efe8dc",
          2: "#b8ae9e",
          3: "#8f8676",
        },
        // Tan and bronze, the one accent
        lamp: {
          DEFAULT: "#c9a47e",
          hover: "#d8b791",
          ink: "#b58a5c",
          deep: "#9a6f45",
        },
        // The beetle's own blue, used only where the beetle is
        shell: "#1fa6db",
        pass: "#7cc49a",
        fail: "#ec7a5c",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-newsreader)", "ui-serif", "Georgia", "serif"],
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
