// Проект урока (SPEC.md §7.40; Кирилл 01.01: «то, что печатают, были реальными проектами, которые… собираются… в конце чтобы скачать
// и посмотреть могли, что у них получилось»). Ученик печатает код по частям поверх бледного образца; допечатал часть, и она сразу
// работает справа. Каждый идёт в своём темпе: преподаватель видит ход класса на слайде и никого не ждёт.
// Код проекта открытый (/<урок>/project/), это не ответ к практике: практика и домашнее задание другие.
// Страница собирается из файлов курса, а не из набранного текста, и всё равно живёт в рамке sandbox без доступа к сайту.
import { esc, highlight } from '/app/core.js';
import { pageDoc } from '/app/page-doc.js';
import { parse, assemble, wanted, judge, shim } from '/project/parts.js';

const q = new URLSearchParams(location.search);
const LESSON = (q.get('l') || '').replace(/[^a-z0-9/]/gi, ''), LIVE = (q.get('code') || '').replace(/[^\w-]/g, '');
const BASE = `/${LESSON}/project/`, RUN = 'project-' + LESSON.replace('/', '-'), ITEM = 20; // ITEM: последний номер набора, «Печатаем код» занимает 0–4
const NAMES = { html: 'HTML&CSS', js: 'JavaScript', ts: 'TypeScript', react: 'React' };
const $ = (id) => document.getElementById(id);
const get = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const KEY = `ml-project:${get('mlp_who') || 'anon'}:${LESSON}`; // на общем компьютере у каждого ученика своё место
const lost = 'Не получилось загрузить проект: проверьте интернет и обновите страницу.';

let P = null, run = null, parsed = {}, steps = []; // steps: { title, why, try, file, code, want }
let S = { n: 0, at: 0, errors: 0, ms: 0, sent: false }; // n — сколько шагов собрано, at — сколько знаков текущего набрано, ms — время набора
let miss = false, last = 0, wait = false; // wait: шаг собран, ученик смотрит, что получилось

const load = (f) => fetch(BASE + f, { signal: AbortSignal.timeout?.(35_000) }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* приватный режим */ } };

async function start() {
  if (!/^[a-z]+\/\d{2}$/.test(LESSON)) return say('Не указан урок');
  try {
    P = JSON.parse(await load('project.json'));
    parsed = Object.fromEntries(await Promise.all(P.files.map(async (f) => [f, parse(await load(f))])));
    if (P.files.some((f) => /\.tsx?$/.test(f))) run = JSON.parse(await load('run.json')); // TypeScript и React переводит сборка сайта
  } catch (e) { return say(e.message === '404' ? 'У этого урока проекта пока нет.' : lost); }
  const code = {};
  for (const [file, parts] of Object.entries(parsed)) for (const p of parts) if (p.step) code[p.step] = { file, code: p.text, want: wanted(p.text) };
  steps = P.steps.map((s, i) => ({ ...s, ...code[i + 1] }));
  try { const old = JSON.parse(get(KEY)); if (old && old.n <= steps.length && old.at <= (steps[old.n]?.want.length ?? 0)) S = { ...S, ...old }; } catch { /* начинаем сначала */ }
  const [track, n] = LESSON.split('/');
  $('kicker').textContent = `${NAMES[track] || track} #${Number(n)} · Проект урока`;
  $('title').textContent = P.title;
  document.title = `${P.title} · Проект урока`;
  $('pad').hidden = false;
  draw(); show();
}
function say(text) { $('step').innerHTML = `<p>${esc(text)}</p>`; }

