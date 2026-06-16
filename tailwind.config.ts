import type { Config } from "tailwindcss";

// Nomichi brand palette, taken straight from the brief.
// Rust is the primary action colour, Ink is text, Cream is the page.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        rust: "#D55D27",
        yellow: "#FFFE00",
        ink: "#1C1B1A",
        olive: "#45471D",
        sand: "#D1B788",
        cream: "#FFFBF5",
      },
      fontFamily: {
        // Body in Poppins, headlines in a bold display face (Fraunces).
        sans: ["var(--font-poppins)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      // Numeric weight aliases so we can write font-600 / font-700 directly.
      fontWeight: {
        "300": "300",
        "400": "400",
        "500": "500",
        "600": "600",
        "700": "700",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(28, 27, 26, 0.04), 0 8px 24px rgba(28, 27, 26, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
