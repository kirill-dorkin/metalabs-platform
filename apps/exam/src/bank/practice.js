// Практические задания (часть 4). Каждое — 10 баллов, делится между критериями.
// Критерии видны ученику как требования, но результат проверки он не видит до конца теста.
import { StyleSheet, px, normValue, isGreen } from '../grading/css.js';
import { parseDocument, nestingErrors, labelFor, text } from '../grading/html.js';

const MOBILE = 390;
const DESKTOP = 1200;

const CARD_HTML = `<article class="card">
  <span class="card-badge">Хит</span>
  <h3 class="card-title">Наушники</h3>
  <p class="card-text">Для учёбы, созвонов и музыки.</p>
  <p class="card-price">3500 сом</p>
</article>`;

const HEADER_HTML = `<header class="header">
  <a class="logo" href="#">NovaLab</a>
  <nav class="menu">
    <a href="#">Курсы</a>
    <a href="#">Проекты</a>
    <a href="#">Контакты</a>
  </nav>
  <a class="login" href="#">Войти</a>
</header>`;

const CATALOG_HTML = `<section class="catalog">
  <article class="product product--featured">
    <h3>Frontend с нуля</h3>
    <p>HTML, CSS и JavaScript. Самый популярный курс.</p>
    <a class="product-button" href="#">Подробнее</a>
  </article>
  <article class="product">
    <h3>UX-дизайн</h3>
    <p>12 уроков</p>
    <a class="product-button" href="#">Подробнее</a>
  </article>
  <article class="product">
    <h3>React</h3>
    <p>18 уроков о компонентах, состоянии и маршрутизации.</p>
    <a class="product-button" href="#">Подробнее</a>
  </article>
  <article class="product">
    <h3>Python</h3>
    <p>20 уроков</p>
    <a class="product-button" href="#">Подробнее</a>
  </article>
  <article class="product">
    <h3>Git и GitHub</h3>
    <p>8 уроков</p>
    <a class="product-button" href="#">Подробнее</a>
  </article>
</section>`;

const POSITION_HTML = `<article class="product">
  <span class="sale">SALE</span>
  <div class="photo">фото товара</div>
  <h3>Кроссовки Velocity</h3>
  <p>4 990 сом</p>
</article>

<button class="chat" type="button">?</button>`;

const has = (v, ...allowed) => allowed.includes(normValue(v));

function cssCtx(givenHtml, css) {
  const doc = parseDocument(givenHtml);
  const sheet = new StyleSheet(css);
  const $ = (sel) => doc.querySelector(sel);
  const $$ = (sel) => [...doc.querySelectorAll(sel)];
  const get = (sel, prop, width = DESKTOP) => sheet.get($(sel), prop, width);
  return { doc, sheet, $, $$, get };
}

function htmlCtx(html) {
  const raw = String(html || '');
  const doc = parseDocument(raw);
  const $ = (sel) => doc.querySelector(sel);
  const $$ = (sel) => [...doc.querySelectorAll(sel)];
  const inBody = (el) => !!el && !!el.closest('body') && !el.closest('head');
  return { raw, doc, $, $$, inBody };
}

