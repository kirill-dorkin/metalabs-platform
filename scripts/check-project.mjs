// Проверка проекта урока (SPEC.md §7.40, docs/PRACTICE.md): node scripts/check-project.mjs js/16 [--shots папка]
// Правила текста и объёма, затем каждый шаг открывается в Chrome: нет ошибок в консоли, а проверка шага (teacher/project-check.json:
// тело функции, которое нажимает обещанное в «try» и возвращает true) проходит после шага и не проходит до него.
import { heavy } from './prisma-lock.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { parse, wanted } from '../web/project/parts.js';
import { pagesOf } from './project-pages.mjs';
import { recorded, sourceHash } from './record-project.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((f) => f && fs.existsSync(f));
// сколько знаков печатают на уроке: новичок набирает 60–85 в минуту, на проект 10–15 минут вместе с просмотром
export const SIZE = { start: [60, 300], html: [150, 750], htmlx: [250, 800], git: [150, 700], js: [250, 900], ts: [400, 1100], react: [500, 1200], node: [500, 1200], nest: [500, 1300], plus: [350, 1200] };

// правила, которые видны без браузера → список нарушений
export function rules(id) {
  const dir = path.join(ROOT, 'course', id, 'project'), bad = [], read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  const P = JSON.parse(read('project.json')), code = {};
  for (const f of P.files) for (const p of parse(read(f))) if (p.step) { if (code[p.step]) bad.push(`шаг ${p.step} стоит в двух местах`); code[p.step] = p.text; }
  const n = P.steps.length, sizes = P.steps.map((_, i) => wanted(code[i + 1] || '').length), total = sizes.reduce((a, b) => a + b, 0), [min, max] = SIZE[id.split('/')[0]];
  if (Object.keys(code).length !== n || sizes.some((x) => !x)) bad.push('у каждого шага в project.json должен быть кусок кода «▸ N … ◂», и наоборот');
  if (n < 3 || n > 7) bad.push(`шагов ${n}, нужно 3–7`);
  if (total < min || total > max) bad.push(`печатать ${total} знаков, для этого раздела нужно ${min}–${max}`);
  sizes.forEach((x, i) => { if (x > 320) bad.push(`шаг ${i + 1}: ${x} знаков, больше 320: разделите`); });
  for (const [i, s] of P.steps.entries()) {
    for (const k of ['title', 'why', 'try']) if (!s[k] || s[k].length > 130) bad.push(`шаг ${i + 1}: «${k}» пустое или длиннее 130 знаков`);
    // «зачем» (02.01, Кирилл: «главное чтобы суть понимали, как и зачем использовать»): где это в настоящей работе, своё у каждого шага
    if (!s.use || s.use.length < 25 || s.use.length > 110) bad.push(`шаг ${i + 1}: «use» (зачем) пустое, короче 25 или длиннее 110 знаков`);
    if (s.use && P.steps.some((x, k) => k < i && x.use === s.use)) bad.push(`шаг ${i + 1}: «use» повторяет другой шаг`);
    for (const line of (code[i + 1] || '').split('\n')) if (line.length > 78) bad.push(`шаг ${i + 1}: строка длиннее 78 знаков: ${line.trim().slice(0, 40)}…`);
    if (/[^\x20-\x7EА-Яа-яЁё\n«»№]/.test(code[i + 1] || '')) bad.push(`шаг ${i + 1}: знак, которого нет на клавиатуре: ${code[i + 1].match(/[^\x20-\x7EА-Яа-яЁё\n«»№]/)[0]}`);
  }
  if (/—/.test(JSON.stringify(P))) bad.push('длинное тире в текстах');
  // слайд проекта: заголовок и подпись читаются подряд, одно слово не звучит дважды (то же правило для всех слайдов: tests/lesson/slides.test.js)
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(dir, '..', 'lesson.js'), 'utf8'), ctx);
  const slide = ctx.window.LESSON.slides.find((x) => x.type === 'type'), stems = (t) => (String(t || '').replace(/<[^>]+>/g, ' ').toLowerCase().match(/[a-zа-яё]{5,}/g) || []).map((w) => w.slice(0, 5));
  const same = stems(slide?.title).filter((w) => stems(slide.lead).includes(w));
  if (!slide?.project) bad.push("в lesson.js у слайда type: 'type' нет project"); else if (same.length) bad.push(`слайд проекта: заголовок и подпись повторяют «${same.join(', ')}…»`);
  if (recorded(P)) {
    const f = path.join(dir, 'answers.json');
    if (!fs.existsSync(f) || JSON.parse(fs.readFileSync(f, 'utf8')).src !== sourceHash(dir)) bad.push(`ответы записаны не с этого кода: node scripts/record-project.mjs ${id}`);
    else if (/port is already allocated|EADDRINUSE/.test(fs.readFileSync(f, 'utf8'))) bad.push(`в записи ответов занят порт: на нём ответила чужая программа, освободить и записать заново (node scripts/record-project.mjs ${id})`); // 02.01: так в Docker #1 попала чужая страница
  }
  if (!P.own) bad.push('нет «own»: что поменять самому дома');
  return { P, bad, total, sizes, minutes: Math.ceil(total / 70 + n * 0.5) };
}

