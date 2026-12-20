/** @type {import('tailwindcss').Config} */
// B-Code design tokens.
// Existing pages were written with Tailwind's default `blue`, `slate`, `violet`
// and `indigo` names. Remapping those scales here re-themes every page at once
// without per-page overrides:
//   blue / indigo -> petrol (primary action, links, selection)
//   violet        -> steel  (secondary data colour)
//   slate / gray  -> ink    (cool neutral scale, navy-leaning)
const petrol = {
  50: "#EAF5F7", 100: "#CFE8ED", 200: "#A2D0D9", 300: "#6FB4C1", 400: "#3A93A4",
  500: "#1B7A8C", 600: "#0B6477", 700: "#0A5161", 800: "#0B4250", 900: "#0A3541", 950: "#06222B",
};
const steel = {
  50: "#EFF3F9", 100: "#DEE6F2", 200: "#C0CEE4", 300: "#97ADD0", 400: "#6C88B6",
  500: "#4C6B9C", 600: "#3B557F", 700: "#2F4467", 800: "#273755", 900: "#1F2C45", 950: "#131C2E",
};
const ink = {
  50: "#F6F7F9", 100: "#EDF0F4", 200: "#DDE2E9", 300: "#C2CAD6", 400: "#8F9BAD",
  500: "#66748A", 600: "#4B586C", 700: "#374357", 800: "#222D40", 900: "#141D2E", 950: "#0B1320",
};

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: { blue: petrol, indigo: petrol, violet: steel, slate: ink, gray: ink, petrol, steel, ink,
        laser: { 400: "#F0605F", 500: "#E5383B", 600: "#C92A2D" },
        navy: { 700: "#12253D", 800: "#0E1D31", 900: "#0A1626", 950: "#07101C" } },
      fontFamily: {
        sans: ["IBM Plex Sans", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        display: ["Bricolage Grotesque", "IBM Plex Sans", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
