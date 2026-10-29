// Кабинет преподавателя: тесты, разбор группы, журнал, группы, вопросы.
import { $, $$, api, esc, rich, codeBlock, toast, confirmDialog, pctClass } from './common.js';

const app = $('#app');
let lessons = [];
let groups = [];
let refresh = null;

const TRACKS = { js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS' };
const pct = (v) => (v === null || v === undefined ? '—' : v + '%');
const cell = (v) => (v === null || v === undefined ? '<span class="muted">—</span>' : `<span class="pc ${pctClass(v)}">${v}%</span>`);
const dateOf = (ms) => new Date(ms).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

function lessonOptions(selected) {
  const byTrack = {};
  for (const l of lessons) (byTrack[l.track] ||= []).push(l);
  return Object.entries(byTrack).map(([t, ls]) => `<optgroup label="${esc(TRACKS[t] || t)}">${ls.map((l) => `<option value="${l.id}" ${l.id === selected ? 'selected' : ''}>${esc(l.title)} · ${l.count} вопр.</option>`).join('')}</optgroup>`).join('');
}
const groupOptions = (selected) => groups.map((g) => `<option value="${g.id}" ${g.id === selected ? 'selected' : ''}>${esc(g.name)} · ${g.size} уч.</option>`).join('');

// ───────── Вход
async function start() {
  const me = await api('/api/teacher/me');
  if (!me.teacher) return renderLogin(me);
  $('#hdr').classList.remove('hidden');
  [lessons, groups] = await Promise.all([api('/api/teacher/lessons'), api('/api/teacher/groups')]);
  window.addEventListener('hashchange', route);
  route();
}

function renderLogin(me) {
  app.innerHTML = `<div class="login-page"><form class="paper" id="login" style="max-width:420px;margin:12vh auto">
    <div class="tiny"><span>КАБИНЕТ</span><span>ПРЕПОДАВАТЕЛЬ</span></div>
    <h2>Тесты уроков</h2>
    <label class="field" style="margin-top:16px"><span>Пароль</span><input class="input" type="password" id="pw" autocomplete="current-password" required></label>
    ${me.defaultPassword && !me.deployed ? '<p class="sub" style="margin-top:10px">Локально пароль по умолчанию: <b>teacher</b></p>' : ''}
    <div class="error hidden" id="lerr" style="margin-top:12px"></div>
    <button class="action big" style="margin-top:16px">Войти</button>
  </form></div>`;
  $('#pw').focus();
  $('#login').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/teacher/login', { method: 'POST', body: { password: $('#pw').value } });
      location.reload();
    } catch (err) {
      $('#lerr').textContent = err.message;
      $('#lerr').classList.remove('hidden');
    }
  };
}

$('#logout').onclick = async () => { await api('/api/teacher/logout', { method: 'POST' }); location.reload(); };

function route() {
  clearInterval(refresh);
  const [, page, id] = (location.hash || '#/').slice(1).split('/');
  $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === (page || 'home') || (page === 's' && a.dataset.nav === 'home')));
  if (page === 's' && id) return renderSession(id);
  if (page === 'journal') return renderJournal(id);
  if (page === 'groups') return renderGroups();
  if (page === 'bank') return renderBank(id ? decodeURIComponent(id) : '');
  return renderHome();
}

