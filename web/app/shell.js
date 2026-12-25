// MetaLabs · одна шапка на все разделы преподавателя (20.11): Сегодня (что делать сейчас) · Группы (урок каждой группы) ·
// Программа курса (все уроки для подготовки) · поиск ученика. Марафон — в «Программе курса» (по желанию учителя), «База» — в профиле.
// mountShell(место, активный раздел, { extra }) — extra: свой HTML справа (например, «Сегодня / Всё время» в кабинете).
// разделы ментора (20.11): у каждого значок и подпись; меню слева, на телефоне — панель снизу
const I = (d) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
export const SECTIONS = [
  // 24.12 менеджер по работе с клиентами (web/teacher/clients.js): единственный раздел, адрес /clients/
  ['calls', '/teacher/', 'С кем связаться', I('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>')],
  ['home', '/teacher/', 'Сегодня', I('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>')],
  // 28.11 пробный урок (web/teacher/trial.js; в меню одним словом: на телефоне в нижней панели шесть пунктов): провести по презентации ml-free, «О себе», кто пришёл по QR «Для гостей»; записывает CRM
  ['trials', '/teacher/trials', 'Пробный', I('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M10.5 8l4 2-4 2z"/>')],
  ['groups', '/teacher/groups', 'Группы', I('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.4 5 2.8 5 5.8"/>')],
  // 22.12 работы учеников на проверку (web/teacher/work.js): домашние задания и работы без автопроверки, оценка 2–5
  ['work', '/teacher/work', 'Работы', I('<path d="M4 4h10l6 6v10H4z"/><path d="M14 4v6h6M8 15l2.5 2.5L16 12"/>')],
  ['students', '/teacher/students', 'Ученики', I('<circle cx="12" cy="8" r="3.6"/><path d="M5 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/>')],
  // 29.11 удержание учеников (web/teacher/manager.js renderRetention): у менеджера в меню, у руководителя и владельца — в профиле
  ['pay', '/teacher/pay', 'Удержание', I('<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>')],
  // 08.12 подмена учителя (web/teacher/manager.js renderSubs): у менеджера в меню, у руководителя и владельца — в профиле
  ['subs', '/teacher/subs', 'Подмены', I('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/><path d="M14 5h5v5M10 19H5v-5M19 5l-4 4M5 19l4-4"/>')],
  ['staff', '/teacher/staff', 'Сотрудники', I('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 11h5M18.5 8.5v5"/>')],
  // 26.11 (Кирилл): раздел «Курс»: «Программа» (слово «курса» уже в названии раздела) и «Тесты» (итоговые тесты блоков относятся к программе курса)
  ['program', '/teacher/program', 'Программа', I('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>')],
  // 22.11 итоговые тесты — своим пунктом (docs/UX.md §5о): провести тест — работа с группой, а не подготовка; раньше — только ссылкой из «Программы»
  ['exams', '/teacher/exams', 'Тесты', I('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>')],
];

import { showTour } from '/app/tour.js';
import { creditLine, themeTurn, toast } from '/app/core.js';
import { findStudents } from '/app/find-student.js';

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wa = (phone, label) => phone ? '<a class="shell-find-wa" href="https://wa.me/' + escHtml(phone) + '" target="_blank" rel="noopener">' + label + '</a>' : '';

// Поиск ученика по всем группам: карточка ученика и WhatsApp ему или родителю — в один клик. «/» — к полю поиска.
function mountFind(box) {
  const input = box.querySelector('input'), list = box.querySelector('.shell-find-list');
  // 25.12: сбой сети не запоминаем (раньше после него до перезагрузки было «Никого не нашли»); список старше минуты берём заново:
  // только что добавленный ученик находится
  let groups = null, at = 0;
  const load = () => {
    if (groups && Date.now() - at < STALE) return groups;
    at = Date.now();
    const p = groups = fetch('/api/teacher/groups', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((r) => { if (!r && groups === p) groups = null; return r; });
    return p;
  };
  const card = (id) => '/teacher/students/' + encodeURIComponent(id);
  const show = async () => {
    const q = input.value;
    if (!q.trim()) { list.hidden = true; return; }
    const all = await load();
    if (q !== input.value) return; // пока грузили — набрали дальше
    if (!all) { list.innerHTML = '<div class="shell-find-none">Список учеников не загрузился. Проверьте интернет и наберите ещё раз.</div>'; list.hidden = false; return; }
    const found = findStudents(all, q);
    list.innerHTML = found.length
      ? found.map(({ student: s, group: g }) => '<div class="shell-find-row" role="option"><a class="shell-find-who" href="' + card(s.id) + '"><b>' + escHtml(s.fullName) + '</b><span>' + escHtml(g.title) + '</span></a>'
        + wa(s.phone, 'Написать ученику') + wa(s.parentPhone, 'Написать родителю') + '</div>').join('')
      : '<div class="shell-find-none">Никого не нашли. Ищите по фамилии, имени или цифрам номера.</div>';
    list.hidden = false;
  };
  input.addEventListener('focus', load);
  input.addEventListener('input', show);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { input.value = ''; list.hidden = true; input.blur(); }
    if (e.key === 'Enter') { const a = list.querySelector('.shell-find-who'); if (a) { list.hidden = true; location.href = a.href; } }
  });
  list.addEventListener('click', (e) => { if (e.target.closest('.shell-find-who')) list.hidden = true; });
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) list.hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.target.closest?.('input, textarea, select, [contenteditable]')) { e.preventDefault(); input.focus(); }
  });
}

