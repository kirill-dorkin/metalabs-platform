// Настройки Vite: плагин React + appType "mpa".
// appType "mpa": если файла нет — честный ответ 404
// (иначе Vite вернул бы index.html, и fetch получил бы HTML вместо JSON).
import react from "@vitejs/plugin-react";

export default {
  plugins: [react()],
  appType: "mpa",
};
