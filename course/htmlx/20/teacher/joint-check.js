// Метки, счётчик избранного, затемнение фото, надпись над слоем, окно брони поверх страницы и выше шапки
// inset: 0 или край и размер 100%
const full = (sel) => ([['top', 'bottom', 'height'], ['left', 'right', 'width']].every(([a, b, size]) => { const k = [a, b].filter((s) => css(sel, s) === '0').length; return k === 2 || (k === 1 && /^100(%|vw|vh|dvh)$/.test(css(sel, size))); }) ? 'да' : 'нет');
const badge = () => log('метка «' + text('.badge') + '»: ' + css('.badge', 'display') + ' · скругление: ' + css('.badge', 'border-radius') + ' · фон: ' + css('.badge', 'background-color'));
const modal = () => log('окно: ' + css('.modal', 'position') + ' · на весь экран: ' + full('.modal') + ' · ' + css('.modal', 'display') + ' · по центру: ' + css('.modal', 'justify-content') + ' ' + css('.modal', 'align-items'));
const z = () => log('окно: z-index ' + css('.modal', 'z-index') + ' · шапка: z-index ' + css('header', 'z-index'));
const counter = (btn) => log('кнопка: ' + css(btn, 'position') + ' · кружок: ' + css(btn + ' .count', 'position') + ' · top ' + css(btn + ' .count', 'top') + ' · right ' + css(btn + ' .count', 'right'));
step(1);
badge();
step(2);
counter('.fav');
step(3);
log('фото: ' + css('.hero', 'position') + ' · слой: ' + css('.hero .shade', 'position') + ' · на весь блок: ' + full('.hero .shade') + ' · цвет: ' + css('.hero .shade', 'background-color'));
step(4);
log('надпись над слоем: ' + css('.hero p', 'position'));
step(5);
modal();
step(6);
z();
