// Упражнения (docs/ENGINE-TZ.md, разделы 3.4 и 14): вид для ученика без ответов, проверка ответа и проверка самого упражнения.
// Ответ ученика приходит словами, а не номерами: порядок вариантов на экране серверу помнить не нужно,
// а в данных для ученика нет ничего, по чему можно вычислить верный ответ.
import { parse } from 'acorn';
import { ITEMS, rng, shuffle } from './standard.js';

export const GAP = '___';
const uniq = (a) => new Set(a).size === a.length;
const same = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);
const text = (v) => typeof v === 'string' && v.trim() !== '';
const texts = (a, min) => Array.isArray(a) && a.length >= min && a.every(text);
const gapsIn = (code) => String(code || '').split(GAP).length - 1;

// «Что покажет код»: сравниваем строки вывода, лишние пробелы и пустые строки не в счёт
export const normOut = (v) => String(v ?? '').split(/\r?\n/).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n');
// Ответ о коде верный, а записан по-своему (02.01): кавычки, скобки массива, точка в конце и заглавная первая буква (её ставит телефон) не в счёт;
// запятая разделяет значения или стоит вместо точки в дробном числе. Запятая без пробела внутри текста («Привет,Айгуль») это другая строка
const outForms = (v) => {
  const s = normOut(v).replace(/["'`«»“”„[\]]/g, '').replace(/ё/g, 'е').replace(/\n/g, ' ').replace(/\.$/, '').trim(), low = (x) => x.charAt(0).toLowerCase() + x.slice(1);
  return [s, s.replace(/^(-?\d+),(\d+)$/, '$1.$2'), s.replace(/(\d)\s*,\s*(?=-?\d)/g, '$1 ')].map(low);
};
const sameOut = (want, got) => { const w = outForms(want)[0]; return w !== '' && outForms(got).includes(w); };

// «Напишите код»: пробелы, вид кавычек и точка с запятой в конце и перед закрывающей скобкой не в счёт (p { color: red } это верный CSS).
// Телефон сам ставит «умные» кавычки: считаем их обычными.
// strict: пробелы внутри записи значимы (в HTML «</ p>» уже не закрывающий тег): тогда убираются только пробелы по краям.
// Телефон сам меняет два дефиса на тире: «<!—» и «—>» считаем записью комментария (в остальном тексте тире не трогаем).
export const normCode = (v, strict = false) => {
  const s = String(v ?? '').replace(/[‘’‚′`'“”„″«»]/g, '"').replace(/<!—/g, '<!--').replace(/—>/g, '-->').replace(/ё/g, 'е').replace(/Ё/g, 'Е')
    // тот же верный код другими словами (02.01): порядок атрибутов, background с одним цветом, Number.parseInt
    .replace(/<([a-z]\w*)((?:\s+[\w-]+(?:\s*=\s*"[^"]*")?)+)(?=\s*\/?>)/gi, (_, tag, attrs) => `<${tag} ${attrs.replace(/\s*=\s*/g, '=').match(/[\w-]+(?:="[^"]*")?/g).sort().join(' ')}`)
    .replace(/\bbackground(?=\s*:\s*[a-z]+\s*([;}]|$))/gi, 'background-color').replace(/\bNumber\.parse(?=(Int|Float)\()/g, 'parse')
    .replace(/(<(?:br|hr|img|input|meta|link)\b[^<>]*?)\s*\/>/g, '$1>').replace(/\s+/g, ' ').trim(); // <br/> и <br>: одно и то же
  return strict ? s : s.replace(/\s*([<>(){}[\]=:;,+*/!.|&?"-])\s*/g, '$1').replace(/;+(?=}|$)/g, '')
    // запятая после последнего элемента; function (n) { return … } и (n) => { return … } вместо (n) => …
    .replace(/,(?=[}\]])/g, '').replace(/function\((\w+)\)\{return ([^{}]*)\}/g, '($1)=>$2').replace(/=>\{return ([^{}]*)\}/g, '=>$1').trim();
};
// Пробел внутри того, что пишут слитно: «</ p>», «font - size», «> =», «. . .». Такой код в браузере не работает (27.12).
// У ts нет «> =»: там это «Array<number> = …»
const SPLIT = { html: /<\/?\s|<!\s|-\s+-|--\s+>/, css: /[a-z]\s+-\s*[a-z]|[a-z]-\s+[a-z]|(^|[\s,>+~}])\.\s+[a-z]|\b(repeat|minmax|var|calc|clamp|rgba?|url|scale|rotate|translate[xy]?)\s+\(/i, js: /[=!<>+]\s+=|=\s+>|&\s+&|\.\s+\./, ts: /[=!<+]\s+=|=\s+>|&\s+&|\.\s+\./ };

// Ответ «напишите код» совпал с одним из верных. Верный ответ без точки с запятой в конце — выражение: в программе его показывают
// или кладут в переменную, и это тоже верно (02.01: «console.log(total.toFixed(2))», «price = Math.round(price)»).
// Поле type="text" подходит и с типом для почты или телефона: он точнее
export function accepted(item, answer) {
  const list = item.accept.map((w) => normCode(w, item.strict));
  const got = normCode(answer, item.strict);
  if (list.includes(got)) return true;
  if (item.lang === 'html') return list.includes(got.replace(/type="(email|tel|search)"/, 'type="text"'));
  if (item.lang !== 'js' && item.lang !== 'ts') return false;
  const bare = got.match(/^console\.log\((.+)\)$/)?.[1] ?? got.replace(/^((const|let|var|type) )?[\w$.]+=(?![=>])/, '');
  return bare !== got && item.accept.some((w, i) => !/;\s*$/.test(w) && list[i] === bare);
}

// Готовые куски для «напишите код»: текст из ответа, который уже назван в задании («Разметьте абзац: Свежий кофе каждый день.»).
// На телефоне его вставляют нажатием, а не перепечатывают. Берётся только то, что и так видно в задании: теги сюда не попадают.
export function givenOf(item) {
  if (item.type !== 'write' || !item.accept?.length) return [];
  const pieces = String(item.accept[0]).split(/<!--|-->|<[^>]*>|["'`]/).map((s) => s.trim()).filter((s) => s.length > 1 && /\p{L}/u.test(s));
  return [...new Set(pieces)].filter((p) => String(item.text).includes(p));
}

// Упражнение в том виде, в каком его видит ученик: без верных ответов и объяснения, варианты перемешаны
export function view(item, seed = '') {
  const rand = rng(seed + '|' + item.id);
  const v = { id: item.id, type: item.type, skill: item.skill, how: item.how, minutes: item.minutes, text: item.text };
  if (item.lang) v.lang = item.lang;
  if (item.code && item.type !== 'indent') v.code = item.code;
  if (item.type === 'indent') v.lines = item.code.split('\n').map((l) => l.trim()); // строки без отступов: отступы ученик расставляет сам
  if (item.type === 'choice' || item.type === 'multi') v.options = shuffle(item.options, rand);
  if (item.type === 'pairs') { v.left = item.pairs.map((p) => p[0]); v.right = shuffle(item.pairs.map((p) => p[1]), rand); }
  if (item.type === 'order') { v.parts = shuffle([...item.lines, ...(item.extra || [])], rand); v.inline = !!item.inline; }
  if (item.type === 'gaps') v.chips = shuffle([...item.fills, ...(item.extra || [])], rand);
  if (item.before) v.before = item.before; // код до и после места, которое собирает или пишет ученик
  if (item.after) v.after = item.after;
  const given = item.given || givenOf(item);
  if (given.length) v.given = given;
  if (item.type === 'stage') v.stage = { html: item.stage.html, css: item.stage.css || '', goal: item.stage.goal || [], controls: item.controls.map((c) => ({ label: c.label, target: c.target, prop: c.prop, options: shuffle(c.options, rand) })) };
  return v;
}

// Верные ответы упражнения (первый показываем ученику после ответа)
function rights(item) {
  switch (item.type) {
    case 'choice': return [item.options[item.correct]];
    case 'multi': return [item.correct.map((i) => item.options[i])];
    case 'pairs': return [item.pairs.map((p) => p[1])];
    case 'bug': return [item.line];
    case 'order': return [item.lines, ...(item.also || [])];
    case 'gaps': return [item.fills, ...(item.also || [])];
    case 'output': return [].concat(item.answer);
    case 'write': return item.accept;
    case 'indent': return [item.code.split('\n').map(indentOf)];
    case 'stage': return item.accept;
    default: return [];
  }
}

// Проверка ответа: { ok, right, explain }. Незнакомый или пустой ответ это просто «неверно», а не ошибка сервера.
export function grade(item, answer) {
  const want = rights(item);
  let ok = false;
  if (item.type === 'choice') ok = answer === want[0];
  else if (item.type === 'multi') ok = Array.isArray(answer) && uniq(answer) && answer.length === want[0].length && want[0].every((w) => answer.includes(w));
  else if (item.type === 'bug') ok = Number(answer) === item.line;
  else if (item.type === 'output') ok = want.some((w) => sameOut(w, answer));
  else if (item.type === 'write') ok = normCode(answer) !== '' && !SPLIT[item.lang]?.test(answer) && accepted(item, answer);
  else ok = want.some((w) => same(answer, w));
  return { ok, right: item.type === 'indent' ? item.code : want[0], explain: item.explain }; // верные отступы показываем кодом, а не списком цифр
}

// Устройство упражнения: чего не хватает или что неоднозначно. Пустой список: всё в порядке.
export function shape(item) {
  const out = [];
  const bad = (t) => out.push(t);
  if (!ITEMS[item.type]) return [`неизвестный вид упражнения «${item.type}» (есть: ${Object.keys(ITEMS).join(', ')})`];
  if (!text(item.text)) bad('нет задания (text)');
  if (!text(item.explain)) bad('нет объяснения после ответа (explain)');
  const t = item.type;
  if (t === 'choice' || t === 'multi') {
    if (!texts(item.options, t === 'multi' ? 3 : 2)) bad(`вариантов ответа должно быть не меньше ${t === 'multi' ? 3 : 2}`);
    else if (!uniq(item.options.map((o) => o.replace(/\s+/g, ' ').trim())) /* браузер сжимает пробелы подряд */) bad('варианты ответа повторяются');
    const n = item.options?.length || 0, c = t === 'multi' ? item.correct : [item.correct];
    if (!Array.isArray(c) || !c.length || !c.every((i) => Number.isInteger(i) && i >= 0 && i < n) || !uniq(c)) bad('верный ответ (correct) не указывает на существующий вариант');
    else if (t === 'multi' && c.length === n) bad('верны все варианты: выбирать не из чего');
  }
  if (t === 'pairs') {
    if (!Array.isArray(item.pairs) || item.pairs.length < 2 || !item.pairs.every((p) => texts(p, 2) && p.length === 2)) bad('нужно не меньше двух пар [левое, правое]');
    else if (!uniq(item.pairs.map((p) => p[0])) || !uniq(item.pairs.map((p) => p[1]))) bad('в парах повторяются слова: ответ неоднозначен');
  }
  if (t === 'bug') {
    const n = String(item.code || '').split('\n').length;
    if (!text(item.code) || n < 2) bad('нужен код не короче двух строк');
    else if (!Number.isInteger(item.line) || item.line < 1 || item.line > n) bad(`строка с ошибкой (line) должна быть от 1 до ${n}`);
  }
  if (t === 'order') {
    if (!texts(item.lines, 2)) bad('нужно не меньше двух строк (lines) в верном порядке');
    else if ((item.lines.length + (item.extra?.length || 0)) < 3) bad('кусочков всего два: ответ угадывается с половиной шансов, добавьте строку или лишний кусочек (extra)');
    if (item.extra && (!texts(item.extra, 1) || item.extra.some((e) => (item.lines || []).includes(e)))) bad('лишний кусочек (extra) совпадает с нужным');
    for (const a of item.also || []) if (!texts(a, 2) || [...a].sort().join('\n') !== [...(item.lines || [])].sort().join('\n')) bad('другой верный порядок (also) должен состоять из тех же строк');
  }
  if (t === 'gaps') {
    const n = gapsIn(item.code);
    if (!n) bad(`в коде нет пропусков: пропуск пишется как ${GAP}`);
    else if (!texts(item.fills, 1) || item.fills.length !== n) bad(`пропусков в коде ${n}, а верных плашек (fills) ${item.fills?.length || 0}`);
    if (item.extra && (!texts(item.extra, 1) || item.extra.some((e) => (item.fills || []).includes(e)))) bad('лишняя плашка (extra) совпадает с верной');
    if (n && (item.fills?.length || 0) + (item.extra?.length || 0) < 2) bad('плашка одна: выбирать не из чего, добавьте лишние (extra)');
    for (const a of item.also || []) if (!texts(a, 1) || a.length !== n) bad('другой верный набор (also) должен закрывать все пропуски');
  }
  if (t === 'output') {
    if (!text(item.code)) bad('нет кода');
    if (![].concat(item.answer ?? []).length || ![].concat(item.answer).every((a) => normOut(a) !== '')) bad('нет ответа (answer): что покажет код');
  }
  if (t === 'write') {
    if (!texts(item.accept, 1)) bad('нет ни одного верного ответа (accept)');
    else for (const r of item.reject || []) if (accepted(item, r)) bad(`пример неверного ответа «${r}» проходит проверку: он отличается от верного только записью`);
  }
  if (t === 'indent') {
    const lines = String(item.code || '').split('\n');
    if (lines.length < 3) bad('нужен код не короче трёх строк с верными отступами (code)');
    else if (lines.some((l) => l.match(/^ */)[0].length % INDENT || /^\s*\t/.test(l))) bad(`отступ в коде должен быть кратен ${INDENT} пробелам`);
    else if (!lines.some((l) => indentOf(l) > 0)) bad('в коде нет ни одной вложенной строки: сдвигать нечего');
  }
  if (t === 'stage') {
    if (!text(item.stage?.html)) bad('нет сцены (stage.html)');
    if (!Array.isArray(item.controls) || !item.controls.length || !item.controls.every((c) => text(c.prop) && text(c.target) && texts(c.options, 2) && uniq(c.options))) bad('у каждой ручки (controls) нужны target, prop и не меньше двух разных значений (options)');
    else if (!Array.isArray(item.accept) || !item.accept.length || !item.accept.every((row) => Array.isArray(row) && row.length === item.controls.length && row.every((v, i) => item.controls[i].options.includes(v)))) bad('верный ответ (accept) должен давать значение каждой ручке из её вариантов');
  }
  return out;
}

// Верный вариант заметно длиннее остальных: такой вопрос угадывают по длине, не зная темы (SPEC.md 7.22).
// Порог рабочий, из исследований взято только правило «варианты примерно одной длины»:
// верный длиннее самого длинного неверного в полтора раза и больше и не меньше чем на 12 знаков
export function lengthCue(item) {
  if (item.type !== 'choice' || !Array.isArray(item.options) || item.options.length < 3) return false;
  const size = item.options.map((o) => String(o).length), right = size[item.correct];
  const rest = Math.max(...size.filter((_, i) => i !== item.correct));
  return right >= rest * 1.5 && right - rest >= 12;
}

const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'source', 'area', 'base', 'col', 'embed', 'track', 'wbr']);
// Отступ курса: два пробела на уровень вложенности
export const INDENT = 2;
export const indentOf = (line) => line.match(/^ */)[0].length / INDENT;
// Уровни вложенности по строкам кода: строка, которая начинается с закрывающего тега, стоит на уровне своего открывающего
// alias: словарь учебной записи (русское слово → настоящий тег): по нему видно, что <картинка> одиночный тег
export function depthsOf(code, alias = {}) {
  let depth = 0;
  return String(code).split('\n').map((line) => {
    const tags = [...line.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Zа-яА-ЯёЁ][\wа-яА-ЯёЁ-]*)[^<>]*?(\/?)>/g)].filter((m) => m[2]);
    const level = depth - (line.trim().startsWith('</') ? 1 : 0);
    for (const m of tags) { if (m[1]) depth--; else if (!VOID.has(String(alias[m[2]] || m[2]).toLowerCase()) && !m[3]) depth++; }
    return Math.max(0, level);
  });
}
// Все парные теги закрыты и в правильном порядке (учим закрывать всё, хотя браузер прощает <p> и <li>)
export function htmlBalanced(src) {
  const stack = [];
  // имя тега: латиница, а в учебной записи первого урока русские слова (<заголовок>)
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Zа-яА-ЯёЁ][\wа-яА-ЯёЁ-]*)\s*>|<([a-zA-Zа-яА-ЯёЁ][\wа-яА-ЯёЁ-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  for (let m; (m = re.exec(src));) {
    if (m[1]) { if (stack.pop() !== m[1].toLowerCase()) return false; } else if (m[2] && !VOID.has(m[2].toLowerCase()) && !/\/\s*$/.test(m[3])) stack.push(m[2].toLowerCase());
  }
  return !stack.length;
}

const parses = (code, lang) => {
  if (lang === 'html') return htmlBalanced(code);
  if (lang === 'js') { try { parse(code, { ecmaVersion: 'latest', sourceType: 'module', allowAwaitOutsideFunction: true }); return true; } catch { return false; } }
  return true; // язык без разбора (css, команды терминала): проверяется только устройство упражнения
};

// Доказательство ответа: автор мог ошибиться, поэтому верный ответ проверяет машина.
//   run(code) → строки консоли: запуск в песочнице (engine/sandbox), передаётся снаружи, чтобы этот файл не запускал процессы сам
export function prove(item, { run, alias } = {}) {
  const out = [];
  const join = (lines) => lines.join(item.inline ? ' ' : '\n');
  const whole = (code) => (item.before || '') + (item.inline ? ' ' : '\n') + code + (item.inline ? ' ' : '\n') + (item.after || ''); // вместе с кодом вокруг
  if (item.type === 'order') for (const l of rights(item)) if (!parses(whole(join(l)), item.lang)) out.push(`собранный верный ответ не разбирается как ${item.lang}: ${join(l).slice(0, 80)}`);
  if (item.type === 'gaps') for (const f of rights(item)) {
    let i = 0;
    const code = String(item.code).replaceAll(GAP, () => f[i++]);
    if (!parses(code, item.lang)) out.push(`код с верными плашками не разбирается как ${item.lang}`);
  }
  if (item.type === 'write') for (const a of item.accept) if (!parses(whole(a), item.lang)) out.push(`верный ответ «${a.slice(0, 60)}» не разбирается как ${item.lang}`);
  if (item.type === 'indent' && item.lang === 'html') {
    if (!htmlBalanced(item.code)) out.push('в коде не закрыт тег или теги закрыты не по порядку');
    else if (item.code.split('\n').map(indentOf).join() !== depthsOf(item.code, alias).join()) out.push(`отступы в коде не совпадают с вложенностью: должны быть уровни ${depthsOf(item.code).join(', ')}`);
  }
  if (item.type === 'bug' && item.lang === 'html' && htmlBalanced(item.code) && item.broken !== 'meaning') out.push('в коде «с ошибкой» все теги закрыты верно: если ошибка в смысле, а не в тегах, укажите "broken": "meaning"');
  if (item.type === 'output' && item.lang === 'js' && run) {
    const got = normOut(run(item.code).join('\n'));
    if (![].concat(item.answer).map(normOut).includes(got)) out.push(`код на самом деле покажет «${got.replace(/\n/g, ' ⏎ ').slice(0, 120)}», а в ответе «${[].concat(item.answer)[0]}»`);
  }
  return out;
}
