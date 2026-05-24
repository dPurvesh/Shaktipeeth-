/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0A2342",
        teal: "#0D9488",
        gold: "#F59E0B",
        mist: "#F8FAFC",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "Segoe UI", "Arial", "sans-serif"],
      },
      boxShadow: {
        soft: "0 16px 40px rgba(10, 35, 66, 0.12)",
      },
      backgroundImage: {
        "medical-hero":
          "linear-gradient(105deg, rgba(10, 35, 66, 0.92) 0%, rgba(10, 35, 66, 0.74) 52%, rgba(13, 148, 136, 0.45) 100%), url('https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=2200&q=85')",
      },
    },
  },
  plugins: [],
};