// ───────── экран: шаг, код файла, подсказка внизу
const lang = (f) => (/\.html?$/.test(f) ? 'html' : /\.css$/.test(f) ? 'css' : 'js');
function draw() {
  const end = S.n >= steps.length && !wait, k = wait ? S.n - 1 : Math.min(S.n, steps.length - 1), s = steps[k];
  $('count').textContent = end ? 'Готово' : `Шаг ${k + 1} из ${steps.length}`;
  $('step').innerHTML = end
    ? `<h2>Проект собран</h2><p>Вы напечатали его целиком. ${esc(P.open || 'Скачайте, распакуйте и откройте index.html: он работает и без интернета.')}</p>${P.own ? `<p>${esc(P.own)}</p>` : ''}<button type="button" class="pr-primary" id="zip">Скачать проект</button><button type="button" class="pr-btn" id="again">Напечатать ещё раз</button>`
    : `<h2>${esc(s.title)}</h2><p>${esc(s.why)}</p>`;
  $('file').textContent = s.file;
  $('in').disabled = end || wait;
  $('in').setAttribute('aria-label', `Наберите код: ${s.code}`);
  $('next').hidden = !wait;
  note(wait ? s.try : end ? '' : 'Печатайте поверх бледного кода. Отступы ставить не нужно.');
  paint();
  if (end) { $('zip').onclick = download; $('again').onclick = () => { S = { n: 0, at: 0, errors: 0, ms: 0, sent: true }; save(); draw(); show(); focus(); }; }
}
let noteT = 0;
function note(text, sec = 0) {
  clearTimeout(noteT);
  const was = note.base;
  if (!sec) note.base = text; else noteT = setTimeout(() => { $('note').textContent = note.base; }, sec * 1000);
  $('note').textContent = text || was || '';
}

// Код файла: собранное раньше приглушено, текущая часть бледная и загорается по мере набора. Будущие части не показываем
function paint() {
  const k = wait || S.n >= steps.length ? S.n - 1 : S.n, s = steps[k];
  $('code').innerHTML = parsed[s.file].filter((p) => !p.step || p.step <= k + 1).map((p) => (p.step !== k + 1 || S.n > k ? `<span class="${p.step === k + 1 ? '' : 'was'}">${highlight(p.text, lang(s.file))}</span>` : typed(p.text, s))).join('\n');
  const cur = $('code').querySelector('.cur');
  if (cur) { const b = $('scroll'), top = cur.getBoundingClientRect().top - b.getBoundingClientRect().top; if (top < 40 || top > b.clientHeight - 90) b.scrollTop += top - b.clientHeight / 3; }
}
function typed(code, s) {
  // цвет каждого знака берём из обычной подсветки
  const box = document.createElement('div'), tint = [];
  box.innerHTML = highlight(code, lang(s.file));
  const walk = (node, cls) => node.childNodes.forEach((n) => (n.nodeType === 3 ? [...n.data].forEach(() => tint.push(cls)) : walk(n, n.getAttribute?.('class') || cls)));
  walk(box, '');
  let at = 0, pos = 0;
  return code.split('\n').map((line) => {
    const pad = line.length - line.trimStart().length, body = line.trim();
    let html = line.slice(0, pad);
    if (body) {
      for (let i = 0; i <= body.length; i++) {
        const ch = body[i] ?? '\n';
        if (ch === '\n' && at >= s.want.length) break;
        const st = at < S.at ? 'ok' : at === S.at ? (miss ? 'cur bad' : 'cur') : 'rest';
        // знак Enter виден только там, где его сейчас нажимают
        html += `<span class="${st === 'ok' ? esc(tint[pos + pad + i] || '') : st}">${ch === '\n' ? (at === S.at ? '<i>↵</i>' : '') : esc(ch)}</span>`;
        at++;
      }
    }
    pos += line.length + 1;
    return html;
  }).join('\n');
}

