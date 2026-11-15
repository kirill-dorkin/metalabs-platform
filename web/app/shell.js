// MetaLabs · одна шапка на все разделы преподавателя: уроки (всё про урок — на странице урока), группы, итоговые, марафон.
// «База» (копии и перенос) нужна редко — маленькой кнопкой справа.
// mountShell(место, активный раздел, { extra }) — extra: свой HTML справа (например, «Сегодня / Всё время» в кабинете).
export const SECTIONS = [
  ['home', '/', 'Уроки'],
  ['groups', '/teacher/#/groups', 'Группы'],
  ['exams', '/teacher/#/exams', 'Итоговые'],
  ['projects', '/projects/', 'Марафон'],
];

import { showTour } from '/app/tour.js';

export function mountShell(el, active, { extra = '' } = {}) {
  el.classList.add('shell');
  el.innerHTML = '<a class="shell-brand" href="/"><i>{ }</i>MetaLabs</a>'
    + '<nav aria-label="Разделы">' + SECTIONS.map(([id, href, name]) => '<a href="' + href + '" data-nav="' + id + '"' + (id === active ? ' aria-current="page"' : '') + '>' + name + '</a>').join('') + '</nav>'
    + extra + '<span class="shell-sp"></span><button type="button" class="shell-btn shell-help" data-help hidden title="Что здесь и зачем — подсказки по этой странице" aria-label="Подсказки по этой странице">?</button><a class="shell-btn" href="/teacher/#/admin" data-nav="admin" title="Резервные копии и перенос данных"' + (active === 'admin' ? ' aria-current="page"' : '') + '>База</a><button type="button" class="shell-btn" data-logout>Выйти</button>';
  el.querySelector('[data-help]').addEventListener('click', () => showTour());
  el.querySelector('[data-logout]').addEventListener('click', async () => {
    try { await fetch('/api/teacher/logout', { method: 'POST', credentials: 'same-origin' }); } catch (e) { /* без сети — просто перезагрузим */ }
    location.href = '/teacher/';
  });
  return el;
}
