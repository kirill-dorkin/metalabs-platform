// Дом, который строится по мере учёбы (кабинет ученика, docs/UX.md §5ч): 200 этапов стройки, рисунок — SVG в изометрии.
// Чистый модуль без DOM (работает и в тестах Node): STAGES — подписи этапов, houseSvg(этап) — рисунок.
// У детали два независимых свойства: этап, на котором она появляется, и место в очереди рисования (дальнее — раньше).
// Дальние стены кладут раньше ближних и рисуют раньше; окна ставят позже крыши, а рисуют до неё (свес крыши их перекрывает).

export const TOTAL = 200;

// ───────── проекция: x — вправо-вниз, y — влево-вниз, z — вверх; видны верх, левая грань (+y) и правая (+x)
const U = 20, ZS = 1.1;
const P = (x, y, z = 0) => [(x - y) * U, (x + y) * U / 2 - z * U * ZS];
const f = (n) => Math.round(n * 10) / 10;
const pts = (list) => list.map((p) => { const [a, b] = P(...p); return f(a) + ',' + f(b); }).join(' ');
// обводка цветом заливки закрывает волосяные щели между соседними гранями
const poly = (list, fill, more = '') => `<polygon points="${pts(list)}" fill="${fill}" stroke="${fill}" stroke-width=".7" stroke-linejoin="round"${more}/>`;
const line = (a, b, stroke, w = 1, more = '') => { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${more}/>`; };
const dot = (p, r, fill, more = '') => { const [x, y] = P(...p); return `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}"${more}/>`; };
const faceL = (x0, x1, y, z0, z1, fill, more) => poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], fill, more); // грань, обращённая к нам слева (плоскость y)
const faceR = (x, y0, y1, z0, z1, fill, more) => poly([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], fill, more); // справа (плоскость x)
const faceT = (x0, y0, x1, y1, z, fill, more) => poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], fill, more);
const box = (x0, y0, z0, x1, y1, z1, m) => faceL(x0, x1, y1, z0, z1, m.l) + faceR(x1, y0, y1, z0, z1, m.r) + faceT(x0, y0, x1, y1, z1, m.t);
// рамка с проёмом в плоскости стены: внешний прямоугольник минус внутренние (evenodd)
const ring = (quads, fill) => `<path fill-rule="evenodd" fill="${fill}" d="${quads.map((q) => 'M' + pts(q).split(' ').join('L') + 'Z').join('')}"/>`;
const M = (t, l, r) => ({ t, l, r });

// ───────── материалы (верх — светлее, левая грань — основной тон, правая — в тени)
const GRASS = M('#a9d68c', '#8fc274', '#7eb264'), SOIL = M('#b98d68', '#a47a58', '#8d684b');
const DUG = '#8f6a4c', SAND = '#e6d3a3';
const CONCRETE = M('#dcdee3', '#c6c9d0', '#b0b4bc');
const BRICK = [M('#e0a07c', '#d18a64', '#b9734f'), M('#dc9973', '#c9805b', '#b06a48')], JOINT = '#a8623f';
const PLASTER = M('#fbf7ef', '#f6f1e7', '#e2dbcd'), SILL = '#eceae4';
const WOOD = M('#d9b98a', '#c9a577', '#b08d60'), RAFTER = '#b98f5e';
const TILE = ['#5d677c', '#535d72'], TILE_FAR = '#485164', TRIM = M('#fbf7ef', '#f3eee4', '#ddd6c8');
const FRAME = '#ffffff', GLASS = ['#a9d4f3', '#8ec2e8'], LIT = ['#ffdd82', '#f5c95f'], DOOR = '#ffd84d', DOOR_D = '#e6bd2e';
const STONE = '#e7e2d8', PAVE = '#d5d8de', PAVE_J = '#bfc3ca';
const FENCE = M('#fbf7ef', '#f3eee4', '#dcd5c7'), TRUNK = M('#a37a58', '#8f6a4c', '#785840');
const LEAF = ['#5fa55a', '#6fb568', '#84c67c'], FIR = ['#3f8a63', '#337352'];
const CAR = M('#8a70ff', '#7152f7', '#5a3fd6'), CAR_TOP = M('#9a85ff', '#7d62f8', '#6247dc'), DARK = '#2a2a32';
const RED = '#e5484d', YELLOW = '#ffd84d';

// ───────── размеры дома
const PLOT = 14;
const HX0 = 2.5, HX1 = 9.5, HY0 = 2.5, HY1 = 8.5, T = 0.35;   // стены снаружи и их толщина
const ZF = 0.5, CH = 0.45, ROWS = 6;                           // верх фундамента, высота ряда, рядов на этаж
const Z1 = ZF + ROWS * CH, Z2 = Z1 + 0.2, ZE = Z2 + ROWS * CH; // верх первого этажа, пол второго, карниз
const YM = (HY0 + HY1) / 2, RH = 2.3, K = RH / (HY1 - YM);     // конёк вдоль x
const OV = 0.45, OX = 0.35, RX0 = HX0 - OX, RX1 = HX1 + OX, YE = HY1 + OV, YFAR = HY0 - OV;
const roofZ = (y) => ZE + RH - Math.abs(y - YM) * K;
const DEPTH = 0.2, DZ = 0.18; // окно утоплено в проём: через проём видна его часть со сдвигом (остальное закрыто откосом)

