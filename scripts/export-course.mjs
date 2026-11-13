// Карта курса для сервера: course/course.js (для браузера) → engine/course.json.
// По ней сервер знает порядок уроков: линия программы каждой группы и защита от урока «не по порядку».
//   node scripts/export-course.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'course', 'course.js'), 'utf8'), ctx);
const C = ctx.window.COURSE;
const map = {
  blocks: C.blocks.map((b) => ({ n: b.n, title: b.title, tracks: b.tracks })),
  tracks: C.tracks.map((t) => ({
    id: t.id, name: t.name, short: t.short || t.name, prefix: t.prefix || t.name, color: t.color,
    // урок-тест без слайдов (итоговый блока) в линию программы не входит — это итоговое тестирование
    lessons: t.lessons.filter((l) => !l.exam).map((l) => ({ n: l.n, title: l.title })),
  })),
};
const out = path.join(ROOT, 'engine', 'course.json');
const text = JSON.stringify(map, null, 1) + '\n';
if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== text) fs.writeFileSync(out, text);
console.log('✓ engine/course.json: ' + map.tracks.map((t) => t.id + ' ' + t.lessons.length).join(', '));
