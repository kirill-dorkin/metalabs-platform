// Картинки цели (кабинет ученика, docs/UX.md §5э): ученик сам выбирает, что растёт от его шагов: дом, машина или вершина.
// Этап у всех картинок общий: смена картинки ничего не отнимает. Чистый модуль без DOM (работает и в тестах Node).
// Ключи — те же, что KINDS на сервере (server/services/house.js); совпадение проверяет tests/lesson/house.test.js.
import { TOTAL } from './scene.js';
import { house } from './house.js';
import { car } from './car.js';
import { peak } from './peak.js';

export { TOTAL };

// scene — рисунок; остальное — слова страницы: на кнопке выбора (title), про шаги (built), «вернуться …» (mine),
// при взгляде вперёд и назад (later, past), на последнем этапе (done), после сданного ДЗ (look), у шкалы готовой картинки (how).
// Вершина — картинка для любой цели, которую не нарисовать домом или машиной, поэтому на её кнопке — «Другая цель»
export const GOALS = {
  house: { scene: house, title: 'Дом', built: 'Дом строят ваши шаги', mine: 'к моему дому', later: 'Таким дом станет позже', past: 'Это уже построено', done: 'Дом готов', look: 'Посмотреть на дом', how: 'Как строился дом' },
  car: { scene: car, title: 'Машина', built: 'Машину собирают ваши шаги', mine: 'к моей машине', later: 'Такой машина станет позже', past: 'Это уже собрано', done: 'Машина готова', look: 'Посмотреть на машину', how: 'Как собиралась машина' },
  peak: { scene: peak, title: 'Другая цель', built: 'К вершине ведут ваши шаги', mine: 'на своё место на тропе', later: 'Так высоко вы будете позже', past: 'Это уже пройдено', done: 'Вы на вершине', look: 'Посмотреть на тропу', how: 'Как вы шли к вершине' },
};
export const goalOf = (kind) => GOALS[kind] || GOALS.house;

// Выбор картинки — три кнопки в ряд. Превью не нужно: нажал — и сама картинка ниже уже другая.
// Обычные радиокнопки: работают с клавиатуры и с экранным диктором. Страница показывает ряд сразу после первой записанной
// цели и по «Изменить цель и картинку»; в исходной форме его нет: первый экран нового ученика не растёт (tests/ui, «кабинет ученика»).
export const pickHtml = (kind) => `<fieldset class="me-kinds"><legend>Картинка вашей цели</legend><div class="me-kinds-row">${Object.entries(GOALS).map(([k, g]) =>
  `<label class="me-kind"><input type="radio" name="kind" value="${k}"${goalOf(kind) === g ? ' checked' : ''}><span>${g.title}</span></label>`).join('')}</div></fieldset>`;

// стили выбора: цвета и скругления — кабинета (theme.css); выбранная кнопка — рамкой цвета MetaLabs, нажатие — лёгким сжатием
export const PICK_CSS = `
.me-kinds { border: 0; padding: 0; margin: 0; min-width: 0; }
.me-goal .me-kinds { margin-top: 10px; }
.me-goal > .me-hint { margin-top: 6px; }
.me-goal > .me-hint:empty { display: none; }
/* ряд под только что записанной целью: на телефоне картинка ниже ровно настолько, чтобы следующий шаг остался на первом экране
   и на самом маленьком экране (360×640); 500px — всё остальное на первом экране: шапка, цель, ряд выбора, подпись этапа, кнопка шага */
@media (max-width: 959px) { .me-hero:has(.me-goal .me-kinds) .house { max-height: max(120px, min(32svh, calc(100svh - 500px))); } }
.me-kinds legend { padding: 0; margin-bottom: 6px; font-size: 13px; font-weight: 500; color: var(--muted); }
.me-kinds-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.me-kind { position: relative; display: block; cursor: pointer; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
.me-kind input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.me-kind span { display: grid; place-items: center; min-height: 44px; padding: 6px 4px; border: 1px solid var(--line); border-radius: var(--r-ctl); background: var(--surface); font-size: 14px; font-weight: 600; line-height: 1.2; text-align: center; transition: transform .12s cubic-bezier(.23, 1, .32, 1), border-color .12s; }
.me-kind:active span { transform: scale(.97); }
.me-kind input:checked + span { border-color: var(--brand); box-shadow: inset 0 0 0 1px var(--brand); }
.me-kind input:focus-visible + span { outline: 2px solid var(--brand); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .me-kind span { transition: none; } }
`;
