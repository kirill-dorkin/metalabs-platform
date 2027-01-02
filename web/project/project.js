// Проект урока (SPEC.md §7.40; Кирилл 01.01: «то, что печатают, были реальными проектами, которые… собираются… в конце чтобы скачать
// и посмотреть могли, что у них получилось»). Ученик печатает код по частям поверх бледного образца; допечатал часть, и она сразу
// работает справа. Каждый идёт в своём темпе: преподаватель видит ход класса на слайде и никого не ждёт.
// Код проекта открытый (/<урок>/project/), это не ответ к практике: практика и домашнее задание другие.
// Страница собирается из файлов курса, а не из набранного текста, и всё равно живёт в рамке sandbox без доступа к сайту.
import { esc, highlight, codeInText, fileLang as lang } from '/app/core.js';
import { makeZip } from '/app/zip-make.js'; // сразу, а не по нажатию: «Скачать проект» работает и без сети
import { assemble, wanted, judge, needsRussian, added, nameSet, markNames } from '/project/parts.js';
import { loadProject, pageAfter } from '/project/page.js';
import { showDoc } from '/app/page-doc.js';

const q = new URLSearchParams(location.search);
const LESSON = (q.get('l') || '').replace(/[^a-z0-9/]/gi, ''), LIVE = (q.get('code') || '').replace(/[^\w-]/g, '');
const RUN = 'project-' + LESSON.replace('/', '-'), ITEM = 20; // ITEM: последний номер набора, «Печатаем код» занимает 0–4
const NAMES = { html: 'HTML&CSS', htmlx: 'HTML&CSS', git: 'Git', js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS' };
const $ = (id) => document.getElementById(id);
const get = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const KEY = `ml-project:${get('mlp_who') || 'anon'}:${LESSON}`; // на общем компьютере у каждого ученика своё место
const TOUCH = matchMedia('(pointer: coarse)').matches;
const lost = 'Не получилось загрузить проект: проверьте интернет и обновите страницу.';

let pj = null, P = null, parsed = {}, names = new Set(), steps = []; // steps: { title, why, try, file, code, want }
let S = { n: 0, at: 0, errors: 0, ms: 0, sent: '' }; // n — сколько шагов собрано, at — сколько знаков текущего набрано, ms — время набора, sent — трансляция, куда ушёл итог
let miss = false, last = 0, wait = false; // wait: шаг собран, ученик смотрит, что получилось

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* приватный режим */ } };

async function start() {
  if (!/^[a-z]+\/\d{2}$/.test(LESSON)) return say('Не указан урок');
  try {
    pj = await loadProject(LESSON); ({ P, parsed } = pj);
  } catch (e) { return say(e.message === '404' ? 'У этого урока проекта пока нет.' : lost); }
  names = nameSet(Object.entries(parsed).filter(([f]) => !/\.md$/.test(f)).flatMap(([, parts]) => parts.map((p) => p.text)));
  const code = {};
  for (const [file, parts] of Object.entries(parsed)) for (const p of parts) if (p.step) code[p.step] = { file, code: p.text, want: wanted(p.text) };
  steps = P.steps.map((s, i) => ({ ...s, ...code[i + 1] }));
  try { const old = JSON.parse(get(KEY)); if (old && old.n <= steps.length && old.at <= (steps[old.n]?.want.length ?? 0)) S = { ...S, ...old }; } catch { /* начинаем сначала */ }
  const [track, n] = LESSON.split('/');
  $('kicker').innerHTML = `${esc(P.lesson || `${NAMES[track] || track} #${Number(n)}`)}<span> · Проект урока</span>`; // на телефоне остаётся урок и имя, одной строкой
  $('title').textContent = P.title;
  document.title = `${P.title} · Проект урока`;
  // чья работа: на общем компьютере мог остаться другой ученик (02.01)
  const me = get('mlp_me');
  if (me) fetch(`/api/me/${encodeURIComponent(me)}/work/${LESSON}`).then((r) => r.json()).then((x) => { if (x.who) $('kicker').append(` · ${x.who}`); }).catch(() => {});
  $('pad').hidden = false;
  draw(); show();
  if (!TOUCH) focus(); // на ноутбуке печатать можно сразу; на телефоне клавиатура открывается только по касанию
  if (S.n || S.at) send(S.n >= steps.length); // начал или собрал раньше, дома: преподаватель видит это сразу
}
function say(text) { $('step').innerHTML = `<p>${esc(text)}</p>`; }

