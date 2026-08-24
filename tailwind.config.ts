import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        clinic: {
          bg: "#F6FBF7",
          surface: "#FFFFFF",
          line: "#DCEBE1",
          text: "#293830",
          muted: "#6C8078",
          green: {
            50: "#EFF8F1",
            100: "#DFF1E4",
            200: "#BFE3CC",
            400: "#4FA872",
            500: "#2F8F5B",
            600: "#256F48",
            700: "#1D5738",
          },
          amber: {
            100: "#FBEFDB",
            300: "#E7B96A",
            500: "#C98A2C",
            600: "#A66E1F",
          },
        },
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "serif"],
        sans: ["var(--font-public-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "18px",
        ticket: "14px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(41, 56, 48, 0.04), 0 8px 24px -12px rgba(41, 56, 48, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
