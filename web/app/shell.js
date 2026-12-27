// MetaLabs · одна шапка на все разделы преподавателя (20.11): Сегодня (что делать сейчас) · Группы (урок каждой группы) ·
// Программа курса (все уроки для подготовки) · поиск ученика. Марафон — в «Программе курса» (по желанию учителя), «База» — в профиле.
// mountShell(место, активный раздел, { extra }) — extra: свой HTML справа (например, «Сегодня / Всё время» в кабинете).
// разделы ментора (20.11): у каждого значок и подпись; меню слева, на телефоне — панель снизу
const I = (d) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
export const SECTIONS = [
  // 24.12 менеджер по работе с клиентами (web/teacher/clients.js): единственный раздел, адрес /clients/
  // 26.12: в меню «Сегодня», как у всех ролей (Кирилл: «Надо Сегодня, что бы у всех ролей было»): его список «С кем связаться» и есть дела на сегодня
  ['calls', '/teacher/', 'Сегодня', I('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>')],
  ['home', '/teacher/', 'Сегодня', I('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>')],
  // 28.11 пробный урок (web/teacher/trial.js; в меню одним словом: на телефоне в нижней панели шесть пунктов): провести по презентации ml-free, «О себе», кто пришёл по QR «Для гостей»; записывает CRM
  ['trials', '/teacher/trials', 'Пробный', I('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M10.5 8l4 2-4 2z"/>')],
  ['groups', '/teacher/groups', 'Группы', I('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.4 5 2.8 5 5.8"/>')],
  // 27.12 вопросы учеников к заданиям (web/teacher/work.js); до этого «Работы» на проверку: теперь оценку ставит автопроверка. Было:
  // 22.12 домашние задания и работы без автопроверки, оценка 2–5
  ['work', '/teacher/work', 'Вопросы', I('<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M10 8.6a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6 1M12 13.6v.01"/>')],
  ['students', '/teacher/students', 'Ученики', I('<circle cx="12" cy="8" r="3.6"/><path d="M5 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/>')],
  // 29.11 удержание учеников (web/teacher/manager.js renderRetention): у менеджера в меню, у руководителя и владельца — в профиле
  ['pay', '/teacher/pay', 'Удержание', I('<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>')],
  // 08.12 подмена учителя (web/teacher/manager.js renderSubs): у менеджера в меню, у руководителя и владельца — в профиле
  ['subs', '/teacher/subs', 'Подмены', I('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/><path d="M14 5h5v5M10 19H5v-5M19 5l-4 4M5 19l4-4"/>')],
  // 26.12 отзывы учеников (web/teacher/manager.js renderReviews): у менеджера в меню («Обучение»), у руководителя и владельца — в профиле
  ['reviews', '/teacher/reviews', 'Отзывы', I('<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M12 7.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z"/>')],
  ['staff', '/teacher/staff', 'Сотрудники', I('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 11h5M18.5 8.5v5"/>')],
  // 26.11 (Кирилл): раздел «Курс»: «Программа» (слово «курса» уже в названии раздела) и «Тесты» (итоговые тесты блоков относятся к программе курса)
  ['program', '/teacher/program', 'Программа', I('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>')],
  // 22.11 итоговые тесты — своим пунктом (docs/UX.md §5о): провести тест — работа с группой, а не подготовка; раньше — только ссылкой из «Программы»
  ['exams', '/teacher/exams', 'Тесты', I('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>')],
];

import { showTour } from '/app/tour.js';
import { creditLine, themeTurn, toast } from '/app/core.js';
import { studentFind } from '/app/student-find.js';

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// подписи групп разделов в меню (как в образце Кирилла 20.11): у каждого раздела своя группа, подпись — над первым разделом группы.
// 26.12 (Кирилл: «структуру надо, как у Владелец что бы была логичная и разделённая»): одна таблица для всех ролей, и у менеджера тоже.
// «Работа» — что делаю сам сегодня; «Люди» — ученики и группы (и «Удержание»: сколько учеников осталось); «Курс» — программа и тесты
// У менеджера (26.12, Кирилл: «Учителя (корректное название надо придумать…) - Пробный, Подмены, Удержание»): его «Работа» — только
// «Сегодня»; пробные уроки, подмены и удержание — как идёт обучение (кто ведёт, кто пришёл, кто остался), это «Обучение», а не «Учителя»:
// «Пробный» — про гостей, «Удержание» — про учеников. Для учителя «Пробный» и «Подмены» остаются работой: он их проводит сам
const ROLE_GROUP = { manager: { trials: 'Обучение', subs: 'Обучение', pay: 'Обучение', reviews: 'Обучение' } }; // 26.12 «Отзывы» — тоже как идёт обучение (Кирилл: «в категорию обучения»)
const GROUP = { calls: 'Работа', home: 'Работа', trials: 'Работа', work: 'Работа', subs: 'Работа', groups: 'Люди', students: 'Люди', pay: 'Люди', program: 'Курс', exams: 'Курс' };

