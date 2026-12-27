// Кабинет · итоговые тесты блоков: тестирования по коду, мониторинг, аналитика, отчёты, банк вопросов блока.
// Адреса: #/exams, #/exams/s/<сессия>, #/exams/a/<попытка>, #/bank/exam/<блок>
import { $, $$, api, esc, codeWindow, inlineCode, toast, confirmDialog, pctClass, gradeOf, fmtTime, fmtLeft, store, once, keepWork, swap, onPage } from '/app/core.js';
import { pointsError } from '/app/validate.js';
import { fieldErr, checkSessionForm, liveValidate, serverErr, examState } from './exam-form.js';
import { renderHome } from './exam-home.js';

const app = $('#app');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
let refreshTimer = null;
let serverOffset = 0;
let tabNo = 0; // номер открытой вкладки тестирования: ответ прошлой вкладки новую не перерисует
const patch = (s, body) => api(`/api/teacher/sessions/${s.id}`, { method: 'PATCH', body });

const STATUS = {
  ready: ['вошёл, не начал', 'orange'],
  in_progress: ['проходит', 'purple'],
  submitted: ['завершил', 'lime'],
};
const REASON = { student: 'сам', timeout: 'по времени', teacher: 'учитель', not_started: 'не начинал' };
const LEVEL_SHORT = { 1: 'База', 2: 'Чтение кода', 3: 'Анализ', 4: 'Практика' };
const TYPE_NAME = { single: 'один ответ', multi: 'несколько', text: 'ввод', order: 'порядок', match: 'пары', code: 'код' };
const PILL = { good: 'lime', mid: 'orange', bad: 'red' };
const GRADE_CLS = { 5: 'good', 4: 'accent', 3: 'mid', 2: 'bad' };

const pctPill = (p) => (p === null || p === undefined ? '<span class="muted">—</span>' : `<span class="pill ${PILL[pctClass(p)]}">${p}%</span>`);
const barHtml = (p, cls) => `<div class="bar"><div class="bg-${cls || pctClass(p)}" style="width:${Math.max(0, Math.min(100, p))}%"></div></div>`;
const digits = (code) => `<div class="code-digits">${String(code).split('').map((d) => `<span>${d}</span>`).join('')}</div>`;

const topicIndex = (st, id) => st.topicStats.findIndex((t) => t.id === id);

function stopRefresh() { clearInterval(refreshTimer); refreshTimer = null; }
export const stop = stopRefresh;

// Язык подсветки кода практики по режиму проверки
const modeLang = (mode) => (mode === 'css' || mode === 'html' ? mode : 'js');
const MODE_FILE = { html: 'index.html', css: 'styles.css', js: 'script.js', ts: 'index.ts', read: 'код' };
const READ_FILE = { jsx: 'Component.jsx', ts: 'service.ts', js: 'server.js' };

// Блоки курса для экрана «Вопросы» (выпадающий список)
const examOptions = (selected) => examState.exams.map((b) => `<option value="${b.id}" ${b.id === selected ? 'selected' : ''}>Блок ${b.block} · ${esc(b.title)} (${esc(b.lessons)})${b.legacy ? ' — старый общий, только история' : ''}</option>`).join('');

// ───────────────────────── Тестирование
let sessionTab = 'monitor';

async function renderSession(id) {
  const live = onPage(), data = await api(`/api/teacher/sessions/${id}`);
  serverOffset = data.serverNow - Date.now();
  const s = data.session;
  const link = `${location.origin}/exam/?code=${s.code}`;
  const until = s.openUntil ? new Date(s.openUntil).toLocaleString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
  // текст для группы в WhatsApp: тем, кто не успел на уроке или онлайн
  const invite = `Итоговый тест «${s.blockTitle}»: ${link}` + (until ? `\nПройти можно до ${until} — с телефона или компьютера, из дома тоже.` : '');
  // тест закончился (вход закрыт, никто не проходит) — наверху отчёты и разбор; пока идёт — код и вход
  const done = s.status !== 'open' && data.attempts.length > 0 && data.attempts.every((a) => a.status === 'submitted');
  const entryHtml = `
    <div class="card ex-entry">
      <div><span class="eyebrow" style="color:var(--muted)">Код для учеников</span>${digits(s.code)}</div>
      <div class="ex-entry-info">
        <p class="note">Ученики открывают <b class="mono">${esc(location.host + '/exam')}</b>, вводят код и ФИО. Прямая ссылка:<br><span class="mono accent" style="overflow-wrap:anywhere">${esc(link)}</span></p>
        <div class="actions"><button class="action" id="projector">⛶ Показать код на экран</button><button class="action secondary" id="copyLink">${until ? 'Скопировать для группы' : 'Скопировать ссылку'}</button></div>
        ${until && s.status === 'open' ? `<p class="note">Можно пройти и позже — онлайн, до <b>${esc(until)}</b>. Кто начал не в день теста — в результатах «позже · дата».</p>` : ''}
      </div>
      <div class="ex-entry-side">
        ${s.status === 'open' ? `<span class="pill lime"><span class="dot"></span>вход открыт${until ? ' до ' + esc(until) : ''}</span>` : '<span class="pill">вход закрыт</span>'}
        ${s.openUntil ? '<button class="action ghost" id="extendDay">+1 день на тест</button>' : ''}
        ${s.status === 'open' ? '<button class="action ghost" id="closeEntry">Закрыть вход</button>' : '<button class="action ghost" id="openEntry">Открыть вход</button>'}
        <button class="action danger" id="finishAll">Завершить у всех</button>
      </div>
    </div>
`;
  const afterHtml = `
    <div class="card ex-after">
      <div class="ex-after-row">
        <div><span class="eyebrow" style="margin-bottom:6px">После теста · отчёты</span><p class="note">PDF — итог для руководства: оценки, темы, навыки, кто не сдавал. CSV — все ответы для Excel.</p></div>
        <div class="actions"><a class="action ${done ? '' : 'secondary'}" href="/api/teacher/sessions/${s.id}/report.pdf">↓ Скачать отчёт (PDF)</a><a class="action ghost" href="/api/teacher/sessions/${s.id}/export.csv">↓ Скачать данные (CSV)</a></div>
      </div>
      <div class="ex-after-row">
        <div><span class="eyebrow" style="margin-bottom:6px">Разбор ошибок для учеников · ${s.reviewOpen ? '<span class="accent">открыт</span>' : '<span class="dim">закрыт</span>'}</span>
          <p class="note">${s.reviewOpen
            ? 'Ученики, которые завершили тест, могут снова войти по коду и своему ФИО и посмотреть ответы. Только просмотр: результаты и оценки не меняются.'
            : 'Когда откроете, ученики, завершившие тест, войдут по тому же коду и ФИО и увидят свои ошибки. Результаты не меняются.'}</p>
          <label class="check-row" style="margin-top:8px"><input type="checkbox" id="reviewAnswers" ${s.reviewAnswers ? 'checked' : ''}><span>Показывать правильные ответы и пример решения практики</span></label></div>
        <div class="actions">${s.reviewOpen ? '<button class="action secondary" id="reviewToggle">Закрыть разбор</button>' : `<button class="action ${done ? '' : 'secondary'}" id="reviewToggle">Открыть разбор ученикам</button>`}</div>
      </div>
    </div>
`;
  const top = done ? afterHtml : entryHtml;
  const bottom = done ? entryHtml : afterHtml;
  const back = app.querySelector('main')?.dataset.s === s.id ? keepWork(app) : () => {}; // «Закрыть вход» не стирает начатую правку в «Настройках»
  app.innerHTML = `<main class="t-main" data-s="${s.id}">
    <a href="#/exams" class="text-btn">← Все тестирования</a>
    <div class="row" style="margin:22px 0 18px">
      <div style="flex:1;min-width:260px"><span class="eyebrow">${esc(s.blockTitle)}${s.variants ? ' · разные вопросы у соседей' : ''} · ${s.durationMin} мин</span><h1 class="title">${esc(s.title)}</h1></div>
    </div>
${top}
    <div class="tabs" role="tablist">
      ${[['monitor', 'Мониторинг'], ['analytics', 'Аналитика'], ['roster', `Список группы${s.roster.length ? ` · ${s.roster.length}` : ''}`], ['settings', 'Настройки']].map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${sessionTab === k}">${t}</button>`).join('')}
    </div>
    <div id="tabHost"></div>
