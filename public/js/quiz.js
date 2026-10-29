// Тест ученика: вопрос → ответ → «насколько уверен» → следующий. В конце — разбор.
import { $, $$, api, esc, rich, codeBlock, store, confirmDialog, toast } from './common.js';

const token = store.get('mlq_token');
if (!token) location.replace('/');

const CONF = [
  ['sure', 'Уверен(а)', 'знаю точно'],
  ['doubt', 'Сомневаюсь', 'скорее так'],
  ['guess', 'Угадываю', 'не знаю'],
];
const KIND = {
  know: ['Знаю', 'good', 'верно и уверенно'],
  unsure: ['Неуверенно', 'mid', 'верно, но сомневались'],
  miscon: ['Уверенно ошиблись', 'bad', 'стоит разобраться в первую очередь'],
  gap: ['Не знали', 'gap', 'неверно, и вы это чувствовали'],
};

let state = null;
let index = 0;
let draft = []; // выбранные варианты текущего вопроса, до отметки уверенности
let timer = null;
let deadline = 0;

async function load() {
  try {
    state = await api('/api/student/state', { token });
  } catch (e) {
    if (e.status === 401) { store.del('mlq_token'); location.replace('/'); return; }
    $('#app').innerHTML = `<div class="center-wrap qz-center"><p class="error">${esc(e.message)}</p><button class="action" onclick="location.reload()">Обновить</button></div>`;
    return;
  }
  if (state.status === 'done') return renderReview();
  deadline = Date.now() + state.leftMs;
  const first = state.questions.findIndex((q) => !q.conf);
  index = first === -1 ? state.questions.length : first;
  startTimer();
  render();
}

function startTimer() {
  clearInterval(timer);
  timer = setInterval(tick, 500);
}

function tick() {
  const left = deadline - Date.now();
  const el = $('#timer');
  if (el) {
    const s = Math.max(0, Math.ceil(left / 1000));
    el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    el.classList.toggle('warn', s <= 60);
  }
  if (left <= 0) { clearInterval(timer); finish(true); }
}

const answered = () => state.questions.filter((q) => q.conf).length;

function header() {
  const tiles = state.questions.map((q, i) => `<button class="qz-dot${q.conf ? ' done' : ''}${i === index ? ' now' : ''}" data-go="${i}" aria-label="Вопрос ${i + 1}">${i + 1}</button>`).join('');
  return `<header class="qz-top">
    <div class="qz-title"><span class="eyebrow" style="margin:0">${esc(state.title)}</span><b>${esc(state.name)}</b></div>
    <div class="qz-dots">${tiles}<button class="qz-dot fin${index === state.questions.length ? ' now' : ''}" data-go="${state.questions.length}" aria-label="Завершение">✓</button></div>
    <div class="qz-timer" id="timer">—</div>
  </header>`;
}

