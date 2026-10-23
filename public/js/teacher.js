import { $, $$, api, esc, codeBlock, toast, confirmDialog, pctClass, gradeOf, fmtTime, fmtLeft } from './common.js';

const app = $('#app');
const hdr = $('#hdr');
let refreshTimer = null;
let serverOffset = 0;

const STATUS = {
  ready: ['Вошёл, не начал', 'mid'],
  in_progress: ['Проходит', 'accent'],
  submitted: ['Завершил', 'good'],
};
const REASON = { student: 'сам', timeout: 'по времени', teacher: 'преподаватель', not_started: 'не начинал' };
const LEVEL_SHORT = { 1: 'База', 2: 'Чтение кода', 3: 'Анализ', 4: 'Практика' };
const TYPE_NAME = { single: 'один ответ', multi: 'несколько ответов', text: 'ввод ответа', order: 'порядок', match: 'соответствие', code: 'код' };

const pctBadge = (p) => (p === null || p === undefined ? '—' : `<span class="badge ${pctClass(p)}">${p}%</span>`);
const barHtml = (p, cls) => `<div class="bar"><div class="bg-${cls || pctClass(p)}" style="width:${Math.max(0, Math.min(100, p))}%"></div></div>`;
const GRADE_CLS = { 5: 'good', 4: 'accent', 3: 'mid', 2: 'bad' };

function stopRefresh() { clearInterval(refreshTimer); refreshTimer = null; }

async function guard() {
  const me = await api('/api/teacher/me');
  if (!me.teacher) { renderLogin(me); return null; }
  hdr.classList.remove('hidden');
  return me;
}

$('#logout').onclick = async () => { await api('/api/teacher/logout', { method: 'POST' }); location.hash = '#/'; route(); };

// ───────────────────────── Вход
function renderLogin(me) {
  hdr.classList.add('hidden');
  app.innerHTML = `<main class="landing"><form class="card stack" id="loginForm">
    <div class="brand"><span class="brand-mark">&lt;/&gt;</span> Кабинет учителя</div>
    <h1>Вход для преподавателя</h1>
    ${me.defaultPassword && !me.deployed ? '<div class="alert warn">Пароль по умолчанию — <b>teacher</b>. Перед реальным тестом задайте свой в переменной TEACHER_PASSWORD.</div>' : ''}
    <label class="field"><span>Пароль</span><input class="input" type="password" id="pw" autocomplete="current-password" required></label>
    <div class="alert error hidden" id="err"></div>
    <button class="btn primary big">Войти</button>
    <p class="small muted" style="text-align:center;margin:0"><a href="/">Страница входа для учеников</a></p>
  </form></main>`;
  $('#pw').focus();
  $('#loginForm').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/teacher/login', { method: 'POST', body: { password: $('#pw').value } });
      route();
    } catch (ex) { $('#err').textContent = ex.message; $('#err').classList.remove('hidden'); }
  };
}

