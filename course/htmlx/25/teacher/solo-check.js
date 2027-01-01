// Подвал с контактами, меню ко всем разделам, шапка на телефоне
step(1);
log('подвал: ' + count('footer') + ' · id ' + attr('footer', 'id') + ' · телефон ' + attr('footer a[href^="tel:"]', 'href'));
step(2);
const links = $$('nav a').map((a) => a.getAttribute('href') || '');
log('ссылок в меню: ' + links.length + ' · ведут в никуда: ' + links.filter((h) => !/^#[\w-]+$/.test(h) || !$(h)).length + ' · разных мест: ' + new Set(links.filter((h) => /^#[\w-]+$/.test(h) && $(h))).size);
step(3);
log('шапка на 375px: ' + css('header', 'flex-wrap', 375));