${bottom}
  </main>`;

  // 25.12: каждая кнопка через once: двойное нажатие «+1 день» давало два дня, а отказ сервера был не виден
  const again = () => live() && renderSession(id);
  const click = (sel, run) => { const b = $(sel); if (b) b.onclick = () => once(b, run); };
  $('#projector').onclick = () => showProjector(s);
  click('#reviewToggle', async () => {
    if (!s.reviewOpen && !(await confirmDialog({ title: 'Открыть разбор?', text: `<p>Ученики, завершившие тест, смогут войти по коду <b>${s.code}</b> и своему ФИО и посмотреть свои ответы${$('#reviewAnswers').checked ? ' вместе с правильными' : ''}.</p><p>Только просмотр — результаты и оценки не изменятся.</p>`, ok: 'Открыть разбор' }))) return;
    await patch(s, { reviewOpen: !s.reviewOpen, reviewAnswers: $('#reviewAnswers').checked });
    toast(s.reviewOpen ? 'Разбор закрыт' : 'Разбор открыт');
    await again();
  });
  $('#reviewAnswers').onchange = async (e) => {
    try { await patch(s, { reviewAnswers: e.target.checked }); } catch (err) { e.target.checked = !e.target.checked; toast(err.message); return; }
    s.reviewAnswers = e.target.checked;
    toast(e.target.checked ? 'Правильные ответы будут видны' : 'Правильные ответы скрыты');
  };
  $('#copyLink').onclick = async () => { try { await navigator.clipboard.writeText(invite); toast(until ? 'Скопировано: ссылка и срок — отправьте в группу' : 'Ссылка скопирована'); } catch { toast(invite, 8000); } };
  click('#extendDay', async () => { await patch(s, { extendDay: true, from: s.openUntil }); toast('Ещё день на тест'); await again(); });
  click('#closeEntry', async () => { await patch(s, { status: 'closed' }); toast('Новые ученики больше не войдут. Начатые попытки идут до конца таймера.'); await again(); });
  click('#openEntry', async () => { await patch(s, { status: 'open' }); await again(); });
  click('#finishAll', async () => {
    const active = data.attempts.filter((a) => a.status !== 'submitted').length;
    if (!(await confirmDialog({ title: 'Завершить у всех?', text: `<p>Не завершено попыток: <b>${active}</b>. Их ответы засчитаются в том виде, в котором сохранены.</p>`, ok: 'Завершить у всех', danger: true }))) return;
    const r = await api(`/api/teacher/sessions/${s.id}/finish-all`, { method: 'POST' });
    toast(`Завершено попыток: ${r.finished}`);
    await again();
  });
  $$('[data-tab]').forEach((b) => { b.onclick = () => { sessionTab = b.dataset.tab; $$('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b))); renderTab(s, data); }; });
  renderTab(s, data);
  back();
}

function renderTab(s, data) {
  stopRefresh();
  tabNo++;
  const host = $('#tabHost');
  if (sessionTab === 'monitor') {
    renderMonitor(host, s, data);
    const mine = refreshTimer = setInterval(async () => {
      if (document.hidden || !location.pathname.includes(`/exams/s/${s.id}`) || sessionTab !== 'monitor') return;
      try { const d = await api(`/api/teacher/sessions/${s.id}`); if (mine !== refreshTimer) return; /* открыли другую вкладку, пока ждали ответ */ serverOffset = d.serverNow - Date.now(); renderMonitor(host, d.session, d); } catch (e) { if (e.status === 401) location.reload(); }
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
  if (!swap(host, `<div class="kpis">
      <div class="kpi"><span>Вошли</span><b>${list.length}</b></div>
      <div class="kpi"><span>Проходят сейчас</span><b class="lime">${count('in_progress')}</b></div>
      <div class="kpi"><span>Завершили</span><b>${count('submitted')}</b></div>
      <div class="kpi"><span>Не начали</span><b>${count('ready')}</b></div>
      ${rosterLeft !== null ? `<div class="kpi"><span>Из списка не вошли</span><b>${rosterLeft}</b></div>` : ''}
    </div>
    <p class="note" style="margin:14px 0">Обновляется каждые 4 секунды. Нажмите на ученика — ответы, продление времени, повторный вход.</p>
    ${list.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>ФИО</th><th>Статус</th><th>Ответов</th><th>Осталось</th><th>Уходы</th><th>Вставки</th><th>Результат</th></tr></thead><tbody>
      ${list.map((a) => {
        const [st, cls] = STATUS[a.status] || [a.status, ''];
        const left = a.status === 'in_progress' ? a.deadlineAt - now : null;
        const online = a.lastSeen && now - a.lastSeen < 90_000;
        const pct = Math.round((a.answered / a.total) * 100);
        return `<tr class="clickable" data-id="${a.id}">
          <td><b>${esc(a.fullName)}</b>${s.roster.length && !a.rosterName ? ' <span class="pill red" title="ФИО не найдено в списке группы">нет в списке</span>' : ''}${a.allowRelogin ? ' <span class="pill orange">повторный вход</span>' : ''}${a.late ? ` <span class="pill purple" title="Начал не в день теста">позже · ${new Date(a.late).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>` : ''}</td>
          <td><span class="pill ${cls}">${a.status === 'in_progress' ? `<span class="dot" style="color:${online ? 'var(--lime)' : 'var(--faint, #6f7480)'}"></span>` : ''}${st}</span>${a.status === 'submitted' ? ` <span class="small muted">${REASON[a.finishReason] || ''}</span>` : ''}</td>
          <td style="min-width:140px"><div class="row" style="gap:8px;flex-wrap:nowrap"><span class="num">${a.answered}/${a.total}</span><div class="bar" style="flex:1;min-width:50px"><div class="bg-accent" style="width:${pct}%"></div></div></div></td>
          <td class="num ${left !== null && left < 600000 ? 'c-bad' : ''}">${left !== null ? fmtLeft(left) : '—'}</td>
          <td class="num ${a.blurCount >= 5 || a.blurMs >= 180000 ? 'c-bad' : ''}">${a.blurCount}${a.blurMs ? ` · ${Math.round(a.blurMs / 60000)}м` : ''}</td>
          <td class="num ${a.pasteCount >= 3 ? 'c-bad' : ''}">${a.pasteCount}</td>
          <td>${a.status === 'submitted' ? `${pctPill(a.percent)} <span class="small muted">${gradeOf(a.percent)}</span>` : '—'}</td></tr>`;
      }).join('')}</tbody></table></div>` : `<div class="card empty-state"><span class="eyebrow">Ждём учеников</span>Ещё никто не вошёл. Покажите код на экран.</div>`}`)) return;
  host.querySelector('tbody')?.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]');
    if (tr) location.hash = `#/exams/a/${tr.dataset.id}`;
  });
}

