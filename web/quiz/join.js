// Вход ученика: урок → фамилия и имя → тест. Ссылка ?lesson=js/14 сразу выбирает урок.
// ?g=<код ссылки урока группы> (кнопка «Тест урока» в конце презентации) — ученик группы: устройство уже знакомо («Вы — ФИО»)
// или один раз вводит код ученика (6 цифр) либо входит логином и паролем кабинета (с 22.12, core.js accountBox). Список ФИО группы не показывается.
import { $, $$, api, esc, credit, store, deviceId, accountBox, wireAccountBox } from '/app/core.js';

$('#credit').innerHTML = credit();

const TRACKS = { html: 'HTML&CSS', git: 'Git', js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS' };
let lessons = [];
let track = store.get('mlq_track') || 'js';
let chosen = null;
const G = new URLSearchParams(location.search).get('g') || '';
let needCode = false, known = ''; // ссылка группы: нужен код ученика / устройство уже привязано (ФИО ученика)
// &me=1 — тест открыт из кабинета ученика (22.12): ученик уже известен по ключу кабинета на этом устройстве, кода и фамилии не нужно
const ME = new URLSearchParams(location.search).get('me') === '1' ? store.get('mlp_me') || '' : '';
let meName = '';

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
  if (!needCode && !$('#fullName').value) $('#fullName').focus();
}

$('#change').onclick = () => {
  $('#picked').classList.add('hidden');
  $('#chooser').classList.remove('hidden');
  renderTracks();
  renderList();
};

// Ученик группы: знакомое устройство — «Вы — ФИО», иначе поле для кода ученика
function renderMe(group, me) {
  needCode = group.needCode;
  if (!needCode) return;
  $('#groupName').textContent = '· ' + group.title;
  $('#rosterBox').classList.remove('hidden');
  $('#nameField').classList.add('hidden');
  const lead = $('.join-hero .lead');
  if (me) {
    known = me.name;
    $('.jn-who').firstChild.textContent = 'Это вы ';
    $('#roster').innerHTML = `<div class="session-chip"><span>●</span><span><b>${esc(me.name)}</b></span><button type="button" id="notMe">Не вы?</button></div>`;
    $('#notMe').onclick = async () => {
      try { await api('/api/live/' + G + '/forget', { method: 'POST', body: { device: deviceId() } }); } catch { /* всё равно спросим код */ }
      known = ''; renderMe(group, null);
    };
    if (lead) lead.textContent = 'Нажмите «Начать тест» — и ответьте на несколько вопросов. Сразу после теста увидите разбор и ссылки на нужные слайды.';
  } else {
    known = '';
    $('.jn-who').firstChild.textContent = 'Ваш код ученика ';
    $('#roster').innerHTML = '<input class="input jn-pin" id="pin" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" aria-label="Код ученика из 6 цифр"><small class="field-hint" style="display:block;margin-top:6px">6 цифр. Спросим один раз на этом устройстве.</small>' + accountBox();
    $('#pin').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.classList.remove('invalid'); });
    wireAccountBox((st) => renderMe(group, { name: st.name })); // вошёл логином: устройство привязано — «Это вы», дальше без кода
    if (lead) lead.textContent = 'Введите код ученика или войдите логином — и ответьте на несколько вопросов. Сразу после теста увидите разбор и ссылки на нужные слайды.';
  }
}

// из кабинета: «Это вы — ФИО»; «Не вы?» — обычный вход (код ученика или логин)
async function fromCabinet(lesson) {
  let w;
  try { w = await api('/api/me/' + encodeURIComponent(ME) + '/work/' + lesson.id); } catch { return; } // ключ устарел — обычный вход
  meName = w.who;
  $('#rosterBox').classList.remove('hidden');
  $('#nameField').classList.add('hidden');
  $('.jn-who').firstChild.textContent = 'Это вы ';
  $('#roster').innerHTML = `<div class="session-chip"><span>●</span><span><b>${esc(meName)}</b></span><button type="button" id="notMe">Не вы?</button></div>`;
  $('#notMe').onclick = () => { meName = ''; if (lesson.group?.needCode) renderMe(lesson.group, null); else { $('#rosterBox').classList.add('hidden'); $('#nameField').classList.remove('hidden'); } };
  const lead = $('.join-hero .lead');
  if (lead) lead.textContent = w.homework && !w.test.ok
    ? 'Ответьте верно на все вопросы, и откроется домашнее задание. Ошиблись: посмотрите разбор и пройдите тест ещё раз.'
    : 'Нажмите «Начать тест» и ответьте на несколько вопросов. Сразу после теста увидите разбор и ссылки на нужные слайды.';
}

async function load() {
  try {
    lessons = await api('/api/lesson/lessons');
  } catch (e) { showError(e.message); return; }
  const wanted = new URLSearchParams(location.search).get('lesson');
  let fromLink = lessons.find((l) => l.id === wanted);
  // набор «возврата» (review/…) в общем списке не показывается — берём его по ссылке; со ссылкой группы — ещё и список группы
  if (wanted && (!fromLink || G)) {
    try { fromLink = await api('/api/lesson/info?id=' + encodeURIComponent(wanted) + (G ? '&g=' + encodeURIComponent(G) + '&device=' + encodeURIComponent(deviceId()) : '')); } catch { /* остаётся урок из списка */ }
  }
  if (fromLink) { track = fromLink.track; pick(fromLink, true); }
  if (fromLink?.group?.needCode) renderMe(fromLink.group, fromLink.me);
  if (ME && fromLink) await fromCabinet(fromLink);
  renderTracks();
  renderList();
}

$('#join').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  if (!chosen) return showError('Выберите урок.');
  if (!meName && needCode && !known && ($('#pin')?.value || '').length !== 6) { $('#pin')?.classList.add('invalid'); return showError('Введите код ученика — 6 цифр.'); }
  $('#go').disabled = true;
  try {
    const body = meName ? { lessonId: chosen.id, me: ME, device: deviceId() }
      : { lessonId: chosen.id, fullName: $('#fullName').value, device: deviceId(), ...(G ? { g: G } : {}), ...(needCode && !known ? { pin: $('#pin').value } : {}) };
    const r = await api('/api/lesson/start', { method: 'POST', body });
    if (!needCode && !meName) store.set('mlq_name', $('#fullName').value.trim());
    store.set('mlq_token', r.token);
    location.href = '/quiz/test';
  } catch (err) {
    if (err.field === 'pin') { $('#pin')?.classList.add('invalid'); if (!$('#pin')) renderMe({ needCode: true, title: $('#groupName').textContent.replace('· ', '') }, null); }
    else if (err.field) $('#fullName').classList.add('invalid');
    showError(err.message);
  } finally {
    $('#go').disabled = false;
  }
});
$('#fullName').addEventListener('input', (e) => e.target.classList.remove('invalid'));

load();
