// Проект урока: разбор файлов на части. В файле проекта печатаемый кусок стоит между строками-метками «▸ 1» и «◂» (в комментарии
// языка файла), остальное готово заранее. Поэтому файл с метками это настоящий рабочий код, и его можно открыть и проверить как есть.
const OPEN = /^\s*(?:\/\/|\/\*|<!--|#)\s*▸\s*(\d+)\s*(?:\*\/|-->)?\s*$/, CLOSE = /^\s*(?:\/\/|\/\*|<!--|#)\s*◂\s*(?:\*\/|-->)?\s*$/;

// текст файла → [{ text }] готовое и [{ step, text }] печатаемое, по порядку
export function parse(text) {
  const out = [];
  let cur = { lines: [] };
  const push = () => { if (cur.lines.length || cur.step) out.push({ ...(cur.step ? { step: cur.step } : {}), text: cur.lines.join('\n') }); };
  for (const line of String(text).replace(/\r/g, '').split('\n')) {
    const m = line.match(OPEN);
    if (m) { if (cur.step) throw new Error(`шаг ${cur.step} не закрыт`); push(); cur = { step: Number(m[1]), lines: [] }; }
    else if (CLOSE.test(line)) { if (!cur.step) throw new Error('◂ без ▸'); push(); cur = { lines: [] }; }
    else cur.lines.push(line);
  }
  if (cur.step) throw new Error(`шаг ${cur.step} не закрыт`);
  push();
  return out;
}

// файлы проекта, в которых собраны шаги до done включительно (меток в них нет)
export const assemble = (parsed, done) => Object.fromEntries(Object.entries(parsed).map(([name, parts]) => [name, parts.filter((p) => !p.step || p.step <= done).map((p) => p.text).join('\n')]));

// что нужно набрать: отступы и пустые строки не печатают
export const wanted = (code) => String(code).split('\n').map((l) => l.trim()).filter(Boolean).join('\n');

// Следующий знак: 'ok' — принят, 'bad' — ошибка, 'ru' — русская раскладка, '' — не считается (пробел и лишний Enter в начале строки:
// пустые строки образца не печатают). «е» годится за «ё». Телефон сам меняет кавычки на «умные»: там, где в коде обычная кавычка, это не ошибка
export function judge(want, at, ch) {
  const need = want[at];
  const c = need === '"' && '“”„«»'.includes(ch) ? '"' : need === "'" && '‘’‚'.includes(ch) ? "'" : (need === 'ё' && ch === 'е') || (need === 'Ё' && ch === 'Е') ? need : ch;
  if (c === need) return 'ok';
  if (/\s/.test(c) && (at === 0 || want[at - 1] === '\n')) return '';
  return /[А-Яа-яЁё]/.test(c) && !/[А-Яа-яЁё]/.test(need || '') ? 'ru' : 'bad';
}

// Что ученик сейчас добавил в поле. good: принятое, v: что в поле, data: что пришло с нажатием. Курсор ушёл из конца (Ctrl+A,
// пробел телефона пальцем) — знак всё равно берём; телефон переделал текст сам («два пробела» → «. ») — правку отбрасываем (02.01)
export const added = (good, v, data) => (v.startsWith(good) ? v.slice(good.length) : data?.length === 1 ? data : '');

// в коде русская буква, а нажата не русская: вся строка ждёт другую раскладку («е» и «e» на вид одинаковы)
export const needsRussian = (need, ch) => /[А-Яа-яЁё]/.test(need || '') && !/[А-Яа-яЁё\s]/.test(ch);

// Имена из кода внутри пояснения («Функция say уже готова», «у соседей order 0»): они есть в файлах проекта. html: фраза после codeInText
const BRAND = /^(?:Git|GitHub|React|NestJS|TypeScript|JSON|HTML|CSS|VIP|QR)$/;
export const nameSet = (texts) => new Set(texts.join('\n').match(/[A-Za-z_$][\w$-]*/g));
export const markNames = (html, names, paint) => html.split(/(<code>.*?<\/code>)/s).map((t, i) => (i % 2 ? t : t.replace(/&#?\w+;|[A-Za-z_$][\w$]*(?:-[\w$]+)*/g, (w) => (names.has(w) && !BRAND.test(w) ? paint(w) : w)))).join('');

// У рамки проекта нет адреса сайта, поэтому нет и localStorage, а fetch соседнего файла запрещён. Даём то и другое: хранилище
// в памяти и файлы проекта. Скачанный проект работает с настоящими
export const shim = (files) => `<script>(function(){var F=${JSON.stringify(files).replace(/</g, '\\u003c')},d={},f=window.fetch;
try{localStorage.length}catch(e){Object.defineProperty(window,'localStorage',{value:{getItem:function(k){return Object.hasOwn(d,k)?d[k]:null},setItem:function(k,v){d[k]=String(v)},removeItem:function(k){delete d[k]},clear:function(){d={}},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}}})}
window.fetch=function(u,o){var n=String(u).replace(/^\\.\\//,'');return Object.hasOwn(F,n)?new Promise(function(r){setTimeout(function(){r(new Response(F[n],{headers:{'Content-Type':'application/json'}}))},300)}):f.call(window,u,o)}})();<\/script>`;

// адрес файла проекта на сайте: имя с точкой в начале (.dockerignore) серверы не отдают, сборка кладёт его как dot.dockerignore
// что показывает проект: записанные ответы (сервер, Git, тесты), собранный сайтом код (TypeScript, React) или свои же файлы. Одно правило для
// страницы и сборки: 02.01 тесты React (#2 по выбору) ждали run.json, которого сборка для записанных не делает
export const sourceOf = ({ files, commands, shell }) => (files.includes('requests.http') || commands || shell ? 'answers.json' : files.includes('src/main.tsx') || files.includes('src/main.ts') ? 'run.json' : '');
export const urlOf = (f) => f.replace(/(^|\/)\.(?=[^/]+$)/, '$1dot.');
