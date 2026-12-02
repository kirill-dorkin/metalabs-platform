// Кабинет · «Ученики» (#/students) — все ученики всех групп.
// Данные — одним запросом /api/teacher/students-all (то же, что страницы групп: журнал, посещаемость, «Нужно внимание»).
import { $, api, esc, pctClass, waiting } from '/app/core.js';
import { AIMS, CHOSE, LEAVE } from '/app/validate.js';

const app = $('#app');
const fail = (e) => { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; };

// ───────── Ученики (21.11 по NN/g «Data tables»: найти, сравнить, открыть одного; docs/UX.md §5н. 28.11, Кирилл: «доработать,
// чтобы было интуитивно понятно и удобно пользоваться»; §5з26): три колонки «Ученик · Присутствие · Тесты» помещаются и на
// телефоне; группа — строкой под именем; фильтры одной строкой, группа — списком (групп становится больше); причина «Нужно
// внимания» — одной короткой строкой, подробности в карточке; написать ученику и родителю — из карточки.
// Состояние — в адресе (?f=care&g=<группа>&s=presence&d=asc): «Назад» и ссылка возвращают тот же список.
const F = [['all', 'Все'], ['care', 'Нужно внимание'], ['online', 'Онлайн']];
const PICK = { all: () => true, care: (r) => r.care, online: (r) => r.s.mode === 'online' };
const COLS = [['name', 'Ученик'], ['presence', 'Присутствие', 'num'], ['tests', 'Тесты', 'num']];
const coll = (a, b) => a.localeCompare(b, 'ru', { numeric: true });
const KEY = { name: (r) => r.s.fullName, presence: (r) => r.presence, tests: (r) => (r.lessons ? r.passed / r.lessons : null) };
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
// «не пройдены тесты 6 уроков: JavaScript #13 — не начат, …» → «не пройдены тесты 6 уроков»: в списке — что не так, уроки — в карточке
const short = (reason) => reason.split(':')[0].replace(/\s*\([^)]*\)\s*$/, '').trim();

