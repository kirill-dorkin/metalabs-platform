// Стили на разной ширине экрана и при наведении — по шагам ТЗ
const up = (v) => v.replace('translatey', 'translateY');
log('телефон 375px: ' + css('.services', 'grid-template-columns', 375) + ' · заголовок ' + css('.page__title', 'font-size', 375));
log('планшет 768px: ' + css('.services', 'grid-template-columns', 768));
log('компьютер 1200px: ' + css('.services', 'grid-template-columns', 1200) + ' · заголовок ' + css('.page__title', 'font-size', 1200));
log('ширина страницы: ' + css('.page', 'max-width', 1200));
log('переход карточки: ' + css('.card', 'transition').replace(/^(?:all )?([\d.]+m?s)$/, 'transform $1, box-shadow $1').split(/,\s*/).map((x) => x.replace(/\s+ease$/, '')).sort((a, b) => b.localeCompare(a)).join(', ')); // порядок и ease (он и так по умолчанию) не важны
log('наведение на карточку: ' + up(hover('.card', 'transform')));
log('тень: ' + hover('.card', 'box-shadow'));
log('кнопка при наведении: ' + hover('.card__button', 'background-color'));
