// Общий движок картинок цели (кабинет ученика, docs/UX.md §5ч и §5э): рисунок из 200 этапов — SVG в изометрии.
// Чистый модуль без DOM (работает и в тестах Node). Картинки: house.js (дом), car.js (машина), peak.js (вершина); список — goals.js.
// У детали два независимых свойства: этап, на котором она появляется, и место в очереди рисования (дальнее — раньше).

export const TOTAL = 200;

// ───────── проекция: x — вправо-вниз, y — влево-вниз, z — вверх; видны верх, левая грань (+y) и правая (+x)
const U = 20, ZS = 1.1;
export const P = (x, y, z = 0) => [(x - y) * U, (x + y) * U / 2 - z * U * ZS];
export const f = (n) => Math.round(n * 10) / 10;
const pts = (list) => list.map((p) => { const [a, b] = P(...p); return f(a) + ',' + f(b); }).join(' ');
// обводка цветом заливки закрывает волосяные щели между соседними гранями
export const poly = (list, fill, more = '') => `<polygon points="${pts(list)}" fill="${fill}" stroke="${fill}" stroke-width=".7" stroke-linejoin="round"${more}/>`;
export const line = (a, b, stroke, w = 1, more = '') => { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${more}/>`; };
export const dot = (p, r, fill, more = '') => { const [x, y] = P(...p); return `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}"${more}/>`; };
export const faceL = (x0, x1, y, z0, z1, fill, more) => poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], fill, more); // грань, обращённая к нам слева (плоскость y)
export const faceR = (x, y0, y1, z0, z1, fill, more) => poly([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], fill, more); // справа (плоскость x)
export const faceT = (x0, y0, x1, y1, z, fill, more) => poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], fill, more);
export const box = (x0, y0, z0, x1, y1, z1, m) => faceL(x0, x1, y1, z0, z1, m.l) + faceR(x1, y0, y1, z0, z1, m.r) + faceT(x0, y0, x1, y1, z1, m.t);
// рамка с проёмом в плоскости стены: внешний прямоугольник минус внутренние (evenodd)
export const ring = (quads, fill) => `<path fill-rule="evenodd" fill="${fill}" d="${quads.map((q) => 'M' + pts(q).split(' ').join('L') + 'Z').join('')}"/>`;
// круг в отвесной плоскости (колесо, руль, часы): side 'L' — плоскость y (смотрит на нас слева), 'R' — плоскость x (справа)
export const disc = (side, p, r, fill, more = '') => { const [x, y] = P(...p); return `<circle r="${f(r * U)}" fill="${fill}" transform="matrix(${side === 'L' ? '1 .5' : '-1 .5'} 0 ${-ZS} ${f(x)} ${f(y)})"${more}/>`; };
export const M = (t, l, r) => ({ t, l, r }); // материал: верх — светлее, левая грань — основной тон, правая — в тени

// ───────── общие материалы
export const GRASS = M('#a9d68c', '#8fc274', '#7eb264'), SOIL = M('#b98d68', '#a47a58', '#8d684b');
export const CONCRETE = M('#dcdee3', '#c6c9d0', '#b0b4bc');
export const WOOD = M('#d9b98a', '#c9a577', '#b08d60'), TRUNK = M('#a37a58', '#8f6a4c', '#785840');
export const LEAF = ['#5fa55a', '#6fb568', '#84c67c'], FIR = ['#3f8a63', '#337352'];
export const CAR = M('#8a70ff', '#7152f7', '#5a3fd6'), CAR_TOP = M('#9a85ff', '#7d62f8', '#6247dc'), DARK = '#2a2a32'; // фиолетовый — цвет MetaLabs
export const RED = '#e5484d', YELLOW = '#ffd84d';

// этапы по порядку: add(ключ, подпись); many(начало ключа, n, подпись) — «подпись i из n»
export function timelineOf(fill) {
  const t = [];
  const add = (key, name) => t.push({ key, name });
  fill(add, (p, n, name) => { for (let i = 1; i <= n; i++) add(p + i, `${name} ${i} из ${n}`); });
  return t;
}

// Картинка: what — слово для подписи («Дом»); timeline() — этапы по порядку; geometry(put) — детали в порядке рисования:
// put(этап, svg, [скрыть с этапа]). Этапов должно быть ровно 200, у каждого — своя деталь: иначе ошибка при загрузке.
export function makeScene(what, timeline, geometry) {
  const stages = timeline();
  const at = Object.fromEntries(stages.map((s, i) => [s.key, i + 1]));
  const pieces = [];
  geometry((key, svg, until) => {
    if (!at[key] || (until && !at[until])) throw new Error(`${what}: нет этапа ` + (at[key] ? until : key));
    pieces.push({ s: at[key], u: until ? at[until] : Infinity, svg });
  });
  const drawn = new Set(pieces.map((p) => p.s));
  const empty = stages.filter((s, i) => !drawn.has(i + 1)).map((s) => s.key);
  if (stages.length !== TOTAL || Object.keys(at).length !== TOTAL || empty.length) throw new Error(`${what}: этапов ${stages.length}, разных ключей ${Object.keys(at).length} (нужно ${TOTAL}), без рисунка: ${empty.join(', ') || 'нет'}`);
  const clamp = (n) => Math.max(1, Math.min(TOTAL, Math.round(Number(n) || 1)));
  const name = (n) => stages[clamp(n) - 1].name;
  // Рисунок на этапе stage (класс «house» — общий для всех картинок: так он назван в стилях и тестах кабинета). from < stage — детали новых этапов помечены классом «h-new» с задержкой: стройка проигрывается.
  const svg = (stage, { from } = {}) => {
    const n = clamp(stage);
    const since = from ?? n; // по умолчанию — без движения
    const step = Math.max(10, Math.min(90, 2400 / Math.max(1, n - since)));
    const body = pieces.filter((p) => p.s <= n && n < p.u).map((p) => (p.s > since
      ? `<g class="h-new" style="animation-delay:${Math.round((p.s - since - 1) * step)}ms">${p.svg}</g>` : p.svg)).join('');
    return `<svg class="house" viewBox="-292 -128 584 440" role="img" aria-label="${what}: этап ${n} из ${TOTAL}. ${name(n)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  };
  return { what, stages: stages.map((s) => ({ name: s.name })), name, svg };
}
