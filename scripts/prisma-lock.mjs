// Клиент Prisma собирается в общую папку course/node_modules/.prisma: две проверки уроков с базой одновременно испортят его друг другу.
// node scripts/prisma-lock.mjs <команда…> — дождаться очереди и выполнить. Нужно, когда уроки с базой пишут несколько помощников сразу
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// занять первое свободное место из places, вернуть «освободить»
async function take(places) {
  for (;;) {
    for (const name of places) {
      const dir = path.join(os.tmpdir(), name);
      try { fs.mkdirSync(dir); return () => { try { fs.rmdirSync(dir); } catch { /* уже убрали */ } }; } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        // владелец упал и не убрал за собой: самая долгая проверка короче 5 минут
        try { if (Date.now() - fs.statSync(dir).mtimeMs > 300_000) fs.rmdirSync(dir); } catch { /* уже убрали */ }
      }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
}
export async function locked(fn) { const free = await take(['ml-prisma-lock']); try { return await fn(); } finally { free(); } }
// Chrome и проверка решений: не больше трёх сразу на весь ноутбук, сколько бы помощников ни работало. Кто держит место, очередь базы не ждёт
export const heavy = () => take(['ml-heavy-1', 'ml-heavy-2', 'ml-heavy-3']);
if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await locked(() => spawnSync(process.argv[2], process.argv.slice(3), { stdio: 'inherit' }).status ?? 1));
