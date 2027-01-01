// Что видно на готовой странице, по шагам ТЗ
const clean = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '—');
const is = (el, name) => clean(el).replace(/ё/g, 'е') === name.replace(/ё/g, 'е'); // «Еще» и «Ещё» одно и то же
const level = (name) => $$('h1, h2, h3, h4, h5, h6').filter((h) => is(h, name)).map((h) => h.tagName.toLowerCase()).join(' · ') || '—';
const items = (sel) => $$(sel).map((li) => clean(li).replace(/[.;,]$/, '')).join(' · ') || '—'; // точка в конце пункта: не ошибка
const link = (name) => $$('a').find((a) => is(a, name));
const attrOf = (el, name) => (el && el.hasAttribute(name) ? el.getAttribute(name).trim() : '—');
step(1);
log('Сырники как у бабушки: ' + level('Сырники как у бабушки'));
step(2);
log('картинка: ' + attr('img', 'src').replace(/^\.\//, ''));
log('alt: ' + attr('img', 'alt'));
log('ширина: ' + attr('img', 'width').replace(/px$/, ''));
step(3);
log('Ингредиенты: ' + level('Ингредиенты'));
const list = $$('ul').find((u) => clean(u).includes('Творог')); // у бонуса свой список
log('ингредиенты: ' + (list ? [...list.children].map((li) => li.tagName.toLowerCase() + ' ' + clean(li).replace(/[.;,]$/, '')).join(' · ') : '—'));
step(4);
log('Приготовление: ' + level('Приготовление'));
log('действия с номерами: ' + items('ol > li'));
step(5);
log('Совет: ' + level('Совет'));
step(6);
log('Ещё: ' + level('Ещё'));
const video = link('Видео-рецепт');
log('видео: ' + attrOf(video, 'href').replace(/\/$/, ''));
log('вкладка: ' + attrOf(video, 'target') + ' · noopener ' + (attrOf(video, 'rel').split(' ').includes('noopener') ? 'есть' : 'нет'));
step(7);
const mail = link('Написать автору');
log('письмо: ' + attrOf(mail, 'href'));
log('подсказка: ' + attrOf(mail, 'title').replace(/\.$/, ''));
