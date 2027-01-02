// Проверка практики React в браузере ученика (или саппорта). Серверная часть: server/services/react-check.js (prepare).
//   const p = await fetch(…).then((r) => r.json());            // ответ prepare: { spec, js, css, public, errors }
//   const r = await checkReact({ files: p, spec: p.spec, mount }); // → { steps, done, total, first, notes }, как у practice.grade
// mount — элемент, куда вставить живую страницу ученика: после проверки она открыта с начала и ею можно пользоваться.
// Код выполняется в <iframe sandbox> без allow-same-origin и без сети (правила в CSP): нет доступа к сайту, входу и кабинету.
// Предел: результат считает браузер, в котором открыта страница, и умелый ученик может его подделать; решает саппорт, у которого
// проверка запускается заново. Бесконечный цикл останавливает __tick (сервер вставляет его в циклы и функции), но не тяжёлую
// встроенную операцию (огромный массив, регулярное выражение): она может задержать страницу.
const FRAME = '/app/react-frame.js';
const LIBS = { core: '/app/vendor/react/core.js', router: '/app/vendor/react/router.js', redux: '/app/vendor/react/redux.js', query: '/app/vendor/react/query.js' };
const LIMIT = 20_000; // на весь сценарий

const texts = new Map();
const text = (url) => {
  if (!texts.has(url)) texts.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`Не загрузился ${url}`); return r.text(); }).catch((e) => { texts.delete(url); throw e; }));
  return texts.get(url);
};
const inline = (code) => `<script>${code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')}\n</script>`;
const json = (x) => JSON.stringify(x).replace(/</g, '\\u003c');
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'";

