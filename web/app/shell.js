// MetaLabs · одна шапка на все разделы преподавателя (главная с уроками, кабинет, марафон).
// mountShell(место, активный раздел, { extra }) — extra: свой HTML справа (например, «Сегодня / Всё время» в кабинете).
export const SECTIONS = [
  ['home', '/', 'Уроки'],
  ['lessons', '/teacher/#/lessons', 'Тесты уроков'],
  ['students', '/teacher/#/students', 'Ученики'],
  ['exams', '/teacher/#/exams', 'Итоговые'],
  ['bank', '/teacher/#/bank', 'Вопросы'],
  ['admin', '/teacher/#/admin', 'База'],
  ['projects', '/projects/', 'Марафон'],
];

export function mountShell(el, active, { extra = '' } = {}) {
  el.classList.add('shell');
  el.innerHTML = '<a class="shell-brand" href="/"><i>{ }</i>MetaLabs</a>'
    + '<nav aria-label="Разделы">' + SECTIONS.map(([id, href, name]) => '<a href="' + href + '" data-nav="' + id + '"' + (id === active ? ' aria-current="page"' : '') + '>' + name + '</a>').join('') + '</nav>'
    + extra + '<span class="shell-sp"></span><button type="button" class="shell-btn" data-logout>Выйти</button>';
  el.querySelector('[data-logout]').addEventListener('click', async () => {
    try { await fetch('/api/teacher/logout', { method: 'POST', credentials: 'same-origin' }); } catch (e) { /* без сети — просто перезагрузим */ }
    location.href = '/teacher/';
  });
  return el;
}
