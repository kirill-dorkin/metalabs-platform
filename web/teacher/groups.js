// Кабинет · группы и ученики.
//   #/groups       — все группы и новая группа
//   #/groups/<id>  — ученики (ФИО, формат обучения: очно / онлайн), посещаемость по занятиям, результаты тестов, настройки группы
// Ученик — запись: к ней привязаны его тесты уроков, итоговые и посещаемость. Убрать из группы — в архив, результаты остаются.
import { $, $$, api, esc, toast, confirmDialog, pctClass, store } from '/app/core.js';
import { analyticsCard, programSetup, overviewCard, bindProgram, lessonOptions } from './program.js';

const app = $('#app');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const students = (n) => `${n} ${plural(n, 'ученик', 'ученика', 'учеников')}`;
const fail = (e) => { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; };
const MODE = { class: 'Очно', online: 'Онлайн' };
const listHint = 'По одному в строке: Фамилия Имя Отчество (отчество — если есть). Можно вставить список из таблицы или CRM.';

// Урок по id: «JavaScript #14» и полное название (из карты курса)
function lessonName(id) {
  const [tid, nn] = String(id).split('/');
  const t = (window.COURSE?.tracks || []).find((x) => x.id === tid);
  const l = t?.lessons.find((x) => x.n === Number(nn));
  const head = (t ? t.prefix || t.name : tid) + ' #' + Number(nn);
  return { head, full: l ? head + '. ' + l.title : head };
}
const dateLong = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export async function route([id]) {
  if (id) return renderGroup(id);
  return renderList();
}