// Страница ученика по частям: настройки рамки, модули ученика и сценарий — одинаково для браузера и песочницы сервера
export function programOf({ files, spec, live = false }) {
  const entry = Object.keys(files.js).find((k) => k.toLowerCase() === spec.entry.toLowerCase()) || spec.entry;
  const C = { live, entry, css: files.css, public: files.public, names: Object.keys(files.js), spec: { want: spec.want, console: !!spec.console } };
  // сценарий: действие — функция, проверка — функция с ответом; имена помощников видны только сценарию
  const op = ([k, x, strict]) => (k === 'd' ? `["d", () => { ${x}; }]` : k === 'c' ? `["c", () => (${x})${strict ? ', 1' : ''}]` : json(strict ? [k, x, strict] : [k, x]));
  return { C, scripts: [
    ...Object.entries(files.js).map(([name, code]) => ({ name, code: `__def(${json(name)}, function (require, module, exports, location, history) {${code}\n});\n//# sourceURL=${name}` })),
    { name: 'сценарий', code: `__go(({ __expect, __first, __see, __count, __value, __style, __seen, __nolog, __nowarn, __ok, __slow, __mod, __same, __starts, __has }, history, location) => {\n${live ? '' : spec.helpers}\nreturn [${live ? '' : spec.ops.map(op).join(',\n')}];\n});` },
  ] };
}
function pageOf({ files, spec, lib, id, at = 0, state = null, live = false }) {
  const { C, scripts } = programOf({ files, spec, live });
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(spec.title)}</title></head><body>${spec.body}`
    + inline(`window.__C = ${json({ ...C, id, at, state })};`) + lib.map(inline).join('') + scripts.map((s) => inline(s.code)).join('') + '</body></html>';
}

// Живая страница без проверки (проект урока, web/project/project.js). read — как взять текст файла: по сети или с диска
export async function livePage({ files, title, body, entry }, read = text) {
  const all = Object.values(files.js).join('\n'), libs = ['core', ...(/react-router/.test(all) ? ['router'] : []), ...(/redux/.test(all) ? ['redux'] : []), ...(/tanstack/.test(all) ? ['query'] : [])];
  const lib = await Promise.all([FRAME, ...libs.map((k) => LIBS[k])].map(read));
  return pageOf({ files, spec: { title, body, entry, want: {}, ops: [], helpers: '' }, lib, id: '', live: true });
}

// Ошибка браузера или React → что проверить; исходный текст в скобках, как в консоли
function explain(e) {
  let m, why = null;
  if (/^(Бесконечный цикл|Библиотеки «|Файл )/.test(e)) return /^Беск/.test(e) ? e + '. Проверьте условие while и for.' : e + '.';
  if (/Element type is invalid|type is invalid/.test(e)) why = 'Компонент не найден: проверьте export default function App() и то, что имена в import и export совпадают';
  else if ((m = e.match(/^(\S+) is not defined/))) why = `«${m[1]}» не объявлено: проверьте имя (большие и маленькие буквы) и import`;
  else if ((m = e.match(/Cannot read propert(?:y|ies) of (undefined|null)(?: \(reading '(.+?)'\))?/))) why = `Код берёт ${m[2] ? '«.' + m[2] + '»' : 'свойство'} у ${m[1]}: значения ещё нет, проверьте его перед использованием`;
  else if ((m = e.match(/^(\S+) is not a function/))) why = `«${m[1]}» не функция: проверьте имя, import и то, что передаёте в props`;
  else if (/Too many re-renders/.test(e)) why = 'Компонент перерисовывается без конца: состояние меняется прямо при показе. В onClick нужна функция: onClick={() => …}';
  else if (/Objects are not valid as a React child/.test(e)) why = 'В разметку попал объект целиком: выведите его поле, например {item.title}';
  else if (/Rendered (more|fewer) hooks|Invalid hook call/.test(e)) why = 'Хуки вызываются только в начале компонента, до любых if и return';
  else if (/Assignment to constant variable/.test(e)) why = 'Значение const нельзя заменить';
  else if ((m = e.match(/Identifier '(.+?)' has already been declared/))) why = `«${m[1]}» объявлено дважды: оставьте одно объявление`;
  else if (/Maximum call stack/.test(e)) why = 'Функция вызывает сама себя без конца';
  return why ? `${why} (браузер: ${e.split(/\n|\.\s/)[0].slice(0, 200)}).` : `Ошибка в коде: ${e.split('\n')[0].slice(0, 300)}`;
}

export function verdict(spec, st, reached, late) {
  const fails = st.fails, checked = spec.steps.filter((s) => s.checked);
  // шаг закончен, когда пройдена его последняя операция
  const lastOf = {};
  let cur = [];
  spec.ops.forEach((o, i) => { if (o[0] === 's') cur = o[1]; if (o[0] === 'l') lastOf[o[1]] = i; else for (const n of cur) lastOf[n] = i; });
  if (late) for (const s of checked) if ((lastOf[s.n] ?? 0) >= reached) (fails[s.n] ||= []).push({ want: s.see || s.what, mine: 'проверка не успела закончиться' });
  const bad = (n) => !!fails[n];
  const steps = spec.steps.map((s) => {
    if (!s.checked) return { n: s.n, title: s.title, state: 'skip' };
    if (!bad(s.n)) return { n: s.n, title: s.title, state: 'ok' };
    const wait = (s.after || []).filter(bad); // без этих шагов проверить нельзя
    return wait.length ? { n: s.n, title: s.title, state: 'skip', after: wait } : { n: s.n, title: s.title, state: 'bad' };
  });
  const done = steps.filter((s) => s.state === 'ok').length, fb = steps.find((s) => s.state === 'bad');
  let first = null;
  if (fb) {
    const s = spec.steps.find((x) => x.n === fb.n), f = fails[fb.n].filter((x, _, all) => x.act === all[0].act); // до следующего нажатия: «должно быть» до и после него вместе спорят (02.01)
    const uniq = (list) => [...new Set(list.filter(Boolean))].slice(0, 4);
    first = { n: s.n, title: s.title, what: s.what, labels: [], expected: uniq(f.map((x) => x.want)), mine: uniq(f.map((x) => x.mine)), more: { how: s.how, hint: s.hint, see: s.see } };
  }
  const notes = [];
  if ((late || st.loop) && !st.errors.some((e) => /^Бесконечный/.test(e))) notes.push(st.loop ? 'Код работал слишком долго: похоже на бесконечный цикл или эффект без массива зависимостей.' : 'Проверка не успела закончиться за отведённое время: запустите её ещё раз, закрыв лишние вкладки.');
  if (fb && st.errors.length) notes.push(explain(st.errors[0]));
  notes.push(...st.notes, 'Типы здесь не проверяются. Запустите у себя «npm run check»: должно быть 0 ошибок.');
  return { steps, done, total: checked.length, first, notes };
}

// Код не запустится: показываем, где ошибка
export const broken = ({ errors }, spec) => ({
  steps: spec.steps.map((s) => ({ n: s.n, title: s.title, state: s.checked ? 'bad' : 'skip' })), done: 0, total: spec.steps.filter((s) => s.checked).length, first: null,
  notes: errors.map((e) => (e.file ? `${e.file}${e.line ? `, строка ${e.line}` : ''}: ` : '') + e.text),
  ...(errors.some((e) => e.file) ? {} : { empty: true }), // ошибка в коде ученика — работа есть: её принимают, иначе вопрос саппорту придёт без кода
});

// Что-то не засчитано, а нужный файл не прислан: просим файл, оценка не ставится (02.01)
export const orLack = (r, files) => (files.lack && r.steps.some((s) => s.state === 'bad') ? broken({ errors: [{ file: '', text: files.lack }] }, files.spec) : r);

export async function checkReact({ files, spec, mount = null }) {
  if (mount) mount.replaceChildren();
  if (files.errors?.length) return broken(files, spec);
  const [frameCode, ...libs] = await Promise.all([text(FRAME), ...spec.libs.map((k) => text(LIBS[k]))]);
  const lib = [frameCode, ...libs];
  const open = (o) => {
    const el = document.createElement('iframe');
    el.setAttribute('sandbox', 'allow-scripts allow-forms');
    el.title = 'Страница ученика';
    el.style.cssText = mount ? 'width:100%;height:100%;border:0;background:#fff' : 'position:fixed;left:0;top:0;width:1024px;height:768px;border:0;opacity:0;z-index:-1';
    if (!o.live) { el.style.pointerEvents = 'none'; el.tabIndex = -1; } // пока идёт сценарий, мышью не мешаем
    el.srcdoc = pageOf({ files, spec, lib, ...o });
    if (mount) mount.replaceChildren(el); else document.body.append(el);
    return el;
  };
  const id = Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join('');
  let frame, last = { at: 0, state: { fails: {}, notes: [], errors: [] } };
  const result = await new Promise((resolve) => {
    let timer;
    const next = (o) => { frame?.remove(); frame = open({ id, ...o }); };
    const end = (late) => { clearTimeout(timer); removeEventListener('message', hear); resolve(orLack(verdict(spec, last.state, last.at, late), files)); };
    const hear = (e) => {
      if (e.source !== frame?.contentWindow || e.data?.mlReact !== id) return;
      last = { at: e.data.at, state: e.data.state };
      if (e.data.t === 'reload') next({ at: e.data.at, state: e.data.state });
      if (e.data.t === 'done') end(false);
    };
    addEventListener('message', hear);
    // вкладку убрали на фон: браузер замедляет таймеры, даём время ещё раз
    let more = 2;
    const tooLong = () => { if (document.hidden && more-- > 0) timer = setTimeout(tooLong, LIMIT); else end(true); };
    timer = setTimeout(tooLong, LIMIT);
    next({});
  });
  frame.remove();
  if (mount) open({ id: '', live: true });
  return result;
}
