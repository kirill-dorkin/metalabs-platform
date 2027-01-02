// Поля ищем по имени для сервера (name): id и способ связать подпись ученик выбирает сам
const one = (name) => $('[name="' + name + '"]');
const clean = (t) => t.replace(/\s+/g, ' ').replace(/[\s:*]+$/, '').trim();
// подпись поля: label с for на единственный такой id или label вокруг поля. Текст вариантов списка не считаем
const labelOf = (el) => {
  const id = el && el.getAttribute('id');
  const l = el && ((id && $$('[id="' + id + '"]').length === 1 && $('label[for="' + id + '"]')) || (el.closest('label') && !(el.closest('label').getAttribute('for')) && el.closest('label')));
  return l ? clean([...l.childNodes].filter((n) => n !== el).map((n) => n.textContent).join(' ')) : 'не связана';
};
const kind = (el) => (!el ? 'нет поля' : el.tagName.toLowerCase() === 'input' ? el.getAttribute('type') || 'text' : el.tagName.toLowerCase());
const must = (el) => (el && el.hasAttribute('required') ? 'обязательное' : 'необязательное');
const field = (name) => 'подпись ' + labelOf(one(name)) + ' · ' + kind(one(name)) + ' · ' + must(one(name));
step(1);
log('имя: ' + field('name'));
log('телефон: ' + field('phone'));
step(2);
log('день: ' + field('day'));
log('услуга: подпись ' + labelOf(one('service')) + ' · ' + kind(one('service')));
log('варианты услуги: ' + $$('[name="service"] option').map((o) => o.getAttribute('value') + '=' + clean(o.textContent)).join(', '));
step(3);
const masters = $$('[name="master"]');
log('мастера: ' + masters.map((m) => kind(m) + ' ' + m.getAttribute('value') + '=' + labelOf(m)).join(', '));
log('выбран заранее: ' + masters.filter((m) => m.hasAttribute('checked')).map((m) => m.getAttribute('value')).join(', '));
step(4);
log('обещание: ' + field('promise'));
const send = $('form button, form input[type="submit"]');
log('кнопка: ' + (send ? (send.getAttribute('type') || 'submit') + ' · ' + clean(send.textContent || send.getAttribute('value') || '') : 'нет'));
const asked = ['name', 'phone', 'day', 'service', 'master', 'promise'];
log('других полей без подписи: ' + $$('form input, form select, form textarea').filter((el) => !asked.includes(el.getAttribute('name')) && !['submit', 'button', 'hidden'].includes(el.getAttribute('type')) && labelOf(el) === 'не связана').length);
step(5);
const fields = ['name', 'phone', 'day', 'service'];
const same = (f) => [...new Set(fields.map((n) => f(one(n))))].join(' и ');
const column = css('.form', 'display') === 'grid' || (css('.form', 'display') === 'flex' && css('.form', 'flex-direction') === 'column');
log('форма: ' + (column ? 'столбик' : css('.form', 'display')) + ' · между строками ' + css('.form', 'row-gap'));
log('ширина полей: ' + same((el) => css(el, 'width')));
const page = (el, prop) => css(el, prop) === 'inherit' || (css(el, prop) !== '—' && el.parentElement && css(el, prop) === css(el.parentElement, prop)); // тот же шрифт, что вокруг, в любой записи
log('шрифт полей: ' + same((el) => (css(el, 'font') === 'inherit' || (page(el, 'font-family') && page(el, 'font-size')) ? 'как на странице' : 'свой')));
log('отступ внутри полей: ' + same((el) => ['top', 'right', 'bottom', 'left'].map((s) => css(el, 'padding-' + s)).join(' ')));
log('рамка полей: ' + same((el) => css(el, 'border-top-width').replace('—', css(el, 'border-width')) + ' ' + css(el, 'border-top-color').replace('—', css(el, 'border-color')) + ' · углы ' + css(el, 'border-radius')));
step(6);
const focus = (el, prop) => [hover(el, prop, 1200, 'focus'), hover(el, prop, 1200, 'focus-visible')].find((v) => v !== '—') || '—';
log('рамка поля с курсором: ' + same((el) => focus(el, 'border-color')));
log('обводка браузера: ' + same((el) => (/^(none|0)/.test(focus(el, 'outline')) ? 'нет' : 'есть')));
step(7);
const cols = (w) => css('.form__row', 'grid-template-columns', w).replace(/repeat\((\d+), ([^()]+)\)/g, (m, n, x) => Array(Number(n)).fill(x).join(' ')).replace(/^(—|none|100%)$/, '1fr');
log('ряд: ' + css('.form__row', 'display') + ' · между ячейками ' + css('.form__row', 'gap', 599));
log('колонки на 599px: ' + cols(599));
log('колонки на 600px: ' + cols(600));