async function renderAnalytics(host, s) {
  host.innerHTML = '<p class="note">Считаем…</p>';
  const my = tabNo;
  let st;
  try { st = await api(`/api/teacher/sessions/${s.id}/stats`); } catch (e) { if (my === tabNo) host.innerHTML = `<div class="callout red">${esc(e.message)}</div>`; return; }
  if (my !== tabNo) return;
  if (!st.finishedCount) { host.innerHTML = '<div class="card empty-state"><span class="eyebrow">Пока пусто</span>Аналитика появится, когда хотя бы один ученик завершит тест.</div>'; return; }
  const problem = st.skillStats.filter((k) => st.problemSkills.includes(k.id));
  const skillList = problem.length ? problem : st.skillStats.slice(0, 8);
  const tp = (v) => (v === null || v === undefined ? '—' : `${v}%`);
  const heatCls = (p) => `h-${pctClass(p)}`;
  host.innerHTML = `<div class="stack">
    ${st.inProgressCount ? `<div class="callout orange">Ещё проходят тест: <b>${st.inProgressCount}</b>. Цифры предварительные.</div>` : ''}
    <div class="kpis">
      <div class="kpi"><span>Прошли тест</span><b>${st.rosterCount ? `${st.finishedInRoster}/${st.rosterCount}` : st.finishedCount}</b></div>
      <div class="kpi"><span>Средний балл</span><b class="lime">${st.average}%</b></div>
      <div class="kpi"><span>Медиана</span><b>${st.median}%</b></div>
      <div class="kpi"><span>Набрали ≥ 50%</span><b>${st.passed}</b></div>
      ${st.rosterCount ? `<div class="kpi"><span>Не сдавали</span><b>${st.absentCount}</b></div>` : ''}
      <div class="kpi"><span>Проблемных навыков</span><b class="${st.problemSkills.length ? 'c-bad' : 'lime'}">${st.problemSkills.length}</b></div>
    </div>

    <div class="card"><span class="eyebrow">Главные выводы</span><div class="instruction-rows">${st.conclusions.map((c, i) => `<div><span class="step-num">${String(i + 1).padStart(2, '0')}</span><p>${esc(c)}</p></div>`).join('')}</div></div>

    <div class="card">
      <div class="section-head"><div><span class="eyebrow" style="margin-bottom:6px">Что именно проседает</span><h3 style="margin:0">${st.problemSkills.length ? `Навыки ниже 60% или слабые у 40% группы и больше · ${st.problemSkills.length}` : 'Критичных провалов нет — навыки с самым низким результатом'}</h3></div>
        <p class="note" style="max-width:420px">«Теория» — вопросы, «код» — практика. Большой разрыв = знают, но не умеют применить.</p></div>
      ${skillList.slice(0, 12).map((k) => `<div class="skill-card">
        <div><h4>${esc(k.title)}</h4><div class="sub">урок ${k.lesson} · ${esc(k.topicTitle)}</div></div>
        <div class="big c-${pctClass(k.percent)}">${k.percent}%</div>
        <div class="tp">теория <b>${tp(k.theory)}</b><br>код <b>${tp(k.practice)}</b></div>
        <div class="advice-wrap"><div class="advice">${esc(k.advice)}</div>
          <div class="chips">${k.weakStudents.length ? k.weakStudents.map((w) => `<a class="chip" href="#/exams/a/${w.id}" title="${w.percent}%">${esc(w.name.split(' ').slice(0, 2).join(' '))} · ${w.percent}%</a>`).join('') : '<span class="chip ok">у всех ≥ 60%</span>'}</div></div>
      </div>`).join('')}
      ${skillList.length > 12 ? `<p class="note" style="margin-top:12px">Показаны 12 самых слабых. Остальные ${skillList.length - 12} — в полном списке ниже и в PDF.</p>` : ''}
      <details style="margin-top:14px"><summary>Все навыки · ${st.skillStats.length}</summary>
        ${[...st.skillStats].sort((a, b) => topicIndex(st, a.topic) - topicIndex(st, b.topic) || a.percent - b.percent).map((k) => `<div class="bar-row"><span title="${esc(k.advice)}">${k.lesson}. ${esc(k.title)}</span>${barHtml(k.percent)}<b class="num c-${pctClass(k.percent)}" style="text-align:right">${k.percent}%</b></div>`).join('')}
      </details>
    </div>

    <div class="card">
      <div class="section-head"><div><span class="eyebrow" style="margin-bottom:6px">Карта группы</span><h3 style="margin:0">Ученики × уроки</h3></div><p class="note">Нажмите на ученика — откроется его разбор.</p></div>
      <div style="overflow-x:auto"><table class="heat">
        <thead><tr><th class="name">Ученик</th>${st.topicStats.map((t) => `<th title="${esc(t.title)}">${t.lesson}</th>`).join('')}<th>Итог</th></tr></thead>
        <tbody>${st.students.map((x) => `<tr class="clickable" data-id="${x.id}"><td class="name">${esc(x.fullName)}</td>${st.topicStats.map((t) => { const v = x.topics.find((y) => y.id === t.id)?.percent ?? 0; return `<td class="${heatCls(v)}" title="${esc(t.title)}: ${v}%">${v}</td>`; }).join('')}<td class="${heatCls(x.percent)}">${Math.round(x.percent)}%</td></tr>`).join('')}</tbody>
        <tfoot><tr><td class="name">Среднее</td>${st.topicStats.map((t) => `<td class="c-${pctClass(t.percent)}">${t.percent}</td>`).join('')}<td></td></tr></tfoot>
      </table></div>
      <p class="note" style="margin-top:10px">${st.topicStats.map((t) => `<b>${t.lesson}</b> ${esc(t.title)}`).join(' · ')}</p>
    </div>

    <div class="t-grid">
      <div class="card"><span class="eyebrow">Усвоение по урокам</span>
        ${st.topicStats.map((t) => `<div class="bar-row" title="${esc(t.hint)}"><span>${t.lesson}. ${esc(t.title)}</span>${barHtml(t.percent)}<b class="num c-${pctClass(t.percent)}" style="text-align:right">${t.percent}%</b></div>`).join('')}
      </div>
      <div class="stack">
        <div class="card"><span class="eyebrow">По типам заданий</span>
          ${st.levelStats.map((l) => `<div class="bar-row"><span>${esc(LEVEL_SHORT[l.level])}</span>${barHtml(l.percent)}<b class="num c-${pctClass(l.percent)}" style="text-align:right">${l.percent}%</b></div>`).join('')}
        </div>
        <div class="card"><span class="eyebrow">Оценки</span>
          ${st.distribution.map((g) => `<div class="bar-row"><span>${esc(g.label)}</span>${barHtml(st.finishedCount ? (g.count / st.finishedCount) * 100 : 0, GRADE_CLS[g.short])}<b class="num" style="text-align:right">${g.count}</b></div>`).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="section-head"><div><span class="eyebrow" style="margin-bottom:6px">Разбор вопросов</span><h3 style="margin:0">Как группа ответила на каждый вопрос</h3></div><p class="note">От самых сложных. Нажмите, чтобы увидеть, какие варианты выбирали.</p></div>
      <div id="qList">${st.questionStats.map((q, i) => questionRow(q, i)).join('')}</div>
    </div>

    <div class="card"><span class="eyebrow">Ученики</span>
      <div class="table-wrap"><table class="t"><thead><tr><th>ФИО</th><th>Балл</th><th>Оценка</th><th>Что повторить в первую очередь</th><th>Время</th></tr></thead><tbody>
      ${st.students.map((x) => `<tr class="clickable" data-id="${x.id}"><td><b>${esc(x.fullName)}</b>${x.flags.length ? ` <span class="pill red" title="${esc(x.flags.join(', '))}">внимание</span>` : ''}</td><td>${pctPill(x.percent)}</td><td>${esc(x.grade.label)}</td>
        <td class="small">${x.weakSkills.slice(0, 4).map((k) => `${esc(k.title)} <span class="c-bad">${k.percent}%</span>`).join('<br>') || '<span class="accent">всё на уровне</span>'}</td><td class="num">${x.minutes}м</td></tr>`).join('')}
      </tbody></table></div></div>
  </div>`;
  host.querySelectorAll('tr[data-id]').forEach((tr) => { tr.onclick = () => { location.hash = `#/exams/a/${tr.dataset.id}`; }; });
}