// проёмы: вдоль стены [от, до], ряды кладки [с, по] включительно
const OPEN = {
  C1: [[3.4, 4.8, 3, 5, 'w'], [5.5, 6.6, 1, 5, 'd'], [7.3, 8.7, 3, 5, 'w']],
  C2: [[3.4, 4.8, 3, 5, 'w'], [5.35, 6.75, 3, 5, 'w'], [7.3, 8.7, 3, 5, 'w']],
  D1: [[3.5, 4.8, 3, 5, 'w'], [6.2, 7.5, 3, 5, 'w']],
  D2: [[3.5, 4.8, 3, 5, 'w'], [6.2, 7.5, 3, 5, 'w']],
};
const baseOf = (floor) => (floor === 1 ? ZF : Z2);
const openZ = (floor, o) => [baseOf(floor) + (o[2] - 1) * CH, baseOf(floor) + o[3] * CH];

// ───────── этапы по порядку стройки: [ключ, подпись]
const WALLS = ['A', 'B', 'D', 'C'];
function timeline() {
  const t = [];
  const add = (key, name) => t.push({ key, name });
  const many = (p, n, name) => { for (let i = 1; i <= n; i++) add(p + i, `${name} ${i} из ${n}`); };
  add('plot', 'Участок: здесь будет ваш дом');
  add('sign', 'Табличка «Стройка началась»');
  many('peg', 4, 'Разметка: колышек');
  add('string', 'Разметка: шнур по колышкам');
  many('dig', 4, 'Котлован: часть');
  many('sand', 2, 'Песчаная подушка: часть');
  many('fb', 16, 'Фундамент: блок');
  many('slab', 6, 'Плита пола: часть');
  for (const [fl, word] of [[1, 'Первый'], [2, 'Второй']]) {
    for (let c = 1; c <= ROWS; c++) WALLS.forEach((w, i) => add(`w${fl}${w}${c}`, `${word} этаж: ряд ${c} из ${ROWS}, стена ${i + 1} из 4`));
    many(fl === 1 ? 'ceil' : 'top', 4, fl === 1 ? 'Перекрытие: плита' : 'Чердачное перекрытие: плита');
  }
  many('gf', 3, 'Дальний фронтон: часть');
  many('gn', 3, 'Ближний фронтон: часть');
  many('raft', 7, 'Стропила: пара');
  many('far', 2, 'Дальний скат крыши: половина');
  many('lath', 3, 'Обрешётка: часть');
  many('tile', 10, 'Черепица: ряд');
  add('ridge', 'Конёк крыши');
  many('chim', 3, 'Труба: часть');
  add('plC1', 'Штукатурка: фасад, первый этаж'); add('plD1', 'Штукатурка: боковая стена, первый этаж');
  add('plC2', 'Штукатурка: фасад, второй этаж'); add('plD2', 'Штукатурка: боковая стена, второй этаж');
  add('plG', 'Штукатурка: фронтон');
  let n = 0;
  for (const k of ['C1', 'D1', 'C2', 'D2']) OPEN[k].forEach((o, i) => { if (o[4] === 'w') { n++; add(`fr${k}${i}`, `Окно ${n} из 9: рама`); add(`gl${k}${i}`, `Окно ${n} из 9: стекло`); } });
  add('atticw', 'Чердачное окно');
  add('doorfr', 'Входная дверь: коробка'); add('door', 'Входная дверь');
  many('step', 2, 'Крыльцо: ступень'); add('canopy', 'Козырёк над дверью'); add('lamp', 'Фонарь у двери');
  add('flow1', 'Цветы на окнах: фасад'); add('flow2', 'Цветы на окнах: боковая стена');
  add('gutter', 'Водосток');
  many('solar', 4, 'Солнечная панель');
  add('light1', 'Свет на первом этаже'); add('light2', 'Свет на втором этаже');
  add('smoke', 'Отопление: дым из трубы');
  many('path', 5, 'Дорожка: плита');
  many('drive', 3, 'Площадка для машины: часть');
  add('lawn', 'Газон подстрижен');
  many('fl', 2, 'Забор слева: секция'); add('gate', 'Калитка'); many('fm', 3, 'Забор у дорожки: секция'); many('fr', 4, 'Забор справа: секция');
  add('mailbox', 'Почтовый ящик');
  for (const [k, young, grown] of [['t1', 'Ель: саженец', 'Ель выросла'], ['t2', 'Яблоня: саженец', 'Яблоня выросла'], ['t3', 'Орех: саженец', 'Орех вырос']]) { add(k + 'a', young); add(k + 'b', grown); }
  many('bush', 4, 'Куст');
  many('bed', 2, 'Клумба');
  add('bench', 'Скамейка');
  many('glamp', 2, 'Садовый фонарь');
  add('car', 'Машина у дома');
  add('party', 'Новоселье: дом готов');
  return t;
}