// ───────────────────────── Главная: список тестирований
async function renderHome() {
  const { sessions, bank } = await api('/api/teacher/sessions');
  app.innerHTML = `<main class="t-main stack">
    <div class="t-grid">
      <form class="card stack" id="createForm">
        <h2>Новое тестирование</h2>
        <p class="muted small">Создайте тестирование для группы — появится код из 6 цифр. Ученики вводят его на главной странице вместе со своим ФИО.</p>
        <label class="field"><span>Название (группа, дата)</span><input class="input" name="title" placeholder="Например: FS-16 · итоговый тест · 15 урок" required></label>
        <label class="field"><span>Длительность, минут</span><input class="input" name="durationMin" type="number" min="10" max="240" value="120"></label>
        <label class="field"><span>Список группы — ФИО как в паспорте, по одному в строке</span>
          <textarea class="input" name="roster" rows="6" placeholder="Асанова Алина Бакытовна&#10;Иванов Пётр Сергеевич"></textarea>
          <small>Кто из списка не пройдёт тест, попадёт в отчёт как «не сдавал». Список можно заполнить и позже.</small></label>
        <button class="btn primary">Создать и получить код</button>
      </form>
      <div class="card stack">
        <h2>Что в тесте</h2>
        <div class="kpis">
          <div class="kpi"><span>Вопросов</span><b>${bank.questions}</b></div>
          <div class="kpi"><span>Практика с кодом</span><b>${bank.practice}</b></div>
          <div class="kpi"><span>Баллов</span><b>${bank.points}</b></div>
          <div class="kpi"><span>Оценка времени</span><b>~${bank.minutes} мин</b></div>
        </div>
        <p class="small muted">Порядок: от простого к сложному — ${bank.perLevel[1]} базовых вопросов, ${bank.perLevel[2]} на чтение кода, ${bank.perLevel[3]} на анализ и ошибки, ${bank.perLevel[4]} практических заданий. Все уроки 1–14. В резерве ещё ${bank.reserve} вопросов.</p>
        <div><a class="btn" href="#/bank">Посмотреть все вопросы и ответы</a></div>
      </div>
    </div>
    <h2 style="margin-top:12px">Тестирования</h2>
    ${sessions.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Название</th><th>Код</th><th>Статус</th><th>Учеников</th><th>Завершили</th><th>Сейчас проходят</th><th>Создано</th></tr></thead><tbody>
      ${sessions.map((s) => `<tr class="clickable" data-id="${s.id}"><td><b>${esc(s.title)}</b></td><td class="mono">${s.code}</td>
        <td>${s.status === 'open' ? '<span class="badge good">вход открыт</span>' : '<span class="badge">вход закрыт</span>'}</td>
        <td class="num">${s.attempts}${s.roster.length ? ` / ${s.roster.length}` : ''}</td><td class="num">${s.finished}</td><td class="num">${s.active}</td><td>${fmtTime(s.createdAt)}</td></tr>`).join('')}
    </tbody></table></div>` : '<div class="card empty-state">Пока нет тестирований — создайте первое.</div>'}
  </main>`;
  $('#createForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      const s = await api('/api/teacher/sessions', { method: 'POST', body: Object.fromEntries(f) });
      location.hash = `#/s/${s.id}`;
    } catch (ex) { toast(ex.message); }
  };
  app.querySelector('tbody')?.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]');
    if (tr) location.hash = `#/s/${tr.dataset.id}`;
  });
}

// ───────────────────────── Тестирование
let sessionTab = 'monitor';

async function renderSession(id) {
  const data = await api(`/api/teacher/sessions/${id}`);
  serverOffset = data.serverNow - Date.now();
  const s = data.session;
  const link = `${location.origin}/?code=${s.code}`;
  app.innerHTML = `<main class="t-main">
    <div class="row"><a href="#/" class="btn ghost sm">← Все тестирования</a></div>
    <div class="row" style="margin:12px 0 16px">
      <h1 style="margin:0">${esc(s.title)}</h1>
      ${s.status === 'open' ? '<span class="badge good">вход открыт</span>' : '<span class="badge">вход закрыт</span>'}
      <span class="badge">${s.durationMin} мин</span>
    </div>
    <div class="card">
      <div class="code-panel">
        <div><div class="small muted">Код для учеников</div><div class="big-code">${s.code}</div></div>
        <div class="stack" style="min-width:220px;flex:1">
          <div class="small muted">Ученики открывают <b class="mono">${esc(location.host)}</b> и вводят код + ФИО. Прямая ссылка: <span class="mono">${esc(link)}</span></div>
          <div class="row">
            <button class="btn" id="projector">Показать код на экран</button>
            <button class="btn" id="copyLink">Скопировать ссылку</button>
            ${s.status === 'open' ? '<button class="btn" id="closeEntry">Закрыть вход</button>' : '<button class="btn" id="openEntry">Открыть вход</button>'}
            <button class="btn danger" id="finishAll">Завершить у всех</button>
          </div>
        </div>
        <div class="stack" style="min-width:220px">
          <a class="btn primary big" href="/api/teacher/sessions/${s.id}/report.pdf" id="pdfBtn">⬇ Отчёт для руководства (PDF)</a>
          <a class="btn" href="/api/teacher/sessions/${s.id}/export.csv">⬇ Все данные (Excel / CSV)</a>
        </div>
      </div>
    </div>
    <div class="tabs" role="tablist">
      ${[['monitor', 'Мониторинг'], ['analytics', 'Аналитика'], ['roster', `Список группы${s.roster.length ? ` (${s.roster.length})` : ''}`], ['settings', 'Настройки']].map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${sessionTab === k}">${t}</button>`).join('')}
    </div>
    <div id="tabHost"></div>
  </main>`;

  $('#projector').onclick = () => showProjector(s.code);
  $('#copyLink').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('Ссылка скопирована'); } catch { toast(link, 8000); } };
  $('#closeEntry')?.addEventListener('click', async () => { await api(`/api/teacher/sessions/${s.id}`, { method: 'PATCH', body: { status: 'closed' } }); toast('Новые ученики больше не смогут войти. Начатые попытки продолжаются до конца таймера.'); renderSession(id); });
  $('#openEntry')?.addEventListener('click', async () => { await api(`/api/teacher/sessions/${s.id}`, { method: 'PATCH', body: { status: 'open' } }); renderSession(id); });
  $('#finishAll').onclick = async () => {
    const active = data.attempts.filter((a) => a.status !== 'submitted').length;
    if (!(await confirmDialog({ title: 'Завершить тест у всех?', text: `<p>Сейчас не завершено попыток: <b>${active}</b>. Их ответы будут засчитаны в том виде, в котором сохранены.</p>`, ok: 'Завершить у всех', danger: true }))) return;
    const r = await api(`/api/teacher/sessions/${s.id}/finish-all`, { method: 'POST' });
    toast(`Завершено попыток: ${r.finished}`);
    renderSession(id);
  };
  $$('[data-tab]').forEach((b) => { b.onclick = () => { sessionTab = b.dataset.tab; $$('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b))); renderTab(s, data); }; });
  renderTab(s, data);
}

function renderTab(s, data) {
  stopRefresh();
  const host = $('#tabHost');
  if (sessionTab === 'monitor') {
    renderMonitor(host, s, data);
    refreshTimer = setInterval(async () => {
      if (document.hidden || !location.hash.startsWith(`#/s/${s.id}`) || sessionTab !== 'monitor') return;
      try { const d = await api(`/api/teacher/sessions/${s.id}`); serverOffset = d.serverNow - Date.now(); renderMonitor(host, d.session, d); } catch (e) { if (e.status === 401) route(); }
    }, 4000);
  } else if (sessionTab === 'analytics') renderAnalytics(host, s);
  else if (sessionTab === 'roster') renderRoster(host, s);
  else renderSettings(host, s);
}