// ───────── Все группы
async function renderList() {
  let groups, all, ov;
  try { [groups, all, ov] = await Promise.all([api('/api/teacher/groups'), api('/api/teacher/groups?archived=1'), api('/api/teacher/groups-overview')]); } catch (e) { return fail(e); }
  const ovById = Object.fromEntries(ov.map((x) => [x.id, x]));
  const archived = all.filter((g) => g.archived);
  const showArch = location.hash.includes('archived');
  const list = showArch ? archived : groups;
  const modes = (g) => {
    const online = g.students.filter((s) => s.mode === 'online').length;
    return g.count ? `${students(g.count)}${online ? ` · онлайн ${online}` : ''}` : 'учеников пока нет';
  };
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><span class="eyebrow">Группы</span><h1 class="title" style="font-size:40px">${showArch ? 'Архив групп' : 'Группы'}</h1>
      <p class="note" style="margin-top:8px;max-width:680px">У каждой группы своя линия программы: следующий урок, темп, присутствие и тесты. Урок группы отмечается проведённым сам — по трансляции; не тот урок группе начать нельзя.</p></div>
      ${archived.length ? `<a class="text-btn" href="${showArch ? '#/groups' : '#/groups?archived'}">${showArch ? '← Действующие группы' : `Архив групп: ${archived.length}`}</a>` : ''}</section>
    <div class="gp-grid">
      ${list.map((g) => (ovById[g.id] ? overviewCard(ovById[g.id]) : `<a class="card gp-card" href="#/groups/${g.id}"><span class="eyebrow" style="margin:0">${modes(g)}</span><h2>${esc(g.title)}</h2><span class="muted small">Ученики, посещаемость, тесты →</span></a>`)).join('')}
      ${showArch ? '' : `<form class="card gp-new stack" id="newGroup" novalidate>
        <span class="eyebrow" style="margin:0">Новая группа</span>
        <label class="field"><span>Название</span><input class="input" name="title" maxlength="60" placeholder="18 группа" required></label>
        <label class="field"><span>Следующий урок группы</span><select class="input" name="position" required>${lessonOptions('html/01')}</select><small>Новая группа — «HTML&CSS #1». Если группа уже учится — урок, который у неё следующий.</small></label>
        <label class="field"><span>Ученики</span><textarea class="input" name="students" rows="5" placeholder="Асанова Алина Бакытовна&#10;Иванов Пётр Сергеевич"></textarea><small>${listHint} Можно добавить позже.</small></label>
        <div class="error hidden" id="ngErr"></div>
        <div><button class="action">Создать группу</button></div>
      </form>`}
    </div>
    ${!list.length && showArch ? '<p class="note">Архив пуст.</p>' : ''}
  </main>`;
  $('#newGroup')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    $('#ngErr').classList.add('hidden');
    try {
      const g = await api('/api/teacher/groups', { method: 'POST', body: { title: f.title.value, students: f.students.value, position: f.position.value } });
      location.hash = '#/groups/' + g.id;
    } catch (err) {
      $('#ngErr').textContent = err.message; $('#ngErr').classList.remove('hidden');
      if (err.field && f[err.field]) f[err.field].classList.add('invalid');
    }
  });
  $$('#newGroup .input').forEach((i) => i.addEventListener('input', () => i.classList.remove('invalid')));
}

// ───────── Группа
let editing = null; // id ученика, у которого открыта правка ФИО

async function renderGroup(id) {
  let g, j, att, full, an;
  try {
    [{ group: g, journal: j, attendance: att }, full, an] = await Promise.all([api('/api/teacher/groups/' + id), api('/api/teacher/groups/' + id + '/students'), api('/api/teacher/groups/' + id + '/analytics')]);
  } catch (e) { return fail(e); }
  const per = att?.perStudent || {};
  const devs = Object.fromEntries((full.students || []).map((x) => [x.id, x.devices || 0]));
  const tests = Object.fromEntries(j.rows.map((r) => [r.key, r]));
  const online = g.students.filter((s) => s.mode === 'online').length;

  const studentRow = (s) => {
    const p = per['s:' + s.id], t = tests['s:' + s.id];
    if (editing === s.id) {
      return `<tr class="gp-edit" data-id="${s.id}"><td colspan="6"><form class="gp-edit-form" data-form="${s.id}">
        <input class="input" name="lastName" value="${esc(s.lastName)}" placeholder="Фамилия" aria-label="Фамилия">
        <input class="input" name="firstName" value="${esc(s.firstName)}" placeholder="Имя" aria-label="Имя">
        <input class="input" name="middleName" value="${esc(s.middleName)}" placeholder="Отчество" aria-label="Отчество">
        <button class="action">Сохранить</button><button type="button" class="action ghost" data-cancel>Отмена</button></form></td></tr>`;
    }
    return `<tr data-name="${esc(s.fullName.toLowerCase())}">
      <td><b>${esc(s.fullName)}</b></td>
      <td><span class="gp-pin" title="Код ученика: вводится один раз на телефоне или ноутбуке">${esc(s.pin || '')}</span><span class="muted small gp-sub">${devs[s.id] ? `код введён на ${devs[s.id]} ${plural(devs[s.id], 'устройстве', 'устройствах', 'устройствах')}` : 'код ещё не вводил'}</span></td>
      <td><div class="gp-mode" role="radiogroup" aria-label="Формат обучения">${Object.entries(MODE).map(([k, v]) => `<button type="button" role="radio" aria-checked="${s.mode === k}" class="${s.mode === k ? 'on' : ''}" data-mode="${k}" data-id="${s.id}">${v}</button>`).join('')}</div></td>
      <td>${p && p.percent !== null ? `<span class="pc ${pctClass(p.percent)}">${p.percent}%</span>` : `<span class="muted">${p && p.excused ? `отпрашивался ${p.excused} ${plural(p.excused, 'раз', 'раза', 'раз')}` : 'занятий ещё не было'}</span>`}${p && p.streak >= 2 ? ` <span class="pill red">пропустил ${p.streak} ${plural(p.streak, 'занятие', 'занятия', 'занятий')} подряд</span>` : ''}</td>
      <td>${t && t.lessons ? `<span class="pc ${pctClass(Math.round((t.passed / t.lessons) * 100))}">${t.passed} из ${t.lessons}</span><span class="muted small gp-sub">${t.avg !== null ? `тест в среднем ${t.avg}%` : 'тестов не проходил'}</span>` : '<span class="muted">уроков с тестом нет</span>'}</td>
      <td class="gp-act"><details class="gp-menu"><summary class="text-btn">Ещё</summary><div class="gp-menu-list">
        <button type="button" data-edit="${s.id}">Изменить ФИО</button>
        <button type="button" data-code="${s.id}">Выдать новый код</button>
        ${devs[s.id] ? `<button type="button" data-reset="${s.id}">Сбросить устройства</button>` : ''}
        <button type="button" data-out="${s.id}">Убрать из группы</button></div></details></td></tr>`;
  };

  const studentsCard = `<section class="card" id="studentsCard">
    <div class="gp-card-head"><h3>Ученики <span class="muted small" style="font-weight:400">— ${g.count ? `${students(g.count)}: очно ${g.count - online}, онлайн ${online}` : 'пока никого'}</span></h3>
</div>
    ${g.count ? `<div class="gp-toolbar"><input class="input" id="find" placeholder="Поиск по фамилии"><span class="gp-sp"></span><button type="button" class="action ghost" id="showPins" aria-pressed="false">Показать коды</button><a class="action secondary" href="/api/teacher/groups/${g.id}/codes.csv">Скачать коды учеников (CSV)</a></div>` : ''}
    ${g.count ? `<div class="table-wrap"><table class="t gp-students"><thead><tr><th>Фамилия, имя, отчество</th><th>Код ученика</th><th>Формат обучения</th><th>Присутствие</th><th>Уроков пройдено</th><th></th></tr></thead>
      <tbody>${g.students.map(studentRow).join('')}</tbody></table></div>
      <p class="note" style="margin-top:10px"><b>Код ученика</b> — раздайте каждому лично (например, через CRM). Ученик вводит его один раз на своём телефоне или ноутбуке — дальше платформа узнаёт его сама: на уроке, в тесте, в итоговом. Список ФИО группы ученикам не показывается. Если код узнал кто-то другой — «Ещё → Выдать новый код».</p>
      <p class="note" style="margin-top:6px">Формат обучения: «Очно» — ходит в класс, «Онлайн» — учится удалённо (например, живёт в другой стране). Если очный ученик подключился онлайн, в посещаемости будет «онлайн вместо очного».</p>` : ''}
    <form class="gp-add" id="addForm" novalidate>
      <label class="field"><span>${g.count ? 'Добавить учеников' : 'Добавьте учеников группы'}</span><textarea class="input" name="students" rows="${g.count ? 3 : 6}" placeholder="Асанова Алина Бакытовна&#10;Иванов Пётр Сергеевич"></textarea><small>${listHint}</small></label>
      <div class="gp-add-row"><label class="field" style="margin:0"><span>Формат обучения</span><select class="input" name="mode"><option value="class">Очно</option><option value="online">Онлайн</option></select></label>
        <button class="action">Добавить</button></div>
      <div class="error hidden" id="addErr"></div>
    </form>
    ${full.archivedStudents?.length ? `<details class="lp-more"><summary>Убраны из группы: ${full.archivedStudents.length}</summary><div class="gp-out">${full.archivedStudents.map((s) => `<span>${esc(s.fullName)} <button type="button" class="text-btn" data-back="${s.id}">Вернуть в группу</button></span>`).join('')}</div></details>` : ''}
  </section>`;

  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><a class="text-btn" href="#/groups">← Все группы</a>
      <span class="eyebrow" style="margin:16px 0 6px">${g.archived ? 'Группа в архиве · ' : ''}${g.count ? students(g.count) : 'учеников пока нет'}</span>
      <h1 class="title" style="font-size:40px">${esc(g.title)}</h1></div>
      <div class="actions"><a class="action secondary" href="#/exams" id="toExam">Итоговый тест группы</a><a class="action ghost" href="/api/teacher/groups/${g.id}/journal.csv">Скачать результаты тестов (CSV)</a></div></section>
    ${an.program.set ? analyticsCard(an) : programSetup(g)}
    ${studentsCard}
    ${attendanceCard(g, att, j)}
    ${testsCard(g, j)}
    <details class="card lp-more" id="settings"><summary><b>Название группы и архив</b></summary>
      <form class="row" id="titleForm" novalidate style="margin-top:14px;align-items:flex-end">
        <label class="field" style="flex:1;min-width:220px;margin:0"><span>Название</span><input class="input" name="title" maxlength="60" value="${esc(g.title)}"></label>
        <button class="action secondary">Сохранить</button>
        <button type="button" class="action ghost" id="arch">${g.archived ? 'Вернуть группу из архива' : 'Убрать группу в архив'}</button>
      </form><div class="error hidden" id="tErr"></div></details>
  </main>`;

  $('#find')?.addEventListener('input', (e) => {
    const v = e.target.value.trim().toLowerCase();
    $$('tr[data-name]').forEach((tr) => tr.classList.toggle('hidden', !!v && !tr.dataset.name.includes(v)));
  });
  $('#toExam').addEventListener('click', () => store.set('mle_group', g.id));
  const again = () => renderGroup(g.id);
  bindProgram(app, g.id, { api, toast, confirmDialog, after: again });

  app.onclick = async (e) => {
    const m = e.target.closest('[data-mode]');
    if (m && !m.classList.contains('on')) {
      try { await api('/api/teacher/students/' + m.dataset.id, { method: 'PATCH', body: { mode: m.dataset.mode } }); toast(`Формат обучения: ${MODE[m.dataset.mode].toLowerCase()}`); again(); } catch (err) { toast(err.message); }
      return;
    }
    if (e.target.closest('#showPins')) {
      const t = $('.gp-students'), on = !t.classList.contains('show-pins');
      t.classList.toggle('show-pins', on);
      e.target.closest('#showPins').textContent = on ? 'Скрыть коды' : 'Показать коды';
      e.target.closest('#showPins').setAttribute('aria-pressed', on);
      return;
    }
    const nc = e.target.closest('[data-code]');
    if (nc) {
      const s = g.students.find((x) => x.id === nc.dataset.code);
      if (!(await confirmDialog({ title: `Новый код для ${s.fullName}?`, text: '<p class="note">Старый код перестанет работать, устройства ученика снова спросят код. Сообщите ученику новый код.</p>', ok: 'Выдать новый код' }))) return;
      const st = await api('/api/teacher/students/' + s.id, { method: 'PATCH', body: { newCode: true } });
      toast(`Новый код ${s.fullName}: ${st.pin}`, 8000); again();
      return;
    }
    const rs = e.target.closest('[data-reset]');
    if (rs) {
      await api('/api/teacher/students/' + rs.dataset.reset, { method: 'PATCH', body: { resetDevices: true } });
      toast('Устройства сброшены — ученик введёт код заново'); again();
      return;
    }
    const ed = e.target.closest('[data-edit]');
    if (ed) { editing = ed.dataset.edit; again(); return; }
    if (e.target.closest('[data-cancel]')) { editing = null; again(); return; }
    const out = e.target.closest('[data-out]');
    if (out) {
      const s = g.students.find((x) => x.id === out.dataset.out);
      if (!(await confirmDialog({ title: `Убрать ${s.fullName} из группы?`, text: '<p class="note">Ученик пропадёт из списка группы и из выбора «кто вы?». Его тесты и посещаемость сохранятся, вернуть можно в любой момент.</p>', ok: 'Убрать' }))) return;
      await api('/api/teacher/students/' + s.id, { method: 'PATCH', body: { archived: true } });
      again();
      return;
    }
    const back = e.target.closest('[data-back]');
    if (back) { await api('/api/teacher/students/' + back.dataset.back, { method: 'PATCH', body: { archived: false } }); again(); }
  };
  app.onsubmit = async (e) => {
    const f = e.target;
    if (f.dataset.form) {
      e.preventDefault();
      try {
        await api('/api/teacher/students/' + f.dataset.form, { method: 'PATCH', body: { lastName: f.lastName.value, firstName: f.firstName.value, middleName: f.middleName.value } });
        editing = null; toast('ФИО сохранено'); again();
      } catch (err) { toast(err.message); }
    } else if (f.id === 'addForm') {
      e.preventDefault();
      $('#addErr').classList.add('hidden');
      try {
        await api('/api/teacher/groups/' + g.id + '/students', { method: 'POST', body: { students: f.students.value, mode: f.mode.value } });
        toast('Ученики добавлены'); again();
      } catch (err) { $('#addErr').textContent = err.message; $('#addErr').classList.remove('hidden'); }
    } else if (f.id === 'titleForm') {
      e.preventDefault();
      try { await api('/api/teacher/groups/' + g.id, { method: 'PATCH', body: { title: f.title.value } }); toast('Название сохранено'); again(); }
      catch (err) { $('#tErr').textContent = err.message; $('#tErr').classList.remove('hidden'); }
    }
  };
  $('#arch').addEventListener('click', async () => {
    if (!g.archived && !(await confirmDialog({ title: 'Убрать группу в архив?', text: '<p class="note">Группа пропадёт из выбора на страницах уроков и в итоговых тестах. Ученики, результаты и посещаемость сохранятся, группу можно вернуть.</p>', ok: 'Убрать в архив' }))) return;
    await api('/api/teacher/groups/' + g.id, { method: 'PATCH', body: { archived: !g.archived } });
    location.hash = '#/groups';
  });
}

