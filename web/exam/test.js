import { $, $$, api, esc, textHtml, answersHtml, codeWindow, createEditor, toast, confirmDialog, busy, fmtLeft, credit, store } from '/app/core.js';

const LEVEL = {
  1: { title: 'База', long: 'Часть 1 · Базовые понятия', hint: 'определения и смысл' },
  2: { title: 'Чтение кода', long: 'Часть 2 · Чтение кода', hint: 'что делает этот код' },
  3: { title: 'Анализ', long: 'Часть 3 · Анализ и ошибки', hint: 'найти ошибку, посчитать' },
  4: { title: 'Практика', long: 'Часть 4 · Практика', hint: 'пишем код сами' },
};
const KEYS = 'ABCDEFGH';
// подписи частей: у тестирования из тестов уроков свои (сервер присылает parts), у остальных тестов — по уровням
const lv = (l) => S.state?.parts?.[l] || LEVEL[l];

const ls = store;

const token = ls.get('mlp_token');
if (!token) location.replace('/exam/');

const app = $('#app');
const S = {
  state: null, items: [], answers: {}, copy: null, tab: Math.random().toString(36).slice(2), queued: 0, offset: 0, current: 0,
  flags: new Set(JSON.parse(ls.get(`mlp_flags_${token}`) || '[]')),
  saveTimer: null, saving: false, pending: false, dirty: false,
  finishing: false, warned10: false, warned1: false, away: null, awayCount: 0, awayMs: 0,
};
const backupKey = `mlp_ans_${token}`;
const lessonOf = (q) => q.lesson ?? Number(String(q.topic).replace(/\D/g, ''));
const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);

// Код в вопросах, требованиях и пояснениях цветной, в рамке
const rich = (s) => textHtml(s);
// Варианты и ответы: в вопросах уроков обратные кавычки обозначают код, в банках разделов это сам ответ (`Привет, ${name}!`)
const own = () => ({ literal: !S.state.parts });
const answer = (s) => answersHtml([s], own()).html[0];
// язык кода вопроса знает банк; у HTML&CSS в одном вопросе бывает и разметка, и стили: там узнаём по самому коду
const langOf = (q) => (/^(js|ts|jsx|bash)$/.test(q.codeLang) && !/^\s*</.test(q.code) ? q.codeLang : undefined);
const num = (n) => String(n).replace('.', ',');
const nameOf = (st) => st.callName || st.fullName;

function handleFatal(e) {
  if (e.status !== 401) return false;
  ls.del('mlp_token');
  if (!$('#timer')) { location.replace('/exam/'); return true; }
  // учитель разрешил вход с другого телефона, и тест идёт там: сказать словами, без вопроса браузера «Покинуть страницу?» (02.01)
  S.finishing = true; S.dirty = S.pending = false; clearTimeout(S.saveTimer); clearTimeout(autoTimer);
  document.querySelector('.qnav-backdrop')?.remove();
  app.innerHTML = `<div class="center-wrap" style="padding:26vh 16px"><h1 class="title">Тест открыт на другом устройстве</h1><p class="lead" style="margin:14px 0 20px">Здесь ответы больше не сохраняются. Продолжайте там, где вошли последний раз. Не входили? Позовите преподавателя.</p><p><a class="action secondary" href="/exam/">Ввести код заново</a></p></div>`;
  return true;
}

// Страница открывается заново, за того, кто сейчас вошёл, и с ответами, которые уже сохранены. Неотправленное остаётся в копии
function reopen() {
  S.finishing = true; S.dirty = S.saving = false; // без «Покинуть страницу?» и без «ушёл»
  if (ls.get('mlp_token') || !S.state?.code) location.reload(); else location.replace('/exam/?code=' + S.state.code);
}
// Тест открыт в нескольких вкладках: работает та, куда смотрят (02.01). Остальные, когда к ним вернулись, открываются заново
const tabKey = `mlp_tab_${token}`;
const active = () => ls.get(tabKey) === S.tab;
// Из памяти браузера («назад») страница приходит со старыми ответами и открытым уходом: идущий тест всегда заново (02.01)
addEventListener('pageshow', (e) => { if (e.persisted && ($('#timer') || ls.get('mlp_token') !== token)) reopen(); });
// в соседней вкладке вышли или вошёл другой ученик: его ответы сюда не записываются (02.01). Открытый разбор не трогаем
addEventListener('storage', () => { if (ls.get('mlp_token') !== token && !S.finishing && ($('#timer') || $('#start'))) reopen(); });

async function load() {
  try {
    const st = await api('/api/exam/state', { token });
    S.state = st;
    S.offset = st.serverNow - Date.now();
    if (st.status === 'ready') renderIntro();
    else if (st.status === 'in_progress') initTest(st);
    else renderDone();
  } catch (e) {
    if (handleFatal(e)) return;
    app.innerHTML = `<div class="center-wrap" style="padding:30vh 16px"><div class="callout red">${esc(e.message)}</div><p style="margin-top:16px"><button class="action secondary" onclick="location.reload()">Обновить</button></p></div>`;
  }
}

// ───────────────────────── Вступление
function renderIntro() {
  const st = S.state;
  const parts = (st.overview || []).sort((x, y) => x.level - y.level);
  const total = parts.reduce((n, p) => n + p.count, 0);
  const first = nameOf(st);
  const route = parts.map((p) => `${esc(lv(p.level).title.toLowerCase())} <b>${p.count}</b>`).join(' → ');
  document.title = 'Итоговый тест · ' + st.sessionTitle;
  app.innerHTML = `<div class="join-page" style="grid-template-rows:minmax(0,1fr) auto">
    <main class="stage"><div class="stage-inner q-enter" style="max-width:860px">
      <div>
        <span class="eyebrow">Итоговый тест · ${esc(st.sessionTitle)}</span>
        <h1 class="display">${esc(first)},<br><span class="accent">готовы начать?</span></h1>
        <p class="lead" style="margin-top:18px">${total} ${plural(total, "задание", "задания", "заданий")} за&nbsp;${st.durationMin} минут: ${route}.</p>
      </div>
      <div class="instruction-rows">
        <div><span class="step-num">01</span><p>Таймер стартует после «Начать» и&nbsp;<b>не останавливается</b>, даже если закрыть вкладку.</p></div>
        <div><span class="step-num">02</span><p>Ответы <b>сохраняются сами</b>. Пропал интернет — откройте сайт снова на&nbsp;этом устройстве и&nbsp;продолжайте.</p></div>
        <div><span class="step-num">03</span><p>Уходы с&nbsp;вкладки <b>видны вам и&nbsp;преподавателю</b>. Тест проходится самостоятельно.</p></div>
      </div>
      <div class="actions"><button class="action big" id="start">Начать тест ↗</button><button class="action ghost" id="notme">Это не я</button></div>
    </div></main><footer class="site-footer">${credit()}</footer></div>`;
  $('#start').onclick = async () => {
    const back = busy($('#start'), 'Открываю тест…');
    try {
      const st2 = await api('/api/exam/start', { method: 'POST', token });
      S.state = st2;
      S.offset = st2.serverNow - Date.now();
      initTest(st2);
    } catch (e) { if (!handleFatal(e)) { toast(e.message); back(); } }
  };
  $('#notme').onclick = () => { ls.del('mlp_token'); location.replace('/exam/'); };
}