// ───────── экран: шаг, код файла, подсказка внизу
const paintName = (w) => { const h = highlight(w, 'js'); return `<code class="pj-name">${h.includes('<span') ? h : `<span class="tk-sel">${h}</span>`}</code>`; };
const inText = (t, s) => markNames(codeInText(t, !s || /^(html|css)$/.test(lang(s.file)) ? undefined : lang(s.file)), names, paintName); // код в пояснении цветной, как в файле
const ask = (on) => note(on ? 'Печатайте поверх выделенного кода, отступы не нужны.' : TOUCH ? 'Коснитесь кода и печатайте, отступы не нужны.' : 'Нажмите на код и печатайте, отступы не нужны.');
function draw() {
  const end = S.n >= steps.length && !wait, k = wait ? S.n - 1 : Math.min(S.n, steps.length - 1), s = steps[k];
  $('count').textContent = end ? 'Готово' : `Шаг ${k + 1} из ${steps.length}`;
  $('step').innerHTML = end
    ? `<h2>Проект собран</h2><p>Вы напечатали его целиком. ${esc(P.open || 'Скачайте, распакуйте и откройте index.html: он работает и без интернета.')}</p>${P.own ? `<p>${inText(P.own)}</p>` : ''}<button type="button" class="pr-primary" id="zip">Скачать проект</button><button type="button" class="pr-btn" id="again">Напечатать ещё раз</button>`
    : `<h2>${esc(s.title)}</h2><p>${inText(s.why, s)}</p>${k ? '' : '<p>Начали на другом устройстве? Продолжайте там: набранное хранится на нём.</p>'}`;
  $('file').textContent = s.file;
  $('in').disabled = end || wait;
  $('in').setAttribute('aria-label', `Наберите код: ${s.code}`);
  $('next').hidden = !wait;
  if (wait || end) note(wait ? inText(s.try, s) : ''); else ask(document.activeElement === box);
  paint();
  if (end) { $('zip').onclick = download; $('again').onclick = again; }
}
// собранное сотрётся, и скачать его будет нельзя: второй щелчок за 4 секунды, как «Начать заново» в практике (02.01)
let sure = 0;
function again() {
  const b = $('again');
  const gap = Date.now() - sure;
  if (gap < 600) return; // второе касание того же двойного нажатия (02.01)
  if (gap > 4000) { sure = Date.now(); b.textContent = 'Точно? Всё сотрётся'; setTimeout(() => { b.textContent = 'Напечатать ещё раз'; }, 4000); return; }
  sure = 0; S = { n: 0, at: 0, errors: 0, ms: 0, sent: S.sent }; save(); draw(); show(); focus();
}
let noteT = 0;
function note(html, sec = 0) {
  clearTimeout(noteT);
  if (!sec) note.base = html; else noteT = setTimeout(() => { $('note').innerHTML = note.base; }, sec * 1000);
  $('note').innerHTML = html;
}

