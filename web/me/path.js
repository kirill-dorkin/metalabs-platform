// Путь курса (кабинет ученика, раздел «Путь», docs/UX.md §5б2): дорожка сверху вниз по странице; на ней остановки:
// блоки курса, прошедшие уроки, следующий урок, уроки впереди. Всё нарисовано тем же движком и теми же красками, что дом (web/app/scene.js):
// остановка — маленький участок земли с травой, как участок дома; плиты дорожки — как плиты от крыльца до калитки.
// Чистый модуль без DOM: работает и в тестах Node.
import { P, f, poly, box, faceL, M, GRASS, SOIL, WOOD, TRUNK, FIR, CAR, YELLOW } from '../app/scene.js';

// ───────── материалы (верх, левая грань, правая грань)
const SLAB = M('#ece5d6', '#cdc4b0', '#b9af9a');                 // плита дорожки: камень плит у крыльца (house.js, STONE)
const BARE = M('#ecdfbd', '#d6c494', '#c2ae7c'), DRY = M('#c9a988', '#b08e6c', '#98795a'); // впереди: песок вместо травы, земля светлее
const BRICK = M('#e6a983', '#d18a64', '#b9734f'), JOINT = '#a8623f';
const POLE = M('#4a4a55', '#3a3a44', '#2c2c35');
const DONE = '#2f9e58';

// рисунок в своей рамке: w × h — размер в единицах рисунка (1 клетка сетки = 40 по ширине и 20 по высоте)
const frame = (cls, x0, y0, w, h, body) => `<svg class="${cls}" viewBox="${f(x0)} ${f(y0)} ${f(w)} ${f(h)}" aria-hidden="true">${body}</svg>`;
// участок: пласт земли с травой сверху, как у дома (там земля 1,04 и трава 0,16 на 14 клеток; здесь толще, чтобы читалось в малом размере)
const land = (s, top = GRASS, soil = SOIL) => box(0, 0, -0.42, s, s, -0.08, soil) + box(0, 0, -0.08, s, s, 0, top);

// табличка блока: та же, что «Стройка началась» у дома: столбик, белая доска с жёлтой полосой
const sign = (x, y) => box(x + 0.58, y - 0.03, 0, x + 0.7, y + 0.09, 0.7, WOOD)
  + faceL(x, x + 1.3, y + 0.1, 0.55, 1.4, '#ffffff') + faceL(x, x + 1.3, y + 0.105, 1.2, 1.4, YELLOW)
  + `<g stroke="#9aa0ad" stroke-width="1.8" stroke-linecap="round">${seg([x + 0.2, y + 0.11, 1.0], [x + 1.1, y + 0.11, 1.0])}${seg([x + 0.2, y + 0.11, 0.78], [x + 0.8, y + 0.11, 0.78])}</g>`;