// ───────────────────────── Тест
function initTest(st) {
  S.items = st.items;
  S.awayCount = st.blurCount || 0;
  S.awayMs = st.blurMs || 0;
  const b = stored(), server = st.answers || {}, fresh = b?.rev > st.rev; // fresh: копия новее ответа сервера
  const left = b?.left || (fresh ? Object.fromEntries(Object.keys(b.answers).map((k) => [k, b.rev])) : {}); // без left: копия страницы прошлой версии
  const ids = Object.keys(left);
  keep({ answers: fresh ? b.answers : { ...server, ...Object.fromEntries(ids.map((k) => [k, b.answers[k]])) }, rev: fresh ? b.rev : st.rev + (ids.length ? 1 : 0), left });
  if (!document.hidden) ls.set(tabKey, S.tab);
  const saved = Number(ls.get(`mlp_cur_${token}`));
  S.current = Number.isInteger(saved) && saved >= 0 && saved < S.items.length ? saved : 0;
  renderShell();
  renderQuestion();
  if (ids.length) { S.dirty = true; queueSave(50); }
  setInterval(tick, 500);
  tick();
  setupAwayTracking();
  setupKeys();
  setInterval(() => {
    if (document.hidden || S.finishing || !$('#timer')) return;
    api('/api/exam/event', { method: 'POST', token, body: { type: 'ping', here: active() && !S.away && !S.queued } })
      .then((r) => { if (r?.finished) return renderDoneAfterFinish(); if (r?.deadlineAt) S.state.deadlineAt = r.deadlineAt; if (r?.serverNow) S.offset = r.serverNow - Date.now(); })
      .catch(() => {});
  }, 60_000);
  window.addEventListener('beforeunload', (e) => { if (!$('#timer')) return; if (S.dirty || S.saving) { e.preventDefault(); e.returnValue = ''; } });
}

function renderShell() {
  const st = S.state;
  const byLevel = {};
  S.items.forEach((q, i) => { (byLevel[q.level] ||= []).push(i); });
  app.innerHTML = `<div class="exam">
    <aside class="qnav" id="qnav" aria-label="Список вопросов">
      <button class="icon-button qnav-close" id="navClose" aria-label="Закрыть список">✕</button>
      <div class="qnav-head">
        <b>${esc(st.fullName)}</b>
        <div class="meta" id="answeredLbl"></div>
        <div class="bar"><div class="bg-good" id="progressBar" style="width:0"></div></div>
      </div>
      <div class="qnav-body" id="qnavBody">
        ${Object.entries(byLevel).map(([lvl, idxs]) => `<div class="qnav-part"><h4>${esc(lv(lvl).long.replace(' · ', ' '))}<span data-part="${lvl}"></span></h4>
          <div class="qnav-grid">${idxs.map((i) => {
            const q = S.items[i];
            return q.type === 'code'
              ? `<button class="qtile wide" data-i="${i}" title="${esc(q.title)}">${i + 1}. ${esc(q.title)}</button>`
              : `<button class="qtile" data-i="${i}" aria-label="Вопрос ${i + 1}">${i + 1}</button>`;
          }).join('')}</div></div>`).join('')}
      </div>
      <div class="qnav-legend"><span><i style="background:var(--lime-bg);border-color:var(--lime-line)"></i>есть ответ</span><span><i></i>нет ответа</span><span><i style="background:var(--orange);border-color:var(--orange);border-radius:50%"></i>отложен</span></div>
    </aside>
    <div class="exam-main">
      <header class="mini-bar">
        <button class="text-btn nav-toggle" id="navToggle" aria-controls="qnav" aria-expanded="false" aria-label="Список вопросов">☰<span class="lbl"> Вопросы</span></button>
        <span class="spacer"></span>
        <span class="save-state" id="saveState"><span class="dot"></span><span class="label">автосохранение</span></span>
        <span class="away-meter" id="awayMeter" title="Сколько раз вы уходили со страницы теста и сколько времени провели вне неё. Преподаватель видит эти же цифры."></span>
        <div class="timer" id="timer" title="Осталось времени">—:—:—</div>
        <button class="action" id="finishBtn">Завершить</button>
      </header>
      <main class="stage" id="stage"><div class="stage-inner" id="qHost"></div></main>
      <footer class="exam-foot"><button class="flag-btn" id="flagBtn" type="button"></button></footer>
    </div>
  </div>`;
  $('#finishBtn').onclick = finishFlow;
  $('#flagBtn').onclick = toggleFlag;
  $('#navToggle').onclick = () => toggleNav(true);
  $('#navClose').onclick = () => toggleNav(false);
  $('#qnavBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    go(Number(b.dataset.i));
    toggleNav(false);
  });
  bindHost($('#qHost'));
  updateProgress();
  renderAway();
}

const fmtAway = (ms) => { const sec = Math.round(ms / 1000); return sec < 60 ? `${sec} с` : `${Math.floor(sec / 60)} мин ${String(sec % 60).padStart(2, '0')} с`; };
const timesWord = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'раз' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'раза' : 'раз');
function renderAway() {
  const el = $('#awayMeter');
  if (!el) return;
  const n = S.awayCount;
  const level = n === 0 ? 'ok' : (n >= 5 || S.awayMs >= 180000) ? 'bad' : 'warn';
  el.className = `away-meter ${level}`;
  el.innerHTML = n === 0
    ? '<span class="dot"></span><span><span class="lbl">Вне вкладки: </span><b>0</b></span>'
    : `<span class="dot"></span><span><span class="lbl">Вне вкладки: </span><b>${n} ${timesWord(n)}</b> · <b>${fmtAway(S.awayMs)}</b></span>`;
}

const isMobileNav = () => matchMedia('(max-width: 980px)').matches;
function toggleNav(open) {
  const nav = $('#qnav');
  if (!nav) return;
  const want = open ?? !nav.classList.contains('open');
  if (!isMobileNav()) return;
  nav.classList.toggle('open', want);
  $('#navToggle').setAttribute('aria-expanded', String(want));
  document.querySelector('.qnav-backdrop')?.remove();
  if (want) {
    const bd = document.createElement('div');
    bd.className = 'qnav-backdrop';
    bd.onclick = () => toggleNav(false);
    document.body.append(bd);
  }
}