function renderMonitor(host, s, data) {
  const list = data.attempts;
  const now = Date.now() + serverOffset;
  const count = (st) => list.filter((a) => a.status === st).length;
  const rosterLeft = s.roster.length ? s.roster.filter((r) => !list.some((a) => a.rosterName === r)).length : null;
  host.innerHTML = `<div class="kpis">
      <div class="kpi"><span>Вошли</span><b>${list.length}</b></div>
      <div class="kpi"><span>Проходят сейчас</span><b>${count('in_progress')}</b></div>
      <div class="kpi"><span>Завершили</span><b>${count('submitted')}</b></div>
      <div class="kpi"><span>Вошли, но не начали</span><b>${count('ready')}</b></div>
      ${rosterLeft !== null ? `<div class="kpi"><span>Из списка ещё не вошли</span><b>${rosterLeft}</b></div>` : ''}
    </div>
    <p class="small muted" style="margin-top:10px">Обновляется автоматически каждые 4 секунды. Нажмите на ученика, чтобы увидеть ответы, продлить время или разрешить повторный вход.</p>
    ${list.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>ФИО</th><th>Статус</th><th>Ответов</th><th>Осталось</th><th>Уходы со вкладки</th><th>Вставки</th><th>Результат</th></tr></thead><tbody>
      ${list.map((a) => {
        const [st, cls] = STATUS[a.status] || [a.status, ''];
        const left = a.status === 'in_progress' ? a.deadlineAt - now : null;
        const online = a.lastSeen && now - a.lastSeen < 90_000;
        return `<tr class="clickable" data-id="${a.id}">
          <td><b>${esc(a.fullName)}</b>${s.roster.length && !a.rosterName ? ' <span class="badge bad" title="ФИО не найдено в списке группы">нет в списке</span>' : ''}${a.allowRelogin ? ' <span class="badge mid">разрешён вход</span>' : ''}</td>
          <td><span class="badge ${cls}">${st}</span>${a.status === 'submitted' ? ` <span class="small muted">${REASON[a.finishReason] || ''}</span>` : ''}${a.status === 'in_progress' ? ` <span class="small" title="${online ? 'на связи' : 'давно не было связи'}"><span class="dot" style="background:${online ? 'var(--good)' : 'var(--line-2)'}"></span></span>` : ''}</td>
          <td class="num">${a.answered} / ${a.total}</td>
          <td class="num mono">${left !== null ? fmtLeft(left) : '—'}</td>
          <td class="num ${a.blurCount >= 5 || a.blurMs >= 180000 ? 'c-bad' : ''}">${a.blurCount}${a.blurMs ? ` · ${Math.round(a.blurMs / 60000)} мин` : ''}</td>
          <td class="num ${a.pasteCount >= 3 ? 'c-bad' : ''}">${a.pasteCount}</td>
          <td>${a.status === 'submitted' ? `${pctBadge(a.percent)} <span class="small muted">${gradeOf(a.percent)}</span>` : '—'}</td></tr>`;
      }).join('')}</tbody></table></div>` : `<div class="card empty-state" style="margin-top:12px">Ещё никто не вошёл. Покажите ученикам код <b class="mono">${s.code}</b>.</div>`}`;
  host.querySelector('tbody')?.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]');
    if (tr) location.hash = `#/a/${tr.dataset.id}`;
  });
}

