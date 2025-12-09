/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Siyah-beyaz ağırlıklı palet
        background: {
          light: "#f9f9f9",
          dark: "#050505",
        },
        surface: {
          light: "#ffffff",
          dark: "#111111",
        },
        border: {
          light: "#e5e5e5",
          dark: "#272727",
        },
        text: {
          light: "#111111",
          dark: "#f5f5f5",
        },
        accent: "#d4d4d4", // hafif gri vurgu
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem",
      },
    },
  },
  plugins: [],
};
