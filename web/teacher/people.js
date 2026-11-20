// Кабинет · «Расписание» (#/schedule) — неделя занятий всех групп; «Ученики» (#/students) — все ученики всех групп.
// Данные — те же, что у страниц групп: /api/teacher/groups-overview, /groups, /groups/<id>, /groups/<id>/analytics.
import { $, api, esc, pctClass } from '/app/core.js';
import { weekOf } from '/app/today.js';

const app = $('#app');
const DAY = 86_400_000;
const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const dm = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const monday = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() || 7) - 1)); return d.getTime(); };
const fail = (e) => { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; };

// ───────── Расписание: строка на день, в ней занятия групп по времени
export async function renderSchedule(query) {
  const shift = Number(query?.get('w')) || 0; // ?w=1 — следующая неделя, ?w=-1 — прошлая
  const start = monday(Date.now()) + shift * 7 * DAY;
  let ov, an;
  try {
    ov = await api('/api/teacher/groups-overview');
    an = await Promise.all(ov.map((g) => api('/api/teacher/groups/' + g.id + '/analytics').catch(() => null)));
  } catch (e) { return fail(e); }
  const items = [];
  ov.forEach((g, i) => {
    const a = an[i];
    if (!a || !g.set) return;
    // уроки группы по порядку, начиная со следующего (по открытому направлению)
    const t = a.program.tracks.find((x) => x.status === 'open');
    const from = t ? t.lessons.findIndex((l) => t.next && l.id === t.next.id) : -1;
    const upcoming = from >= 0 ? t.lessons.slice(from).map((l) => ({ id: l.id, name: t.prefix + ' #' + l.n, title: l.title })) : [];
    const meetings = a.attendance.meetings.map((m) => ({ ...m, lessonId: m.lesson, startedAt: m.date }));
    for (const x of weekOf(g.schedule, meetings, upcoming, start)) items.push({ ...x, g });
  });
  const noSched = ov.filter((g) => g.set && !(g.schedule || []).length);
  const days = Array.from({ length: 7 }, (_, k) => start + k * DAY);
  const today = new Date().toDateString();
  const row = (x) => {
    const g = x.g;
    if (x.meeting) {
      const m = x.meeting;
      return `<a class="sc-item done" href="#/l/${esc(m.lessonId)}?g=${esc(g.id)}&tab=lesson"><span class="sc-t">${hm(m.startedAt)}</span><b>${esc(g.title)}</b><span>${esc(m.name)}</span><span class="pc ${pctClass(m.percent)}">был${m.percent === 100 ? 'и все' : 'о ' + m.percent + '%'}</span></a>`;
    }
    if (x.missed) return `<div class="sc-item missed"><span class="sc-t">${hm(x.at)}</span><b>${esc(g.title)}</b><span class="muted">трансляции не было</span></div>`;
    return `<a class="sc-item" href="#/l/${esc(x.lesson.id)}?g=${esc(g.id)}&tab=prep"><span class="sc-t">${hm(x.at)}</span><b>${esc(g.title)}</b><span>${esc(x.lesson.name)}. ${esc(x.lesson.title)}</span><span class="muted">подготовиться →</span></a>`;
  };
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><span class="eyebrow">Расписание</span>
      <h1 class="title" style="font-size:40px">${dm(start)} — ${dm(start + 6 * DAY)}</h1>
      <p class="note">Прошедшие занятия — с присутствием, будущие — урок по программе группы. Нажмите — откроется урок этой группы.</p></div>
      <div class="actions"><a class="action secondary" href="#/schedule?w=${shift - 1}">← Неделя назад</a>${shift ? '<a class="action secondary" href="#/schedule">Эта неделя</a>' : ''}<a class="action secondary" href="#/schedule?w=${shift + 1}">Неделя вперёд →</a></div></section>
    ${noSched.length ? `<div class="callout orange" style="margin-bottom:16px">Нет расписания пар: ${noSched.map((g) => `<a href="#/groups/${esc(g.id)}?tab=settings">${esc(g.title)}</a>`).join(', ')} — их занятия здесь не видны.</div>` : ''}
    <section class="card sc-week">${days.map((d) => {
      const list = items.filter((x) => new Date(x.at).toDateString() === new Date(d).toDateString());
      return `<div class="sc-day${new Date(d).toDateString() === today ? ' today' : ''}"><div class="sc-d"><b>${WD[new Date(d).getDay()]}</b><span>${new Date(d).getDate()}</span></div>
        <div class="sc-list">${list.length ? list.map(row).join('') : '<span class="muted small">—</span>'}</div></div>`;
    }).join('')}</section>
  </main>`;
}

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
    <section class="tq-head"><div><span class="eyebrow">Ученики</span><h1 class="title" style="font-size:40px">Все ученики · ${rows.length}</h1>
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
