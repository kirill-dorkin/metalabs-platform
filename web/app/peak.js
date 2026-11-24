// Вершина — картинка для любой цели (кабинет ученика, docs/UX.md §5э): гора видна сразу, ученик прокладывает к вершине тропу.
// 200 этапов — то, что делают люди на пути: участки тропы, лестницы, мост, лагеря, перила, флаг. Фигурка стоит там, куда он дошёл.
// Лес, луга, скалы и снег нарисованы с первого этапа: по ним видно, где какой участок пути. Движок рисунка — scene.js.
import { P, f, poly, line, dot, faceL, faceR, faceT, box, M, makeScene, GRASS, SOIL, WOOD, TRUNK, FIR, LEAF, DARK, RED, YELLOW, CAR } from './scene.js';

// ───────── гора: ярусы от долины до вершины. a, b — дальний и ближний край квадрата, z — высота верха
const LV = [[0, 14, 0], [0.7, 11.3, 1.3], [1.4, 10.1, 2.6], [2.1, 9.0, 3.9], [2.8, 7.9, 5.2], [3.5, 6.9, 6.5], [4.2, 5.9, 7.8]].map(([a, b, z]) => ({ a, b, z }));
const CAP = { a: 4.7, b: 5.4, z: 8.4 }; // сама вершина — уступ на верхнем ярусе
const SECT = ['Долина', 'Лес', 'Луга', 'Скалы', 'Снега', 'Ледник'];
const ROCK = [null, M('#93c97c', '#7c9f62', '#6b8c54'), M('#b7dc8f', '#8f9b73', '#7b8863'), M('#c9c4b8', '#a9a398', '#938d82'),
  M('#eef2f7', '#b3b0aa', '#9d9a94'), M('#f6f9fc', '#cfdbe8', '#b9c8d8'), M('#ffffff', '#e3ebf3', '#cdd9e5')];
const PATH = ['#e6d3a3', '#e2cd9b', '#e9d8ab', '#ded7c9', '#c2cddc', '#b6c4d7', '#b6c4d7'], PEBBLE = ['#c9b27c', '#c3ab76', '#cdb682', '#bdb5a5', '#9fb0c6', '#93a6bf', '#93a6bf'];
const STEP = [M('#d9c9a3', '#c4b38c', '#ad9c77'), M('#d9c9a3', '#c4b38c', '#ad9c77'), M('#d6d1c6', '#bcb6aa', '#a59f94'), M('#d6d1c6', '#bcb6aa', '#a59f94'), M('#eef3f8', '#cdd8e4', '#b8c6d5'), M('#eef3f8', '#cdd8e4', '#b8c6d5')];
const WATER = '#8ec9ee', FELT = '#f3ede0', FELT_D = '#ddd5c4', TENT = [M('#ffe680', YELLOW, '#e6bd2e'), M('#ff9a8f', '#f0625f', '#cf4a4c')];

// тропа: по уступу яруса k — от места, куда привела лестница снизу, до угла и дальше до следующей лестницы; на чётных ярусах — справа налево
const cOf = (k) => (k === 0 ? 12.9 : LV[k].b - 0.4);          // линия тропы на ярусе
const sOf = (k) => (k < 5 ? LV[k + 2].a + 0.7 : 5.05);        // где лестница на следующий ярус
const TILES = [49, 37, 28, 20, 13, 7];                        // участков тропы на ярусе
const START = 1.6, HALF = 0.17;                               // начало тропы в долине; полуширина тропы

// точка тропы яруса k на доле пути t (0…1) и длина тропы
function legs(k) {
  const c = cOf(k), from = k === 0 ? START : sOf(k - 1), to = sOf(k);
  const pts = k % 2 === 0 ? [[c, from], [c, c], [to, c]] : [[from, c], [c, c], [c, to]];
  const l1 = Math.abs(pts[1][0] - pts[0][0]) + Math.abs(pts[1][1] - pts[0][1]), l2 = Math.abs(pts[2][0] - pts[1][0]) + Math.abs(pts[2][1] - pts[1][1]);
  const at = (t) => { const d = t * (l1 + l2), [p, q, k2] = d <= l1 ? [pts[0], pts[1], d / l1] : [pts[1], pts[2], (d - l1) / l2]; return [p[0] + (q[0] - p[0]) * k2, p[1] + (q[1] - p[1]) * k2]; };
  return { pts, at, corner: l1 / (l1 + l2) };
}

