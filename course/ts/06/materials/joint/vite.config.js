// Настройки Vite. appType "mpa": если файла нет — честный ответ 404
// (иначе Vite вернул бы index.html, и fetch получил бы HTML вместо JSON).
export default {
  appType: "mpa",
};
