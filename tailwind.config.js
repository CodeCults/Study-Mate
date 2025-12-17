const { fontFamily } = require("tailwindcss/defaultTheme");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        'primary-dark': '#0d0f1a',
        'secondary-dark': '#1a1d29',
      },
      fontFamily: {
        sans: ["var(--font-inter)", ...fontFamily.sans],
        chakra: ["var(--font-chakra-petch)", ...fontFamily.sans],
      },
    },
  },
  plugins: [],
};