// ───────── детали в порядке рисования: put(этап, svg, [скрыть с этапа])
function geometry(put) {
  // участок: пласт земли с травой
  put('plot', box(0, 0, -1.2, PLOT, PLOT, -0.16, SOIL) + box(0, 0, -0.16, PLOT, PLOT, 0, GRASS));

  put('lawn', Array.from({ length: 7 }, (_, i) => faceT(0, i * 2, PLOT, i * 2 + 1, 0.004, '#b4dd98')).join(''));

  // земля: котлован, песок, дорожка, площадка, клумбы — плоские, поэтому раньше всего, что на них стоит
  const DX0 = HX0 - 0.25, DX1 = HX1 + 0.25, DY0 = HY0 - 0.25, DY1 = HY1 + 0.25, dxm = (DX0 + DX1) / 2, dym = (DY0 + DY1) / 2;
  [[DX0, DY0, dxm, dym], [dxm, DY0, DX1, dym], [DX0, dym, dxm, DY1], [dxm, dym, DX1, DY1]].forEach((q, i) => put('dig' + (i + 1), faceT(...q, 0.01, DUG)));
  put('sand1', faceT(DX0 + 0.1, DY0 + 0.1, DX1 - 0.1, dym, 0.02, SAND)); put('sand2', faceT(DX0 + 0.1, dym, DX1 - 0.1, DY1 - 0.1, 0.02, SAND));
  for (let i = 0; i < 5; i++) { const y = 9.6 + i * 0.8; put('path' + (i + 1), faceT(5.6, y, 6.5, y + 0.6, 0.02, STONE) + line([5.6, y + 0.6, 0.02], [6.5, y + 0.6, 0.02], '#cfc9bc', 1)); }
  [[3.4, 4.9], [4.9, 6.4], [6.4, 7.9]].forEach(([a, b], i) => put('drive' + (i + 1), faceT(10.3, a, 13.5, b, 0.02, PAVE) + line([10.3, b, 0.02], [13.5, b, 0.02], PAVE_J, 1) + line([11.9, a, 0.02], [11.9, b, 0.02], PAVE_J, 1)));
  const bed = (x, y) => { const [cx, cy] = P(x, y, 0.02); return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="22" ry="11" fill="${DUG}"/>` + [[-12, 0, '#ff8fb1'], [-4, -4, YELLOW], [5, 2, '#ffffff'], [12, -2, '#ff8fb1'], [0, 4, '#ff8fb1'], [8, -5, YELLOW], [-8, 4, '#ffffff']].map(([a, b, c]) => `<circle cx="${f(cx + a)}" cy="${f(cy + b - 3)}" r="2.6" fill="${c}"/><circle cx="${f(cx + a)}" cy="${f(cy + b)}" r="1.6" fill="${LEAF[0]}"/>`).join(''); };
  put('bed1', bed(4.3, 11.6)); put('bed2', bed(7.9, 11.6));
  // куча земли из котлована и табличка — уходят, когда начинается двор
  { const [cx, cy] = P(11.6, 10.4); put('dig1', `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="27" ry="12" fill="${SOIL.r}"/><ellipse cx="${f(cx - 2)}" cy="${f(cy - 6)}" rx="19" ry="9" fill="${SOIL.l}"/><ellipse cx="${f(cx - 4)}" cy="${f(cy - 11)}" rx="10" ry="5" fill="${SOIL.t}"/>`, 'path1'); }

  // за домом: орех в дальнем правом углу
  tree(put, 't3', 12.3, 1.7, 34, false);

  // разметка: колышки по углам и шнур
  const PEG = [[HX0 - 0.4, HY0 - 0.4], [HX1 + 0.4, HY0 - 0.4], [HX0 - 0.4, HY1 + 0.4], [HX1 + 0.4, HY1 + 0.4]];
  PEG.forEach(([x, y], i) => put('peg' + (i + 1), box(x - 0.07, y - 0.07, 0, x + 0.07, y + 0.07, 0.5, WOOD) + faceT(x - 0.07, y - 0.07, x + 0.07, y + 0.07, 0.5, RED), 'fb1'));
  put('string', [[0, 1], [1, 3], [3, 2], [2, 0]].map(([a, b]) => line([...PEG[a], 0.42], [...PEG[b], 0.42], RED, 1)).join(''), 'fb1');

  // фундамент: дальние блоки → плита пола → ближние блоки
  const FX0 = HX0 - 0.1, FX1 = HX1 + 0.1, FY0 = HY0 - 0.1, FY1 = HY1 + 0.1, FT = 0.55;
  const cut = (a, b, n) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n]);
  const block = (x0, y0, x1, y1) => box(x0, y0, 0, x1, y1, ZF, CONCRETE) + line([x1, y1, 0], [x1, y1, ZF], CONCRETE.r, 0.8);
  cut(FY0, FY1, 4).forEach(([a, b], i) => put('fb' + (i + 1), block(FX0, a, FX0 + FT, b)));
  cut(FX0 + FT, FX1, 4).forEach(([a, b], i) => put('fb' + (i + 5), block(a, FY0, b, FY0 + FT)));
  cut(FY0 + FT, FY1 - FT, 6).forEach(([a, b], i) => put('slab' + (i + 1), box(FX0 + FT, a, 0.3, FX1 - FT, b, ZF, CONCRETE)));
  cut(FY0 + FT, FY1, 4).forEach(([a, b], i) => put('fb' + (i + 9), block(FX1 - FT, a, FX1, b)));
  cut(FX0, FX1 - FT, 4).forEach(([a, b], i) => put('fb' + (i + 13), block(a, FY1 - FT, b, FY1)));

  // стены: ряд кладки — отрезки между проёмами; швы — тонкие линии со сдвигом через ряд
  const joints = (a, b, c, at) => { let s = ''; for (let v = Math.ceil((a + 0.2) / 0.7) * 0.7 + (c % 2 ? 0 : 0.35); v < b - 0.2; v += 0.7) s += at(v); return s; };
  const segs = (a, b, open, c) => { const out = []; let from = a; for (const o of open.filter((o) => c >= o[2] && c <= o[3])) { out.push([from, o[0]]); from = o[1]; } out.push([from, b]); return out.filter(([p, q]) => q - p > 0.01); };
  const course = (wall, floor, c) => {
    const z0 = baseOf(floor) + (c - 1) * CH, z1 = z0 + CH, m = BRICK[c % 2], j = (a, b) => line(a, b, JOINT, 0.5, ' opacity=".55"');
    if (wall === 'A') return box(HX0, HY0, z0, HX0 + T, HY1, z1, m) + joints(HY0 + T, HY1, c, (v) => j([HX0 + T, v, z0], [HX0 + T, v, z1]));
    if (wall === 'B') return box(HX0 + T, HY0, z0, HX1, HY0 + T, z1, m) + joints(HX0 + T, HX1, c, (v) => j([v, HY0 + T, z0], [v, HY0 + T, z1]));
    if (wall === 'D') return segs(HY0, HY1 - T, OPEN['D' + floor], c).map(([a, b]) => box(HX1 - T, a, z0, HX1, b, z1, m) + joints(a, b, c, (v) => j([HX1, v, z0], [HX1, v, z1]))).join('');
    return segs(HX0, HX1, OPEN['C' + floor], c).map(([a, b]) => box(a, HY1 - T, z0, b, HY1, z1, m) + joints(a, b, c, (v) => j([v, HY1, z0], [v, HY1, z1]))).join('');
  };
  // штукатурка видимой стены этажа: полотно с проёмами, откосы и подоконники
  const plaster = (wall, floor) => {
    const z0 = baseOf(floor), z1 = z0 + ROWS * CH, open = OPEN[wall + floor].map((o) => [o, openZ(floor, o)]);
    if (wall === 'C') return ring([[[HX0, HY1, z0], [HX1, HY1, z0], [HX1, HY1, z1], [HX0, HY1, z1]], ...open.map(([o, [a, b]]) => [[o[0], HY1, a], [o[1], HY1, a], [o[1], HY1, b], [o[0], HY1, b]])], PLASTER.l)
      + open.map(([o, [a, b]]) => faceR(o[0], HY1 - T, HY1, a, b, PLASTER.r) + (o[4] === 'w' ? faceT(o[0], HY1 - T, o[1], HY1, a, SILL) : '')).join('');
    return ring([[[HX1, HY0, z0], [HX1, HY1, z0], [HX1, HY1, z1], [HX1, HY0, z1]], ...open.map(([o, [a, b]]) => [[HX1, o[0], a], [HX1, o[1], a], [HX1, o[1], b], [HX1, o[0], b]])], PLASTER.r)
      + open.map(([o, [a, b]]) => faceL(HX1 - T, HX1, o[0], a, b, PLASTER.l) + faceT(HX1 - T, o[0], HX1, o[1], a, SILL)).join('');
  };
  // окно в проёме: рама (с проёмом), потом стекло; свет — тёплая заливка поверх стекла
  const pane = (wall, o, [za, zb], inset) => {
    const a = o[0] + inset, b = o[1] - DEPTH - inset, z0 = za + inset, z1 = zb - DZ - inset;
    return wall === 'C' ? [[a, HY1 - DEPTH, z0], [b, HY1 - DEPTH, z0], [b, HY1 - DEPTH, z1], [a, HY1 - DEPTH, z1]] : [[HX1 - DEPTH, a, z0], [HX1 - DEPTH, b, z0], [HX1 - DEPTH, b, z1], [HX1 - DEPTH, a, z1]];
  };
  const mid = (q, i, k) => q[0].map((v, n) => v + (q[i][n] - v) * k);
  const glass = (wall, o, z, c) => {
    const q = pane(wall, o, z, 0.09), col = c[wall === 'C' ? 0 : 1];
    const a = mid(q, 1, 0.5), b = [a[0], a[1], q[2][2]];
    return poly(q, col) + poly([mid(q, 3, 0.55), mid(q, 1, 0.5).map((v, n) => (n === 2 ? q[3][2] : v)), mid(q, 1, 0.78).map((v, n) => (n === 2 ? q[3][2] : v)), mid(q, 3, 0.1)], '#ffffff', ' opacity=".28"')
      + line(a, b, FRAME, 1.6) + line(mid(q, 3, 0.55), [q[1][0], q[1][1], mid(q, 3, 0.55)[2]], FRAME, 1.2);
  };

  for (const floor of [1, 2]) {
    for (const w of ['A', 'B']) for (let c = 1; c <= ROWS; c++) put(`w${floor}${w}${c}`, course(w, floor, c));
    for (const w of ['D', 'C']) for (let c = 1; c <= ROWS; c++) put(`w${floor}${w}${c}`, course(w, floor, c));
    put('plD' + floor, plaster('D', floor)); put('plC' + floor, plaster('C', floor));
    for (const w of ['D', 'C']) OPEN[w + floor].forEach((o, i) => {
      const z = openZ(floor, o);
      if (o[4] === 'w') {
        put(`fr${w}${floor}${i}`, ring([pane(w, o, z, 0), pane(w, o, z, 0.09)], FRAME));
        put(`gl${w}${floor}${i}`, glass(w, o, z, GLASS));
        put('light' + floor, glass(w, o, z, LIT));
      } else {
        put('doorfr', ring([pane(w, o, z, 0), pane(w, o, z, 0.08)], FRAME));
        const q = pane(w, o, z, 0.08);
        put('door', poly(q, DOOR) + poly([mid(q, 1, 0.18).map((v, n) => (n === 2 ? q[0][2] + 0.25 : v)), mid(q, 1, 0.82).map((v, n) => (n === 2 ? q[0][2] + 0.25 : v)), mid(q, 1, 0.82).map((v, n) => (n === 2 ? q[3][2] - 0.25 : v)), mid(q, 1, 0.18).map((v, n) => (n === 2 ? q[3][2] - 0.25 : v))], DOOR_D, ' opacity=".5"')
          + dot([q[1][0] - 0.14, q[1][1], q[0][2] + 1.0], 1.8, DARK));
      }
    });
    if (floor === 1) cut(HY0, HY1, 4).forEach(([a, b], i) => put('ceil' + (i + 1), box(HX0, a, Z1, HX1, b, Z2, CONCRETE)));
    else cut(HY0 + T, HY1 - T, 4).forEach(([a, b], i) => put('top' + (i + 1), faceT(HX0 + T, a, HX1 - T, b, ZE - 0.02, CONCRETE.t) + line([HX0 + T, b, ZE - 0.02], [HX1 - T, b, ZE - 0.02], CONCRETE.l, 0.8)));
  }
  // цветы под окнами первого этажа
  for (const w of ['C', 'D']) put(w === 'C' ? 'flow1' : 'flow2', OPEN[w + 1].filter((o) => o[4] === 'w').map((o) => {
    const z = openZ(1, o)[0], a = o[0] + 0.05, b = o[1] - 0.05, at = (v, dz) => (w === 'C' ? [v, HY1 + 0.1, z + dz] : [HX1 + 0.1, v, z + dz]);
    return (w === 'C' ? box(a, HY1, z - 0.24, b, HY1 + 0.18, z - 0.04, WOOD) : box(HX1, a, z - 0.24, HX1 + 0.18, b, z - 0.04, WOOD))
      + [0.12, 0.3, 0.5, 0.7, 0.88].map((k, i) => dot(at(a + (b - a) * k, 0.02), 3.4, LEAF[i % 2]) + dot(at(a + (b - a) * k, 0.12), 2.6, ['#ff8fb1', YELLOW, '#ffffff'][i % 3])).join('');
  }).join(''));
  const GAB = [[ZE, ZE + RH / 3], [ZE + RH / 3, ZE + 2 * RH / 3], [ZE + 2 * RH / 3, ZE + RH]];
  GAB.forEach(([a, b], i) => put('gf' + (i + 1), gable(HX0 + T, a, b, BRICK[i % 2].r)));
  // ближний фронтон и его штукатурка, чердачное окно
  GAB.forEach(([a, b], i) => put('gn' + (i + 1), gable(HX1, a, b, BRICK[i % 2].r)));
  put('plG', gable(HX1, ZE, ZE + RH, PLASTER.r));
  put('atticw', faceR(HX1 + 0.01, YM - 0.42, YM + 0.42, ZE + 0.55, ZE + 1.35, FRAME) + faceR(HX1 + 0.02, YM - 0.33, YM + 0.33, ZE + 0.64, ZE + 1.26, GLASS[1]) + line([HX1 + 0.02, YM, ZE + 0.64], [HX1 + 0.02, YM, ZE + 1.26], FRAME, 1.4));
  put('light2', faceR(HX1 + 0.02, YM - 0.33, YM + 0.33, ZE + 0.64, ZE + 1.26, LIT[1]) + line([HX1 + 0.02, YM, ZE + 0.64], [HX1 + 0.02, YM, ZE + 1.26], FRAME, 1.4));

  // крыша: стропила → дальний скат (виден узкой полосой за коньком) → обрешётка → черепица → конёк
  const ridgeZ = ZE + RH, eaveZ = roofZ(YE);
  cut(RX0 + 0.3, RX1 - 0.3, 6).map(([a]) => a).concat(RX1 - 0.3).forEach((x, i) => put('raft' + (i + 1),
    line([x, YM, ridgeZ], [x, YFAR, eaveZ], RAFTER, 2.2) + line([x, YE, eaveZ], [x, YM, ridgeZ], RAFTER, 2.4) + (i === 0 ? line([RX0 + 0.3, YM, ridgeZ], [RX1 - 0.3, YM, ridgeZ], RAFTER, 2.6) : '')));
  cut(RX0, RX1, 2).forEach(([a, b], i) => put('far' + (i + 1), poly([[a, YM, ridgeZ], [b, YM, ridgeZ], [b, YFAR, eaveZ], [a, YFAR, eaveZ]], TILE_FAR)
    + (i === 1 ? poly([[RX1, YM, ridgeZ - 0.16], [RX1, YFAR, eaveZ - 0.16], [RX1, YFAR, eaveZ], [RX1, YM, ridgeZ]], TRIM.r) : '')));
  const band = (ya, yb, fill, more = '') => poly([[RX0, ya, roofZ(ya)], [RX1, ya, roofZ(ya)], [RX1, yb, roofZ(yb)], [RX0, yb, roofZ(yb)]], fill, more);
  cut(YE, YM, 3).forEach(([a, b], i) => put('lath' + (i + 1), band(a, b, WOOD.l) + line([RX0, b, roofZ(b)], [RX1, b, roofZ(b)], WOOD.r, 1)
    + (i === 0 ? faceL(RX0, RX1, YE, eaveZ - 0.16, eaveZ, TRIM.l) : '') + poly([[RX1, a, roofZ(a) - 0.16], [RX1, b, roofZ(b) - 0.16], [RX1, b, roofZ(b)], [RX1, a, roofZ(a)]], TRIM.r)));
  cut(YE, YM, 10).forEach(([a, b], i) => put('tile' + (i + 1), band(a, b, TILE[i % 2]) + line([RX0, a, roofZ(a)], [RX1, a, roofZ(a)], '#414a5c', 0.9)));
  put('ridge', line([RX0, YM, ridgeZ + 0.03], [RX1, YM, ridgeZ + 0.03], '#3c4455', 3.4));
  // труба выходит из ближнего ската: низ граней идёт по скату
  const CX0 = 7.5, CX1 = 8.3, CY0 = 5.85, CY1 = 6.55, chim = (z0, z1, first) => {
    const b = BRICK[0], la = first ? roofZ(CY1) : z0, ra = first ? roofZ(CY0) : z0;
    return poly([[CX0, CY1, la], [CX1, CY1, la], [CX1, CY1, z1], [CX0, CY1, z1]], b.l) + poly([[CX1, CY0, ra], [CX1, CY1, la], [CX1, CY1, z1], [CX1, CY0, z1]], b.r) + faceT(CX0, CY0, CX1, CY1, z1, b.t);
  };
  put('chim1', chim(0, 8.75, true)); put('chim2', chim(8.75, 9.3, false));
  put('chim3', box(CX0 - 0.08, CY0 - 0.08, 9.3, CX1 + 0.08, CY1 + 0.08, 9.45, CONCRETE) + faceT(CX0 + 0.15, CY0 + 0.15, CX1 - 0.15, CY1 - 0.15, 9.46, DARK));
  put('smoke', [[7.95, 6.2, 9.95, 7], [8.2, 6.2, 10.5, 10], [8.6, 6.2, 11.15, 13]].map(([x, y, z, r], i) => dot([x, y, z], r, '#cfd3da', ` opacity="${0.85 - i * 0.2}"`)).join(''));
  cut(3.0, 6.6, 4).forEach(([a, b], i) => {
    const ya = YE - 3.2 * (YE - YM) / 10, yb = YE - 7.4 * (YE - YM) / 10, q = [[a + 0.06, ya, roofZ(ya) + 0.05], [b - 0.06, ya, roofZ(ya) + 0.05], [b - 0.06, yb, roofZ(yb) + 0.05], [a + 0.06, yb, roofZ(yb) + 0.05]];
    put('solar' + (i + 1), poly(q, '#26324d') + line(mid(q, 1, 0.5), mid(q, 1, 0.5).map((v, n) => (n === 1 ? yb : n === 2 ? q[2][2] : v)), '#52669a', 0.8) + line(mid(q, 3, 0.5), mid(q, 3, 0.5).map((v, n) => (n === 0 ? q[1][0] : v)), '#52669a', 0.8));
  });
  put('gutter', line([RX0, YE, eaveZ - 0.1], [RX1, YE, eaveZ - 0.1], '#8f96a3', 2.6) + line([RX1 - 0.05, YE, eaveZ - 0.12], [HX1 + 0.07, HY1 + 0.07, ZE - 0.55], '#8f96a3', 2.2) + line([HX1 + 0.07, HY1 + 0.07, ZE - 0.55], [HX1 + 0.07, HY1 + 0.07, 0.15], '#8f96a3', 2.2));

  // у фасада: крыльцо, козырёк, фонарь
  put('step1', box(5.2, HY1, 0, 6.9, HY1 + 0.95, 0.25, CONCRETE)); put('step2', box(5.3, HY1, 0.25, 6.8, HY1 + 0.5, ZF, CONCRETE));
  put('canopy', box(5.2, HY1, 2.98, 6.9, HY1 + 0.85, 3.08, M(TILE[0], '#454e60', '#3c4455')));
  put('lamp', dot([6.95, HY1 + 0.05, 2.35], 8, YELLOW, ' opacity=".28"') + dot([6.95, HY1 + 0.05, 2.35], 3.2, YELLOW));

  // двор перед домом — от дальнего к ближнему
  bush(put, 'bush1', 3.2, 9.25); bush(put, 'bush2', 8.2, 9.25);
  put('bench', box(1.9, 10.55, 0.45, 3.4, 10.63, 0.98, WOOD) + box(1.9, 10.55, 0.36, 3.4, 11.0, 0.46, WOOD) + box(1.95, 10.9, 0, 2.05, 11.0, 0.36, TRUNK) + box(3.25, 10.9, 0, 3.35, 11.0, 0.36, TRUNK));
  tree(put, 't1', 1.7, 12.1, 0, true);
  // машина: кузов, кабина со стёклами, колёса
  put('car', box(10.9, 3.8, 0.3, 12.7, 7.4, 0.95, CAR) + box(11.05, 4.7, 0.95, 12.55, 6.7, 1.52, CAR_TOP)
    + faceR(12.56, 4.85, 6.55, 1.02, 1.44, '#cfe6fb') + faceL(11.2, 12.4, 6.71, 1.02, 1.44, '#e2f1fd') + dot([12.72, 4.6, 0.3], 7, DARK) + dot([12.72, 4.6, 0.3], 3, '#9aa0ad') + dot([12.72, 6.65, 0.3], 7, DARK) + dot([12.72, 6.65, 0.3], 3, '#9aa0ad')
    + faceL(11.05, 11.4, 7.41, 0.62, 0.8, YELLOW) + faceL(12.2, 12.55, 7.41, 0.62, 0.8, YELLOW));
  bush(put, 'bush3', 10.1, 8.9);
  [[6.95, 10.4], [6.95, 12.2]].forEach(([x, y], i) => put('glamp' + (i + 1), box(x - 0.04, y - 0.04, 0, x + 0.04, y + 0.04, 0.8, M(DARK, '#3a3a44', DARK)) + dot([x, y, 0.92], 8, YELLOW, ' opacity=".28"') + dot([x, y, 0.92], 3.4, YELLOW)));
  tree(put, 't2', 12.2, 12.3, 24, false, true);
  bush(put, 'bush4', 9.3, 12.6);
  put('sign', box(11.55, 10.98, 0, 11.65, 11.08, 1.1, WOOD) + faceL(10.9, 12.3, 11.1, 0.95, 1.8, '#ffffff') + faceL(10.9, 12.3, 11.11, 1.62, 1.8, YELLOW) + line([11.1, 11.12, 1.4], [12.1, 11.12, 1.4], '#9aa0ad', 1.4) + line([11.1, 11.12, 1.18], [11.8, 11.12, 1.18], '#9aa0ad', 1.4), 'path1');

  // забор по ближним краям: слева — с калиткой у дорожки, справа — с проездом у площадки
  const YF = 13.5, XF = 13.5;
  const fenceX = (a, b) => { let s = box(a, YF, 0, a + 0.12, YF + 0.12, 0.9, FENCE) + faceL(a, b, YF + 0.06, 0.24, 0.34, FENCE.r) + faceL(a, b, YF + 0.06, 0.58, 0.68, FENCE.r); for (let x = a + 0.22; x < b - 0.1; x += 0.27) s += faceL(x, x + 0.15, YF + 0.08, 0.08, 0.8, FENCE.l); return s + box(b - 0.12, YF, 0, b, YF + 0.12, 0.9, FENCE); };
  const fenceY = (a, b) => { let s = box(XF, a, 0, XF + 0.12, a + 0.12, 0.9, FENCE) + faceR(XF + 0.06, a, b, 0.24, 0.34, FENCE.l) + faceR(XF + 0.06, a, b, 0.58, 0.68, FENCE.l); for (let y = a + 0.22; y < b - 0.1; y += 0.27) s += faceR(XF + 0.08, y, y + 0.15, 0.08, 0.8, FENCE.r); return s + box(XF, b - 0.12, 0, XF + 0.12, b, 0.9, FENCE); };
  [[0.5, 3.2], [8.0, 9.85], [9.85, 11.7], [11.7, 13.62]].forEach(([a, b], i) => put('fr' + (i + 1), fenceY(a, b)));
  [[0.5, 2.85], [2.85, 5.2]].forEach(([a, b], i) => put('fl' + (i + 1), fenceX(a, b)));
  put('gate', box(5.2, YF, 0, 5.34, YF + 0.14, 1.15, FENCE) + faceL(5.4, 6.7, YF + 0.07, 0.12, 0.78, WOOD.l) + line([5.4, YF + 0.08, 0.12], [6.7, YF + 0.08, 0.78], WOOD.r, 1.2) + box(6.76, YF, 0, 6.9, YF + 0.14, 1.15, FENCE));
  [[6.9, 9.1], [9.1, 11.3], [11.3, 13.5]].forEach(([a, b], i) => put('fm' + (i + 1), fenceX(a, b)));
  put('mailbox', box(7.2, 13.0, 0, 7.28, 13.08, 0.95, TRUNK) + box(7.05, 12.92, 0.95, 7.43, 13.16, 1.22, M('#ffe680', YELLOW, DOOR_D)));
  put('party', [[7.0, 13.0, 2.75, RED], [7.45, 13.0, 3.05, CAR.l], [7.25, 13.3, 3.3, YELLOW]].map(([x, y, z, c]) => line([7.24, 13.04, 1.22], [x, y, z - 0.35], '#9aa0ad', 0.7) + dot([x, y, z], 9, c) + dot([x - 0.12, y, z + 0.14], 2.6, '#ffffff', ' opacity=".55"')).join(''));

  // чертёж будущего дома — пунктиром, пока настоящие стены и крыша его не закрыли: цель видна с первого этапа
  const g = (a, b) => line(a, b, 'currentColor', 1, ' stroke-dasharray="3 4"');
  put('plot', `<g class="h-ghost">${g([HX0, HY1, ZF], [HX1, HY1, ZF]) + g([HX1, HY1, ZF], [HX1, HY0, ZF]) + g([HX0, HY1, ZF], [HX0, HY1, ZE]) + g([HX1, HY1, ZF], [HX1, HY1, ZE]) + g([HX1, HY0, ZF], [HX1, HY0, ZE]) + g([HX0, HY1, ZE], [HX1, HY1, ZE])}</g>`, 'w2C6');
  put('plot', `<g class="h-ghost">${g([HX1, HY1, ZE], [HX1, YM, ridgeZ]) + g([HX1, YM, ridgeZ], [HX1, HY0, ZE]) + g([HX0, YM, ridgeZ], [HX1, YM, ridgeZ]) + g([HX0, HY1, ZE], [HX0, YM, ridgeZ])}</g>`, 'tile10');
}

// фронтон в плоскости x: полоса треугольника между высотами
function gable(x, za, zb, fill) {
  const y = (z, side) => YM + side * (HY1 - YM) * (1 - (z - ZE) / RH);
  return poly([[x, y(za, -1), za], [x, y(za, 1), za], [x, y(zb, 1), zb], [x, y(zb, -1), zb]], fill);
}
function bush(put, key, x, y) {
  const [cx, cy] = P(x, y);
  put(key, `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="15" ry="6" fill="#00000014"/><circle cx="${f(cx - 7)}" cy="${f(cy - 7)}" r="9" fill="${LEAF[0]}"/><circle cx="${f(cx + 6)}" cy="${f(cy - 8)}" r="10" fill="${LEAF[1]}"/><circle cx="${f(cx)}" cy="${f(cy - 13)}" r="8" fill="${LEAF[2]}"/>`);
}
// дерево: саженец (этап «a») сменяется взрослым (этап «b»); ель — ярусами, лиственное — кроной из кругов
function tree(put, key, x, y, r, fir, apples) {
  const [cx, cy] = P(x, y), shadow = (rx) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${rx}" ry="${f(rx * 0.42)}" fill="#00000014"/>`;
  const tier = (w, top, bottom) => `<polygon points="${f(cx)},${f(cy - top)} ${f(cx - w)},${f(cy - bottom)} ${f(cx)},${f(cy - bottom + w * 0.28)}" fill="${FIR[0]}"/><polygon points="${f(cx)},${f(cy - top)} ${f(cx + w)},${f(cy - bottom)} ${f(cx)},${f(cy - bottom + w * 0.28)}" fill="${FIR[1]}"/>`;
  if (fir) {
    put(key + 'a', shadow(8) + box(x - 0.05, y - 0.05, 0, x + 0.05, y + 0.05, 0.3, TRUNK) + tier(8, 34, 8), key + 'b');
    put(key + 'b', shadow(20) + box(x - 0.1, y - 0.1, 0, x + 0.1, y + 0.1, 0.6, TRUNK) + tier(22, 52, 10) + tier(18, 72, 32) + tier(13, 92, 54));
    return;
  }
  put(key + 'a', shadow(8) + box(x - 0.04, y - 0.04, 0, x + 0.04, y + 0.04, 0.8, TRUNK) + `<circle cx="${f(cx)}" cy="${f(cy - 22)}" r="9" fill="${LEAF[1]}"/><circle cx="${f(cx - 3)}" cy="${f(cy - 25)}" r="5" fill="${LEAF[2]}"/>`, key + 'b');
  const k = r / 30;
  put(key + 'b', shadow(r * 0.8) + box(x - 0.12, y - 0.12, 0, x + 0.12, y + 0.12, 1.5, TRUNK)
    + [[0, -52, 30, 0], [-17, -40, 21, 1], [15, -62, 19, 1], [-4, -70, 17, 2]].map(([a, b, rr, c]) => `<circle cx="${f(cx + a * k)}" cy="${f(cy + b * k)}" r="${f(rr * k)}" fill="${LEAF[c]}"/>`).join('')
    + (apples ? [[-14, -34], [6, -44], [18, -58], [-6, -62], [-22, -50], [10, -74]].map(([a, b]) => `<circle cx="${f(cx + a * k)}" cy="${f(cy + b * k)}" r="2.6" fill="${RED}"/>`).join('') : ''));
}

// ───────── сборка: этапы и детали один раз
const built = (() => {
  const stages = timeline();
  const at = Object.fromEntries(stages.map((s, i) => [s.key, i + 1]));
  const pieces = [];
  geometry((key, svg, until) => {
    if (!at[key] || (until && !at[until])) throw new Error('Дом: нет этапа ' + (at[key] ? until : key));
    pieces.push({ s: at[key], u: until ? at[until] : Infinity, svg });
  });
  const drawn = new Set(pieces.map((p) => p.s));
  const empty = stages.filter((s, i) => !drawn.has(i + 1)).map((s) => s.key);
  if (stages.length !== TOTAL || empty.length) throw new Error(`Дом: этапов ${stages.length} (нужно ${TOTAL}), без рисунка: ${empty.join(', ') || 'нет'}`);
  return { stages, pieces };
})();

export const STAGES = built.stages.map((s) => ({ name: s.name }));
export const stageName = (n) => STAGES[Math.max(1, Math.min(TOTAL, Math.round(n))) - 1].name;

// Рисунок дома на этапе stage. from < stage — детали новых этапов помечены классом «new» с задержкой: стройка проигрывается.
export function houseSvg(stage, { from } = {}) {
  const n = Math.max(1, Math.min(TOTAL, Math.round(Number(stage) || 1)));
  const since = from ?? n; // по умолчанию — без движения
  const step = Math.max(10, Math.min(90, 2400 / Math.max(1, n - since)));
  const body = built.pieces.filter((p) => p.s <= n && n < p.u).map((p) => (p.s > since
    ? `<g class="h-new" style="animation-delay:${Math.round((p.s - since - 1) * step)}ms">${p.svg}</g>` : p.svg)).join('');
  return `<svg class="house" viewBox="-292 -128 584 440" role="img" aria-label="Дом: этап ${n} из ${TOTAL}. ${stageName(n)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}