// ───────── Тесты
async function renderHome() {
  const sessions = await api('/api/teacher/sessions');
  const last = sessions[0];
  app.innerHTML = `<main class="tq-page">
    <section class="card">
      <span class="eyebrow">Новый тест</span>
      ${groups.length ? `<form id="create" class="tq-create">
        <label class="field"><span>Группа</span><select class="input" id="cg">${groupOptions(last?.groupId)}</select></label>
        <label class="field"><span>Урок</span><select class="input" id="cl">${lessonOptions(last?.lessonId)}</select></label>
        <label class="field tq-min"><span>Минут</span><input class="input" id="cm" type="number" min="3" max="60" value="10"></label>
        <button class="action big">Создать и получить код</button>
      </form>` : '<p class="note">Сначала добавьте группу и список учеников — вкладка <a href="#/groups">Группы</a>.</p>'}
    </section>
    <section>
      <div class="section-head"><h2>Проведённые тесты</h2></div>
      ${sessions.length ? `<div class="table-wrap"><table class="t tq-table"><thead><tr><th>Урок</th><th>Группа</th><th>Когда</th><th>Статус</th><th>Прошли</th><th>Средний</th></tr></thead><tbody>
        ${sessions.map((s) => `<tr data-href="#/s/${s.id}"><td><b>${esc(s.title)}</b></td><td>${esc(s.group || '—')}</td><td class="mono small">${dateOf(s.createdAt)}</td><td>${statusPill(s.status)}</td><td>${s.finished} / ${s.joined}</td><td>${cell(s.avg)}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="note">Тестов пока не было.</p>'}
    </section>
  </main>`;
  bindRows();
  $('#create')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const s = await api('/api/teacher/sessions', { method: 'POST', body: { groupId: $('#cg').value, lessonId: $('#cl').value, durationMin: Number($('#cm').value) } });
      location.hash = '#/s/' + s.id;
      showProjector(s);
    } catch (err) { toast(err.message); }
  });
}

const statusPill = (s) => (s === 'open' ? '<span class="pill lime">● вход открыт</span>' : s === 'closed' ? '<span class="pill orange">вход закрыт</span>' : '<span class="pill">завершён</span>');
const bindRows = () => $$('tr[data-href]').forEach((tr) => tr.addEventListener('click', () => { location.hash = tr.dataset.href; }));

function showProjector(s, counts = '') {
  const wrap = document.createElement('div');
  wrap.className = 'tq-projector';
  wrap.innerHTML = `<div><span class="eyebrow">${esc(s.title)}</span>
    <p class="tq-site">Откройте <b>${esc(location.host)}</b> и введите код</p>
    <div class="tq-code">${esc(s.code)}</div>
    <p class="tq-live" id="pjLive">${counts}</p>
    <button class="action secondary" id="pjClose">Закрыть (Esc)</button></div>`;
  document.body.append(wrap);
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  $('#pjClose').onclick = close;
}

