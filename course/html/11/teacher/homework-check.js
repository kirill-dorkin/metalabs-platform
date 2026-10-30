// Позиционирование и слои — по шагам ТЗ
log('меню: ' + css('.nav', 'position') + ' · top ' + css('.nav', 'top') + ' · z-index ' + css('.nav', 'z-index'));
log('карточка: ' + css('.product', 'position'));
log('плашка: ' + css('.product__label', 'position') + ' · top ' + css('.product__label', 'top') + ' · left ' + css('.product__label', 'left'));
log('скидка: right ' + css('.product__label--sale', 'right') + ' · left ' + css('.product__label--sale', 'left') + ' · ' + css('.product__label--sale', 'background-color'));
log('наверх: ' + css('.to-top', 'position') + ' · right ' + css('.to-top', 'right') + ' · bottom ' + css('.to-top', 'bottom'));
log('слои: плашка ' + css('.product__label', 'z-index') + ' · меню ' + css('.nav', 'z-index') + ' · наверх ' + css('.to-top', 'z-index'));
