// Вход ученика: урок → фамилия и имя → тест. Ссылка ?lesson=js/14 сразу выбирает урок.
// ?g=<код ссылки урока группы> (кнопка «Тест урока» в конце презентации) — ученик выбирает себя из списка группы.
import { $, $$, api, esc, credit, store, deviceId } from '/app/core.js';

$('#credit').innerHTML = credit();

const TRACKS = { html: 'HTML&CSS', git: 'Git', js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS' };
let lessons = [];
let track = store.get('mlq_track') || 'js';
let chosen = null;
const G = new URLSearchParams(location.search).get('g') || '';
let roster = []; // ученики группы [{ id, name }] — если пришли по ссылке группы
let studentId = '';

$('#fullName').value = store.get('mlq_name') || '';

function showError(text) {
  $('#err').textContent = text;
  $('#err').classList.toggle('hidden', !text);
}

function renderTracks() {
  const present = Object.keys(TRACKS).filter((t) => lessons.some((l) => l.track === t));
  if (!present.includes(track)) track = present[0];
  $('#tracks').innerHTML = present.map((t) => `<button type="button" role="tab" aria-selected="${t === track}" class="jn-track${t === track ? ' on' : ''}" data-t="${t}">${TRACKS[t]}</button>`).join('');
  $$('[data-t]').forEach((b) => b.addEventListener('click', () => { track = b.dataset.t; store.set('mlq_track', track); renderTracks(); renderList(); }));
}

function renderList() {
  const items = lessons.filter((l) => l.track === track).sort((a, b) => b.n - a.n); // свежие уроки — сверху
  $('#list').innerHTML = items.map((l) => `<button type="button" role="radio" aria-checked="${chosen?.id === l.id}" class="jn-lesson${chosen?.id === l.id ? ' on' : ''}" data-id="${l.id}">
    <span class="jn-n">#${l.n}</span><span>${esc(l.title.replace(/^[^.]+\.\s*/, ''))}</span></button>`).join('');
  $$('#list .jn-lesson').forEach((b) => b.addEventListener('click', () => pick(lessons.find((l) => l.id === b.dataset.id), false)));
}

// collapse — спрятать список (пришли по ссылке или выбрали)
function pick(lesson, collapse) {
  chosen = lesson;
  showError('');
  if (collapse) {
    $('#pickedTitle').textContent = lesson.title;
    $('#picked').classList.remove('hidden');
    $('#chooser').classList.add('hidden');
  } else {
    renderList();
  }
  if (!roster.length && !$('#fullName').value) $('#fullName').focus();
}

$('#change').onclick = () => {
  $('#picked').classList.add('hidden');
  $('#chooser').classList.remove('hidden');
  renderTracks();
  renderList();
};

// Список группы вместо поля имени: нажал на себя (ФИО полностью) — выбран ученик группы (браузер запоминает выбор)
function renderRoster(group) {
  roster = group.students;
  $('#groupName').textContent = '· ' + group.title;
  const lead = $('.join-hero .lead');
  if (lead) lead.textContent = 'Нажмите на свою фамилию — и ответьте на несколько вопросов. Сразу после теста увидите разбор и ссылки на нужные слайды. Проходить можно сколько угодно раз.';
  $('#rosterBox').classList.remove('hidden');
  $('#nameField').classList.add('hidden');
  const saved = store.get('ml_me:' + group.title) || '';
  const me = roster.find((x) => x.id === saved);
  studentId = me ? me.id : '';
  $('#fullName').value = me ? me.name : '';
  const paint = () => {
    $('#roster').innerHTML = roster.map((x) => `<button type="button" role="radio" aria-checked="${x.id === studentId}" class="jn-lesson jn-person${x.id === studentId ? ' on' : ''}" data-s="${esc(x.id)}"><span>${esc(x.name)}</span></button>`).join('');
    $$('#roster [data-s]').forEach((b) => b.addEventListener('click', () => {
      const x = roster.find((y) => y.id === b.dataset.s);
      studentId = x.id; $('#fullName').value = x.name; store.set('ml_me:' + group.title, x.id); showError(''); paint();
    }));
  };
  paint();
}

async function load() {
  try {
    lessons = await api('/api/lesson/lessons');
  } catch (e) { showError(e.message); return; }
  const wanted = new URLSearchParams(location.search).get('lesson');
  let fromLink = lessons.find((l) => l.id === wanted);
  // набор «возврата» (review/…) в общем списке не показывается — берём его по ссылке; со ссылкой группы — ещё и список группы
  if (wanted && (!fromLink || G)) {
    try { fromLink = await api('/api/lesson/info?id=' + encodeURIComponent(wanted) + (G ? '&g=' + encodeURIComponent(G) : '')); } catch { /* остаётся урок из списка */ }
  }
  if (fromLink) { track = fromLink.track; pick(fromLink, true); }
  if (fromLink?.group?.students?.length) renderRoster(fromLink.group);
  renderTracks();
  renderList();
}

$('#join').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  if (!chosen) return showError('Выберите урок.');
  if (roster.length && !studentId) return showError('Нажмите на свою фамилию в списке.');
  $('#go').disabled = true;
  try {
    const r = await api('/api/lesson/start', { method: 'POST', body: { lessonId: chosen.id, fullName: $('#fullName').value, device: deviceId(), ...(G ? { g: G } : {}), ...(studentId ? { studentId } : {}) } });
    store.set('mlq_name', $('#fullName').value.trim());
    store.set('mlq_token', r.token);
    location.href = '/quiz/test';
  } catch (err) {
    if (err.field) $('#fullName').classList.add('invalid');
    showError(err.message);
  } finally {
    $('#go').disabled = false;
  }
});
$('#fullName').addEventListener('input', (e) => e.target.classList.remove('invalid'));

load();