const isAnswered = (v) => !(v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.values(v).some((x) => x !== null && x !== '')));

function updateProgress() {
  const answered = S.items.filter((q) => isAnswered(S.answers[q.id])).length;
  $('#answeredLbl').textContent = `ОТВЕЧЕНО ${answered} ИЗ ${S.items.length}`;
  $('#progressBar').style.width = `${(answered / S.items.length) * 100}%`;
  const q = S.items[S.current];
  const flagged = S.flags.has(q.id);
  $('#flagBtn').innerHTML = flagged ? '★ Отложен — вернуться позже' : '☆ Вернуться позже';
  $('#flagBtn').title = flagged ? 'Убрать отметку' : 'Отметить вопрос, чтобы вернуться к нему';
  $('#flagBtn').setAttribute('aria-pressed', String(flagged));
  const perPart = {};
  $$('.qtile').forEach((b) => {
    const i = Number(b.dataset.i);
    const it = S.items[i];
    const done = isAnswered(S.answers[it.id]);
    b.classList.toggle('answered', done);
    b.classList.toggle('current', i === S.current);
    b.classList.toggle('flag', S.flags.has(it.id));
    const p = (perPart[it.level] ||= [0, 0]);
    p[1]++; if (done) p[0]++;
  });
  for (const [lvl, [a, t]] of Object.entries(perPart)) { const el = document.querySelector(`[data-part="${lvl}"]`); if (el) el.textContent = `${a}/${t}`; }
  document.querySelector('.qtile.current')?.scrollIntoView({ block: 'nearest' });
}

function go(i) {
  clearTimeout(autoTimer);
  if (i < 0 || i >= S.items.length) return;
  S.current = i;
  ls.set(`mlp_cur_${token}`, String(i));
  renderQuestion();
  $('#stage').scrollTop = 0;
  // нажатый вариант исчез вместе с прошлым вопросом: фокус на новый, иначе Tab начинал с начала страницы (02.01)
  if (document.activeElement === document.body) { const h = $('#qHost h2'); h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); }
}

function toggleFlag() {
  const q = S.items[S.current];
  const later = !S.flags.has(q.id);
  if (later) S.flags.add(q.id); else S.flags.delete(q.id);
  ls.set(`mlp_flags_${token}`, JSON.stringify([...S.flags]));
  updateProgress();
  if (later) go(S.current + 1); // «вернуться позже»: дальше, на телефоне другой кнопки пропустить нет (02.01)
}

// Копия ответов в браузере одна на все вкладки этого теста (02.01): { answers: все ответы, rev: счётчик правок, left: { вопрос: номер правки } }.
// left: то, чего сервер ещё не подтвердил, уходит только оно. Порядок по счётчику, а не по часам: часы телефона переводят
function stored() { try { return JSON.parse(ls.get(backupKey) || 'null'); } catch { return null; } }
function copy() {
  const b = stored();
  const c = b && !(S.copy?.rev > b.rev) ? b : S.copy; // память браузера полна: новее то, что помнит страница
  return { answers: { ...c.answers }, rev: c.rev, left: { ...c.left } };
}
function keep(c) { S.copy = c; S.answers = c.answers; ls.set(backupKey, JSON.stringify(c)); }
const unsaved = (c) => ({ answers: Object.fromEntries(Object.keys(c.left).map((k) => [k, c.answers[k]])), rev: c.rev, patch: true });

function setAnswer(id, value, delay = 400) {
  const c = copy();
  c.answers[id] = value;
  c.left[id] = ++c.rev;
  keep(c);
  S.dirty = true;
  queueSave(delay);
  updateProgress();
}

function queueSave(delay) {
  clearTimeout(S.saveTimer);
  S.saveTimer = setTimeout(save, delay);
  setSaveState('сохраняем…', 'busy');
}

function setSaveState(text, kind = '') {
  const el = $('#saveState');
  if (!el) return;
  el.className = `save-state ${kind}`;
  el.innerHTML = `<span class="dot"></span><span class="label">${esc(text)}</span>`;
}

async function save() {
  if (S.saving) { S.pending = true; return; }
  if (S.finishing) return;
  S.saving = true;
  S.dirty = false;
  const sent = copy();
  try {
    const r = await api('/api/exam/answers', { method: 'PUT', token, timeout: 12_000, body: unsaved(sent) });
    const c = copy(), late = r.stale && r.rev > sent.rev; // сервер уже записал правку с большим номером: берём его ответы, своё неподтверждённое шлём снова
    if (late) c.answers = { ...r.answers, ...unsaved(c).answers };
    if (!late) for (const k of Object.keys(c.left)) if (c.left[k] <= sent.rev) delete c.left[k];
    const again = late && Object.keys(c.left).length > 0;
    c.rev = Math.max(c.rev, r.rev + (again ? 1 : 0));
    keep(c);
    if (late && $('#timer')) updateProgress();
    if (again) { S.dirty = true; queueSave(50); return; }
    if (r.serverNow) S.offset = r.serverNow - Date.now();
    if (r.deadlineAt) S.state.deadlineAt = r.deadlineAt;
    S.offline?.remove(); // «не удалось связаться» больше не правда (02.01)
    setSaveState(`сохранено ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`);
  } catch (e) {
    if (handleFatal(e)) return;
    if (e.finished) { renderDoneAfterFinish(); return; }
    S.dirty = true;
    setSaveState(e.network ? 'нет связи — ответы на устройстве' : e.message, 'err');
    clearTimeout(S.saveTimer);
    S.saveTimer = setTimeout(save, 4000);
  } finally {
    S.saving = false;
    if (S.pending) { S.pending = false; save(); }
  }
}

// ───────────────────────── Вопросы
function eyebrowHtml(q) {
  return `<span class="eyebrow">Вопрос ${q.n} <span class="dim">/ ${esc(lv(q.level).long.split(' · ')[1])} · урок ${lessonOf(q)} · ${q.points} ${plural(q.points, 'балл', 'балла', 'баллов')}</span></span>`;
}