// ───────── Один тест: кто прошёл и что проседает
async function renderSession(id) {
  let d;
  try { d = await api('/api/teacher/sessions/' + id); } catch (e) { app.innerHTML = `<main class="tq-page"><p class="error">${esc(e.message)}</p></main>`; return; }
  const s = d.session;
  const done = d.students.filter((x) => x.status === 'done');
  const active = d.students.filter((x) => x.status === 'active');
  const miscon = done.reduce((sum, x) => sum + (x.counts?.miscon || 0), 0);
  const live = `вошли ${d.students.length} · проходят ${active.length} · завершили ${done.length}`;
  const pj = $('#pjLive');
  if (pj) pj.textContent = live;

  const students = [...d.students].sort((a, b) => (a.status === b.status ? (a.percent ?? 999) - (b.percent ?? 999) : a.status === 'active' ? -1 : 1));
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head">
      <div><span class="eyebrow">${esc(s.group || '')} · ${dateOf(s.createdAt)}</span><h1 class="title" style="font-size:34px">${esc(s.title)}</h1></div>
      <div class="actions">
        <button class="action secondary" id="pj">На экран: ${esc(s.code)}</button>
        ${s.status === 'open' ? '<button class="action secondary" data-st="closed">Закрыть вход</button>' : s.status === 'closed' ? '<button class="action secondary" data-st="open">Открыть вход</button>' : ''}
        ${s.status !== 'finished' ? '<button class="action" data-st="finished">Завершить у всех</button>' : ''}
        <button class="action danger" id="del">Удалить</button>
      </div>
    </section>
    <section class="kpis">
      <div class="kpi"><b>${done.length}</b><span>завершили</span></div>
      <div class="kpi"><b>${active.length}</b><span>проходят сейчас</span></div>
      <div class="kpi"><b>${pct(d.avg)}</b><span>средний результат</span></div>
      <div class="kpi"><b class="${miscon ? 'tq-red' : ''}">${miscon}</b><span>уверенных ошибок</span></div>
      <div class="kpi"><b>${d.missing.length}</b><span>из списка не заходили</span></div>
    </section>

    <section class="card">
      <h3>Что проседает у группы</h3>
      ${d.skills.filter((k) => k.n).length ? d.skills.filter((k) => k.n).map((k) => `<div class="tq-skill"><span>${esc(k.skill)}</span><div class="tq-bar"><i class="${pctClass(k.percent)}" style="width:${k.percent}%"></i></div><b>${k.percent}%</b>${k.miscon ? `<em>${k.miscon} уверенно ошиблись</em>` : '<em></em>'}${k.slide && d.lessonUrl ? `<a class="text-btn" href="${esc(d.lessonUrl)}#${k.slide}" target="_blank" rel="noopener">слайд ${k.slide}</a>` : '<span></span>'}</div>`).join('') : '<p class="note">Появится, когда кто-нибудь завершит тест.</p>'}
    </section>

    <section class="card">
      <h3>Ученики</h3>
      <div class="table-wrap"><table class="t tq-table"><thead><tr><th>Ученик</th><th>Статус</th><th>Результат</th><th title="знает · неуверенно · уверенно ошибся · не знал">Знает / неуверенно / <span class="tq-red">ошибся уверенно</span> / не знал</th><th>Что повторить</th></tr></thead><tbody>
      ${students.map((x) => `<tr><td><b>${esc(x.name)}</b>${x.inRoster ? '' : ' <span class="pill orange" title="Нет в списке группы">не из списка</span>'}</td>
        <td>${x.status === 'active' ? `<span class="pill lime">проходит · ${x.answered}/${x.total}</span>` : '<span class="pill">завершил</span>'}</td>
        <td>${x.status === 'done' ? cell(x.percent) : '—'}</td>
        <td class="mono">${x.counts ? `${x.counts.know} / ${x.counts.unsure} / <b class="${x.counts.miscon ? 'tq-red' : ''}">${x.counts.miscon}</b> / ${x.counts.gap}` : '—'}</td>
        <td class="small">${x.weak.map(esc).join(', ') || (x.status === 'done' ? '<span class="tq-green">всё верно</span>' : '')}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Пока никто не вошёл.</td></tr>'}
      </tbody></table></div>
      ${d.missing.length ? `<p class="note" style="margin-top:14px"><b>Не заходили:</b> ${d.missing.map(esc).join(', ')}</p>` : ''}
    </section>

    <section class="card">
      <h3>Вопросы</h3>
      ${d.questions.map((q, n) => {
        const p = q.n ? Math.round((q.right / q.n) * 100) : null;
        return `<article class="tq-q">
          <div class="tq-qhead"><span class="mono small">${n + 1}</span><h4>${rich(q.text)}</h4>${cell(p)}${q.miscon ? `<span class="pill red">${q.miscon} уверенно ошиблись</span>` : ''}</div>
          ${q.code ? codeBlock(q.code) : ''}
          <div class="tq-opts">${q.options.map((o, i) => {
            const share = q.n ? Math.round((q.picks[i] / q.n) * 100) : 0;
            return `<div class="tq-opt${q.correct.includes(i) ? ' right' : ''}"><span>${q.correct.includes(i) ? '✓' : ''}</span><span>${rich(o)}</span><div class="tq-bar sm"><i style="width:${share}%"></i></div><b>${q.picks[i]}</b></div>`;
          }).join('')}</div>
        </article>`;
      }).join('')}
    </section>
  </main>`;

  $('#pj').onclick = () => showProjector(s, live);
  $$('[data-st]').forEach((b) => b.addEventListener('click', async () => {
    if (b.dataset.st === 'finished' && active.length && !(await confirmDialog({ title: 'Завершить у всех?', text: `<p class="note">${active.length} ещё проходят. Их ответы будут засчитаны как есть.</p>`, ok: 'Завершить' }))) return;
    await api('/api/teacher/sessions/' + id + '/status', { method: 'POST', body: { status: b.dataset.st } });
    renderSession(id);
  }));
  $('#del').onclick = async () => {
    if (!(await confirmDialog({ title: 'Удалить тест?', text: '<p class="note">Результаты учеников по этому тесту пропадут и из журнала.</p>', ok: 'Удалить', danger: true }))) return;
    await api('/api/teacher/sessions/' + id, { method: 'DELETE' });
    location.hash = '#/';
  };
  if (s.status !== 'finished') refresh = setInterval(() => { if (!document.querySelector('.overlay')) renderSession(id); }, 4000);
}

// ───────── Журнал: ученики × уроки
async function renderJournal(groupId) {
  if (!groups.length) { app.innerHTML = '<main class="tq-page"><p class="note">Сначала добавьте группу — вкладка <a href="#/groups">Группы</a>.</p></main>'; return; }
  groupId ||= groups[0].id;
  const j = await api('/api/teacher/groups/' + groupId + '/journal');
  const rows = [...j.rows].sort((a, b) => (a.avg ?? -1) - (b.avg ?? -1));
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head">
      <div><span class="eyebrow">Журнал усвоения</span><h1 class="title" style="font-size:34px">Кто насколько усвоил</h1></div>
      <div class="actions"><select class="input" id="jg" style="min-width:240px">${groupOptions(groupId)}</select><a class="action secondary" href="/api/teacher/groups/${groupId}/journal.csv">Скачать CSV</a></div>
    </section>
    ${j.columns.length ? `<div class="table-wrap"><table class="t tq-table tq-journal"><thead><tr><th>Ученик</th>${j.columns.map((c) => `<th><a href="#/s/${c.id}" title="${esc(c.title)}">${esc(c.title.replace(/^(\S+ #\d+)\..*$/, '$1'))}</a></th>`).join('')}<th>Среднее</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td><b>${esc(r.name)}</b>${r.inRoster ? '' : ' <span class="pill orange">не из списка</span>'}${r.missed ? ` <span class="muted small">пропустил ${r.missed}</span>` : ''}</td>
        ${j.columns.map((c) => { const v = r.cells[c.id]; return `<td class="tq-cell ${v ? pctClass(v.percent) : 'none'}">${v ? v.percent + (v.miscon ? `<sup title="уверенных ошибок">${v.miscon}</sup>` : '') : '—'}</td>`; }).join('')}
        <td>${cell(r.avg)}</td></tr>`).join('')}
      <tr class="tq-foot"><td>Средний по группе</td>${j.columns.map((c) => `<td>${cell(c.avg)}</td>`).join('')}<td></td></tr>
    </tbody></table></div>
    <p class="note" style="margin-top:12px">Цвет: зелёный — 80% и выше, жёлтый — 60–79%, красный — ниже 60%. Маленькая цифра — сколько раз ученик ошибся, будучи уверенным: эти темы он считает понятными.</p>` : '<p class="note">У этой группы ещё не было тестов.</p>'}
  </main>`;
  $('#jg').onchange = () => { location.hash = '#/journal/' + $('#jg').value; };
}

// ───────── Группы
async function renderGroups() {
  groups = await api('/api/teacher/groups');
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><span class="eyebrow">Группы</span><h1 class="title" style="font-size:34px">Списки учеников</h1></div><button class="action" id="add">Добавить группу</button></section>
    <div class="tq-groups">${groups.map((g) => `<article class="card"><h3>${esc(g.name)}</h3><p class="note">${g.size} учеников</p><div class="actions" style="margin-top:14px"><button class="action secondary sm" data-edit="${g.id}">Изменить</button><a class="action ghost sm" href="#/journal/${g.id}">Журнал</a></div></article>`).join('') || '<p class="note">Групп пока нет.</p>'}</div>
  </main>`;
  $('#add').onclick = () => editGroup(null);
  $$('[data-edit]').forEach((b) => b.addEventListener('click', () => editGroup(groups.find((g) => g.id === b.dataset.edit))));
}

function editGroup(g) {
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<form class="dialog" style="max-width:560px">
    <h2>${g ? 'Группа' : 'Новая группа'}</h2>
    <label class="field" style="margin-top:14px"><span>Название</span><input class="input" id="gn" value="${esc(g?.name || '')}" placeholder="Группа 16 · JavaScript" required></label>
    <label class="field" style="margin-top:14px"><span>Ученики — «Фамилия Имя», по одному в строке</span><textarea class="input" id="gr" rows="10" placeholder="Иванова Айпери&#10;Токоев Нурлан">${esc(g?.roster || '')}</textarea><small>Ученики вводят фамилию и имя при входе — по ним результат попадает в журнал.</small></label>
    <div class="actions" style="margin-top:20px;justify-content:space-between">
      ${g ? '<button type="button" class="action danger" id="gdel">Удалить группу</button>' : '<span></span>'}
      <div class="actions"><button type="button" class="action secondary" id="gcancel">Отмена</button><button class="action">Сохранить</button></div>
    </div></form>`;
  document.body.append(wrap);
  $('#gn').focus();
  $('#gcancel').onclick = () => wrap.remove();
  wrap.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/teacher/groups' + (g ? '/' + g.id : ''), { method: g ? 'PUT' : 'POST', body: { name: $('#gn').value, roster: $('#gr').value } });
      wrap.remove();
      renderGroups();
    } catch (err) { toast(err.message); }
  };
  $('#gdel')?.addEventListener('click', async () => {
    if (!(await confirmDialog({ title: 'Удалить группу?', text: '<p class="note">Вместе с группой удалятся все её тесты и журнал.</p>', ok: 'Удалить', danger: true }))) return;
    await api('/api/teacher/groups/' + g.id, { method: 'DELETE' });
    wrap.remove();
    renderGroups();
  });
}

// ───────── Вопросы урока с ответами
async function renderBank(lessonId) {
  lessonId ||= lessons[0]?.id;
  if (!lessonId) { app.innerHTML = '<main class="tq-page"><p class="note">Банк вопросов пуст.</p></main>'; return; }
  const b = await api('/api/teacher/lessons/' + lessonId);
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><span class="eyebrow">Вопросы с ответами</span><h1 class="title" style="font-size:34px">${esc(b.title)}</h1></div>
      <select class="input" id="bl" style="min-width:320px">${lessonOptions(lessonId)}</select></section>
    ${b.questions.map((q, n) => `<article class="card tq-q">
      <div class="tq-qhead"><span class="mono small">${n + 1}</span><h4>${rich(q.text)}</h4><span class="pill purple">${esc(q.skill)}</span>${q.slideUrl ? `<a class="text-btn" href="${esc(q.slideUrl)}" target="_blank" rel="noopener">слайд ${q.slide}</a>` : ''}</div>
      ${q.code ? codeBlock(q.code) : ''}
      <div class="tq-opts">${q.options.map((o, i) => `<div class="tq-opt${q.correct.includes(i) ? ' right' : ''}"><span>${q.correct.includes(i) ? '✓' : ''}</span><span>${rich(o)}</span></div>`).join('')}</div>
      ${q.explain ? `<p class="qz-explain">${rich(q.explain)}</p>` : ''}
    </article>`).join('')}
  </main>`;
  $('#bl').onchange = () => { location.hash = '#/bank/' + encodeURIComponent($('#bl').value); };
}

start();
