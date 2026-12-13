/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#191b21",
        coral: "#ff6b4a",
        cream: "#f7f4ee",
      },
      fontFamily: {
        sans: ["DM Sans", "system-ui", "sans-serif"],
        display: ["Manrope", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 55px rgba(25, 27, 33, 0.10)",
      },
    },
  },
  plugins: [],
};