function answerArea(q) {
  const a = S.answers[q.id];
  if (q.type === 'single' || q.type === 'multi') {
    const multi = q.type === 'multi', { code, html } = answersHtml(q.options, own());
    return `${multi ? '<p class="q-hint" style="margin:0 0 4px">Выберите все подходящие варианты — за лишние снимаются баллы.</p>' : ''}
      <div class="options" role="${multi ? 'group' : 'radiogroup'}" aria-label="Варианты ответа">${html.map((o, i) => {
        const checked = multi ? Array.isArray(a) && a.includes(i) : a === i;
        return `<button type="button" class="option ${multi ? 'multi' : ''}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${checked}" data-i="${i}">
          <span class="key">${checked && multi ? '✓' : KEYS[i]}</span><span class="opt ${code ? 'is-code' : ''}">${o}</span></button>`;
      }).join('')}</div>${multi ? doneBtn() : ''}`;
  }
  if (q.type === 'text') {
    return `<label class="field" style="max-width:560px"><span class="eyebrow dim" style="color:var(--muted);margin:0 0 10px">Ваш ответ</span>
      <input class="input answer-input" id="textAns" maxlength="200" autocomplete="off" spellcheck="false" placeholder="${esc(q.placeholder || '')}" value="${esc(a ?? '')}"></label>
      <p class="q-hint">Регистр и лишние пробелы не важны.</p>${doneBtn()}`;
  }
  if (q.type === 'order') {
    const seq = Array.isArray(a) && a.length === q.items.length ? a : q.items.map((_, i) => i);
    const { html } = answersHtml(q.items, own());
    return `<p class="q-hint" style="margin:0 0 12px">Порядок уже верный? Подтвердите кнопкой ниже.</p><div class="order-list">${seq.map((idx, pos) => `<div class="order-item"><span class="n">${String(pos + 1).padStart(2, '0')}</span><span class="txt">${html[idx]}</span>
        <button class="nav-button" data-up="${pos}" ${pos === 0 ? 'disabled' : ''} aria-label="Выше">↑</button>
        <button class="nav-button" data-down="${pos}" ${pos === seq.length - 1 ? 'disabled' : ''} aria-label="Ниже">↓</button></div>`).join('')}</div>
      <div style="margin-top:14px"><button type="button" class="action sm${Array.isArray(a) ? ' secondary' : ''}" id="orderOk">Порядок верный →</button></div>`;
  }
  if (q.type === 'match') {
    const cur = a && typeof a === 'object' ? a : {};
    const { code, html } = answersHtml(q.rows, own());
    return `<div class="match-list">${q.rows.map((r, i) => `<div class="match-row"><div class="left ${code ? '' : 'plain'}">${html[i]}</div>
      <select class="input ${cur[i] !== undefined && cur[i] !== null ? 'filled' : ''}" data-row="${i}" aria-label="Пара для ${esc(r)}"><option value="">— выберите —</option>${q.choices.map((c, j) => `<option value="${j}" ${cur[i] === j ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>`).join('')}</div>${doneBtn()}`;
  }
  return '';
}

function renderQuestion() {
  const q = S.items[S.current];
  const host = $('#qHost');
  updateProgress();
  if (q.type === 'code') { renderPractice(q, host); return; }
  host.className = 'stage-inner q-enter';
  host.innerHTML = `<div>${eyebrowHtml(q)}<h2 class="q-title">${rich(q.text)}</h2></div>
    ${q.code ? `<div class="q-split"><div class="q-code">${codeWindow(q.code, { lang: langOf(q) })}</div><div id="answerArea">${answerArea(q)}</div></div>` : `<div style="max-width:980px" id="answerArea">${answerArea(q)}</div>`}`;
  bindAnswer(q);
}

function bindAnswer(q) {
  if (q.type !== 'text') return;
  const inp = $('#textAns');
  inp.addEventListener('input', () => setAnswer(q.id, inp.value, 700));
  inp.addEventListener('paste', (e) => reportPaste(e, q));
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(S.current + 1); } });
  if (matchMedia('(pointer: fine)').matches) inp.focus();
}

// Один обработчик на весь контейнер вопросов: он живёт всё время теста.
function bindHost(host) {
  host.addEventListener('click', (e) => {
    const q = S.items[S.current];
    if (e.target.closest('[data-done]')) { go(S.current + 1); return; }
    if (q.type === 'single' || q.type === 'multi') {
      const b = e.target.closest('.option');
      if (b) chooseOption(q, Number(b.dataset.i));
      return;
    }
    if (q.type !== 'order') return;
    const up = e.target.closest('[data-up]');
    const down = e.target.closest('[data-down]');
    const ok = e.target.closest('#orderOk');
    if (!up && !down && !ok) return;
    const seq = Array.isArray(S.answers[q.id]) && S.answers[q.id].length === q.items.length ? [...S.answers[q.id]] : q.items.map((_, i) => i);
    if (up) { const p = Number(up.dataset.up); [seq[p - 1], seq[p]] = [seq[p], seq[p - 1]]; }
    if (down) { const p = Number(down.dataset.down); [seq[p + 1], seq[p]] = [seq[p], seq[p + 1]]; }
    setAnswer(q.id, seq, 300);
    if (ok) { autoNext(150); return; }
    $('#answerArea').innerHTML = answerArea(q);
  });
  host.addEventListener('change', (e) => {
    const q = S.items[S.current];
    const sel = e.target.closest('select[data-row]');
    if (q.type !== 'match' || !sel) return;
    const cur = { ...(S.answers[q.id] || {}) };
    cur[sel.dataset.row] = sel.value === '' ? null : Number(sel.value);
    sel.classList.toggle('filled', sel.value !== '');
    setAnswer(q.id, cur, 300);
    if (q.rows.every((_, i) => cur[i] !== undefined && cur[i] !== null)) autoNext(600);
  });
}

// Автопереход к следующему вопросу после ответа
let autoTimer = null;
function autoNext(delay = 420) {
  clearTimeout(autoTimer);
  const from = S.current;
  if (from >= S.items.length - 1) return;
  autoTimer = setTimeout(() => { if (S.current === from && !S.finishing) go(from + 1); }, delay);
}
const doneBtn = () => (S.current < S.items.length - 1 ? '<div style="margin-top:14px"><button type="button" class="action sm secondary" data-done>Готово →</button></div>' : '');

function chooseOption(q, i) {
  if (i < 0 || i >= q.options.length) return;
  if (q.type === 'single') {
    setAnswer(q.id, i, 200);
    autoNext();
  } else {
    const cur = Array.isArray(S.answers[q.id]) ? [...S.answers[q.id]] : [];
    const k = cur.indexOf(i);
    if (k === -1) cur.push(i); else cur.splice(k, 1);
    setAnswer(q.id, cur.sort((x, y) => x - y), 300);
  }
  const a = S.answers[q.id];
  $$('.option', $('#qHost')).forEach((b) => {
    const j = Number(b.dataset.i);
    const on = q.type === 'single' ? a === j : a.includes(j);
    b.setAttribute('aria-checked', String(on));
    b.querySelector('.key').textContent = on && q.type === 'multi' ? '✓' : KEYS[j];
  });
}

function reportPaste(e, q) {
  const text = e.clipboardData?.getData('text') || '';
  if (text.length >= 40) api('/api/exam/event', { method: 'POST', token, body: { type: 'paste', length: text.length, q: q.id } }).catch(() => {});
}

// ───────────────────────── Практика
const PREVIEW_WIDTHS = [390, 760, 1200];

// Ссылка внутри страницы ученика (02.01): «#разделы» и «index.html» уводили рамку на сам тест, «Загружаю тест…» навсегда. Якоря теперь
// прокручивают, свои файлы никуда не ведут, а ушла на чужой сайт: результат возвращается. База после doctype, иначе страница станет «старой»
const inFrame = (html) => html.replace(/^(?:[^]*?<head(?:\s[^>]*)?>|(?:\s|<!--[^]*?-->)*(?:<!doctype[^>]*>)?)/i, (m) => m + '<base href="about:srcdoc">');
function showPage(frame, html) {
  frame.onload = () => { frame.onload = () => { if (frame.isConnected) showPage(frame, html); }; };
  frame.srcdoc = inFrame(html);
}

function previewDoc(q, code) {
  if (q.mode === 'css') {
    const css = String(code || '').replace(/<\/style/gi, '<\\/style');
    return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;margin:16px;color:#20231d;line-height:1.45}</style><style>${css}</style></head><body>${q.givenHtml}<div style="height:600px"></div></body></html>`;
  }
  return String(code || '') || '<p style="font-family:system-ui;color:#8a917d;padding:20px">Здесь появится результат вашего кода</p>';
}

