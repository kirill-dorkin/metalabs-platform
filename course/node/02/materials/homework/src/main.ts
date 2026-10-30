// Запуск сервера — готовый файл, НЕ трогаем.
// npm run dev — сервер перезапускается сам при сохранении.
// Откройте http://localhost:3000 в браузере или отправьте запросы из requests.http.
import { createAppServer } from "./server";

const PORT = 3000;
createAppServer().listen(PORT, () => console.log("Сервер: http://localhost:" + PORT));
