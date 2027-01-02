// Подсказки ученику по коду — по-русски и с объяснением «почему».
// hintsFor(file, text) → [{ line, col, end, level: 'error' | 'warn' | 'info', msg }] (line и col — с нуля).
// Комментарии (в них ТЗ) и содержимое строк не проверяются: правила смотрят только на код ученика.
'use strict';
const vm = require('vm');

// комментарии → пробелы, содержимое строк (если strings) → «_»; позиции и переводы строк сохраняются
function blank(text, kind, strings) {
  const out = text.split('');
  const wipe = (a, b) => { for (let i = a; i < b; i++) if (out[i] !== '\n') out[i] = ' '; };
  const n = text.length;
  for (let i = 0; i < n;) {
    if (kind === 'html' && text.startsWith('<!--', i)) { const e = text.indexOf('-->', i); const j = e < 0 ? n : e + 3; wipe(i, j); i = j; continue; }
    if (kind !== 'html' && text.startsWith('/*', i)) { const e = text.indexOf('*/', i + 2); const j = e < 0 ? n : e + 2; wipe(i, j); i = j; continue; }
    if (kind === 'js' && text.startsWith('//', i)) { const e = text.indexOf('\n', i); const j = e < 0 ? n : e; wipe(i, j); i = j; continue; }
    if (strings && kind !== 'html' && (text[i] === '"' || text[i] === "'" || text[i] === '`')) {
      const q = text[i]; let j = i + 1;
      while (j < n && text[j] !== q && !(text[j] === '\n' && q !== '`')) j += text[j] === '\\' ? 2 : 1;
      for (let k = i + 1; k < Math.min(j, n); k++) if (out[k] !== '\n') out[k] = '_'; // строка → «___»: не путать её текст с кодом
      i = j + 1; continue;
    }
    i++;
  }
  return out.join('');
}

const add = (list, line, col, end, level, msg) => list.push({ line, col, end: Math.max(end, col + 1), level, msg });

// общее для всех файлов: пробел в конце строки, две пустые строки подряд между строками кода
function common(raw, code, list) {
  const lines = raw.split('\n'), codeLines = code.split('\n');
  lines.forEach((l, i) => {
    const t = l.replace(/\r$/, '');
    const m = /[ \t]+$/.exec(t);
    if (m && t.trim()) add(list, i, m.index, t.length, 'info', 'Лишний пробел в конце строки. Его не видно, но он попадает в файл — уберите.');
  });
  const isCode = (i) => codeLines[i] !== undefined && codeLines[i].trim() !== '';
  for (let i = 1; i < lines.length - 1; i++) {
    if (lines[i].trim() || lines[i + 1] === undefined || lines[i + 1].trim()) continue;
    if (lines[i - 1].trim() && isCode(i - 1)) {
      let j = i; while (j < lines.length && !lines[j].trim()) j++;
      if (j - i >= 2 && isCode(j)) add(list, i + 1, 0, 1, 'info', 'Две пустые строки подряд. Чтобы отделить части кода, хватит одной.');
    }
  }
}

