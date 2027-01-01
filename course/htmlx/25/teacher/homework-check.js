// Смотрим на результат: куда ведут ссылки, что видно на 375, 768 и 1280. Теги, классы, id и способ (grid или flex) любые
const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const say = (t) => clean(t).toLowerCase().replace(/ё/g, 'е');
// var(--clay) и #a65d36, #fff и #ffffff, 4rem и 64px это одно и то же
const real = (v, w = 1280) => {
  const s = String(v).replace(/var\((--[\w-]+)[^)]*\)/g, (m, name) => css('html', name, w).replace('—', css('body', name, w)));
  return s.replace(/([\d.]+)rem/g, (m, x) => x * 16 + 'px').replace(/^#(\w)(\w)(\w)$/, '#$1$1$2$2$3$3').replace(/^white$/, '#ffffff').replace(/rgb\((\d+), ?(\d+), ?(\d+)\)/g, (m, ...c) => '#' + c.slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join(''));
};
const get = (el, prop, w = 1280) => (el ? real(css(el, prop, w), w) : '—');
const px = (el, prop, w) => parseFloat(get(el, prop, w)) || 0;
const order = $$('*'), before = (a, b) => !!(a && b && order.indexOf(a) < order.indexOf(b)); // compareDocumentPosition у linkedom ошибается
// самый маленький элемент, в котором есть все эти
const around = (list) => { let el = list.every(Boolean) ? list[0] : null; while (el && !list.every((x) => el.contains(x))) el = el.parentElement; return el; };
const part = (box, el) => (box && el ? [...box.children].find((c) => c.contains(el)) : null);
const same = (list) => [...new Set(list)].join(' и ') || '—';

// колонки сетки на ширине w, когда места avail: сколько их и сколько px они займут самое меньшее
const size = (t, avail) => { const m = t.match(/^minmax\((.+),[^,]+\)$/); if (m) return size(m[1].trim(), avail); const k = t.match(/^min\((.+),(.+)\)$/); if (k) return Math.min(size(k[1].trim(), avail), size(k[2].trim(), avail)); return /px$/.test(t) ? parseFloat(t) : /%$/.test(t) ? (avail * parseFloat(t)) / 100 : 0; };
const split = (v) => { const out = []; let depth = 0, cur = ''; for (const c of v) { if (c === '(') depth++; if (c === ')') depth--; if (c === ' ' && !depth) { if (cur) out.push(cur); cur = ''; } else cur += c; } return cur ? [...out, cur] : out; };
function columns(box, w, avail) {
  const v = get(box, 'grid-template-columns', w), gap = px(box, 'column-gap', w), list = [];
  for (const t of /^(—|none)$/.test(v) ? ['1fr'] : split(v)) {
    const r = t.match(/^repeat\(\s*([\w-]+)\s*,\s*(.+)\)$/);
    if (!r) { list.push(size(t, avail)); continue; }
    const one = split(r[2]).map((x) => size(x, avail)), sum = one.reduce((a, b) => a + b, 0) + gap * one.length;
    for (let i = /^\d/.test(r[1]) ? Number(r[1]) : Math.max(1, Math.floor((avail + gap) / (sum || avail))); i > 0; i--) list.push(...one);
  }
  return { n: list.length, min: list.reduce((a, b) => a + b, 0) + gap * (list.length - 1) };
}
// как стоят соседи: в ряд или друг под другом
function look(box, w, avail) {
  if (!box) return 'нет';
  const way = get(box, 'display', w), kids = box.children.length;
  if (way === 'flex') return /column/.test(get(box, 'flex-direction', w)) || (w < 701 && /^wrap/.test(get(box, 'flex-wrap', w))) ? 'друг под другом' : 'в ряд';
  const n = way === 'grid' ? Math.min(columns(box, w, avail).n, kids) : 1;
  return n >= kids ? 'в ряд' : n === 1 ? 'друг под другом' : 'по ' + n;
}
const width = { 375: 343, 700: 668, 768: 444, 1280: 756 }; // место внутри main

const heading = (name) => $$('h2').find((h) => say(h.textContent) === say(name));
const sectionOf = (name) => { const h = heading(name); return h ? h.closest('section') || h.parentElement : null; };
// куда приведёт ссылка: название раздела или подвал
function target(a) {
  const href = (a && a.getAttribute('href')) || '', el = /^#[^\s#]+$/.test(href) ? $$('[id]').find((x) => x.getAttribute('id') === href.slice(1)) : null;
  if (!el) return 'никуда';
  if (el.closest('footer')) return 'подвал';
  const s = el.closest('section'), h = s && s.querySelector('h2');
  return h ? clean(h.textContent) : 'другое место';
}
const menu = $$('nav a'), item = (name) => menu.find((a) => say(a.textContent) === say(name));

