// Tailwind уже подключён: плагин здесь, строка @import в src/index.css.
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";

export default {
  plugins: [react(), tailwindcss()],
};
