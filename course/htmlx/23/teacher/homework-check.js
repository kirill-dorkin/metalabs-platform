// Смотрим на результат: что пройдёт проверку браузера, что уйдёт на сервер, что увидит человек. Порядок полей и запись стилей любые
const one = (name) => $('[name="' + name + '"]');
const clean = (t) => t.replace(/\s+/g, ' ').replace(/[\s:*]+$/, '').trim();
// подпись поля: label с for на единственный такой id или label вокруг поля
const labelEl = (el) => {
  const id = el && el.getAttribute('id');
  return (el && ((id && $$('[id="' + id + '"]').length === 1 && $('label[for="' + id + '"]')) || el.closest('label'))) || null;
};
const labelOf = (el) => { const l = labelEl(el); return l ? clean([...l.childNodes].filter((n) => n !== el).map((n) => n.textContent).join(' ')) : 'не связана'; };
const kind = (el) => (!el ? 'нет поля' : el.tagName.toLowerCase() === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : el.tagName.toLowerCase());
// группа поля: fieldset и его legend первой строкой внутри
const groupOf = (el) => (el && el.closest('fieldset')) || null;
const title = (g) => { const first = g && g.firstElementChild; return first && first.tagName === 'LEGEND' ? clean(first.textContent) : '—'; };
const inside = (g) => (g ? [...g.querySelectorAll('input, textarea, select')].map((f) => f.getAttribute('name')).join(', ') : '—');
// отправит ли браузер форму с таким значением в поле
const passes = (el, v) => {
  if (!el) return 'нет поля';
  if (v === '') return el.hasAttribute('required') ? 'не уйдёт' : 'уйдёт';
  const min = Number(el.getAttribute('minlength') || 0), max = Number(el.getAttribute('maxlength') || Infinity);
  let ok = true;
  try { ok = !el.hasAttribute('pattern') || new RegExp('^(?:' + el.getAttribute('pattern') + ')$', 'u').test(v); } catch { ok = true; } // неверный шаблон браузер пропускает
  return ok && v.length >= min && v.length <= max ? 'уйдёт' : 'не уйдёт';
};
const tries = (el, list) => list.map((v) => (v === '' ? 'пусто' : '«' + v + '»') + ' ' + passes(el, v)).join(', ');
// цвет: var(--clay) и #a65d36, #eee и #eeeeee, white и #ffffff это одно и то же
const color = (v) => String(v).replace(/var\((--[\w-]+)[^)]*\)/g, (m, name) => css('body', name).replace('—', css('html', name))).replace(/^#(\w)(\w)(\w)$/, '#$1$1$2$2$3$3').replace(/^white$/, '#ffffff').replace(/rgb\((\d+), ?(\d+), ?(\d+)\)/g, (m, ...c) => '#' + c.slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join(''));
const px = (v) => String(v).replace(/([\d.]+)rem/g, (m, x) => x * 16 + 'px');
const state = (el, prop, ...names) => names.map((s) => hover(el, prop, 1200, s)).find((v) => v !== '—') || '—';

step(1);
log('запись уходит: ' + attr('form', 'action').replace(/^\.\//, '') + ' · в адресной строке ' + (attr('form', 'method').toLowerCase() === 'post' ? 'данных нет' : 'видно всё, что ввели'));
step(2);
const contacts = groupOf(one('name'));
log('группа имени: ' + title(contacts) + ' · в ней: ' + inside(contacts));
step(3);
log('имя: ' + tries(one('name'), ['', 'Анна', 'Ян Ли', 'Айгуль Асанова']));
log('телефон: ' + tries(one('phone'), ['', '12', '70012345а', '7001234567', '312456789', '412345678', '500123456', '700123456', '990123456']));
step(4);
const classes = $$('[name="workshop"]');
log('группа мастер-класса: ' + title(groupOf(classes[0])) + ' · в ней: ' + inside(groupOf(classes[0])));
for (const c of classes) log(kind(c) + ' ' + c.getAttribute('value') + ' · ' + labelOf(c) + (c.hasAttribute('checked') ? ' · выбран заранее' : '') + (c.hasAttribute('disabled') ? ' · выбрать нельзя' : '') + (css(labelEl(c), 'opacity') === '0.5' ? ' · бледный' : ''));
step(5);
const idea = one('idea');
log('поле: ' + labelOf(idea) + ' · ' + kind(idea) + ' · строк ' + attr('[name="idea"]', 'rows') + ' · не больше ' + attr('[name="idea"]', 'maxlength') + ' · ' + (idea && idea.textContent === '' ? 'внутри пусто' : 'внутри что-то есть'));
log('ответ: ' + tries(idea, ['', 'Кружку с котом']));
step(6);
const fields = ['name', 'phone', 'idea'];
const same = (f) => [...new Set(fields.map((n) => (one(n) ? f(one(n)) : 'нет поля')))].join(' и ');
log('рамка с курсором: ' + same((el) => color(state(el, 'border-color', 'focus-visible', 'focus'))) + ' · обводка браузера: ' + same((el) => (/^(none|0)/.test(state(el, 'outline', 'focus-visible', 'focus')) ? 'нет' : 'есть')));
log('после ошибки: рамка ' + same((el) => color(state(el, 'border-color', 'user-invalid'))) + ', фон ' + same((el) => color(state(el, 'background-color', 'user-invalid'))));
log('ошибка до ввода: ' + same((el) => (['border-color', 'background-color'].some((p) => /c0392b|fdecea/.test(css(el, p))) || state(el, 'border-color', 'invalid') !== '—' || state(el, 'background-color', 'invalid') !== '—' ? 'видна' : 'не видна')));
step(7);
const off = (el, prop) => color([state(el, prop, 'disabled'), css(el, prop)].find((v) => v !== '—') || '—');
log('поле сертификата: фон ' + off(one('gift'), 'background-color') + ', рамка ' + off(one('gift'), 'border-color') + (off(one('gift'), 'border-style') === 'dashed' ? ' из чёрточек' : ''));
const badge = one('gift') && labelEl(one('gift')) && labelEl(one('gift')).querySelector('.badge');
log('слово в подписи: ' + (badge ? 'метка «' + clean(badge.textContent) + '»' : 'обычный текст'));
log('остальные поля серые: ' + same((el) => (color(css(el, 'background-color')) === '#eeeeee' ? 'да' : 'нет')));
step(8);
open('thanks.html');
const way = css('.done', 'display'), set = (...props) => props.some((p) => /^center( center)?$/.test(css('.done', p)));
const both = way === 'grid' ? set('place-items', 'place-content') || (set('justify-items', 'justify-content') && set('align-items', 'align-content')) : way === 'flex' && set('justify-content') && set('align-items');
const alone = /^(grid|flex)$/.test(way) && css('.thanks', 'margin') === 'auto'; // одна карточка с margin: auto тоже встаёт в центр
// body на весь экран: слой, прибитый к четырём краям (урок 20), или высота экрана
const tall = (/^(fixed|absolute)$/.test(css('.done', 'position')) && ['top', 'right', 'bottom', 'left'].every((s) => /^0(px)?$/.test(css('.done', s)))) || ['min-height', 'height'].some((p) => /^100(vh|dvh|svh)$/.test(css('.done', p)));
log('карточка «Спасибо»: ' + ((both || alone) && tall ? 'в центре экрана' : 'не в центре'));
log('вид: фон ' + color(css('.thanks', 'background-color')) + ' · отступ ' + ['top', 'right', 'bottom', 'left'].map((s) => px(css('.thanks', 'padding-' + s))).join(' ') + ' · углы ' + px(css('.thanks', 'border-radius')) + ' · текст ' + css('.thanks', 'text-align'));
log('появление: ' + css('.thanks', 'animation-name') + ' · ' + css('.thanks', 'animation-duration').replace(/^\.8s$|^800ms$/, '0.8s'));
