// Кабинет · «Ученики» (#/students) — все ученики всех групп.
// Данные — те же, что у страниц групп: /api/teacher/groups, /groups/<id>, /groups/<id>/analytics.
import { $, api, esc, pctClass } from '/app/core.js';

const app = $('#app');
const fail = (e) => { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; };

// ───────── Ученики (21.11, Кирилл: «пересмотреть по исследованиям»; docs/UX.md §5н). Таблица — под 4 задачи NN/g «Data tables»:
// найти (фильтр «кто» + группа — переключатели, выбранное видно сразу), сравнить (сортировка по колонке, стрелка — по чему и куда),
// открыть одного (вся строка — в карточку, строка подсвечивается под курсором), действие (WhatsApp ученику / родителю — кнопки в строке).
// Состояние — в адресе (?f=care&g=<группа>&s=presence&d=asc): «Назад» и ссылка возвращают тот же список.
const F = [['all', 'Все'], ['care', 'Нужно внимание'], ['online', 'Онлайн'], ['noform', 'Без анкеты']];
const PICK = { all: () => true, care: (r) => r.care, online: (r) => r.s.mode === 'online', noform: (r) => !r.s.enrolledAt };
const COLS = [['name', 'Ученик'], ['group', 'Группа'], ['presence', 'Присутствие', 'num'], ['tests', 'Тесты', 'num']];
const coll = (a, b) => a.localeCompare(b, 'ru', { numeric: true });
const KEY = { name: (r) => r.s.fullName, group: (r) => r.g.title, presence: (r) => r.presence, tests: (r) => (r.lessons ? r.passed / r.lessons : null) };
// «—» (нет данных) — всегда внизу: при сортировке «хуже всех сверху» пустые строки не должны закрывать худших
function sortRows(list, by, dir) {
  const k = KEY[by] || KEY.name, sign = dir === 'desc' ? -1 : 1;
  return [...list].sort((a, b) => {
    const x = k(a), y = k(b);
    if (x === null || y === null) return x === y ? coll(a.s.fullName, b.s.fullName) : x === null ? 1 : -1;
    const c = typeof x === 'number' ? x - y : coll(x, y);
    return c ? c * sign : coll(a.s.fullName, b.s.fullName);
  });
}
const WA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.5z"/></svg>';

export async function renderStudents(query) {
  const f = PICK[query?.get('f')] ? query.get('f') : 'all';
  let groups, full, an;
  try {
    groups = await api('/api/teacher/groups');
    [full, an] = await Promise.all([Promise.all(groups.map((g) => api('/api/teacher/groups/' + g.id).catch(() => null))), Promise.all(groups.map((g) => api('/api/teacher/groups/' + g.id + '/analytics').catch(() => null)))]);
  } catch (e) { return fail(e); }
  const gid = groups.some((g) => g.id === query?.get('g')) ? query.get('g') : '';
  const by = KEY[query?.get('s')] ? query.get('s') : 'name', dir = query?.get('d') === 'desc' ? 'desc' : 'asc';
  const rows = groups.flatMap((g, i) => g.students.filter((s) => !s.archived).map((s) => {
    const per = full[i]?.attendance?.perStudent?.['s:' + s.id];
    const j = full[i]?.journal?.rows.find((r) => r.studentId === s.id);
    const care = an[i]?.attention.find((x) => x.studentId === s.id);
    return { s, g, presence: per?.percent ?? null, passed: j?.passed ?? 0, lessons: j?.lessons ?? 0, care };
  }));
  const inGroup = rows.filter((r) => !gid || r.g.id === gid);
  const list = sortRows(inGroup.filter(PICK[f]), by, dir);
  const url = (o) => { const q = new URLSearchParams({ f, g: gid, s: by, d: dir, ...o }); if (q.get('f') === 'all') q.delete('f'); if (!q.get('g')) q.delete('g'); if (q.get('s') === 'name') q.delete('s'); if (q.get('d') === 'asc') q.delete('d'); const t = q.toString(); return '#/students' + (t ? '?' + t : ''); };
  const seg = (items) => `<div class="seg" role="group">${items.map(([href, label, on, n]) => `<a class="seg-i${on ? ' on' : ''}" href="${href}"${on ? ' aria-current="true"' : ''}>${label}${n === undefined ? '' : ` <span>${n}</span>`}</a>`).join('')}</div>`;
  const th = ([k, label, num]) => { const on = by === k, next = on && dir === 'asc' ? 'desc' : 'asc';
    return `<th class="${num ? 'num' : ''}" aria-sort="${on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><a class="sort${on ? ' on' : ''}" href="${url({ s: k, d: next })}">${label}<i aria-hidden="true">${on ? (dir === 'asc' ? '↑' : '↓') : '↕'}</i></a></th>`; };
  const wa = (p, label) => (p ? `<a class="wa-btn" href="https://wa.me/${esc(p)}" target="_blank" rel="noopener" title="${label} в WhatsApp">${WA}<span>${label}</span></a>` : '');
  app.innerHTML = `<main class="tq-page st-page">
    <div class="st-filters">
      ${seg(F.map(([k, t]) => [url({ f: k }), t, k === f, inGroup.filter(PICK[k]).length]))}
      ${groups.length > 1 ? seg([[url({ g: '' }), 'Все группы', !gid], ...groups.map((g) => [url({ g: g.id }), esc(g.title), g.id === gid])]) : ''}
    </div>
    <section class="card st-card">${list.length ? `<table class="t st-table"><thead><tr>${COLS.map(th).join('')}<th>Связь</th></tr></thead><tbody>
      ${list.map((r) => `<tr data-href="#/students/${esc(r.s.id)}"><td><a class="st-name" href="#/students/${esc(r.s.id)}">${esc(r.s.fullName)}</a>${r.care ? `<span class="st-why">${esc(r.care.reasons.join(' · '))}</span>` : ''}${r.s.mode === 'online' ? '<span class="st-sub">онлайн</span>' : ''}</td>
        <td class="st-group">${esc(r.g.title)}</td>
        <td class="num">${r.presence === null ? '<span class="muted">—</span>' : `<span class="pc ${pctClass(r.presence)}">${r.presence}%</span>`}</td>
        <td class="num">${r.lessons ? `${r.passed} из ${r.lessons}` : '<span class="muted">—</span>'}</td>
        <td class="st-act">${wa(r.s.phone, 'Ученику')}${wa(r.s.parentPhone, 'Родителю')}</td></tr>`).join('')}
      </tbody></table>` : '<p class="note">Здесь никого — значит, всё в порядке.</p>'}</section>
  </main>`;
  // вся строка — в карточку ученика; кнопки WhatsApp и ссылки в строке работают сами
  app.onclick = (e) => { const tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a, button')) location.hash = tr.dataset.href; };
}
