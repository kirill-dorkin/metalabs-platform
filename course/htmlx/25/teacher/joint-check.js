// Подвал с контактами, меню ко всем разделам, карточки на телефоне, список проверки
step(1);
log('подвал: ' + count('footer') + ' · id ' + attr('footer', 'id') + ' · телефон ' + attr('footer a[href^="tel:"]', 'href'));
step(2);
const links = $$('nav a').map((a) => a.getAttribute('href') || '');
log('ссылок в меню: ' + links.length + ' · ведут в никуда: ' + links.filter((h) => !/^#[\w-]+$/.test(h) || !$(h)).length + ' · разных мест: ' + new Set(links.filter((h) => /^#[\w-]+$/.test(h) && $(h))).size);
step(3);
const w = css('figure', 'width', 375), mw = css('figure', 'max-width', 375);
log('карточки домиков на 375px: ' + (/px$/.test(w) && parseFloat(w) > 330 && !(/%$/.test(mw) || parseFloat(mw) <= 330) ? 'шире экрана' : 'в экран') + ' · на компьютере до ' + mw);
step(4);
log('картинок без alt: ' + $$('img').filter((i) => !i.hasAttribute('alt')).length + ' · телефон обязательный: ' + (attr('input[name="phone"]', 'required') === '—' ? 'нет' : 'да'));