function questionRow(q, i) {
  const n = q.n || 1;
  let body = '';
  if (q.options) {
    const max = Math.max(1, ...q.options.map((o) => o.count));
    body = `<div class="opt-dist">${q.options.map((o, j) => `<div class="od ${o.correct ? 'ok' : ''}"><span class="mark">${o.correct ? '✓' : 'ABCDEFGH'[j]}</span><span class="t">${inlineCode(o.text)}</span>${barHtml((o.count / max) * 100, o.correct ? 'good' : 'bad')}<span class="n">${o.count}</span></div>`).join('')}</div>`;
  } else if (q.checks) {
    body = `<div class="opt-dist">${q.checks.map((c) => `<div class="od ${c.rate >= 60 ? 'ok' : ''}"><span class="mark">${c.rate >= 60 ? '✓' : '✕'}</span><span class="t">${esc(c.label)}</span>${barHtml(c.rate)}<span class="n">${c.rate}%</span></div>`).join('')}</div>`;
  } else {
    body = `<p class="note" style="margin-top:8px">Правильно: <span class="accent mono">${esc(q.expected || '')}</span></p>
      ${q.wrongAnswers?.length ? `<div class="opt-dist">${q.wrongAnswers.map((w) => `<div class="od"><span class="mark">✕</span><span class="t">${inlineCode(w.answer)}</span><span></span><span class="n">${w.count}</span></div>`).join('')}</div>` : ''}`;
  }
  return `<details class="q-row"${i < 3 ? ' open' : ''}><summary>${pctPill(q.rate)}<span>${esc(q.text)}<span class="small muted" style="display:block">урок ${q.lesson} · ${LEVEL_SHORT[q.level]}${q.skills?.length ? ` · ${esc(q.skills.join(', '))}` : ''}${q.empty ? ` · без ответа: ${q.empty}` : ''}</span></span><span class="small muted">${q.n} отв.</span></summary>${body}</details>`;
}

