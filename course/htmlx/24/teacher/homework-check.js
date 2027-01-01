// Что видно на странице: язык, значок, числа без разрыва, ошибки валидатора, лишние отступы. Теги и запись стилей любые из выученных
const NB = '\u00a0';
const two = (f) => ['index.html', 'thanks.html'].map((p) => { open(p); return p + ' ' + f(); }).join(' · '); // обе страницы сайта
const flat = (el) => (el ? el.textContent.replace(/[ \t\n\r]+/g, ' ').trim() : ''); // неразрывный пробел остаётся собой
const whole = (t, a, b) => (t.includes(a + NB + b) ? 'целиком' : t.includes(a + ' ' + b) ? 'может разорваться' : 'нет');
const px = (v) => (v === '0' ? '0px' : String(v).replace(/([\d.]+)rem/g, (m, x) => x * 16 + 'px'));
const color = (v) => String(v).replace(/var\((--[\w-]+)[^)]*\)/g, (m, name) => css('body', name).replace('—', css('html', name))).replace(/^#(\w)(\w)(\w)$/, '#$1$1$2$2$3$3').replace(/rgb\((\d+), ?(\d+), ?(\d+)\)/g, (m, ...c) => '#' + c.slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join(''));
const sides = (sel, start, end) => [...new Set(['top', 'right', 'bottom', 'left'].map((s) => css(sel, start + s + end).replace(/^—$/, () => css(sel, start.slice(0, -1) + end))))].join(' ');

step(1);
log('язык: ' + two(() => attr('html', 'lang').toLowerCase().replace(/^ru-.*/, 'ru')));
step(2);
const icon = () => { const el = $$('link').find((l) => /(^|\s)icon(\s|$)/i.test(l.getAttribute('rel') || '')); return !el ? 'нет' : !el.closest('head') ? 'не в head' : exists(el.getAttribute('href')) ? 'есть' : 'файл не найден'; };
log('значок вкладки: ' + two(icon));
open('index.html');
step(3);
const prices = $$('.price').map(flat).join(' ');
log('цены: 1 800 ' + whole(prices, '1', '800') + ', 2 000 ' + whole(prices, '2', '000') + ', 2 500 ' + whole(prices, '2', '500'));
step(4);
const ask = $$('dt').find((d) => /с детьми/i.test(d.textContent));
const answer = ask && ask.nextElementSibling;
log('вопрос про детей: ' + (ask ? 'есть' : 'нет') + ' · ответ под ним: ' + (answer && answer.tagName === 'DD' ? 'есть' : 'нет'));
log('в ответе: знак < ' + (/<\s*10/.test(flat(answer)) ? 'виден' : 'не виден') + ', цена ' + whole(flat(answer), '1', '200'));
step(6);
const ids = $$('[id]').map((e) => e.id);
const silent = $$('img').filter((i) => !(i.getAttribute('alt') || '').trim()).length;
log('картинок без описания: ' + silent + ' · одинаковых id: ' + (ids.length - new Set(ids).size));
const target = (a) => { const el = $$('[id]').find((e) => '#' + e.id === a.getAttribute('href')); return el ? flat(el.querySelector('h2')) : 'никуда'; };
log('меню: ' + $$('nav a').map((a) => flat(a) + ' → ' + target(a)).join(' · '));
step(7);
const off = (v) => /^(none|hidden|0(px|rem|em)?)$/.test(v);
const gone = (v) => v === '—' || off(v); // лишнюю строку можно и стереть
const line = ['border-top-width', 'border-top-style'].some((p) => gone(css('.questions', p))) || ['border-width', 'border-style'].some((p) => off(css('.questions', p)));
log('лишний слой: под фото ' + (gone(css('.gallery', 'margin-bottom')) ? 'убран' : 'остался') + ' · над «Вопросами» ' + (line ? 'убран' : 'остался'));
const hidden = [['#works', 'margin-bottom'], ['.questions', 'margin-top'], ['.questions h2', 'margin-top']].some((a) => css(...a).startsWith('-'));
log('новых отступов поверх старых: ' + (hidden ? 'есть' : 'нет') + ' · внутри разделов: ' + px(css('#works', 'padding-bottom')) + ' и ' + px(css('.questions', 'padding-top')));
open('thanks.html');
step(5);
const items = $$('.memo ul > li').map(flat);
const has = (word) => items.find((t) => t.toLowerCase().includes(word)) || '';
log('памятка: ' + text('.memo h2') + ' · пунктов ' + items.length);
log('ногти: знак < ' + (/<\s*3/.test(has('ногти')) ? 'виден' : 'не виден') + ', 3 мм ' + whole(has('ногти'), '3', 'мм') + ' · 7 дней ' + whole(has('изделие'), '7', 'дней'));
log('глина домой: 2 кг ' + whole(has('глина домой'), '2', 'кг') + ', 1 100 ' + whole(has('глина домой'), '1', '100') + ', слово сом ' + whole(has('глина домой'), '100', 'сом'));
const secret = $$('.memo li *').find((e) => flat(e).includes('<glina>'));
log('пароль: ' + (has('пароль').includes('<glina>') ? 'виден с уголками' : 'не виден') + ' · ' + (secret && /^(STRONG|B)$/.test(secret.tagName) ? 'важное слово' : 'обычный текст'));
step(8);
log('записка: фон ' + color(css('.memo', 'background-color')) + ' · рамка ' + sides('.memo', 'border-', '-width') + ' ' + sides('.memo', 'border-', '-style') + ' ' + color(sides('.memo', 'border-', '-color')) + ' · углы ' + px(css('.memo', 'border-radius')) + ' · внутри ' + px(sides('.memo', 'padding-', '')) + ' · текст ' + css('.memo', 'text-align').replace('start', 'left'));
const size = css('.memo h2', 'font-size');
log('заголовок: ' + px(size) + (/rem$/.test(size) ? ', растёт с настройками' : ', не растёт с настройками'));
log('пароль цвета ' + (secret ? color(css(secret, 'color')) : 'всего текста'));
const zero = (v) => (px(v) === '0px' ? 'нет' : 'есть');
log('отступы браузера: над заголовком ' + zero(css('.memo h2', 'margin-top')) + ' · под списком ' + zero(css('.memo ul', 'margin-bottom')) + ' · слева от пунктов ' + px(css('.memo ul', 'padding-left')));
