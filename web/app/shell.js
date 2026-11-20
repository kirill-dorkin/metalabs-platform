// MetaLabs · одна шапка на все разделы преподавателя (20.11): Сегодня (что делать сейчас) · Группы (урок каждой группы) ·
// Программа курса (все уроки для подготовки, итоговые тесты) · поиск ученика. «Марафон» и «База» нужны редко — маленькими кнопками справа.
// mountShell(место, активный раздел, { extra }) — extra: свой HTML справа (например, «Сегодня / Всё время» в кабинете).
// разделы ментора (20.11): у каждого значок и подпись; меню слева, на телефоне — панель снизу
const I = (d) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
export const SECTIONS = [
  ['home', '/teacher/#/', 'Сегодня', I('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>')],
  ['schedule', '/teacher/#/schedule', 'Расписание', I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')],
  ['groups', '/teacher/#/groups', 'Группы', I('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.4 5 2.8 5 5.8"/>')],
  ['students', '/teacher/#/students', 'Ученики', I('<circle cx="12" cy="8" r="3.6"/><path d="M5 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/>')],
  ['program', '/teacher/#/program', 'Программа курса', I('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>')],
];

import { showTour } from '/app/tour.js';
import { findStudents } from '/app/find-student.js';

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wa = (phone, label) => phone ? '<a class="shell-find-wa" href="https://wa.me/' + escHtml(phone) + '" target="_blank" rel="noopener">' + label + '</a>' : '';

// Поиск ученика по всем группам: карточка ученика и WhatsApp ему или родителю — в один клик. «/» — к полю поиска.
function mountFind(box) {
  const input = box.querySelector('input'), list = box.querySelector('.shell-find-list');
  let groups = null;
  const load = () => groups || (groups = fetch('/api/teacher/groups', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : [])).catch(() => []));
  const card = (id) => '/teacher/#/students/' + encodeURIComponent(id);
  const show = async () => {
    const q = input.value;
    if (!q.trim()) { list.hidden = true; return; }
    const found = findStudents(await load(), q);
    if (q !== input.value) return; // пока грузили — набрали дальше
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

// Верхняя панель (21.11, docs/UX.md §5в, §5е): поиск ученика — широкий, сверху (там его ищут); «?» — подсказки страницы (только где
// они есть); профиль — служебное (тема, Марафон, База, Выйти). Колокольчика и даты нет: колокольчик понимают как «пришло новое»,
// а у нас это были дела — они на «Сегодня», их число — у пункта «Сегодня» в меню; дата — в заголовке «Сегодня».
function topBar() {
  const top = document.createElement('div');
  top.className = 'shell-top';
  top.innerHTML = '<div class="shell-find"><input type="search" class="shell-find-in" placeholder="Найти ученика — фамилия, имя или номер" aria-label="Найти ученика по имени или номеру WhatsApp" autocomplete="off"><kbd class="shell-kbd">/</kbd><div class="shell-find-list" role="listbox" hidden></div></div>'
    + '<button type="button" class="shell-ico shell-help" data-help hidden title="Что здесь и зачем — подсказки по этой странице" aria-label="Подсказки по этой странице">?</button>'
    + '<div class="shell-pop"><button type="button" class="shell-ico shell-me" data-pop aria-haspopup="true" aria-expanded="false" aria-label="Профиль и настройки">' + USER + '</button><div class="shell-menu" hidden>'
    + '<div class="shell-menu-h">Преподаватель MetaLabs</div>'
    + '<button type="button" class="shell-theme" data-theme-toggle role="switch" aria-label="Тёмная тема" aria-checked="' + document.documentElement.classList.contains('dark') + '"><span>Тёмная тема</span><i aria-hidden="true"><b></b></i></button>'
    + '<a class="shell-menu-i" href="/projects/">Марафон</a><a class="shell-menu-i" href="/teacher/#/admin" title="Резервные копии и перенос данных">База</a><button type="button" class="shell-menu-i" data-logout>Выйти</button></div></div>';
  // меню профиля: клик мимо или Esc — закрыть
  const pop = top.querySelector('.shell-pop'), btn = pop.querySelector('[data-pop]'), menu = pop.querySelector('.shell-menu');
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.shell-pop')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return top;
}

// число дел у пункта «Сегодня» (как «Входящие 8» в образце): видно с любой страницы, без отдельного значка; обновляется при переходах
function todoCount(el) {
  const a = el.querySelector('[data-nav=home]');
  if (!a) return;
  a.insertAdjacentHTML('beforeend', '<i class="shell-count" hidden></i>');
  const badge = a.querySelector('.shell-count');
  const load = async () => {
    const list = await fetch('/api/teacher/todo', { credentials: 'same-origin', cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => null);
    if (!list) return;
    badge.hidden = !list.length; badge.textContent = list.length > 99 ? '99+' : list.length;
    a.setAttribute('aria-label', list.length ? 'Сегодня, дел: ' + list.length : 'Сегодня');
  };
  load();
  addEventListener('hashchange', load);
}

export function mountShell(el, active, { extra = '' } = {}) {
  el.classList.add('shell');
  document.body.classList.add('has-shell');
  el.innerHTML = '<a class="shell-brand" href="/teacher/#/"><img src="/app/logo.svg" alt="" width="24" height="26">MetaLabs</a>'
    + '<nav aria-label="Разделы">' + SECTIONS.map(([id, href, name, icon]) => (GROUP[id] ? '<small class="shell-group">' + GROUP[id] + '</small>' : '') + '<a href="' + href + '" data-nav="' + id + '"' + (id === active ? ' aria-current="page"' : '') + '>' + icon + '<span>' + name + '</span></a>').join('') + '</nav>'
    + extra;
  const top = topBar();
  el.after(top);
  todoCount(el);
  top.querySelector('[data-help]').addEventListener('click', () => showTour());
  top.querySelector('[data-theme-toggle]').addEventListener('click', (e) => {
    const h = document.documentElement, next = h.classList.contains('dark') ? 'light' : 'dark';
    h.classList.remove('dark', 'light'); h.classList.add(next);
    try { localStorage.setItem('ml_theme', next); } catch (err) { /* без хранилища — до перезагрузки */ }
    e.currentTarget.setAttribute('aria-checked', next === 'dark');
  });
  mountFind(top.querySelector('.shell-find'));
  top.querySelector('[data-logout]').addEventListener('click', async () => {
    try { await fetch('/api/teacher/logout', { method: 'POST', credentials: 'same-origin' }); } catch (e) { /* без сети — просто перезагрузим */ }
    location.href = '/teacher/';
  });
  return el;
}