// «Трудоустройство 12 · Свои разработки 3»: по убыванию, пустые не показываем
const tally = (names, n) => Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(names[k] || k)} <b>${v}</b>`).join(' · ') || '<span class="muted">пока нет ответов</span>';
const WORD = { chose: 'Почему MetaLabs, другое', left: 'Почему ушёл, со слов преподавателя', exit: 'Почему ушёл, сам ученик' };
function whyHtml(d) {
  return `<div class="why-sum"><p><b>Цель</b> (ответили ${d.answered}): ${tally(AIMS, d.aim)}</p>
    <p><b>Почему MetaLabs:</b> ${tally(CHOSE, d.chose)}</p>
    <p><b>Почему ушли</b> (убраны из группы с причиной: ${d.leftTotal}): ${tally(LEAVE, d.left)}</p>
    <p><b>Сами ученики</b> (ответили ${Object.values(d.exit).reduce((a, b) => a + b, 0)} из ${d.asked}): ${tally(LEAVE, d.exit)}</p>
    ${d.words.length ? `<ul class="why-words">${d.words.map((w) => `<li><span class="muted small">${WORD[w.kind]}${w.reason ? ' · ' + esc(LEAVE[w.reason] || '') : ''}</span>${esc(w.text)}</li>`).join('')}</ul>` : ''}</div>`;
}

export async function renderStudents(query) {
  const f = PICK[query?.get('f')] ? query.get('f') : 'all';
  // 22.11 скорость: один запрос (было 1 + 2 × групп) — server/api.js /students-all
  let all;
  try { all = await api('/api/teacher/students-all'); } catch (e) { return fail(e); }
  const groups = all.map((x) => x.group);
  const gid = groups.some((g) => g.id === query?.get('g')) ? query.get('g') : '';
  const by = KEY[query?.get('s')] ? query.get('s') : 'name', dir = query?.get('d') === 'desc' ? 'desc' : 'asc';
  const rows = all.flatMap(({ group: g, perStudent, journal, attention }) => g.students.filter((s) => !s.archived).map((s) => {
    const per = perStudent?.['s:' + s.id];
    const j = journal.find((r) => r.studentId === s.id);
    const care = attention.find((x) => x.studentId === s.id);
    return { s, g, presence: per?.percent ?? null, passed: j?.passed ?? 0, lessons: j?.lessons ?? 0, care };
  }));
  const inGroup = rows.filter((r) => !gid || r.g.id === gid);
  const list = sortRows(inGroup.filter(PICK[f]), by, dir);
  const url = (o) => { const q = new URLSearchParams({ f, g: gid, s: by, d: dir, ...o }); if (q.get('f') === 'all') q.delete('f'); if (!q.get('g')) q.delete('g'); if (q.get('s') === 'name') q.delete('s'); if (q.get('d') === 'asc') q.delete('d'); const t = q.toString(); return '#/students' + (t ? '?' + t : ''); };
  const seg = (items) => `<div class="seg" role="group">${items.map(([href, label, on, n]) => `<a class="seg-i${on ? ' on' : ''}" href="${href}"${on ? ' aria-current="true"' : ''}>${label} <span>${n}</span></a>`).join('')}</div>`;
  const th = ([k, label, num]) => { const on = by === k, next = on && dir === 'asc' ? 'desc' : 'asc';
    return `<th class="${num ? 'num' : ''}" aria-sort="${on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><a class="sort${on ? ' on' : ''}" href="${url({ s: k, d: next })}">${label}<i aria-hidden="true">${on ? (dir === 'asc' ? '↑' : '↓') : '↕'}</i></a></th>`; };
  // под именем — группа (если смотрим все группы) и «онлайн»
  const sub = (r) => [gid ? '' : r.g.title, r.s.mode === 'online' ? 'онлайн' : ''].filter(Boolean).join(' · ');
  app.innerHTML = `<main class="tq-page st-page">
    <div class="st-filters">
      ${seg(F.map(([k, t]) => [url({ f: k }), t, k === f, inGroup.filter(PICK[k]).length]))}
      ${groups.length > 1 ? `<select class="input st-pick" id="stGroup" aria-label="Группа">
        <option value="">Все группы</option>${groups.map((g) => `<option value="${esc(g.id)}"${g.id === gid ? ' selected' : ''}>${esc(g.title)}</option>`).join('')}</select>` : ''}
    </div>
    <section class="card st-card">${list.length ? `<table class="t st-table"><thead><tr>${COLS.map(th).join('')}</tr></thead><tbody>
      ${list.map((r) => `<tr class="st-row${r.care ? ' st-has-why' : ''}" data-href="#/students/${esc(r.s.id)}"><td><a class="st-name" href="#/students/${esc(r.s.id)}">${esc(r.s.fullName)}</a>${sub(r) ? `<span class="st-sub">${esc(sub(r))}</span>` : ''}</td>
        <td class="num">${r.presence === null ? '<span class="muted">—</span>' : `<span class="pc ${pctClass(r.presence)}">${r.presence}%</span>`}</td>
        <td class="num">${r.lessons ? `${r.passed} из ${r.lessons}` : '<span class="muted">—</span>'}</td></tr>
        ${r.care ? `<tr class="st-why-row" data-href="#/students/${esc(r.s.id)}"><td colspan="3"><span class="st-why">${esc(r.care.reasons.map(short).join(' · '))}</span></td></tr>` : ''}`).join('')}
      </tbody></table>` : `<p class="note">${f === 'care' ? 'Нужно внимание — никому. Всё в порядке.' : 'Здесь никого нет.'}</p>`}</section>
    <details class="card lp-more" id="whyBox"><summary><b>Почему пришли и почему ушли</b></summary><div id="whyBody">${waiting('Загружаю…', true)}</div></details>
  </main>`;
  // сводка ответов анкеты и уходов — отдельным запросом, когда раскрыли (29.11)
  $('#whyBox').addEventListener('toggle', async (e) => { if (e.target.open && !e.target.dataset.done) { e.target.dataset.done = '1'; $('#whyBody').innerHTML = await api('/api/teacher/feedback').then(whyHtml, (err) => `<div class="callout red">${esc(err.message)}</div>`); } });
  // вся строка — в карточку ученика; группа — списком, выбор сразу меняет адрес
  app.onclick = (e) => { const tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a, button')) location.hash = tr.dataset.href; };
  const pick = $('#stGroup');
  if (pick) pick.onchange = () => { location.hash = url({ g: pick.value }); };
}
