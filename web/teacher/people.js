// Кабинет · «Ученики» (#/students) — все ученики всех групп.
// Данные — те же, что у страниц групп: /api/teacher/groups, /groups/<id>, /groups/<id>/analytics.
import { $, api, esc, pctClass } from '/app/core.js';

const app = $('#app');
const fail = (e) => { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; };

// ───────── Ученики: все ученики всех групп, фильтры, переход в карточку, WhatsApp в один клик
const F = [['all', 'Все'], ['care', 'Нужно внимание'], ['online', 'Онлайн'], ['noform', 'Без анкеты']];
export async function renderStudents(query) {
  const f = F.some(([k]) => k === query?.get('f')) ? query.get('f') : 'all';
  let groups, full, an;
  try {
    groups = await api('/api/teacher/groups');
    [full, an] = await Promise.all([Promise.all(groups.map((g) => api('/api/teacher/groups/' + g.id).catch(() => null))), Promise.all(groups.map((g) => api('/api/teacher/groups/' + g.id + '/analytics').catch(() => null)))]);
  } catch (e) { return fail(e); }
  const rows = groups.flatMap((g, i) => g.students.filter((s) => !s.archived).map((s) => {
    const per = full[i]?.attendance?.perStudent?.['s:' + s.id];
    const j = full[i]?.journal?.rows.find((r) => r.studentId === s.id);
    const care = an[i]?.attention.find((x) => x.studentId === s.id);
    return { s, g, presence: per?.percent ?? null, tests: j && j.lessons ? `${j.passed} из ${j.lessons}` : null, care };
  })).sort((a, b) => a.s.fullName.localeCompare(b.s.fullName, 'ru'));
  const pick = { all: () => true, care: (r) => r.care, online: (r) => r.s.mode === 'online', noform: (r) => !r.s.enrolledAt }[f];
  const list = rows.filter(pick);
  const n = (k) => rows.filter({ all: () => true, care: (r) => r.care, online: (r) => r.s.mode === 'online', noform: (r) => !r.s.enrolledAt }[k]).length;
  const wa = (p, t) => (p ? `<a class="text-btn" href="https://wa.me/${esc(p)}" target="_blank" rel="noopener">${t}</a>` : '');
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><h1 class="title" style="font-size:40px">Все ученики · ${rows.length}</h1>
      <p class="note">Все группы вместе. Нажмите на имя — карточка ученика: уроки, тесты, присутствие, заметка.</p></div></section>
    <nav class="lp-tabs" role="tablist">${F.map(([k, t]) => `<a role="tab" class="lp-tab${k === f ? ' on' : ''}" href="#/students${k === 'all' ? '' : '?f=' + k}">${t} <span class="muted small">${n(k)}</span></a>`).join('')}</nav>
    <section class="card">${list.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Ученик</th><th>Группа</th><th>Присутствие</th><th>Тесты сдал</th><th>Связь</th></tr></thead><tbody>
      ${list.map((r) => `<tr><td><a href="#/students/${esc(r.s.id)}"><b>${esc(r.s.fullName)}</b></a>${r.care ? `<span class="muted small gp-sub" style="color:var(--t-bad-text, #ffb86b)">${esc(r.care.reasons.join(' · '))}</span>` : ''}${r.s.mode === 'online' ? '<span class="muted small gp-sub">онлайн</span>' : ''}</td>
        <td style="white-space:nowrap"><a href="#/groups/${esc(r.g.id)}?tab=students">${esc(r.g.title)}</a></td>
        <td>${r.presence === null ? '<span class="muted">—</span>' : `<span class="pc ${pctClass(r.presence)}">${r.presence}%</span>`}</td>
        <td>${r.tests || '<span class="muted">—</span>'}</td>
        <td style="white-space:nowrap">${wa(r.s.phone, 'WhatsApp')}${r.s.phone && r.s.parentPhone ? ' · ' : ''}${wa(r.s.parentPhone, 'родителю')}${!r.s.phone && !r.s.parentPhone ? '<span class="muted small">номера нет — анкета</span>' : ''}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="note">Здесь никого — значит, всё в порядке.</p>'}</section>
  </main>`;
}
