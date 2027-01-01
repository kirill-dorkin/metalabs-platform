// Запуск сервера. Весь код шара лежит в server.ts
import { createAppServer } from "./server";

createAppServer().listen(3000, () => console.log("Магический шар: http://localhost:3000"));