// ───────── Посещаемость: занятия по датам — сами, по ссылкам уроков группы
const CELL = {
  present: (c) => (c.place === 'class' ? ['В классе', 'good'] : [c.instead ? 'Онлайн вместо очного' : 'Онлайн', 'good', `${c.minutes} мин`]),
  partial: (c) => ['Частично', 'mid', `онлайн ${c.minutes} мин`],
  excused: (c) => ['Отпросился', 'att-ex', c.reason || ''],
  absent: () => ['Не был', 'bad'],
};

function attendanceCard(g, att, j = { rows: [] }) {
  if (!att || !att.meetings.length) {
    return `<section class="card"><h3>Присутствие на занятиях</h3><p class="note">Ведётся само, ничего отмечать не нужно. На странице урока выберите эту группу и нажмите «Вести урок» — занятие запишется. Ученик по ссылке группы один раз вводит свой код ученика; дальше платформа видит, кто в классе (подключён к той же сети, что ваш компьютер), кто онлайн и сколько минут, кто опоздал. Кто не может прийти — заранее нажимает «Не смогу быть» по той же ссылке и пишет причину.</p></section>`;
  }
  const ms = att.meetings.slice(-12); // последние 12 занятий
  const done = Object.fromEntries((j.rows || []).map((r) => [r.key, r.cells]));
  const cell = (c, live, key, lessonId) => {
    if (!c) return '<td class="att-cell none">—</td>';
    if (live && c.status === 'absent') return '<td class="att-cell none">ещё не пришёл</td>';
    const [label, cls, sub = ''] = CELL[c.status](c);
    const caught = !live && (c.status === 'absent' || c.status === 'excused') && done[key]?.[lessonId]?.passed;
    const late = c.late ? `опоздал на ${c.lateMin} мин` : '';
    return `<td class="att-cell ${cls}"><b>${esc(label)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}${late ? `<span class="att-late">${late}</span>` : ''}${caught ? '<span class="att-caught">прошёл урок сам</span>' : ''}</td>`;
  };
  const signals = g.students.map((s) => ({ s, p: att.perStudent['s:' + s.id] }))
    .filter(({ p }) => p && (p.streak >= 2 || (p.percent !== null && p.percent < 70 && p.present + p.partial + p.absent >= 3)));
  return `<section class="card">
    <h3>Присутствие на занятиях <span class="muted small" style="font-weight:400">— ведётся само по ссылкам уроков группы · ${att.meetings.length} ${plural(att.meetings.length, 'занятие', 'занятия', 'занятий')}</span></h3>
    ${signals.length ? `<div class="att-signals">${signals.map(({ s, p }) => `<span class="pill red">${esc(s.fullName)} — ${p.streak >= 2 ? `пропустил ${p.streak} ${plural(p.streak, 'занятие', 'занятия', 'занятий')} подряд` : `посещаемость ${p.percent}%`}</span>`).join('')}</div>` : ''}
    <div class="table-wrap"><table class="t att-journal"><thead><tr><th>Ученик</th>${ms.map((m) => { const l = lessonName(m.lessonId); return `<th><a href="#/l/${m.lessonId}?g=${g.id}" title="${esc(l.full)}">${esc(dateLong(m.startedAt))}<br><span class="muted">${esc(l.head)}</span>${m.live ? '<br><span class="accent">● идёт сейчас</span>' : ''}</a></th>`; }).join('')}<th>За всё время</th></tr></thead>
      <tbody>${g.students.map((s) => { const p = att.perStudent['s:' + s.id]; return `<tr data-name="${esc(s.fullName.toLowerCase())}"><td><b>${esc(s.fullName)}</b><span class="muted small gp-sub">${MODE[s.mode].toLowerCase()}</span></td>${ms.map((m) => cell(m.cells['s:' + s.id], m.live, 's:' + s.id, m.lessonId)).join('')}<td>${p && p.percent !== null ? `<span class="pc ${pctClass(p.percent)}">${p.percent}%</span>` : '<span class="muted">—</span>'}${p && p.excused ? `<span class="muted small gp-sub">отпрашивался ${p.excused} ${plural(p.excused, 'раз', 'раза', 'раз')}</span>` : ''}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="note" style="margin-top:12px">Минуты онлайн — сколько урок был открыт у ученика: это показывает, что страница была открыта, а не что ученик слушал. «Частично» — урок был открыт меньше порога (настройка в «Базе»). «Отпросился» в процент посещаемости не идёт. Нажмите на дату — откроется урок для этой группы.</p>
  </section>`;
}

// ───────── Тесты: лучший результат теста урока и итоговых
function testsCard(g, j) {
  const rows = j.rows, pass = j.passPercent ?? 70;
  if (!j.columns.length) return `<section class="card"><h3>Уроки пройдены</h3><p class="note">Пока никто не проходил тесты уроков. Урок засчитывается пройденным, когда тест урока сдан не ниже ${pass}% — на занятии или потом самостоятельно.</p></section>`;
  const head = (c) => (c.exam ? `<a href="#/exams" class="accent">${esc(c.title)}</a>` : (() => { const l = lessonName(c.id); return `<a href="#/l/${c.id}?g=${g.id}" title="${esc(l.full)}">${esc(l.head)}</a>`; })());
  const tries = (v) => (v.tries > 1 ? `<span class="gp-tries">${v.tries} ${plural(v.tries, 'попытка', 'попытки', 'попыток')}</span>` : '');
  const cell = (r, c) => {
    const v = r.cells[c.id];
    if (!v) return `<td class="att-cell ${r.inRoster ? 'gp-gap' : 'none'}">${r.inRoster ? '<b>Не проходил</b>' : '—'}</td>`;
    if (c.exam) return `<td class="tq-cell ${pctClass(v.best)}">${v.best}%${tries(v)}</td>`;
    return `<td class="att-cell ${v.passed ? 'good' : 'bad'}"><b>${v.passed ? 'Пройден' : 'Не пройден'}</b><span>тест ${v.best}%</span>${tries(v)}</td>`;
  };
  return `<section class="card">
    <h3>Уроки пройдены <span class="muted small" style="font-weight:400">— тест урока сдан не ниже ${pass}%, на занятии или потом самостоятельно</span></h3>
    <div class="table-wrap"><table class="t tq-journal att-journal"><thead><tr><th>Ученик</th>${j.columns.map((c) => `<th>${head(c)}</th>`).join('')}<th>Итого</th></tr></thead>
      <tbody>${rows.map((r) => `<tr data-name="${esc(r.name.toLowerCase())}"><td><b>${esc(r.name)}</b>${r.inRoster ? '' : '<span class="muted small gp-sub" title="Проходил по ссылке группы, но его нет в списке — добавьте его в группу или проверьте ФИО">нет в списке группы</span>'}</td>${j.columns.map((c) => cell(r, c)).join('')}<td>${r.lessons ? `<span class="pc ${pctClass(Math.round((r.passed / r.lessons) * 100))}">${r.passed} из ${r.lessons}</span>` : '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table></div>
    <p class="note" style="margin-top:12px">«Присутствовал» и «прошёл урок» — разные вещи: можно быть на занятии и не пройти урок, а можно пропустить занятие и пройти урок самостоятельно по ссылке группы. Порог — в «Базе». Итоговые тесты — в процентах.</p>
  </section>`;
}
