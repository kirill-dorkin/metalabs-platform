// «Скорость кода» в приложении (30.11, Кирилл: «батлы по скорости написания скриптов»; SPEC.md §7.28).
// Кусок кода из объяснений пройденных уроков (тот же отбор, что у слайда «Печатаем код»: course/engine/engine.js typeSnippet).
// Короткие упражнения на набор синтаксиса по 20–40 секунд подняли оценки и снизили отсев (Edwards и др. 2020).
// Скорость = (верно набранные знаки / 5) в минуту; засчитывается от 95% точности; соперник — свой рекорд; телефон и ноутбук
// отдельно (на экранной клавиатуре скобки набирать дольше). Сравнения с другими нет: чистая скорость — больше про клавиатуру,
// чем про знания. Вставка и нечеловеческая скорость не засчитываются.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { ctx } from './learn.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ACCURACY = 0.95;
export const MAX_CPM = 900;           // больше 900 знаков в минуту (180 слов) руками кода не набрать: вставка
const MIN_LEN = 40, MAX_LEN = 220;     // примерно 20–40 секунд набора

let snippetFn = null;
// резка кода у движка (course/engine/engine.js) между метками <type-snippet> и </type-snippet>: так её не сломает перестановка
// соседнего кода. Метки пропали или функции нет — явная ошибка, а не тихо пустая «Печать кода» (26.12)
export function engineSnippet(E) {
  const a = E.indexOf('// <type-snippet>'), b = E.indexOf('// </type-snippet>');
  if (a < 0 || b < a) throw new Error('speed: в course/engine/engine.js нет меток <type-snippet> … </type-snippet>');
  const X = {};
  vm.runInNewContext(E.slice(a, b) + ';this.typeSnippet = typeof typeSnippet === "function" ? typeSnippet : null;', X);
  if (!X.typeSnippet) throw new Error('speed: между метками <type-snippet> нет функции typeSnippet');
  return X.typeSnippet;
}
function typeSnippet(code, sh) {
  if (!snippetFn) {
    const E = fs.readFileSync(path.join(ROOT, 'course/engine/engine.js'), 'utf8');
    snippetFn = engineSnippet(E);
  }
  return snippetFn(code, sh);
}
const cache = new Map();
export function snippetsOf(lessonId) {
  if (cache.has(lessonId)) return cache.get(lessonId);
  const file = path.join(ROOT, 'course', lessonId, 'lesson.js');
  let out = [];
  if (/^[a-z]+\/\d\d$/.test(lessonId) && fs.existsSync(file)) {
    const c = { window: {} };
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), c);
    const L = c.window.LESSON || {};
    out = (L.slides || []).filter((s) => s.type === 'theory' && s.code).map((s) => typeSnippet(s.code, L.track === 'git'))
      .filter((code) => code && code.length >= MIN_LEN && code.length <= MAX_LEN && /^[\n -~А-Яа-яЁё]+$/.test(code)) // знаки с клавиатуры: на «—» и «ёлочках» набор вставал навсегда (02.01)
      .map((code) => ({ id: lessonId + '#' + crypto.createHash('sha1').update(code).digest('hex').slice(0, 10), lesson: lessonId, code }));
  }
  cache.set(lessonId, out);
  return out;
}

// Сколько знаков набрано верно: посимвольно с начала; отступы в начале строк не считаются (их ставят по-разному)
export function score(code, typed, ms) {
  const norm = (s) => String(s || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/^\s+/, '').replace(/\s+$/, '')).join('\n');
  const a = norm(code), b = norm(typed);
  let right = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) right++;
  const accuracy = Math.max(a.length, b.length) ? right / Math.max(a.length, b.length) : 0;
  const minutes = Math.max(ms, 1000) / 60000;
  return { right, total: a.length, accuracy, wpm: Math.round((right / 5) / minutes), cpm: Math.round(right / minutes) };
}

async function bestOf(db, studentId) {
  const rows = await db.all('SELECT device, MAX(wpm) AS wpm FROM speed_results WHERE student_id = ? AND counted = 1 GROUP BY device', [studentId]);
  const out = { phone: null, laptop: null };
  for (const r of rows) out[r.device] = Number(r.wpm);
  return out;
}

// Следующий кусок: из пройденных уроков, сначала последние; не тот, что был в прошлый раз
export async function next(token, now = Date.now()) {
  const c = await ctx(token, now), db = await getDb();
  const pool = c.taught.slice(-8).reverse().flatMap((l) => snippetsOf(l));
  if (!pool.length) throw new HttpError(409, 'Печать кода откроется после первого урока с кодом');
  const last = await db.get('SELECT snippet FROM speed_results WHERE student_id = ? ORDER BY at DESC LIMIT 1', [c.st.id]);
  const list = pool.filter((s) => s.id !== last?.snippet);
  const pick = (list.length ? list : pool)[Math.floor(Math.random() * (list.length || pool.length))];
  const L = c.P.lessons[pick.lesson] || {}; // из какого урока кусок: ученик видит, что печатает пройденное
  return { snippet: pick, lesson: { name: L.name || '', title: L.title || '' }, record: await bestOf(db, c.st.id), accuracy: ACCURACY };
}

export async function save(token, { snippet, typed, ms, device, pasted, errors } = {}, now = Date.now()) {
  const c = await ctx(token, now), db = await getDb();
  const id = String(snippet || ''), lesson = id.split('#')[0];
  if (!c.taught.includes(lesson)) throw new HttpError(403, 'Этот урок группа ещё не проходила');
  const sn = snippetsOf(lesson).find((s) => s.id === id);
  if (!sn) throw new HttpError(404, 'Кусок кода не найден', { field: 'snippet' });
  const time = Math.round(Number(ms));
  if (!Number.isFinite(time) || time < 1000) throw new HttpError(400, 'Неверное время', { field: 'ms' });
  if (time > 10 * 60_000) throw new HttpError(400, 'Набор шёл дольше 10 минут: наберите код ещё раз', { field: 'ms' });
  const dev = device === 'laptop' ? 'laptop' : 'phone';
  const s = score(sn.code, typed, time);
  // неверный знак экран не пропускает (02.12, Кирилл: «если один раз неправильно, чтобы дальше ученика не пропускало»), поэтому
  // набранное всегда верно; точность считается по нажатиям: верные знаки из всех нажатий, неверные тоже нажатия
  const miss = Math.min(10_000, Math.max(0, Math.floor(Number(errors) || 0)));
  if (miss) s.accuracy = Math.min(s.accuracy, s.right / (s.right + miss));
  const flag = !!pasted || s.cpm > MAX_CPM;
  const counted = !flag && s.accuracy >= ACCURACY;
  const before = await bestOf(db, c.st.id);
  await db.run('INSERT INTO speed_results (id, student_id, device, snippet, wpm, accuracy, ms, counted, flagged, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [crypto.randomBytes(8).toString('base64url'), c.st.id, dev, id, s.wpm, Math.round(s.accuracy * 1000) / 1000, time, counted ? 1 : 0, flag ? 1 : 0, now]);
  return {
    wpm: s.wpm, accuracy: s.accuracy, counted, flagged: flag,
    why: flag ? 'Похоже на вставку: результат не засчитан' : !counted ? `Точность ${Math.floor(s.accuracy * 100)}%: засчитывается от ${Math.round(ACCURACY * 100)}%` : null,
    record: before[dev], newRecord: counted && (before[dev] === null || s.wpm > before[dev]),
  };
}