const run = promisify(execFile);
async function chrome(html, tmp, name, args) {
  const f = path.join(tmp, name + '.html'); fs.writeFileSync(f, html);
  const { stdout } = await run(CHROME, ['--headless=new', '--use-mock-keychain', '--disable-gpu', '--no-sandbox', '--no-first-run', '--hide-scrollbars', '--disable-features=IsolateSandboxedIframes', `--user-data-dir=${path.join(tmp, 'p-' + name)}`, '--virtual-time-budget=6000', ...args, 'file://' + f], { timeout: 40_000, maxBuffer: 20e6 })
    .catch((e) => { if (/data-check=/.test(e.stdout || '')) return e; throw e; }); // ноутбук занят: Chrome отдал страницу, но не успел закрыться и вернул ошибку; каких ответов нет, увидит проверка
  return stdout;
}
// Страница + сценарий шага. Все шаги открываются в одном Chrome, каждый в такой же рамке sandbox, как у ученика; ответы приходят сообщениями
const probe = (body, id) => `<script>(function(){var E=[];addEventListener('error',function(e){E.push(e.message)});addEventListener('unhandledrejection',function(e){E.push(String(e.reason))});
var oe=console.error;console.error=function(){E.push([].join.call(arguments,' '));oe.apply(console,arguments)};var L=window.__logs=[];var ol=console.log;console.log=function(){L.push([].join.call(arguments,' '));ol.apply(console,arguments)};
addEventListener('load',function(){setTimeout(async function(){var r;try{r=await (async function(){${body || 'return true'}})()}catch(e){r='ошибка сценария: '+e.message}parent.postMessage({check:${JSON.stringify(id)},r:r===undefined?null:r,E:E},'*')},600)})})();</script>`;
async function askAll(list, tmp) { // list: [{ id, page, body }] → { id: { r, E } }
  const docs = JSON.stringify(list.map((x) => x.page.replace(/<head\b[^>]*>/i, (m) => m + probe(x.body, x.id)))).replace(/</g, '\\u003c');
  const html = `<!doctype html><meta charset="utf-8"><script>var R={};addEventListener('message',function(e){if(e.data&&e.data.check){R[e.data.check]={r:e.data.r,E:e.data.E};document.documentElement.setAttribute('data-check',encodeURIComponent(JSON.stringify(R)))}});</script><body><script>${docs}.forEach(function(d){var f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts allow-modals allow-forms');f.width=640;f.height=700;f.srcdoc=d;document.body.append(f)})</script>`;
  return JSON.parse(decodeURIComponent((await chrome(html, tmp, 'all', ['--dump-dom'])).match(/data-check="([^"]*)"/)?.[1] || '%7B%7D'));
}

export async function check(id, shots) {
  const R = rules(id), bad = [...R.bad], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-project-'));
  try {
    const f = path.join(ROOT, 'course', id, 'teacher', 'project-check.json');
    const C = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
    if (C.length !== R.P.steps.length) bad.push(`в teacher/project-check.json проверок ${C.length}, шагов ${R.P.steps.length}`);
    const pages = await pagesOf(path.join(ROOT, 'course', id, 'project'));
    const got = await askAll(R.P.steps.flatMap((_, i) => [{ id: 'on' + i, page: pages[i + 1], body: C[i] }, ...(C[i] ? [{ id: 'off' + i, page: pages[i], body: C[i] }] : [])]), tmp);
    for (let i = 0; i < R.P.steps.length; i++) {
      const on = got['on' + i] || { r: 'страница не ответила', E: [] }, off = got['off' + i];
      if (on.E.length) bad.push(`после шага ${i + 1} ошибка: ${on.E[0]}`);
      if (on.r !== true) bad.push(`проверка шага ${i + 1} не прошла: ${JSON.stringify(on.r)}`);
      if (off && off.r === true) bad.push(`проверка шага ${i + 1} проходит и без него: она ничего не доказывает`);
    }
    if (C.filter((x) => !x).length > 1) bad.push('шагов без видимого результата больше одного');
    if (shots) { fs.mkdirSync(shots, { recursive: true }); const n = R.P.steps.length, name = id.replace('/', '-');
      await Promise.all([[0, 'start', '640,720'], [n, 'end', '640,720'], [n, 'phone', '500,720']].map(([k, t, size]) => chrome(pages[k], tmp, t, [`--window-size=${size}`, `--screenshot=${path.join(path.resolve(shots), `${name}-${t}.png`)}`]))); }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  return { ...R, bad };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--shots'), shots = at > 0 ? process.argv[at + 1] : null;
  const ids = process.argv.slice(2).filter((x) => /^\w+\/\d\d$/.test(x));
  let fail = 0;
  for (const id of ids) { const free = await heavy(), r = await check(id, shots).finally(free); if (r.bad.length) fail++; console.log(`${r.bad.length ? '✗' : '✓'} ${id} «${r.P.title}»: ${r.total} знаков (${r.sizes.join(' + ')}), ${r.minutes} мин${r.bad.map((b) => '\n   ' + b).join('')}`); }
  process.exit(fail ? 1 : 0);
}
