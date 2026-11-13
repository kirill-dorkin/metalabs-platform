// Кабинет · группы: список учеников группы и её журнал (тесты уроков и итоговые тесты).
// Адреса: #/groups (все группы + новая), #/groups/<id> (журнал, правка списка, архив).
import { $, $$, api, esc, toast, confirmDialog, pctClass, store } from '/app/core.js';

const app = $('#app');
const short = (title) => title.replace(/^(\S+ #\d+)\..*$/, '$1');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const fail = (e) => { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; };

export async function route([id]) {
  if (id) return renderGroup(id);
  return renderList();
}

const rosterHint = 'Фамилия и имя (можно с отчеством), по одному в строке. Ученики выбирают себя из этого списка в тесте после урока.';

async function renderList() {
  let groups, archived;
  try { [groups, archived] = await Promise.all([api('/api/teacher/groups'), api('/api/teacher/groups?archived=1')]); } catch (e) { return fail(e); }
  archived = archived.filter((g) => g.archived);
  const showArch = location.hash.includes('archived');
  const list = showArch ? archived : groups;
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><span class="eyebrow">Группы</span><h1 class="title" style="font-size:40px">${showArch ? 'Архив групп' : 'Группы'}</h1>
      <p class="note" style="margin-top:8px;max-width:640px">У каждой группы своя ссылка на урок, свои результаты тестов и журнал. Ученики выбирают себя из списка — без опечаток в именах.</p></div>
      ${archived.length ? `<a class="text-btn" href="${showArch ? '#/groups' : '#/groups?archived'}">${showArch ? '← Действующие группы' : `Архив (${archived.length})`}</a>` : ''}</section>
    <div class="gp-grid">
      ${list.map((g) => `<a class="card gp-card" href="#/groups/${g.id}"><span class="eyebrow" style="margin:0">${g.count} ${plural(g.count, 'ученик', 'ученика', 'учеников')}</span><h2>${esc(g.title)}</h2><span class="muted small">Журнал и список учеников →</span></a>`).join('')}
      ${showArch ? '' : `<form class="card gp-new stack" id="newGroup" novalidate>
        <span class="eyebrow" style="margin:0">Новая группа</span>
        <label class="field"><span>Название</span><input class="input" name="title" maxlength="60" placeholder="FS-16" required></label>
        <label class="field"><span>Ученики</span><textarea class="input" name="roster" rows="6" placeholder="Асанова Алина&#10;Иванов Пётр"></textarea><small>${rosterHint} Можно заполнить позже.</small></label>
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
      const g = await api('/api/teacher/groups', { method: 'POST', body: { title: f.title.value, roster: f.roster.value } });
      location.hash = '#/groups/' + g.id;
    } catch (err) {
      $('#ngErr').textContent = err.message; $('#ngErr').classList.remove('hidden');
      if (err.field && f[err.field]) f[err.field].classList.add('invalid');
    }
  });
  $$('#newGroup .input').forEach((i) => i.addEventListener('input', () => i.classList.remove('invalid')));
}

async function renderGroup(id) {
  let g, j, att;
  try { ({ group: g, journal: j, attendance: att } = await api('/api/teacher/groups/' + id)); } catch (e) { return fail(e); }
  const attHtml = attendanceCard(g, att);
  const inRoster = j.rows.filter((r) => r.inRoster);
  const others = j.rows.filter((r) => !r.inRoster);
  const lessonCols = j.columns.filter((c) => !c.exam);
  const row = (r) => `<tr data-name="${esc(r.name.toLowerCase())}"><td><b>${esc(r.name)}</b>${r.inRoster ? '' : ' <span class="pill" title="Проходил по ссылке группы, но его нет в списке — добавьте или проверьте имя">не в списке</span>'}</td>
    ${j.columns.map((c) => { const v = r.cells[c.id]; return `<td class="tq-cell ${v ? pctClass(v.best) : r.inRoster ? 'gp-gap' : 'none'}" title="${esc(c.title)}">${v ? v.best + (v.tries > 1 ? `<sup title="попыток">×${v.tries}</sup>` : '') : '—'}</td>`; }).join('')}
    <td>${r.avg === null || r.avg === undefined ? '<span class="muted">—</span>' : `<span class="pc ${pctClass(r.avg)}">${r.avg}%</span>`}</td></tr>`;
  const editHtml = `    <details class="card lp-more" id="edit"${g.count ? '' : ' open'}><summary><b>Список учеников и название</b></summary>
      <form class="stack" id="editForm" novalidate style="margin-top:14px">
        <label class="field"><span>Название</span><input class="input" name="title" maxlength="60" value="${esc(g.title)}"></label>
        <label class="field"><span>Ученики · ${g.count}</span><textarea class="input" name="roster" rows="${Math.min(18, Math.max(6, g.count + 2))}">${esc(g.roster.join('\n'))}</textarea><small>${rosterHint} Если убрать ученика из списка, его результаты не удалятся.</small></label>
        <div class="error hidden" id="edErr"></div>
        <div class="actions"><button class="action">Сохранить</button><button type="button" class="action ghost" id="arch">${g.archived ? 'Вернуть из архива' : 'В архив'}</button></div>
      </form></details>
`;
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><a class="text-btn" href="#/groups">← Все группы</a>
      <span class="eyebrow" style="margin:16px 0 6px">${g.archived ? 'В архиве · ' : ''}${g.count} ${plural(g.count, 'ученик', 'ученика', 'учеников')} · ${lessonCols.length} ${plural(lessonCols.length, 'урок', 'урока', 'уроков')} с результатами</span>
      <h1 class="title" style="font-size:40px">${esc(g.title)}</h1></div>
      <div class="actions"><input class="input" id="find" placeholder="Поиск по фамилии" style="min-width:200px"><a class="action secondary" href="/api/teacher/groups/${g.id}/journal.csv">Скачать CSV</a><a class="action secondary" href="#/exams" id="toExam">Итоговый тест группы</a></div></section>
    ${g.count ? '' : editHtml}
    ${attHtml}
    <section class="card">
      <h3>Тесты <span class="muted small" style="font-weight:400">— лучший результат теста урока и итоговых; пустая клетка с рамкой — ученик из списка не проходил</span></h3>
      ${j.columns.length || j.rows.length ? `<div class="table-wrap"><table class="t tq-table tq-journal"><thead><tr><th>Ученик</th>${j.columns.map((c) => `<th><a href="${c.exam ? '#/exams' : '#/l/' + c.id + '?g=' + g.id}" title="${esc(c.title)}"${c.exam ? ' class="accent"' : ''}>${esc(c.exam ? c.title.replace('Итоговый тест блока', 'Итог блока') : short(c.title))}</a></th>`).join('')}<th>Среднее</th></tr></thead>
        <tbody>${inRoster.map(row).join('')}${others.map(row).join('')}</tbody></table></div>
        <p class="note" style="margin-top:12px">Зелёный — 80% и выше, жёлтый — 60–79%, красный — ниже 60%, ×N — сколько раз проходил. Нажмите на урок — откроется его страница для этой группы.</p>`
        : '<p class="note">Пока нет результатов. Откройте урок, выберите эту группу и вставьте ссылку урока в CRM.</p>'}
    </section>
    ${g.count ? editHtml : ''}
  </main>`;
  $('#find').addEventListener('input', (e) => {
    const v = e.target.value.trim().toLowerCase();
    $$('tr[data-name]').forEach((tr) => tr.classList.toggle('hidden', !!v && !tr.dataset.name.includes(v)));
  });
  $('#toExam').addEventListener('click', () => store.set('mle_group', g.id));
  $('#editForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await api('/api/teacher/groups/' + g.id, { method: 'PATCH', body: { title: f.title.value, roster: f.roster.value } });
      toast('Сохранено');
      renderGroup(g.id);
    } catch (err) { $('#edErr').textContent = err.message; $('#edErr').classList.remove('hidden'); }
  });
  $('#arch').addEventListener('click', async () => {
    if (!g.archived && !(await confirmDialog({ title: 'Убрать группу в архив?', text: '<p class="note">Группа пропадёт из выбора на страницах уроков. Результаты и журнал сохранятся, группу можно вернуть.</p>', ok: 'В архив' }))) return;
    await api('/api/teacher/groups/' + g.id, { method: 'PATCH', body: { archived: !g.archived } });
    location.hash = '#/groups';
  });
}

// ───────── Посещаемость группы: занятия по датам (сами, по ссылкам уроков группы), процент и сигналы о пропусках
const keyOf = (n) => n.split(' ').slice(0, 2).join(' ').toLowerCase().replace(/ё/g, 'е');
function lessonShort(id) {
  const [tid, nn] = String(id).split('/');
  const t = (window.COURSE?.tracks || []).find((x) => x.id === tid);
  return (t ? t.prefix || t.short || t.name : tid) + ' #' + Number(nn);
}
const CELL = {
  present: (c) => (c.place === 'class' ? ['К', 'good', 'в классе'] : ['О', 'good', `онлайн, ${c.minutes} мин`]),
  partial: (c) => ['½', 'mid', `онлайн частично, ${c.minutes} мин`],
  excused: (c) => ['У', 'gap', 'отпросился' + (c.reason ? ': ' + c.reason : '')],
  absent: () => ['Н', 'bad', 'не был'],
};

function attendanceCard(g, att) {
  if (!att || !att.meetings.length) {
    return `<section class="card"><h3>Посещаемость</h3><p class="note">Ведётся сама. На странице урока выберите эту группу и нажмите «Вести урок» — занятие запишется. Ученики по ссылке группы один раз нажимают на себя в списке; дальше платформа видит, кто в классе (та же сеть, что ваш компьютер), кто онлайн и сколько минут, кто опоздал. Кто не может прийти — заранее нажимает «Не смогу быть» по той же ссылке.</p></section>`;
  }
  const names = g.roster.map((n) => n.split(' ').slice(0, 2).join(' '));
  const ms = att.meetings.slice(-16); // последние 16 занятий
  const signals = names.map((n) => ({ n, p: att.perStudent[keyOf(n)] })).filter(({ p }) => p && (p.streak >= 2 || (p.percent !== null && p.percent < 70 && p.present + p.partial + p.absent >= 3)));
  const cell = (c, live) => {
    if (!c) return '<td class="tq-cell none">—</td>';
    if (live && c.status === 'absent') return '<td class="tq-cell none" title="занятие идёт — ещё не пришёл">…</td>';
    const [t, cls, title] = CELL[c.status](c);
    return `<td class="tq-cell ${cls === 'gap' ? 'att-ex' : cls}" title="${esc(title + (c.late ? ' · опоздал' : ''))}">${t}${c.status === 'present' && c.place === 'online' ? `<small>${c.minutes}</small>` : ''}${c.status === 'partial' ? `<small>${c.minutes}</small>` : ''}${c.late ? '<sup title="опоздал">оп</sup>' : ''}</td>`;
  };
  return `<section class="card">
    <h3>Посещаемость <span class="muted small" style="font-weight:400">— сама, по ссылкам уроков группы · ${att.meetings.length} ${plural(att.meetings.length, 'занятие', 'занятия', 'занятий')}</span></h3>
    ${signals.length ? `<div class="att-signals">${signals.map(({ n, p }) => `<span class="pill red">${esc(n)} — ${p.streak >= 2 ? `пропустил ${p.streak} подряд` : `посещаемость ${p.percent}%`}</span>`).join('')}</div>` : ''}
    <div class="table-wrap"><table class="t tq-table tq-journal att-journal"><thead><tr><th>Ученик</th>${ms.map((m) => `<th><a href="#/l/${m.lessonId}?g=${g.id}" title="${esc(lessonShort(m.lessonId))}">${esc(new Date(m.startedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }))}<br><span class="muted">${esc(lessonShort(m.lessonId))}</span>${m.live ? '<br><span class="accent">● идёт</span>' : ''}</a></th>`).join('')}<th>Посещаемость</th></tr></thead>
      <tbody>${names.map((n) => { const k = keyOf(n), p = att.perStudent[k]; return `<tr data-name="${esc(n.toLowerCase())}"><td><b>${esc(n)}</b></td>${ms.map((m) => cell(m.cells[k], m.live)).join('')}<td>${p && p.percent !== null ? `<span class="pc ${pctClass(p.percent)}">${p.percent}%</span>` : '<span class="muted">—</span>'}${p && p.excused ? ` <span class="muted small">· отпр. ${p.excused}</span>` : ''}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="note" style="margin-top:12px">К — в классе · О — онлайн (минуты) · ½ — онлайн частично, меньше 75% урока · У — отпросился (в процент не идёт) · Н — не был · «оп» — опоздал больше чем на 10 минут. Нажмите на дату — откроется урок.</p>
  </section>`;
}
