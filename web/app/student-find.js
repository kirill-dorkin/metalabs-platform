// Поле «Найти ученика» (26.12, Кирилл: «у менеджера… как у учителя был поисковик по ученикам а не отдельные», «переиспользуемым
// компонентом»): один компонент для верхней панели всех кабинетов (web/app/shell.js). Кого искать, решает find-student.js.
// studentFind(место, { url, card, left, more }):
//   url  — откуда группы с учениками ([группа] или { groups: [группа] });  card(id) — адрес карточки ученика;
//   left — искать и ушедших (менеджер);  more(строка) — ссылка под найденным на полный поиск (менеджер: «Ученики»).
// Страница со своим списком учеников ловит событие «student-find» (detail — строка) и зовёт preventDefault(): найденное
// показывает она сама, список под полем не открывается (web/teacher/manager.js renderPeople).
import { esc } from '/app/core.js';
import { findStudents } from '/app/find-student.js';

const FRESH = 60_000;
const wa = (phone, label) => (phone ? `<a class="shell-find-wa" href="https://wa.me/${esc(phone)}" target="_blank" rel="noopener">${label}</a>` : '');

export function studentFind(box, { url, card, left = false, more = null }) {
  box.innerHTML = `<input type="search" class="shell-find-in" placeholder="Найти ученика — фамилия, имя или номер" aria-label="Найти ученика по имени или номеру WhatsApp" autocomplete="off" spellcheck="false">
    <kbd class="shell-kbd">/</kbd><div class="shell-find-list" role="listbox" hidden></div>`;
  const input = box.querySelector('input'), list = box.querySelector('.shell-find-list');
  // 25.12: сбой сети не запоминаем (раньше после него до перезагрузки было «Никого не нашли»); список старше минуты берём заново:
  // только что добавленный ученик находится
  let groups = null, at = 0;
  const load = () => {
    if (groups && Date.now() - at < FRESH) return groups;
    at = Date.now();
    const p = groups = fetch(url, { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((r) => r && (r.groups || r)).catch(() => null)
      .then((r) => { if (!r && groups === p) groups = null; return r; });
    return p;
  };
  const pageShows = () => !input.dispatchEvent(new CustomEvent('student-find', { bubbles: true, cancelable: true, detail: input.value.trim() }));
  const show = async () => {
    const q = input.value;
    if (pageShows() || !q.trim()) { list.hidden = true; return; }
    const all = await load();
    if (q !== input.value) return; // пока грузили — набрали дальше
    if (!all) { list.innerHTML = '<div class="shell-find-none">Список учеников не загрузился. Проверьте интернет и наберите ещё раз.</div>'; list.hidden = false; return; }
    const found = findStudents(all, q, { left });
    list.innerHTML = (found.length
      ? found.map(({ student: s, group: g }) => `<div class="shell-find-row" role="option"><a class="shell-find-who" href="${esc(card(s.id))}"><b>${esc(s.fullName)}</b><span>${esc(g.title)}${s.frozen ? ' · заморозка' : s.archived ? ' · ушёл' : ''}</span></a>${wa(s.phone, 'Написать ученику')}${wa(s.parentPhone, 'Написать родителю')}</div>`).join('')
      : '<div class="shell-find-none">Никого не нашли. Ищите по фамилии, имени или цифрам номера.</div>')
      + (more ? `<a class="shell-find-more" href="${esc(more(q.trim()))}">Искать и среди учеников из CRM</a>` : '');
    list.hidden = false;
  };
  input.addEventListener('focus', () => { if (!pageShows()) load(); });
  input.addEventListener('input', show);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { input.value = ''; show(); input.blur(); }
    if (e.key === 'Enter' && !list.hidden) list.querySelector('.shell-find-who')?.click(); // как нажатие на ссылку: кабинет не перезагружается
  });
  list.addEventListener('click', (e) => { if (e.target.closest('.shell-find-who, .shell-find-more')) list.hidden = true; });
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) list.hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.target.closest?.('input, textarea, select, [contenteditable]')) { e.preventDefault(); input.focus(); }
  });
  addEventListener('routechange', () => { input.value = ''; list.hidden = true; }); // ушли на другую страницу: прошлый запрос над ней не висит
}
