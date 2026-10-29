// Запуск сервера — готовый файл, НЕ трогаем.
// npm run dev — сервер перезапускается сам при сохранении.
import { createApp } from "./app";

const PORT = 3000;
createApp().listen(PORT, () => console.log("Сервер: http://localhost:" + PORT));