const MODE_FILE = { html: 'index.html', css: 'styles.css', js: 'script.js', ts: 'index.ts' };
const READ_FILE = { jsx: 'Component.jsx', ts: 'service.ts', js: 'server.js' };
const modeLang = (m) => (m === 'css' || m === 'html' ? m : 'js');
const fileOf = (q) => (q.mode === 'read' ? READ_FILE[q.lang] || 'код' : MODE_FILE[q.mode]);

function renderPractice(q, host) {
  if (q.runnable || q.mode === 'read') return renderCodePractice(q, host);
  const code = S.answers[q.id] ?? q.starter ?? '';
  const pw = Number(ls.get('mlp_pw')) || (matchMedia('(max-width: 760px)').matches ? 390 : q.mode === 'css' ? 760 : 1200);
  const k = S.items.filter((x) => x.type === 'code').indexOf(q) + 1;
  host.className = 'stage-inner top q-enter';
  host.innerHTML = `<div>
      <span class="eyebrow">Практика ${k} / ${S.items.filter((x) => x.type === 'code').length} <span class="dim">· урок ${lessonOf(q)} · ~${q.minutes} мин · ${q.points} ${plural(q.points, "балл", "балла", "баллов")}</span></span>
      <h2 class="title">${esc(q.title)}</h2>
      <p class="lead" style="margin-top:12px">${rich(q.text)}</p>
    </div>
    <div class="practice">
      <div class="stack">
        <div><span class="eyebrow" style="color:var(--muted)">Требования · каждое — равная доля</span>
          <div class="req-list">${q.requirements.map((r, i) => `<div><span class="step-num">${String(i + 1).padStart(2, '0')}</span><span>${rich(r)}</span></div>`).join('')}</div>
        </div>
        ${q.givenHtml ? `<details open><summary>Готовый HTML — менять не нужно</summary>${codeWindow(q.givenHtml, { lang: 'html', label: 'index.html · готово' })}</details>` : ''}
      </div>
      <div>
        <div class="code-window">
          <div class="window-head"><span>${q.mode === 'css' ? 'styles.css' : 'index.html'} · ваш код</span><span><span class="keys"><kbd>Tab</kbd> отступ · </span>автосохранение</span></div>
          <div id="editorHost"></div>
        </div>
        <div class="preview">
          <div class="preview-head"><span>ЖИВОЙ РЕЗУЛЬТАТ</span><span class="spacer"></span>
            <div class="switches" role="group" aria-label="Ширина экрана">${PREVIEW_WIDTHS.map((w) => `<button type="button" class="switch" data-w="${w}" aria-pressed="${w === pw}">${w}px</button>`).join('')}</div>
          </div>
          <div class="frame-host" id="stageFrame"><iframe id="preview" sandbox title="Просмотр результата"></iframe></div>
        </div>
        ${doneBtn()}
      </div>
    </div>`;
  let width = pw;
  const frame = $('#preview');
  const stage = $('#stageFrame');
  const layout = () => {
    const avail = stage.clientWidth || 600;
    const scale = Math.min(1, avail / width);
    frame.style.width = `${width}px`;
    frame.style.height = `${stage.clientHeight / scale}px`;
    frame.style.transform = `scale(${scale})`;
    frame.style.margin = scale < 1 ? '0' : '0 auto';
  };
  let pt = null;
  const editor = createEditor($('#editorHost'), {
    value: code,
    lang: q.mode === 'css' ? 'css' : 'html',
    placeholder: q.mode === 'css' ? '/* Пишите CSS здесь */' : '<!-- Пишите HTML здесь -->',
    onInput: (v) => { setAnswer(q.id, v, 1200); clearTimeout(pt); pt = setTimeout(() => showPage(frame, previewDoc(q, v)), 350); },
    onPaste: (e) => reportPaste(e, q),
  });
  host.querySelector('.switches').addEventListener('click', (e) => {
    const b = e.target.closest('[data-w]');
    if (!b) return;
    width = Number(b.dataset.w);
    ls.set('mlp_pw', String(width));
    $$('.switch', host).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    layout();
  });
  new ResizeObserver(layout).observe(stage);
  layout();
  showPage(frame, previewDoc(q, editor.value));
}

