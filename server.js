import os from 'node:os';
import { createApp } from './src/app.js';
import { getDb } from './src/db.js';
import { usingDefaultPassword, DEFAULT_PASSWORD } from './src/auth.js';

const port = Number(process.env.PORT || 3000);
const db = await getDb();
createApp().listen(port, '0.0.0.0', () => {
  const lan = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i.address}:${port}`);
  console.log(`\nТестирование запущено: http://localhost:${port}`);
  if (lan.length) console.log(`Для учеников в той же Wi-Fi сети: ${lan.join('  ')}`);
  console.log(`Кабинет учителя: http://localhost:${port}/teacher`);
  console.log(`База: ${db.kind}${db.file ? ` (${db.file})` : ''}`);
  if (usingDefaultPassword()) console.log(`⚠ Пароль учителя по умолчанию: «${DEFAULT_PASSWORD}». Задайте TEACHER_PASSWORD перед реальным тестом.`);
});