// Код файла всегда цветной: собранное раньше чуть тише, текущая часть бледная и загорается по мере набора. Будущие части не показываем
function paint() {
  const k = wait || S.n >= steps.length ? S.n - 1 : S.n, s = steps[k];
  $('code').innerHTML = parsed[s.file].filter((p) => !p.step || p.step <= k + 1).map((p) => (p.step !== k + 1 || S.n > k ? `<span class="${p.step === k + 1 ? '' : 'was'}">${highlight(p.text, lang(s.file))}</span>` : `<span class="now">${typed(p.text, s)}</span>`)).join('\n');
  const cur = $('code').querySelector('.cur');
  if (cur) toCursor(cur);
}
function toCursor(cur) {
  const b = $('scroll'), top = cur.getBoundingClientRect().top - b.getBoundingClientRect().top; if (top < 40 || top > b.clientHeight - Math.min(90, b.clientHeight / 2)) b.scrollTop += top - b.clientHeight / 3;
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
        html += `<span class="${st} ${esc(tint[pos + pad + i] || '')}">${ch === '\n' ? (at === S.at ? '<i>↵</i>' : '') : esc(ch)}</span>`;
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
// Tab вместо отступа не уводит из кода (Shift+Tab уводит), как в редакторе практики
box.addEventListener('keydown', (e) => { if (/^(Arrow|Home$|End$|Page)/.test(e.key) || (e.key === 'Tab' && !e.shiftKey)) e.preventDefault(); });
for (const ev of ['focus', 'blur']) box.addEventListener(ev, () => { if (!box.disabled) ask(ev === 'focus'); });
// поле не закрывает код от прокрутки (pointer-events: none), поэтому щелчок по коду ставит курсор в поле сам
$('pad').addEventListener('mousedown', (e) => { if (!box.disabled) e.preventDefault(); });
$('pad').addEventListener('click', () => { if (!box.disabled) focus(); });
const layout = (text) => note(text + (TOUCH ? '.' : ' (Windows: Alt+Shift, Mac: Ctrl+Пробел).'), 4);
let good = '';
box.addEventListener('input', (e) => {
  const s = steps[S.n], fresh = added(good, box.value, e.data);
  if (!fresh) { if (box.value !== good) box.value = good; return; } // стирать нечего: неверное в код не попадает
  if (fresh.length > 3) { box.value = good; note('Вставлять нельзя: печатайте сами.', 3); return; }
  const now = Date.now();
  if (last && now - last < 10_000) S.ms += now - last; // паузы дольше 10 секунд в скорость не идут
  last = now;
  miss = false;
  for (const ch of fresh) {
    const r = judge(s.want, S.at, ch);
    if (r === 'ok') { S.at++; good += ch; }
    else if (r === 'ru') { miss = true; layout('Русская раскладка: переключите на английскую'); break; }
    else if (r === 'bad') { S.errors++; miss = true; if (needsRussian(s.want[S.at], ch)) layout('Здесь русские буквы: переключите раскладку на русскую'); else if (ch === '\n') note('Строка ещё не закончилась, она только перенеслась: Enter здесь не нужен.', 4); break; }
  }
  if (box.value !== good) box.value = good;
  if (S.at >= s.want.length) { S.n++; S.at = 0; wait = true; good = box.value = ''; last = 0; save();
    tab('out'); // на телефоне сразу видно, что заработало; «Дальше» вернёт к коду. До show(): в скрытой рамке страница не раскладывалась (02.01)
    draw(); show(); send(S.n >= steps.length);
    // Enter по привычке после последней строки не уводит с шага: «Дальше» принимает его через секунду
    setTimeout(() => { if (wait && document.activeElement === document.body) $('next').focus({ preventScroll: true }); }, 1000);
    return;
  }
  save(); paint(); sendSoon();
});
$('next').addEventListener('click', () => { wait = false; tab('code'); draw(); if (S.n < steps.length) focus(); });

// ───────── проект справа, на весь экран, скачать
async function show() {
  const n = S.n, page = await pageAfter(pj, n), sel = n ? await spot(n, page) : '';
  // рамка загружается заново с верха, а новое бывает ниже её края: подводим к нему (02.01)
  const words = n ? [...steps[n - 1].try.matchAll(/«([^»]+)»/g)].map((m) => m[1]) : [], json = (x) => JSON.stringify(x).replace(/</g, '\\u003c');
  // элемент по месту в разметке (at) ищем до скриптов страницы: они её перестраивают
  const go = `<script>{ const at = ${sel ? `document.querySelector(${json(sel)})` : 'null'}; addEventListener('load', () => (${look})(at, ${json({ see: (n && steps[n - 1].see) || (sel && /\.css$/.test(steps[n - 1].file) ? sel : ''), words, old: n && shot?.n === n - 1 ? shot.list : null })})); }<\/script>`;
  if (n === S.n) { showing = n; showDoc($('view'), page + go); }
}
// Работает внутри рамки. Ждём, пока страница успокоится (React и скрипты рисуют после загрузки), и подводим к тому, что назвал автор (see),
// к новому элементу разметки (at), к кнопке, которую подсказка называет в «кавычках», а у скриптов к тому, чего на прошлом шаге не было:
// снимок страницы (тег, атрибуты, свой текст каждого элемента) рамка отдаёт наружу для следующего шага. Новое уже видно: не двигаем
const look = async (at, { see, words, old }) => {
  const own = (e) => [...e.childNodes].map((x) => (x.nodeType === 3 ? x.data.trim() : '')).join(''), all = () => [...document.body.querySelectorAll('*')].filter((e) => !/^(SCRIPT|STYLE)$/.test(e.tagName));
  const list = () => all().map((e) => e.cloneNode(false).outerHTML + own(e)), box = (e) => e.getBoundingClientRect();
  let now = list();
  for (let k = 0, was = ''; k < 8 && was !== String(now); k++) { was = String(now); await new Promise((r) => setTimeout(r, 250)); now = list(); }
  parent.postMessage({ mlShot: now }, '*');
  const inView = (e) => { const r = box(e); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) >= Math.min(r.height, innerHeight) / 2; };
  // «Нравится» это и кнопка «Нравится 0»
  const same = (ok) => [...document.querySelectorAll('button, a, label, summary, input')].find((x) => words.some((w) => ok((x.textContent || x.value || x.placeholder || '').trim(), w)));
  let e = see ? document.querySelector(see) : at || (same((t, w) => t === w) || same((t, w) => t.startsWith(w)));
  if (!e && old) {
    const left = {}; for (const s of old) left[s] = (left[s] || 0) + 1;
    const fresh = all().filter((x, i) => !(left[now[i]] > 0 && left[now[i]]--) && box(x).height > 0);
    if (!fresh.some(inView)) e = fresh.find((x) => words.some((w) => own(x).includes(w))) || fresh[0];
  }
  if (!e) return;
  let y = 0;
  const go = () => {
    if (scrollY !== y) return; // ученик уже листает сам
    const r = box(e);
    if (e.id === 'new' || r.bottom > innerHeight || r.top < 0) e.scrollIntoView({ block: e.id === 'new' || r.height > innerHeight ? 'start' : 'center' });
    y = scrollY;
  };
  go(); setTimeout(go, 1500); // страница дорисовалась позже (картинка, fetch): поправить место
};
let shot = null, showing = 0; // снимок страницы после шага n
addEventListener('message', (e) => { if (e.source === $('view').contentWindow && Array.isArray(e.data?.mlShot)) shot = { n: showing, list: e.data.mlShot }; });
// что изменил шаг n: у стиля элемент его правила, у разметки новый элемент. Скрипты: скажет сама страница (look)
async function spot(n, page) {
  const { file } = steps[n - 1], text = parsed[file].find((p) => p.step === n)?.text || '';
  if (pj.rec) return '#new'; // первый новый ответ: recorded.js
  if (/\.css$/.test(file)) return (text.match(/^\s*([.#\w*][^{}@;]*)\{/m)?.[1] || '').replace(/::?[\w-]+(\([^)]*\))?/g, '').trim();
  if (pj.run || !/\.html$/.test(file)) return '';
  const body = (html) => new DOMParser().parseFromString(html, 'text/html').body;
  let a = body(await pageAfter(pj, n - 1)), b = body(page), path = 'body';
  for (;;) {
    const i = [...b.children].findIndex((x, k) => x.outerHTML !== a.children[k]?.outerHTML);
    if (i < 0) return path;
    const more = b.children.length - a.children.length;
    if (more) return path + ` > :nth-child(${i + Math.max(1, more)})`; // добавлено несколько подряд: к последнему
    path += ` > :nth-child(${i + 1})`;
    a = a.children[i]; b = b.children[i];
  }
}
$('full').addEventListener('click', () => {
  const on = $('main').classList.toggle('pj-full');
  $('full').textContent = on ? 'Вернуться к коду' : 'На весь экран'; $('full').setAttribute('aria-pressed', String(on));
  if (!on) { tab('code'); if (!TOUCH && !box.disabled) focus(); }
});
// проект открыт в двух вкладках: продолжаем с того места, что напечатано в другой, а не затираем его. Вошёл другой ученик: его место
addEventListener('storage', (e) => {
  if (e.key === 'mlp_who' || e.key === 'mlp_me') return location.reload();
  if (e.key !== KEY || !e.newValue || !steps.length) return;
  const was = wait ? -1 : S.n;
  S = JSON.parse(e.newValue); wait = miss = false; good = box.value = '';
  if (S.n === was) paint(); else { draw(); show(); }
});
// клавиатура телефона закрывает низ страницы: страница становится ниже, и печатаемая строка с подсказкой остаются над ней.
// Места мало: пока печатают, шапка, вкладки и имя файла спрятаны
if (TOUCH) visualViewport?.addEventListener('resize', () => {
  const h = visualViewport.height * visualViewport.scale;
  document.body.style.height = h + 'px';
  document.body.classList.toggle('pj-kb', document.activeElement === box && h < screen.height * .65);
  scrollTo(0, 0);
  const cur = $('code').querySelector('.cur');
  if (cur) toCursor(cur);
});
function download() {
  const a = document.createElement('a'), dir = LESSON.replace('htmlx', 'html').replace('/', '-') + '-project'; // «HTML&CSS #24», слова htmlx ученик нигде не видит
  a.href = URL.createObjectURL(makeZip(Object.fromEntries(Object.entries(assemble(parsed, steps.length)).map(([f, t]) => [`${dir}/${f}`, t]))));
  a.download = dir + '.zip';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

// ───────── ход — преподавателю на слайд (та же доска, что у «Печатаем код»: server/services/typing.js); итог — один раз за ученика
let soon = 0;
const sendSoon = () => { if (!soon) soon = setTimeout(() => { soon = 0; if (S.n < steps.length) send(false); }, 3000); };
function send(done, left = 24) {
  if (!LIVE || S.sent === LIVE) return;
  const of = steps.reduce((a, s) => a + s.want.length, 0), chars = steps.slice(0, S.n).reduce((a, s) => a + s.want.length, 0) + S.at;
  const body = JSON.stringify({ device: get('mlp_device'), lesson: LESSON, item: ITEM, run: RUN, code: LESSON, chars, of, errors: S.errors, ms: Math.max(1000, S.ms), done });
  fetch(`/api/live/${LIVE}/typing${done ? '' : '/live'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, signal: AbortSignal.timeout?.(10_000), body })
    .then((r) => { if (r.status >= 500) throw new Error(); if (done && r.ok) { S.sent = LIVE; save(); } })
    .catch(() => { if (done && left) setTimeout(() => send(true, left - 1), 5000); }); // ход придёт со следующим знаком, итог повторяем 2 минуты
}

function tab(name) { $('main').dataset.tab = name; document.querySelectorAll('[data-tab][aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === name))); }
document.querySelector('.pj-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });

start();
