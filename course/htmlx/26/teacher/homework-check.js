// Смотрим на результат: что прочитает сервер и что увидит гость. Теги, классы, id и способ (grid, flex, таблица) любые.
// Публикацию (шаг 7) проверяет ссылка на телефоне, не файлы
const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const say = (t) => clean(t).toLowerCase().replace(/ё/g, 'е');
// var(--fire) и #f2b84b, #fff и #ffffff, 1rem и 16px это одно и то же
const real = (v) => String(v).replace(/var\((--[\w-]+)[^)]*\)/g, (m, name) => css('html', name).replace('—', css('body', name))).replace(/([\d.]+)rem/g, (m, x) => x * 16 + 'px').replace(/^#(\w)(\w)(\w)$/, '#$1$1$2$2$3$3').replace(/^white$/, '#ffffff').replace(/rgb\((\d+), ?(\d+), ?(\d+)\)/g, (m, ...c) => '#' + c.slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join(''));
const get = (el, prop) => (el ? real(css(el, prop)) : '—');
const px = (el, prop) => parseFloat(get(el, prop)) || 0;
const fill = (el) => { const c = get(el, 'background-color'); return c !== '—' ? c : get(el, 'background'); };
const same = (list) => [...new Set(list)].join(' и ') || '—';
// самый глубокий элемент, текст которого подходит
const leaf = (root, ok) => (root ? [...root.querySelectorAll('*')].filter((e) => ok(clean(e.textContent)) && ![...e.children].some((c) => ok(clean(c.textContent))))[0] : null);
const around = (list) => { let el = list.every(Boolean) ? list[0] : null; while (el && !list.every((x) => el.contains(x))) el = el.parentElement; return el; };
const ink = (el) => { for (let e = el; e; e = e.parentElement) { const v = get(e, 'color'); if (v !== '—' && v !== 'inherit') return v; } return '—'; };
// куда ведёт ссылка с таким текстом
const goes = (name) => { const a = $$('a').find((x) => say(x.textContent).includes(name)); return a ? (a.getAttribute('href') || '—').trim().replace(/[\s()-]/g, '').replace(/^\.\/(?=.)/, '').replace(/^\.\/$/, 'index.html') : 'нет ссылки'; };

step(1);
const about = $$('meta').filter((m) => say(m.getAttribute('name')) === 'description'), story = clean(about[0] && about[0].getAttribute('content'));
log('подпись под ссылкой: ' + (!story ? 'нет' : about.length > 1 ? 'их две' : story.length < 50 ? 'короче 50 знаков' : story.length > 160 ? 'длиннее 160 знаков' : 'есть'));
log('город: ' + (/бишкек/i.test(story) ? 'назван' : 'не назван') + ' · что за место: ' + (/мастерск|керами|глин|гончар|посуд|леп/i.test(story) ? 'понятно' : 'не понятно'));

step(2);
// путь сервер не найдёт: большие буквы, чужой диск, обратная косая черта. Своя новая картинка маленькими буквами подходит
const local = (list) => list.map((p) => clean(p).replace(/^(\.\/)+/, '')).filter((p) => p && !/^(https?:)?\/\//i.test(p));
const lost = (list) => list.filter((p) => p !== p.toLowerCase() || /^[a-z]+:|\\|^\//i.test(p)).length;
const used = () => local([...$$('img').map((i) => i.getAttribute('src')), ...$$('link[href]').map((l) => l.getAttribute('href'))]);
const report = (name, need) => { const p = used(), no = need.filter((f) => !p.includes(f)); return name + ': не найдёт сервер ' + lost(p) + (no.length ? ', нет в коде ' + no.join(', ') : ''); };
log(report('index.html', ['img/favicon.png', 'style.css', 'img/mug.svg', 'img/vase.svg', 'img/plate.svg', 'img/bowl.svg']));
const photo = [css('.hero', 'background-image'), css('.hero', 'background')].map((v) => (v.match(/url\(\s*["']?([^"')]+)/) || [])[1]).filter(Boolean);
log('большое фото: ' + (photo[0] ? photo[0].replace(/^\.\//, '') : 'нет'));
open('thanks.html');
log(report('thanks.html', ['img/favicon.png', 'style.css']));
open('index.html');

step(3);
const title = $$('h2, h3').find((h) => say(h.textContent) === 'праздник открытия'), party = title ? title.closest('section') || title.parentElement : null;
const order = $$('*'), at = (el) => order.indexOf(el); // compareDocumentPosition у linkedom ошибается
log('раздел «Праздник открытия»: ' + (!party ? 'нет' : at(title) > at($('.hero')) && at(title) < at($$('h2').find((h) => say(h.textContent) === 'о мастерской')) && title.closest('main') ? 'сразу под большим фото' : 'не на месте'));
log('строка про субботу: ' + (/эту субботу.*вход свободный/.test(say(party && party.textContent)) ? 'есть' : 'нет'));
const events = ['Экскурсия по мастерской', 'Лепим кружку все вместе', 'Бакыт открывает печь', 'Чай и подарки'], times = ['12:00', '13:00', '15:00', '16:00'];
log('программа: ' + (new RegExp(events.map((e, i) => times[i] + '[^а-я0-9]*' + say(e)).join('[^а-я0-9]*')).test(say(party && party.textContent)) ? 'четыре строки по порядку' : 'не по порядку или не вся'));
const first = $('nav a'), where = ((first && first.getAttribute('href')) || '').trim(), goal = /^#./.test(where) ? $$('[id]').find((e) => e.id === where.slice(1)) : null;
log('первый пункт меню: ' + clean(first && first.textContent) + ' → ' + (goal && party && (goal === party || party.contains(goal)) ? 'к празднику' : 'не к празднику'));

step(4);
const rows = events.map((e) => leaf(party, (t) => say(t).includes(say(e)))), clocks = times.map((t) => leaf(party, (x) => x.replace(/[\s—–-]+$/, '') === t));
let board = around(rows); while (board && board !== party && fill(board) === '—') board = board.parentElement;
log('афиша: фон ' + fill(board) + ' · текст ' + same(rows.map(ink)) + ' · углы ' + get(board, 'border-radius') + ' · поля ' + same(['top', 'right', 'bottom', 'left'].map((s) => get(board, 'padding-' + s))));
const fat = (el) => { for (let e = el; e && e !== board; e = e.parentElement) { const w = get(e, 'font-weight'); if (w !== '—') return w === 'bold' || Number(w) >= 600; if (/^(STRONG|B|TH)$/.test(e.tagName)) return true; } return false; };
log('время: цвет ' + same(clocks.map((c) => (c ? ink(c) : 'нет'))) + ' · ' + same(clocks.map((c) => (c && fat(c) ? 'жирное' : 'не жирное'))));
// место под время: ширина самого времени или первая колонка сетки
const room = (c) => {
  for (let e = c; e && e !== party; e = e.parentElement) {
    const up = e.parentElement, way = get(up, 'display'), cols = get(up, 'grid-template-columns'), free = e.tagName === 'TD' || e.tagName === 'TH' || /flex|grid/.test(way) || /block|cell/.test(get(e, 'display')) || get(e, 'float') === 'left';
    const own = [px(e, 'width'), px(e, 'min-width'), px(e, 'flex-basis'), parseFloat((get(e, 'flex').match(/[\d.]+px/) || [])[0]) || 0].find((x) => x > 0);
    if (free && own) return own + 'px';
    if (/grid/.test(way) && /^[\d.]+px/.test(cols)) return parseFloat(cols) + 'px';
    if (e === board) break;
  }
  return 'по тексту';
};
log('место под время: ' + same(clocks.map((c) => (c ? room(c) : 'нет'))));
const items = rows.map((r) => r && r.closest('li')), list = items[0] && items[0].parentElement;
const bare = (li) => /none/.test(get(li, 'list-style') + get(li, 'list-style-type') + get(list, 'list-style') + get(list, 'list-style-type')) || /flex|grid|^block/.test(get(li, 'display'));
log('маркеры и номера: ' + (rows.every(Boolean) && items.every((li) => !li || bare(li)) ? 'нет' : 'есть'));

step(5);
open('404.html');
const sorry = $$('h1, h2').find((h) => /такой страницы нет/.test(say(h.textContent)));
log('404.html: заголовок ' + (sorry ? 'есть' : 'нет') + ' · строка ' + (/проверьте адрес или начните с главной/.test(say($('body') && $('body').textContent)) ? 'есть' : 'нет'));
let card = sorry; while (card && card.tagName !== 'BODY' && fill(card) === '—') card = card.parentElement;
const mid = (el) => { if (!el) return false; const way = get(el, 'display'), has = (...p) => p.some((x) => /^center( center)?$/.test(get(el, x))); return way === 'grid' ? has('place-items', 'place-content') || (has('justify-items', 'justify-content') && has('align-items', 'align-content')) : way === 'flex' && (has('justify-content') || has('align-items')); };
log('карточка: фон ' + fill(card) + ' · ' + (card && card.tagName !== 'BODY' && (mid(card.parentElement) || mid($('body'))) ? 'посередине' : 'не посередине'));
log('ссылки: «На главную» → ' + goes('на главную') + ' · «Позвонить нам» → ' + goes('позвонить'));

step(6);
open('index.html');
const form = $('form');
log('форма: способ ' + (form ? say(form.getAttribute('method')) || 'get' : 'нет формы') + ' · открывает ' + clean(form && form.getAttribute('action')).replace(/^\.\//, ''));
open('thanks.html');
const page = say($('body') && $('body').textContent);
log('«Спасибо»: заголовок ' + (say($('h1') && $('h1').textContent).replace(/[.!]$/, '') === 'остался один звонок' ? 'новый' : 'прежний') + ' · строка про звонок ' + (/чтобы закрепить место, позвоните нам до 20:00/.test(page) ? 'есть' : 'нет') + ' · обещаний ' + (/перезвоним|место за вами/.test(page) ? 'осталось' : 'нет'));