// ───────── рисунки предметов
const flat = (p, A, B, fill, more = '') => { const [x, y] = P(...p); return `<circle r="1" fill="${fill}" transform="matrix(${f(20 * A)} ${f(10 * A)} ${f(-20 * B)} ${f(10 * B)} ${f(x)} ${f(y)})"${more}/>`; }; // овал на земле
const shadow = (p, R) => flat(p, R, R, '#000000', ' opacity=".09"');
function fir(x, y, z, h) {
  const [cx, cy] = P(x, y, z), w = h * 0.34;
  const tier = (w2, top, bottom) => `<polygon points="${f(cx)},${f(cy - top)} ${f(cx - w2)},${f(cy - bottom)} ${f(cx)},${f(cy - bottom + w2 * 0.28)}" fill="${FIR[0]}"/><polygon points="${f(cx)},${f(cy - top)} ${f(cx + w2)},${f(cy - bottom)} ${f(cx)},${f(cy - bottom + w2 * 0.28)}" fill="${FIR[1]}"/>`;
  return shadow([x, y, z], w / 26) + `<rect x="${f(cx - 1.2)}" y="${f(cy - h * 0.16)}" width="2.4" height="${f(h * 0.16)}" fill="${TRUNK.l}"/>` + tier(w, h * 0.6, h * 0.1) + tier(w * 0.8, h * 0.82, h * 0.38) + tier(w * 0.58, h, h * 0.62);
}
const boulder = (x, y, z, r) => { const [cx, cy] = P(x, y, z); return `<ellipse cx="${f(cx)}" cy="${f(cy - r * 0.45)}" rx="${r}" ry="${f(r * 0.62)}" fill="#a39d92"/><ellipse cx="${f(cx - r * 0.2)}" cy="${f(cy - r * 0.65)}" rx="${f(r * 0.62)}" ry="${f(r * 0.36)}" fill="#bdb7ab"/>`; };
const flowers = (x, y, z) => [[-5, 0, '#ff8fb1'], [0, -3, YELLOW], [5, 1, '#ffffff'], [-1, 3, '#ff8fb1']].map(([a, b, c]) => { const [cx, cy] = P(x, y, z); return `<circle cx="${f(cx + a)}" cy="${f(cy + b)}" r="1.5" fill="${c}"/>`; }).join('');
// фигурка ученика: куртка — фиолетовый MetaLabs, рюкзак — жёлтый
function hiker(x, y, z) {
  const [cx, cy] = P(x, y, z);
  return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="5" ry="2.3" fill="#000000" opacity=".18"/><rect x="${f(cx - 4.6)}" y="${f(cy - 11)}" width="3.4" height="6.5" rx="1.2" fill="${YELLOW}"/>`
    + `<rect x="${f(cx - 2.8)}" y="${f(cy - 12)}" width="6" height="10.5" rx="2.2" fill="${CAR.l}"/><circle cx="${f(cx + 0.2)}" cy="${f(cy - 15.2)}" r="3.3" fill="#f2c9a2"/><path d="M${f(cx - 3.1)},${f(cy - 15.6)}a3.3,3.3 0 0 1 6.6,0z" fill="${DARK}"/>`;
}
function yurt(x, y, part) {
  const [cx, cy] = P(x, y, 0), rx = 15, ry = 7.5, hw = 11, hr = 11, top = cy - hw;
  const wall = `M${f(cx - rx)},${f(top)}V${f(cy)}A${rx},${ry} 0 0 0 ${f(cx + rx)},${f(cy)}V${f(top)}Z`;
  const roof = `M${f(cx - rx - 1.5)},${f(top)}Q${f(cx - rx * 0.55)},${f(top - hr * 0.95)} ${f(cx)},${f(top - hr)}Q${f(cx + rx * 0.55)},${f(top - hr * 0.95)} ${f(cx + rx + 1.5)},${f(top)}A${rx + 1.5},${ry} 0 0 1 ${f(cx - rx - 1.5)},${f(top)}Z`;
  if (part === 1) return shadow([x, y, 0], 0.62) + `<path d="${wall}" fill="none" stroke="${WOOD.r}" stroke-width="1.2"/><path d="${roof}" fill="none" stroke="${WOOD.r}" stroke-width="1.2"/>`
    + [-10, -5, 0, 5, 10].map((d) => `<line x1="${f(cx + d)}" y1="${f(top + ry * Math.sqrt(1 - d * d / (rx * rx)) * 0)}" x2="${f(cx + d * 0.15)}" y2="${f(top - hr)}" stroke="${WOOD.r}" stroke-width=".9"/><line x1="${f(cx + d)}" y1="${f(top)}" x2="${f(cx + d + 3)}" y2="${f(cy + ry * Math.sqrt(1 - d * d / (rx * rx)) - 1)}" stroke="${WOOD.l}" stroke-width=".9"/>`).join('');
  if (part === 2) return shadow([x, y, 0], 0.62) + `<path d="${wall}" fill="${FELT}"/><path d="M${f(cx)},${f(top)}V${f(cy + ry)}A${rx},${ry} 0 0 0 ${f(cx + rx)},${f(cy)}V${f(top)}Z" fill="${FELT_D}" opacity=".7"/><path d="${roof}" fill="#faf6ec"/>`
    + `<path d="M${f(cx)},${f(top - hr)}Q${f(cx + rx * 0.55)},${f(top - hr * 0.95)} ${f(cx + rx + 1.5)},${f(top)}A${rx + 1.5},${ry} 0 0 1 ${f(cx)},${f(top + ry)}Z" fill="${FELT_D}" opacity=".55"/>`;
  return `<path d="M${f(cx - rx - 1.5)},${f(top)}A${rx + 1.5},${ry} 0 0 0 ${f(cx + rx + 1.5)},${f(top)}" fill="none" stroke="#c0453f" stroke-width="2"/><rect x="${f(cx - 9)}" y="${f(cy - 5.5)}" width="6.5" height="11" rx="1" fill="#c0453f"/>`
    + `<ellipse cx="${f(cx)}" cy="${f(top - hr + 0.5)}" rx="3.4" ry="1.6" fill="#8d684b"/>` + [[1, -17, 3, 0.8], [3.5, -24, 4.2, 0.6], [7, -32, 5.4, 0.42]].map(([a, b, r, o], i) => `<circle class="h-smoke" style="--i:${i}" cx="${f(cx + a)}" cy="${f(top - hr + b + 12)}" r="${r}" fill="#cfd3da" opacity="${o}"/>`).join('');
}
const fire = (x, y, z) => { const [cx, cy] = P(x, y, z); return `<line x1="${f(cx - 4)}" y1="${f(cy + 1)}" x2="${f(cx + 4)}" y2="${f(cy - 1)}" stroke="${TRUNK.r}" stroke-width="1.8" stroke-linecap="round"/><line x1="${f(cx - 4)}" y1="${f(cy - 1)}" x2="${f(cx + 4)}" y2="${f(cy + 1)}" stroke="${TRUNK.l}" stroke-width="1.8" stroke-linecap="round"/><path d="M${f(cx - 3)},${f(cy - 1)}Q${f(cx - 3.6)},${f(cy - 6)} ${f(cx)},${f(cy - 9.5)}Q${f(cx + 3.6)},${f(cy - 6)} ${f(cx + 3)},${f(cy - 1)}Z" fill="#ff8a3d"/><path d="M${f(cx - 1.5)},${f(cy - 1)}Q${f(cx - 1.8)},${f(cy - 4)} ${f(cx)},${f(cy - 6)}Q${f(cx + 1.8)},${f(cy - 4)} ${f(cx + 1.5)},${f(cy - 1)}Z" fill="${YELLOW}"/>`; };
// палатка у стены яруса: along 'x' — конёк вдоль x (левый уступ), 'y' — вдоль y (правый уступ)
function tent(along, x0, y0, x1, y1, z, m) {
  const h = 0.46;
  if (along === 'x') { const ym = (y0 + y1) / 2; return poly([[x0, y1, z], [x1, y1, z], [x1, ym, z + h], [x0, ym, z + h]], m.l) + poly([[x1, y0, z], [x1, y1, z], [x1, ym, z + h]], m.r) + poly([[x1, ym - 0.07, z], [x1, ym + 0.07, z], [x1, ym, z + h * 0.7]], DARK, ' opacity=".55"'); }
  const xm = (x0 + x1) / 2; return poly([[x1, y0, z], [x1, y1, z], [xm, y1, z + h], [xm, y0, z + h]], m.r) + poly([[x0, y1, z], [x1, y1, z], [xm, y1, z + h]], m.l) + poly([[xm - 0.07, y1, z], [xm + 0.07, y1, z], [xm, y1, z + h * 0.7]], DARK, ' opacity=".55"');
}
const cairn = (x, y, z) => { const [cx, cy] = P(x, y, z); return [[0, 5.2, 2.6], [-3.4, 3.8, 2], [-6.2, 2.6, 1.5]].map(([d, rx, ry], i) => `<ellipse cx="${f(cx)}" cy="${f(cy + d - 1.5)}" rx="${rx}" ry="${ry}" fill="${['#8d8a85', '#a5a29c', '#bdbab3'][i]}"/>`).join(''); };
const post = (x, y, z, h, c = WOOD.r) => line([x, y, z], [x, y, z + h], c, 1.6);
// указатель у начала участка: столбик и дощечка в сторону пути
const signpost = (x, y, z, toLeft) => { const [cx, cy] = P(x, y, z + 0.78); return post(x, y, z, 0.9) + `<polygon points="${f(cx)},${f(cy - 3)} ${f(cx + (toLeft ? -11 : 11))},${f(cy - 3 + 2)} ${f(cx + (toLeft ? -14 : 14))},${f(cy + 0.6 + 2)} ${f(cx + (toLeft ? -11 : 11))},${f(cy + 4 + 2)} ${f(cx)},${f(cy + 3)}" fill="${YELLOW}" stroke="#e6bd2e" stroke-width=".6"/>`; };

// ───────── план: все 200 этапов по порядку пути. У этапа — подпись, рисунок (ярус, место, svg) и точка, где стоит фигурка
const PLAN = (() => {
  const plan = [];
  let here = [cOf(0), START - 0.35, 0];
  const add = (key, name, lv, art, pos) => { if (pos) here = pos; plan.push({ key, name, lv, art: art || [], pos: here }); };
  const item = (x, y, svg) => ({ x, y, svg });

  add('land', 'Гора: к этой вершине вы идёте', 0);
  add('sign', 'Указатель у начала тропы: путь начался', 0, [item(cOf(0) - 0.5, START - 0.45, signpost(cOf(0) - 0.5, START - 0.45, 0, true))]);

  // что встречается на пути: [ярус, после какого участка тропы] → этапы
  const extras = {
    '0:10': () => { [1, 2, 3].forEach((p) => add('yurt' + p, ['Юрта в долине: остов', 'Юрта в долине: войлок', 'Юрта в долине: дверь и дым очага'][p - 1], 0, [item(11.95, 6.0 + p * 0.001, yurt(11.95, 6.0, p))])); plan[plan.length - 3].until = 'yurt2'; add('fire0', 'Костёр у юрты', 0, [item(12.25, 7.25, fire(12.25, 7.25, 0))]); },
    '1:18': () => add('bench', 'Скамейка в лесу', 1, [item(7.9, 10.36, box(7.55, 10.24, LV[1].z + 0.16, 8.25, 10.46, LV[1].z + 0.24, WOOD) + box(7.6, 10.26, LV[1].z, 7.68, 10.44, LV[1].z + 0.16, TRUNK) + box(8.12, 10.26, LV[1].z, 8.2, 10.44, LV[1].z + 0.16, TRUNK))]),
    '2:14': () => { add('tentA', 'Лагерь на лугах: палатка', 2, [item(7.0, 9.5, tent('x', 6.2, 9.06, 7.0, 9.5, LV[2].z, TENT[0]))]); add('fireA', 'Лагерь на лугах: костёр', 2, [item(7.45, 9.32, fire(7.45, 9.32, LV[2].z))]); },
    '3:6': () => add('cairn1', 'Тур из камней: метка на тропе', 3, [item(5.6, 8.32, cairn(5.6, 8.32, LV[3].z))]),
    '3:14': () => add('cairn2', 'Тур из камней: вторая метка', 3, [item(8.32, 6.6, cairn(8.32, 6.6, LV[3].z))]),
    '4:5': () => {
      add('tentB', 'Штурмовой лагерь: палатка', 4, [item(7.3, 6.1, tent('y', 6.95, 5.4, 7.3, 6.1, LV[4].z, TENT[1]))]);
      const z = LV[4].z, a = [7.05, 6.45, z + 0.75], b = [7.12, 5.75, z + 0.46], [x1, y1] = P(...a), [x2, y2] = P(...b);
      add('flagsB', 'Штурмовой лагерь: флажки', 4, [item(7.06, 6.46, post(7.05, 6.45, z, 0.75) + line(a, b, '#8f96a3', 0.7) + [0.25, 0.5, 0.75].map((t, i) => { const px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t; return `<polygon points="${f(px - 2)},${f(py)} ${f(px + 2)},${f(py)} ${f(px)},${f(py + 4.5)}" fill="${[YELLOW, CAR.l, '#ffffff'][i]}"/>`; }).join(''))]);
    },
  };
  // перила и страховка вдоль внешнего края уступа: [ярус, с какого участка] → [ключ, подпись]
  const rails = { '3:2': ['rail1', 'Перила на скалах: участок 1 из 3'], '3:9': ['rail2', 'Перила на скалах: участок 2 из 3'], '3:16': ['rail3', 'Перила на скалах: участок 3 из 3'], '5:1': ['rope1', 'Страховка на леднике: участок 1 из 2'], '5:4': ['rope2', 'Страховка на леднике: участок 2 из 2'] };

  for (let k = 0; k < 6; k++) {
    const { at, corner } = legs(k), n = TILES[k], z = LV[k].z, edge = LV[k].b - 0.07;
    if (k > 0) { const [x, y] = at(0); add('sp' + k, `Указатель: ${SECT[k].toLowerCase()}`, k, [k % 2 ? item(x - 0.05, y - 0.42, signpost(x - 0.05, y - 0.42, z, false)) : item(x - 0.42, y - 0.05, signpost(x - 0.42, y - 0.05, z, true))]); }
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, [x, y] = at((t0 + t1) / 2);
      // полоска тропы от t0 до t1 (через угол — двумя частями) и камень посередине
      const cuts = t0 < corner && t1 > corner ? [[t0, corner], [corner, t1]] : [[t0, t1]];
      const ribbon = cuts.map(([a, b]) => { const [ax, ay] = at(a), [bx, by] = at(b); return faceT(Math.min(ax, bx) - HALF, Math.min(ay, by) - HALF, Math.max(ax, bx) + HALF, Math.max(ay, by) + HALF, z + 0.012, PATH[k]); }).join('');
      const overStream = k === 0 && y > 12 && x > 6.5 && x < 7.5; // мост через ручей — два участка настила
      const art = overStream ? box(x - 0.26, y - 0.27, z + 0.012, x + 0.26, y + 0.27, z + 0.1, WOOD) + line([x - 0.26, y - 0.27, z + 0.1], [x - 0.26, y + 0.27, z + 0.1], WOOD.r, 0.8) + line([x - 0.26, y + 0.27, z + 0.34], [x + 0.26, y + 0.27, z + 0.34], TRUNK.l, 1.4) + post(x + 0.2, y + 0.27, z + 0.1, 0.24, TRUNK.l)
        : ribbon + flat([x, y, z + 0.02], 0.1, 0.1, PEBBLE[k]);
      const bridge = plan.filter((s) => s.key.startsWith('bridge')).length;
      add(overStream ? 'bridge' + (bridge + 1) : `t${k}_${i + 1}`, overStream ? `Мост через ручей: настил, часть ${bridge + 1}` : `${SECT[k]}: тропа, участок ${i + 1} из ${n}`, k, [item(x, y, art)], [x, y, overStream ? z + 0.1 : z]);
      const rail = rails[`${k}:${i + 1}`];
      if (rail) {
        const span = [t1, Math.min(1, t1 + (k === 3 ? 6.4 : 2.6) / n)], snow = k === 5, c = snow ? '#e5484d' : TRUNK.r;
        const seg = (span[0] < corner && span[1] > corner ? [[span[0], corner], [corner, span[1]]] : [span]).map(([a, b]) => { const [ax, ay] = at(a), [bx, by] = at(b), out = (p, q) => (Math.abs(ax - bx) < 0.01 ? [edge, q] : [p, edge]); const A = out(ax, ay), B = out(bx, by); return { A, B, svg: post(...A, z, 0.42, c) + post(...B, z, 0.42, c) + line([...A, z + 0.4], [...B, z + 0.4], snow ? RED : '#8f6a4c', snow ? 1 : 1.3) }; });
        add(rail[0], rail[1], k, seg.map((s) => item(Math.max(s.A[0], s.B[0]), Math.max(s.A[1], s.B[1]), s.svg)));
      }
      extras[`${k}:${i + 1}`]?.();
    }
    // лестница на следующий ярус: три ступени у стены
    const B = LV[k + 1].b, h = LV[k + 1].z - z, s = sOf(k), w = 0.3;
    for (let j = 1; j <= 3; j++) {
      const near = B + (4 - j) * 0.19, far = B + (3 - j) * 0.19, top = z + j * h / 4, mid = (near + far) / 2;
      add(`st${k}_${j}`, `Подъём: ${SECT[k].toLowerCase()} → ${(SECT[k + 1] || 'вершина').toLowerCase()}, ступень ${j} из 3`, k, [k % 2 === 0 ? item(s, mid, box(s - w, far, z, s + w, near, top, STEP[k])) : item(mid, s, box(far, s - w, z, near, s + w, top, STEP[k]))], k % 2 === 0 ? [s, mid, top] : [mid, s, top]);
    }
  }
  // верхний ярус: последний участок, ступень на вершину, флаг
  const zt = LV[6].z, yt = sOf(5);
  add('t6_1', 'Перед вершиной: последний участок тропы', 6, [item(5.65, yt, faceT(5.42, yt - HALF, 5.9, yt + HALF, zt + 0.012, PATH[6]) + flat([5.65, yt, zt + 0.02], 0.1, 0.1, PEBBLE[6]))], [5.65, yt, zt]);
  add('capstep', 'Ступень на вершину', 6, [item(5.5, yt, box(CAP.b, yt - 0.24, zt, CAP.b + 0.2, yt + 0.24, zt + 0.3, STEP[5]))], [5.5, yt, zt + 0.3]);
  const top = [5.15, 4.95, CAP.z], pole = [4.95, 5.18, CAP.z], [px, py] = P(pole[0], pole[1], CAP.z + 1.25);
  add('pole', 'Древко на вершине', 7, [item(pole[0], pole[1], line(pole, [pole[0], pole[1], CAP.z + 1.3], '#8f96a3', 1.8))], top);
  add('flag', 'Флаг на вершине', 7, [item(pole[0], pole[1] + 0.001, `<polygon points="${f(px)},${f(py)} ${f(px + 21)},${f(py + 5)} ${f(px)},${f(py + 11.5)}" fill="${CAR.l}"/>`)]);
  // последний этап: искры у флага (солнце за вершиной убрано по слову Кирилла 25.11; этапу нужна своя деталь: каждый из 200 меняет рисунок)
  const spark = (x, y, r) => `<path d="M${f(x)} ${f(y - r)}L${f(x + r * 0.3)} ${f(y - r * 0.3)}L${f(x + r)} ${f(y)}L${f(x + r * 0.3)} ${f(y + r * 0.3)}L${f(x)} ${f(y + r)}L${f(x - r * 0.3)} ${f(y + r * 0.3)}L${f(x - r)} ${f(y)}L${f(x - r * 0.3)} ${f(y - r * 0.3)}Z" fill="#ffd84d"/>`;
  add('top', 'Вершина: вы дошли', 7, [item(pole[0], pole[1] + 0.002, spark(px + 31, py - 7, 5) + spark(px - 11, py - 13, 3.5) + spark(px + 13, py - 21, 3))]);
  return plan;
})();

const timeline = () => PLAN.map(({ key, name }) => ({ key, name }));

// ───────── детали в порядке рисования: put(этап, svg, [скрыть с этапа])
function geometry(put) {
  // остров и гора: снизу вверх
  let land = box(0, 0, -1.2, 14, 14, -0.16, SOIL) + box(0, 0, -0.16, 14, 14, 0, GRASS);
  // озеро в долине и ручей, который стекает с края острова
  land += flat([7.0, 12.0, 0.006], 0.95, 0.42, WATER) + flat([6.8, 11.95, 0.008], 0.5, 0.2, '#b9e0f7') + faceT(6.86, 12.3, 7.14, 14, 0.006, WATER) + faceL(6.86, 7.14, 14, -1.2, 0, WATER) + faceL(6.92, 7.0, 14, -1.2, 0, '#c9e8fa');
  for (let k = 1; k <= 6; k++) {
    const { a, b, z } = LV[k], z0 = LV[k - 1].z, m = ROCK[k];
    land += box(a, a, z0, b, b, z, m);
    // трещины на скалах и снег, сползающий с верхних ярусов
    const seed = (i) => ((i * 37 + k * 17) % 100) / 100;
    if (k >= 2) for (let i = 0; i < 9 - k; i++) { const u = a + 0.5 + seed(i) * (b - a - 1), zc = z0 + 0.25 + seed(i + 5) * (z - z0 - 0.6); land += (i % 2 ? line([u, b, zc], [u + 0.25, b, zc + 0.28], m.r, 0.8, ' opacity=".8"') : line([b, u, zc], [b, u + 0.25, zc + 0.28], '#00000022', 0.8)); }
    if (k >= 4) { const d = (i) => 0.16 + seed(i) * 0.3, n = Math.round((b - a) / 0.55); let l = [[a, b, z]], r = [[b, a, z]]; for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; l.push([u, b, z - (i % 2 ? d(i) : 0.07)]); r.push([b, u, z - (i % 2 ? d(i + 3) : 0.07)]); } l.push([b, b, z]); r.push([b, b, z]); land += poly(l, k >= 5 ? '#ffffff' : '#f4f7fa') + poly(r, k >= 5 ? '#eef3f8' : '#e3e9f0'); }
  }
  land += box(CAP.a, CAP.a, LV[6].z, CAP.b, CAP.b, CAP.z, M('#ffffff', '#eef3f8', '#d9e3ed'));
  put('land', land);

  // путь до вершины — пунктиром: цель видна с первого этапа; на пройденном ярусе пунктира уже нет
  const dash = (list, until) => put('land', `<polyline class="h-ghost" points="${list.map((p) => { const [x, y] = P(...p); return f(x) + ',' + f(y); }).join(' ')}" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 4" stroke-linejoin="round"/>`, until);
  for (let k = 0; k < 6; k++) { const { pts } = legs(k), z = LV[k].z, s = sOf(k), B = LV[k + 1].b, up = k % 2 === 0 ? [s, B] : [B, s]; dash([...pts.map(([x, y]) => [x, y, z + 0.02]), [...up, z + 0.02], [...up, LV[k + 1].z]], k < 5 ? 'sp' + (k + 1) : 't6_1'); }
  dash([[5.9, sOf(5), LV[6].z], [5.4, sOf(5), LV[6].z], [5.4, sOf(5), CAP.z], [4.95, 5.18, CAP.z]], 'pole');
  { const [px, py] = P(4.95, 5.18, CAP.z + 1.25), [bx, by] = P(4.95, 5.18, CAP.z); put('land', `<g class="h-ghost" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 4"><line x1="${f(bx)}" y1="${f(by)}" x2="${f(px)}" y2="${f(py - 1)}"/><polygon points="${f(px)},${f(py)} ${f(px + 21)},${f(py + 5)} ${f(px)},${f(py + 11.5)}"/></g>`, 'pole'); }

  // предметы на уступах: верхние ярусы дальше — рисуются раньше; на одном ярусе — от дальнего к ближнему
  const q = [];
  const on = (lv, x, y, key, svg, until) => q.push({ lv, d: x + y, key, svg, until, i: q.length });
  // природа — с первого этапа: ели в долине и в лесу, цветы на лугах, валуны на скалах
  [[11.8, 2.3, 30], [12.2, 3.5, 24], [11.75, 9.2, 28], [12.3, 10.3, 22], [13.6, 4.4, 20], [13.55, 9.9, 24], [10.3, 11.8, 30], [8.9, 12.2, 22], [4.9, 11.85, 28], [3.5, 12.2, 24], [1.4, 12.0, 30], [10.9, 13.55, 20], [4.2, 13.6, 22], [1.0, 13.5, 26], [13.4, 1.2, 26]].forEach(([x, y, h]) => on(0, x, y, 'land', fir(x, y, 0, h)));
  [3.0, 3.9, 4.8, 5.6, 6.5, 9.0, 9.7].forEach((x, i) => on(1, x, 10.36, 'land', fir(x, 10.36, LV[1].z, 20 + (i * 7) % 9)));
  [3.4, 4.3, 5.1, 6.0, 6.9, 7.7, 8.6, 9.5].forEach((y, i) => on(1, 10.36, y, 'land', fir(10.36, y, LV[1].z, 19 + (i * 5) % 9)));
  [[4.6, 9.3], [5.4, 9.9], [8.2, 9.25], [9.3, 8.4], [9.9, 6.3], [9.25, 5.0], [9.3, 9.4]].forEach(([x, y]) => on(2, x, y, 'land', flowers(x, y, LV[2].z + 0.02)));
  on(2, 9.3, 7.3, 'land', fir(9.3, 7.3, LV[2].z, 16)); on(2, 5.0, 9.28, 'land', fir(5.0, 9.28, LV[2].z, 15));
  [[4.6, 8.1, 4], [6.9, 8.2, 3.2], [8.2, 7.6, 4.4], [8.15, 5.4, 3]].forEach(([x, y, r]) => on(3, x, y, 'land', boulder(x, y, LV[3].z, r)));

  PLAN.forEach((s, i) => {
    s.art.forEach((a) => on(s.lv, a.x, a.y, s.key, a.svg, s.until));
    on(s.lv, s.pos[0] + 0.02, s.pos[1] + 0.02, s.key, hiker(...s.pos), PLAN[i + 1]?.key); // фигурка — на своём этапе, на следующем переходит дальше
  });
  q.sort((a, b) => b.lv - a.lv || a.d - b.d || a.i - b.i).forEach((o) => put(o.key, o.svg, o.until));
}

export const peak = makeScene('Вершина', timeline, geometry);