// ── JavaScript
const JS_ERR = [
  [/Unexpected identifier '?(\w*)'?/, (m) => `Непонятное слово${m[1] ? ' «' + m[1] + '»' : ''} здесь: скорее всего, перед ним пропущена запятая, точка, + или =.`],
  [/missing \) after argument list/, () => 'Не закрыта скобка ) у вызова — или внутри скобок пропущена запятая между значениями.'],
  [/Unexpected end of input/, () => 'Код оборвался: не закрыта скобка } или ). Посчитайте пары скобок.'],
  [/Unexpected token '?\}'?/, () => 'Лишняя } — или выше не закрыта ( или [. Проверьте пары скобок.'],
  [/Unexpected token '?\)'?/, () => 'Лишняя ) — проверьте, что каждая ( закрыта один раз.'],
  [/Unexpected token '?='?/, () => 'Знак = здесь не на месте. Внутри объекта между ключом и значением — двоеточие: { name: "Чай" }.'],
  [/Invalid or unexpected token/, () => 'Незакрытая кавычка или странный символ. Строку открыли " — закройте той же кавычкой.'],
  [/Unexpected string/, () => 'Строка стоит не на месте: перед ней пропущен + или запятая.'],
  [/Unexpected number/, () => 'Число стоит не на месте: перед ним пропущен знак (+, =) или запятая.'],
  [/Identifier '(\w+)' has already been declared/, (m) => `Переменная ${m[1]} уже объявлена выше. Второй раз const/let не нужен — просто ${m[1]} = …`],
  [/Missing initializer in const declaration/, () => 'У const сразу нужно значение: const name = "Айдай". Если значение будет потом — let.'],
  [/Unexpected token '?else'?/, () => 'else без своего if: между } и else не должно быть других команд.'],
];
function jsSyntax(raw, list) {
  try { new vm.Script(raw, { filename: 'f.js' }); return; } catch (e) {
    if (!(e instanceof SyntaxError) && e.name !== 'SyntaxError') return;
    if (/import|export|await|module/.test(e.message)) return; // модули и await — с урока 21–22, их проверяет сам VS Code
    const at = /f\.js:(\d+)/.exec(String(e.stack || '')), line = at ? Number(at[1]) - 1 : 0;
    const known = JS_ERR.find(([re]) => re.test(e.message));
    const len = (raw.split('\n')[line] || '').length;
    add(list, line, 0, len || 1, 'error', (known ? known[1](known[0].exec(e.message)) : 'Ошибка в записи: ' + e.message) + ' Пока она есть, файл не запустится целиком.');
  }
}
function jsRules(raw, list) {
  const code = blank(raw, 'js', true), lines = code.split('\n');
  lines.forEach((l, i) => {
    let m;
    if ((m = /\bvar\s+\w/.exec(l))) add(list, i, m.index, m.index + 3, 'warn', 'var в курсе не используем: const — если значение не меняется, let — если меняется.');
    if ((m = /^\s*(const|let)\s+([A-Za-z_$А-яЁё][\w$А-яЁё]*)\s+(?![=;,]|of\b|in\b)(\S)/.exec(l))) add(list, i, m.index + m[0].length - 1, l.length, 'error', `Пропущен = : ${m[1]} ${m[2]} = значение. Без = JavaScript не понимает, что положить в переменную.`);
    if ((m = /^\s*const\s+[A-Za-z_$][\w$]*\s*;/.exec(l))) add(list, i, 0, l.length, 'error', 'const без значения нельзя. Пишите const name = значение, а если значение появится позже — let.');
    if ((m = /\bif\s*\(([^()]*[^=!<>])=(?!=)[^=]/.exec(l))) add(list, i, m.index, m.index + m[0].length, 'error', 'Внутри if одно = — это присваивание, а не сравнение. Сравнивают через ===.');
    else if ((m = /[^=!<>]==(?!=)|!=(?!=)/.exec(l))) add(list, i, m.index + 1, m.index + 3, 'info', '== сравнивает «примерно» и само меняет типы ("5" == 5 — true). В курсе пишем строго: === и !==.');
    if ((m = /\b(consol|cosole|conslole|consloe)\.log\b/.exec(l))) add(list, i, m.index, m.index + m[1].length, 'error', `Опечатка: ${m[1]} — правильно console.`);
    if ((m = /\bconsole\.(Log|lob|lgo|loh)\b/.exec(l)) || (m = /\bConsole\.log\b/.exec(l))) add(list, i, m.index, m.index + m[0].length, 'error', 'Опечатка: правильно console.log — всё маленькими буквами.');
    if ((m = /\b(console\.log|[a-z]\w*)\s+\(/.exec(l)) && !/\b(if|for|while|switch|return|function|catch|typeof|of|in|await|async)\s+\($/.test(l.slice(0, m.index + m[0].length)) && !/=>\s*$|\b(function|if|for|while|switch|catch)\b/.test(l.slice(0, m.index + m[1].length))) add(list, i, m.index + m[1].length, m.index + m[0].length - 1, 'info', `Между ${m[1]} и ( пробел не нужен: ${m[1]}(…).`);
    if ((m = /\{\s*[A-Za-z_$][\w$]*\s*=\s*[^=>]/.exec(l)) && !/=>\s*\{|\)\s*\{|\b(if|for|while|else|try|function)\b|^\s*(const|let)\s*\{/.test(l.slice(0, m.index + 1))) add(list, i, m.index, m.index + m[0].length, 'error', 'Внутри объекта между ключом и значением — двоеточие, не =: { name: "Латте" }.');
    if ((m = /(?<=\S) {2,}(?=\S)/.exec(l))) add(list, i, m.index, m.index + m[0].length, 'info', 'Два пробела подряд. Между словами хватит одного.');
    if ((m = /^\s*(const|let)\s+\w+=|^\s*(const|let)\s+\w+\s*=(?=[^\s=])/.exec(l))) add(list, i, 0, l.length, 'info', 'Вокруг = ставят по пробелу: const name = "Айдай" — так читается легче.');
  });
  common(raw, blank(raw, 'js', false), list);
  jsSyntax(raw, list);
}

// ── HTML
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const OPTIONAL = new Set(['li', 'p', 'option', 'tr', 'td', 'th', 'dt', 'dd', 'thead', 'tbody', 'html', 'head', 'body', 'colgroup']);
const TAG_TYPO = { lable: 'label', labal: 'label', buton: 'button', butto: 'button', bottun: 'button', imput: 'input', inpt: 'input', scirpt: 'script', dvi: 'div', heder: 'header', hedaer: 'header', fotter: 'footer', footor: 'footer', titel: 'title', sectoin: 'section', secton: 'section', fomr: 'form', from: 'form', selcet: 'select', optoin: 'option', textare: 'textarea', spna: 'span', ancor: 'a', image: 'img', heading: 'h1' };
const pos = (text, idx) => { const before = text.slice(0, idx); const line = before.split('\n').length - 1; return { line, col: idx - before.lastIndexOf('\n') - 1 }; };
function htmlRules(raw, list) {
  const code = blank(raw, 'html', false);
  const at = (idx, len, level, msg) => { const p = pos(code, idx); add(list, p.line, p.col, p.col + len, level, msg); };
  const stack = [];
  const ids = new Set([...code.matchAll(/\sid\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]));
  const inForm = /<form\b/i.test(code) && !/<script\b/i.test(code); // форму с <script> читает JS по id — name не обязателен
  // содержимое <script> и <style> — не HTML
  const body = code.replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2>)/gi, (all, a, t, inner, b) => a + inner.replace(/[^\n]/g, ' ') + b);
  for (const m of body.matchAll(/<(\/?)([A-Za-z][\w-]*)([^<>]*?)(\/?)>/g)) {
    const [whole, close, name0, attrs] = m, name = name0.toLowerCase(), i = m.index;
    if (TAG_TYPO[name]) at(i, whole.length, 'error', `Нет тега <${name}> — наверное, <${TAG_TYPO[name]}>. Браузер не знает этот тег и покажет просто текст.`);
    if (name0 !== name) at(i, name0.length + 1 + close.length, 'info', `Теги пишут маленькими буквами: <${close}${name}>.`);
    if (close) {
      if (VOID.has(name)) { at(i, whole.length, 'error', `У <${name}> нет закрывающего тега — он одиночный. Уберите </${name}>.`); continue; }
      const k = stack.map((s) => s.name).lastIndexOf(name);
      if (k < 0) { at(i, whole.length, 'error', `Закрывающий </${name}> без открывающего <${name}>. Лишний — или выше опечатка в названии тега.`); continue; }
      for (const s of stack.splice(k)) if (s.name !== name && !OPTIONAL.has(s.name)) at(s.i, s.len, 'error', `Тег <${s.name}> не закрыт: перед </${name}> нужен </${s.name}>.`);
      continue;
    }
    // атрибуты
    let a;
    const plain = attrs.replace(/"[^"]*"|'[^']*'/g, (q) => q[0] + '_'.repeat(q.length - 2) + q[0]); // значения в кавычках не трогаем
    if ((a = /\s[\w-]+(\s+=\s*|=\s+)["']/.exec(attrs))) at(i + 1 + name0.length + a.index + 1, a[0].length - 1, 'warn', 'Вокруг = в атрибуте пробелы не нужны: class="card". С пробелами легко ошибиться, и так не пишут.');
    if ((a = /\s([\w-]+)=([^\s"'>][^\s>]*)/.exec(plain))) at(i + 1 + name0.length + a.index + 1, a[0].length - 1, 'warn', `Значение атрибута берут в кавычки: ${a[1]}="${a[2]}". Без кавычек ломается, как только в значении появится пробел.`);
    if (name === 'img' && !/\salt\s*=/.test(attrs)) at(i, whole.length, 'info', 'У картинки нет alt — текста для тех, кто её не видит (и если она не загрузилась). Добавьте alt="что на картинке".');
    if (inForm && /^(input|select|textarea)$/.test(name) && !/\sname\s*=/.test(attrs) && !/type\s*=\s*["'](submit|button|reset)["']/.test(attrs)) at(i, whole.length, 'warn', `У поля нет name — без него значение не уйдёт на сервер. Добавьте name="…".`);
    if (name === 'label' && (a = /\sfor\s*=\s*["']([^"']*)["']/.exec(attrs)) && !ids.has(a[1])) at(i, whole.length, 'warn', `Подпись for="${a[1]}" не нашла поле с id="${a[1]}" — клик по подписи не поставит курсор. for = id поля, а не name.`);
    if (!VOID.has(name) && !m[4]) stack.push({ name, i, len: whole.length });
  }
  for (const s of stack) if (!OPTIONAL.has(s.name)) at(s.i, s.len, 'error', `Тег <${s.name}> открыт, но не закрыт. Нужен </${s.name}>.`);
  common(raw, code, list);
}

// ── CSS
const PROP_TYPO = { colour: 'color', collor: 'color', backround: 'background', bakground: 'background', 'backgroud-color': 'background-color', 'font-weigth': 'font-weight', 'font-wight': 'font-weight', widht: 'width', heigth: 'height', hight: 'height', margine: 'margin', paddin: 'padding', paading: 'padding', dispaly: 'display', dislpay: 'display', 'text-aling': 'text-align', 'align-item': 'align-items', 'justify-contents': 'justify-content', 'border-raduis': 'border-radius', 'font-szie': 'font-size' };
function cssRules(raw, list) {
  const code = blank(raw, 'css', true), lines = code.split('\n');
  let depth = 0;
  lines.forEach((l, i) => {
    let m;
    const inside = depth > 0;
    if (inside) {
      if ((m = /^\s*([a-z-]+)\s*=\s*/i.exec(l))) add(list, i, m.index, m.index + m[0].length, 'error', `В CSS между свойством и значением двоеточие, а не =: ${m[1]}: …;`);
      else if ((m = /^\s*([a-z-]+)\s+(?!\{)[^:{}]+;\s*$/i.exec(l)) && !/^\s*@/.test(l)) add(list, i, m.index, l.length, 'error', `Пропущено двоеточие: ${m[1]}: значение;`);
      if ((m = /^\s*([a-z-]+)\s*:/i.exec(l)) && PROP_TYPO[m[1].toLowerCase()]) add(list, i, l.indexOf(m[1]), l.indexOf(m[1]) + m[1].length, 'error', `Нет свойства ${m[1]} — наверное, ${PROP_TYPO[m[1].toLowerCase()]}. С опечаткой браузер молча пропускает правило.`);
      if ((m = /^\s*[a-z-]+\s*:[^;{}]*[^;{}\s]\s*$/i.exec(l))) {
        let j = i + 1; while (j < lines.length && !lines[j].trim()) j++;
        if (j < lines.length && /^\s*[a-z-]+\s*:/i.test(lines[j])) add(list, i, l.trimEnd().length - 1, l.trimEnd().length, 'error', 'Нет ; в конце. Без неё браузер склеит это и следующее свойство — и оба не сработают.');
      }
      if ((m = /^\s*[a-z-]+\s+:/i.exec(l))) add(list, i, m.index, m.index + m[0].length, 'info', 'Перед двоеточием пробел не нужен: color: red;');
      else if ((m = /^\s*[a-z-]+:(?=\S)/i.exec(l)) && !/:\/\//.test(l)) add(list, i, m.index, m.index + m[0].length, 'info', 'После двоеточия ставят пробел: color: red; — так читается легче.');
    }
    if ((m = /\b\d+(\.\d+)?\s+(px|rem|em|%|vh|vw|s|ms|deg|fr)\b/.exec(l)) && /:/.test(l)) add(list, i, m.index, m.index + m[0].length, 'error', `Число и единица пишутся слитно: ${m[0].replace(/\s+/, '')}. С пробелом браузер не поймёт значение.`);
    if ((m = /;\s*;/.exec(l))) add(list, i, m.index, m.index + m[0].length, 'info', 'Две ; подряд — одна лишняя.');
    for (const ch of l) { if (ch === '{') depth++; else if (ch === '}') depth--; }
    if (depth < 0) { add(list, i, 0, l.length, 'error', 'Лишняя } — у неё нет пары {.'); depth = 0; }
  });
  if (depth > 0) add(list, lines.length - 1, 0, 1, 'error', 'Не закрыта { — в конце файла не хватает }. Всё, что ниже открытой {, браузер считает её частью.');
  common(raw, code, list);
}

function hintsFor(file, text) {
  const list = [];
  const ext = String(file).toLowerCase().split('.').pop();
  if (ext === 'js') jsRules(text, list);
  else if (ext === 'html' || ext === 'htm') htmlRules(text, list);
  else if (ext === 'css') cssRules(text, list);
  return list.sort((a, b) => a.line - b.line || a.col - b.col);
}

// код задания «html13-1» (1 — вместе, 2 — сами, 3 — домашка); понимаем и старые «html13 вместе», «js11» → { track, n, part|null }
function parseKey(s) {
  const t = String(s || '').toLowerCase();
  const m = /(plus|htmlx|html|css|javascript|js|git|typescript|ts|react|node|nest)\s*[#/\-_ ]?\s*0?(\d{1,2})/.exec(t);
  if (!m) return null;
  let track = { css: 'html', javascript: 'js', typescript: 'ts' }[m[1]] || m[1];
  if (track === 'html' && Number(m[2]) > 13) track = 'htmlx'; // второй месяц HTML&CSS: на слайде «html14-1», урок лежит в htmlx (02.01)
  const rest = t.slice(m.index + m[0].length);
  const num = /^\s*[-–—_ ]?\s*([123])(?!\d)/.exec(rest);
  const part = num ? ['joint', 'solo', 'homework'][num[1] - 1] : /вмест|joint/.test(rest) ? 'joint' : /сам|solo/.test(rest) ? 'solo' : /дз|дом|home/.test(rest) ? 'homework' : null;
  return { track, n: Number(m[2]), part };
}

module.exports = { hintsFor, parseKey, blank };
