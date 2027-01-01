// Вход ученика: урок → фамилия и имя → тест. Ссылка ?lesson=js/14 сразу выбирает урок.
// ?g=<код ссылки урока группы> (кнопка «Тест урока» в конце презентации) — ученик группы: устройство уже знакомо («Вы — ФИО»)
// или один раз входит номером телефона и паролем кабинета (core.js accountBox; старый код из 6 цифр убран 26.12). Список ФИО группы не показывается.
import { $, $$, api, esc, credit, store, deviceId, accountBox, wireAccountBox } from '/app/core.js';

$('#credit').innerHTML = credit();

const TRACKS = { html: 'HTML&CSS', git: 'Git', js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS' };
const tab = (l) => (l.track === 'htmlx' ? 'html' : l.track); // второй месяц растянутой группы (#14–#26) стоит во вкладке HTML&CSS (02.01: его не было нигде)
let lessons = [];
let track = store.get('mlq_track') || 'js';
let chosen = null;
const G = new URLSearchParams(location.search).get('g') || '';
let needCode = false, known = ''; // ссылка группы: нужен вход ученика / устройство уже привязано (ФИО ученика)
// &me=1 — тест открыт из кабинета ученика (22.12): ученик уже известен по ключу кабинета на этом устройстве, кода и фамилии не нужно
const ME = new URLSearchParams(location.search).get('me') === '1' ? store.get('mlp_me') || '' : '';
let meName = '';

$('#fullName').value = store.get('mlq_name') || '';

function showError(text) {
  $('#err').textContent = text;
  $('#err').classList.toggle('hidden', !text);
}

function renderTracks() {
  const present = Object.keys(TRACKS).filter((t) => lessons.some((l) => tab(l) === t));
  if (!present.includes(track)) track = present[0];
  $('#tracks').innerHTML = present.map((t) => `<button type="button" role="tab" aria-selected="${t === track}" class="jn-track${t === track ? ' on' : ''}" data-t="${t}">${TRACKS[t]}</button>`).join('');
  $$('[data-t]').forEach((b) => b.addEventListener('click', () => { track = b.dataset.t; store.set('mlq_track', track); renderTracks(); renderList(); }));
}

const row = (l) => `<button type="button" role="radio" aria-checked="${chosen?.id === l.id}" class="jn-lesson${chosen?.id === l.id ? ' on' : ''}" data-id="${l.id}">
    <span class="jn-n">#${l.n}</span><span>${esc(l.title.replace(/^[^.]+\.\s*/, ''))}</span></button>`;
function renderList() {
  const fresh = (t) => lessons.filter((l) => l.track === t).sort((a, b) => b.n - a.n).map(row).join(''); // свежие уроки — сверху
  const more = track === 'html' ? fresh('htmlx') : '';
  $('#list').innerHTML = fresh(track) + (more && '<p class="jn-who">Второй месяц HTML&amp;CSS</p>' + more);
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
  $('#go').classList.toggle('hidden', !me); // кнопка на экране одна: не вошёл — та, что входит и сразу начинает тест (02.01)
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
    $('.jn-who').firstChild.textContent = 'Войдите ';
    $('#roster').innerHTML = accountBox() + '<small class="field-hint" style="display:block;margin-top:6px">Номер и пароль от кабинета MetaLabs. Спросим один раз на этом устройстве.</small>';
    $('#accGo').textContent = 'Войти и начать тест'; $('#accGo').classList.add('big');
    wireAccountBox((st) => { renderMe(group, { name: st.name }); $('#join').requestSubmit(); }); // вошёл: устройство привязано
    if (lead) lead.textContent = 'Войдите номером телефона и паролем — и ответьте на несколько вопросов. Сразу после теста увидите разбор и ссылки на нужные слайды.';
  }
}

// уроки не загрузились: без них кнопка «Начать тест» просила бы выбрать урок, которого на экране нет (02.01)
function lost(e) {
  $('#join').innerHTML = `<h2>Не получилось загрузить тест</h2><p class="sub">${esc(e.message)}. Проверьте интернет и нажмите «Обновить».</p><button class="action big" type="button" onclick="location.reload()" style="margin-top:16px">Обновить</button>`;
}
const broke = (e) => e.network || e.status >= 500;