step(1);
log('меню «Расписание»: ' + target(item('Расписание')) + ' · меню «Мастер-классы»: ' + target(item('Мастер-классы')));

step(2);
const masters = sectionOf('Мастера'), names = ['Айпери', 'Бакыт', 'Нурай'], jobs = ['12 лет за гончарным кругом', 'Обжиг и глазурь', 'Роспись по тарелкам'];
const leaf = (root, ok) => (root ? [...root.querySelectorAll('*')].filter((e) => ok(clean(e.textContent)) && ![...e.children].some((c) => ok(clean(c.textContent))))[0] : null);
const titles = names.map((n) => leaf(masters, (t) => say(t) === say(n)));
const list = around(titles), cards = titles.map((t) => part(list, t));
log('раздел «Мастера»: ' + (!masters ? 'нет' : before(heading('Работы учеников'), heading('Мастера')) && before(heading('Мастера'), heading('Вопросы')) ? 'после работ, до вопросов' : 'не на месте'));
log('имена заголовками: ' + same(titles.map((t) => (t && t.closest('h3, h4') ? 'да' : 'нет'))) + ' · чем занят: ' + same(cards.map((c, i) => (c && say(c.textContent).includes(say(jobs[i])) ? 'есть' : 'нет'))));
const sample = $('#classes article'), face = (c) => ['background-color', 'border-radius', 'padding-top', 'padding-left'].map((p) => get(c, p)).join(' ');
log('карточки: ' + same(cards.map((c) => (!c ? 'нет' : face(c) === face(sample) ? 'как у мастер-классов' : 'другие'))) + ' · на 1280 ' + look(list, 1280, width[1280]) + ' · на 375 ' + look(list, 375, width[375]));

step(3);
const letters = [/^[АA]$/, /^[БB]$/, /^[НH]$/].map((re, i) => leaf(cards[i], (t) => re.test(t)));
const round = (el) => { const r = get(el, 'border-radius'), w = get(el, 'width'); return w === get(el, 'height') && (/%$/.test(r) ? parseFloat(r) >= 50 : parseFloat(r) >= parseFloat(w) / 2) ? 'круг ' + w : 'не круг'; };
const center = (el) => {
  const way = get(el, 'display'), has = (...p) => p.some((x) => /^center( center)?$/.test(get(el, x))), text = get(el, 'text-align') === 'center';
  if (way === 'grid') return has('place-items', 'place-content') || ((has('justify-items', 'justify-content') || text) && has('align-items', 'align-content'));
  if (way === 'flex') return has('justify-content') && has('align-items');
  return way !== '—' || (el && !/^(SPAN|B|STRONG|I|EM)$/.test(el.tagName)) ? text && get(el, 'line-height') === get(el, 'height') : false;
};
log('буква: ' + same(letters.map((el, i) => (!el ? 'нет' : before(el, titles[i]) ? 'над именем' : 'не над именем'))) + ' · ' + same(letters.map((el) => (el ? round(el) : 'нет'))) + ' · ' + same(letters.map((el) => (el && center(el) ? 'в центре' : 'не в центре'))));
log('цвет круга ' + same(letters.map((el) => get(el, 'background-color'))) + ' · буква ' + same(letters.map((el) => get(el, 'color') + ' ' + get(el, 'font-size'))));

step(4);
const foot = $$('footer').find((f) => /токтогула/i.test(f.textContent)) || $('footer');
const inFoot = (re) => leaf(foot, (t) => re.test(t)), link = (re) => (foot ? [...foot.querySelectorAll('a')].find((a) => re.test(a.textContent)) : null);
const street = inFoot(/токтогула/i), phone = link(/777/), mail = link(/@/), copy = inFoot(/©/), parts = around([street, phone, copy]);
log('подвал: ' + (!foot ? 'нет' : !foot.closest('main, aside') && before($('aside'), foot) ? 'внизу страницы' : 'не на месте') + ' · адрес ' + (street && /бишкек.*токтогула.*40/i.test(clean(street.textContent)) ? 'есть' : 'нет') + ' · © ' + (copy && /©\s*2027.*глина/i.test(clean(copy.textContent)) ? 'есть' : 'нет'));
log('номер: ' + (phone ? (phone.getAttribute('href') || '—').replace(/[\s()-]/g, '') : 'не ссылка') + ' · почта: ' + (mail ? (mail.getAttribute('href') || '—').trim() : 'не ссылка'));
const own = [street, phone, copy].map((x) => part(parts, x));
log('частей: ' + (parts ? parts.children.length : 0) + ' · дни рядом с адресом: ' + (own[0] && /пятница.*суббота.*воскресенье/i.test(clean(own[0].textContent)) ? 'да' : 'нет') + ' · почта рядом с номером: ' + (own[1] && mail && own[1].contains(mail) ? 'да' : 'нет'));

