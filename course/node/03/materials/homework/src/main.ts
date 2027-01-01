// Запуск сервера: готовый файл, не меняйте.
// npm run dev: сервер перезапускается сам при сохранении.
import { createApp } from "./app";

const PORT = 3000;
createApp().listen(PORT, () => console.log("Сервер: http://localhost:" + PORT));