// из кабинета: «Это вы — ФИО»; «Не вы?» — обычный вход (телефон и пароль)
async function fromCabinet(lesson) {
  let w;
  try { w = await api('/api/me/' + encodeURIComponent(ME) + '/work/' + lesson.id); } catch (e) { if (e.status === 403) location.replace('/me/'); if (broke(e)) throw e; return; } // доступ закрыт: причина в кабинете; ключ устарел: обычный вход
  meName = w.who;
  $('#rosterBox').classList.remove('hidden');
  $('#nameField').classList.add('hidden');
  $('.jn-who').firstChild.textContent = 'Это вы ';
  $('#roster').innerHTML = `<div class="session-chip"><span>●</span><span><b>${esc(meName)}</b></span><button type="button" id="notMe">Не вы?</button></div>`;
  $('#notMe').onclick = () => { meName = ''; if (lesson.group?.needCode) renderMe(lesson.group, null); else { $('#go').classList.remove('hidden'); $('#rosterBox').classList.add('hidden'); $('#nameField').classList.remove('hidden'); } };
  const lead = $('.join-hero .lead');
  if (lead) lead.textContent = w.homework && !w.test.ok
    ? 'Ответьте верно на все вопросы, и откроется домашнее задание. Ошиблись: посмотрите разбор и пройдите тест ещё раз.'
    : 'Нажмите «Начать тест» и ответьте на несколько вопросов. Сразу после теста увидите разбор и ссылки на нужные слайды.';
}

async function load() {
  try {
    lessons = await api('/api/lesson/lessons');
  } catch (e) { return lost(e); }
  const wanted = new URLSearchParams(location.search).get('lesson');
  let fromLink = lessons.find((l) => l.id === wanted);
  // набор «возврата» (review/…) в общем списке не показывается — берём его по ссылке; со ссылкой группы — ещё и список группы
  if (wanted && (!fromLink || G)) {
    try { fromLink = await api('/api/lesson/info?id=' + encodeURIComponent(wanted) + (G ? '&g=' + encodeURIComponent(G) + '&device=' + encodeURIComponent(deviceId()) : '')); } catch (e) { if (broke(e)) return lost(e); /* иначе остаётся урок из списка */ }
  }
  if (fromLink) { track = tab(fromLink); pick(fromLink, true); }
  if (fromLink?.group?.needCode) renderMe(fromLink.group, fromLink.me);
  if (ME && fromLink) try { await fromCabinet(fromLink); } catch (e) { return lost(e); }
  renderTracks();
  renderList();
}

$('#join').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  if (!chosen) return showError('Выберите урок.');
  if (!meName && needCode && !known) { $('#accMail')?.focus(); return showError('Сначала войдите номером телефона и паролем.'); }
  $('#go').disabled = true;
  try {
    const body = meName ? { lessonId: chosen.id, me: ME, device: deviceId() }
      : { lessonId: chosen.id, fullName: $('#fullName').value, device: deviceId(), ...(G ? { g: G } : {}) };
    const r = await api('/api/lesson/start', { method: 'POST', body });
    if (!needCode && !meName) store.set('mlq_name', $('#fullName').value.trim());
    store.set('mlq_token', r.token);
    try { sessionStorage.setItem('mlq_token', r.token); } catch { /* приватный режим */ }
    location.href = '/quiz/test';
  } catch (err) {
    if (err.field === 'pin') { known = ''; renderMe({ needCode: true, title: $('#groupName').textContent.replace('· ', '') }, null); showError('Войдите номером телефона и паролем.'); }
    else if (err.field) $('#fullName').classList.add('invalid');
    showError(err.message);
  } finally {
    $('#go').disabled = false;
  }
});
$('#fullName').addEventListener('input', (e) => e.target.classList.remove('invalid'));

load();
