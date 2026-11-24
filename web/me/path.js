// Дорога уроков (кабинет ученика, docs/UX.md §5а2): уроки — остановки на дороге к цели, как на карте игры.
// Остановка — плитка в той же изометрии и тех же красках, что дом (web/app/scene.js). Чистый модуль без DOM: работает и в тестах Node.
import { box, M, GRASS, CONCRETE } from '../app/scene.js';

// состояние остановки: done — все шаги урока сделаны; part — что-то осталось; miss — урок пропущен и не закрыт тестом;
// live — урок идёт; next — следующий урок; goal — цель в начале дороги
const MAT = {
  done: GRASS, part: M('#ffe9a8', '#f5c95f', '#dfb04a'), miss: CONCRETE,
  live: M('#a391ff', '#7152f7', '#5b3fd6'), next: M('#ffffff', '#e6e8ee', '#cfd3db'), goal: GRASS,
};
const ICON = {
  done: '<path d="M-6 3.6l4 3.6 8-7.4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  live: '<path d="M-3.5-1.4l8 4.8-8 4.8z" fill="#fff"/>',
  next: '<path d="M0 4.4V-9" stroke="#5b3fd6" stroke-width="2" stroke-linecap="round"/><path d="M0-9l9 3-9 3z" fill="#7152f7"/>',
  // цель — маленький домик на участке: белые стены, тёмная крыша, как у большого дома
  goal: box(0.22, 0.22, 0.3, 0.78, 0.78, 0.72, M('#535d72', '#f6f1e7', '#e2dbcd')),
};
export const STATES = Object.keys(MAT);
export const tile = (st) => `<svg class="me-tile ${st}" viewBox="-22 -9 44 30" aria-hidden="true">${box(0, 0, 0, 1, 1, 0.3, MAT[st] || MAT.miss)}${ICON[st] || ''}</svg>`;

// дорога петляет: сдвиг остановки вправо по номеру (0, 26, 44, 26 px и снова)
export const shift = (k) => [0, 26, 44, 26][k % 4];
const CX = 26; // половина ширины плитки: центр остановки
// отрезок дороги от этой остановки к следующей; высота тянется по высоте строки (открытый урок длиннее), толщина линии при этом не меняется
export const road = (k, ahead) => `<svg class="me-road${ahead ? ' ahead' : ''}" viewBox="0 0 96 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${shift(k) + CX} 0C${shift(k) + CX} 55 ${shift(k + 1) + CX} 45 ${shift(k + 1) + CX} 100" vector-effect="non-scaling-stroke"/></svg>`;

// состояние урока по его шагам (steps из кабинета: lesson, test, hw — 0…1 или null, если шага у урока нет)
export function stateOf(l) {
  if (l.live) return 'live';
  const s = l.steps;
  if (!s) return 'miss';
  const all = [s.lesson, s.test, s.hw].filter((x) => x !== null);
  if (all.every((x) => x >= 1)) return 'done';
  return !s.lesson && !(s.test >= 1) ? 'miss' : 'part';
}
