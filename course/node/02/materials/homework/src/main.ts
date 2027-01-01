// Запуск сервера: готовый файл, не меняйте.
// npm run dev: сервер перезапускается сам при сохранении.
// После шага 2 откройте в браузере http://localhost:3000/echo?text=Привет
import { createAppServer } from "./server";

const PORT = 3000;
createAppServer().listen(PORT, () => console.log("Сервер: http://localhost:" + PORT));
