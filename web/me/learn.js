// Тренажёр и навыки ученика (docs/ENGINE-TZ.md, разделы 7 и 11; данные: docs/ENGINE-API.md).
// Экран ничего не считает: что показать, верен ли ответ, какой уровень у навыка и что дальше, присылает движок (engine/kit)
// через сервер. Здесь только показ и нажатия. Одно упражнение на экране, одна яркая кнопка: «Проверить», потом «Дальше».
import { esc, highlight, codeInText, textHtml, tintField, detectLang, waiting, here, toApp, busy as waitOn } from '/app/core.js';
import { headHtml } from '/me/path.js';
import { teaser, dayTeaser } from '/me/rating.js'; // рейтинг группы одной строкой: вся страница в разделе «Рейтинг» (27.12)

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const date = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const GAP = '___';
const isCode = (t) => /[<>{}=;]|^\w+\(|^[-.\w]+\.(html|css|js|txt|docx)$/.test(String(t));
// код раскрашен, как в тестах уроков (web/app/core.js): ключевые слова, строки и теги различаются с одного взгляда
const hl = (t, lang) => { const l = lang || detectLang(t); return highlight(t, l === 'mixed' ? 'html' : l); };
// Текст задания, варианта и объяснения не сплошной: код в нём показан кодом и раскрашен. Кодом считается кусочек в обратных
// кавычках и то, что кодом является само: тег или комментарий (в старых тестах уроков они записаны без кавычек).
const IN_TEXT = /(`[^`]+`|<!--[\s\S]*?-->|<\/?[a-zA-Zа-яА-ЯёЁ][^<>`]*>)/;
// одно имя («forEach», «item.price») само язык не выдаёт: берём язык упражнения, а нет и его (вопрос из теста урока), красим как тест (02.01)
const inl = (t) => textHtml('`' + t + '`', { lang: detectLang(t) === 'text' ? cur()?.lang : '' }).replace(/^<code[^>]*>|<\/code>$/g, '');
const edge = (c) => !c || !/[\p{L}\d]/u.test(c);
// готовый текст из задания («Разметьте абзац: Свежий кофе каждый день.») отмечен: это материал, а не часть указания
function markGiven(html, given) {
  for (const g of given) {
    const e = esc(g);
    for (let i = html.indexOf(e); i >= 0; i = html.indexOf(e, i + 1)) {
      if (edge(html[i - 1]) && edge(html[i + e.length])) { html = html.slice(0, i) + '<mark>' + e + '</mark>' + html.slice(i + e.length); break; }
    }
  }
  return html;
}
const rich = (t, given = []) => String(t).split(IN_TEXT).map((p, i) => (i % 2 ? `<code>${inl(p[0] === '`' ? p.slice(1, -1) : p)}</code>` : given.length ? markGiven(esc(p), given) : codeInText(p, cur()?.lang))).join('');
// вариант ответа, который целиком код («<br>», «</h1>»), показан кодом; фраза с кодом внутри остаётся фразой
const outside = (t) => t.replace(/"[^"]*"|'[^']*'|>[^<]*</g, '');
const wordy = (s) => /[а-яё]/i.test(outside(s));
const label = (t, all = false) => { const s = String(t).trim(); return !s.includes('`') && (/^<[\s\S]*>$/.test(s) || ((all || isCode(s)) && !wordy(s))) ? `<code>${inl(s)}</code>` : rich(s); };
// один вариант код и слов нет ни в одном: код они все («list.pop()» рядом с «list = ["сыр"]»), и выглядят одинаково (02.01)
const allCode = (options) => options.some(isCode) && !options.some((o) => wordy(String(o)));
// Клавиши кода над полем ввода (docs/UX.md §5з2): знаки, которых на телефонной клавиатуре нет под рукой («<» и «>» на третьем
// экране знаков, клавиши Tab нет совсем), и готовый текст из задания. Какие знаки нужны, зависит от языка упражнения.
const KEYS = { html: ['<', '>', '/', '"', '=', '!', '-'], css: ['{', '}', ':', ';', '.', '#', '-'], js: ['(', ')', '{', '}', '[', ']', '=', ';', '"', '.'], sh: ['-', '"', '/', '.', '~'],
  ts: ['(', ')', '{', '}', '<', '>', '=', ':', ';', '"'] }; // TypeScript и разметка React: скобки всех видов, двоеточие для типов
const INDENT = '  '; // отступ курса: два пробела
const key = (k, text, name, cls = ' mono') => `<button type="button" class="tr-key${cls}" ${k} aria-label="${esc(name)}">${esc(text)}</button>`;
const keys = (it) => `<div class="tr-keys" role="group" aria-label="Клавиши кода">
  <div class="tr-keyrow">${(KEYS[it.lang] || KEYS.html).map((k) => key(`data-key="${esc(k)}"`, k, 'Знак ' + k)).join('')}</div>
  <div class="tr-keyrow wide">${key('data-key="tab"', 'Tab', 'Отступ')}${key('data-move="-1"', '←', 'Курсор влево')}${key('data-move="1"', '→', 'Курсор вправо')}${(it.given || []).map((g) => key(`data-key="${esc(g)}"`, g, 'Вставить: ' + g, ' text')).join('')}</div></div>`;
// Телефон «исправляет» набранное: прямые кавычки на фигурные, два дефиса на тире. В поле для кода возвращаем как было.
const untype = (s) => s.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/<!—/g, '<!--').replace(/—>/g, '-->').replace(/\u00a0/g, ' ');

let io = null;      // { get, post, look, render }: запросы и перерисовка кабинета (web/me/me.js)
let D = null;       // экран «Тренировка» с сервера
let SK = null;      // экран «Навыки» с сервера
let sel = null;     // что ученик выбрал в текущем упражнении
let res = null;     // ответ сервера на проверку
let shown = null;   // упражнение, на которое ученик уже ответил: остаётся на экране, пока он читает объяснение
let extra = false;  // ученик занимается сверх дневной порции («Потренироваться ещё»)
let made = 0;       // сколько ответов дано за это посещение (для полосы «сделано»)
let row = 0;        // выбранная строка в упражнении «расставьте отступы»
let busy = false, fail = '';
// Режим урока (адрес #/train/start/01, кнопка и код для камеры на слайдах «Тест» и «Практика»): тест урока, после него
// практика урока. Что сейчас идёт, решает сервер (D.lesson.stage). Между тестом и практикой итог теста: на уроке здесь перерыв.
const H = () => '#/' + here(); // раздел кабинета, как раньше после «#»: адрес теперь /me/train/… (03.12)
const lessonOf = () => (H().match(/^#\/train\/([a-z]+\/\d{2})$/) || [])[1] || '';
// Режим подготовки к тестированию (адрес #/train/testing; 28.11, SPEC.md §7.26): вопросы, из которых собирается тестирование
// Батлы (30.11, SPEC.md §7.28): список #/train/battles и игра #/train/battle/<id> — то же окно упражнения, ответы идут в батл
const battleOf = () => (H().match(/^#\/train\/battle\/([\w-]{6,40})$/) || [])[1] || '';
const modeOf = () => lessonOf() || (H() === '#/train/testing' ? 'testing' : H() === '#/train/battles' ? 'battles' : battleOf() ? 'battle:' + battleOf() : '');
let BH = null;      // экран «Батлы» с сервера
let mode = '';      // урок, для которого загружен экран, или 'testing'; пусто: обычная тренировка
let rest = null;    // начатый, но не законченный в тренажёре вводный урок: строка «Продолжить» над обычной тренировкой
let gate = false;   // тест урока только что сдан: показываем его итог, практика начнётся по кнопке

export const init = (x) => { io = x; };
// тест или практика вводного урока начаты и не закончены: прямой адрес продолжал с того же места, но ссылка была только на слайде (02.01)
async function restOf() {
  for (const id of io.intros?.() || []) {
    const x = await io.get('/learn?lesson=' + encodeURIComponent(id)).catch(() => null), l = x?.lesson;
    if (l && x.today.items.length && (l.stage === 'practice' || l.test.left < l.test.total)) return l;
  }
  return null;
}
const restRow = () => (!rest || modeOf() ? '' : `<a class="tr-duel" href="#/train/${esc(rest.id)}"><b>${esc(rest.name)}: ${rest.stage === 'test' ? 'тест урока' : 'практика урока'}</b><span>${rest.stage === 'test' ? `отвечено ${rest.test.total - rest.test.left} из ${rest.test.total}` : `решено ${rest.practice.solved} из ${rest.practice.total}`}</span><i>Продолжить ›</i></a>`);
export const count = () => (D ? D.today.items.length : 0);
const cur = () => shown || D?.today.items[0] || null;

// выбор в упражнении: с чего начинается и готов ли ответ
function fresh(it) {
  if (!it) return null;
  if (it.type === 'multi') return [];
  if (it.type === 'order') return [];
  if (it.type === 'gaps') return Array(it.code.split(GAP).length - 1).fill(null);
  if (it.type === 'pairs') return Array(it.left.length).fill(null);
  if (it.type === 'indent') { row = 0; return it.lines.map(() => 0); } // уровень отступа каждой строки
  if (it.type === 'output' || it.type === 'write') return '';
  return null;
}
const ready = (it) => (it.type === 'choice' || it.type === 'bug' ? sel !== null : it.type === 'multi' || it.type === 'order' ? sel.length > 0
  : it.type === 'gaps' || it.type === 'pairs' ? sel.every((x) => x !== null) : it.type === 'indent' ? sel.some((n) => n > 0) : String(sel).trim() !== '');
// ответ уходит на сервер словами: текст варианта, кусочки по порядку
const pool = (it) => (it.type === 'order' ? it.parts : it.type === 'gaps' ? it.chips : it.right);
const answerOf = (it) => (it.type === 'multi' ? sel.map((i) => it.options[i]) : it.type === 'choice' ? it.options[sel]
  : it.type === 'order' || it.type === 'gaps' || it.type === 'pairs' ? sel.map((i) => pool(it)[i]) : it.type === 'bug' ? sel : sel);

let turn = 0;       // номер последней загрузки: ответ прежнего раздела не ложится поверх нового
let stale = false;  // вошли в «Батлы»: список спросить заново, даже если он уже есть
// ученик перешёл в другой раздел (web/me/me.js): старая ошибка не держит страницу, упражнение другого режима не показываем
export const moved = () => { fail = ''; stale = true; if (D && mode !== modeOf()) { D = null; made = 0; } };

export async function load(what) {
  const n = ++turn;
  fail = ''; stale = false;
  try {
    if (what === 'skills') { const x = await io.get('/learn/skills'); if (n !== turn) return; SK = x; }
    else if (modeOf() === 'battles') { mode = 'battles'; const x = await io.get('/battles'); if (n !== turn) return; BH = x; D = null; }
    else if (modeOf().startsWith('battle:')) { mode = modeOf(); gate = false; made = 0; await battlePlay(mode.slice(7), () => n === turn); if (n !== turn) return; }
    else { mode = modeOf(); gate = false; const [x, y] = await Promise.all([io.get('/learn' + (mode === 'testing' ? '?testing=1' + (what === 'more' ? '&more=1' : '') : mode ? '?lesson=' + encodeURIComponent(mode) : what === 'more' ? '?more=1' : '')), mode ? null : restOf()]); if (n !== turn) return; D = x; rest = y; extra = what === 'more' && !mode; shown = null; res = null; sel = fresh(cur()); }
  } catch (e) { if (n !== turn) return; fail = e.message || 'Нет связи: попробуйте ещё раз'; }
  io.render();
}

// ───────── упражнение
// Раскрашенный код по строкам. Строка, которая не помещается в ширину телефона, переносится с отступом: видно, что это
// продолжение той же строки, а не новая (перенос «как попало» и прокрутка вбок на телефоне читаются хуже).
function codeLines(html) {
  const out = [], open = [];
  let cur = '';
  for (const [t] of html.matchAll(/<span class="[^"]*">|<\/span>|\n|[^<\n]+/g)) {
    if (t === '\n') { out.push(cur + '</span>'.repeat(open.length)); cur = open.join(''); continue; } // раскраска (комментарий) может идти через несколько строк
    cur += t;
    if (t.startsWith('<span')) open.push(t); else if (t === '</span>') open.pop();
  }
  return [...out, cur + '</span>'.repeat(open.length)];
}
const lines = (text, lang) => codeLines(hl(text, lang));
const code = (text, lang) => `<pre class="tr-code"><code>${lines(text, lang).map((l) => `<span class="ln">${l || ' '}</span>`).join('')}</code></pre>`;
const chip = (it, i, attr) => `<button type="button" class="tr-chip${isCode(pool(it)[i]) ? ' mono' : ''}" ${attr}="${i}">${isCode(pool(it)[i]) ? hl(pool(it)[i], it.lang) : esc(pool(it)[i])}</button>`;
const free = (it) => pool(it).map((_, i) => i).filter((i) => !sel.includes(i));

function body(it) {
  const t = it.type, off = res ? ' disabled' : '';
  if (t === 'choice' || t === 'multi') {
    const on = (i) => (t === 'multi' ? sel.includes(i) : sel === i);
    // после проверки: верный вариант отмечен зелёным, выбранный неверный жёлтым
    const mark = (o, i) => (!res ? '' : [].concat(res.right).includes(o) ? ' ok' : on(i) ? ' bad' : '');
    const all = allCode(it.options);
    return `${it.code ? code(it.code, it.lang) : ''}<div class="tr-opts${t === 'multi' ? ' many' : ''}" role="${t === 'multi' ? 'group' : 'radiogroup'}" aria-label="Варианты ответа">${it.options.map((o, i) =>
      `<button type="button" class="tr-opt${mark(o, i)}" role="${t === 'multi' ? 'checkbox' : 'radio'}" aria-checked="${on(i)}" data-opt="${i}"${off}><span>${label(o, all)}</span></button>`).join('')}</div>`;
  }
  if (t === 'bug') {
    return `<div class="tr-lines" role="radiogroup" aria-label="Строки кода">${lines(it.code, it.lang).map((line, i) =>
      `<button type="button" class="tr-line${!res ? '' : res.right === i + 1 ? ' ok' : sel === i + 1 ? ' bad' : ''}" role="radio" aria-checked="${sel === i + 1}" data-line="${i + 1}"${off}><i>${i + 1}</i><code class="ln">${line || ' '}</code></button>`).join('')}</div>`;
  }
  if (t === 'order') {
    return `${it.before ? code(it.before, it.lang) : ''}<div class="tr-answer${it.inline ? '' : ' rows'}" aria-label="Ваш ответ">${sel.length ? sel.map((i) => chip(it, i, 'data-un')).join('') : '<span class="tr-ph">Нажимайте на кусочки по порядку</span>'}</div>
      ${it.after ? code(it.after, it.lang) : ''}<div class="tr-pool${it.inline ? '' : ' rows'}" aria-label="Кусочки">${free(it).map((i) => chip(it, i, 'data-pick')).join('')}</div>`;
  }
  if (t === 'gaps') {
    // куски кода между пропусками раскрашиваются по отдельности; место пропуска помечено знаком, который раскраска не трогает
    const parts = it.code.split(GAP), mark = (k) => `\u0001${k}\u0001`;
    const slot = (k) => `<button type="button" class="tr-gap${sel[k] === null ? '' : ' full'}" data-slot="${k}" aria-label="Пропуск ${k + 1}${sel[k] === null ? ': пусто' : ': ' + esc(it.chips[sel[k]])}"${off}>${sel[k] === null ? '&nbsp;' : hl(it.chips[sel[k]], it.lang)}</button>`;
    const html = codeLines(parts.map((p, k) => hl(p, it.lang) + (k < parts.length - 1 ? mark(k) : '')).join('')).map((l) => `<span class="ln">${l || ' '}</span>`).join('');
    return `<pre class="tr-code tr-gaps"><code>${html.replace(/\u0001(\d+)\u0001/g, (_, k) => slot(Number(k)))}</code></pre>
      <div class="tr-pool" aria-label="Плашки">${free(it).map((i) => chip(it, i, 'data-pick')).join('')}</div>`;
  }
  if (t === 'pairs') {
    return `<div class="tr-pairs">${it.left.map((l, k) => `<div class="tr-pair"><span>${label(l)}</span>
      <button type="button" class="tr-gap wide${sel[k] === null ? '' : ' full'}" data-slot="${k}" aria-label="Пара для «${esc(l)}»${sel[k] === null ? ': пусто' : ': ' + esc(it.right[sel[k]])}"${off}>${sel[k] === null ? '&nbsp;' : esc(it.right[sel[k]])}</button></div>`).join('')}</div>
      <div class="tr-pool rows" aria-label="Варианты">${free(it).map((i) => chip(it, i, 'data-pick')).join('')}</div>`;
  }
  // расставить отступы: нажал на строку, сдвинул её вправо или влево. Клавиши Tab на телефоне нет, а отступы тренировать нужно
  if (t === 'indent') {
    return `<div class="tr-ind" role="listbox" aria-label="Строки кода">${it.lines.map((l, i) => `<button type="button" class="tr-row${i === row && !res ? ' on' : ''}" role="option" aria-selected="${i === row}" data-row="${i}"${off}><i>${sel[i]}</i><code style="--n:${sel[i]}">${hl(l, it.lang)}</code></button>`).join('')}</div>
      ${res ? '' : '<div class="tr-moves"><button type="button" class="tr-key text" data-shift="-1" aria-label="Сдвинуть строку влево">← Влево</button><button type="button" class="tr-key text" data-shift="1" aria-label="Сдвинуть строку вправо">Вправо →</button></div>'}`;
  }
  // написать самому: телефон не должен «исправлять» код (заглавная буква, автозамена, проверка орфографии).
  // Код пишут в поле из нескольких строк с клавишами знаков над ним; текст «как на странице» в одну строку, Enter проверяет.
  const hint = t === 'write' ? 'Ваш код' : it.lang === 'js' || it.lang === 'ts' ? 'Что появится в консоли' : 'Текст, как на странице';
  const attrs = `id="trIn" placeholder="${hint}" aria-label="${hint}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"${res ? ' readonly' : ''}`;
  const field = t === 'write' ? `<div class="tr-edit">${res ? '' : keys(it)}<textarea class="tr-input mono" rows="1" ${attrs}>${esc(sel)}</textarea></div>`
    : `<input class="tr-input" type="text" value="${esc(sel)}" enterkeyhint="done" ${attrs}>`;
  return `${it.code ? code(it.code, it.lang) : ''}${it.before ? code(it.before, it.lang) : ''}${field}${it.after ? code(it.after, it.lang) : ''}`;
}

const MISSED = '<p class="me-hint">Пунктиром обведены верные варианты, которые вы не отметили.</p>';
const rightText = (r) => (Array.isArray(r) ? r.join('\n') : String(r));
function feedback(it) {
  const s = res.skill || { confirmed: false, title: '', label: '' }; // в батле состояние навыка не показываем
  const missed = it.type === 'multi' && res.right.some((o) => !sel.includes(it.options.indexOf(o)));
  if (!res.skill) return `<div class="tr-res ${res.ok ? 'ok' : 'no'}" role="status"><b>${res.ok ? 'Верно' : 'Пока нет'}</b><p>${rich(res.explain || '')}</p>${missed ? MISSED : ''}${res.ok || ['choice', 'multi', 'bug'].includes(it.type) ? '' : `<div class="tr-right"><span>Верный ответ</span>${code(rightText(res.right), ['order', 'gaps'].includes(it.type) ? it.lang : 'text')}</div>`}</div>`;
  // «знакомо»: ответ верный, но навык подтверждается видом сложнее (собрать или написать самому): следующее упражнение будет таким
  const state = s.confirmed ? `Навык «${esc(s.title)}»: ${esc(s.label)}${s.validUntil ? ', годен до ' + date(s.validUntil) : ''}.` : res.ok ? `Навык «${esc(s.title)}»: ${esc(s.label)}. ${mode === 'testing' ? 'Подтверждают его в обычной тренировке: там шаг сложнее.' : 'До подтверждения остался шаг сложнее.'}` : '';
  return `<div class="tr-res ${res.ok ? 'ok' : 'no'}" role="status"><b>${res.ok ? 'Верно' : 'Пока нет'}</b><p>${rich(res.explain)}</p>${missed ? MISSED : ''}
    ${res.ok || ['choice', 'multi', 'bug'].includes(it.type) ? '' : `<div class="tr-right"><span>Верный ответ</span>${code(rightText(res.right), ['order', 'gaps', 'write', 'indent'].includes(it.type) ? it.lang : 'text')}</div>` /* у выбора верный вариант уже отмечен в списке */}
    ${res.ok && res.retry ? '<p class="me-hint">Это упражнение сегодня уже было. Навык подтвердит другое упражнение или ответ в другой день.</p>' : state ? `<p class="me-hint">${state}</p>` : ''}
    ${res.where ? `<a class="me-link" href="${esc(res.where.path)}">Где это объясняли: ${esc(res.where.name)}</a>` : ''}</div>`;
}

const ALL = /\s*Выберите вс[её][^.?!]*[.!]?\s*$/i;
function exercise(it) {
  // в батле полоса по вопросам батла (вопрос n из 5); в тренировке по очереди дня (после ответа очередь уже новая)
  const done = D.battle ? (D.battle.q ? D.battle.q.n - 1 : D.battle.of) : made;
  const all = D.battle ? D.battle.of : made + D.today.items.length, left = all - done;
  const multi = it.type === 'multi'; // как отвечать, сказано отдельной строкой, а не в хвосте вопроса
  // сверх порции конца нет: «осталось 360» читалось бы как долг (docs/UX.md §5з2)
  return `${stageLine()}<section class="tr-card" aria-labelledby="trTask">
    ${extra ? `<div class="tr-top"><span>Сверх дневной порции · сделано ${made}</span></div>` : `<div class="tr-top"><div class="tr-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${all}" aria-valuenow="${done}" aria-label="Сделано ${done} из ${all}"><i style="--p:${all ? done / all : 0}"></i></div><span>${left ? `осталось ${left}` : 'последнее'}</span></div>`}
    <p class="tr-skill"><b>${esc(it.skillTitle)}</b><span>${esc(it.why)}</span></p>
    <h2 class="tr-task" id="trTask" tabindex="-1">${rich(multi ? it.text.replace(ALL, '') : it.text, it.given)}</h2>
    ${multi ? '<p class="tr-how">Выберите все верные варианты</p>' : it.type === 'output' && it.lang !== 'html' ? `<p class="tr-how">Напишите то, что появится в консоли: слово, число или всю строку. Кавычки не нужны.${/\b(for|while|forEach)\b/.test(it.code) ? ' Если строк несколько, запишите их через пробел.' : ''}</p>` : ''}
    <div class="tr-body" data-type="${it.type}" data-item="${esc(it.id)}">${body(it)}</div>
    ${res ? feedback(it) : ''}
    ${fail ? `<p class="tr-fail" role="alert">${esc(fail)}</p>` : ''}
    <button type="button" class="action tr-go" id="trGo"${res || ready(it) ? '' : ' disabled'}>${res ? 'Дальше' : 'Проверить'}</button>
  </section>`;
}

// ───────── когда упражнений нет: итог дня, ачивки, рейтинг недели
// строка над упражнением в режиме урока: какой урок и что идёт
const stageLine = () => (D.battle ? `<p class="tr-mode"><b>Батл: ${esc(D.battle.name || 'одноклассник')}</b><span>вопрос ${D.battle.q ? D.battle.q.n - (res ? 1 : 0) : D.battle.of} из ${D.battle.of}</span></p>` : D.lesson ? `<p class="tr-mode"><b>${esc(D.lesson.name)}</b><span>${D.lesson.stage === 'test' ? 'Тест урока' : 'Практика урока'}</span></p>`
  : D.prep ? `<p class="tr-mode"><b>Подготовка: ${esc(D.prep.title.split('.')[0])}</b><span>${D.prep.ready} из ${D.prep.skills} ${plural(D.prep.skills, 'темы', 'тем', 'тем')}</span></p>` : '');
const READY = 'тем тестирования, где последний ответ верный';
// тест урока сдан: итог и кнопка «Начать практику» (на уроке между ними перерыв)
function gateCard() {
  const t = D.lesson.test, p = D.lesson.practice || { total: 0 };
  return `${stageLine()}<section class="tr-card tr-end"><h2 class="tr-task">Тест урока сдан</h2>
    <a class="tr-sum" href="#/skills"><b>${t.right} из ${t.total}</b><span>верно с первой попытки</span><em>Мои навыки</em></a>
    <p class="me-hint">${p.total ? `Дальше практика урока: ${p.total} ${plural(p.total, 'упражнение', 'упражнения', 'упражнений')}. Сначала собрать код, потом написать самому.` : 'У этого урока практика не в тренажёре.'}</p>
    ${p.total ? '<button type="button" class="action" data-start>Начать практику</button>' : ''}</section>`;
}
// по навыку не больше трёх упражнений в день (engine/kit/queue.js PER_DAY): не получилось сегодня, вернётся завтра
const WAIT = 'По остальным навыкам сегодня хватит: три упражнения на навык в день. Они вернутся завтра.';
function finish() {
  const t = D.today, s = D.summary, g = D.game;
  if (D.prep) {
    const x = D.prep;
    return `${stageLine()}<section class="tr-card tr-end"><h2 class="tr-task">${t.more ? 'Порция готова' : 'Все вопросы решены'}</h2>
      <p class="me-hint">Это вопросы из «${esc(x.title)}»: в тестировании будут такие же. Темы с ошибками вернутся первыми.</p>
      ${t.more ? '<button type="button" class="action" data-again>Ещё вопросы</button>' : ''}
      <a class="tr-sum" href="#/skills"><b>${x.ready} из ${x.skills}</b><span>${READY}</span><em>Мои навыки</em></a>
      <a class="action secondary" href="#/train">Обычная тренировка</a></section>`;
  }
  if (D.lesson) {
    const x = D.lesson.test, p = D.lesson.practice || { total: 0, solved: 0 };
    return `${stageLine()}<section class="tr-card tr-end"><h2 class="tr-task">Практика урока закончена</h2>
      <p class="me-hint">Тест урока: верно ${x.right} из ${x.total}. Практика: решено ${p.solved} из ${p.total}.${p.solved < p.total ? ' Остальное вернётся в тренировке: по нескольку упражнений в день.' : ''}</p>
      <a class="tr-sum" href="#/skills"><b>${s.confirmed} из ${s.total}</b><span>навыков урока подтверждено</span><em>Мои навыки</em></a></section>`;
  }
  const head = !s.total ? ['Тренажёр откроется после первого урока', 'Здесь будут короткие упражнения по навыкам уроков: с телефона, на несколько минут в день.']
    : t.more ? ['Дневная порция готова', `На сегодня хватит. Навыков на следующие дни: ${t.more}. Они придут сами, по порядку.`]
      : s.confirmed < s.total ? ['На сегодня всё', WAIT]
      : ['На сегодня всё', 'Все навыки, которым пора, подтверждены. Новые упражнения появятся, когда у навыка подойдёт срок или пройдёт следующий урок.'];
  return `<section class="tr-card tr-end"><h2 class="tr-task">${head[0]}</h2><p class="me-hint">${head[1]}</p>
    ${t.more ? '<button type="button" class="action secondary" data-more>Потренироваться ещё</button>' : ''}
    ${s.total ? `<a class="tr-sum" href="#/skills"><b>${s.confirmed} из ${s.total}</b><span>навыков подтверждено${s.soon ? ` · у ${s.soon} срок истекает до следующего урока` : ''}</span><em>Мои навыки</em></a>` : ''}
    ${g.earned.length ? `<div class="tr-ach"><h3>Ачивки: ${g.earned.length}</h3><ul>${g.earned.map((a) => `<li title="${esc(a.text)}">${esc(a.title)}</li>`).join('')}</ul></div>` : ''}
    ${dayTeaser(g.rating)}${teaser(g.rating)}</section>`;
}

// Подготовка к тестированию (28.11, SPEC.md §7.25 и §7.26): что будет в тестировании, сколько его тем уже подтверждено и вход
// в режим подготовки: вопросы тестирования — те же упражнения тренажёра и тестов уроков. Под упражнением: тренировка остаётся
// главным действием экрана
function testingHtml(x) {
  if (!x) return '';
  return `<section class="tr-card tr-exam" id="trExam"><span class="me-cap">${x.left ? `Тестирование через ${x.left} ${plural(x.left, 'урок', 'урока', 'уроков')}` : 'Тестирование: уроки пройдены, оно может быть на любом занятии'}</span>
    <h2 class="tr-task">${esc(x.title)}</h2>
    <p class="me-hint">${x.minutes} минут: ${x.questions} ${plural(x.questions, 'вопрос', 'вопроса', 'вопросов')} и ${x.tasks} ${plural(x.tasks, 'задача', 'задачи', 'задач')} на код по пройденным урокам. Вопросы — из тестов уроков и этого тренажёра.</p>
    <div class="tr-sum"><b>${x.ready} из ${x.skills}</b><span>${READY}</span></div>
    <a class="action secondary" href="#/train/testing">Готовиться к тестированию</a></section>`; // одна яркая кнопка на экране — у упражнения
}

export function trainHtml(duels) {
  if (modeOf() === 'battles') return battlesHtml();
  if (D && D.battle && !cur()) return battleEnd();
  const head = modeOf() ? '<h1 class="sr">Тренажёр</h1>' : headHtml('p/train', 'Тренажёр'); // в тесте, практике урока и батле одно дело: шапки нет
  if (!D) return `${head}${fail ? `<p class="me-hint tr-wait">${esc(fail)}${io.again(fail)}</p>${battleOf() ? '<a class="action secondary" href="#/train/battles">К батлам</a>' : modeOf() ? '<a class="action secondary" href="#/train">Обычная тренировка</a>' : ''}` : waiting('Загружаю упражнения…')}`;
  const it = cur();
  return `${head}${io.look ? '<p class="me-hint tr-wait">Это просмотр кабинета: ответы здесь не проверяются и не сохраняются.</p>' : ''}${D.lesson || D.battle ? '' : battlesRow(pending(duels)) + restRow()}${gate && !res ? gateCard() : it ? exercise(it) : finish()}${D.lesson || D.battle ? '' : testingHtml(D.testing)}`;
}

// ───────── «Навыки»: что умею, что пора подтвердить, до какого дня навык годен
const LEVEL_ORDER = ['weak', 'new', 'seen', 'intro', 'consolidating', 'mastered'];
export function skillsHtml() {
  if (!SK) return `${headHtml('ts/03', 'Мои навыки')}${fail ? `<p class="me-hint tr-wait">${esc(fail)}${io.again(fail)}</p>` : waiting('Загружаю навыки…')}`;
  const s = SK.summary;
  const note = (k) => (k.due ? (k.level === 'weak' ? ' · потренируйте' : ' · пора подтвердить') : k.validUntil ? ' · годен до ' + date(k.validUntil) : k.level === 'seen' ? ' · подтвердите сборкой или кодом' : '');
  return `${headHtml('ts/03', 'Мои навыки')}<section class="tr-card tr-skills">
    ${s.total ? `<p class="tr-count"><b>${s.confirmed} из ${s.total}</b> подтверждено${s.due ? ` · пора подтвердить: ${s.due}` : ''}</p>
      <p class="me-hint">У навыка есть срок годности. Подтвердили в срок: следующий срок длиннее. Не подтвердили: навык ждёт вас в тренажёре.</p>
      ${s.due && !SK.open ? `<p class="me-hint">${SK.more ? 'Дневная порция готова, на сегодня хватит. Остальные навыки придут завтра.' : WAIT}</p>` : ''}
      ${s.due && !SK.open && !SK.more ? '' : `<a class="action${s.due && SK.open ? '' : ' secondary'}" href="#/train">${s.due && SK.open ? 'Подтвердить в тренажёре' : 'Открыть тренажёр'}</a>`}` : '<p class="me-hint">Навыки появятся после первого урока.</p>'}
    ${SK.lessons.map((l) => `<div class="tr-les"><h2>${esc(l.name)}. ${esc(l.title)}</h2><ul>${[...l.skills].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level)).map((k) =>
      `<li class="lv-${k.level}${k.due ? ' due' : ''}"><i aria-hidden="true"></i><span>${esc(k.title)}</span><em>${esc(k.label)}${note(k)}</em></li>`).join('')}</ul></div>`).join('')}</section>`;
}

// ───────── нажатия
// после отрисовки: догрузить данные раздела и оживить поле ввода
export function bind(root, view) {
  if (view === 'skills') { if (!SK && !fail) load('skills'); return; }
  if (modeOf() === 'battles') { if ((mode !== 'battles' || !BH || stale) && !fail) load('train'); return; } // список батлов: свежий при каждом входе
  if (D && mode !== modeOf()) { D = null; made = 0; fail = ''; } // перешли из обычной тренировки в режим урока или подготовки и обратно
  if (!D && !fail) { load('train'); return; }
  const it = cur(), input = root.querySelector('#trIn');
  if (!input) return;
  const area = input.tagName === 'TEXTAREA', go = root.querySelector('#trGo');
  const grow = () => { if (area) { input.style.height = 'auto'; input.style.height = input.scrollHeight + 'px'; } }; // поле растёт вместе с кодом
  grow();
  const tint = area ? tintField(input, () => { const l = it.lang || detectLang(input.value); return l === 'mixed' ? 'html' : l; }) : null;
  if (res) return;
  const typed = () => {
    const at = input.selectionStart ?? input.value.length, a = untype(input.value.slice(0, at)), b = untype(input.value.slice(at));
    if (a + b !== input.value) { input.value = a + b; input.setSelectionRange(a.length, a.length); }
    grow(); tint?.(); sel = input.value; go.disabled = !ready(it);
  };
  const put = (text) => { input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end'); typed(); };
  input.oninput = typed;
  if (!area) { input.onkeydown = (e) => { if (e.key === 'Enter' && ready(it)) go.click(); }; return; }
  // в поле кода Tab ставит отступ, Enter начинает строку с отступом предыдущей; Esc выпускает из поля тех, кто ходит по странице клавишей Tab
  input.onkeydown = (e) => { if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); put(INDENT); } else if (e.key === 'Escape') input.blur(); };
  input.addEventListener('beforeinput', (e) => {
    if (e.inputType !== 'insertLineBreak') return;
    e.preventDefault();
    put('\n' + input.value.slice(0, input.selectionStart).split('\n').pop().match(/^ */)[0]);
  });
  const press = (b) => {
    if (b.dataset.move) { const p = Math.max(0, Math.min(input.value.length, input.selectionStart + Number(b.dataset.move))); input.setSelectionRange(p, p); } else put(b.dataset.key === 'tab' ? INDENT : b.dataset.key);
    input.focus({ preventScroll: true });
  };
  // клавиша срабатывает на касание, как на клавиатуре; касание не забирает курсор из поля, и клавиатура телефона не закрывается
  const pad = root.querySelector('.tr-keys');
  pad.onpointerdown = (e) => { const b = e.target.closest('.tr-key'); if (b) { e.preventDefault(); press(b); } };
  pad.onclick = (e) => { const b = e.target.closest('.tr-key'); if (b && e.detail === 0) press(b); }; // нажали с клавиатуры: Enter или пробел на кнопке
}

// нажатие в разделе; true: нажатие наше, кабинету обрабатывать его не нужно
export function click(e) {
  const b = e.target.closest('button');
  if (!b || !b.closest('.tr-card')) return false;
  if (!busy) act(b);
  return true;
}
// ответ проверен: видны и объяснение, и «Дальше» под ним (на телефоне её закрывало нижнее меню), и фокус уже на «Дальше» (02.01)
function answered() {
  const go = document.getElementById('trGo');
  if (!res || !go) return;
  go.focus({ preventScroll: true });
  go.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
async function act(b) {
  const it = cur();
  if (b.dataset.challenge) { busy = true; waitOn(b, 'Жду…'); fail = ''; const from = H(); let r = null, d = {}; try { r = await io.post('/battles', { opponent: b.dataset.challenge }); d = await r.json().catch(() => ({})); } catch (e) { d = { error: e.message }; } if (r && !r.ok) BH = await io.get('/battles').catch(() => BH); /* вызов уже есть, а ответ потерялся: список показывает его (02.01) */ busy = false; if (!r?.ok) { fail = d.error || 'Не получилось'; io.render(); return; } if (H() !== from) return; /* ушёл в другой раздел: в игру не утаскиваем */ location.hash = '#/train/battle/' + d.id; return; }
  if (b.dataset.decline) { gone.add(b.dataset.decline); busy = true; waitOn(b, 'Секунду…'); await io.post('/battles/' + b.dataset.decline + '/decline', {}).catch(() => {}); busy = false; return load('train'); }
  if (b.hasAttribute('data-more')) { made = 0; return load('more'); }
  if (b.hasAttribute('data-again')) { made = 0; return load('more'); } // подготовка: следующая порция вопросов тестирования
  if (b.hasAttribute('data-start')) { gate = false; made = 0; sel = fresh(cur()); io.render(); scrollTo(0, 0); return; }
  if (!it) return;
  if (b.id === 'trGo') {
    if (res) { if (D.battle?.q) io.post('/battles/' + D.battle.id + '/play', {}).catch(() => {}); /* время следующего вопроса идёт с «Дальше», а не с чтения объяснения */ shown = null; res = null; fail = ''; sel = fresh(cur()); io.render(); scrollTo(0, 0); document.getElementById('trTask')?.focus({ preventScroll: true }); return; } // «Дальше»: следующее из очереди сервера; с клавиатуры путь идёт от задания, а не от логотипа
    busy = true; waitOn(b, 'Проверяю…'); fail = ''; // назад не возвращаем: после ответа кнопка рисуется заново
    if (D.battle) { await battleAnswer(it); busy = false; io.render(); answered(); return; }
    try {
      const r = await io.post('/learn/answer', { item: it.id, answer: answerOf(it), ...(mode === 'testing' ? { testing: 1 } : mode ? { lesson: mode } : extra ? { more: 1 } : {}) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) fail = d.error || 'Не получилось проверить: попробуйте ещё раз';
      else { res = d; shown = it; made++; if (!d.today.items.length && !d.lesson) toApp({ type: 'task-done' }); D.summary = d.summary; D.today = d.today; if (d.game) D.game = d.game; SK = null; if (d.prep) D.prep = d.prep; if (d.lesson) { gate = D.lesson?.stage === 'test' && d.lesson.stage === 'practice'; D.lesson = d.lesson; } }
    } catch { fail = 'Нет связи: попробуйте ещё раз'; }
    busy = false; io.render();
    answered();
    return;
  }
  if (res) return;
  const n = (k) => Number(b.dataset[k]);
  if (b.dataset.opt !== undefined) sel = it.type !== 'multi' ? n('opt') : sel.includes(n('opt')) ? sel.filter((x) => x !== n('opt')) : [...sel, n('opt')];
  else if (b.dataset.line !== undefined) sel = n('line');
  else if (b.dataset.pick !== undefined && it.type === 'order') sel = [...sel, n('pick')];
  else if (b.dataset.pick !== undefined) { const k = sel.indexOf(null); if (k >= 0) sel = sel.map((x, i) => (i === k ? n('pick') : x)); } // плашка встаёт в первый пустой пропуск
  else if (b.dataset.un !== undefined) sel = sel.filter((x) => x !== n('un'));
  else if (b.dataset.slot !== undefined) sel = sel.map((x, i) => (i === n('slot') ? null : x)); // нажали на заполненный пропуск: плашка вернулась
  else if (b.dataset.row !== undefined) row = n('row');
  else if (b.dataset.shift !== undefined) sel = sel.map((x, i) => (i === row ? Math.max(0, Math.min(5, x + n('shift'))) : x));
  else return;
  const k = Object.keys(b.dataset)[0], v = b.dataset[k];
  io.render();
  // экран нарисован заново: с клавиатуры ученик остаётся на том же варианте, а не в начале страницы (02.01)
  (document.querySelector(`.tr-card [data-${k}="${v}"]:not(:disabled)`) || document.querySelector('.tr-card [data-pick]:not(:disabled), .tr-card .action:not(:disabled)'))?.focus({ preventScroll: true });
}
export const reset = () => { D = null; SK = null; BH = null; res = null; shown = null; fail = ''; gate = false; };

// ───────── батлы (server/services/battles.js): дуэль за сутки, 5 вопросов из пройденного; решают верные ответы, таймера нет
async function battlePlay(id, wanted) {
  const r = await io.post('/battles/' + id + '/play', {});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Батл не открылся');
  if (!wanted()) return;
  gone.add(id);
  D = { today: { items: d.question ? [d.question.item] : [] }, battle: { id, q: d.question || null, of: d.question?.of || d.duel?.questions || 5, duel: d.duel || null, name: d.opponent?.name || d.duel?.opponent.name || '' } };
  res = null; shown = null; sel = fresh(cur());
}
async function battleAnswer(it) {
  try {
    const r = await io.post('/battles/' + D.battle.id + '/answer', { item: it.id, answer: answerOf(it) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { fail = d.error || 'Не получилось проверить: попробуйте ещё раз'; return; }
    res = { ok: d.ok, right: d.right, explain: d.explain }; shown = it; made++;
    D.today.items = d.question ? [d.question.item] : [];
    D.battle.q = d.question || null; if (d.duel) { D.battle.duel = d.duel; D.battle.name = d.duel.opponent.name; }
  } catch { fail = 'Нет связи: попробуйте ещё раз'; }
}
const byTime = (d) => !!d.me && !!d.them && d.them.right === d.me.right && (d.result === 'win' || d.result === 'loss'); // верных поровну, решило время
function battleEnd() {
  const x = D.battle.duel;
  if (!x) return `${fail ? `<p class="me-hint tr-wait">${esc(fail)}</p>` : waiting('Загружаю…')}`;
  const head = x.result === 'win' ? 'Победа' : x.result === 'draw' ? 'Ничья' : x.result === 'loss' ? `${esc(x.opponent.name)} в этот раз впереди` : 'Ваша игра сыграна';
  return `<section class="tr-card tr-end"><h2 class="tr-task">${head}</h2>
    <div class="tr-sum"><b>${x.me ? x.me.right : 0} из ${x.questions}</b><span>верных ответов</span></div>
    <p class="me-hint">${x.them && x.them.right !== undefined ? `У соперника ${x.them.right} из ${x.questions}.${byTime(x) ? (x.result === 'win' ? ' Верных поровну: вы ответили быстрее.' : ' Верных поровну: соперник ответил быстрее.') : ''}` : x.status === 'declined' ? `${esc(x.opponent.name)} сейчас не играет, сравнивать не с кем.` : x.status === 'expired' ? 'Соперник не ответил за сутки.' : `Результат увидите, когда ${esc(x.opponent.name)} сыграет.`} Каждый ответ засчитан в тренировку.</p>
    <a class="action secondary" href="#/train/battles">К батлам</a></section>`;
}
const left = (at) => Math.max(1, Math.round((at - Date.now()) / 3600e3));
// Вызовы, на которые ученик ещё не ответил. Список приходит один раз при входе в кабинет (web/me/me.js); открытый или
// отклонённый вызов убираем сами, чтобы метка в меню и строка в тренажёре не звали в уже начатый батл
const gone = new Set();
export const pending = (duels) => (duels || []).filter((d) => !gone.has(d.id));
// Строка «Батлы» первой в тренажёре (02.12, Кирилл: «чтобы у учеников была возможность соревноваться… уже сегодня»): раньше
// вход в батлы стоял карточкой под упражнением и на телефоне был ниже экрана. Строка, а не карточка: главное дело
// тренажёра это упражнение дня. Вызвали: строка фирменного цвета и ведёт сразу в игру (docs/UX.md §5з43)
function battlesRow(list) {
  if (!list.length) return ''; // с 02.12 «Батлы» свой пункт меню (web/me/me.js MENU): строка нужна, только когда вызвали
  const d = list[0], many = list.length > 1;
  return `<a class="tr-duel on" href="${many ? '#/train/battles' : '#/train/battle/' + esc(d.id)}"><b>${many ? 'Вас вызвали на батл: ' + list.length : esc(d.opponent.name) + ' вызывает на батл'}</b><span>${many ? esc(list.map((x) => x.opponent.name).join(', ')) : '5 вопросов · осталось ' + left(d.expiresAt) + ' ч'}</span><i aria-hidden="true">${many ? '›' : 'Играть ›'}</i></a>`;
}
function battlesHtml() {
  if (!BH) return `${headHtml('p/battles', 'Батлы')}${fail ? `<p class="me-hint tr-wait">${esc(fail)}${io.again(fail)}</p>` : waiting('Загружаю батлы…')}`;
  const h = BH;
  const res2 = (d) => (d.status === 'expired' || d.status === 'declined' ? (d.status === 'declined' ? 'сейчас не играет' : d.me?.finished ? 'соперник не ответил за сутки' : 'не успели сыграть') + (d.me?.finished ? ` · у вас ${d.me.right} из ${d.questions}` : '') : d.result === 'win' ? `победа ${d.me.right}:${d.them.right}${byTime(d) ? ', по времени' : ''}` : d.result === 'draw' ? `ничья ${d.me.right}:${d.them.right}` : d.result === 'loss' ? `в этот раз ${d.them.right}:${d.me.right} у соперника${byTime(d) ? ', по времени' : ''}` : '');
  return `${headHtml('p/battles', 'Батлы')}
    ${h.toPlay.map((d) => `<section class="tr-card"><span class="me-cap">${d.mine === 'received' ? 'Вас вызвали' : 'Ваш вызов'} · осталось ${left(d.expiresAt)} ${plural(left(d.expiresAt), 'час', 'часа', 'часов')}</span>
      <h2 class="tr-task">${esc(d.opponent.name)}</h2><p class="me-hint">${d.questions} вопросов по пройденным темам. Побеждает больше верных, поровну: кто отвечал быстрее.</p>
      <a class="action" href="#/train/battle/${esc(d.id)}">${d.me ? 'Продолжить' : 'Играть'}</a>${d.mine === 'received' && !d.me ? ` <button type="button" class="me-link" data-decline="${esc(d.id)}">Не сейчас</button>` : ''}</section>`).join('')}
    <section class="tr-card"><h2 class="tr-task">Вызвать одноклассника</h2>
      ${h.open && !h.opponents.length ? '<p class="me-hint">Вызвать пока некого: в группе больше никого нет.</p>' : h.open ? `<p class="me-hint">5 вопросов по пройденным темам, первый откроется сразу. Побеждает больше верных, поровну: кто отвечал быстрее. Сначала те, кто сейчас примерно на вашем уровне.</p><ul class="tr-battle">${h.opponents.map((o) => `<li><span>${esc(o.name)}</span>${o.free ? `<button type="button" class="action secondary" data-challenge="${esc(o.id)}">Вызвать</button>` : '<em>уже сегодня</em>'}</li>`).join('')}</ul>`
        : `<p class="me-hint">${esc(h.why || 'Пока батлов нет')}</p>`}
      ${fail ? `<p class="tr-fail" role="alert">${esc(fail)}</p>` : ''}</section>
    ${h.waiting.length || h.done.length ? `<section class="tr-card"><h2 class="tr-task">Итоги</h2>${h.week && h.week.played ? `<p class="me-hint" id="trWeek">За 7 дней: сыграно ${h.week.played}, побед ${h.week.wins}.</p>` : ''}<ul class="tr-battle">${h.waiting.map((d) => `<li><span>${esc(d.opponent.name)}</span><em>ждём соперника · у вас ${d.me.right} из ${d.questions}</em></li>`).join('')}${h.done.map((d) => `<li><span>${esc(d.opponent.name)}</span><em>${res2(d)}</em></li>`).join('')}</ul></section>` : ''}
    ${teaser(h.rating)}
    `;
}
