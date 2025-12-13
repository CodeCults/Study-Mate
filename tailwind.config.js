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
      fontFamily: {
        sans: ["var(--font-inter)", ...fontFamily.sans],
        chakra: ["var(--font-chakra-petch)", ...fontFamily.sans],
      },
      colors: {
        'primary-dark': '#181A20',
        'secondary-dark': '#23263A',
        'bg-alt': '#1A1D2A',
      },
    },
  },
  plugins: [],
}; 