// appType "mpa": если файла нет, придёт честный ответ 404, а не страница index.html
import react from "@vitejs/plugin-react";

export default {
  plugins: [react()],
  appType: "mpa",
};