// Практика JS / TS: код запускается на сервере в песочнице — ученик видит консоль и страницу, но не результат критериев.
// Условия функций в части задач записаны комментариями в начальном коде, и в окне редактора строки обрезаны (02.01): показываем и текстом
const notesOf = (q) => {
  const lines = (q.starter || '').split('\n').filter((l) => /^\/\/ /.test(l)).map((l) => l.slice(3));
  return q.runnable && lines.some((l) => l.length > 50) ? '\n' + lines.join('\n').replace(/\n {3,}/g, ' ') : '';
};
// Режим read («исправьте код»: React, Node, NestJS) — тот же экран без запуска.
function renderCodePractice(q, host) {
  const code = S.answers[q.id] ?? q.starter ?? '';
  const k = S.items.filter((x) => x.type === 'code').indexOf(q) + 1;
  const total = S.items.filter((x) => x.type === 'code').length;
  const pageDoc = (html) => `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>body{font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;margin:16px;color:#20231d;line-height:1.45}button{font:inherit;padding:4px 10px;margin:2px}.active{outline:2px solid #6aa400}.error{color:#c8364a}</style></head><body>${html}</body></html>`;
  host.className = 'stage-inner top q-enter';
  host.innerHTML = `<div>
      <span class="eyebrow">Практика ${k} / ${total} <span class="dim">· урок ${esc(String(lessonOf(q)))} · ~${q.minutes} мин · ${q.points} ${plural(q.points, "балл", "балла", "баллов")}</span></span>
      <h2 class="title">${esc(q.title)}</h2>
      <p class="lead" style="margin-top:12px;white-space:pre-line">${(q.text + notesOf(q)).split('\n').map(rich).join('\n')}</p>
    </div>
    <div class="practice">
      <div class="stack">
        <div><span class="eyebrow" style="color:var(--muted)">Требования · каждое — равная доля</span>
          <div class="req-list">${q.requirements.map((r, i) => `<div><span class="step-num">${String(i + 1).padStart(2, '0')}</span><span>${rich(r)}</span></div>`).join('')}</div>
        </div>
        ${q.starter ? `<details><summary>Начальный код, если стёрли его в редакторе</summary>${codeWindow(q.starter, { lang: q.lang || 'js', label: fileOf(q) })}</details>` : ''}
        ${q.page ? `<details><summary>HTML страницы — уже готов</summary>${codeWindow(q.page, { lang: 'html', label: 'index.html · готово' })}</details>` : ''}
        ${q.server ? `<details><summary>Что отвечает сервер</summary>${q.server.map((r) => codeWindow(JSON.stringify(r.body, null, 2), { lang: 'js', label: `GET ${r.url} → ${r.status}` })).join('')}</details>` : ''}
      </div>
      <div>
        <div class="code-window">
          <div class="window-head"><span>${fileOf(q)} · ваш код</span><span>${q.runnable ? '<span class="keys"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> запустить · </span>' : ''}автосохранение</span></div>
          <div id="editorHost"></div>
        </div>
        ${q.runnable ? `<div class="run-bar"><button type="button" class="action" id="runBtn">▶ Запустить</button><span class="note" id="runNote">Запуск показывает вывод console.log и ошибки. Баллы считаются после завершения теста.</span></div>
        ${q.page ? `<div class="preview"><div class="preview-head"><span>СТРАНИЦА ПОСЛЕ ЗАПУСКА</span></div><div class="frame-host" style="height:220px"><iframe id="preview" sandbox title="Страница после запуска" style="width:100%;height:100%"></iframe></div></div>` : ''}
        <div class="console" id="console" aria-live="polite"><div class="console-head">КОНСОЛЬ</div><pre id="consoleOut">Нажмите «▶ Запустить», чтобы проверить код.</pre></div>` : '<p class="note" style="margin-top:12px">Этот код не запускается — исправьте ошибки прямо в нём. Проверка — по требованиям слева после завершения теста.</p>'}
        ${doneBtn()}
      </div>
    </div>`;
  const frame = $('#preview');
  if (frame) showPage(frame, pageDoc(q.page));
  const editor = createEditor($('#editorHost'), {
    value: code,
    lang: q.lang || 'js',
    placeholder: '// Пишите код здесь',
    onInput: (v) => setAnswer(q.id, v, 1200),
    onPaste: (e) => reportPaste(e, q),
  });
  if (!q.runnable) return;
  const run = async () => {
    const btn = $('#runBtn');
    // 25.12: окна этого задания: пока сервер выполняет код, ученик мог перейти к другому, и чужой вывод появлялся там
    const out = $('#consoleOut'), box = $('#console');
    btn.disabled = true;
    out.textContent = 'Выполняется…';
    const look = () => { if (box.isConnected) box.scrollIntoView({ block: 'nearest' }); }; // вывод был ниже экрана (02.01)
    look();
    try {
      const r = await api('/api/exam/run', { method: 'POST', token, body: { itemId: q.id, code: editor.value } });
      const lines = [...r.logs];
      if (r.error) lines.push('⛔ ' + r.error);
      out.textContent = lines.length ? lines.join('\n') : '(код выполнился, в консоль ничего не выведено)';
      box.classList.toggle('has-error', !!r.error);
      look();
      if (frame && r.html !== null) showPage(frame, pageDoc(r.html));
    } catch (e) {
      if (e.finished) return renderDoneAfterFinish();
      out.textContent = e.message;
    }
    btn.disabled = false;
  };
  $('#runBtn').onclick = run;
  host.querySelector('textarea').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
}

