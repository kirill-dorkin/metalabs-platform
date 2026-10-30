// Локальный запуск всей платформы: node server/dev.mjs (сначала npm run build — соберёт dist/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPlatform } from './app.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(ROOT, 'dist');
if (!fs.existsSync(dist)) { console.error('Нет dist/ — сначала: npm run build'); process.exit(1); }
const port = Number(process.env.PORT || 3200);
createPlatform({ staticDir: dist }).listen(port, () => {
  console.log(`Курс:            http://localhost:${port}/`);
  console.log(`Тесты уроков:    http://localhost:${port}/quiz/`);
  console.log(`Итоговые тесты:  http://localhost:${port}/exam/`);
  console.log(`Кабинет:         http://localhost:${port}/teacher/`);
});