async function renderAnalytics(host, s) {
  host.innerHTML = '<p class="muted">Считаем…</p>';
  const st = await api(`/api/teacher/sessions/${s.id}/stats`);
  if (!st.finishedCount) { host.innerHTML = '<div class="card empty-state">Аналитика появится, когда хотя бы один ученик завершит тест.</div>'; return; }
  host.innerHTML = `<div class="stack">
    ${st.inProgressCount ? `<div class="alert warn">Ещё проходят тест: ${st.inProgressCount}. Цифры предварительные.</div>` : ''}
    <div class="kpis">
      <div class="kpi"><span>Прошли тест</span><b>${st.rosterCount ? `${st.finishedInRoster} / ${st.rosterCount}` : st.finishedCount}</b></div>
      <div class="kpi"><span>Средний балл</span><b>${st.average}%</b></div>
      <div class="kpi"><span>Медиана</span><b>${st.median}%</b></div>
      <div class="kpi"><span>Набрали ≥ 50%</span><b>${st.passed}</b></div>
      ${st.rosterCount ? `<div class="kpi"><span>Не сдавали</span><b>${st.absentCount}</b></div>` : ''}
      <div class="kpi"><span>Среднее время</span><b>${st.avgMinutes} мин</b></div>
    </div>
    <div class="card"><h3>Главные выводы</h3><ul>${st.conclusions.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      <p class="small muted" style="margin:0">Эти же выводы, графики и индивидуальные карточки попадут в PDF.</p></div>
    <div class="t-grid">
      <div class="card"><h3>Усвоение тем по урокам</h3>
        ${st.topicStats.map((t) => `<div class="bar-row" title="${esc(t.hint)}"><span>${t.lesson}. ${esc(t.title)}</span>${barHtml(t.percent)}<b class="num c-${pctClass(t.percent)}" style="text-align:right">${t.percent}%</b></div>`).join('')}
      </div>
      <div class="stack">
        <div class="card"><h3>По типам заданий</h3>
          ${st.levelStats.map((l) => `<div class="bar-row"><span>${esc(l.title)}</span>${barHtml(l.percent)}<b class="num c-${pctClass(l.percent)}" style="text-align:right">${l.percent}%</b></div>`).join('')}
        </div>
        <div class="card"><h3>Оценки</h3>
          ${st.distribution.map((g) => `<div class="bar-row"><span>${esc(g.label)}</span>${barHtml(st.finishedCount ? (g.count / st.finishedCount) * 100 : 0, GRADE_CLS[g.short])}<b class="num" style="text-align:right">${g.count}</b></div>`).join('')}
        </div>
      </div>
    </div>
    <div class="card"><h3>Самые сложные задания</h3>
      <div class="table-wrap"><table class="t"><thead><tr><th>Верно</th><th>Урок</th><th>Задание</th><th>Частая ошибка</th></tr></thead><tbody>
      ${st.questionStats.slice(0, 20).map((q) => `<tr><td>${pctBadge(q.rate)}</td><td class="num">${q.lesson}</td><td>${esc(q.text)}<div class="small muted">${LEVEL_SHORT[q.level]}${q.expected ? ` · верно: ${esc(q.expected)}` : ''}</div></td>
        <td class="small">${q.type === 'code' ? (q.checks || []).filter((c) => c.rate < 60).map((c) => `${esc(c.label)} — ${c.rate}%`).join('<br>') || '—' : q.commonWrong ? `${esc(q.commonWrong.answer)} <span class="muted">(${q.commonWrong.count})</span>` : '—'}</td></tr>`).join('')}
      </tbody></table></div></div>
    <div class="card"><h3>Ученики</h3>
      <div class="table-wrap"><table class="t"><thead><tr><th>ФИО</th><th>Балл</th><th>Оценка</th><th>Слабые темы</th><th>Время</th></tr></thead><tbody>
      ${st.students.map((x) => `<tr class="clickable" data-id="${x.id}"><td><b>${esc(x.fullName)}</b>${x.flags.length ? ` <span class="badge bad" title="${esc(x.flags.join(', '))}">внимание</span>` : ''}</td><td>${pctBadge(x.percent)}</td><td>${esc(x.grade.label)}</td>
        <td class="small">${x.weak.map((t) => `${t.lesson}. ${esc(t.title)} (${t.percent}%)`).join('<br>') || '—'}</td><td class="num">${x.minutes} мин</td></tr>`).join('')}
      </tbody></table></div></div>
  </div>`;
  host.querySelectorAll('tr[data-id]').forEach((tr) => { tr.onclick = () => { location.hash = `#/a/${tr.dataset.id}`; }; });
}