function render() {
  if (index >= state.questions.length) return renderFinish();
  const q = state.questions[index];
  draft = [...q.choice];
  const multi = q.type === 'multi';
  $('#app').innerHTML = header() + `<main class="qz-main">
    <div class="qz-card">
      <div class="qz-num">Вопрос ${index + 1} из ${state.questions.length}${multi ? ' · <b>выберите все верные</b>' : ''}</div>
      <h1 class="qz-q">${rich(q.text)}</h1>
      ${q.code ? codeBlock(q.code) : ''}
      <div class="qz-options" role="${multi ? 'group' : 'radiogroup'}">
        ${q.options.map((o, i) => `<button class="qz-opt" data-opt="${i}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="false"><span class="qz-mark">${multi ? '' : String.fromCharCode(65 + i)}</span><span>${rich(o)}</span></button>`).join('')}
      </div>
      <div class="qz-conf" id="conf">
        <p>Насколько вы уверены в ответе?</p>
        <div class="qz-conf-row">${CONF.map(([k, t, s]) => `<button class="qz-cbtn ${k}${q.conf === k ? ' on' : ''}" data-conf="${k}"><b>${t}</b><small>${s}</small></button>`).join('')}</div>
      </div>
      <div class="qz-nav">
        <button class="action ghost" data-go="${index - 1}" ${index === 0 ? 'disabled' : ''}>← Назад</button>
        <span class="muted small">Ответ сохраняется, когда вы отметите уверенность</span>
        <button class="action ghost" data-go="${index + 1}">Пропустить →</button>
      </div>
    </div>
  </main>`;
  paintOptions(multi);
  bindCommon();
  tick();
  $$('.qz-opt').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.opt);
    if (multi) draft = draft.includes(i) ? draft.filter((x) => x !== i) : [...draft, i];
    else draft = [i];
    paintOptions(multi);
  }));
  $$('.qz-cbtn').forEach((b) => b.addEventListener('click', () => save(q, b.dataset.conf)));
}

function paintOptions() {
  $$('.qz-opt').forEach((b) => {
    const on = draft.includes(Number(b.dataset.opt));
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
  });
  $('#conf').classList.toggle('ready', draft.length > 0);
  $$('.qz-cbtn').forEach((b) => { b.disabled = !draft.length; });
}

async function save(q, conf) {
  if (!draft.length) return;
  $$('.qz-cbtn').forEach((b) => { b.disabled = true; });
  try {
    await api('/api/student/answer', { method: 'PUT', token, body: { id: q.id, choice: draft, conf } });
    q.choice = [...draft];
    q.conf = conf;
    index += 1;
    render();
  } catch (e) {
    if (e.finished) return load();
    toast(e.message);
    $$('.qz-cbtn').forEach((b) => { b.disabled = false; });
  }
}

function renderFinish() {
  const left = state.questions.map((q, i) => (q.conf ? null : i + 1)).filter(Boolean);
  $('#app').innerHTML = header() + `<main class="qz-main"><div class="qz-card qz-finish">
    <span class="eyebrow">Почти всё</span>
    <h1 class="qz-q">Отвечено ${answered()} из ${state.questions.length}</h1>
    ${left.length ? `<p class="lead">Без ответа: ${left.map((n) => `<button class="text-btn" data-go="${n - 1}">вопрос ${n}</button>`).join(', ')}. Их можно вернуться и ответить.</p>` : '<p class="lead">Все ответы сохранены. Завершите тест — сразу увидите разбор.</p>'}
    <button class="action big" id="finish" style="margin-top:20px">Завершить и посмотреть разбор</button>
  </div></main>`;
  bindCommon();
  tick();
  $('#finish').onclick = async () => {
    if (left.length && !(await confirmDialog({ title: 'Завершить тест?', text: `<p class="note">Без ответа осталось ${left.length}. Они будут засчитаны как неверные.</p>`, ok: 'Завершить' }))) return;
    finish(false);
  };
}

async function finish(auto) {
  clearInterval(timer);
  try {
    state = await api('/api/student/finish', { method: 'POST', token });
    if (auto) toast('Время вышло — тест завершён');
    renderReview();
  } catch (e) {
    toast(e.message);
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
  clearInterval(timer);
  const r = state.review;
  const grade = r.percent >= 85 ? 'good' : r.percent >= 60 ? 'mid' : 'bad';
  const counts = Object.entries(KIND).map(([k, [t, cls, hint]]) => `<div class="qz-kind ${cls}"><b>${r.counts[k] || 0}</b><span>${t}</span><small>${hint}</small></div>`).join('');
  const repeat = r.repeat.length
    ? `<section class="qz-repeat"><h2>Повторите</h2>${r.repeat.map((w) => `<a class="qz-rep" href="${esc(w.slideUrl || state.lessonUrl || '#')}" target="_blank" rel="noopener"><span>${esc(w.skill)}</span><b>${w.slide ? 'слайд ' + w.slide + ' →' : 'урок →'}</b></a>`).join('')}</section>`
    : '<section class="qz-repeat"><h2>Отлично!</h2><p class="note">Всё верно и уверенно. Так держать.</p></section>';
  const items = r.items.map((it, n) => {
    const [t, cls] = KIND[it.kind];
    const opts = it.options.map((o, i) => {
      const right = it.correct.includes(i), chosen = it.chosen.includes(i);
      return `<div class="qz-ropt${right ? ' right' : ''}${chosen && !right ? ' wrong' : ''}"><span>${right ? '✓' : chosen ? '✗' : ''}</span><span>${rich(o)}</span>${chosen ? '<em>ваш ответ</em>' : ''}</div>`;
    }).join('');
    const conf = CONF.find(([k]) => k === it.conf);
    return `<article class="qz-ritem ${cls}">
      <div class="qz-rhead"><span>Вопрос ${n + 1}</span><span class="qz-tag ${cls}">${t}</span>${conf ? `<span class="muted small">вы отметили: ${conf[1].toLowerCase()}</span>` : '<span class="muted small">без ответа</span>'}</div>
      <h3>${rich(it.text)}</h3>
      ${it.code ? codeBlock(it.code) : ''}
      <div class="qz-ropts">${opts}</div>
      ${it.explain ? `<p class="qz-explain">${rich(it.explain)}</p>` : ''}
      ${it.slideUrl && it.kind !== 'know' ? `<a class="text-btn" href="${esc(it.slideUrl)}" target="_blank" rel="noopener">Открыть слайд ${it.slide} — ${esc(it.skill)} →</a>` : ''}
    </article>`;
  }).join('');
  $('#app').innerHTML = `<main class="qz-review">
    <header class="qz-score ${grade}">
      <span class="eyebrow">${esc(state.title)} · ${esc(state.name)}</span>
      <div class="qz-big"><b>${r.percent}%</b><span>${r.right} из ${r.total} верно</span></div>
      <div class="qz-kinds">${counts}</div>
    </header>
    ${repeat}
    <section class="qz-ritems">${items}</section>
    <div class="qz-end"><button class="action secondary" id="exit">Выйти</button>${state.lessonUrl ? `<a class="action" href="${esc(state.lessonUrl)}" target="_blank" rel="noopener">Открыть презентацию урока</a>` : ''}</div>
  </main>`;
  $('#exit').onclick = () => { store.del('mlq_token'); location.replace('/'); };
}

document.addEventListener('keydown', (e) => {
  if (!state || state.status === 'done' || e.target.closest('input, textarea')) return;
  const q = state.questions[index];
  if (!q) return;
  const n = 'abcdef'.indexOf(e.key.toLowerCase());
  if (n >= 0 && n < q.options.length) $$('.qz-opt')[n]?.click();
  if (['1', '2', '3'].includes(e.key) && draft.length) $$('.qz-cbtn')[Number(e.key) - 1]?.click();
});

load();
