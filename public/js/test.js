import { $, $$, api, esc, codeBlock, toast, confirmDialog, fmtLeft, enhanceEditor } from './common.js';

const LEVEL_TITLES = { 1: 'Часть 1. Базовые понятия', 2: 'Часть 2. Чтение кода', 3: 'Часть 3. Анализ и ошибки', 4: 'Часть 4. Практика' };
const LEVEL_SHORT = { 1: 'База', 2: 'Чтение кода', 3: 'Анализ', 4: 'Практика' };

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* */ } },
};

const token = ls.get('mlp_token');
if (!token) location.replace('/');

const app = $('#app');
const S = {
  state: null, items: [], answers: {}, rev: 0, offset: 0, current: 0,
  flags: new Set(JSON.parse(ls.get(`mlp_flags_${token}`) || '[]')),
  saveTimer: null, saving: false, pending: false, dirty: false, lastSaved: null, saveError: null,
  finishing: false, warned10: false, warned1: false,
  away: null,
};

const backupKey = `mlp_ans_${token}`;

function handleFatal(e) {
  if (e.status === 401) { ls.del('mlp_token'); location.replace('/'); return true; }
  return false;
}

async function load() {
  try {
    const st = await api('/api/student/state', { token });
    S.state = st;
    S.offset = st.serverNow - Date.now();
    if (st.status === 'ready') renderIntro();
    else if (st.status === 'in_progress') initTest(st);
    else renderDone();
  } catch (e) {
    if (handleFatal(e)) return;
    app.innerHTML = `<div class="center-page"><div class="alert error">${esc(e.message)}</div><p><button class="btn" onclick="location.reload()">Обновить</button></p></div>`;
  }
}

// ───────────────────────── Вступление
function renderIntro() {
  const st = S.state;
  const parts = (st.overview || []).sort((a, b) => a.level - b.level);
  app.innerHTML = `<div class="center-page">
    <div class="card stack">
      <div class="brand"><span class="brand-mark">&lt;/&gt;</span> Итоговый тест · урок 15</div>
      <h1>${esc(st.fullName)}, перед началом</h1>
      <p class="muted">${esc(st.sessionTitle)}</p>
      <div class="parts-grid">
        ${parts.map((p) => `<div class="part-tile"><span class="small muted">${esc(LEVEL_TITLES[p.level])}</span><b>${p.count}</b><span class="small muted">${p.level === 4 ? 'задания с кодом' : 'вопросов'}</span></div>`).join('')}
      </div>
      <ul class="rules">
        <li>На весь тест — <b>${st.durationMin} минут</b>. Таймер запустится после нажатия «Начать» и <b>не останавливается</b>, даже если закрыть страницу.</li>
        <li>Задания идут от простого к сложному. Можно переходить между вопросами и возвращаться.</li>
        <li>Ответы сохраняются автоматически. Когда время закончится, тест завершится сам — засчитаются сохранённые ответы.</li>
        <li>В части 4 нужно писать код. Справа есть живой просмотр результата.</li>
        <li>Тест проходится самостоятельно. <b>Переходы на другие вкладки и программы фиксируются</b> и видны преподавателю.</li>
        <li>Пройти тест можно только один раз.</li>
      </ul>
      <div class="alert info">Если что-то сломалось (пропал интернет, закрылась вкладка) — просто откройте сайт снова на этом же устройстве: тест продолжится с того же места.</div>
      <div class="row"><button class="btn primary big" id="start">Начать тест</button><span class="spacer"></span><button class="btn ghost" id="notme">Это не я</button></div>
    </div></div>`;
  $('#start').onclick = async () => {
    $('#start').disabled = true;
    try {
      const st2 = await api('/api/student/start', { method: 'POST', token });
      S.state = st2;
      S.offset = st2.serverNow - Date.now();
      initTest(st2);
    } catch (e) { if (!handleFatal(e)) { toast(e.message); $('#start').disabled = false; } }
  };
  $('#notme').onclick = () => { ls.del('mlp_token'); location.replace('/'); };
}