const USER = I('<circle cx="12" cy="8" r="3.8"/><path d="M4.5 21c0-4.1 3.4-7.5 7.5-7.5s7.5 3.4 7.5 7.5"/>');

// Верхняя панель (21.11, docs/UX.md §5в, §5и, §5к): справа одна панель — дата · «?» · уведомления · профиль (профиль — в углу, как везде;
// рядом — то, что приходит ко мне; дальше — подсказки); поиск ученика — широкий, сверху (там его ищут); дата — заголовков разделов больше нет
// (Кирилл: «дату обратно вверх»); колокольчик — уведомления, как почта: то, что пришло само (опоздания, обновления), а не дела —
// дела на «Сегодня», их число у пункта «Сегодня» в меню; «?» — подсказки страницы; профиль — служебное (тема, База, Выйти).
const BELL = I('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>');
const today = () => { const d = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }); return d[0].toUpperCase() + d.slice(1); };
const when = (ms) => new Date(ms).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
function topBar() {
  const top = document.createElement('div');
  top.className = 'shell-top';
  top.innerHTML = '<div class="shell-find"></div>'
    + '<div class="shell-tools">' + '<span class="shell-date"></span>'
    + '<button type="button" class="shell-ico shell-help" data-help hidden title="Что здесь и зачем — подсказки по этой странице" aria-label="Подсказки по этой странице">?</button>'
    + '<div class="shell-pop shell-notes"><button type="button" class="shell-ico shell-bell" data-pop aria-haspopup="true" aria-expanded="false" aria-label="Уведомления">' + BELL + '<i class="shell-count" hidden></i></button><div class="shell-menu shell-note-list" hidden></div></div>'
    + '<div class="shell-pop"><button type="button" class="shell-ico shell-me" data-pop aria-haspopup="true" aria-expanded="false" aria-label="Профиль и настройки">' + USER + '</button><div class="shell-menu" hidden>'
    + '<div class="shell-menu-h"></div>'
    + '<button type="button" class="shell-theme" data-theme-toggle role="switch" aria-label="Тёмная тема" aria-checked="' + document.documentElement.classList.contains('dark') + '"><span>Тёмная тема</span><i aria-hidden="true"><b></b></i></button>'
    + '<a class="shell-menu-i" href="/teacher/admin" title="Резервные копии и перенос данных">База</a><button type="button" class="shell-menu-i" data-logout>Выйти</button></div></div></div>'; // </div> — конец .shell-tools
  // всплывающие окна (уведомления, профиль): открыто одно; клик мимо или Esc — закрыть
  const pops = [...top.querySelectorAll('.shell-pop')];
  const close = (except) => pops.forEach((p) => { if (p === except) return; p.querySelector('.shell-menu').hidden = true; p.querySelector('[data-pop]').setAttribute('aria-expanded', 'false'); });
  pops.forEach((p) => p.querySelector('[data-pop]').addEventListener('click', () => {
    const menu = p.querySelector('.shell-menu');
    close(p); menu.hidden = !menu.hidden; p.querySelector('[data-pop]').setAttribute('aria-expanded', String(!menu.hidden));
    if (!menu.hidden) p.dispatchEvent(new Event('open'));
  }));
  document.addEventListener('click', (e) => { const p = e.target.closest('.shell-pop'); close(p && top.contains(p) ? p : null); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  addEventListener('routechange', () => close()); // перешли по ссылке из меню («Сотрудники», «База») — меню не висит над новой страницей
  return top;
}

// просьба о подмене (08.12, server/services/substitutions.js): ответ — кнопкой прямо в карточке; ответили — вместо кнопок итог
const subLine = (x) => {
  const s = x.sub;
  if (s.canAnswer) return '<span class="shell-note-acts">' + (s.open ? '<button type="button" class="btn" data-sub="' + escHtml(s.id) + '" data-a="yes">Беру</button>'
    : '<button type="button" class="btn" data-sub="' + escHtml(s.id) + '" data-a="yes">Согласен</button><button type="button" class="text-btn" data-sub="' + escHtml(s.id) + '" data-a="no">Не могу</button>') + '</span>';
  const st = s.status === 'accepted' ? (s.mine ? 'Вы ведёте это занятие: группа будет в кабинете в день занятия' : 'Взял(а) ' + s.by)
    : s.status === 'declined' ? 'Вы отказались' : s.status === 'cancelled' ? 'Просьбу отменили' : '';
  return st ? '<em class="shell-note-st">' + escHtml(st) + '</em>' : '';
};

// дата и уведомления: при входе и при каждом переходе (дата сменится после полуночи, новое уведомление — без перезагрузки).
// У менеджера (08.12) — свои: ответы учителей на его просьбы о подмене
function notices(top, role) {
  const box = top.querySelector('.shell-notes'), badge = box.querySelector('.shell-count'), list = box.querySelector('.shell-note-list'), date = top.querySelector('.shell-date');
  const API = role === 'manager' ? '/api/manager/notices' : role === 'client' ? '/api/clients/notices' : '/api/teacher/notices';
  let items = [];
  const draw = () => {
    list.innerHTML = '<div class="shell-menu-h">Уведомления</div>' + (items.length
      ? items.map((x) => (x.href ? '<a class="shell-note' : '<div class="shell-note') + (x.read && !x.sub?.canAnswer ? '' : ' is-new') + '"' + (x.href ? ' href="' + escHtml(x.href) + '"' : '') + '><b>' + escHtml(x.title) + '</b><span>' + escHtml(x.text) + '</span>' + (x.contact ? '<span class="care-contact">Уже связался ' + escHtml((x.contact.roleWord ? x.contact.roleWord + ' ' : '') + x.contact.by + (x.contact.note ? ': ' + x.contact.note : '')) + '</span>' : '') + (x.sub ? subLine(x) : '') + '<time>' + escHtml(when(x.at)) + '</time>' + (x.href ? '</a>' : '</div>')).join('')
      : '<p class="shell-note-none">Уведомлений нет</p>');
  };
  const load = async () => {
    date.textContent = today();
    const r = await fetch(API, { credentials: 'same-origin', cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (!r) return;
    items = r.items; draw();
    badge.hidden = !r.unread; badge.textContent = r.unread > 99 ? '99+' : r.unread;
    box.querySelector('[data-pop]').setAttribute('aria-label', r.unread ? 'Уведомления, новых: ' + r.unread : 'Уведомления');
  };
  // открыл — прочитано (как в почте): точка «новое» видна, пока список открыт; число у колокольчика уходит сразу
  // просьба о подмене, на которую ещё не ответили, остаётся в числе новых до ответа
  box.addEventListener('open', () => {
    if (badge.hidden) return;
    const left = items.filter((x) => x.sub?.canAnswer).length;
    badge.hidden = !left; badge.textContent = left; box.querySelector('[data-pop]').setAttribute('aria-label', left ? 'Уведомления, новых: ' + left : 'Уведомления');
    fetch(API + '/read', { method: 'POST', credentials: 'same-origin' }).then(() => { items = items.map((x) => ({ ...x, read: true })); }).catch(() => {});
  });
  list.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-sub]');
    if (b) {
      e.preventDefault();
      list.querySelectorAll('[data-sub="' + b.dataset.sub + '"]').forEach((x) => { x.disabled = true; });
      const r = await fetch('/api/teacher/subs/' + encodeURIComponent(b.dataset.sub), { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: b.dataset.a }) }).catch(() => null);
      if (!r) { toast('Нет связи с сервером', 6000); return draw(); } // кнопки снова нажимаются
      const d = await r.json().catch(() => ({}));
      toast(r.ok ? (b.dataset.a === 'yes' ? 'Спасибо! Менеджер узнает, что вы ведёте занятие' : 'Ответ отправлен менеджеру') : d.error || 'Не получилось ответить', 6000);
      return load();
    }
    if (e.target.closest('a.shell-note')) list.hidden = true;
  });
  refresh(load);
}

