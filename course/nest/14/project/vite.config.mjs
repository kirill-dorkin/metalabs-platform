// Настройки Vite: плагин React и порт страницы (его же знает сервер в enableCors).
import react from "@vitejs/plugin-react";

// Адрес API. В практике он лежит в web/.env, здесь хватит этой строки
process.env.VITE_API_URL ??= "http://localhost:3000/api";

export default {
  plugins: [react()],
  server: { port: 5173, strictPort: true },
};
