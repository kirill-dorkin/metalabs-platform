// Подвал с контактами, меню ко всем разделам, шапка на телефоне, список проверки
step(1);
log('подвал: ' + count('footer') + ' · id ' + attr('footer', 'id') + ' · телефон ' + attr('footer a[href^="tel:"]', 'href'));
step(2);
const links = $$('nav a').map((a) => a.getAttribute('href') || '');
log('ссылок в меню: ' + links.length + ' · ведут в никуда: ' + links.filter((h) => !/^#[\w-]+$/.test(h) || !$(h)).length);
step(3);
log('шапка на 375px: ' + css('header', 'flex-wrap', 375));
step(4);
log('телефон обязательный: ' + (attr('input[name="phone"]', 'required') === '—' ? 'нет' : 'да') + ' · картинок без alt: ' + $$('img').filter((i) => !i.hasAttribute('alt')).length);
