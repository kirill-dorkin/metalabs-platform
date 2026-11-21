// Кабинет · «Расписание» (#/schedule) — неделя занятий всех групп; «Ученики» (#/students) — все ученики всех групп.
// Данные — те же, что у страниц групп: /api/teacher/groups-overview, /groups, /groups/<id>, /groups/<id>/analytics.
import { $, api, esc, pctClass } from '/app/core.js';
import { weekView } from '/app/today.js';

const app = $('#app');
const DAY = 86_400_000;
const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const dm = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const monday = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() || 7) - 1)); return d.getTime(); };
const fail = (e) => { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; };

// ───────── Расписание (21.11, docs/UX.md §5ж): неделя колонками по дням, как в календаре; пара — карточка: время, группа, урок,
// состояние — теми же словами, что «Пары сегодня»; нажатие — туда, где с этой парой работают (урок, кто был, подготовка).
// Зачем страница: увидеть неделю целиком и к чему готовиться; оглянуться — что прошло и кто был; найти группы без расписания.
const STATE = { live: '● идёт', done: 'прошла', missed: 'трансляции не было', due: 'началась — урок не начат', next: 'следующая', later: '' };
// куда ведёт карточка пары (адреса — weekView в web/app/today.js)
const GO = { later: 'Подготовиться', next: 'Подготовиться', live: 'К уроку', due: 'К уроку', done: 'Кто был', missed: 'К группе' };
const WDL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
export async function renderSchedule(query) {
  const shift = Number(query?.get('w')) || 0; // ?w=1 — следующая неделя, ?w=-1 — прошлая
  const start = monday(Date.now()) + shift * 7 * DAY;
  let ov, an;
  try {
    ov = await api('/api/teacher/groups-overview');
    an = await Promise.all(ov.map((g) => api('/api/teacher/groups/' + g.id + '/analytics').catch(() => null)));
  } catch (e) { return fail(e); }
  const rows = [];
  ov.forEach((g, i) => {
    const a = an[i];
    if (!a || !g.set) return;
    // уроки группы по порядку, начиная со следующего (по открытому направлению)
    const t = a.program.tracks.find((x) => x.status === 'open');
    const from = t ? t.lessons.findIndex((l) => t.next && l.id === t.next.id) : -1;
    const upcoming = from >= 0 ? t.lessons.slice(from).map((l) => ({ id: l.id, name: t.prefix + ' #' + l.n, title: l.title })) : [];
    rows.push({ g, upcoming, meetings: a.attendance.meetings.map((m) => ({ ...m, lessonId: m.lesson, startedAt: m.date })) });
  });
  const days = weekView(rows, start);
  // воскресенье — только если в нём есть пары (у групп MetaLabs пар в воскресенье нет: пустая колонка — шум)
  const shown = days.filter((d, k) => k < 6 || d.items.length);
  const status = (x) => (x.state === 'done' && x.expected ? (x.here === x.expected ? 'прошла · были все' : 'прошла · были ' + x.here + ' из ' + x.expected) : STATE[x.state]);
  const card = (x) => `<a class="wk-c is-${x.state}" href="${esc(x.href)}"><time>${hm(x.at)}</time><b>${esc(x.group)}</b>${x.lesson ? `<span>${esc(x.lesson)}</span>` : ''}${status(x) ? `<em>${esc(status(x))}</em>` : ''}<small class="wk-go">${GO[x.state]} →</small></a>`; // внизу — куда ведёт нажатие (21.11, Кирилл: «легко и понятно взаимодействовать»)
  // строки недели — время пар (17:00, 19:00…): одна и та же пара стоит на одной высоте во все дни, как в школьном расписании
  const times = [...new Set(shown.flatMap((d) => d.items.map((x) => hm(x.at))))].sort();
  const noSched = ov.filter((g) => g.set && !(g.schedule || []).length);
  const total = days.reduce((n, d) => n + d.items.length, 0);
  app.innerHTML = `<main class="tq-page wk-page">
    <section class="tq-head wk-head"><div><h1 class="title">Расписание</h1><p class="page-date">${dm(start)} — ${dm(start + 6 * DAY)}${shift === 0 ? ' · эта неделя' : ''}</p></div>
      <nav class="wk-nav" aria-label="Недели"><a class="wk-arrow" href="#/schedule?w=${shift - 1}" aria-label="Прошлая неделя">‹</a><a class="wk-now${shift === 0 ? ' on' : ''}" href="#/schedule"${shift === 0 ? ' aria-current="true"' : ''}>Эта неделя</a><a class="wk-arrow" href="#/schedule?w=${shift + 1}" aria-label="Следующая неделя">›</a></nav></section>
    ${noSched.length ? `<div class="wk-warn"><span>Нет расписания пар — на этой странице их не видно:</span>${noSched.map((g) => `<a class="action secondary sm" href="#/groups/${esc(g.id)}?tab=settings">${esc(g.title)}: задать</a>`).join('')}</div>` : ''}
    <section class="wk" style="--days:${shown.length};--slots:${times.length}"><div class="wk-times" aria-hidden="true"><span></span>${times.map((t) => `<span>${t}</span>`).join('')}</div>${shown.map((d) => `<div class="wk-day${d.today ? ' is-today' : ''}${d.past ? ' is-past' : ''}${d.items.length ? '' : ' is-empty'}">
      <div class="wk-dh"><b>${WD[new Date(d.date).getDay()]}</b><span>${new Date(d.date).getDate()}</span><i class="wk-full">${WDL[new Date(d.date).getDay()]}, ${dm(d.date)}${d.today ? ' · сегодня' : ''}</i>${d.today && !d.items.length ? '<i class="wk-none">пар нет</i>' : ''}</div>
      ${times.map((t) => `<div class="wk-slot">${d.items.filter((x) => hm(x.at) === t).map(card).join('')}</div>`).join('')}</div>`).join('')}</section>
    ${total ? '' : `<p class="wk-empty">${noSched.length === ov.filter((g) => g.set).length ? 'Пары появятся, когда у групп будет расписание.' : 'На этой неделе пар нет.'}</p>`}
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
