// Подвал с контактами, меню ко всем разделам, форма на телефоне, список проверки
step(1);
log('подвал: ' + count('footer') + ' · id ' + attr('footer', 'id') + ' · телефон ' + attr('footer a[href^="tel:"]', 'href'));
step(2);
const links = $$('nav a').map((a) => a.getAttribute('href') || '');
log('ссылок в меню: ' + links.length + ' · ведут в никуда: ' + links.filter((h) => !/^#[\w-]+$/.test(h) || !$(h)).length);
step(3);
const w = css('form', 'width', 375), mw = css('form', 'max-width', 375);
const wide = /px$/.test(w) && parseFloat(w) > 330 && !(/%$/.test(mw) || parseFloat(mw) <= 330);
log('форма на 375px: ' + (wide ? 'шире экрана' : 'в экран') + ' · на компьютере до ' + mw);
step(4);
log('картинок без alt: ' + $$('img').filter((i) => !i.hasAttribute('alt')).length + ' · телефон обязательный: ' + (attr('#phone', 'required') === '—' ? 'нет' : 'да'));
