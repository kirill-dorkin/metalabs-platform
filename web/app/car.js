// Машина, которая собирается по мере учёбы (кабинет ученика, docs/UX.md §5э): 200 этапов — от рамы на подставках до выезда из гаража.
// Гараж виден сразу; чертёж будущей машины — пунктиром. Порядок сборки — как в жизни: рама, колёса, двигатель, кузов, салон, покраска, детали.
// Рисуется от дальнего борта к ближнему (у нас на виду левый борт, капот и крыша). Движок рисунка — scene.js.
import { P, f, poly, line, dot, faceL, faceR, faceT, box, ring, disc, M, makeScene, timelineOf, WOOD, CAR, DARK, RED, YELLOW } from './scene.js';

// ───────── материалы
const WALL = M('#f6f3ec', '#ece8df', '#ded9cd'), DADO = ['#cdd1d9', '#babfca'], FLOOR = M('#d6d9df', '#b9bdc6', '#a5a9b3');
const STEEL = M('#b9c0ca', '#9aa2ae', '#838b98'), IRON = M('#7c8490', '#666d79', '#565c67'), PAN = M('#a9b0bb', '#8d95a1', '#7a828e');
const METAL = { t: '#e3e8ee', l: '#cbd3dd', r: '#b2bcc8', g: '#d6dde6' }, PRIMER = { t: '#bcc0c6', l: '#a4a9b1', r: '#8d929b', g: '#b0b5bc' }, PAINT = { t: '#9a85ff', l: CAR.l, r: CAR.r, g: '#8068fb' };
const INNER = '#8e96a3', INNER_D = '#7a828f', TRIM = '#5c6370', SEAT = M('#4a4f5c', '#3b404c', '#30343e'), DASH = M('#444955', '#363a45', '#2c3039');
const TYRE = '#2b2b33', RUBBER = '#3a3a44', RIM = '#d8dde5', GLASS = '#a9d4f3', REDM = M('#f0696c', RED, '#c23a3f'), BLUE = M('#6fa8e8', '#4f8ad0', '#3f74b5');