step(5);
// сколько колонок страницы занял подвал
function span(w, cols) {
  const area = get(foot, 'grid-area', w), line = get(foot, 'grid-column', w);
  if (/^[a-z_][\w-]*$/i.test(area) && area !== 'auto') { const rows = (get($('body'), 'grid-template-areas', w).match(/"[^"]+"/g) || []).map((r) => r.replace(/"/g, '').trim().split(/\s+/)); return rows.some((r) => r.filter((x) => x === area).length === cols) ? 'вся ширина' : 'не вся ширина'; }
  const four = area.split('/').map((x) => x.trim()), two = line !== '—' ? line.split('/').map((x) => x.trim()) : four.length > 1 ? [four[1], four[3]] : [get(foot, 'grid-column-start', w), get(foot, 'grid-column-end', w)];
  const t = two.map((x) => (!x || x === '—' ? 'auto' : x)).concat('auto').slice(0, 2).join(' ');
  return (cols === 2 ? /^(1 -1|-1 1|1 3|1 span 2|span 2 auto|auto span 2|span 2 -1|span 2 3)$/ : /^(1 -1|-1 1|1 2|1 auto|auto auto|1 span 1|span 1 auto|auto span 1)$/).test(t) ? 'вся ширина' : 'не вся ширина';
}
const ink = (el) => { for (let e = el; e; e = e.parentElement) { const v = get(e, 'color'); if (v !== '—' && v !== 'inherit') return v; if (e.tagName === 'A' && v === '—') return 'синий браузера'; } return '—'; };
log('подвал: фон ' + get(foot, 'background-color') + ' · текст ' + ink(street) + ' · ссылки ' + same([phone, mail].map(ink)));
log('полоса на 1280: ' + span(1280, 2) + ' · на 375: ' + span(375, 1));
const side = (w) => { const p = (s) => px(foot, 'padding-' + s, w) + (parts && parts !== foot ? px(parts, 'padding-' + s, w) : 0); return p('left') === px($('header'), 'padding-left', w) && p('right') === px($('header'), 'padding-right', w) ? 'как у шапки' : 'не как у шапки'; };
log('поля по бокам: ' + same([side(1280), side(375)]));
log('части на 1280: ' + look(parts, 1280, 1216) + ' · на 700: ' + look(parts, 700, 668) + ' · на 375: ' + look(parts, 375, 343));
// место под последней строкой: кнопка «Записаться» занимает внизу экрана 60px
let room = 0;
for (let e = copy; e; e = e.parentElement) room += px(e, 'padding-bottom', 375) + (e.tagName === 'P' && css(e, 'margin-bottom', 375) === '—' ? 16 : px(e, 'margin-bottom', 375));
log('кнопка на телефоне закрывает последнюю строку: ' + (room >= 60 ? 'нет' : 'да'));

step(6);
const days = ['Пятница', 'Суббота', 'Воскресенье'].map((d) => leaf(sectionOf('Расписание'), (t) => say(t) === say(d))), week = around(days);
const wide = (w) => { if (!week) return 'нет расписания'; const cells = [...week.children].map((c) => Math.max(px(c, 'width', w), px(c, 'min-width', w))), own2 = Math.max(px(week, 'width', w), px(week, 'min-width', w)); return Math.max(get(week, 'display', w) === 'grid' ? columns(week, w, width[w]).min : 0, own2 > 0 && !/%$/.test(get(week, 'width', w)) ? own2 : 0, ...cells.map((c, i) => (/%$/.test(get(week.children[i], 'width', w)) ? 0 : c))) <= width[w] ? 'помещается' : 'шире экрана'; };
log('расписание на 375: ' + wide(375) + ' · на 768: ' + wide(768) + ' · на 1280: ' + look(week, 1280, width[1280]));

step(7);
log('меню: ' + menu.map((a) => clean(a.textContent) + ' → ' + target(a)).join(', '));

step(8);
const tel = $('[name="phone"]'), passes = (v) => { if (!tel) return 'нет поля'; if (!v) return tel.hasAttribute('required') ? 'не уйдёт' : 'уйдёт'; const p = tel.getAttribute('pattern'); return !p || new RegExp('^(?:' + p + ')$').test(v) ? 'уйдёт' : 'не уйдёт'; };
log('заявка: без телефона ' + passes('') + ', «12» ' + passes('12') + ', «700123456» ' + passes('700123456'));
const bowl = $$('img').find((i) => /bowl/.test(i.getAttribute('src') || ''));
log('картинок без описания: ' + $$('img').filter((i) => !clean(i.getAttribute('alt'))).length + ' · описание миски: ' + (bowl && /миск|пиал|чаш|посуд/i.test(bowl.getAttribute('alt') || '') ? 'о ней' : 'не о ней'));
const ids = $$('[id]').map((e) => e.getAttribute('id'));
log('повторяющихся id: ' + ids.filter((x, i) => ids.indexOf(x) !== i).length);