function seg(a, b) { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`; }
// флажок «следующий урок»: фиолетовый — цвет MetaLabs, как машина у дома
const flag = (x, y) => box(x, y, 0, x + 0.07, y + 0.07, 1.5, POLE) + poly([[x + 0.07, y + 0.07, 1.5], [x + 0.95, y + 0.07, 1.22], [x + 0.07, y + 0.07, 0.94]], CAR.l) + poly([[x + 0.07, y + 0.07, 1.5], [x + 0.95, y + 0.07, 1.22], [x + 0.07, y + 0.07, 1.22]], CAR.t);
// кирпичи: несделанные шаги урока. Они лежат на остановке, пока шаг не сделан, потом уходят в дом
const brick = (x, y, z) => box(x, y, z, x + 0.72, y + 0.44, z + 0.3, BRICK) + `<g stroke="${JOINT}" stroke-width=".7">${seg([x + 0.72, y + 0.44, z], [x + 0.72, y + 0.44, z + 0.3])}${seg([x + 0.36, y + 0.44, z], [x + 0.36, y + 0.44, z + 0.3])}</g>`;
const bricks = (n) => [[[0.6, 0.74, 0]], [[0.18, 0.74, 0], [1.0, 0.74, 0]], [[0.18, 0.74, 0], [1.0, 0.74, 0], [0.59, 0.74, 0.3]]][n - 1].map((p) => brick(...p)).join('');
// всё сделано: зелёный знак с галочкой над участком (плоский, как значок на карте: читается в любом размере)
const check = (x, y) => { const [cx, cy] = P(x, y, 0.95); return box(x - 0.04, y - 0.04, 0, x + 0.04, y + 0.04, 0.6, TRUNK) + `<circle cx="${f(cx)}" cy="${f(cy)}" r="11" fill="${DONE}"/><path d="M${f(cx - 5)} ${f(cy + 0.3)}l3.5 3.5 6.6-7.2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`; };
// ель на пройденном блоке — такая же, как у дома: там, где ученик прошёл, выросло дерево
function fir(x, y) {
  const [cx, cy] = P(x, y), tier = (w, top, bottom) => `<polygon points="${f(cx)},${f(cy - top)} ${f(cx - w)},${f(cy - bottom)} ${f(cx)},${f(cy - bottom + w * 0.28)}" fill="${FIR[0]}"/><polygon points="${f(cx)},${f(cy - top)} ${f(cx + w)},${f(cy - bottom)} ${f(cx)},${f(cy - bottom + w * 0.28)}" fill="${FIR[1]}"/>`;
  return box(x - 0.06, y - 0.06, 0, x + 0.06, y + 0.06, 0.4, TRUNK) + tier(11, 26, 5) + tier(9, 36, 16) + tier(6.5, 46, 27);
}

// ───────── остановки
// block — блок курса: табличка. Пройден (done) — трава, ель и зелёный знак; идёт — трава; ещё впереди (ahead) — песок:
// трава растёт там, где ученик уже прошёл. next — следующий урок: флажок «вы здесь».
// lesson — прошедший урок: left — сколько его шагов не сделано (кирпичи), 0 — зелёный знак; plain — про шаги урока ничего не известно.
// soon — урок впереди: пустой песчаный участок
export function stop(kind, { left = 0, done = false, ahead = false, plain = false } = {}) {
  if (kind === 'block') { const s = 2.6; return frame('me-isl block', -s * 20 - 1, -50, s * 40 + 2, s * 20 + 61, land(s, ahead ? BARE : GRASS, ahead ? DRY : SOIL) + (done ? fir(0.55, 0.6) : '') + sign(1.0, 1.55) + (done ? check(2.05, 1.5) : '')); }
  const s = 1.9;
  if (kind === 'soon') return frame('me-isl lesson', -s * 20 - 1, -36, s * 40 + 2, s * 20 + 47, land(s, BARE, DRY));
  return frame('me-isl ' + kind, -s * 20 - 1, -36, s * 40 + 2, s * 20 + 47, land(s) + (kind === 'next' ? flag(0.85, 0.85) : plain ? '' : left ? bricks(Math.min(3, left)) : check(0.95, 0.95)));
}

// плиты дорожки: узор повторяется по высоте (две плиты со сдвигом, как ступени), поэтому дорожка любой длины
const slab = (x, y) => `<g transform="translate(${x} ${y})">${box(0, 0, -0.12, 0.72, 0.72, 0, SLAB)}</g>`;
export const SLABS = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20" viewBox="-20 -3 40 20">${slab(0, 0)}</svg>`;
export const slabsUrl = () => `url("data:image/svg+xml,${encodeURIComponent(SLABS)}")`;

// сколько шагов урока осталось (steps из кабинета: lesson, test, hw — доля 0…1 или null, если шага у урока нет)
export function leftOf(l) {
  const s = l.steps;
  if (!s) return 0;
  return [s.lesson, s.test, s.hw].filter((x) => x !== null && !(x >= 1)).length;
}