export const PRACTICE = [
  {
    id: 'p1-profile',
    type: 'code', mode: 'html', level: 4, minutes: 12,
    topic: 't04',
    title: 'Страница «Мой профиль»',
    text: 'Напишите HTML-документ целиком с нуля. CSS писать не нужно — только разметка. Используйте свои данные (можно вымышленные).',
    starter: '',
    checks: [
      { id: 'doctype', topic: 't02', label: 'Документ начинается с <!DOCTYPE html>, у <html> есть lang="ru"',
        test: (c) => /^\s*<!doctype\s+html\s*>/i.test(c.raw) && /<html[^>]*\blang\s*=\s*["']?ru/i.test(c.raw) },
      { id: 'head', topic: 't02', label: 'В <head> есть <meta charset="UTF-8"> и непустой <title>',
        test: (c) => !!c.$('head meta[charset]') && /utf-?8/i.test(c.$('head meta[charset]').getAttribute('charset')) && text(c.$('head title')).length > 0 },
      { id: 'css-link', topic: 't05', label: 'В <head> подключён styles.css через <link rel="stylesheet">',
        test: (c) => c.$$('head link').some((l) => /stylesheet/i.test(l.getAttribute('rel') || '') && /styles\.css$/i.test(l.getAttribute('href') || '')) },
      { id: 'header-h1', topic: 't04', label: '<header> с заголовком <h1>; <h1> на странице ровно один',
        test: (c) => c.$$('h1').length === 1 && !!c.$('header h1') && c.inBody(c.$('header')) },
      { id: 'nav', topic: 't04', label: 'Внутри <header> есть <nav> минимум с двумя ссылками, у каждой есть href',
        test: (c) => { const links = c.$$('header nav a'); return links.length >= 2 && links.every((a) => (a.getAttribute('href') || '').trim().length > 0); } },
      { id: 'main-section', topic: 't04', label: '<main> с минимум одним <section>, в котором есть <h2> и <p>',
        test: (c) => c.$$('main section').some((s) => s.querySelector('h2') && s.querySelector('p')) && c.inBody(c.$('main')) },
      { id: 'img', topic: 't03', label: 'Изображение <img> с атрибутами src и непустым alt',
        test: (c) => c.$$('body img').some((i) => (i.getAttribute('src') || '').trim() && (i.getAttribute('alt') || '').trim()) },
      { id: 'list', topic: 't03', label: 'Список навыков <ul> минимум из 3 пунктов <li>',
        test: (c) => c.$$('body ul').some((u) => [...u.children].filter((x) => x.tagName === 'LI').length >= 3) },
      { id: 'blank', topic: 't03', label: 'Ссылка, которая открывается в новой вкладке (target="_blank"), с href',
        test: (c) => c.$$('body a[target]').some((a) => a.getAttribute('target') === '_blank' && (a.getAttribute('href') || '').trim()) },
      { id: 'footer', topic: 't04', label: '<footer> с годом (например, © 2026)',
        test: (c) => c.inBody(c.$('footer')) && /\b20\d\d\b/.test(text(c.$('footer'))) },
      { id: 'nesting', topic: 't01', label: 'Вложенность без ошибок: все парные теги закрыты в правильном порядке, контент — в <body>',
        test: (c) => nestingErrors(c.raw).length === 0 && !!c.$('body') && !c.$('head h1, head p, head img, head header, head main') },
    ],
  },
  {
    id: 'p2-card',
    type: 'code', mode: 'css', level: 4, minutes: 8,
    topic: 't07',
    title: 'Карточка товара: классы и Box Model',
    text: 'HTML уже готов и не меняется. Напишите CSS так, чтобы карточка соответствовала требованиям. Пишите стили через классы.',
    givenHtml: CARD_HTML,
    starter: '/* Ваш CSS */\n',
    checks: [
      { id: 'box-sizing', topic: 't07', label: 'Для всех элементов включён box-sizing: border-box',
        test: (c) => ['.card', '.card-title', '.card-price', '.card-badge'].every((s) => c.get(s, 'box-sizing') === 'border-box') },
      { id: 'width', topic: 't07', label: '.card: ширина 320px', test: (c) => px(c.get('.card', 'width')) === 320 },
      { id: 'padding', topic: 't07', label: '.card: внутренний отступ 24px со всех сторон',
        test: (c) => ['top', 'right', 'bottom', 'left'].every((s) => px(c.get('.card', `padding-${s}`)) === 24) },
      { id: 'border', topic: 't07', label: '.card: рамка 1px, сплошная (solid), любой цвет',
        test: (c) => px(c.get('.card', 'border-width')) === 1 && c.get('.card', 'border-style') === 'solid' },
      { id: 'radius', topic: 't07', label: '.card: скругление углов 16px', test: (c) => px(c.get('.card', 'border-radius')) === 16 },
      { id: 'margin', topic: 't07', label: '.card: внешний отступ снизу 20px', test: (c) => px(c.get('.card', 'margin-bottom')) === 20 },
      { id: 'title-size', topic: 't05', label: '.card-title: размер шрифта 24px', test: (c) => px(c.get('.card-title', 'font-size')) === 24 },
      { id: 'price-color', topic: 't05', label: '.card-price: зелёный цвет текста (green или свой зелёный HEX)', test: (c) => isGreen(c.get('.card-price', 'color')) },
      { id: 'price-weight', topic: 't05', label: '.card-price: насыщенность шрифта 700', test: (c) => has(c.get('.card-price', 'font-weight'), '700', 'bold') },
      { id: 'badge-display', topic: 't08', label: '.card-badge: display: inline-block', test: (c) => c.get('.card-badge', 'display') === 'inline-block' },
      { id: 'badge-padding', topic: 't07', label: '.card-badge: внутренний отступ 4px сверху/снизу и 12px слева/справа',
        test: (c) => px(c.get('.card-badge', 'padding-top')) === 4 && px(c.get('.card-badge', 'padding-bottom')) === 4 && px(c.get('.card-badge', 'padding-left')) === 12 && px(c.get('.card-badge', 'padding-right')) === 12 },
      { id: 'classes', topic: 't06', label: 'Цена и заголовок оформлены через классы, а не через теги h3/p',
        test: (c) => {
          const w1 = c.sheet.winner(c.$('.card-price'), 'color');
          const w2 = c.sheet.winner(c.$('.card-title'), 'font-size');
          return !!w1 && !!w2 && w1.selector.includes('.') && w2.selector.includes('.');
        } },
    ],
  },
  {
    id: 'p3-header',
    type: 'code', mode: 'css', level: 4, minutes: 7,
    topic: 't09',
    title: 'Шапка сайта на Flexbox',
    text: 'HTML готов. С помощью Flexbox превратите ссылки в аккуратную шапку: логотип слева, меню посередине, кнопка «Войти» справа.',
    givenHtml: HEADER_HTML,
    starter: '/* Ваш CSS */\n',
    checks: [
      { id: 'flex', topic: 't09', label: '.header — flex-контейнер', test: (c) => has(c.get('.header', 'display'), 'flex') },
      { id: 'between', topic: 't09', label: '.header: элементы разнесены по краям (space-between)', test: (c) => c.get('.header', 'justify-content') === 'space-between' },
      { id: 'center', topic: 't09', label: '.header: элементы выровнены по центру по поперечной оси', test: (c) => c.get('.header', 'align-items') === 'center' },
      { id: 'header-padding', topic: 't07', label: '.header: внутренний отступ 16px сверху/снизу и 24px слева/справа',
        test: (c) => px(c.get('.header', 'padding-top')) === 16 && px(c.get('.header', 'padding-bottom')) === 16 && px(c.get('.header', 'padding-left')) === 24 && px(c.get('.header', 'padding-right')) === 24 },
      { id: 'menu-flex', topic: 't09', label: '.menu — тоже flex-контейнер', test: (c) => has(c.get('.menu', 'display'), 'flex') },
      { id: 'menu-gap', topic: 't09', label: '.menu: расстояние 16px между ссылками через gap', test: (c) => px(c.get('.menu', 'column-gap')) === 16 },
      { id: 'no-underline', topic: 't06', label: 'У ссылок внутри .menu убрано подчёркивание (селектор потомка)',
        test: (c) => c.$$('.menu a').every((a) => c.sheet.get(a, 'text-decoration-line') === 'none') },
      { id: 'login', topic: 't07', label: '.login: отступ 10px 20px, рамка 2px solid, скругление 999px',
        test: (c) => px(c.get('.login', 'padding-top')) === 10 && px(c.get('.login', 'padding-left')) === 20
          && px(c.get('.login', 'border-width')) === 2 && c.get('.login', 'border-style') === 'solid' && px(c.get('.login', 'border-radius')) === 999 },
    ],
  },
  {
    id: 'p4-catalog',
    type: 'code', mode: 'css', level: 4, minutes: 9,
    topic: 't10',
    title: 'Адаптивный каталог: Grid + Flexbox',
    text: 'HTML готов. Сделайте каталог курсов: на телефоне одна колонка, с ширины 760px — три колонки. Внутри карточек кнопка всегда внизу. Переключайте ширину превью, чтобы проверить себя.',
    givenHtml: CATALOG_HTML,
    starter: '/* Ваш CSS */\n',
    checks: [
      { id: 'grid', topic: 't10', label: '.catalog — grid-контейнер', test: (c) => has(c.get('.catalog', 'display', MOBILE), 'grid') && has(c.get('.catalog', 'display', DESKTOP), 'grid') },
      { id: 'mobile', topic: 't10', label: 'На телефоне (390px) одна колонка: grid-template-columns: 1fr', test: (c) => has(c.get('.catalog', 'grid-template-columns', MOBILE), '1fr', 'repeat(1, 1fr)') },
      { id: 'gap', topic: 't10', label: 'Расстояние между карточками 16px (gap)', test: (c) => px(c.get('.catalog', 'row-gap', MOBILE)) === 16 && px(c.get('.catalog', 'column-gap', DESKTOP)) === 16 },
      { id: 'media', topic: 't13', label: 'С 760px — три равные колонки через @media (min-width: 760px) и repeat()',
        test: (c) => has(c.get('.catalog', 'grid-template-columns', DESKTOP), 'repeat(3, 1fr)') && has(c.get('.catalog', 'grid-template-columns', 759), '1fr', 'repeat(1, 1fr)') && has(c.get('.catalog', 'grid-template-columns', 760), 'repeat(3, 1fr)') },
      { id: 'span', topic: 't10', label: 'На широком экране .product--featured занимает 2 колонки', test: (c) => has(c.get('.product--featured', 'grid-column', DESKTOP), 'span 2', '1 / 3', '1 / span 2', 'span 2 / span 2') },
      { id: 'card-flex', topic: 't09', label: '.product — flex-контейнер', test: (c) => has(c.get('.product', 'display'), 'flex') },
      { id: 'column', topic: 't09', label: '.product: элементы идут сверху вниз (flex-direction: column)', test: (c) => c.get('.product', 'flex-direction') === 'column' },
      { id: 'bottom', topic: 't10', label: '.product-button прижата к низу карточки (margin-top: auto)', test: (c) => c.get('.product-button', 'margin-top') === 'auto' },
    ],
  },
  {
    id: 'p5-position',
    type: 'code', mode: 'css', level: 4, minutes: 6,
    topic: 't11',
    title: 'Бейдж SALE и кнопка чата',
    text: 'HTML готов. Поставьте бейдж SALE в правый верхний угол карточки, а кнопку чата прикрепите к правому нижнему углу экрана поверх всего.',
    givenHtml: POSITION_HTML,
    starter: '/* Ваш CSS */\n.photo {\n  height: 160px;\n  background: #e5e7eb;\n}\n',
    checks: [
      { id: 'relative', topic: 't11', label: '.product — точка отсчёта для бейджа (position: relative)', test: (c) => c.get('.product', 'position') === 'relative' },
      { id: 'absolute', topic: 't11', label: '.sale: position: absolute', test: (c) => c.get('.sale', 'position') === 'absolute' },
      { id: 'corner', topic: 't11', label: '.sale: 12px от верхнего и правого края карточки', test: (c) => px(c.get('.sale', 'top')) === 12 && px(c.get('.sale', 'right')) === 12 },
      { id: 'fixed', topic: 't11', label: '.chat: прикреплена к экрану (position: fixed)', test: (c) => c.get('.chat', 'position') === 'fixed' },
      { id: 'chat-corner', topic: 't11', label: '.chat: 24px от правого и нижнего края экрана', test: (c) => px(c.get('.chat', 'right')) === 24 && px(c.get('.chat', 'bottom')) === 24 },
      { id: 'z', topic: 't11', label: '.chat: z-index не меньше 10', test: (c) => Number(c.get('.chat', 'z-index')) >= 10 },
    ],
  },
  {
    id: 'p6-form',
    type: 'code', mode: 'html', level: 4, minutes: 10,
    topic: 't13',
    title: 'Форма записи на консультацию',
    text: 'Напишите только HTML формы (без <!DOCTYPE>, head и CSS). Используйте ровно те name, что указаны в требованиях.',
    starter: '',
    checks: [
      { id: 'form', topic: 't13', label: 'Есть <form>, все поля и кнопка находятся внутри неё',
        test: (c) => { const f = c.$('form'); return !!f && c.$$('input, select, textarea, button').length > 0 && c.$$('input, select, textarea, button').every((el) => f.contains(el)); } },
      { id: 'submit', topic: 't13', label: 'Кнопка отправки <button type="submit">', test: (c) => c.$$('form button').some((b) => b.getAttribute('type') === 'submit') },
      { id: 'name', topic: 't13', label: 'Поле имени: type="text", name="name", обязательное',
        test: (c) => { const i = c.$('input[name="name"]'); return !!i && (i.getAttribute('type') || 'text') === 'text' && i.hasAttribute('required'); } },
      { id: 'email', topic: 't13', label: 'Поле email: type="email", name="email", обязательное',
        test: (c) => { const i = c.$('input[name="email"]'); return !!i && i.getAttribute('type') === 'email' && i.hasAttribute('required'); } },
      { id: 'phone', topic: 't13', label: 'Телефон: type="tel", name="phone", необязательное',
        test: (c) => { const i = c.$('input[name="phone"]'); return !!i && i.getAttribute('type') === 'tel' && !i.hasAttribute('required'); } },
      { id: 'select', topic: 't13', label: 'Список <select name="direction">: пустой вариант-подсказка и минимум 2 варианта с value',
        test: (c) => { const s = c.$('select[name="direction"]'); if (!s) return false; const opts = [...s.querySelectorAll('option')]; return opts.some((o) => o.getAttribute('value') === '') && opts.filter((o) => (o.getAttribute('value') || '').trim()).length >= 2; } },
      { id: 'textarea', topic: 't13', label: '<textarea name="message"> с minlength="10"', test: (c) => { const t = c.$('textarea[name="message"]'); return !!t && Number(t.getAttribute('minlength')) === 10; } },
      { id: 'labels', topic: 't13', label: 'У каждого поля есть <label>, связанный через for и id',
        test: (c) => { const fields = c.$$('input:not([type="hidden"]), select, textarea'); return fields.length >= 4 && fields.every((f) => !!labelFor(c.doc, f)); } },
      { id: 'nesting', topic: 't01', label: 'Теги закрыты правильно, вложенность без ошибок', test: (c) => c.raw.trim().length > 0 && nestingErrors(c.raw).length === 0 },
    ],
  },
  {
    id: 'p7-conflict',
    type: 'code', mode: 'html', level: 4, minutes: 4,
    topic: 't16',
    title: 'Разрешите конфликт слияния',
    text: 'Две ветки по-разному изменили шапку сайта, и git merge остановился. Оставьте итоговый вариант: в заголовке — оба изменения («☕» и «с 8:00»), в меню — обе ссылки. Маркеров конфликта быть не должно.',
    starter: '<header class="header">\n<<<<<<< HEAD\n  <h1>Кофейня Утро ☕</h1>\n  <nav>\n    <a href="menu.html">Меню</a>\n  </nav>\n=======\n  <h1>Кофейня Утро — с 8:00</h1>\n  <nav>\n    <a href="contacts.html">Контакты</a>\n  </nav>\n>>>>>>> feature/header\n</header>',
    checks: [
      { id: 'markers', topic: 't16', label: 'В коде не осталось строк <<<<<<<, ======= и >>>>>>>', test: (c) => !/^\s*(<{7}|={7}|>{7})/m.test(c.raw) },
      { id: 'one-h1', topic: 't16', label: 'Заголовок <h1> один', test: (c) => c.$$('h1').length === 1 },
      { id: 'h1-both', topic: 't16', label: 'В заголовке оба изменения: «☕» и «с 8:00»', test: (c) => { const t = text(c.$('h1')); return t.includes('☕') && t.includes('с 8:00'); } },
      { id: 'nav-both', topic: 't16', label: 'В <nav> обе ссылки: menu.html и contacts.html', test: (c) => { const h = c.$$('nav a').map((a) => a.getAttribute('href')); return c.$$('nav').length === 1 && h.includes('menu.html') && h.includes('contacts.html'); } },
      { id: 'nesting', topic: 't01', label: 'Теги закрыты правильно, вложенность без ошибок', test: (c) => c.raw.trim().length > 0 && nestingErrors(c.raw).length === 0 },
    ],
  },
];

export const PRACTICE_BY_ID = Object.fromEntries(PRACTICE.map((p) => [p.id, p]));

export function runPractice(task, answer) {
  const code = typeof answer === 'string' ? answer : '';
  const ctx = task.mode === 'html' ? htmlCtx(code) : cssCtx(task.givenHtml, code);
  const results = task.checks.map((ch) => {
    let ok = false;
    try { ok = code.trim().length > 0 && !!ch.test(ctx); } catch { ok = false; }
    return { id: ch.id, label: ch.label, topic: ch.topic, ok };
  });
  const notes = [];
  if (task.mode === 'css' && ctx.sheet.errors.length) notes.push(...ctx.sheet.errors.slice(0, 3));
  if (task.mode === 'html') notes.push(...nestingErrors(code).slice(0, 3));
  return { results, notes };
}
