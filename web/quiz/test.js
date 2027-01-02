// Тест ученика: вопрос → ответ → следующий. В конце — разбор и «Пройти ещё раз».
import { $, $$, api, esc, textHtml, answersHtml, codeBlock, store, confirmDialog, toast, busy } from '/app/core.js';

// тест у каждой вкладки свой (02.01: начали второй урок в соседней вкладке, и обновление первой открывало уже его)
const mine = { get() { try { return sessionStorage.getItem('mlq_token'); } catch { return null; } }, set(v) { try { sessionStorage.setItem('mlq_token', v); } catch { /* приватный режим */ } } };
// за общий компьютер сел другой ученик (02.01): ключ теста лежит в памяти вкладки, и ответы шли бы в чужой тест. whose: кто здесь был, когда вкладка открылась
const whose = (t) => { try { const [k, w] = (sessionStorage.getItem('mlq_who') || '').split('|'); if (k === t) return w; sessionStorage.setItem('mlq_who', `${t}|${store.get('mlp_who') || ''}`); } catch { /* приватный режим */ } return ''; };
const gone = () => { const t = mine.get(), w = t && whose(t); return !!t && (!store.get('mlq_token') || !!w && !!store.get('mlp_who') && store.get('mlp_who') !== w); };
if (gone()) mine.set('');
let token = mine.get() || store.get('mlq_token');
if (token) { mine.set(token); whose(token); } else location.replace('/quiz/');

let state = null;
let index = 0;
let draft = []; // выбранные варианты текущего вопроса
const lang = () => (/^(html|review)\//.test(String(state?.lessonId)) ? undefined : 'js'); // подсветка кода по треку урока
// код в банке чаще без обратных кавычек: узнаём его сами (02.01)
const text = (s) => textHtml(s, { lang: lang() });
const options = (list) => { const a = answersHtml(list, { lang: lang() }); return a.code ? a.html.map((h) => `<code class="inline-code">${h}</code>`) : a.html; };

// «Назад» вернуло страницу из памяти браузера, а ученик за это время вышел или вошёл другой: чужой тест не показываем (02.01)
const reopen = () => { mine.set(''); if (state?.lessonId) location.replace(`/quiz/?lesson=${state.lessonId}&me=1&ask=1`); else location.reload(); };
addEventListener('pageshow', (e) => { if (e.persisted) { if (gone()) reopen(); else if (mine.get() !== token) location.reload(); } });
// то же в соседней вкладке, пока эта открыта. Разбор сданного теста остаётся на экране
addEventListener('storage', () => { if (token && state?.status !== 'done' && gone()) reopen(); });

async function load() {
  try {
    state = await api('/api/lesson/state', { token });
  } catch (e) {
    if (e.status === 401) { mine.set(''); store.del('mlq_token'); location.replace('/quiz/'); return; }
    $('#app').innerHTML = `<div class="center-wrap qz-center"><p class="error">${esc(e.message)}</p><button class="action" onclick="location.reload()">Обновить</button></div>`;
    return;
  }
  if (state.status === 'done') return renderReview();
  const first = state.questions.findIndex((q) => !q.choice.length);
  index = first === -1 ? state.questions.length : first;
  render(false);
  // подсказки ученику (16.11): один раз при первом тесте; «?» в шапке — снова
  import('/app/tours.js').then((m) => m.tourFor('quiz-test', { delay: 900, ready: () => !!document.querySelector('.qz-options') })).catch(() => { /* */ });
}

const ELSEWHERE = 'Тест уже завершён в другой вкладке или на другом устройстве: ответы после этого не засчитываются.';
// перед завершением сверяемся с сервером: часть ответов могла уйти из другой вкладки (02.01: «без ответа 7», а сохранены были 4)
async function sync() {
  const now = await api('/api/lesson/state', { token, timeout: 12_000 }).catch(() => null);
  if (!now || state.status === 'done') return;
  if (now.status === 'done') { state = now; renderReview(); scrollTo(0, 0); return toast(ELSEWHERE); }
  let changed = false;
  for (const q of now.questions) { const old = state.questions.find((x) => x.id === q.id); if (old && String(old.choice) !== String(q.choice)) { old.choice = q.choice; changed = true; } }
  if (changed && index >= state.questions.length) renderFinish();
}
// общий компьютер: тест открылся сразу, а сидит другой ученик. Ответы уже есть: поздно менять, кто их дал
const notMe = () => {
  if (!state.cabinet || answered()) return '';
  let from = ''; try { from = sessionStorage.getItem('mlq_from') || ''; } catch { /* приватный режим */ }
  const q = new URLSearchParams(from); q.set('lesson', state.lessonId); if (!q.get('g')) q.set('me', '1'); q.set('ask', 'who');
  return `<a class="qz-not" href="/quiz/?${esc(String(q))}">Не вы?</a>`;
};
const answered = () => state.questions.filter((q) => q.choice.length).length;

function header() {
  const tiles = state.questions.map((q, i) => `<button class="qz-dot${q.choice.length ? ' done' : ''}${i === index ? ' now' : ''}" data-go="${i}" aria-label="Вопрос ${i + 1}">${i + 1}</button>`).join('');
  return `<header class="qz-top">
    <div class="qz-title"><span class="eyebrow" style="margin:0">${esc(state.title)}</span><span class="qz-who"><b>${esc(state.name)}</b>${notMe()}</span></div>
    <button type="button" class="qz-help" id="qzHelp" aria-label="Подсказки: что здесь и зачем">?</button>
    <div class="qz-dots">${tiles}<button class="qz-dot fin${index === state.questions.length ? ' now' : ''}" data-go="${state.questions.length}" aria-label="Завершение">✓</button></div>
  </header>`;
}

// новый вопрос: фокус на нём, варианты следующие по Tab, и программа чтения с экрана его произносит (02.01: фокус сбрасывался в начало страницы). Страница с начала: на низком экране вопрос оставался под шапкой
function focusTitle() { scrollTo(0, 0); const h = $('.qz-q'); h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); }