// ───────────────────────── Клавиатура
function setupKeys() {
  document.addEventListener('keydown', (e) => {
    if (S.finishing || document.querySelector('.overlay')) return;
    const t = e.target;
    const typing = t.closest?.('input, textarea, select, [contenteditable]');
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    const q = S.items[S.current];
    if (e.key === 'ArrowRight' || (e.key === 'Enter' && q.type !== 'code')) { e.preventDefault(); go(S.current + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(S.current - 1); }
    else if (e.key === 'Escape') toggleNav(false);
    else if ((q.type === 'single' || q.type === 'multi')) {
      const k = e.key.toUpperCase();
      let idx = KEYS.indexOf(k);
      if (idx === -1 && /^[1-8]$/.test(e.key)) idx = Number(e.key) - 1;
      if (idx === -1) idx = 'ФИСВУАПР'.indexOf(k); // те же клавиши в русской раскладке
      if (idx !== -1 && idx < q.options.length) { e.preventDefault(); chooseOption(q, idx); }
    }
  });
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
  if (left < 10 * 60_000 && !S.warned10 && left > 60_000) { S.warned10 = true; toast('Осталось меньше 10 минут — проверьте, что ответили на всё.', 6000); }
  if (left < 60_000 && !S.warned1 && left > 0) { S.warned1 = true; toast('Осталась 1 минута!', 6000); }
  if (left <= 0 && !S.finishing) timeUp();
}

async function timeUp() {
  S.finishing = true;
  // преподаватель мог продлить время в последнюю минуту: спросить срок до отправки (27.12)
  try {
    const st = await api('/api/exam/state', { token, timeout: 6_000 });
    if (st.serverNow) S.offset = st.serverNow - Date.now();
    if (st.status === 'in_progress' && st.deadlineAt - (Date.now() + S.offset) > 1000) { S.state.deadlineAt = st.deadlineAt; S.warned1 = false; S.finishing = false; toast('Преподаватель продлил время.', 6000); if (S.dirty) queueSave(50); return; }
  } catch { /* нет связи — отправляем как раньше */ }
  app.querySelectorAll('textarea, input, select, button').forEach((el) => { el.disabled = true; });
  setSaveState('время вышло — отправляем…', 'busy');
  await sendFinish();
}

async function sendFinish() {
  for (let i = 0; i < 5; i++) {
    try {
      const st = await api('/api/exam/finish', { method: 'POST', token, timeout: 12_000, body: unsaved(copy()) });
      S.state = st;
      S.dirty = false;
      renderDone();
      return;
    } catch (e) {
      if (handleFatal(e)) return;
      if (e.finished) { renderDoneAfterFinish(); return; }
      setSaveState('нет связи, ответы на устройстве: пробуем снова…', 'err');
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
  S.offline = toast('Не удалось связаться с сервером. Не закрывайте страницу и позовите преподавателя — ответы сохранены на устройстве.', 12000);
  S.finishing = false;
  // 25.12: «Завершить» снова нажимается, ответы продолжают сохраняться: раньше после обрыва кнопка оставалась выключенной
  const btn = $('#finishBtn');
  if (btn) btn.disabled = false;
  S.dirty = true;
  queueSave(4000);
  setSaveState('нет связи — ответы на устройстве', 'err');
}

async function finishFlow() {
  const unanswered = S.items.filter((q) => !isAnswered(S.answers[q.id])).length;
  const flagged = S.items.filter((q) => S.flags.has(q.id)).length;
  const ok = await confirmDialog({
    title: 'Завершить тест?',
    text: `${unanswered ? `<p><b>Без ответа: ${unanswered}</b> — за них будет 0 баллов.</p>` : '<p><b>Вы ответили на все вопросы.</b></p>'}
      ${flagged ? `<p>Отложено для проверки: ${flagged}.</p>` : ''}
      <p>После завершения изменить ответы будет нельзя.</p>`,
    ok: 'Завершить тест', cancel: 'Вернуться',
  });
  if (!ok || S.finishing || !$('#finishBtn')) return; // пока окно было открыто, время вышло или тест закончил преподаватель
  S.finishing = true;
  clearTimeout(S.saveTimer);
  $('#finishBtn').disabled = true;
  await sendFinish();
}

async function renderDoneAfterFinish() {
  S.dirty = false;
  S.finishing = true; // клавиши, таймер и отправка ответов больше не нужны
  clearTimeout(S.saveTimer);
  try { S.state = await api('/api/exam/state', { token }); } catch { /* */ }
  renderDone();
}

// ответы без связи, которые до сервера не дошли (27.12): раньше копия с телефона стиралась, а экран писал «Ответы сохранены».
// Копия остаётся: продлит преподаватель время, и страница отправит её сама (initTest)
function unsent(st) {
  const b = stored();
  if (!b || st.rev === undefined || b.rev <= st.rev || b.left && !Object.keys(b.left).length) return '';
  const n = Object.values(b.answers || {}).filter(isAnswered).length - (st.answered || 0);
  return n > 0 ? `не отправлено ответов: ${n}` : 'не отправлены последние исправления';
}
function renderDone() {
  const st = S.state, lost = unsent(st);
  if (!lost) ls.del(backupKey);
  if (st.review) { renderReview(st); return; }
  const late = st.finishReason === 'timeout'; // продлить можно только тест, у которого вышло время
  const reason = { student: 'Вы завершили тест.', timeout: 'Время вышло — тест завершён автоматически.', teacher: 'Тест завершил преподаватель.', not_started: 'Тест закрыт преподавателем до начала.' }[st.finishReason] || 'Тест завершён.';
  document.querySelector('.qnav-backdrop')?.remove();
  app.innerHTML = `<div class="join-page" style="grid-template-rows:minmax(0,1fr) auto">
    <main class="stage"><div class="stage-inner q-enter" style="max-width:900px">
      <div class="big-check">✓</div>
      <div><span class="eyebrow">Итоговый тест / готово</span><h1 class="display">Тест<br><span class="accent">завершён.</span></h1></div>
      <p class="lead">${esc(reason)} ${lost && late ? `Без связи ${lost}. Они остались на этом устройстве: не нажимайте «Выйти» и позовите преподавателя, он может продлить время. Продлит, и тест откроется здесь сам.` : lost ? `После этого ответы не принимаются (${lost}). Всё, что сохранилось раньше, у преподавателя.` : 'Ответы сохранены — результаты сообщит преподаватель.'}</p>
      <div class="row"><span class="pill lime">${esc(st.fullName)}</span>${st.answered !== undefined ? `<span class="pill">ответов: ${st.answered} из ${st.total}</span>` : ''}</div>
      <div><button class="action secondary" id="exit">Выйти</button></div>
    </div></main><footer class="site-footer">${credit()}</footer></div>`;
  $('#exit').onclick = () => { for (const k of [`mlp_cur_${token}`, `mlp_flags_${token}`, 'mlp_token']) ls.del(k); location.replace('/exam/'); };
  // преподаватель продлил время: возвращаемся в тест сами, ученик об этом не знает (02.01). Полчаса: дальше урок уже кончился
  if (late && !S.wait) S.wait = setInterval(async () => {
    if (Date.now() + S.offset - st.finishedAt > 30 * 60_000) return clearInterval(S.wait);
    if (!document.hidden && (await api('/api/exam/state', { token }).catch(() => null))?.status === 'in_progress') { clearInterval(S.wait); location.reload(); }
  }, 15_000);
}

// ───────────────────────── Разбор ошибок (только просмотр)
const STATUS_RU = { correct: ['верно', 'lime'], partial: ['частично', 'orange'], wrong: ['неверно', 'red'], empty: ['нет ответа', ''] };

function reviewItem(it, show) {
  const [st, cls] = STATUS_RU[it.status] || STATUS_RU.empty;
  let body = '';
  if (it.options) {
    const { code, html } = answersHtml(it.options.map((o) => o.text), own());
    body = `<div class="rv-options">${it.options.map((o, i) => {
      const hidden = o.correct === null; // правильные ответы скрыты преподавателем
      const mark = hidden ? (o.picked ? 'picked' : '') : o.correct ? (o.picked ? 'ok' : 'miss') : (o.picked ? 'bad' : '');
      const sign = hidden ? (o.picked ? '●' : KEYS[i]) : o.picked && o.correct ? '✓' : o.picked ? '✕' : o.correct ? '✓' : KEYS[i];
      return `<div class="rv-opt ${mark}"><span class="key">${sign}</span><span class="opt${code ? ' is-code' : ''}">${html[i]}</span>${o.picked ? '<span class="tag">ваш ответ</span>' : o.correct ? '<span class="tag">правильно</span>' : ''}</div>`;
    }).join('')}</div>`;
  } else if (it.type === 'code') {
    body = `${it.studentCode ? codeWindow(it.studentCode, { lang: modeLang(it.mode), label: 'ваш код' }) : '<p class="note">Задание не выполнено.</p>'}
      <div class="rv-checks">${it.checks.map((c) => `<div class="${c.ok ? 'ok' : 'bad'}"><span>${c.ok ? '✓' : '✕'}</span><p>${rich(c.label)}</p></div>`).join('')}</div>
      ${it.solution ? `<details><summary>Как можно было решить</summary>${codeWindow(it.solution, { lang: modeLang(it.mode), label: 'пример решения' })}</details>` : ''}`;
  } else if (it.pairs) {
    body = `<div class="rv-options">${it.pairs.map((p) => `<div class="rv-opt ${p.ok === null ? 'picked' : p.ok ? 'ok' : 'bad'}"><span class="key">${p.ok === null ? '●' : p.ok ? '✓' : '✕'}</span>
      <span class="opt">${answer(p.left)} → ${p.given ? answer(p.given) : 'нет ответа'}${p.right ? `<br><span class="rv-right">Правильно: ${answer(p.right)}</span>` : ''}</span></div>`).join('')}</div>`;
  } else {
    body = `<dl class="rv-ans"><dt>Ваш ответ</dt><dd class="${it.status === 'correct' ? 'ok' : 'bad'}">${it.given ? answer(it.given) : '—'}</dd>
      ${show && it.expected ? `<dt>Правильно</dt><dd class="ok">${answer(it.expected)}</dd>` : ''}</dl>`;
  }
  return `<article class="rv-item st-${it.status}" data-status="${it.status}">
    <div class="rv-head"><span class="eyebrow" style="margin:0">Вопрос ${it.n} <span class="dim">· урок ${it.lesson} · ${esc(it.topicTitle || '')}</span></span>
      <span class="pill ${cls}">${st} · ${num(it.points)} из ${num(it.max)}</span></div>
    <h3>${rich(it.text)}</h3>
    ${it.code ? codeWindow(it.code, { lang: langOf(it) }) : ''}
    ${body}
    ${it.explain ? `<p class="rv-explain">💡 ${rich(it.explain)}</p>` : ''}
  </article>`;
}

function renderReview(st) {
  const r = st.review;
  const first = nameOf(st);
  const mistakes = r.items.filter((x) => x.status !== 'correct');
  let filter = mistakes.length ? 'mistakes' : 'all';
  app.innerHTML = `<div class="join-page" style="grid-template-rows:minmax(0,1fr) auto">
    <main class="stage"><div class="stage-inner top q-enter" style="max-width:980px">
      <div>
        <span class="eyebrow">Разбор ошибок · ${esc(st.sessionTitle)}</span>
        <h1 class="display">${esc(first)},<br><span class="accent">${num(r.percent)}% · ${esc(r.grade)}</span></h1>
        <p class="lead" style="margin-top:14px">Набрано ${num(r.total)} из ${num(r.max)} баллов. Это только просмотр — изменить ответы нельзя, результат сохранён у преподавателя.</p>
      </div>
      ${r.weak.length ? `<section><span class="eyebrow" style="color:var(--muted)">Что повторить в первую очередь</span>
        <div class="instruction-rows">${r.weak.slice(0, 8).map((k, i) => `<div><span class="step-num">${String(i + 1).padStart(2, '0')}</span><p><b>${esc(k.title)}</b> — ${num(k.percent)}%. ${esc(k.advice)}</p></div>`).join('')}</div></section>` : '<div class="callout">Все темы на уровне 60% и выше — отличный результат.</div>'}
      ${r.showAnswers ? '' : '<div class="callout orange">Правильные ответы преподаватель разберёт на уроке. Здесь видно, где были ошибки.</div>'}
      <div class="row rv-tabs" role="tablist">
        <button class="text-btn" data-f="mistakes" aria-pressed="${filter === 'mistakes'}">Ошибки и пропуски · ${mistakes.length}</button>
        <button class="text-btn" data-f="all" aria-pressed="${filter === 'all'}">Все вопросы · ${r.items.length}</button>
        <span class="spacer"></span>
        <button class="action secondary sm" id="exit">Выйти</button>
      </div>
      <div id="rvList" class="rv-list"></div>
    </div></main><footer class="site-footer">${credit()}</footer></div>`;
  const draw = () => {
    const list = filter === 'mistakes' ? mistakes : r.items;
    $('#rvList').innerHTML = list.length ? list.map((it) => reviewItem(it, r.showAnswers)).join('') : '<div class="callout">Ошибок нет — все ответы верные.</div>';
    $$('.rv-tabs [data-f]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === filter)));
  };
  $$('.rv-tabs [data-f]').forEach((b) => { b.onclick = () => { filter = b.dataset.f; draw(); }; });
  $('#exit').onclick = () => { ls.del('mlp_token'); location.replace('/exam/'); };
  draw();
}

// ───────────────────────── Уходы со вкладки
function setupAwayTracking() {
  // Цифры считает сервер; здесь только показываем и сообщаем о событиях.
  const apply = (r) => { if (r?.finished && $('#timer') && !S.finishing) renderDoneAfterFinish(); else if (r && Number.isFinite(r.blurCount)) { S.awayCount = r.blurCount; S.awayMs = r.blurMs; renderAway(); } };
  // по очереди: «вернулся» раньше «ушёл» сервер пропускал, и уходом считалось всё время до следующего возвращения (27.12). Закрытие страницы не ждёт
  let queue = Promise.resolve();
  const post = (body) => api('/api/exam/event', { method: 'POST', token, body, keepalive: true, timeout: 10_000 }).then(apply);
  const send = (body) => {
    if (body.type === 'leave') return post(body).catch(() => {});
    const at = Date.now();
    S.queued++;
    // нет связи: повторяем, пока не дойдёт (02.01). Потерянное «вернулся» превращало в уход всю дальнейшую работу
    queue = queue.then(async () => {
      while (!S.finishing) {
        try { await post({ ...body, ago: Date.now() - at }); break; } catch (e) { if (!e.network) break; await new Promise((r) => setTimeout(r, 4000)); }
      }
      S.queued--;
    });
  };
  const goAway = () => {
    if (S.away || S.finishing || S.unloading || !active()) return;
    S.away = Date.now();
    S.awayCount++;
    renderAway();
    send({ type: 'away' });
  };
  const comeBack = () => {
    if (S.finishing) return;
    if (!active()) return reopen(); // пока сюда не смотрели, тест шёл в другой вкладке
    if (!S.away) return;
    const ms = Date.now() - S.away;
    S.away = null;
    send({ type: 'back' });
    if (ms > 1500) toast(`Вы были вне страницы теста ${fmtAway(ms)}. Преподаватель это видит.`, 4500);
  };
  // Закрытие/перезагрузка — не уход сразу: сервер засчитает, если вернулись позже чем через 10 секунд
  window.addEventListener('pagehide', () => { if (!S.finishing && !S.away && active()) { S.unloading = true; send({ type: 'leave' }); } });
  document.addEventListener('visibilitychange', () => (document.hidden ? goAway() : comeBack()));
  window.addEventListener('blur', () => {
    setTimeout(() => { if (document.activeElement?.tagName !== 'IFRAME' && !document.hasFocus()) goAway(); }, 50);
  });
  window.addEventListener('focus', () => { if (!document.hidden) comeBack(); });
  // Страница открыта заново — закрываем незавершённый уход (если был)
  if (active()) send({ type: 'back' });
}

load();