// подписи групп разделов в меню (как в образце Кирилла 20.11)
const GROUP = { home: 'Работа', groups: 'Люди', program: 'Курс' };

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
  top.innerHTML = '<div class="shell-find"><input type="search" class="shell-find-in" placeholder="Найти ученика — фамилия, имя или номер" aria-label="Найти ученика по имени или номеру WhatsApp" autocomplete="off"><kbd class="shell-kbd">/</kbd><div class="shell-find-list" role="listbox" hidden></div></div>'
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
function todoCount(el) {
  const a = el.querySelector('[data-nav=home]');
  if (!a) return;
  a.insertAdjacentHTML('beforeend', '<i class="shell-count" hidden></i>');
  const badge = a.querySelector('.shell-count');
  const load = async () => {
    const list = await fetch('/api/teacher/todo', { credentials: 'same-origin', cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).then((r) => r.todo || r).catch(() => null);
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

// что видно в меню по роли (26.11, Кирилл: «В „работа“ только сегодня, в „люди“ группы и ученики, в „курс“ программа и тесты. Больше учителю ничего не нужно»):
// «Сотрудники» у руководителя и владельца — в меню профиля, рядом с «Базой» (26.11, Кирилл: «сотрудники не нужны
// учителю точно»): входы и роли заводят редко, это служебное, как резервные копии, а не ежедневная работа (docs/UX.md §5з10)
// 28.11: «Пробный урок» — у всех, кто ведёт (Кирилл: «надо, чтобы была возможность провести пробный урок»), рядом с «Сегодня»: это работа;
// у менеджера — главная (кто пришёл) и «Ученики»
// 22.12 саппорт — второй учитель группы (SPEC.md §7.35): «Сегодня» — кто требует внимания, «Работы» — проверка; денег и людей нет
const ROLE_NAV = { teacher: ['home', 'trials', 'work', 'groups', 'program', 'exams'], support: ['home', 'work', 'groups', 'program'], manager: ['trials', 'subs', 'pay', 'groups', 'students'], client: ['calls'] }; // 22.12: группы заводит менеджер (из CRM они не приходят); «Работы» (проверка ДЗ) у учителя и саппорта, руководителю и владельцу — делом «Работы на проверке» на «Сегодня»
// без служебного меню (сотрудники, удержание, подмены, тестовый ученик, база): учитель, саппорт, менеджер
const STAFF_ONLY = new Set(['teacher', 'support', 'manager', 'client']);
const OWN_BASE = { manager: '/manager/', client: '/clients/' }; // 24.11 у менеджера свой адрес, 24.12 у менеджера по работе с клиентами
// кто вошёл: имя и роль (24.12, Кирилл: «почему менеджер подписан, как преподаватель»); роли как в «Сотрудниках» (staff.js)
const ROLE_NAME = { owner: 'Владелец', head: 'Руководитель обучения', manager: 'Менеджер', client: 'Менеджер по работе с клиентами', teacher: 'Преподаватель' };
export function mountShell(el, active, { extra = '', role = 'owner', name = '' } = {}) {
  const base = OWN_BASE[role] || '/teacher/';
  const sections = (ROLE_NAV[role] ? ROLE_NAV[role].map((id) => SECTIONS.find((x) => x[0] === id)) : SECTIONS.filter((x) => !['staff', 'pay', 'subs', 'students', 'work', 'calls'].includes(x[0]))).map((x) => [x[0], x[1].replace('/teacher/', base), ...x.slice(2)]);
  el.classList.add('shell');
  document.body.classList.add('has-shell');
  el.innerHTML = '<a class="shell-brand" href="' + base + '"><img src="/app/logo.svg" alt="" width="24" height="26">MetaLabs</a>'
    + '<nav aria-label="Разделы">' + sections.map(([id, href, name, icon]) => (GROUP[id] && !OWN_BASE[role] ? '<small class="shell-group">' + GROUP[id] + '</small>' : '') + '<a href="' + href + '" data-nav="' + id + '"' + (id === active ? ' aria-current="page"' : '') + '>' + icon + '<span>' + name + '</span></a>').join('') + '</nav>'
    + extra
    + '<span class="shell-sp"></span><small class="shell-by">' + creditLine() + '</small>'; // подпись разработчика: внизу бокового меню, на телефоне скрыта
  const top = topBar();
  top.querySelector('.shell-menu-h').textContent = [name, ROLE_NAME[role] || ROLE_NAME.teacher].filter(Boolean).join(' · ');
  el.after(top);
  if (!STAFF_ONLY.has(role)) top.querySelector('.shell-menu a[href="/teacher/admin"]').insertAdjacentHTML('beforebegin', '<a class="shell-menu-i" href="/teacher/staff" data-nav="staff" title="Входы учителей и менеджеров">Сотрудники</a><a class="shell-menu-i" href="/teacher/pay" data-nav="pay" title="Сколько новых учеников осталось в группах">Удержание</a><a class="shell-menu-i" href="/teacher/subs" data-nav="subs" title="Попросить учителя подменить занятие и журнал подмен">Подмены</a>');
  // «Тестовый ученик» (02.12, Кирилл: «нужен код ученика для меня… Что бы я мог заходить и смотреть как всё у ученика выглядит.
  // Пусть код будет 000000»; docs/UX.md §5з45): открывает кабинет тестового ученика в новой вкладке; с телефона войти кодом 000000.
  // Руководителю и владельцу: сервер создаёт для этого отдельную группу (остальным 403)
  if (!STAFF_ONLY.has(role)) {
    top.querySelector('.shell-menu a[href="/teacher/admin"]').insertAdjacentHTML('beforebegin', '<button type="button" class="shell-menu-i" data-test-student title="Кабинет тестового ученика, чтобы посмотреть платформу глазами ученика. В «Тестовой группе» четверо, коды для входа: 000000, 000001, 000002, 000003">Тестовый ученик</button>');
    top.querySelector('[data-test-student]').addEventListener('click', async () => {
      const tab = window.open('', '_blank'); // вкладку открываем по самому нажатию: после ответа сервера браузер её не откроет
      try {
        const r = await fetch('/api/teacher/test-student', { method: 'POST', credentials: 'same-origin' }), d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Не получилось открыть тестового ученика');
        if (tab) tab.location = d.path; else location.href = d.path;
        // коды всех тестовых учеников: батл проверяют, войдя за второго с телефона или в другом окне
        toast(`Открыт ${d.name}. Коды тестовых учеников: ${(d.students || []).map((x) => x.code + ' ' + x.name).join(', ')}`, 20000);
      } catch (err) { tab?.close(); toast(err.message, 6000); }
    });
  }
  notices(top, role);
  todoCount(el); // у менеджера пункта «Сегодня» нет — счётчика тоже
  examLive(el);
  top.querySelector('[data-help]').addEventListener('click', () => showTour());
  top.querySelector('[data-theme-toggle]').addEventListener('click', (e) => {
    if (!themeTurn()) return; // пауза между сменами темы (web/app/core.js)
    const h = document.documentElement, next = h.classList.contains('dark') ? 'light' : 'dark';
    h.classList.remove('dark', 'light'); h.classList.add(next);
    try { localStorage.setItem('ml_theme', next); } catch (err) { /* без хранилища — до перезагрузки */ }
    e.currentTarget.setAttribute('aria-checked', next === 'dark');
  });
  // менеджер: поиск — раздел «Ученики» (одно поле на странице, без повтора сверху)
  if (OWN_BASE[role]) top.querySelector('.shell-find').remove(); // у менеджера по клиентам поиска нет: его работа — список «С кем связаться»
  else mountFind(top.querySelector('.shell-find'));
  if (STAFF_ONLY.has(role)) top.querySelector('a[href="/teacher/admin"]').remove(); // копии базы — только руководителю и владельцу (сервер: 403)
  top.querySelector('[data-logout]').addEventListener('click', async () => {
    try { await fetch('/api/teacher/logout', { method: 'POST', credentials: 'same-origin' }); } catch (e) { /* без сети — просто перезагрузим */ }
    location.href = base;
  });
  return el;
}