function render(moved = true) {
  if (index >= state.questions.length) { renderFinish(); if (moved) focusTitle(); return; }
  const q = state.questions[index];
  draft = [...(q.draft || q.choice)]; // отмечено, но не отправлено: при возврате к вопросу отметка на месте (02.01)
  const multi = q.type === 'multi';
  const last = state.questions.every((x) => x === q || x.choice.length);
  $('#app').innerHTML = header() + `<main class="qz-main">
    <div class="qz-card">
      <div class="qz-num">Вопрос ${index + 1} из ${state.questions.length}${multi ? ' · <b>выберите все верные</b>' : ''}</div>
      <h1 class="qz-q">${text(q.text)}</h1>
      ${q.code ? codeBlock(q.code, lang()) : ''}
      <div class="qz-options" role="${multi ? 'group' : 'radiogroup'}">
        ${options(q.options).map((o, i) => `<button class="qz-opt" data-opt="${i}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="false"><span class="qz-mark">${multi ? '' : String.fromCharCode(65 + i)}</span><span>${o}</span></button>`).join('')}
      </div>
      <div class="qz-nav">
        <button class="action ghost" data-go="${index - 1}" ${index === 0 ? 'disabled' : ''}>← Назад</button>
        <button class="action ghost" data-go="${index + 1}">Пропустить</button>
        <button class="action" id="answer">${last ? 'Ответить и закончить' : 'Ответить →'}</button>
      </div>
    </div>
  </main>`;
  paintOptions();
  bindCommon();
  if (moved) focusTitle();
  $$('.qz-opt').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.opt);
    if (multi) draft = draft.includes(i) ? draft.filter((x) => x !== i) : [...draft, i];
    else draft = [i];
    q.draft = draft;
    paintOptions();
  }));
  $('#answer').onclick = () => save(q);
}

function paintOptions() {
  $$('.qz-opt').forEach((b) => {
    const on = draft.includes(Number(b.dataset.opt));
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
  });
  $('#answer').disabled = !draft.length || saving;
}

// 25.12: пока ответ отправляется, вопрос могли сменить («Пропустить», номер вверху) или отметить другой вариант: запоминаем
// отправленный выбор. Раньше в вопрос записывался выбор уже другого экрана (сохранённый ответ выглядел пропущенным), и ученика перебрасывало
let saving = false;
async function save(q) {
  if (!draft.length || saving) return;
  const choice = [...draft];
  saving = true;
  const back = busy($('#answer'), 'Сохраняю…');
  try {
    await api('/api/lesson/answer', { method: 'PUT', token, timeout: 12_000, body: { id: q.id, choice } });
    saving = false; back();
    q.choice = choice;
    if (String(q.draft) === String(choice)) q.draft = null;
    if (state.questions[index] !== q || String(draft) !== String(choice)) { repaintDots(); return; } // уже на другом вопросе или передумал: остаёмся здесь
    // следующий вопрос без ответа (или финиш)
    const next = state.questions.findIndex((x, i) => i > index && !x.choice.length);
    index = next === -1 ? (answered() === state.questions.length ? state.questions.length : state.questions.findIndex((x) => !x.choice.length)) : next;
    render();
  } catch (e) {
    saving = false; back();
    if (e.finished) { await load(); return toast(ELSEWHERE); }
    const here = state.questions[index] === q;
    toast(here ? e.message : `Ответ на вопрос ${state.questions.indexOf(q) + 1} не сохранён: ${e.message}`);
    if (index < state.questions.length) $('#answer').disabled = !draft.length;
  }
}
// ответ сохранился, когда ученик уже на другом экране: отметить номер вверху, выбранное на этом вопросе не трогать
function repaintDots() {
  if (index >= state.questions.length) return renderFinish();
  $$('.qz-dot').forEach((b) => { if (state.questions[Number(b.dataset.go)]?.choice.length) b.classList.add('done'); });
  $('#answer').disabled = !draft.length;
}

function renderFinish() {
  const left = state.questions.map((q, i) => (q.choice.length ? null : i + 1)).filter(Boolean);
  $('#app').innerHTML = header() + `<main class="qz-main"><div class="qz-card qz-finish">
    <span class="eyebrow">Завершение теста</span>
    <h1 class="qz-q">Отвечено ${answered()} из ${state.questions.length}</h1>
    ${left.length ? `<p class="lead qz-left">Без ответа: ${left.map((n) => `<button class="text-btn" data-go="${n - 1}">вопрос ${n}</button>`).join('')}</p>` : '<p class="lead">Все ответы сохранены. Завершите тест — сразу увидите разбор.</p>'}
    <button class="action big" id="finish" style="margin-top:20px">Завершить и посмотреть разбор</button>
  </div></main>`;
  bindCommon();
  $('#finish').onclick = async () => {
    if (left.length && !(await confirmDialog({ title: 'Завершить тест?', text: `<p class="note">Без ответа осталось ${left.length}. Они будут засчитаны как неверные.</p>`, ok: 'Завершить' }))) return;
    finish();
  };
}

async function finish() {
  const back = busy($('#finish'), 'Считаю результат…'); // и второе нажатие не пройдёт
  try {
    state = await api('/api/lesson/finish', { method: 'POST', token });
    renderReview();
    scrollTo(0, 0);
  } catch (e) {
    toast(e.message); back();
  }
}

function bindCommon() {
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.go);
    if (i < 0 || i > state.questions.length) return;
    index = i;
    render();
    if (i === state.questions.length) sync();
  }));
}

// ───────── Разбор
function renderReview() {
  const r = state.review;
  const grade = r.percent >= 80 ? 'good' : r.percent >= 60 ? 'mid' : 'bad';
  const hist = state.history || [];
  const trail = hist.length > 1 ? `<p class="qz-trail">Попытка ${hist.length}: ${hist.map((p, i) => `<span class="${i === hist.length - 1 ? 'now' : ''}">${p}%</span>`).join(' → ')}${state.cabinet ? '. В оценку за урок идёт первая' : ''}</p>` : '';
  const repeat = r.repeat.length
    ? `<section class="qz-repeat"><h2>Повторите</h2>${r.repeat.map((w) => `<a class="qz-rep" href="${esc(w.slideUrl || state.lessonUrl || '#')}" target="_blank" rel="noopener"><span>${esc(w.skill)}</span><b>${w.slide ? 'слайд →' : 'урок →'}</b></a>`).join('')}</section>`
    : '<section class="qz-repeat"><h2>Отлично!</h2><p class="note">Всё верно. Так держать.</p></section>';
  const items = r.items.map((it, n) => {
    const opts = options(it.options).map((o, i) => {
      const right = it.correct.includes(i), chosen = it.chosen.includes(i);
      return `<div class="qz-ropt${right ? ' right' : ''}${chosen && !right ? ' wrong' : ''}"><span>${right ? '✓' : chosen ? '✗' : ''}</span><span>${o}</span>${chosen ? '<em>ваш ответ</em>' : right && it.chosen.length && it.correct.length > 1 ? '<em>вы не отметили</em>' : ''}</div>`;
    }).join('');
    const cls = it.ok ? 'good' : 'bad';
    return `<article class="qz-ritem ${cls}">
      <div class="qz-rhead"><span>Вопрос ${n + 1}</span><span class="qz-tag ${cls}">${it.ok ? 'Верно' : it.chosen.length ? 'Неверно' : 'Без ответа'}</span></div>
      <h3>${text(it.text)}</h3>
      ${it.code ? codeBlock(it.code, lang()) : ''}
      <div class="qz-ropts">${opts}</div>
      ${it.explain ? `<p class="qz-explain">${text(it.explain)}</p>` : ''}
      ${it.slideUrl && !it.ok ? `<a class="text-btn" href="${esc(it.slideUrl)}" target="_blank" rel="noopener">Открыть слайд: ${esc(it.skill)} →</a>` : ''}
    </article>`;
  }).join('');
  // ученик вошёл: дальше в кабинет, там его уроки; /quiz/ забыл бы, кто он (02.01). Домашнее открывает лучшая попытка
  const lesson = `/me/lesson/${esc(state.lessonId)}`, home = /^review/.test(state.lessonId) ? '/me/' : lesson;
  const open = Math.max(r.percent, ...hist) >= 100, ready = state.cabinet && state.homework && open;
  const again = ready
    ? `<div class="qz-again"><a class="action big" href="${lesson}#homework">Открыть домашнее задание</a><button class="action secondary big" data-retake>Пройти ещё раз</button></div>`
    : `<div class="qz-again"><button class="action big" data-retake>Пройти ещё раз</button><a class="action secondary big" href="${state.cabinet ? home : '/quiz/'}">${state.cabinet ? 'В кабинет' : 'Другой урок'}</a></div>`;
  // тест урока открывает домашнее задание, когда все ответы верные (22.12, SPEC.md §7.35): ученик сразу видит, открыто ли оно
  const hw = !state.homework ? '' : ready
    ? `<p class="qz-hw open">${r.percent >= 100 ? 'Все ответы верные: домашнее задание открыто.' : 'Домашнее задание уже открыто: засчитана ваша лучшая попытка.'}</p>`
    : open ? `<p class="qz-hw">Все ответы верные. Домашнее задание ждёт в кабинете. Если оно там закрыто, пройдите тест из кабинета: так результат точно запишется вам. <a href="${lesson}">Открыть кабинет →</a></p>`
    : '<p class="qz-hw">Домашнее задание откроется, когда ответите верно на все вопросы. Посмотрите разбор ниже и пройдите тест ещё раз.</p>';
  $('#app').innerHTML = `<main class="qz-review">
    <header class="qz-score ${grade}">
      <span class="eyebrow">${esc(state.title)} · ${esc(state.name)}</span>
      <div class="qz-big"><b>${r.percent}%</b><span>${r.right} из ${r.total} верно</span></div>
      ${trail}
      ${hw}
      ${again}
    </header>
    ${repeat}
    <section class="qz-ritems">${items}</section>
    <div class="qz-end">${again}${state.lessonUrl ? `<a class="action ghost" href="${esc(state.lessonUrl)}" target="_blank" rel="noopener">Открыть презентацию урока</a>` : ''}</div>
  </main>`;
  $$('[data-retake]').forEach((b) => b.addEventListener('click', retake));
}

async function retake() {
  const off = (v) => $$('[data-retake]').forEach((b) => { b.disabled = v; });
  off(true);
  try {
    const r = await api('/api/lesson/retake', { method: 'POST', token });
    token = r.token;
    store.set('mlq_token', token); mine.set(token);
    await load();
    scrollTo(0, 0);
  } catch (e) { toast(e.message); off(false); }
}

document.addEventListener('keydown', (e) => {
  if (!state || state.status === 'done' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea')) return; // Ctrl+C это «скопировать», а не вариант C (02.01)
  const q = state.questions[index];
  if (!q) return;
  const key = e.key.toLowerCase(), n = key.length === 1 ? Math.max('abcdef'.indexOf(key), 'фисвуа'.indexOf(key)) : -1; // те же клавиши в русской раскладке
  if (n >= 0 && n < q.options.length) $$('.qz-opt')[n]?.click();
  // Enter на отмеченном варианте отвечает, на неотмеченном отмечает его: так работает сама кнопка
  const on = e.target.closest('button');
  if (e.key === 'Enter' && draft.length && (!on || on.matches('.qz-opt.on'))) { e.preventDefault(); $('#answer')?.click(); }
});

document.addEventListener('click', (e) => { if (e.target.closest('#qzHelp') && window.mlTour) window.mlTour.show(); });
load();
