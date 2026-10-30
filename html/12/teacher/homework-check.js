// Стили на разной ширине экрана и при наведении — по шагам ТЗ
log('телефон 375px: заголовок ' + css('.hero__title', 'font-size', 375) + ' · работы ' + css('.works', 'grid-template-columns', 375));
log('планшет 768px: ' + css('.works', 'grid-template-columns', 768));
log('компьютер 1280px: ' + css('.works', 'grid-template-columns', 1280) + ' · заголовок ' + css('.hero__title', 'font-size', 1280));
log('отступы первого экрана: ' + css('.hero', 'padding', 1280));
log('кнопка при наведении: ' + hover('.hero__button', 'transform'));
log('работа при наведении: ' + hover('.work', 'box-shadow'));