// ───────────────────────── Тест
function initTest(st) {
  S.items = st.items;
  S.answers = st.answers || {};
  S.rev = st.rev || 0;
  // Если на устройстве есть более свежие ответы (например, пропадала сеть) — берём их.
  try {
    const b = JSON.parse(ls.get(backupKey) || 'null');
    if (b && b.rev > S.rev) { S.answers = b.answers; S.rev = b.rev - 1; queueSave(50); }
  } catch { /* */ }
  const saved = Number(ls.get(`mlp_cur_${token}`));
  S.current = Number.isInteger(saved) && saved >= 0 && saved < S.items.length ? saved : 0;
  renderShell();
  renderQuestion();
  setInterval(tick, 500);
  tick();
  setupAwayTracking();
  setInterval(() => { if (!document.hidden) api('/api/student/event', { method: 'POST', token, body: { type: 'ping' } }).then((r) => { if (r?.deadlineAt) S.state.deadlineAt = r.deadlineAt; if (r?.serverNow) S.offset = r.serverNow - Date.now(); }).catch(() => {}); }, 60_000);
  window.addEventListener('beforeunload', (e) => { if (S.dirty || S.saving) { e.preventDefault(); e.returnValue = ''; } });
}

function renderShell() {
  const st = S.state;
  app.innerHTML = `
    <header class="topbar">
      <button class="btn sm nav-toggle" id="navToggle" aria-expanded="false">Вопросы</button>
      <div class="who"><b>${esc(st.fullName)}</b><span class="small muted" id="answeredLbl"></span></div>
      <span class="spacer"></span>
      <span class="save-state" id="saveState">Ответы сохраняются автоматически</span>
      <div class="timer" id="timer" title="Осталось времени">—:—</div>
      <button class="btn primary" id="finishBtn">Завершить</button>
    </header>
    <div class="progress"><div id="progressBar" style="width:0"></div></div>
    <div class="test-layout">
      <aside class="card nav-panel collapsed" id="navPanel"><div class="nav-body" id="navBody"></div></aside>
      <main id="qHost"></main>
    </div>`;
  $('#finishBtn').onclick = finishFlow;
  $('#navToggle').onclick = () => {
    const p = $('#navPanel');
    p.classList.toggle('collapsed');
    $('#navToggle').setAttribute('aria-expanded', String(!p.classList.contains('collapsed')));
  };
  renderNav();
}

const isAnswered = (v) => !(v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.values(v).some((x) => x !== null && x !== '')));

function renderNav() {
  const byLevel = {};
  S.items.forEach((q, i) => { (byLevel[q.level] ||= []).push(i); });
  $('#navBody').innerHTML = Object.entries(byLevel).map(([lvl, idxs]) => `
    <div class="nav-part"><h4>${esc(LEVEL_TITLES[lvl])}</h4>
      <div class="nav-grid">${idxs.map((i) => `<button class="nav-dot" data-i="${i}" aria-label="Вопрос ${i + 1}">${i + 1}</button>`).join('')}</div>
    </div>`).join('') + `<div class="nav-legend"><span><i style="background:var(--accent-soft);border-color:#c7d2fe"></i>есть ответ</span><span><i></i>нет ответа</span><span><i style="background:var(--mid);border-color:var(--mid);border-radius:50%"></i>отложен</span></div>`;
  $('#navBody').onclick = (e) => {
    const b = e.target.closest('.nav-dot');
    if (b) { go(Number(b.dataset.i)); if (innerWidth <= 860) $('#navPanel').classList.add('collapsed'); }
  };
  updateNav();
}

function updateNav() {
  let answered = 0;
  $$('.nav-dot').forEach((b) => {
    const i = Number(b.dataset.i);
    const q = S.items[i];
    const a = isAnswered(S.answers[q.id]);
    if (a) answered++;
    b.classList.toggle('answered', a);
    b.classList.toggle('current', i === S.current);
    b.classList.toggle('flag', S.flags.has(q.id));
  });
  $('#answeredLbl').textContent = `Отвечено ${answered} из ${S.items.length}`;
  $('#progressBar').style.width = `${(answered / S.items.length) * 100}%`;
}

