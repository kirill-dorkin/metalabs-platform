// Итоговые стили по шагам ТЗ на разной ширине экрана и при наведении: порядок строк и запись любые
const n = (v) => String(v).replace(/(^|[ ,(])(-?[\d.]+)px/g, (m, a, x) => a + parseFloat(x) + 'px').replace(/(^| )0(?= |$)/g, '$10px'); // 0 и 0px это одно и то же
const pad = (sel, w) => ['top', 'right', 'bottom', 'left'].map((x) => n(css(sel, 'padding-' + x, w))).join(' ');
const cols = (w) => css('.works', 'grid-template-columns', w).replace(/repeat\((\d+), ([^()]+)\)/g, (m, k, x) => Array(Number(k)).fill(x).join(' ')); // repeat(2, 1fr) и 1fr 1fr
// сколько ячеек занимает большая работа: span 2, 1 / 3, 1 / span 2, 1 / -1 (вся ширина сетки)
const cells = (prop, w) => {
  const v = css('.work--big', prop, w), span = v.match(/span (\d+)/), lines = v.match(/^(\d+) ?\/ ?(-?\d+)$/);
  return span ? Number(span[1]) : !lines ? 1 : lines[2] === '-1' ? cols(w).split(' ').length : lines[2] - lines[1];
};
// за сколько секунд меняется свойство; transition только внутри :hover сюда не попадает, и это «рывком». Запись «0.2s» без свойства значит «все свойства»
const smooth = (sel, prop) => {
  const t = css(sel, 'transition').split(',').map((x) => x.trim()).find((x) => /^[\d.]+m?s$/.test(x) || x.split(' ').some((w) => w === prop || w === 'all' || (prop === 'background-color' && w === 'background')));
  const s = t && t.match(/([\d.]+)(ms|s)\b/);
  return s ? 'плавно за ' + (s[2] === 'ms' ? s[1] / 1000 : Number(s[1])) + ' с' : 'рывком';
};
step(1);
log('телефон 375px: отступы первого экрана ' + pad('.hero', 375) + ' · текст ' + css('.hero', 'text-align', 375) + ' · заголовок ' + css('.hero__title', 'font-size', 375));
step(2);
const photo = css('.hero__photo', 'width', 375) === '100%' && css('.hero__photo', 'max-width', 1200) === '900px' ? '100%' : css('.hero__photo', 'max-width', 375); // width: 100% и max-width: 900px на телефоне тоже не шире экрана
log('фото: max-width ' + photo + ' · height ' + css('.hero__photo', 'height', 375) + ' · скругление ' + css('.hero__photo', 'border-radius', 375));
step(3);
log('работы на 375px: ' + css('.works', 'display', 375) + ' · ' + cols(375).replace('—', '1fr') + ' · gap ' + css('.works', 'gap', 375) + ' · padding ' + pad('.works', 375));
step(4);
log('599px: ' + cols(599).replace('—', '1fr') + ' · заголовок ' + css('.hero__title', 'font-size', 599));
log('600px: ' + cols(600) + ' · заголовок ' + css('.hero__title', 'font-size', 600) + ' · «Кофейня» колонок ' + cells('grid-column', 600));
step(5);
log('999px: ' + cols(999) + ' · заголовок ' + css('.hero__title', 'font-size', 999) + ' · отступы ' + pad('.hero', 999));
log('1000px: ' + cols(1000) + ' · заголовок ' + css('.hero__title', 'font-size', 1000) + ' · отступы ' + pad('.hero', 1000));
log('«Кофейня» на 1000px: колонок ' + cells('grid-column', 1000) + ' · строк ' + cells('grid-row', 1000) + ' · на 999px строк ' + cells('grid-row', 999));
step(6);
log('кнопка при наведении: ' + hover('.hero__button', 'transform') + ' · фон ' + hover('.hero__button', 'background-color'));
log('кнопка: размер ' + smooth('.hero__button', 'transform') + ' · фон ' + smooth('.hero__button', 'background-color'));
step(7);
const shadow = hover('.work:not(.work--big)', 'box-shadow'), color = (shadow.match(/rgba?\([^)]*\)/) || [''])[0]; // цвет тени пишут и в начале, и в конце
log('тень при наведении: ' + n(shadow.replace(color, '').trim()) + ' · ' + (color ? 'rgba(' + color.match(/[\d.]+%?/g).map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : Number(x))).join(', ') + ')' : 'нет цвета rgba'));
log('работа: тень ' + smooth('.work:not(.work--big)', 'box-shadow'));
step(8);
log('кнопка звонка на 375px: ' + css('.call', 'position', 375) + ' · слева ' + css('.call', 'left', 375) + ' · справа ' + css('.call', 'right', 375) + ' · снизу ' + css('.call', 'bottom', 375));
log('кнопка звонка: 999px ' + (css('.call', 'display', 999) === 'none' ? 'не видна' : 'видна') + ' · 1000px ' + (css('.call', 'display', 1000) === 'none' ? 'не видна' : 'видна'));
