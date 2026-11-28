// Подвал с контактами, меню ко всем разделам, карточки на телефоне
step(1);
log('подвал: ' + count('footer') + ' · id ' + attr('footer', 'id') + ' · телефон ' + attr('footer a[href^="tel:"]', 'href'));
step(2);
const links = $$('nav a').map((a) => a.getAttribute('href') || '');
log('ссылок в меню: ' + links.length + ' · ведут в никуда: ' + links.filter((h) => !/^#[\w-]+$/.test(h) || !$(h)).length);
step(3);
const w = css('article', 'width', 375), mw = css('article', 'max-width', 375);
log('карточки на 375px: ' + (/px$/.test(w) && parseFloat(w) > 330 && !(/%$/.test(mw) || parseFloat(mw) <= 330) ? 'шире экрана' : 'в экран'));
