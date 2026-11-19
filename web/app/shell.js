// MetaLabs · одна шапка на все разделы преподавателя (20.11): Сегодня (что делать сейчас) · Группы (урок каждой группы) ·
// Программа курса (все уроки для подготовки, итоговые тесты) · поиск ученика. «Марафон» и «База» нужны редко — маленькими кнопками справа.
// mountShell(место, активный раздел, { extra }) — extra: свой HTML справа (например, «Сегодня / Всё время» в кабинете).
export const SECTIONS = [
  ['home', '/', 'Сегодня'],
  ['groups', '/teacher/#/groups', 'Группы'],
  ['program', '/?view=program', 'Программа курса'],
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
        + wa(s.phone, 'WhatsApp') + wa(s.parentPhone, 'Родителю') + '</div>').join('')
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

export function mountShell(el, active, { extra = '' } = {}) {
  el.classList.add('shell');
  el.innerHTML = '<a class="shell-brand" href="/"><i>{ }</i>MetaLabs</a>'
    + '<nav aria-label="Разделы">' + SECTIONS.map(([id, href, name]) => '<a href="' + href + '" data-nav="' + id + '"' + (id === active ? ' aria-current="page"' : '') + '>' + name + '</a>').join('') + '</nav>'
    + extra + '<div class="shell-find"><input type="search" class="shell-find-in" placeholder="Найти ученика — имя или номер" aria-label="Найти ученика по имени или номеру WhatsApp" autocomplete="off"><div class="shell-find-list" role="listbox" hidden></div></div><span class="shell-sp"></span><button type="button" class="shell-btn shell-help" data-help hidden title="Что здесь и зачем — подсказки по этой странице" aria-label="Подсказки по этой странице">?</button><a class="shell-btn" href="/projects/" data-nav="projects"' + (active === 'projects' ? ' aria-current="page"' : '') + '>Марафон</a><a class="shell-btn" href="/teacher/#/admin" data-nav="admin" title="Резервные копии и перенос данных"' + (active === 'admin' ? ' aria-current="page"' : '') + '>База</a><button type="button" class="shell-btn" data-logout>Выйти</button>';
  el.querySelector('[data-help]').addEventListener('click', () => showTour());
  mountFind(el.querySelector('.shell-find'));
  el.querySelector('[data-logout]').addEventListener('click', async () => {
    try { await fetch('/api/teacher/logout', { method: 'POST', credentials: 'same-origin' }); } catch (e) { /* без сети — просто перезагрузим */ }
    location.href = '/teacher/';
  });
  return el;
}
