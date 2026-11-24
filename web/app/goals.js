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
  house: { scene: house, title: 'Дом', wish: 'Купить дом', built: 'Дом строят ваши шаги', mine: 'к моему дому', later: 'Таким дом станет позже', past: 'Это уже построено', done: 'Дом готов', look: 'Посмотреть на дом', how: 'Как строился дом' },
  car: { scene: car, title: 'Машина', wish: 'Купить машину', built: 'Машину собирают ваши шаги', mine: 'к моей машине', later: 'Такой машина станет позже', past: 'Это уже собрано', done: 'Машина готова', look: 'Посмотреть на машину', how: 'Как собиралась машина' },
  peak: { scene: peak, title: 'Другая цель', wish: '', built: 'К вершине ведут ваши шаги', mine: 'на своё место на тропе', later: 'Так высоко вы будете позже', past: 'Это уже пройдено', done: 'Вы на вершине', look: 'Посмотреть на тропу', how: 'Как вы шли к вершине' },
};
export const goalOf = (kind) => GOALS[kind] || GOALS.house;

// Выбор цели — три плитки с готовой картинкой (docs/UX.md §5д2): ученик выбирает глазами, слова цели (wish) подставляются сами.
// Обычные радиокнопки: работают с клавиатуры и с экранным диктором.
export const pickHtml = (kind) => `<fieldset class="me-kinds"><legend>Картинка вашей цели</legend><div class="me-kinds-row">${Object.entries(GOALS).map(([k, g]) =>
  `<label class="me-kind"><input type="radio" name="kind" value="${k}"${goalOf(kind) === g ? ' checked' : ''}><span><i aria-hidden="true">${g.scene.svg(TOTAL)}</i>${g.title}</span></label>`).join('')}</div></fieldset>`;

// стили выбора: цвета и скругления — кабинета (theme.css); выбранная кнопка — рамкой цвета MetaLabs, нажатие — лёгким сжатием
export const PICK_CSS = `
.me-kinds { border: 0; padding: 0; margin: 0; min-width: 0; }
.me-goal .me-kinds { margin-top: 10px; }
.me-goal > .me-hint { margin-top: 6px; }
.me-goal > .me-hint:empty { display: none; }
.me-kinds legend { padding: 0; margin-bottom: 6px; font-size: 13px; font-weight: 500; color: var(--muted); }
.me-kinds-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.me-kind { position: relative; display: block; cursor: pointer; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
.me-kind input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.me-kind span { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 4px; padding: 8px 6px 12px; border-radius: 18px; background: linear-gradient(180deg, #d6e9fb 0%, #ebeaff 70%, #f6f1e6 100%); color: #17171c; font-size: 14px; line-height: 20px; font-weight: 600; text-align: center; box-shadow: 0 0 0 2px transparent; transition: transform .12s cubic-bezier(.23, 1, .32, 1), box-shadow .15s; }
.dark .me-kind span { background: linear-gradient(180deg, #131629 0%, #221d3d 70%, #2d2740 100%); color: #fff; }
.me-kind span i { display: block; width: 100%; }
.me-kind:active span { transform: scale(.97); }
.me-kind input:checked + span { box-shadow: 0 0 0 2px var(--brand), 0 10px 26px rgb(108 77 255 / .28); }
.me-kind input:focus-visible + span { outline: 2px solid var(--brand); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .me-kind span { transition: none; } }
`;
