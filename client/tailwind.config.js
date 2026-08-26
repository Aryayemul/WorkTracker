/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#f97316',
        danger: '#E24B4A',
        warning: '#EF9F27',
        info: '#185FA5',
      }
    },
  },
  plugins: [],
}