function go(i) {
  if (i < 0 || i >= S.items.length) return;
  S.current = i;
  ls.set(`mlp_cur_${token}`, String(i));
  renderQuestion();
  updateNav();
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function setAnswer(id, value, delay = 400) {
  S.answers[id] = value;
  S.dirty = true;
  ls.set(backupKey, JSON.stringify({ answers: S.answers, rev: Math.max(Date.now(), S.rev + 1) }));
  queueSave(delay);
  updateNav();
}

function queueSave(delay) {
  clearTimeout(S.saveTimer);
  S.saveTimer = setTimeout(save, delay);
  setSaveState('Сохраняем…');
}

function setSaveState(text, err = false) {
  const el = $('#saveState');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('err', err);
}

async function save() {
  if (S.saving) { S.pending = true; return; }
  if (S.finishing) return;
  S.saving = true;
  S.dirty = false;
  const rev = Math.max(Date.now(), S.rev + 1);
  try {
    const r = await api('/api/student/answers', { method: 'PUT', token, body: { answers: S.answers, rev } });
    S.rev = Math.max(S.rev, r.rev || rev);
    if (r.serverNow) S.offset = r.serverNow - Date.now();
    if (r.deadlineAt) S.state.deadlineAt = r.deadlineAt;
    S.saveError = null;
    setSaveState(`Сохранено в ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`);
  } catch (e) {
    if (handleFatal(e)) return;
    if (e.finished) { renderDoneAfterFinish(); return; }
    S.dirty = true;
    S.saveError = e;
    setSaveState(e.network ? 'Нет связи — ответы хранятся на устройстве' : e.message, true);
    clearTimeout(S.saveTimer);
    S.saveTimer = setTimeout(save, 4000);
  } finally {
    S.saving = false;
    if (S.pending) { S.pending = false; save(); }
  }
}

// ───────────────────────── Вопросы
function metaHtml(q) {
  return `<div class="q-meta">
    <span class="badge accent">Вопрос ${q.n} из ${S.items.length}</span>
    <span class="badge">${esc(LEVEL_SHORT[q.level])}</span>
    <span class="badge">Урок: ${esc(q.topicTitle || '')}</span>
    <span class="badge">${q.points} ${q.points === 1 ? 'балл' : q.points < 5 ? 'балла' : 'баллов'}</span>
    ${q.type === 'multi' ? '<span class="badge mid">несколько ответов</span>' : ''}
  </div>`;
}

const looksLikeCode = (s) => /^\s*(<|[.#*]?[a-z-]+\s*\{|git |[a-z-]+:\s)/i.test(s) || /^[<.#]/.test(s);

function renderQuestion() {
  const q = S.items[S.current];
  const host = $('#qHost');
  const isLast = S.current === S.items.length - 1;
  const flagged = S.flags.has(q.id);
  const nav = `<div class="q-actions">
      <button class="btn" id="prevBtn" ${S.current === 0 ? 'disabled' : ''}>← Назад</button>
      <button class="btn ${isLast ? '' : 'primary'}" id="nextBtn" ${isLast ? 'disabled' : ''}>Далее →</button>
      <span class="spacer"></span>
      <button class="btn ghost" id="flagBtn" aria-pressed="${flagged}">${flagged ? '★ Отложен' : '☆ Вернуться позже'}</button>
    </div>`;

  if (q.type === 'code') { renderPractice(q, host, nav); return; }

  let body = '';
  const a = S.answers[q.id];
  if (q.type === 'single' || q.type === 'multi') {
    const kind = q.type === 'single' ? 'radio' : 'checkbox';
    body = `<div class="options" role="${q.type === 'single' ? 'radiogroup' : 'group'}">${q.options.map((o, i) => {
      const checked = q.type === 'single' ? a === i : Array.isArray(a) && a.includes(i);
      return `<label class="option ${checked ? 'selected' : ''}"><input type="${kind}" name="opt" value="${i}" ${checked ? 'checked' : ''}><span class="opt-text ${looksLikeCode(o) ? 'is-code' : ''}">${esc(o)}</span></label>`;
    }).join('')}</div>`;
  } else if (q.type === 'text') {
    body = `<label class="field"><span>Ваш ответ</span><input class="input mono" id="textAns" autocomplete="off" spellcheck="false" placeholder="${esc(q.placeholder || '')}" value="${esc(a ?? '')}"></label>`;
  } else if (q.type === 'order') {
    const seq = Array.isArray(a) && a.length === q.items.length ? a : q.items.map((_, i) => i);
    body = `<p class="small muted">Переставьте строки кнопками ↑ ↓. ${Array.isArray(a) ? '' : '<b>Ответ ещё не дан</b> — если порядок уже верный, нажмите «Порядок верный».'}</p>
      <div class="order-list">${seq.map((idx, pos) => `<div class="order-item"><span class="num">${pos + 1}</span><span class="txt">${esc(q.items[idx])}</span>
        <button class="btn sm" data-up="${pos}" ${pos === 0 ? 'disabled' : ''} aria-label="Выше">↑</button>
        <button class="btn sm" data-down="${pos}" ${pos === seq.length - 1 ? 'disabled' : ''} aria-label="Ниже">↓</button></div>`).join('')}</div>
      ${Array.isArray(a) ? '' : '<div style="margin-top:10px"><button class="btn sm" id="orderOk">Порядок верный</button></div>'}`;
  } else if (q.type === 'match') {
    const cur = a && typeof a === 'object' ? a : {};
    body = `<div>${q.rows.map((r, i) => `<div class="match-row"><div class="left">${esc(r)}</div>
      <select class="input" data-row="${i}"><option value="">— выберите —</option>${q.choices.map((c, j) => `<option value="${j}" ${cur[i] === j ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>`).join('')}</div>`;
  }

  host.innerHTML = `<section class="card q-card">
    ${metaHtml(q)}
    <div class="q-text">${esc(q.text)}</div>
    ${q.code ? `<div class="q-code">${codeBlock(q.code, q.codeLang === 'css' ? (/<[a-z]/i.test(q.code) ? 'html' : 'css') : 'html')}</div>` : ''}
    ${body}
    ${nav}
  </section>`;

  bindNav(q);
  if (q.type === 'single' || q.type === 'multi') {
    host.querySelector('.options').addEventListener('change', () => {
      const inputs = $$('input[name="opt"]', host);
      inputs.forEach((inp) => inp.closest('.option').classList.toggle('selected', inp.checked));
      if (q.type === 'single') {
        const sel = inputs.find((x) => x.checked);
        setAnswer(q.id, sel ? Number(sel.value) : null, 200);
      } else {
        setAnswer(q.id, inputs.filter((x) => x.checked).map((x) => Number(x.value)), 300);
      }
    });
  } else if (q.type === 'text') {
    const inp = $('#textAns');
    inp.addEventListener('input', () => setAnswer(q.id, inp.value, 700));
    inp.addEventListener('paste', (e) => reportPaste(e, q));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(S.current + 1); } });
  } else if (q.type === 'order') {
    host.firstElementChild.addEventListener('click', (e) => {
      const up = e.target.closest('[data-up]');
      const down = e.target.closest('[data-down]');
      const ok = e.target.closest('#orderOk');
      if (!up && !down && !ok) return;
      const seq = Array.isArray(S.answers[q.id]) && S.answers[q.id].length === q.items.length ? [...S.answers[q.id]] : q.items.map((_, i) => i);
      if (up) { const p = Number(up.dataset.up); [seq[p - 1], seq[p]] = [seq[p], seq[p - 1]]; }
      if (down) { const p = Number(down.dataset.down); [seq[p + 1], seq[p]] = [seq[p], seq[p + 1]]; }
      setAnswer(q.id, seq, 300);
      renderQuestion();
    });
  } else if (q.type === 'match') {
    host.firstElementChild.addEventListener('change', (e) => {
      const sel = e.target.closest('select[data-row]');
      if (!sel) return;
      const cur = { ...(S.answers[q.id] || {}) };
      cur[sel.dataset.row] = sel.value === '' ? null : Number(sel.value);
      setAnswer(q.id, cur, 300);
    });
  }
}

function bindNav(q) {
  $('#prevBtn').onclick = () => go(S.current - 1);
  $('#nextBtn').onclick = () => go(S.current + 1);
  $('#flagBtn').onclick = () => {
    if (S.flags.has(q.id)) S.flags.delete(q.id); else S.flags.add(q.id);
    ls.set(`mlp_flags_${token}`, JSON.stringify([...S.flags]));
    renderQuestion();
    updateNav();
  };
}

function reportPaste(e, q) {
  const text = e.clipboardData?.getData('text') || '';
  if (text.length >= 40) api('/api/student/event', { method: 'POST', token, body: { type: 'paste', length: text.length, q: q.id } }).catch(() => {});
}

// ───────────────────────── Практика
const PREVIEW_WIDTHS = [390, 760, 1200];

function previewDoc(q, code) {
  if (q.mode === 'css') {
    const css = String(code || '').replace(/<\/style/gi, '<\\/style');
    return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;margin:16px;color:#111827;line-height:1.45}</style><style>${css}</style></head><body>${q.givenHtml}<div style="height:600px"></div></body></html>`;
  }
  return String(code || '') || '<p style="font-family:system-ui;color:#9ca3af;padding:16px">Здесь появится результат</p>';
}

function renderPractice(q, host, nav) {
  const code = S.answers[q.id] ?? q.starter ?? '';
  const pw = Number(ls.get('mlp_pw')) || (q.mode === 'css' ? 760 : 1200);
  host.innerHTML = `<section class="card q-card">
    ${metaHtml(q)}
    <h2>${esc(q.title)}</h2>
    <div class="practice">
      <div class="stack">
        <p>${esc(q.text)}</p>
        <div><b>Требования</b> <span class="small muted">(каждое — равная доля 10 баллов)</span>
          <ol class="req-list">${q.requirements.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>
        </div>
        ${q.givenHtml ? `<details class="given" open><summary>Готовый HTML (менять нельзя)</summary>${codeBlock(q.givenHtml, 'html')}</details>` : ''}
        <p class="small muted">Примерное время: ${q.minutes} мин. Код сохраняется автоматически.</p>
      </div>
      <div>
        <div class="editor-wrap">
          <div class="editor-head"><span>${q.mode === 'css' ? 'styles.css' : 'index.html'}</span><span class="spacer"></span><span>Tab — отступ</span></div>
          <textarea class="editor" id="editor" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Редактор кода">${esc(code)}</textarea>
        </div>
        <div class="preview-box">
          <div class="preview-head"><span>Просмотр</span><span class="spacer"></span>
            <div class="seg" role="group" aria-label="Ширина экрана">${PREVIEW_WIDTHS.map((w) => `<button type="button" data-w="${w}" aria-pressed="${w === pw}">${w}px</button>`).join('')}</div>
          </div>
          <div class="preview-stage" id="stage"><iframe id="preview" sandbox title="Просмотр результата"></iframe></div>
        </div>
      </div>
    </div>
    ${nav}
  </section>`;
  bindNav(q);
  const ed = $('#editor');
  enhanceEditor(ed);
  let width = pw;
  const frame = $('#preview');
  const stage = $('#stage');
  const layout = () => {
    const avail = stage.clientWidth || 600;
    const scale = Math.min(1, avail / width);
    frame.style.width = `${width}px`;
    frame.style.height = `${stage.clientHeight / scale}px`;
    frame.style.transform = `scale(${scale})`;
    frame.style.margin = scale < 1 ? '0' : '0 auto';
  };
  let pt = null;
  const refresh = () => { frame.srcdoc = previewDoc(q, ed.value); };
  ed.addEventListener('input', () => {
    setAnswer(q.id, ed.value, 1200);
    clearTimeout(pt);
    pt = setTimeout(refresh, 350);
  });
  ed.addEventListener('paste', (e) => reportPaste(e, q));
  host.querySelector('.seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-w]');
    if (!b) return;
    width = Number(b.dataset.w);
    ls.set('mlp_pw', String(width));
    $$('.seg button', host).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    layout();
  });
  new ResizeObserver(layout).observe(stage);
  layout();
  refresh();
}

// ───────────────────────── Таймер и завершение
function tick() {
  if (!S.state?.deadlineAt) return;
  const left = S.state.deadlineAt - (Date.now() + S.offset);
  const el = $('#timer');
  if (!el) return;
  el.textContent = fmtLeft(left);
  el.classList.toggle('warn', left < 15 * 60_000 && left >= 5 * 60_000);
  el.classList.toggle('danger', left < 5 * 60_000);
  if (left < 10 * 60_000 && !S.warned10 && left > 60_000) { S.warned10 = true; toast('Осталось меньше 10 минут. Проверьте, что ответили на всё.', 6000); }
  if (left < 60_000 && !S.warned1 && left > 0) { S.warned1 = true; toast('Осталась 1 минута!', 6000); }
  if (left <= 0 && !S.finishing) timeUp();
}

async function timeUp() {
  S.finishing = true;
  app.querySelectorAll('textarea, input, select, button').forEach((el) => { el.disabled = true; });
  setSaveState('Время вышло — отправляем ответы…');
  await sendFinish();
}

async function sendFinish() {
  for (let i = 0; i < 5; i++) {
    try {
      const st = await api('/api/student/finish', { method: 'POST', token, body: { answers: S.answers, rev: Math.max(Date.now(), S.rev + 1) } });
      S.state = st;
      S.dirty = false;
      ls.del(backupKey);
      renderDone();
      return;
    } catch (e) {
      if (handleFatal(e)) return;
      if (e.finished) { renderDoneAfterFinish(); return; }
      setSaveState('Нет связи, пробуем снова…', true);
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
  app.insertAdjacentHTML('afterbegin', '<div class="alert error" style="margin:12px">Не удалось связаться с сервером. Не закрывайте страницу и позовите преподавателя — ответы сохранены на этом устройстве.</div>');
  S.finishing = false;
}

async function finishFlow() {
  const unanswered = S.items.filter((q) => !isAnswered(S.answers[q.id])).length;
  const flagged = S.items.filter((q) => S.flags.has(q.id)).length;
  const ok = await confirmDialog({
    title: 'Завершить тест?',
    text: `${unanswered ? `<p><b>Без ответа: ${unanswered}</b> — за них будет 0 баллов.</p>` : '<p>Вы ответили на все вопросы.</p>'}
      ${flagged ? `<p>Отложено для проверки: ${flagged}.</p>` : ''}
      <p>После завершения изменить ответы будет нельзя.</p>`,
    ok: 'Завершить', cancel: 'Вернуться к тесту',
  });
  if (!ok) return;
  S.finishing = true;
  clearTimeout(S.saveTimer);
  $('#finishBtn').disabled = true;
  await sendFinish();
}

async function renderDoneAfterFinish() {
  S.dirty = false;
  try { S.state = await api('/api/student/state', { token }); } catch { /* */ }
  ls.del(backupKey);
  renderDone();
}

function renderDone() {
  const st = S.state;
  const reason = { student: 'Вы завершили тест.', timeout: 'Время вышло — тест завершён автоматически.', teacher: 'Тест завершил преподаватель.', not_started: 'Тест закрыт преподавателем до начала.' }[st.finishReason] || 'Тест завершён.';
  app.innerHTML = `<div class="center-page"><div class="card stack" style="text-align:center">
    <div style="font-size:48px">✓</div>
    <h1>Тест завершён</h1>
    <p>${esc(reason)}</p>
    <p class="muted">${esc(st.fullName)}${st.answered !== undefined ? ` · ответов: ${st.answered} из ${st.total}` : ''}</p>
    <div class="alert info">Ответы сохранены. Результаты сообщит преподаватель.</div>
    <div><button class="btn" id="exit">Выйти</button></div>
  </div></div>`;
  ls.del(`mlp_cur_${token}`);
  ls.del(`mlp_flags_${token}`);
  $('#exit').onclick = () => { ls.del('mlp_token'); location.replace('/'); };
}

// ───────────────────────── Уходы со вкладки
function setupAwayTracking() {
  const send = (body) => api('/api/student/event', { method: 'POST', token, body, keepalive: true }).catch(() => {});
  const goAway = () => {
    if (S.away || S.finishing) return;
    S.away = Date.now();
    send({ type: 'away' });
  };
  const comeBack = () => {
    if (!S.away) return;
    const ms = Date.now() - S.away;
    S.away = null;
    send({ type: 'back', ms });
    if (ms > 1500) toast('Вы покидали страницу теста — это зафиксировано.', 4000);
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? goAway() : comeBack()));
  window.addEventListener('blur', () => {
    // Клик по окну предпросмотра (iframe) — не уход со страницы
    setTimeout(() => { if (document.activeElement?.tagName !== 'IFRAME' && !document.hasFocus()) goAway(); }, 50);
  });
  window.addEventListener('focus', () => { if (!document.hidden) comeBack(); });
}

load();