// 22.11 скорость («начинает лагать»): число дел, уведомления и «Тесты · идёт» раньше спрашивались у сервера при КАЖДОМ переходе —
// три лишних запроса за океан на нажатие. Теперь — при открытии кабинета, при возврате на вкладку и при переходе, если прошло ≥ 60 с;
// force(e) — когда обновить надо сразу (например, ушли со страницы тестов: тест могли закрыть)
const STALE = 60_000;
function refresh(load, force = () => false) {
  let at = Date.now();
  const run = () => { at = Date.now(); load(); };
  run();
  let was = location.href; // смена раздела кабинета (web/app/core.js cleanUrls): адрес до и после
  addEventListener('routechange', () => { const both = was + ' ' + location.href; was = location.href; if (force(both) || Date.now() - at >= STALE) run(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - at >= STALE) run(); });
}

// число дел у пункта «Сегодня» (как «Входящие 8» в образце): видно с любой страницы, без отдельного значка; обновляется при переходах
// 26.12: у каждой роли свой список дел: менеджер — /api/manager/todo, менеджер по клиентам — «С кем связаться»
const TODO_API = { manager: '/api/manager/todo', client: '/api/clients/list' };
function todoCount(el, role) {
  const a = el.querySelector('[data-nav=home], [data-nav=calls]');
  if (!a) return;
  a.insertAdjacentHTML('beforeend', '<i class="shell-count" hidden></i>');
  const badge = a.querySelector('.shell-count');
  const load = async () => {
    const list = await fetch(TODO_API[role] || '/api/teacher/todo', { credentials: 'same-origin', cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).then((r) => r.todo || r).catch(() => null);
    if (!list) return;
    badge.hidden = !list.length; badge.textContent = list.length > 99 ? '99+' : list.length;
    a.setAttribute('aria-label', list.length ? 'Сегодня, дел: ' + list.length : 'Сегодня');
  };
  refresh(load);
  // «Сегодня» само загрузило дела — число берём оттуда, без второго запроса (web/teacher/home.js)
  addEventListener('todo-count', (e) => { const n = e.detail; badge.hidden = !n; badge.textContent = n > 99 ? '99+' : n; a.setAttribute('aria-label', n ? 'Сегодня, дел: ' + n : 'Сегодня'); });
}

// «Тесты · идёт» (22.11, эффект Зейгарник, docs/UX.md §5о): пока итоговый тест открыт — отметка у пункта, видна с любой страницы
function examLive(el) {
  const a = el.querySelector('[data-nav=exams]');
  if (!a) return;
  a.insertAdjacentHTML('beforeend', '<i class="shell-count shell-live" hidden>идёт</i>');
  const badge = a.querySelector('.shell-count');
  const load = async () => {
    const r = await fetch('/api/teacher/sessions', { credentials: 'same-origin', cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (!r) return;
    const n = r.sessions.filter((s) => s.status === 'open').length;
    badge.hidden = !n;
    a.setAttribute('aria-label', n ? 'Тесты, идут: ' + n : 'Тесты');
  };
  refresh(load, (both) => /\/exams/.test(both)); // на страницах тестов тест открывают и закрывают — сразу
}

// число у пункта меню: новые отзывы у менеджера (26.12), вопросы учеников у саппорта и учителя (27.12). Страница, где их разобрали,
// сообщает новое число событием
function navCount(el, top, id, event, url, pick, text) {
  const links = [...el.querySelectorAll(`[data-nav=${id}]`), ...top.querySelectorAll(`[data-nav=${id}]`)]; // пункт меню и пункт в профиле
  if (!links.length) return;
  links.forEach((a) => a.insertAdjacentHTML('beforeend', '<i class="shell-count" hidden></i>'));
  const show = (n) => links.forEach((a) => { const b = a.querySelector('.shell-count'); b.hidden = !n; b.textContent = n > 99 ? '99+' : n; a.setAttribute('aria-label', n ? text + ': ' + n : text.split(',')[0]); });
  refresh(async () => { const r = await fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null); if (r) show(pick(r)); });
  addEventListener(event, (e) => show(e.detail));
}

// что видно в меню по роли (26.11, Кирилл: «В „работа“ только сегодня, в „люди“ группы и ученики, в „курс“ программа и тесты. Больше учителю ничего не нужно»):
// «Сотрудники» у руководителя и владельца — в меню профиля, рядом с «Базой» (26.11, Кирилл: «сотрудники не нужны
// учителю точно»): входы и роли заводят редко, это служебное, как резервные копии, а не ежедневная работа (docs/UX.md §5з10)
// 28.11: «Пробный урок» — у всех, кто ведёт (Кирилл: «надо, чтобы была возможность провести пробный урок»), рядом с «Сегодня»: это работа;
// у менеджера — главная (кто пришёл) и «Ученики»
// 22.12 саппорт — второй учитель группы (SPEC.md §7.35): «Сегодня» — кто требует внимания, «Вопросы» — ответы ученикам (27.12); денег и людей нет
const ROLE_NAV = { teacher: ['home', 'trials', 'work', 'groups', 'program', 'exams'], support: ['home', 'work', 'groups', 'program'], manager: ['home', 'groups', 'students', 'trials', 'subs', 'pay', 'reviews'], client: ['calls'] }; // 22.12: группы заводит менеджер (из CRM они не приходят); «Работы» (проверка ДЗ) у учителя и саппорта, руководителю и владельцу — делом «Работы на проверке» на «Сегодня»
// без служебного меню (сотрудники, удержание, подмены, тестовый ученик, база): учитель, саппорт, менеджер
const STAFF_ONLY = new Set(['teacher', 'support', 'manager', 'client']);
const OWN_BASE = { manager: '/manager/', client: '/clients/' }; // 24.11 у менеджера свой адрес, 24.12 у менеджера по работе с клиентами
// кто вошёл: имя и роль (24.12, Кирилл: «почему менеджер подписан, как преподаватель»); роли как в «Сотрудниках» (staff.js)
const ROLE_NAME = { owner: 'Владелец', head: 'Руководитель обучения', manager: 'Менеджер', client: 'Менеджер по работе с клиентами', teacher: 'Преподаватель' };
export function mountShell(el, active, { extra = '', role = 'owner', name = '' } = {}) {
  const base = OWN_BASE[role] || '/teacher/';
  const groupOf = (id) => id && (ROLE_GROUP[role]?.[id] || GROUP[id]);
  const sections = (ROLE_NAV[role] ? ROLE_NAV[role].map((id) => SECTIONS.find((x) => x[0] === id)) : SECTIONS.filter((x) => !['staff', 'pay', 'subs', 'reviews', 'students', 'work', 'calls'].includes(x[0]))).map((x) => [x[0], x[1].replace('/teacher/', base), ...x.slice(2)]);
  el.classList.add('shell');
  document.body.classList.add('has-shell');
  el.innerHTML = '<a class="shell-brand" href="' + base + '"><img src="/app/logo.svg" alt="" width="24" height="26">MetaLabs</a>'
    + '<nav aria-label="Разделы">' + sections.map(([id, href, name, icon], i) => (groupOf(id) !== groupOf(sections[i - 1]?.[0]) ? '<small class="shell-group">' + groupOf(id) + '</small>' : '') + '<a href="' + href + '" data-nav="' + id + '"' + (id === active ? ' aria-current="page"' : '') + '>' + icon + '<span>' + name + '</span></a>').join('') + '</nav>'
    + extra
    + '<span class="shell-sp"></span><small class="shell-by">' + creditLine() + '</small>'; // подпись разработчика: внизу бокового меню, на телефоне скрыта
  const top = topBar();
  top.querySelector('.shell-menu-h').textContent = [name, ROLE_NAME[role] || ROLE_NAME.teacher].filter(Boolean).join(' · ');
  el.after(top);
  if (!STAFF_ONLY.has(role)) top.querySelector('.shell-menu a[href="/teacher/admin"]').insertAdjacentHTML('beforebegin', '<a class="shell-menu-i" href="/teacher/staff" data-nav="staff" title="Входы учителей и менеджеров">Сотрудники</a><a class="shell-menu-i" href="/teacher/pay" data-nav="pay" title="Сколько новых учеников осталось в группах">Удержание</a><a class="shell-menu-i" href="/teacher/subs" data-nav="subs" title="Попросить учителя подменить занятие и журнал подмен">Подмены</a><a class="shell-menu-i" href="/teacher/reviews" data-nav="reviews" title="Отзывы учеников о курсе и ответы на них">Отзывы</a>');
  // «Тестовый ученик» (02.12, Кирилл: «нужен код ученика для меня… Что бы я мог заходить и смотреть как всё у ученика выглядит.
  // Пусть код будет 000000»; docs/UX.md §5з45): открывает кабинет тестового ученика в новой вкладке.
  // Руководителю и владельцу: сервер создаёт для этого отдельную группу (остальным 403)
  if (!STAFF_ONLY.has(role)) {
    top.querySelector('.shell-menu a[href="/teacher/admin"]').insertAdjacentHTML('beforebegin', '<button type="button" class="shell-menu-i" data-test-student title="Кабинет тестового ученика, чтобы посмотреть платформу глазами ученика. В «Тестовой группе» четверо: есть с кем сыграть батл">Тестовый ученик</button>');
    top.querySelector('[data-test-student]').addEventListener('click', async () => {
      const tab = window.open('', '_blank'); // вкладку открываем по самому нажатию: после ответа сервера браузер её не откроет
      try {
        const r = await fetch('/api/teacher/test-student', { method: 'POST', credentials: 'same-origin' }), d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Не получилось открыть тестового ученика');
        if (tab) tab.location = d.path; else location.href = d.path;
        // батл проверяют вдвоём: соперник по своей ссылке (коды с 27.12 кабинет не открывают)
        toast(`Открыт ${d.name}`, 20000, d.students?.[1] && { label: 'Открыть соперника', run: () => window.open(d.students[1].path, '_blank') });
      } catch (err) { tab?.close(); toast(err.message, 6000); }
    });
  }
  // 26.12 (Кирилл: «Такого, что бы не было исправь»): нажал пункт мышью или пальцем — фокус с него снимаем: иначе Chrome при первой же
  // нажатой клавише рисовал рамку фокуса вокруг выбранного пункта. Нажатие с клавиатуры (у click нет detail) фокус оставляет: там рамка нужна
  const dropFocus = (e) => { if (e.detail) e.target.closest('nav a, .shell-brand, .shell-ico, .shell-menu-i, .shell-theme, .shell-note')?.blur(); };
  el.addEventListener('click', dropFocus);
  top.addEventListener('click', dropFocus);
  notices(top, role);
  todoCount(el, role);
  examLive(el);
  // 26.12: на телефоне семь пунктов нижней панели словами шкалы (12) не помещаются: «Отзывы» менеджера там — в меню профиля (CSS .shell-phone)
  if (role === 'manager') top.querySelector('[data-logout]').insertAdjacentHTML('beforebegin', '<a class="shell-menu-i shell-phone" href="/manager/reviews" data-nav="reviews">Отзывы</a>');
  navCount(el, top, 'reviews', 'reviews-count', '/api/manager/reviews', (r) => r.unread, 'Отзывы, новых');
  navCount(el, top, 'work', 'work-count', '/api/teacher/work-questions', (r) => r.open, 'Вопросы, без ответа');
  top.querySelector('[data-help]').addEventListener('click', () => showTour());
  top.querySelector('[data-theme-toggle]').addEventListener('click', (e) => {
    if (!themeTurn()) return; // пауза между сменами темы (web/app/core.js)
    const h = document.documentElement, next = h.classList.contains('dark') ? 'light' : 'dark';
    h.classList.remove('dark', 'light'); h.classList.add(next);
    try { localStorage.setItem('ml_theme', next); } catch (err) { /* без хранилища — до перезагрузки */ }
    e.currentTarget.setAttribute('aria-checked', next === 'dark');
  });
  // один поиск во всех кабинетах (26.12, web/app/student-find.js); у менеджера он ищет и ушедших, а на «Учениках» фильтрует общий список.
  // У менеджера по клиентам поиска нет: его работа — список «С кем связаться»
  const find = top.querySelector('.shell-find');
  if (role === 'client') find.remove();
  else if (role === 'manager') studentFind(find, { url: '/api/manager/people', card: (id) => '/manager/students/' + encodeURIComponent(id), left: true, more: (q) => '/manager/students?q=' + encodeURIComponent(q) });
  else studentFind(find, { url: '/api/teacher/groups', card: (id) => '/teacher/students/' + encodeURIComponent(id) });
  if (STAFF_ONLY.has(role)) top.querySelector('a[href="/teacher/admin"]').remove(); // копии базы — только руководителю и владельцу (сервер: 403)
  top.querySelector('[data-logout]').addEventListener('click', async () => {
    try { await fetch('/api/teacher/logout', { method: 'POST', credentials: 'same-origin' }); } catch (e) { /* без сети — просто перезагрузим */ }
    location.href = base;
  });
  return el;
}