// ───────── размеры машины: нос смотрит вправо-вниз (+x); ближний борт — водительский (y = Y1)
const X0 = 2.2, X1 = 12.4, Y0 = 5.4, Y1 = 9.8, IN = 0.38;      // длина, ширина, сужение крыши
const ZB = 0.75, ZF = 0.96, BELT = 2.25, COWL = 2.3;           // низ кузова, пол салона, линия окон, низ лобового стекла
const XR = 4.2, XF = 10.4, RW = 0.9, WW = 0.62, ARCH = 1.1;    // оси, радиус и ширина колеса, радиус арки
const RAIL = [6.25, 8.7], WH = 5.6;                            // лонжероны (их дальний край); высота стен гаража
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// часть четырёхугольника q = [низ-лево, низ-право, верх-право, верх-лево]: доли вдоль (u) и вверх (v)
const sub = (q, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => mix(mix(q[0], q[1], u), mix(q[3], q[2], u), v));
const path = (list, stroke, w, more = '') => `<polyline points="${list.map((p) => { const [a, b] = P(...p); return f(a) + ',' + f(b); }).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
const glow = (p, r, o = 0.25) => dot(p, r, YELLOW, ` opacity="${o}"`);
// стёкла и стойки ближнего борта: три части от заднего крыла к лобовому стеклу
const GH = [
  [[2.3, Y1, BELT], [5.45, Y1, BELT], [5.3, Y1 - IN, 3.5], [2.9, Y1 - IN, 3.45]],
  [[5.45, Y1, BELT], [7.35, Y1, BELT], [7.2, Y1 - IN, 3.53], [5.3, Y1 - IN, 3.5]],
  [[7.35, Y1, BELT], [9.9, Y1, COWL], [8.3, Y1 - IN, 3.55], [7.2, Y1 - IN, 3.53]],
];
const SIDE = [ // нижние панели ближнего борта: заднее крыло, задняя дверь, водительская дверь, переднее крыло
  [[X0, ZB], [X0, 2.1], [2.3, BELT], [5.45, BELT], [5.45, ZB]],
  [[5.45, ZB], [5.45, BELT], [7.35, BELT], [7.35, ZB]],
  [[7.35, ZB], [7.35, BELT], [9.3, BELT], [9.3, ZB]],
  [[9.3, ZB], [9.3, BELT], [9.9, COWL], [12.1, 2.05], [X1, 1.55], [X1, ZB]],
];
const WHEELS = [[XR, false], [XF, false], [XR, true], [XF, true]]; // колёса: сначала дальние (правые), потом ближние
const PARTS = ['крыша', 'стойки', 'капот', 'бамперы', 'переднее крыло', 'водительская дверь', 'задняя дверь', 'заднее крыло'];

// ───────── этапы по порядку сборки
const timeline = () => timelineOf((add, many) => {
  add('garage', 'Гараж: здесь соберут вашу машину');
  add('order', 'Заказ-наряд на стене: сборка началась');
  many('stand', 4, 'Подставка под раму:');
  add('toolbox', 'Ящик с инструментами');
  many('rail', 2, 'Рама: лонжерон'); many('cross', 5, 'Рама: поперечина'); many('mount', 4, 'Рама: крепление подвески');
  add('lamp', 'Лампа на стене гаража'); add('clock', 'Часы на стене');
  add('axR', 'Задний мост'); add('axF', 'Передняя балка'); add('rack', 'Рулевая рейка');
  add('jack', 'Домкрат');
  for (let i = 1; i <= 4; i++) [['arm', 'рычаг подвески'], ['spring', 'пружина'], ['hub', 'ступица'], ['brake', 'тормозной диск'], ['calip', 'суппорт'], ['rim', 'колёсный диск'], ['tire', 'шина'], ['nuts', 'гайки затянуты']].forEach(([k, name]) => add(k + i, `Колесо ${i} из 4: ${name}`));
  add('down', 'Подставки убраны: машина стоит на колёсах');
  many('stack', 4, 'Зимние шины в углу:');
  many('pan', 4, 'Днище: панель'); add('tank', 'Топливный бак'); add('exh1', 'Выхлоп: труба'); add('exh2', 'Выхлоп: глушитель'); add('shaft', 'Карданный вал');
  add('bench', 'Верстак'); add('vise', 'Тиски на верстаке');
  add('eng1', 'Двигатель: блок цилиндров'); add('eng2', 'Двигатель: головка блока'); add('eng3', 'Двигатель: крышка'); add('intake', 'Впускной коллектор'); add('gearbox', 'Коробка передач'); add('gen', 'Генератор'); add('belt', 'Ремень привода');
  add('rad', 'Радиатор'); add('batt', 'Аккумулятор'); add('air', 'Воздушный фильтр'); add('hose', 'Патрубки и проводка'); add('fluid', 'Масло и антифриз залиты'); add('start', 'Первый запуск двигателя');
  add('cabinet', 'Шкаф с инструментами'); add('peg', 'Щит для инструментов'); many('tools', 3, 'Инструменты на щите: набор');
  ['заднее крыло', 'задняя дверь', 'передняя дверь', 'переднее крыло'].forEach((n, i) => add('rs' + (i + 1), 'Правый борт: ' + n));
  add('rearp', 'Задняя панель кузова'); add('fw', 'Моторный щит'); many('pilr', 3, 'Правые стойки крыши: стойка');
  many('weld', 4, 'Сварка кузова: шов');
  add('carpet', 'Ковёр в салоне'); add('mats', 'Коврики'); add('sofa1', 'Задний диван: спинка'); add('sofa2', 'Задний диван: подушка');
  for (const [k, who] of [['seatR', 'Сиденье пассажира'], ['seatL', 'Сиденье водителя']]) { add(k + 1, who + ': подушка'); add(k + 2, who + ': спинка'); add(k + 3, who + ': подголовник'); }
  add('console', 'Подлокотник между сиденьями'); add('dash', 'Панель приборов'); add('cluster', 'Приборы перед водителем'); add('wheel', 'Руль'); add('mirin', 'Зеркало заднего вида'); add('lever', 'Рычаг коробки передач'); add('trimR', 'Обшивка правых дверей');
  ['заднее крыло', 'задняя дверь', 'водительская дверь', 'переднее крыло'].forEach((n, i) => add('ls' + (i + 1), 'Левый борт: ' + n));
  add('sill', 'Левый порог'); many('pill', 3, 'Левые стойки крыши: часть'); many('roof', 2, 'Крыша: половина'); add('hood', 'Капот'); add('beam', 'Усилитель переднего бампера'); add('bumpF', 'Передний бампер'); add('bumpR', 'Задний бампер'); add('grille', 'Решётка радиатора');
  add('gW', 'Лобовое стекло'); add('gR', 'Стёкла правого борта'); many('gL', 3, 'Стёкла левого борта: стекло');
  add('compr', 'Компрессор и краскопульт');
  PARTS.forEach((n, i) => add('prime' + (i + 1), 'Грунт: ' + n)); PARTS.forEach((n, i) => add('paint' + (i + 1), 'Краска: ' + n)); PARTS.forEach((n, i) => add('lacq' + (i + 1), 'Лак: ' + n));
  add('shelf', 'Полка на стене'); add('can1', 'Канистра масла на полке'); add('can2', 'Банка краски на полке');
  add('hl1', 'Фара: правая'); add('hl2', 'Фара: левая'); add('drl', 'Ходовые огни'); add('fog', 'Противотуманные фары'); add('tl', 'Задний фонарь'); add('turn', 'Поворотник на крыле');
  add('mirR', 'Зеркало: правое'); add('mirL', 'Зеркало: левое'); add('wip', 'Дворники'); many('hand', 2, 'Ручка двери:'); add('plate', 'Номерной знак'); add('logo', 'Эмблема на капоте');
  add('ant', 'Антенна'); many('rr', 2, 'Рейлинг на крыше:'); add('mold', 'Молдинги на дверях'); add('caps', 'Колпачки на дисках'); add('fuelcap', 'Лючок бензобака'); add('mud', 'Брызговики');
  add('ext', 'Огнетушитель у ворот'); add('kit', 'Аптечка на стене'); add('fuel', 'Полный бак'); add('wash', 'Мойка: пена и вода'); add('sticker', 'Техосмотр пройден: наклейка на стекле'); add('lights', 'Фары включены');
  many('door', 4, 'Ворота гаража открываются:'); add('keys', 'Ключи на верстаке'); add('bow', 'Бант на крыше'); add('go', 'Машина готова: в путь');
});

// ───────── детали в порядке рисования: put(этап, svg, [скрыть с этапа])
function geometry(put) {
  // гараж: пол и две дальние стены
  let room = box(0, 0, -0.5, 14, 14, 0, FLOOR);
  for (const v of [3.5, 7, 10.5]) room += line([v, 0.3, 0.004], [v, 14, 0.004], FLOOR.l, 0.7, ' opacity=".6"') + line([0.3, v, 0.004], [14, v, 0.004], FLOOR.l, 0.7, ' opacity=".6"');
  room += faceR(0.3, 0, 14, 0, WH, WALL.r) + faceT(0, 0, 0.3, 14, WH, WALL.t) + faceL(0, 0.3, 14, 0, WH, WALL.l) + faceL(0.3, 14, 0.3, 0, WH, WALL.l) + faceT(0.3, 0, 14, 0.3, WH, WALL.t) + faceR(14, 0, 0.3, 0, WH, WALL.r);
  room += faceR(0.302, 0.3, 14, 0, 1.0, DADO[1]) + faceL(0.3, 14, 0.302, 0, 1.0, DADO[0]);
  // разметка места сборки и окно на левой стене
  room += [[[1.6, 4.8], [13, 4.8]], [[13, 4.8], [13, 10.5]], [[13, 10.5], [1.6, 10.5]], [[1.6, 10.5], [1.6, 4.8]]].map(([a, b]) => line([...a, 0.006], [...b, 0.006], YELLOW, 1.6, ' opacity=".85"')).join('');
  room += faceR(0.304, 2.2, 5.0, 2.75, 4.75, '#ffffff') + faceR(0.306, 2.34, 4.86, 2.89, 4.61, '#bfe3fb') + line([0.306, 3.6, 2.89], [0.306, 3.6, 4.61], '#ffffff', 1.8) + line([0.306, 2.34, 3.75], [0.306, 4.86, 3.75], '#ffffff', 1.4)
    + poly([[0.306, 2.34, 3.4], [0.306, 3.0, 4.2], [0.306, 2.34, 4.5]], '#ffffff', ' opacity=".35"');
  put('garage', room);
  // ворота на правой стене: за ними — дорога в горы; полотно ворот поднимается на последних этапах
  const DX0 = 3.6, DX1 = 10.4, DZ = 4.5, W = 0.304, at = (x, z) => [x, W, z];
  put('door1', poly([at(DX0, 0), at(DX1, 0), at(DX1, DZ), at(DX0, DZ)], '#bfe3fb') + poly([at(DX0, 1.5), at(4.6, 2.9), at(5.5, 2.0), at(6.7, 3.5), at(7.9, 2.2), at(9.0, 3.0), at(DX1, 1.9), at(DX1, 1.2), at(DX0, 1.2)], '#9fbfe3')
    + poly([at(6.3, 3.0), at(6.7, 3.5), at(7.15, 3.0), at(6.9, 2.85), at(6.7, 3.05), at(6.5, 2.85)], '#ffffff') + poly([at(4.3, 2.5), at(4.6, 2.9), at(4.9, 2.6), at(4.6, 2.45)], '#ffffff')
    + poly([at(DX0, 0), at(DX1, 0), at(DX1, 1.25), at(DX0, 1.25)], '#b4dd98') + poly([at(5.2, 0), at(8.8, 0), at(7.25, 1.25), at(6.75, 1.25)], '#9aa0ab') + line(at(7, 0.1), at(7, 0.5), '#ffffff', 1.6) + line(at(7, 0.75), at(7, 1.0), '#ffffff', 1.1)
    + dot(at(9.2, 3.7), 9, YELLOW));
  const slats = (z0) => { let s = poly([at(DX0, z0), at(DX1, z0), at(DX1, DZ), at(DX0, DZ)], '#e4e8ee'); for (let z = Math.ceil(z0 / 0.3) * 0.3; z < DZ; z += 0.3) s += line(at(DX0, z), at(DX1, z), '#c3c9d3', 0.9); return s + line(at(DX0, z0), at(DX1, z0), '#8f96a3', 1.6); };
  put('garage', slats(0), 'door1'); put('door1', slats(1.15), 'door2'); put('door2', slats(2.3), 'door3'); put('door3', slats(3.45), 'door4'); put('door4', box(DX0, 0.3, DZ - 0.3, DX1, 0.55, DZ, M('#e4e8ee', '#d3d8e0', '#c3c9d3')));
  put('garage', [[DX0, 0, DX0, DZ], [DX1, 0, DX1, DZ], [DX0, DZ, DX1, DZ]].map(([a, b, c, d]) => line(at(a, b), at(c, d), '#6b7280', 3)).join(''));
  // у дальних стен: заказ-наряд, огнетушитель, шкаф, полка, верстак; на левой стене — щит с инструментами
  put('order', faceL(11.0, 12.3, 0.306, 2.7, 4.0, '#ffffff') + faceL(11.0, 12.3, 0.308, 3.72, 4.0, YELLOW) + [3.45, 3.2, 2.95].map((z, i) => line([11.15, 0.31, z], [i === 2 ? 11.8 : 12.15, 0.31, z], '#9aa0ad', 1.3)).join(''));
  put('ext', box(10.75, 0.32, 0.2, 10.95, 0.5, 1.0, REDM) + line([10.85, 0.5, 1.0], [10.85, 0.5, 1.18], DARK, 1.6));
  put('cabinet', box(0.7, 0.4, 0, 3.0, 1.3, 2.0, REDM) + [0.5, 1.0, 1.5].map((z) => line([0.7, 1.302, z], [3.0, 1.302, z], '#a82f35', 1) + line([1.55, 1.304, z + 0.25], [2.15, 1.304, z + 0.25], '#ffd9da', 1.6)).join('') + line([1.55, 1.304, 0.25], [2.15, 1.304, 0.25], '#ffd9da', 1.6));
  put('shelf', box(0.6, 0.3, 3.1, 3.1, 0.8, 3.2, WOOD) + line([0.9, 0.8, 3.1], [0.9, 0.32, 2.7], WOOD.r, 1.4) + line([2.8, 0.8, 3.1], [2.8, 0.32, 2.7], WOOD.r, 1.4));
  put('can1', box(0.9, 0.4, 3.2, 1.5, 0.75, 3.75, M('#ffe680', YELLOW, '#e6bd2e')) + line([1.05, 0.752, 3.75], [1.35, 0.752, 3.75], DARK, 1.6));
  put('can2', box(2.1, 0.4, 3.2, 2.7, 0.75, 3.65, STEEL) + faceL(2.1, 2.7, 0.752, 3.3, 3.55, CAR.l) + faceR(2.702, 0.4, 0.75, 3.3, 3.55, CAR.r));
  put('bench', box(10.95, 0.45, 0, 13.65, 1.4, 1.2, IRON) + box(10.8, 0.35, 1.2, 13.8, 1.5, 1.34, WOOD) + line([12.3, 1.402, 0.1], [12.3, 1.402, 1.15], '#4a505b', 1) + dot([11.9, 1.404, 0.65], 1.6, STEEL.t) + dot([12.7, 1.404, 0.65], 1.6, STEEL.t));
  put('vise', box(13.0, 0.75, 1.34, 13.45, 1.15, 1.6, STEEL) + box(12.95, 0.85, 1.6, 13.1, 1.05, 1.85, IRON) + box(13.3, 0.85, 1.6, 13.45, 1.05, 1.85, IRON) + line([13.45, 0.95, 1.5], [13.75, 0.95, 1.5], DARK, 1.6));
  put('clock', disc('L', [13.05, 0.306, 3.5], 0.44, '#ffffff', ' stroke="#6b7280" stroke-width="1.6"') + line([13.05, 0.31, 3.5], [13.05, 0.31, 3.78], DARK, 1.4) + line([13.05, 0.31, 3.5], [13.25, 0.31, 3.42], DARK, 1.4));
  put('kit', faceR(0.306, 11.0, 11.9, 2.9, 3.6, '#ffffff') + line([0.31, 11.45, 3.05], [0.31, 11.45, 3.45], '#2fa35a', 3) + line([0.31, 11.22, 3.25], [0.31, 11.68, 3.25], '#2fa35a', 3));
  put('keys', dot([11.5, 0.95, 1.36], 2.6, 'none', ' stroke="#e6bd2e" stroke-width="1.4"') + line([11.56, 0.95, 1.36], [11.9, 1.05, 1.36], '#e6bd2e', 1.8));
  const PY = 6.9, PG = (y, z) => [0.31, y, z];
  put('peg', faceR(0.306, PY, PY + 3.4, 2.6, 4.8, '#d9c9a3') + [[PY, 2.6, PY + 3.4, 2.6], [PY, 4.8, PY + 3.4, 4.8]].map(([a, b, c, d]) => line(PG(a, b), PG(c, d), '#b7a57c', 1.4)).join(''));
  put('tools1', [0.35, 0.7, 1.05].map((d, i) => line(PG(PY + d, 4.5), PG(PY + d, 3.5 + i * 0.2), STEEL.r, 2.4) + dot(PG(PY + d, 4.5), 2.4, STEEL.l)).join(''));
  put('tools2', [1.55, 1.85, 2.15].map((d, i) => line(PG(PY + d, 4.5), PG(PY + d, 4.05), [RED, YELLOW, CAR.l][i], 3.2) + line(PG(PY + d, 4.05), PG(PY + d, 3.45), STEEL.r, 1.4)).join(''));
  put('tools3', line(PG(PY + 2.9, 4.55), PG(PY + 2.9, 3.3), WOOD.r, 2.4) + faceR(0.312, PY + 2.65, PY + 3.2, 4.4, 4.62, IRON.t) + line(PG(PY + 0.4, 3.0), PG(PY + 2.0, 3.0), STEEL.r, 2) + poly([PG(PY + 0.4, 2.85), PG(PY + 2.0, 2.85), PG(PY + 2.0, 3.0), PG(PY + 0.4, 3.0)], '#e9edf2') + line(PG(PY + 2.0, 2.92), PG(PY + 2.45, 2.92), RED, 3.4));
  // лампа — на левой стене, светит на рабочее место
  put('lamp', faceR(0.306, 7.0, 9.9, 5.0, 5.14, '#ffffff') + faceR(0.304, 6.9, 10.0, 5.14, 5.22, '#6b7280') + poly([[0.308, 7.0, 5.0], [0.308, 9.9, 5.0], [0.308, 10.5, 1.2], [0.308, 6.4, 1.2]], YELLOW, ' opacity=".1"'));

  // подставки под раму — пока машина не встала на колёса; потом под ней тень
  [[3.3, 6.37], [11.3, 6.37], [3.3, 8.82], [11.3, 8.82]].forEach(([x, y], i) => put('stand' + (i + 1), box(x - 0.24, y - 0.24, 0, x + 0.24, y + 0.24, 0.1, REDM) + box(x - 0.07, y - 0.07, 0.1, x + 0.07, y + 0.07, 0.55, M('#ffe680', YELLOW, '#e6bd2e')), 'down'));
  put('down', poly([[X0 + 0.2, Y0 + 0.2, 0.004], [X1 - 0.1, Y0 + 0.2, 0.004], [X1 + 0.1, Y1 + 0.25, 0.004], [X0 + 0.3, Y1 + 0.25, 0.004]], '#000000', ' opacity=".16"'));

  // ── дальний (правый) борт: его видно изнутри, пока не закрыт салоном и ближним бортом
  const skin = (key, part, draw) => { put(key, draw(METAL), 'prime' + part); put('prime' + part, draw(PRIMER), 'paint' + part); put('paint' + part, draw(PAINT)); };
  skin('bumpR', 4, (m) => box(X0 - 0.14, Y0 - 0.04, 0.55, X0, Y1 + 0.04, 1.15, m));
  put('mirR', box(9.45, Y0 - 0.36, 2.3, 9.75, Y0, 2.58, { t: PAINT.t, l: PAINT.l, r: DARK }));
  [[X0, 5.45], [5.45, 7.35], [7.35, 9.3]].forEach(([a, b], i) => put('rs' + (i + 1), faceL(a, b, Y0 + 0.1, ZB, BELT, INNER) + faceT(a, Y0, b, Y0 + 0.1, BELT, STEEL.t) + line([b, Y0 + 0.1, ZB], [b, Y0 + 0.1, BELT], INNER_D, 0.9)));
  put('rs4', poly([[9.3, Y0 + 0.1, ZB], [9.3, Y0 + 0.1, BELT], [9.9, Y0 + 0.1, COWL], [12.1, Y0 + 0.1, 2.05], [X1, Y0 + 0.1, 1.55], [X1, Y0 + 0.1, ZB]], INNER));
  put('trimR', faceL(5.6, 7.25, Y0 + 0.102, 1.1, 2.1, TRIM) + faceL(7.45, 9.2, Y0 + 0.102, 1.1, 2.1, TRIM) + line([5.9, Y0 + 0.104, 1.75], [6.9, Y0 + 0.104, 1.75], '#8e96a3', 1.4) + line([7.75, Y0 + 0.104, 1.75], [8.9, Y0 + 0.104, 1.75], '#8e96a3', 1.4));
  put('rearp', faceR(X0 + 0.1, Y0, Y1, ZB, 2.1, INNER_D) + faceT(X0, Y0, X0 + 0.1, Y1, 2.1, STEEL.t));
  put('gR', poly([[2.7, Y0, BELT], [9.6, Y0, COWL], [8.05, Y0 + IN, 3.55], [3.2, Y0 + IN, 3.45]], GLASS, ' opacity=".4"'));
  [[[9.6, Y0, COWL], [9.9, Y0, COWL], [8.3, Y0 + IN, 3.55], [8.02, Y0 + IN, 3.55]], [[7.2, Y0, BELT], [7.5, Y0, BELT], [7.35, Y0 + IN, 3.53], [7.05, Y0 + IN, 3.53]], [[2.3, Y0, BELT], [2.7, Y0, BELT], [3.2, Y0 + IN, 3.45], [2.9, Y0 + IN, 3.45]]]
    .forEach((q, i) => put('pilr' + (i + 1), poly(q, INNER)));

  // ── колёса: шина и диск; у дальних видна внутренняя сторона
  const tire = (x, near) => { const yb = near ? Y1 - 0.06 - WW : Y0 + 0.06, yf = yb + WW; let s = ''; for (let k = 0; k <= 5; k++) s += disc('L', [x, yb + WW * k / 5, RW], RW, k === 5 ? RUBBER : TYRE); return s + disc('L', [x, yf, RW], 0.62, TYRE); };
  const rim = (x, near) => { const yf = near ? Y1 - 0.055 : Y0 + 0.065 + WW; if (!near) return disc('L', [x, yf, RW], 0.56, '#565b66') + disc('L', [x, yf, RW], 0.44, '#474c56'); return disc('L', [x, yf, RW], 0.56, RIM) + [0, 72, 144, 216, 288].map((a) => { const r = a * Math.PI / 180; return line([x, yf, RW], [x + 0.5 * Math.cos(r), yf, RW + 0.5 * Math.sin(r)], '#9aa2ae', 2.2); }).join('') + disc('L', [x, yf, RW], 0.2, '#b9c0ca'); };
  const nuts = (x, near) => { const yf = near ? Y1 - 0.05 : Y0 + 0.07 + WW; return [18, 90, 162, 234, 306].map((a) => { const r = a * Math.PI / 180; return dot([x + 0.12 * Math.cos(r), yf, RW + 0.12 * Math.sin(r)], 1, DARK); }).join(''); };
  // подвеска колеса: рычаг от рамы, пружина, тормозной диск с суппортом
  const hub = (x, near) => (near ? Y1 - 0.06 - WW - 0.1 : Y0 + 0.06 + WW + 0.1);
  const arm = (x, near) => line([x, near ? RAIL[1] + 0.25 : RAIL[0], 0.7], [x, hub(x, near), RW - 0.08], STEEL.r, 3.2) + line([x - 0.55, near ? RAIL[1] + 0.25 : RAIL[0], 0.7], [x, hub(x, near), RW - 0.08], STEEL.r, 2.2);
  const spring = (x, near) => { const y = hub(x, near) + (near ? -0.08 : 0.08), n = 8; return path(Array.from({ length: n + 1 }, (_, k) => [x + (k % 2 ? 0.13 : -0.13), y, RW + 0.05 + (1.75 - RW) * k / n]), YELLOW, 1.8) + line([x, y, RW], [x, y, 1.85], '#6b7280', 1); };
  const by = (x, near) => hub(x, near) + (near ? 0.06 : -0.06);
  const brake = (x, near) => disc('L', [x, by(x, near), RW], 0.45, '#c9ced6') + disc('L', [x, by(x, near), RW], 0.3, '#b3b9c3');
  const hubcap = (x, near) => line([x, hub(x, near), RW], [x, by(x, near), RW], '#6b7280', 4) + disc('L', [x, by(x, near) + 0.002, RW], 0.17, '#8f96a3');
  const calip = (x, near) => { const y = by(x, near) + 0.004; return poly([[x - 0.44, y, RW + 0.1], [x - 0.22, y, RW + 0.42], [x - 0.02, y, RW + 0.38], [x - 0.3, y, RW - 0.04]], RED); };
  const wheelOut = (i) => { const [x, near] = WHEELS[i - 1]; put('tire' + i, tire(x, near)); put('rim' + i, rim(x, near)); put('nuts' + i, nuts(x, near)); if (near) put('caps', disc('L', [x, Y1 - 0.045, RW], 0.11, CAR.l)); };
  const wheelIn = (i) => { const [x, near] = WHEELS[i - 1]; const parts = [['arm', arm], ['spring', spring], ['brake', brake], ['calip', calip], ['hub', hubcap]]; (near ? parts : [parts[2], parts[3], parts[4], parts[1], parts[0]]).forEach(([k, draw]) => put(k + i, draw(x, near))); };
  wheelOut(1); wheelOut(2); wheelIn(1); wheelIn(2);

  // ── рама и всё, что под полом
  const railBox = (y) => box(2.5, y, 0.55, 12.1, y + 0.25, 0.8, STEEL);
  put('rail1', railBox(RAIL[0]));
  put('mount1', box(XR - 0.2, RAIL[0] - 0.2, 0.55, XR + 0.2, RAIL[0], 1.0, IRON)); put('mount2', box(XF - 0.2, RAIL[0] - 0.2, 0.55, XF + 0.2, RAIL[0], 1.0, IRON));
  [2.7, 4.9, 7.1, 9.3, 11.7].forEach((x, i) => put('cross' + (i + 1), box(x - 0.13, RAIL[0] + 0.25, 0.58, x + 0.13, RAIL[1], 0.78, IRON)));
  put('axR', box(XR - 0.11, Y0 + 0.75, 0.78, XR + 0.11, Y1 - 0.75, 1.0, IRON) + dot([XR, 7.6, 0.9], 6.5, IRON.t) + dot([XR, 7.6, 0.9], 3, IRON.r));
  put('tank', box(5.3, 6.6, 0.42, 6.9, 7.5, 0.8, M('#4a505b', '#3b404c', '#30343e')));
  put('shaft', box(XR, 7.52, 0.78, 9.9, 7.68, 0.9, STEEL));
  put('exh1', box(3.6, 8.2, 0.5, 10.0, 8.36, 0.64, STEEL) + line([10.0, 8.28, 0.57], [10.4, 7.9, 1.0], STEEL.l, 2.6));
  put('exh2', box(2.5, 8.05, 0.42, 3.9, 8.5, 0.72, M('#c9ced6', '#aab1bc', '#939ba7')) + line([2.5, 8.28, 0.56], [2.12, 8.28, 0.56], '#8f96a3', 3));
  put('start', [[1.95, 8.28, 0.62, 5, 0.8], [1.6, 8.28, 0.82, 7, 0.55], [1.15, 8.28, 1.1, 9.5, 0.34]].map(([x, y, z, r, o], i) => dot([x, y, z], r, '#cfd3da', ` class="h-smoke" style="--i:${i}" opacity="${o}"`)).join(''), 'cabinet');
  put('axF', box(XF - 0.11, Y0 + 0.75, 0.7, XF + 0.11, Y1 - 0.75, 0.9, IRON));
  put('rack', box(XF + 0.5, Y0 + 0.9, 0.86, XF + 0.64, Y1 - 0.9, 0.98, STEEL) + line([XF + 0.57, 8.2, 0.98], [9.5, 8.6, 1.6], STEEL.r, 1.6));
  put('rail2', railBox(RAIL[1]));
  put('mount3', box(XR - 0.2, RAIL[1] + 0.25, 0.55, XR + 0.2, RAIL[1] + 0.45, 1.0, IRON)); put('mount4', box(XF - 0.2, RAIL[1] + 0.25, 0.55, XF + 0.2, RAIL[1] + 0.45, 1.0, IRON));
  wheelIn(3); wheelIn(4);
  for (let i = 0; i < 4; i++) { const a = 2.3 + i * 1.9; put('pan' + (i + 1), box(a, Y0 + 0.12, 0.8, a + 1.9, Y1 - 0.12, ZF, PAN) + line([a + 1.9, Y0 + 0.12, ZF], [a + 1.9, Y1 - 0.12, ZF], PAN.r, 0.8)); }

  // ── салон: от заднего дивана к панели приборов
  put('carpet', faceT(2.45, Y0 + 0.25, 9.75, Y1 - 0.25, ZF + 0.006, '#565b66'));
  put('mats', faceT(7.75, 6.0, 8.95, 7.2, ZF + 0.012, '#30343e') + faceT(7.75, 8.0, 8.95, 9.2, ZF + 0.012, '#30343e') + line([7.75, 6.0, ZF + 0.014], [8.95, 6.0, ZF + 0.014], CAR.l, 1) + line([7.75, 8.0, ZF + 0.014], [8.95, 8.0, ZF + 0.014], CAR.l, 1));
  put('sofa1', box(2.55, 5.85, ZF, 3.05, 9.35, 2.45, SEAT)); put('sofa2', box(3.05, 5.85, ZF, 4.55, 9.35, 1.5, SEAT) + line([3.05, 7.6, 1.5], [4.55, 7.6, 1.5], SEAT.r, 0.9));
  const seat = (k, y0, y1) => { put(k + 2, box(5.85, y0 + 0.05, 1.5, 6.25, y1 - 0.05, 2.7, SEAT)); put(k + 1, box(6.2, y0, ZF, 7.55, y1, 1.52, SEAT)); put(k + 3, box(5.9, y0 + 0.35, 2.74, 6.2, y1 - 0.35, 3.08, SEAT)); };
  seat('seatR', 5.95, 7.25); seat('seatL', 7.95, 9.25);
  put('console', box(6.3, 7.32, ZF, 7.95, 7.88, 1.38, DASH));
  put('lever', line([8.05, 7.6, ZF], [8.1, 7.6, 1.5], '#8f96a3', 1.8) + dot([8.1, 7.6, 1.55], 2.4, DARK));
  put('dash', box(9.1, Y0 + 0.15, ZF, 9.86, Y1 - 0.15, 2.15, DASH) + faceT(9.2, 6.4, 9.6, 7.9, 2.156, '#565b66'));
  put('cluster', box(9.0, 8.15, 2.15, 9.5, 9.15, 2.32, DASH) + dot([9.25, 8.45, 2.33], 2, '#bfe3fb') + dot([9.25, 8.85, 2.33], 2, '#ffb0b2'));
  put('wheel', line([9.1, 8.65, 2.0], [8.85, 8.65, 2.08], '#6b7280', 2.2) + disc('R', [8.84, 8.65, 2.08], 0.4, 'none', ` stroke="${DARK}" stroke-width="2.6"`) + disc('R', [8.84, 8.65, 2.08], 0.1, DARK));
  put('fw', faceR(9.9, Y0 + 0.1, Y1 - 0.1, ZF, COWL, INNER_D) + faceT(9.86, Y0 + 0.1, 9.9, Y1 - 0.1, COWL, STEEL.t));

  // ── моторный отсек: от дальнего к ближнему
  put('air', box(10.4, 5.85, 1.3, 11.3, 6.6, 1.85, M('#565b66', '#474c56', '#3b3f48')) + line([10.85, 6.6, 1.6], [10.9, 7.0, 1.7], '#3b3f48', 2.6));
  put('gearbox', box(10.0, 7.05, 0.85, 10.42, 8.15, 1.5, STEEL));
  put('eng1', box(10.4, 6.9, 0.85, 11.7, 8.3, 1.75, M('#aab1bc', '#8f96a3', '#7a828e')));
  put('eng2', box(10.45, 6.95, 1.75, 11.65, 8.25, 2.0, STEEL) + [7.2, 7.6, 8.0].map((y) => dot([11.05, y, 2.0], 1.4, IRON.r)).join(''));
  put('eng3', box(10.55, 7.05, 2.0, 11.55, 8.15, 2.1, REDM) + line([10.7, 7.6, 2.104], [11.4, 7.6, 2.104], '#ffd9da', 1.2));
  put('intake', [10.7, 11.0, 11.3].map((x) => path([[x, 6.95, 1.9], [x, 6.75, 2.05], [x, 6.55, 1.85]], STEEL.l, 2.6)).join(''));
  put('gen', box(11.7, 8.0, 1.1, 12.0, 8.34, 1.45, STEEL) + disc('R', [12.002, 8.17, 1.28], 0.13, IRON.r));
  put('belt', path([[11.702, 7.2, 1.25], [11.702, 7.9, 1.62], [12.004, 8.17, 1.4], [11.702, 7.6, 1.02], [11.702, 7.2, 1.25]], DARK, 1.3) + disc('R', [11.702, 7.25, 1.22], 0.16, IRON.t) + disc('R', [11.702, 7.85, 1.55], 0.12, IRON.t));
  put('batt', box(10.35, 8.55, 1.25, 11.05, 9.25, 1.75, M('#4a505b', '#3b404c', '#30343e')) + dot([10.55, 8.9, 1.76], 1.6, RED) + dot([10.85, 8.9, 1.76], 1.6, '#4f8ad0'));
  put('hose', path([[11.7, 7.3, 1.6], [12.0, 7.0, 1.7], [12.05, 6.8, 1.8]], DARK, 2.2) + path([[10.7, 8.55, 1.76], [10.8, 8.3, 1.9], [11.0, 8.2, 2.0]], RED, 1.2) + path([[11.3, 6.3, 1.85], [11.6, 6.6, 1.95], [11.5, 6.95, 2.0]], '#3b3f48', 2.4));
  put('fluid', dot([11.75, 8.0, 1.78], 2.6, YELLOW) + dot([11.85, 6.3, 1.5], 3, '#bfe3fb') + dot([11.85, 6.3, 1.5], 1.4, '#4f8ad0'));
  put('rad', box(12.02, 6.2, 0.9, 12.2, 9.0, 1.95, M('#565b66', '#474c56', '#3b3f48')) + [6.7, 7.2, 7.7, 8.2, 8.6].map((y) => line([12.202, y, 0.95], [12.202, y, 1.9], '#6b7280', 0.8)).join(''));

  // ── ближний (левый) борт: панели в трёх видах — металл, грунт, краска; потом блик лака
  const arch = (x) => poly(Array.from({ length: 15 }, (_, k) => { const a = (-8 + 14 * k) * Math.PI / 180; return [x + ARCH * Math.cos(a), Y1 + 0.002, RW + ARCH * Math.sin(a)]; }), '#1f1f26');
  const seam = (x) => line([x, Y1 + 0.004, ZB + 0.05], [x, Y1 + 0.004, BELT - 0.03], '#00000055', 0.8);
  [[8, XR], [7, null], [6, null], [5, XF]].forEach(([part, ax], i) => skin('ls' + (i + 1), part, (m) => poly(SIDE[i].map(([x, z]) => [x, Y1, z]), m.l) + (ax ? arch(ax) : '') + (i ? seam(SIDE[i][0][0]) : '')));
  put('sill', box(5.3, Y1 - 0.06, ZB - 0.14, 9.3, Y1 + 0.07, ZB + 0.05, M('#565b66', '#3b3f48', '#30343e')));
  put('mold', line([5.6, Y1 + 0.006, 1.05], [9.15, Y1 + 0.006, 1.05], DARK, 1.6, ' opacity=".7"'));
  put('hand1', line([6.75, Y1 + 0.006, 2.0], [7.15, Y1 + 0.006, 2.0], '#e9edf2', 2.2)); put('hand2', line([8.7, Y1 + 0.006, 2.0], [9.1, Y1 + 0.006, 2.0], '#e9edf2', 2.2));
  put('fuelcap', disc('L', [3.0, Y1 + 0.006, 1.95], 0.17, 'none', ' stroke="#00000066" stroke-width="1"'));
  put('turn', faceL(11.3, 11.65, Y1 + 0.006, 1.75, 1.87, '#ffa83d')); put('tl', faceL(X0 + 0.02, X0 + 0.42, Y1 + 0.006, 1.72, 2.08, RED) + faceL(X0 + 0.02, X0 + 0.42, Y1 + 0.008, 1.86, 1.94, '#ffb0b2'));
  put('mud', faceL(XR - ARCH - 0.02, XR - ARCH + 0.2, Y1 + 0.004, 0.42, ZB, DARK) + faceL(XF - ARCH - 0.02, XF - ARCH + 0.2, Y1 + 0.004, 0.42, ZB, DARK));
  // стойки и стёкла ближнего борта (три части), крыша, лобовое стекло
  const pane = (q, i) => sub(q, i === 0 ? 0.2 : 0.1, i === 2 ? 0.86 : 0.92, 0.12, 0.86);
  GH.forEach((q, i) => skin('pill' + (3 - i), 2, (m) => ring([q, pane(q, i)], m.g)));
  GH.forEach((q, i) => put('gL' + (i + 1), poly(pane(q, i), GLASS, ' opacity=".62"') + poly(sub(q, 0.3, 0.5, 0.12, 0.86), '#ffffff', ' opacity=".22"')));
  [[2.9, 5.6, 3.45, 3.5], [5.6, 8.3, 3.5, 3.55]].forEach(([a, b, za, zb], i) => skin('roof' + (i + 1), 1, (m) => poly([[a, Y0 + IN, za], [a, Y1 - IN, za], [b, Y1 - IN, zb], [b, Y0 + IN, zb]], m.t)));
  const WS = [[9.9, Y0, COWL], [9.9, Y1, COWL], [8.3, Y1 - IN, 3.55], [8.3, Y0 + IN, 3.55]];
  put('mirin', poly(sub(WS, 0.43, 0.57, 0.8, 0.9), DARK));
  put('gW', poly(sub(WS, 0.04, 0.96, 0.06, 0.95), GLASS, ' opacity=".6"') + poly(sub(WS, 0.55, 0.72, 0.06, 0.95), '#ffffff', ' opacity=".22"'));
  put('sticker', poly(sub(WS, 0.07, 0.15, 0.1, 0.24), '#4fbf6b'));
  put('wip', line(sub(WS, 0.3, 0.3, 0.07, 0.07)[0], sub(WS, 0.52, 0.52, 0.3, 0.3)[0], DARK, 1.6) + line(sub(WS, 0.62, 0.62, 0.07, 0.07)[0], sub(WS, 0.84, 0.84, 0.3, 0.3)[0], DARK, 1.6));
  put('ant', line([3.4, 7.6, 3.47], [2.95, 7.6, 4.3], DARK, 1.1));
  put('rr1', line([3.3, Y0 + IN + 0.12, 3.6], [7.9, Y0 + IN + 0.12, 3.68], '#6b7280', 2.2)); put('rr2', line([3.3, Y1 - IN - 0.12, 3.6], [7.9, Y1 - IN - 0.12, 3.68], '#6b7280', 2.4));
  // капот, передок, бамперы, свет
  skin('hood', 3, (m) => poly([[9.9, Y0, COWL], [9.9, Y1, COWL], [12.1, Y1, 2.05], [12.1, Y0, 2.05]], m.t) + poly([[12.1, Y0, 2.05], [12.1, Y1, 2.05], [X1, Y1, 1.55], [X1, Y0, 1.55]], m.r) + faceR(X1, Y0, Y1, 1.15, 1.55, m.r));
  put('logo', dot([12.26, 7.6, 1.8], 3.2, '#e9edf2') + dot([12.26, 7.6, 1.8], 1.5, CAR.l));
  put('grille', faceR(X1 + 0.004, 6.5, 8.7, 1.2, 1.5, '#1f1f26') + [1.28, 1.36, 1.44].map((z) => line([X1 + 0.006, 6.55, z], [X1 + 0.006, 8.65, z], '#565b66', 0.8)).join(''));
  put('beam', box(X1 - 0.03, Y0 + 0.4, 0.8, X1 + 0.08, Y1 - 0.4, 1.06, STEEL));
  skin('bumpF', 4, (m) => box(X1, Y0 - 0.04, 0.55, X1 + 0.16, Y1 + 0.04, 1.15, m) + faceR(X1 + 0.164, 6.3, 8.9, 0.68, 0.98, '#1f1f26'));
  put('plate', faceR(X1 + 0.168, 6.95, 8.25, 0.72, 0.96, '#ffffff') + line([X1 + 0.17, 7.15, 0.84], [X1 + 0.17, 8.05, 0.84], DARK, 1.4));
  const lamp = (y0, y1) => poly([[12.12, y0, 2.02], [12.12, y1, 2.02], [X1 - 0.02, y1, 1.6], [X1 - 0.02, y0, 1.6]], '#f4f8fc') + poly([[12.2, y0 + 0.12, 1.9], [12.2, y1 - 0.12, 1.9], [X1 - 0.06, y1 - 0.12, 1.68], [X1 - 0.06, y0 + 0.12, 1.68]], '#bfe3fb');
  put('hl1', lamp(Y0 + 0.2, Y0 + 1.2)); put('hl2', lamp(Y1 - 1.2, Y1 - 0.2));
  put('drl', line([X1 + 0.004, Y0 + 0.25, 1.52], [X1 + 0.004, Y0 + 1.15, 1.52], '#ffffff', 1.6) + line([X1 + 0.004, Y1 - 1.15, 1.52], [X1 + 0.004, Y1 - 0.25, 1.52], '#ffffff', 1.6));
  put('fog', dot([X1 + 0.17, Y0 + 0.5, 0.84], 2.6, '#f4f8fc') + dot([X1 + 0.17, Y1 - 0.5, 0.84], 2.6, '#f4f8fc'));
  put('lights', [[Y0 + 0.2, Y0 + 1.2], [Y1 - 1.2, Y1 - 0.2]].map(([a, b]) => poly([[12.3, a, 1.8], [12.3, b, 1.8], [14.6, b + 0.5, 0.02], [14.6, a - 0.5, 0.02]], YELLOW, ' opacity=".3"') + glow([12.3, (a + b) / 2, 1.8], 7, 0.75)).join(''));
  // блики лака — по одной части кузова
  const shine = (a, b) => line(a, b, '#ffffff', 2, ' opacity=".5"');
  put('lacq1', shine([3.4, 8.9, 3.47], [7.6, 8.9, 3.55])); put('lacq2', shine(mix(GH[2][0], GH[2][3], 0.5), mix(GH[2][1], GH[2][2], 0.55)));
  put('lacq3', shine([10.2, 9.2, 2.28], [11.9, 9.2, 2.08])); put('lacq4', shine([X1 + 0.164, 9.0, 1.05], [X1 + 0.164, 9.7, 1.05]));
  [[5, 9.6, 11.9], [6, 7.6, 9.1], [7, 5.7, 7.1], [8, 2.6, 5.2]].forEach(([n, a, b]) => put('lacq' + n, shine([a, Y1 + 0.008, 2.1], [b, Y1 + 0.008, 2.1])));
  // сварка: искра у шва — только на своём этапе; сам шов остаётся
  [[5.45, Y0 + 0.1, BELT, 'weld2'], [7.35, Y0 + 0.1, BELT, 'weld3'], [9.3, Y0 + 0.1, BELT, 'weld4'], [X0 + 0.1, 7.6, 2.1, 'carpet']].forEach(([x, y, z, next], i) => {
    const [cx, cy] = P(x, y, z);
    put('weld' + (i + 1), dot([x, y, z], 1.6, '#6b7280'));
    put('weld' + (i + 1), `<circle cx="${f(cx)}" cy="${f(cy)}" r="9" fill="${YELLOW}" opacity=".35"/><path d="M${f(cx)},${f(cy - 8)}l2,6l6,2l-6,2l-2,6l-2,-6l-6,-2l6,-2z" fill="#ffffff"/>`, next);
  });
  wheelOut(3); wheelOut(4);
  put('mirL', box(9.45, Y1, 2.3, 9.75, Y1 + 0.36, 2.58, { t: PAINT.t, l: PAINT.l, r: DARK }));
  put('bow', (() => { const [cx, cy] = P(5.6, 7.6, 3.52); return `<path d="M${f(cx)},${f(cy)}q-16,-16 -22,-3q4,9 22,3zM${f(cx)},${f(cy)}q16,-16 22,-3q-4,9 -22,3z" fill="${YELLOW}"/><path d="M${f(cx)},${f(cy)}l-9,13M${f(cx)},${f(cy)}l9,13" stroke="#e6bd2e" stroke-width="3" stroke-linecap="round"/><circle cx="${f(cx)}" cy="${f(cy)}" r="3.6" fill="#e6bd2e"/>`; })());
  put('wash', [[4, 9.9, 1.6, 6], [5.2, 9.9, 2.0, 8], [6.6, 9.9, 1.4, 7], [8.2, 9.9, 1.9, 8], [9.6, 9.9, 1.3, 6], [11, 9.6, 2.2, 8], [11.9, 8.4, 2.1, 6], [10.6, 7.2, 2.3, 7], [6.5, 8.2, 3.55, 8], [4.4, 7.4, 3.5, 6]].map(([x, y, z, r]) => dot([x, y, z], r, '#ffffff', ' opacity=".8"')).join(''), 'sticker');

  // ── на полу перед машиной и в углу: ближе всего к нам
  [0, 1, 2, 3].forEach((k) => put('stack' + (k + 1), (() => { const [cx, cy] = P(1.3, 12.4, k * 0.34); return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="17" ry="8.5" fill="${TYRE}"/><rect x="${f(cx - 17)}" y="${f(cy - 7.5)}" width="34" height="7.5" fill="${TYRE}"/><ellipse cx="${f(cx)}" cy="${f(cy - 7.5)}" rx="17" ry="8.5" fill="${RUBBER}"/><ellipse cx="${f(cx)}" cy="${f(cy - 7.5)}" rx="8.5" ry="4.2" fill="#1f1f26"/>`; })()));
  put('toolbox', box(4.2, 12.0, 0, 5.1, 12.5, 0.4, REDM) + path([[4.45, 12.25, 0.4], [4.45, 12.25, 0.56], [4.85, 12.25, 0.56], [4.85, 12.25, 0.4]], DARK, 1.6));
  put('jack', box(8.2, 11.5, 0, 9.4, 11.95, 0.2, BLUE) + box(8.3, 11.6, 0.2, 8.6, 11.85, 0.4, BLUE) + line([9.3, 11.72, 0.2], [10.2, 11.72, 0.95], DARK, 2) + dot([10.2, 11.72, 0.95], 2.2, RED));
  put('compr', box(11.9, 11.4, 0.18, 13.1, 12.0, 0.85, BLUE) + dot([12.1, 12.0, 0.14], 3, DARK) + dot([12.9, 12.0, 0.14], 3, DARK) + path([[12.5, 11.7, 0.85], [12.2, 12.4, 0.6], [11.5, 12.8, 0.05], [10.9, 12.6, 0.05]], DARK, 1.4) + box(10.55, 12.5, 0, 10.9, 12.68, 0.22, STEEL) + line([10.6, 12.6, 0.22], [10.45, 12.6, 0.42], STEEL.r, 2));
  put('fuel', box(6.4, 12.2, 0, 6.95, 12.6, 0.62, REDM) + line([6.55, 12.4, 0.62], [6.8, 12.4, 0.72], DARK, 2) + line([6.5, 12.602, 0.2], [6.85, 12.602, 0.45], '#ffd9da', 1.2));
  put('wash', (() => { const [cx, cy] = P(2.9, 12.3, 0); return `<path d="M${f(cx - 8)},${f(cy - 11)}L${f(cx - 6)},${f(cy)}A6,3 0 0 0 ${f(cx + 6)},${f(cy)}L${f(cx + 8)},${f(cy - 11)}Z" fill="#6fa8e8"/><ellipse cx="${f(cx)}" cy="${f(cy - 11)}" rx="8" ry="3.6" fill="#bfe3fb"/><circle cx="${f(cx - 2)}" cy="${f(cy - 13)}" r="3" fill="#ffffff"/><circle cx="${f(cx + 3)}" cy="${f(cy - 12.5)}" r="2.2" fill="#ffffff"/>`; })());
  put('go', (() => { const [cx, cy] = P(3.2, 9.25, 3.6); return [[-8, -30, RED], [4, -42, CAR.l], [14, -27, YELLOW]].map(([a, b, c]) => `<line x1="${f(cx)}" y1="${f(cy)}" x2="${f(cx + a)}" y2="${f(cy + b + 8)}" stroke="#9aa0ad" stroke-width=".7"/><circle cx="${f(cx + a)}" cy="${f(cy + b)}" r="9" fill="${c}"/><circle cx="${f(cx + a - 3)}" cy="${f(cy + b - 3)}" r="2.6" fill="#ffffff" opacity=".55"/>`).join(''); })());

  // чертёж будущей машины — пунктиром, пока его не закрыл настоящий кузов: цель видна с первого этапа
  const g = (list) => path(list, 'currentColor', 1, ' stroke-dasharray="3 4"');
  put('garage', `<g class="h-ghost">${g([...SIDE[0].slice(0, 3), [9.3, BELT], [9.9, COWL], [12.1, 2.05], [X1, 1.55], [X1, ZB], [X0, ZB]].map(([x, z]) => [x, Y1, z])) + g([[X1, Y1, ZB], [X1, Y0, ZB], [X1, Y0, 1.55], [12.1, Y0, 2.05], [9.9, Y0, COWL]]) + g([[X1, Y1, 1.55], [X1, Y0, 1.55]]) + g([[12.1, Y1, 2.05], [12.1, Y0, 2.05]])}</g>`, 'ls1');
  put('garage', `<g class="h-ghost">${g([GH[0][0], GH[0][3], GH[2][2], GH[2][1]]) + g([GH[2][2], [8.3, Y0 + IN, 3.55], [9.9, Y0, COWL], [9.9, Y1, COWL]]) + g([GH[0][3], [2.9, Y0 + IN, 3.45], [8.3, Y0 + IN, 3.55]])}</g>`, 'pill1');
  put('garage', `<g class="h-ghost">${[XR, XF].map((x) => disc('L', [x, Y1, RW], RW, 'none', ' stroke="currentColor" stroke-width="1" stroke-dasharray="3 4"')).join('')}</g>`, 'arm3');
}

export const car = makeScene('Машина', timeline, geometry);
