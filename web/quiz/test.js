// Тест ученика: вопрос → ответ → следующий. В конце — разбор и «Пройти ещё раз».
import { $, $$, api, esc, rich, codeBlock, store, confirmDialog, toast } from '/app/core.js';

let token = store.get('mlq_token');
if (!token) location.replace('/quiz/');

let state = null;
let index = 0;
let draft = []; // выбранные варианты текущего вопроса
const lang = () => (/^(html|review)\//.test(String(state?.lessonId)) ? undefined : 'js'); // подсветка кода по треку урока

async function load() {
  try {
    state = await api('/api/lesson/state', { token });
  } catch (e) {
    if (e.status === 401) { store.del('mlq_token'); location.replace('/quiz/'); return; }
    $('#app').innerHTML = `<div class="center-wrap qz-center"><p class="error">${esc(e.message)}</p><button class="action" onclick="location.reload()">Обновить</button></div>`;
    return;
  }
  if (state.status === 'done') return renderReview();
  const first = state.questions.findIndex((q) => !q.choice.length);
  index = first === -1 ? state.questions.length : first;
  render();
  // подсказки ученику (16.11): один раз при первом тесте; «?» в шапке — снова
  import('/app/tours.js').then((m) => m.tourFor('quiz-test', { delay: 900, ready: () => !!document.querySelector('.qz-options') })).catch(() => { /* */ });
}

const answered = () => state.questions.filter((q) => q.choice.length).length;

function header() {
  const tiles = state.questions.map((q, i) => `<button class="qz-dot${q.choice.length ? ' done' : ''}${i === index ? ' now' : ''}" data-go="${i}" aria-label="Вопрос ${i + 1}">${i + 1}</button>`).join('');
  return `<header class="qz-top">
    <div class="qz-title"><span class="eyebrow" style="margin:0">${esc(state.title)}</span><b>${esc(state.name)}</b></div>
    <button type="button" class="qz-help" id="qzHelp" aria-label="Подсказки: что здесь и зачем">?</button>
    <div class="qz-dots">${tiles}<button class="qz-dot fin${index === state.questions.length ? ' now' : ''}" data-go="${state.questions.length}" aria-label="Завершение">✓</button></div>
  </header>`;
}

function render() {
  if (index >= state.questions.length) return renderFinish();
  const q = state.questions[index];
  draft = [...q.choice];
  const multi = q.type === 'multi';
  const last = index === state.questions.length - 1;
  $('#app').innerHTML = header() + `<main class="qz-main">
    <div class="qz-card">
      <div class="qz-num">Вопрос ${index + 1} из ${state.questions.length}${multi ? ' · <b>выберите все верные</b>' : ''}</div>
      <h1 class="qz-q">${rich(q.text)}</h1>
      ${q.code ? codeBlock(q.code, lang()) : ''}
      <div class="qz-options" role="${multi ? 'group' : 'radiogroup'}">
        ${q.options.map((o, i) => `<button class="qz-opt" data-opt="${i}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="false"><span class="qz-mark">${multi ? '' : String.fromCharCode(65 + i)}</span><span>${rich(o)}</span></button>`).join('')}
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
  $$('.qz-opt').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.opt);
    if (multi) draft = draft.includes(i) ? draft.filter((x) => x !== i) : [...draft, i];
    else draft = [i];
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
  $('#answer').disabled = true;
  try {
    await api('/api/lesson/answer', { method: 'PUT', token, timeout: 12_000, body: { id: q.id, choice } });
    saving = false;
    q.choice = choice;
    if (state.questions[index] !== q || String(draft) !== String(choice)) { repaintDots(); return; } // уже на другом вопросе или передумал: остаёмся здесь
    // следующий вопрос без ответа (или финиш)
    const next = state.questions.findIndex((x, i) => i > index && !x.choice.length);
    index = next === -1 ? (answered() === state.questions.length ? state.questions.length : state.questions.findIndex((x) => !x.choice.length)) : next;
    render();
  } catch (e) {
    saving = false;
    if (e.finished) return load();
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
    <span class="eyebrow">Почти всё</span>
    <h1 class="qz-q">Отвечено ${answered()} из ${state.questions.length}</h1>
    ${left.length ? `<p class="lead">Без ответа: ${left.map((n) => `<button class="text-btn" data-go="${n - 1}">вопрос ${n}</button>`).join(', ')}.</p>` : '<p class="lead">Все ответы сохранены. Завершите тест — сразу увидите разбор.</p>'}
    <button class="action big" id="finish" style="margin-top:20px">Завершить и посмотреть разбор</button>
  </div></main>`;
  bindCommon();
  $('#finish').onclick = async () => {
    if (left.length && !(await confirmDialog({ title: 'Завершить тест?', text: `<p class="note">Без ответа осталось ${left.length}. Они будут засчитаны как неверные.</p>`, ok: 'Завершить' }))) return;
    finish();
  };
}

async function finish() {
  $('#finish').disabled = true; // второе нажатие, пока считается разбор
  try {
    state = await api('/api/lesson/finish', { method: 'POST', token });
    renderReview();
    scrollTo(0, 0);
  } catch (e) {
    toast(e.message);
    if ($('#finish')) $('#finish').disabled = false;
  }
}

function bindCommon() {
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.go);
    if (i < 0 || i > state.questions.length) return;
    index = i;
    render();
  }));
}

// ───────── Разбор
function renderReview() {
  const r = state.review;
  const grade = r.percent >= 80 ? 'good' : r.percent >= 60 ? 'mid' : 'bad';
  const hist = state.history || [];
  const trail = hist.length > 1 ? `<p class="qz-trail">Попытка ${hist.length}: ${hist.map((p, i) => `<span class="${i === hist.length - 1 ? 'now' : ''}">${p}%</span>`).join(' → ')}</p>` : '';
  const repeat = r.repeat.length
    ? `<section class="qz-repeat"><h2>Повторите</h2>${r.repeat.map((w) => `<a class="qz-rep" href="${esc(w.slideUrl || state.lessonUrl || '#')}" target="_blank" rel="noopener"><span>${esc(w.skill)}</span><b>${w.slide ? 'слайд ' + w.slide + ' →' : 'урок →'}</b></a>`).join('')}</section>`
    : '<section class="qz-repeat"><h2>Отлично!</h2><p class="note">Всё верно. Так держать.</p></section>';
  const items = r.items.map((it, n) => {
    const opts = it.options.map((o, i) => {
      const right = it.correct.includes(i), chosen = it.chosen.includes(i);
      return `<div class="qz-ropt${right ? ' right' : ''}${chosen && !right ? ' wrong' : ''}"><span>${right ? '✓' : chosen ? '✗' : ''}</span><span>${rich(o)}</span>${chosen ? '<em>ваш ответ</em>' : ''}</div>`;
    }).join('');
    const cls = it.ok ? 'good' : 'bad';
    return `<article class="qz-ritem ${cls}">
      <div class="qz-rhead"><span>Вопрос ${n + 1}</span><span class="qz-tag ${cls}">${it.ok ? 'Верно' : it.chosen.length ? 'Неверно' : 'Без ответа'}</span></div>
      <h3>${rich(it.text)}</h3>
      ${it.code ? codeBlock(it.code, lang()) : ''}
      <div class="qz-ropts">${opts}</div>
      ${it.explain ? `<p class="qz-explain">${rich(it.explain)}</p>` : ''}
      ${it.slideUrl && !it.ok ? `<a class="text-btn" href="${esc(it.slideUrl)}" target="_blank" rel="noopener">Открыть слайд ${it.slide} — ${esc(it.skill)} →</a>` : ''}
    </article>`;
  }).join('');
  const again = `<div class="qz-again"><button class="action big" data-retake>Пройти ещё раз</button><a class="action secondary big" href="/quiz/">Другой урок</a></div>`;
  // тест урока открывает домашнее задание, когда все ответы верные (22.12, SPEC.md §7.35): ученик сразу видит, открыто ли оно
  const hw = !state.homework ? '' : r.percent >= 100
    ? `<p class="qz-hw open">Все ответы верные: домашнее задание открыто. <a href="/me/lesson/${esc(state.lessonId)}">Открыть в кабинете →</a></p>`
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
    store.set('mlq_token', token);
    await load();
    scrollTo(0, 0);
  } catch (e) { toast(e.message); off(false); }
}

document.addEventListener('keydown', (e) => {
  if (!state || state.status === 'done' || e.target.closest('input, textarea')) return;
  const q = state.questions[index];
  if (!q) return;
  const n = 'abcdef'.indexOf(e.key.toLowerCase());
  if (n >= 0 && n < q.options.length) $$('.qz-opt')[n]?.click();
  if (e.key === 'Enter' && draft.length && !e.target.closest('button')) $('#answer')?.click();
});

document.addEventListener('click', (e) => { if (e.target.closest('#qzHelp') && window.mlTour) window.mlTour.show(); });
load();