// ───────── набор: неверный знак дальше не пускает, вставить нельзя
const box = $('in');
const focus = () => box.focus({ preventScroll: true });
for (const ev of ['paste', 'drop']) box.addEventListener(ev, (e) => { e.preventDefault(); note('Вставлять нельзя: печатайте сами.', 3); });
box.addEventListener('keydown', (e) => { if (/^(Arrow|Home$|End$|Page)/.test(e.key)) e.preventDefault(); });
let good = '';
box.addEventListener('input', () => {
  const s = steps[S.n], v = box.value;
  const fresh = v.startsWith(good) ? v.slice(good.length) : '';
  if (!fresh) { if (v.length < good.length) box.value = good; return; } // стирать нечего: неверное в код не попадает
  if (fresh.length > 3) { box.value = good; note('Вставлять нельзя: печатайте сами.', 3); return; }
  const now = Date.now();
  if (last && now - last < 10_000) S.ms += now - last; // паузы дольше 10 секунд в скорость не идут
  last = now;
  miss = false;
  for (const ch of fresh) {
    const r = judge(s.want, S.at, ch);
    if (r === 'ok') { S.at++; good += ch; }
    else if (r === 'ru') { miss = true; note(matchMedia('(pointer: coarse)').matches ? 'Русская раскладка: переключите на английскую.' : 'Русская раскладка: переключите на английскую (Windows: Alt+Shift, Mac: Ctrl+Пробел).', 4); break; }
    else if (r === 'bad') { S.errors++; miss = true; break; }
  }
  if (box.value !== good) box.value = good;
  if (S.at >= s.want.length) { S.n++; S.at = 0; wait = true; good = box.value = ''; last = 0; save(); draw(); show(); send(S.n >= steps.length); $('next').focus({ preventScroll: true }); return; }
  save(); paint(); sendSoon();
});
$('next').addEventListener('click', () => { wait = false; tab('code'); draw(); if (S.n < steps.length) focus(); });

// ───────── проект справа, на весь экран, скачать
async function show() {
  const n = S.n, files = assemble(parsed, n);
  const page = run ? await (await import('/app/react-check.js')).livePage(run[n]) : pageDoc({ files, name: 'index.html', base: location.origin + BASE }).replace(/<base [^>]*>/, (m) => m + shim(files));
  if (n === S.n) $('view').srcdoc = page;
}
$('full').addEventListener('click', () => { const on = $('main').classList.toggle('pj-full'); $('full').textContent = on ? 'Вернуться к коду' : 'На весь экран'; $('full').setAttribute('aria-pressed', String(on)); });
async function download() {
  const { makeZip } = await import('/app/zip-make.js');
  const a = document.createElement('a'), dir = LESSON.replace('/', '-') + '-project';
  a.href = URL.createObjectURL(makeZip(Object.fromEntries(Object.entries(assemble(parsed, steps.length)).map(([f, t]) => [`${dir}/${f}`, t]))));
  a.download = dir + '.zip';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

// ───────── ход — преподавателю на слайд (та же доска, что у «Печатаем код»: server/services/typing.js); итог — один раз за ученика
let soon = 0;
const sendSoon = () => { if (!soon) soon = setTimeout(() => { soon = 0; if (S.n < steps.length) send(false); }, 3000); };
function send(done, left = 24) {
  if (!LIVE || S.sent) return;
  const of = steps.reduce((a, s) => a + s.want.length, 0), chars = steps.slice(0, S.n).reduce((a, s) => a + s.want.length, 0) + S.at;
  const body = JSON.stringify({ device: get('mlp_device'), lesson: LESSON, item: ITEM, run: RUN, code: LESSON, chars, of, errors: S.errors, ms: Math.max(1000, S.ms), done });
  fetch(`/api/live/${LIVE}/typing${done ? '' : '/live'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, signal: AbortSignal.timeout?.(10_000), body })
    .then((r) => { if (r.status >= 500) throw new Error(); if (done && r.ok) { S.sent = true; save(); } })
    .catch(() => { if (done && left) setTimeout(() => send(true, left - 1), 5000); }); // ход придёт со следующим знаком, итог повторяем 2 минуты
}

function tab(name) { $('main').dataset.tab = name; document.querySelectorAll('[data-tab][aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === name))); }
document.querySelector('.pj-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });

start();
