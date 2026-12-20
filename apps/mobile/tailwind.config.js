/** @type {import('tailwindcss').Config} */
// Tema "Kantong Warna" (Des 2026), sama dengan desktop. Skala `neutral`
// diganti nuansa ungu-navy supaya semua className lama (text-neutral-900,
// bg-neutral-900, border-neutral-200, ...) ikut berubah tanpa disentuh satu
// per satu; `red`/`green`/`emerald` disamakan dengan warna uang keluar/masuk.
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        neutral: {
          50: "#f2f1f8",
          100: "#e9e7f3",
          200: "#e3e1ee",
          300: "#d2cfe2",
          400: "#a5a3ba",
          500: "#77758f",
          600: "#5f5d79",
          700: "#46445f",
          800: "#34324f",
          900: "#24223f",
          950: "#17162b",
        },
        red: {
          50: "#fff3ef",
          100: "#ffe9e2",
          200: "#ffcfc2",
          600: "#e5533d",
          700: "#c8432f",
        },
        green: {
          100: "#ddf6ee",
          600: "#13a37c",
          700: "#0e8a68",
        },
        emerald: {
          100: "#ddf6ee",
          500: "#22b88f",
          600: "#13a37c",
          700: "#0e8a68",
        },
        coral: "#ff7a59",
        grape: "#7c5cff",
        sky: "#3fa9f5",
        mint: "#22b88f",
        sun: "#ffbe2e",
        pink: "#f25c9b",
        navy: "#2e2b5f",
      },
    },
  },
  plugins: [],
}
