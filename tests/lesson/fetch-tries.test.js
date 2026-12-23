// JS #23 (18.11): решения «Заполните пропуски» с fetch автопроверка слайдов не запускает (нужна сеть).
// Здесь — запускаем: fetch отдаёт файлы папки практики «Вместе» (menu.json, cafe.json), нет файла — 404 с HTML, как Live Server;
// POST на учебный сервер (тема «Отправим заказ», 23.12) отвечает как jsonplaceholder.
// Вывод консоли должен совпасть с «Проверкой» (expect) слайда.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const DIR = path.join(ROOT, 'course/js/23/materials/joint');
const GET_JSON = 'async function getJSON(url) {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return res.json();\n}\n';

// Учебный сервер урока (jsonplaceholder): POST /posts отвечает 201 и тем же объектом с id 101; тело не JSON-строкой: 500, как на слайде ошибок.
const API = 'https://jsonplaceholder.typicode.com';
function fakeFetch(url, opts = {}) {
  if (String(url) === API + '/posts' && opts.method === 'POST') {
    let saved = null;
    try { saved = { ...JSON.parse(opts.body), id: 101 }; } catch {}
    const body = saved ? JSON.stringify(saved) : '"[object Object]" is not valid JSON';
    return Promise.resolve({ status: saved ? 201 : 500, ok: !!saved, json: async () => JSON.parse(body), text: async () => body });
  }
  const file = path.join(DIR, String(url));
  const ok = path.dirname(file) === DIR && fs.existsSync(file);
  const body = ok ? fs.readFileSync(file, 'utf8') : '<!doctype html><title>404</title>';
  return Promise.resolve({ status: ok ? 200 : 404, ok, json: async () => JSON.parse(body), text: async () => body });
}

async function runSlide(s) {
  const logs = [];
  const code = (/getJSON\(/.test(s.answer) && !/function getJSON/.test(s.answer) ? GET_JSON : '') + (typeof s.code === 'string' ? s.code : '') + '\n' + s.answer;
  const ctx = vm.createContext({ fetch: fakeFetch, JSON, Promise, Error, console: { log: (...a) => logs.push(a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ')) } });
  vm.runInContext(code, ctx);
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); // дождаться всех await
  return logs;
}

test('JS #23: решения пропусков с fetch выводят ровно «Проверку»', async () => {
  const c = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'course/js/23/lesson.js'), 'utf8'), c);
  const tries = c.window.LESSON.slides.filter((s) => s.type === 'try' && /fetch|getJSON/.test(s.answer));
  assert.equal(tries.length, 4, 'четыре пропуска с запросами (23.12: урок доработан)');
  for (const s of tries) assert.deepEqual(await runSlide(s), [...s.expect], s.title.replace(/<[^>]+>/g, ''));
});

test('JS #23: подменённый сервер честный — неверное решение не совпадает', async () => {
  const wrong = { code: '', answer: 'async function main() {\n  const res = await fetch("cafe.json");\n  const cafe = res.json();\n  console.log(cafe.name, cafe.hours);\n}\nmain();' };
  assert.notDeepEqual(await runSlide(wrong), ['Navat 10:00–23:00'], 'без второго await — не Navat');
});
