// Позиционирование — по шагам ТЗ
log('шапка: ' + css('.header', 'position') + ' · top ' + css('.header', 'top') + ' · z-index ' + css('.header', 'z-index'));
log('карточка: ' + css('.card', 'position'));
log('плашка: ' + css('.card__badge', 'position') + ' · top ' + css('.card__badge', 'top') + ' · left ' + css('.card__badge', 'left'));
log('сердечко: ' + css('.card__like', 'position') + ' · right ' + css('.card__like', 'right') + ' · bottom ' + css('.card__like', 'bottom'));
log('чат: ' + [css('.chat', 'position'), 'right ' + css('.chat', 'right'), 'bottom ' + css('.chat', 'bottom'), 'z-index ' + css('.chat', 'z-index')].join(' · '));
