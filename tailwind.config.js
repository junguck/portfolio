/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./shun/index.html", "./dev/**/*.{html,tsx}", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Le studio : un mur clair (jour) ou une pièce noire (nuit)
        mur: "rgb(var(--mur) / <alpha-value>)",
        mur2: "rgb(var(--mur-2) / <alpha-value>)",
        encre: "rgb(var(--encre) / <alpha-value>)",
        gris: "rgb(var(--gris) / <alpha-value>)",
        // La lumière de la porte
        lueur: "rgb(var(--lueur) / <alpha-value>)",
        "lueur-texte": "rgb(var(--lueur-texte) / <alpha-value>)",
      },
      fontFamily: {
        display: ["Anybody Variable", "Impact", "sans-serif"],
        sans: ["Instrument Sans Variable", "system-ui", "sans-serif"],
      },
      maxWidth: { page: "1560px" },
      transitionTimingFunction: { porte: "cubic-bezier(0.22, 1, 0.36, 1)" },
    },
  },
  plugins: [],
}
