/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
    "./src/pages/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "./src/layouts/**/*.{js,ts,jsx,tsx}",
    // klasy komponentów logowania (LoginPage/LoginButton) z
    // biblioteki - bez tego Tailwind ich nie generował i przycisk był za wąski.
    "./node_modules/@galicea-lab/nextjs-keycloak-auth/dist/**/*.{js,mjs}",
    // 2026-11-27: klasy widżetów formularzy (AsyncSelectWidget: overflow-auto, z-20...) -
    // bez tego lista wyboru nie przewijała się, a pozycje chowały się pod polami.
    "./node_modules/@galicea-lab/rjsf-widgets/dist/**/*.{js,mjs}",
    // 2026-11-28: klasy komponentów obiegów z @galicea-lab/wf-ui
    "./node_modules/@galicea-lab/wf-ui/dist/**/*.{js,mjs}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