async function renderRoster(host, s) {
  const st = await api(`/api/teacher/sessions/${s.id}/stats`);
  host.innerHTML = `<div class="t-grid">
    <form class="card stack" id="rosterForm">
      <h3>Список группы</h3>
      <p class="small muted">ФИО как в паспорте, по одному в строке. Ученик автоматически привязывается к списку, если ввёл те же ФИО (регистр и «ё/е» не важны). Не прошедшие тест попадут в отчёт как «не сдавал».</p>
      <textarea class="input" name="roster" rows="14">${esc(s.roster.join('\n'))}</textarea>
      <button class="btn primary">Сохранить список</button>
    </form>
    <div class="stack">
      ${st.unmatched.length ? `<div class="card"><h3>Не найдены в списке (${st.unmatched.length})</h3>
        <p class="small muted">Скорее всего, опечатка в ФИО. Привяжите вручную — иначе ученик из списка будет считаться «не сдавал».</p>
        ${st.unmatched.map((u) => `<div class="row" style="padding:6px 0;border-bottom:1px dashed var(--line)"><b style="flex:1">${esc(u.fullName)}</b>
          <select class="input" style="width:auto;min-width:200px" data-link="${u.id}"><option value="">— привязать к… —</option>${s.roster.map((r) => `<option>${esc(r)}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
      <div class="card"><h3>Статус по списку</h3>
        ${s.roster.length ? `<div class="table-wrap"><table class="t"><tbody>${st.rosterRows.map((r) => `<tr><td>${esc(r.name)}</td><td>${
          r.status === 'finished' ? `${pctBadge(r.student.percent)} ${esc(r.student.grade.label)}` : r.status === 'in_progress' ? '<span class="badge accent">проходит</span>' : r.status === 'not_started' ? '<span class="badge mid">вошёл, не начал</span>' : '<span class="badge bad">не сдавал</span>'
        }</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Список не заполнен.</p>'}
      </div>
    </div></div>`;
  $('#rosterForm').onsubmit = async (e) => {
    e.preventDefault();
    await api(`/api/teacher/sessions/${s.id}`, { method: 'PATCH', body: { roster: new FormData(e.target).get('roster') } });
    toast('Список сохранён');
    renderSession(s.id);
  };
  $$('[data-link]').forEach((sel) => {
    sel.onchange = async () => {
      if (!sel.value) return;
      await api(`/api/teacher/attempts/${sel.dataset.link}/link`, { method: 'POST', body: { rosterName: sel.value } });
      toast('Привязано');
      renderTab(s, null);
    };
  });
}

function renderSettings(host, s) {
  host.innerHTML = `<div class="t-grid"><form class="card stack" id="setForm">
      <h3>Настройки</h3>
      <label class="field"><span>Название</span><input class="input" name="title" value="${esc(s.title)}"></label>
      <label class="field"><span>Длительность, минут</span><input class="input" type="number" name="durationMin" min="10" max="240" value="${s.durationMin}"><small>Действует для тех, кто ещё не нажал «Начать». Отдельному ученику время можно продлить в его карточке.</small></label>
      <button class="btn primary">Сохранить</button>
    </form>
    <div class="card stack"><h3>Удаление</h3><p class="small muted">Удалит тестирование и все ответы учеников без возможности восстановления. Сначала скачайте PDF и CSV.</p>
      <div><button class="btn danger" id="delSession">Удалить тестирование</button></div></div></div>`;
  $('#setForm').onsubmit = async (e) => {
    e.preventDefault();
    await api(`/api/teacher/sessions/${s.id}`, { method: 'PATCH', body: Object.fromEntries(new FormData(e.target)) });
    toast('Сохранено');
    renderSession(s.id);
  };
  $('#delSession').onclick = async () => {
    if (!(await confirmDialog({ title: 'Удалить тестирование?', text: `<p>«${esc(s.title)}» и все ответы учеников будут удалены навсегда.</p>`, ok: 'Удалить навсегда', danger: true }))) return;
    await api(`/api/teacher/sessions/${s.id}`, { method: 'DELETE' });
    location.hash = '#/';
  };
}

function showProjector(code) {
  const el = document.createElement('div');
  el.className = 'projector';
  el.innerHTML = `<div><div style="font-size:min(4vw,28px);opacity:.8">Откройте сайт и введите код</div>
    <div class="p-url">${esc(location.host)}</div>
    <div class="p-code" style="margin-top:3vh">${code}</div>
    <div style="margin-top:4vh;opacity:.6;font-size:16px">Нажмите в любом месте или Esc, чтобы закрыть</div></div>`;
  document.body.append(el);
  el.requestFullscreen?.().catch(() => {});
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  el.onclick = close;
  document.addEventListener('keydown', onKey);
}

// ───────────────────────── Попытка ученика
function answerText(item) {
  const g = item.grade;
  if (!g) return '';
  if (item.type === 'code') return '';
  return g.given || '—';
}

async function renderAttempt(id) {
  const d = await api(`/api/teacher/attempts/${id}`);
  const a = d.attempt;
  const r = d.result;
  const [st, cls] = STATUS[a.status] || [a.status, ''];
  const topics = Object.entries(r.byTopic || {});
  const itemsHtml = d.items.map((it) => {
    const g = it.grade || {};
    const status = g.status || 'empty';
    const ov = g.override;
    let body = '';
    if (it.type === 'code') {
      body = `<div class="small muted" style="margin-top:6px">Автопроверка: ${g.auto ?? g.points} из ${g.max}${ov ? ` · ручная оценка: <b>${ov.points}</b>${ov.comment ? ` — ${esc(ov.comment)}` : ''}` : ''}</div>
        <ul class="check-list">${(g.checks || []).map((c) => `<li class="${c.ok ? '' : 'no'}">${esc(c.label)}</li>`).join('')}</ul>
        ${(g.notes || []).length ? `<div class="alert warn small" style="margin-top:8px">${g.notes.map(esc).join('<br>')}</div>` : ''}
        <details style="margin-top:10px" ${it.answer ? 'open' : ''}><summary>Код ученика</summary>${it.answer ? codeBlock(it.answer, it.mode === 'css' ? 'css' : 'html') : '<p class="muted">Пусто</p>'}</details>
        ${it.givenHtml ? `<details style="margin-top:6px"><summary>Готовый HTML задания</summary>${codeBlock(it.givenHtml, 'html')}</details>` : ''}
        <details style="margin-top:6px"><summary>Эталонное решение</summary>${codeBlock(it.solution || '', it.mode === 'css' ? 'css' : 'html')}</details>`;
    } else {
      body = `${it.code ? `<div style="margin-top:8px">${codeBlock(it.code)}</div>` : ''}
        <dl class="ans-grid"><dt>Ответ ученика</dt><dd>${esc(answerText(it))}</dd><dt>Правильно</dt><dd>${esc(g.expected || '')}</dd></dl>
        ${ov ? `<div class="small muted">Автопроверка: ${g.auto} · ручная оценка: <b>${ov.points}</b>${ov.comment ? ` — ${esc(ov.comment)}` : ''}</div>` : ''}`;
    }
    return `<div class="item-review st-${status}">
      <div class="row"><b>${it.n}. ${esc(it.type === 'code' ? it.title : it.text)}</b><span class="spacer"></span>
        <span class="badge">${LEVEL_SHORT[it.level]} · ${TYPE_NAME[it.type]}</span>
        <span class="badge ${status === 'correct' ? 'good' : status === 'partial' ? 'mid' : status === 'wrong' ? 'bad' : ''}">${g.points ?? 0} / ${g.max ?? it.points}</span></div>
      <div class="small muted">${esc(it.topicTitle || '')}</div>
      ${body}
      ${a.status === 'submitted' ? `<form class="row ovr" data-item="${it.id}" style="margin-top:10px">
        <input class="input" style="width:90px;min-height:34px" name="points" inputmode="decimal" placeholder="баллы" value="${ov ? ov.points : ''}">
        <input class="input" style="flex:1;min-width:160px;min-height:34px" name="comment" placeholder="комментарий к ручной оценке" value="${esc(ov?.comment || '')}">
        <button class="btn sm">Изменить оценку</button>${ov ? '<button class="btn sm ghost" data-clear>Вернуть автооценку</button>' : ''}</form>` : ''}
    </div>`;
  }).join('');

  app.innerHTML = `<main class="t-main stack">
    <div class="row"><a href="javascript:history.back()" class="btn ghost sm">← Назад</a></div>
    <div class="card">
      <div class="row"><h1 style="margin:0">${esc(a.fullName)}</h1><span class="badge ${cls}">${st}</span>${a.status === 'submitted' ? `<span class="small muted">${REASON[a.finishReason] || ''}</span>` : ''}
        <span class="spacer"></span><div style="font-size:28px;font-weight:800" class="c-${pctClass(r.percent)}">${r.percent}%</div></div>
      <p class="muted small" style="margin-top:6px">${d.live ? 'Тест ещё идёт — оценка предварительная. ' : ''}Баллы: ${r.total} из ${r.max} · ${gradeOf(r.percent)} · ответов ${a.answered} из ${a.total} · начал ${fmtTime(a.startedAt)} · ${a.finishedAt ? `завершил ${fmtTime(a.finishedAt)}` : a.deadlineAt ? `дедлайн ${fmtTime(a.deadlineAt)}` : ''}
        · уходов со вкладки: ${a.blurCount} (${Math.round(a.blurMs / 60000)} мин) · вставок: ${a.pasteCount}${a.rosterName ? ` · в списке как «${esc(a.rosterName)}»` : ''}</p>
      <div class="row">
        ${a.status !== 'submitted' ? '<button class="btn" id="relogin">Разрешить вход с другого устройства</button>' : ''}
        ${a.status === 'in_progress' || (a.status === 'submitted' && a.finishReason === 'timeout') ? '<button class="btn" id="extend">Добавить 10 минут</button>' : ''}
        ${a.status !== 'submitted' ? '<button class="btn" id="finishOne">Завершить тест ученика</button>' : ''}
        <span class="spacer"></span>
        <button class="btn danger" id="delAttempt">Удалить попытку</button>
      </div>
    </div>
    <div class="t-grid">
      <div class="card"><h3>По урокам</h3>${topics.map(([tid, v]) => {
        const t = d.items.find((x) => x.topic === tid);
        return `<div class="bar-row"><span>${esc(t?.topicTitle || tid)}</span>${barHtml(v.percent)}<b class="num c-${pctClass(v.percent)}" style="text-align:right">${v.percent}%</b></div>`;
      }).join('')}</div>
      <div class="card"><h3>По типам заданий</h3>${Object.entries(r.byLevel || {}).map(([l, v]) => `<div class="bar-row"><span>${LEVEL_SHORT[l]}</span>${barHtml(v.percent)}<b class="num c-${pctClass(v.percent)}" style="text-align:right">${v.percent}%</b></div>`).join('')}
        <details style="margin-top:12px"><summary class="small">Журнал событий (${d.events.length})</summary><div class="small mono" style="max-height:240px;overflow:auto;margin-top:8px">${d.events.map((e) => `${fmtTime(e.t)} · ${esc(e.type)}${e.ms ? ` · ${Math.round(e.ms / 1000)} с` : ''}${e.length ? ` · ${e.length} симв.` : ''}${e.reason ? ` · ${esc(e.reason)}` : ''}`).join('<br>')}</div></details>
      </div>
    </div>
    <h2>Ответы</h2>
    <div>${itemsHtml}</div>
  </main>`;

  const act = async (action, body, msg) => { try { await api(`/api/teacher/attempts/${id}/${action}`, { method: 'POST', body: body || {} }); if (msg) toast(msg); renderAttempt(id); } catch (e) { toast(e.message); } };
  $('#relogin')?.addEventListener('click', () => act('allow-relogin', null, 'Ученик может войти ещё раз (на любом устройстве) по коду и тому же ФИО.'));
  $('#extend')?.addEventListener('click', () => act('extend', { minutes: 10 }, 'Добавлено 10 минут'));
  $('#finishOne')?.addEventListener('click', async () => { if (await confirmDialog({ title: 'Завершить тест ученика?', text: '<p>Сохранённые ответы будут засчитаны.</p>', ok: 'Завершить', danger: true })) act('finish'); });
  $('#delAttempt').onclick = async () => {
    if (!(await confirmDialog({ title: 'Удалить попытку?', text: `<p>Ответы ученика «${esc(a.fullName)}» будут удалены навсегда. Используйте только для тестовых или ошибочных входов.</p>`, ok: 'Удалить', danger: true }))) return;
    await api(`/api/teacher/attempts/${id}/delete`, { method: 'POST' });
    history.back();
  };
  $$('form.ovr').forEach((f) => {
    f.onsubmit = (e) => { e.preventDefault(); const fd = new FormData(f); act('override', { itemId: f.dataset.item, points: fd.get('points'), comment: fd.get('comment') }, 'Оценка изменена'); };
    f.querySelector('[data-clear]')?.addEventListener('click', (e) => { e.preventDefault(); act('override', { itemId: f.dataset.item, points: null }, 'Возвращена автооценка'); });
  });
}

// ───────────────────────── Банк вопросов
async function renderBank() {
  const b = await api('/api/teacher/bank');
  const byTopic = Object.fromEntries(b.topics.map((t) => [t.id, t]));
  const qHtml = (q) => {
    let ans = '';
    if (q.options) ans = `<ol style="margin:8px 0 0">${q.options.map((o, i) => `<li class="${(Array.isArray(q.correct) ? q.correct.includes(i) : q.correct === i) ? 'c-good' : ''}" style="white-space:pre-wrap">${esc(o)}${(Array.isArray(q.correct) ? q.correct.includes(i) : q.correct === i) ? ' ✓' : ''}</li>`).join('')}</ol>`;
    if (q.accept) ans = `<p class="c-good" style="margin:8px 0 0">Ответ: <span class="mono">${q.accept.map(esc).join(' или ')}</span></p>`;
    if (q.items) ans = `<p class="c-good mono" style="margin:8px 0 0">${q.items.map(esc).join(' → ')}</p>`;
    if (q.pairs) ans = `<ul style="margin:8px 0 0">${q.pairs.map(([l, r]) => `<li><span class="mono">${esc(l)}</span> → <span class="c-good">${esc(r)}</span></li>`).join('')}</ul>`;
    return `<div class="item-review ${q.reserve ? '' : 'st-correct'}" style="${q.reserve ? 'opacity:.6' : ''}">
      <div class="row"><b>${esc(q.text)}</b><span class="spacer"></span><span class="badge">${LEVEL_SHORT[q.level]} · ${TYPE_NAME[q.type]} · ${q.points} б.</span>${q.reserve ? '<span class="badge">резерв</span>' : ''}</div>
      ${q.code ? `<div style="margin-top:8px">${codeBlock(q.code)}</div>` : ''}${ans}${q.explain ? `<p class="small muted" style="margin:8px 0 0">${esc(q.explain)}</p>` : ''}</div>`;
  };
  app.innerHTML = `<main class="t-main stack">
    <div class="row"><a href="#/" class="btn ghost sm">← Назад</a></div>
    <h1>Вопросы теста</h1>
    <p class="muted">${b.stats.questions} вопросов + ${b.stats.practice} практических заданий · ${b.stats.points} баллов · ~${b.stats.minutes} мин. Ученики видят вопросы в порядке «база → чтение кода → анализ → практика», внутри частей вопросы и варианты перемешаны. Полупрозрачные — резерв (в тест не входят).</p>
    ${b.topics.map((t) => `<section><h2>Урок ${t.lesson}. ${esc(t.title)}</h2><p class="small muted">${esc(t.hint)}</p>
      ${b.questions.filter((q) => q.topic === t.id).sort((x, y) => x.level - y.level).map(qHtml).join('')}</section>`).join('')}
    <section><h2>Практика</h2>
      ${b.practice.map((p) => `<div class="item-review st-correct"><div class="row"><b>${esc(p.title)}</b><span class="spacer"></span><span class="badge">${p.points} б. · ~${p.minutes} мин · ${p.mode.toUpperCase()}</span></div>
        <p class="small muted">${esc(p.text)}</p>
        <ol>${p.requirements.map((r) => `<li>${esc(r.label)} <span class="small muted">— ${esc(byTopic[r.topic]?.title || '')}</span></li>`).join('')}</ol>
        ${p.givenHtml ? `<details><summary>Готовый HTML</summary>${codeBlock(p.givenHtml, 'html')}</details>` : ''}
        <details><summary>Эталон</summary>${codeBlock(p.solution, p.mode === 'css' ? 'css' : 'html')}</details></div>`).join('')}
    </section>
  </main>`;
}

// ───────────────────────── Маршрутизация
async function route() {
  stopRefresh();
  try {
    if (!(await guard())) return;
    const h = location.hash || '#/';
    let m;
    if ((m = h.match(/^#\/s\/([\w-]+)/))) await renderSession(m[1]);
    else if ((m = h.match(/^#\/a\/([\w-]+)/))) await renderAttempt(m[1]);
    else if (h.startsWith('#/bank')) await renderBank();
    else await renderHome();
  } catch (e) {
    if (e.status === 401) { renderLogin({}); return; }
    app.innerHTML = `<main class="t-main"><div class="alert error">${esc(e.message)}</div><p><a class="btn" href="#/">На главную</a></p></main>`;
  }
}

window.addEventListener('hashchange', route);
route();