async function renderRoster(host, s) {
  const my = tabNo, live = onPage();
  if (!$('#rosterForm')) host.innerHTML = '<p class="note">Загружаю…</p>';
  let st;
  try { st = await api(`/api/teacher/sessions/${s.id}/stats`); } catch (e) { if (my === tabNo && !$('#rosterForm')) host.innerHTML = `<div class="callout red">${esc(e.message)}</div>`; return; }
  if (my !== tabNo) return;
  const back = keepWork(host);
  host.innerHTML = `<div class="t-grid">
    <form class="card stack" id="rosterForm" novalidate>
      <span class="eyebrow" style="margin:0">Список группы</span>
      <p class="note">ФИО как в паспорте, по одному в строке. Ученик привязывается к списку автоматически, если ввёл те же ФИО (регистр и «ё/е» не важны).</p>
      <textarea class="input" name="roster" rows="14">${esc(s.roster.join('\n'))}</textarea>
      <div><button class="action">Сохранить список</button></div>
    </form>
    <div class="stack">
      ${st.unmatched.length ? `<div class="card"><span class="eyebrow" style="color:var(--red)">Не найдены в списке · ${st.unmatched.length}</span>
        <p class="note">Скорее всего, опечатка в ФИО. Привяжите вручную — иначе ученик из списка будет считаться «не сдавал».</p>
        ${st.unmatched.map((u) => `<div class="match-row"><b>${esc(u.fullName)}</b>
          <select class="input" data-link="${u.id}"><option value="">— привязать к… —</option>${s.roster.map((r) => `<option>${esc(r)}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
      <div class="card"><span class="eyebrow">Статус по списку</span>
        ${s.roster.length ? `<div class="table-wrap"><table class="t"><tbody>${st.rosterRows.map((r) => `<tr><td>${esc(r.name)}</td><td style="text-align:right">${
          r.status === 'finished' ? `${pctPill(r.student.percent)} <span class="small muted">${esc(r.student.grade.label)}</span>` : r.status === 'in_progress' ? '<span class="pill purple">проходит</span>' : r.status === 'not_started' ? '<span class="pill orange">не начал</span>' : '<span class="pill red">не сдавал</span>'
        }</td></tr>`).join('')}</tbody></table></div>` : '<p class="note">Список не заполнен.</p>'}
      </div>
    </div></div>`;
  back();
  liveValidate($('#rosterForm'));
  $('#rosterForm').onsubmit = (e) => {
    e.preventDefault();
    if (!checkSessionForm(e.target)) return;
    once(e.target, async () => { try {
      await patch(s, { roster: new FormData(e.target).get('roster') });
      toast('Список сохранён');
      if (live()) await renderSession(s.id);
    } catch (ex) { serverErr(e.target, ex); } });
  };
  $$('[data-link]').forEach((sel) => {
    sel.onchange = async () => {
      if (!sel.value) return;
      try { await api(`/api/teacher/exam-attempts/${sel.dataset.link}/link`, { method: 'POST', body: { rosterName: sel.value } }); } catch (e) { sel.value = ''; toast(e.message); return; }
      toast('Привязано');
      sel.value = '';
      if (live() && my === tabNo) renderRoster(host, s);
    };
  });
}

function renderSettings(host, s) {
  host.innerHTML = `<div class="t-grid"><form class="card stack" id="setForm" novalidate>
      <span class="eyebrow" style="margin:0">Настройки</span>
      <label class="field"><span>Название</span><input class="input" name="title" value="${esc(s.title)}"></label>
      <label class="field"><span>Минут на тест</span><input class="input" type="number" name="durationMin" min="10" max="240" value="${s.durationMin}"><small>Для тех, кто ещё не нажал «Начать». Отдельному ученику время продлевается в его карточке.</small></label>
      <div><button class="action">Сохранить</button></div>
    </form>
    <div class="card stack"><span class="eyebrow" style="margin:0;color:var(--red)">Удаление</span><p class="note">Удалит тестирование и все ответы без возможности восстановления. Сначала скачайте PDF и CSV.</p>
      <div><button class="action danger" id="delSession">Удалить тестирование</button></div></div></div>`;
  const live = onPage();
  liveValidate($('#setForm'));
  $('#setForm').onsubmit = (e) => {
    e.preventDefault();
    if (!checkSessionForm(e.target)) return;
    once(e.target, async () => { try {
      await patch(s, Object.fromEntries(new FormData(e.target)));
      toast('Сохранено');
      if (live()) await renderSession(s.id);
    } catch (ex) { serverErr(e.target, ex); } });
  };
  $('#delSession').onclick = (e) => once(e.currentTarget, async () => {
    if (!(await confirmDialog({ title: 'Удалить тестирование?', text: `<p>«${esc(s.title)}» и все ответы учеников будут удалены навсегда.</p>`, ok: 'Удалить навсегда', danger: true }))) return;
    await api(`/api/teacher/sessions/${s.id}`, { method: 'DELETE' });
    if (live()) location.hash = '#/exams';
  });
}

// Экран для проектора: огромный код + живой счётчик вошедших
function showProjector(s) {
  const el = document.createElement('div');
  el.className = 'projector';
  el.innerHTML = `<div class="p-top"><span class="eyebrow" style="margin:0">Итоговый тест · ${esc(s.blockTitle)}</span><button class="text-btn" data-close>Закрыть</button></div>
    <div class="p-body">
      <span class="eyebrow" style="font-size:clamp(12px,1.1vw,16px);color:var(--muted)">${esc(s.title)}</span>
      <div class="p-url"><span class="muted">открой</span> ${esc(location.host + '/exam')}</div>
      <div class="p-digits">${String(s.code).split('').map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="p-steps"><span><b>01</b>введи код</span><span><b>02</b>ФИО как в паспорте</span><span><b>03</b>нажми «Начать»</span></div>
    </div>
    <div class="row" style="justify-content:space-between"><div class="p-stats" id="pStats"></div></div>`;
  document.body.append(el);
  el.requestFullscreen?.().catch(() => {});
  const upd = async () => {
    try {
      const d = await api(`/api/teacher/sessions/${s.id}`);
      const c = (st) => d.attempts.filter((a) => a.status === st).length;
      $('#pStats').innerHTML = `<span><b>${d.attempts.length}</b>вошли</span><span><b class="accent">${c('in_progress')}</b>проходят</span><span><b>${c('submitted')}</b>завершили</span>${s.roster.length ? `<span><b>${s.roster.length}</b>в группе</span>` : ''}`;
    } catch { /* */ }
  };
  upd();
  const t = setInterval(upd, 4000);
  const close = () => { clearInterval(t); el.remove(); document.removeEventListener('keydown', onKey); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  el.querySelector('[data-close]').onclick = close;
  document.addEventListener('keydown', onKey);
}

// ───────────────────────── Попытка ученика
async function renderAttempt(id) {
  const live = onPage(), d = await api(`/api/teacher/exam-attempts/${id}`);
  const a = d.attempt;
  const r = d.result;
  const [st, cls] = STATUS[a.status] || [a.status, ''];
  const topicTitle = (tid) => d.items.find((x) => x.topic === tid)?.topicTitle || tid;
  const itemsHtml = d.items.map((it) => {
    const g = it.grade || {};
    const status = g.status || 'empty';
    const ov = g.override;
    let body;
    if (it.type === 'code') {
      body = `<p class="note" style="margin-top:8px">Автопроверка: <b>${g.auto ?? g.points}</b> из ${g.max}${ov ? ` · ручная оценка: <b class="accent">${ov.points}</b>${ov.comment ? ` — ${esc(ov.comment)}` : ''}` : ''}</p>
        <ul class="check-list">${(g.checks || []).map((c) => `<li class="${c.ok ? '' : 'no'}">${esc(c.label)}</li>`).join('')}</ul>
        ${(g.notes || []).length ? `<div class="callout orange" style="margin-top:10px">${g.notes.map(esc).join('<br>')}</div>` : ''}
        <details style="margin-top:12px" ${it.answer ? 'open' : ''}><summary>Код ученика</summary>${it.answer ? codeWindow(it.answer, { lang: modeLang(it.mode), label: `${(it.mode === 'read' ? READ_FILE[it.lang] : MODE_FILE[it.mode]) || 'код'} · ученик` }) : '<p class="note">Пусто</p>'}</details>
        ${it.givenHtml || it.page ? `<details style="margin-top:8px"><summary>Готовый HTML задания</summary>${codeWindow(it.givenHtml || it.page, { lang: 'html' })}</details>` : ''}
        <details style="margin-top:8px"><summary>Эталонное решение</summary>${codeWindow(it.solution || '', { lang: modeLang(it.mode), label: 'эталон' })}</details>`;
    } else {
      body = `${it.code ? `<div style="margin-top:10px">${codeWindow(it.code)}</div>` : ''}
        <dl class="ans-grid"><dt>ОТВЕТ УЧЕНИКА</dt><dd>${g.given ? inlineCode(g.given) : '<span class="muted">—</span>'}</dd><dt>ПРАВИЛЬНО</dt><dd class="good">${esc(g.expected || '')}</dd></dl>
        ${ov ? `<p class="note">Автопроверка: ${g.auto} · ручная оценка: <b class="accent">${ov.points}</b>${ov.comment ? ` — ${esc(ov.comment)}` : ''}</p>` : ''}`;
    }
    return `<div class="item-review st-${status}">
      <div class="row" style="align-items:flex-start"><h4 style="flex:1;min-width:240px"><span class="mono muted">${String(it.n).padStart(2, '0')}</span> &nbsp;${esc(it.type === 'code' ? it.title : it.text)}</h4>
        <span class="pill">${LEVEL_SHORT[it.level]} · ${TYPE_NAME[it.type]}</span>
        <span class="pill ${status === 'correct' ? 'lime' : status === 'partial' ? 'orange' : status === 'wrong' ? 'red' : ''}">${g.points ?? 0} / ${g.max ?? it.points}</span></div>
      <div class="small muted" style="margin-top:4px">${esc(it.topicTitle || '')}</div>
      ${body}
      ${a.status === 'submitted' ? `<form class="row ovr" data-item="${it.id}" data-max="${g.max ?? it.points}" novalidate style="margin-top:12px">
        <input class="input" style="width:110px;min-height:38px" name="points" inputmode="decimal" placeholder="0–${g.max ?? it.points}" value="${ov ? ov.points : ''}">
        <input class="input" style="flex:1;min-width:180px;min-height:38px" name="comment" placeholder="комментарий к ручной оценке" value="${esc(ov?.comment || '')}">
        <button class="action sm secondary">Изменить оценку</button>${ov ? '<button class="action sm ghost" data-clear>Вернуть авто</button>' : ''}</form>` : ''}
    </div>`;
  }).join('');

  const back = app.querySelector('main')?.dataset.a === id ? keepWork(app) : () => {}; // оценка одному заданию не стирает баллы, вписанные в соседние
  app.innerHTML = `<main class="t-main stack" data-a="${esc(id)}">
    <a href="javascript:history.back()" class="text-btn">← Назад</a>
    <div class="card">
      <div class="row" style="align-items:flex-start">
        <div style="flex:1;min-width:260px"><span class="eyebrow">Ученик · <span class="pill ${cls}" style="padding:2px 8px">${st}</span>${a.status === 'submitted' ? ` <span class="dim">${REASON[a.finishReason] || ''}</span>` : ''}</span><h1 class="title">${esc(a.fullName)}</h1></div>
        <div style="text-align:right"><div class="display c-${pctClass(r.percent)}" style="font-size:64px">${r.percent}%</div><div class="note">${gradeOf(r.percent)} · ${r.total} из ${r.max} баллов</div></div>
      </div>
      <p class="note" style="margin-top:12px">${d.live ? '<b class="c-mid">Тест ещё идёт — оценка предварительная.</b> ' : ''}Ответов ${a.answered} из ${a.total} · начал ${fmtTime(a.startedAt)} · ${a.finishedAt ? `завершил ${fmtTime(a.finishedAt)}` : a.deadlineAt ? `дедлайн ${fmtTime(a.deadlineAt)}` : ''} · уходов со вкладки: <b>${a.blurCount}</b> (${Math.round(a.blurMs / 60000)} мин) · вставок: <b>${a.pasteCount}</b>${a.rosterName ? ` · в списке как «${esc(a.rosterName)}»` : ''}</p>
      <div class="actions" style="margin-top:16px">
        ${a.status !== 'submitted' ? '<button class="action secondary" id="relogin">Разрешить вход с другого устройства</button>' : ''}
        ${a.status === 'in_progress' || (a.status === 'submitted' && a.finishReason === 'timeout') ? '<button class="action secondary" id="extend">+10 минут</button>' : ''}
        ${a.status !== 'submitted' ? '<button class="action secondary" id="finishOne">Завершить тест ученика</button>' : ''}
        <span class="spacer"></span>
        <button class="action danger" id="delAttempt">Удалить попытку</button>
      </div>
    </div>
    <div class="t-grid">
      <div class="card"><span class="eyebrow">По урокам</span>${Object.entries(r.byTopic || {}).map(([tid, v]) => `<div class="bar-row"><span>${esc(topicTitle(tid))}</span>${barHtml(v.percent)}<b class="num c-${pctClass(v.percent)}" style="text-align:right">${v.percent}%</b></div>`).join('')}</div>
      <div class="card"><span class="eyebrow">По типам заданий</span>${Object.entries(r.byLevel || {}).map(([l, v]) => `<div class="bar-row"><span>${LEVEL_SHORT[l]}</span>${barHtml(v.percent)}<b class="num c-${pctClass(v.percent)}" style="text-align:right">${v.percent}%</b></div>`).join('')}
        <details style="margin-top:16px"><summary>Журнал событий · ${d.events.length}</summary><div class="small mono" style="max-height:240px;overflow:auto;color:var(--muted)">${d.events.map((e) => `${fmtTime(e.t)} · ${esc(e.type)}${e.ms ? ` · ${Math.round(e.ms / 1000)} с` : ''}${e.length ? ` · ${e.length} симв.` : ''}${e.reason ? ` · ${esc(e.reason)}` : ''}`).join('<br>')}</div></details>
      </div>
    </div>
    ${skillsPlan(d.skills || [])}
    <div style="margin-top:12px"><span class="eyebrow">Ответы по порядку</span></div>
    <div>${itemsHtml}</div>
  </main>`;

  back();
  // el — кнопка или форма: «+10 минут» двойным нажатием не даёт двадцать (once)
  const act = (el, action, body, msg) => once(el, async () => { await api(`/api/teacher/exam-attempts/${id}/${action}`, { method: 'POST', body: body || {} }); if (msg) toast(msg); if (live()) await renderAttempt(id); });
  $('#relogin')?.addEventListener('click', (e) => act(e.currentTarget, 'allow-relogin', null, 'Ученик может войти ещё раз по коду и тому же ФИО.'));
  $('#extend')?.addEventListener('click', (e) => act(e.currentTarget, 'extend', { minutes: 10, from: a.deadlineAt }, 'Добавлено 10 минут'));
  $('#finishOne')?.addEventListener('click', async (e) => { const b = e.currentTarget; if (await confirmDialog({ title: 'Завершить тест ученика?', text: '<p>Сохранённые ответы будут засчитаны.</p>', ok: 'Завершить', danger: true })) act(b, 'finish'); });
  $('#delAttempt').onclick = (e) => once(e.currentTarget, async () => {
    if (!(await confirmDialog({ title: 'Удалить попытку?', text: `<p>Ответы «${esc(a.fullName)}» будут удалены навсегда. Только для тестовых или ошибочных входов.</p>`, ok: 'Удалить', danger: true }))) return;
    await api(`/api/teacher/exam-attempts/${id}/delete`, { method: 'POST' });
    if (live()) history.back();
  });
  $$('form.ovr').forEach((f) => {
    f.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(f);
      const max = Number(f.dataset.max);
      const err = String(fd.get('points') || '').trim() === '' ? 'Введите баллы.' : pointsError(fd.get('points'), max);
      fieldErr(f, 'points', err);
      if (err) { f.querySelector('[name="points"]').focus(); return; }
      act(f, 'override', { itemId: f.dataset.item, points: fd.get('points'), comment: fd.get('comment') }, 'Оценка изменена');
    };
    f.querySelector('[data-clear]')?.addEventListener('click', (e) => { e.preventDefault(); act(f, 'override', { itemId: f.dataset.item, points: null }, 'Возвращена автооценка'); });
  });
}

// План «что повторить» для одного ученика
function skillsPlan(skills) {
  if (!skills.length) return '';
  const weak = skills.filter((k) => k.percent < 60).sort((a, b) => b.lost - a.lost || a.percent - b.percent);
  const gap = skills.filter((k) => k.theory !== null && k.practice !== null && k.theory >= 70 && k.practice < 50);
  const strong = skills.filter((k) => k.percent >= 85);
  const tp = (v) => (v === null || v === undefined ? '—' : `${v}%`);
  return `<div class="card">
    <div class="section-head"><div><span class="eyebrow" style="margin-bottom:6px">Что повторить</span><h3 style="margin:0">${weak.length ? `${weak.length} ${weak.length === 1 ? 'навык' : weak.length < 5 ? 'навыка' : 'навыков'} ниже 60% — сначала то, что стоит больше баллов` : 'Все навыки на уровне 60% и выше'}</h3></div></div>
    ${weak.map((k) => `<div class="skill-card"><div><h4>${esc(k.title)}</h4><div class="sub">потеряно ${k.lost} б.</div></div>
      <div class="big c-${pctClass(k.percent)}">${k.percent}%</div><div class="tp">теория <b>${tp(k.theory)}</b><br>код <b>${tp(k.practice)}</b></div>
      <div class="advice-wrap"><div class="advice">${esc(k.advice)}</div></div></div>`).join('')}
    ${gap.length ? `<div class="callout orange" style="margin-top:14px"><b>Знает в теории, но не применяет в коде:</b> ${gap.map((k) => `${esc(k.title)} (теория ${k.theory}%, код ${k.practice}%)`).join('; ')}.</div>` : ''}
    ${strong.length ? `<div class="chips" style="margin-top:14px">${strong.map((k) => `<span class="chip ok">${esc(k.title)}</span>`).join('')}</div>` : ''}
  </div>`;
}

// ───────────────────────── Банк вопросов
export async function renderBank(block) {
  stopRefresh();
  if (!examState.exams.length) examState.exams = await api('/api/teacher/exams');
  const exams = examState.exams;
  block = exams.some((x) => x.id === block) ? block : exams[exams.length - 1].id;
  const b = await api(`/api/teacher/exams/${block}/bank`);
  const byTopic = Object.fromEntries(b.topics.map((t) => [t.id, t]));
  const isOk = (q, i) => (Array.isArray(q.correct) ? q.correct.includes(i) : q.correct === i);
  const qHtml = (q) => {
    let ans = '';
    if (q.options) ans = `<div class="options" style="margin-top:12px">${q.options.map((o, i) => `<div class="option" aria-checked="${isOk(q, i)}" style="cursor:default"><span class="key">${isOk(q, i) ? '✓' : 'ABCDEFGH'[i]}</span><span class="opt is-code" style="font-family:inherit">${inlineCode(o)}</span></div>`).join('')}</div>`;
    if (q.accept) ans = `<p class="note" style="margin-top:10px">Ответ: <span class="mono accent">${q.accept.map(esc).join(' или ')}</span></p>`;
    if (q.items) ans = `<p class="mono accent" style="margin-top:10px">${q.items.map(esc).join('  →  ')}</p>`;
    if (q.pairs) ans = `<div class="instruction-rows" style="margin-top:12px">${q.pairs.map(([l, r]) => `<div><span class="step-num">${esc(l)}</span><p>${esc(r)}</p></div>`).join('')}</div>`;
    return `<div class="item-review ${q.reserve ? '' : 'st-correct'}" style="${q.reserve ? 'opacity:.55' : ''}">
      <div class="row" style="align-items:flex-start"><h4 style="flex:1;min-width:240px">${esc(q.text)}</h4><span class="pill">${LEVEL_SHORT[q.level]} · ${TYPE_NAME[q.type]} · ${q.points} б.</span>${q.retired ? '<span class="pill">выведен</span>' : q.reserve ? '<span class="pill orange">запасной</span>' : ''}</div>
      ${q.code ? `<div style="margin-top:12px">${codeWindow(q.code)}</div>` : ''}${ans}${q.explain ? `<p class="note" style="margin-top:10px">💡 ${esc(q.explain)}</p>` : ''}</div>`;
  };
  app.innerHTML = `<main class="t-main stack">
    <div class="row" style="justify-content:space-between;align-items:flex-end"><div><span class="eyebrow">${b.sample ? `Запас: ${b.stats.questions} ${plural(b.stats.questions, 'вопрос', 'вопроса', 'вопросов')} тестов уроков и ${b.stats.practice} ${plural(b.stats.practice, 'задача', 'задачи', 'задач')} на код · ученику ${b.sample.questions} и ${b.sample.tasks}` : `Банк вопросов · ${b.stats.questions} вопросов + ${b.stats.practice} практики · ${b.stats.points} баллов`}</span><h1 class="title">Итоговый тест «${esc(b.title)}»</h1></div>
      <select class="input" id="bankBlock" style="width:460px;max-width:100%">${examOptions(b.id)}</select></div>
      ${b.sample ? `<p class="lead" style="margin-top:12px">Здесь всё, из чего собирается тестирование: вопросы тестов уроков и тренажёра (это одни и те же вопросы, ученики готовятся на них в тренажёре) и задачи на код. У каждого ученика свой набор: ${b.sample.questions} вопросов поровну с уроков, которые прошла его группа, и ${b.sample.tasks} задачи, все уроки которых пройдены. Вопрос — 1 балл, задача — 5. Порядок по урокам, варианты ответов перемешаны.</p>` : `<p class="lead" style="margin-top:12px">Ученики видят их в порядке «база → чтение кода → анализ → практика», внутри частей вопросы и варианты перемешаны. Полупрозрачные — запасные: попадают в тест, только если включены «разные вопросы у соседей».</p>`}</div>
    ${b.topics.map((t) => `<section style="margin-top:22px"><span class="eyebrow">Урок ${t.lesson} <span class="dim">/ ${esc(t.hint)}</span></span><h2 class="title" style="font-size:30px;margin-bottom:14px">${esc(t.title)}</h2>
      ${b.questions.filter((q) => q.topic === t.id).sort((x, y) => x.level - y.level).map(qHtml).join('')}</section>`).join('')}
    <section style="margin-top:22px"><span class="eyebrow">Часть 4</span><h2 class="title" style="font-size:30px;margin-bottom:14px">Практика</h2>
      ${b.practice.map((p) => `<div class="item-review st-correct"><div class="row" style="align-items:flex-start"><h4 style="flex:1">${esc(p.title)}</h4><span class="pill">${p.points} б. · ~${p.minutes} мин · ${p.mode === 'read' ? 'исправить код' : p.mode.toUpperCase()}</span></div>
        <p class="note" style="margin-top:6px">${esc(p.text)}</p>
        <div class="instruction-rows" style="margin-top:12px">${p.requirements.map((r, i) => `<div><span class="step-num">${String(i + 1).padStart(2, '0')}</span><p>${esc(r.label)} <span class="purple small">· ${esc(byTopic[r.topic]?.title || '')}</span></p></div>`).join('')}</div>
        ${p.givenHtml || p.page ? `<details style="margin-top:12px"><summary>Готовый HTML</summary>${codeWindow(p.givenHtml || p.page, { lang: 'html' })}</details>` : ''}
        ${p.starter ? `<details style="margin-top:8px"><summary>${p.mode === 'read' ? 'Код с ошибками — что получает ученик' : 'Заготовка для ученика'}</summary>${codeWindow(p.starter, { lang: modeLang(p.mode), label: 'заготовка' })}</details>` : ''}
        <details style="margin-top:8px"><summary>Эталон</summary>${codeWindow(p.solution, { lang: modeLang(p.mode), label: 'эталон' })}</details></div>`).join('')}
    </section>
  </main>`;
  $('#bankBlock').onchange = (e) => { location.hash = '#/bank/exam/' + e.target.value; };
}

// ───────────────────────── Маршрутизация (parts — адрес после #/exams/)
export async function route(parts) {
  stopRefresh();
  const [page, id] = parts;
  if (page === 's' && id) await renderSession(id);
  else if (page === 'a' && id) await renderAttempt(id);
  else await renderHome();
}
