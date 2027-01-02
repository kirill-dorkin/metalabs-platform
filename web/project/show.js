// Показать проект после шага n в рамке и подвести к тому, что этот шаг изменил. Нужно странице проекта (project.js) и слайду урока
// (course/engine/engine.js). Вынесено из project.js 02.01
import { showDoc } from '/app/page-doc.js';
import { pageAfter } from '/project/page.js';

// pj: проект из page.js, steps: его шаги с полем file, before: что вставить перед страницей. → show(рамка, n) → новая рамка
export function shower(pj, steps, before = '') {
  const shots = {}; // снимок страницы после шага n
  let showing = 0, view = null;
  addEventListener('message', (e) => { if (view && e.source === view.contentWindow && Array.isArray(e.data?.mlShot)) shots[showing] = e.data.mlShot; });
  return async (frame, n) => {
    const page = await pageAfter(pj, n), sel = n ? await spot(pj, steps, n, page) : '';
    if (!frame.isConnected) return null; // пока собирали, экран сменился
    // рамка загружается заново с верха, а новое бывает ниже её края: подводим к нему (02.01)
    const words = n ? [...steps[n - 1].try.matchAll(/«([^»]+)»/g)].map((m) => m[1]) : [], json = (x) => JSON.stringify(x).replace(/</g, '\\u003c');
    // элемент по месту в разметке (at) ищем до скриптов страницы: они её перестраивают
    const go = `<script>{ const at = ${sel ? `document.querySelector(${json(sel)})` : 'null'}; addEventListener('load', () => (${look})(at, ${json({ see: (n && steps[n - 1].see) || (sel && /\.css$/.test(steps[n - 1].file) ? sel : ''), words, old: shots[n - 1] || null })})); }<\/script>`;
    showing = n;
    return (view = showDoc(frame, before + page + go));
  };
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
// что изменил шаг n: у стиля элемент его правила, у разметки новый элемент. Скрипты: скажет сама страница (look)
async function spot(pj, steps, n, page) {
  const { file } = steps[n - 1], text = pj.parsed[file].find((p) => p.step === n)?.text || '';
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
