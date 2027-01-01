// Прежние проверки домашних → engine/homework-before.json: node scripts/freeze-homework.mjs <коммит до правок>
// Ученик мог скачать домашнее до того, как его переделали: его файл проверяем по тем шагам, которые в нём написаны
// (server/services/practice.js, versionOf). Сюда попадают только задания, у которых шаги изменились.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const was = process.argv[2] || 'main', out = {};
const sig = (t) => JSON.stringify(t.steps.map((s) => [s.n, s.title, s.what]));
for (const store of ['practice', 'react', 'static', 'git']) {
  const file = `engine/${store}-checks.json`, now = JSON.parse(fs.readFileSync(file, 'utf8'));
  const old = JSON.parse(execFileSync('git', ['show', `${was}:${file}`], { maxBuffer: 50e6, encoding: 'utf8' }));
  for (const [id, parts] of Object.entries(old)) if (parts.homework && now[id]?.homework && sig(parts.homework) !== sig(now[id].homework)) (out[store] ||= {})[id] = parts.homework;
}
fs.writeFileSync('engine/homework-before.json', JSON.stringify(out));
console.log('✓ engine/homework-before.json: ' + Object.entries(out).map(([k, v]) => `${k} ${Object.keys(v).length}`).join(', '));
