// Вход ученика: урок → фамилия и имя → тест. Ссылка ?lesson=js/14 сразу выбирает урок.
// Урок в ссылке и ученик известен (кабинет или знакомое устройство): этой страницы нет, сразу первый вопрос (02.01.2027, Кирилл).
// &ask=1 — показать «Это вы — ФИО» и ждать кнопки; &ask=who — «Не вы?» со страницы теста: сразу вход телефоном и паролем
// ?g=<код ссылки урока группы> (кнопка «Тест урока» в конце презентации) — ученик группы: устройство уже знакомо («Вы — ФИО»)
// или один раз входит номером телефона и паролем кабинета (core.js accountBox; старый код из 6 цифр убран 26.12). Список ФИО группы не показывается.
import { $, $$, api, esc, credit, store, deviceId, accountBox, wireAccountBox, busy } from '/app/core.js';

$('#credit').innerHTML = credit();

const TRACKS = { html: 'HTML&CSS', git: 'Git', js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS', plus: 'По выбору' };
const tab = (l) => (l.track === 'htmlx' ? 'html' : l.track); // второй месяц растянутой группы (#14–#26) стоит во вкладке HTML&CSS (02.01: его не было нигде)
let lessons = [];
let track = store.get('mlq_track') || 'js';
let chosen = null;
const G = new URLSearchParams(location.search).get('g') || '';
let needCode = false, known = ''; // ссылка группы: нужен вход ученика / устройство уже привязано (ФИО ученика)
// &me=1 — тест открыт из кабинета ученика (22.12): ученик уже известен по ключу кабинета на этом устройстве, кода и фамилии не нужно
let ME = new URLSearchParams(location.search).get('me') === '1' ? store.get('mlp_me') || '' : '';
let meName = '';
const WANTED = new URLSearchParams(location.search).get('lesson'), ASK = new URLSearchParams(location.search).get('ask');

// true — тест открывается, форма не нужна
async function straight() {
  const on = document.documentElement.classList; // jn-quick ставит index.html ещё до загрузки: форма не мелькает
  if (!on.contains('jn-quick')) return false;
  if (ME || G) try {
    enter(await api('/api/lesson/start', { method: 'POST', body: { lessonId: WANTED, device: deviceId(), ...(ME ? { me: ME } : { g: G }) } }), true);
    return true;
  } catch (e) {
    if (ME && e.status === 403) { location.replace('/me/'); return true; } // доступ закрыт: причина в кабинете
    // не узнали или нет связи: обычный вход, он и скажет, что не так
  }
  on.remove('jn-quick');
  return false;
}
// quiet — страницу входа не видели: «Назад» из теста ведёт туда, откуда пришли
function enter(r, quiet) {
  store.set('mlq_token', r.token);
  try { sessionStorage.setItem('mlq_token', r.token); sessionStorage.setItem('mlq_from', location.search); } catch { /* приватный режим */ }
  location[quiet ? 'replace' : 'assign']('/quiz/test');
}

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

// урок по выбору (02.01): номер свой внутри темы, поэтому показан целиком, «Docker #1. …»
const row = (l) => `<button type="button" role="radio" aria-checked="${chosen?.id === l.id}" class="jn-lesson${chosen?.id === l.id ? ' on' : ''}" data-id="${l.id}">
    ${l.track === 'plus' ? '' : `<span class="jn-n">#${l.n}</span>`}<span>${esc(l.track === 'plus' ? l.title : l.title.replace(/^[^.]+\.\s*/, ''))}</span></button>`;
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

// Ученик группы или кабинета: «Это вы — ФИО», иначе вход телефоном и паролем. Кто назван на экране, за того и записываются ответы (02.01)
function renderMe(group, me) {
  needCode = group.needCode;
  if (!needCode) return;
  $('#groupName').textContent = group.title ? '· ' + group.title : '';
  $('#rosterBox').classList.remove('hidden');
  $('#nameField').classList.add('hidden');
  const lead = $('.join-hero .lead');
  $('#go').classList.toggle('hidden', !me); // кнопка на экране одна: не вошёл — та, что входит и сразу начинает тест (02.01)
  if (me) {
    known = me.name;
    $('.jn-who').firstChild.textContent = 'Это вы ';
    $('#roster').innerHTML = `<div class="session-chip"><span>●</span><span><b>${esc(me.name)}</b></span><button type="button" id="notMe">Не вы?</button></div>`;
    $('#notMe').onclick = async () => {
      if (G) try { await api('/api/live/' + G + '/forget', { method: 'POST', body: { device: deviceId() } }); } catch { /* всё равно спросим вход */ }
      meName = ''; renderMe(group, null);
    };
    if (lead) lead.textContent = 'Нажмите «Начать тест» — и ответьте на несколько вопросов. Сразу после теста увидите разбор и ссылки на нужные слайды.';
  } else {
    known = '';
    $('.jn-who').firstChild.textContent = 'Войдите ';
    $('#roster').innerHTML = accountBox() + '<small class="field-hint" style="display:block;margin-top:6px">Номер и пароль от кабинета MetaLabs. Спросим один раз на этом устройстве.</small>';
    $('#accGo').textContent = 'Войти и начать тест'; $('#accGo').classList.add('big');
    wireAccountBox((st) => { ME = st.k; meName = st.name; renderMe(group, { name: st.name }); $('#join').requestSubmit(); }); // вошёл: и тест, и кабинет на этом устройстве теперь его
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
  renderMe({ title: lesson.group?.title, needCode: true }, { name: meName });
  const lead = $('.join-hero .lead');
  if (lead) lead.textContent = w.homework && !w.test.ok
    ? 'Ответьте верно на все вопросы, и откроется домашнее задание. Ошиблись: посмотрите разбор и пройдите тест ещё раз. В оценку за урок идёт первая попытка.'
    : 'Нажмите «Начать тест» и ответьте на несколько вопросов. Сразу после теста увидите разбор и ссылки на нужные слайды.';
}

async function load() {
  try {
    lessons = await api('/api/lesson/lessons');
  } catch (e) { return lost(e); }
  const wanted = WANTED;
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
  if (ASK === 'who') $('#notMe')?.click();
}

$('#join').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  if (!chosen) return showError('Выберите урок.');
  if (!meName && needCode && !known) { $('#accMail')?.focus(); return showError('Сначала войдите номером телефона и паролем.'); }
  const back = busy($('#go'), 'Открываю тест…');
  try {
    const body = meName ? { lessonId: chosen.id, me: ME, device: deviceId() }
      : { lessonId: chosen.id, fullName: $('#fullName').value, device: deviceId(), ...(G ? { g: G } : {}) };
    const r = await api('/api/lesson/start', { method: 'POST', body });
    if (!needCode && !meName) store.set('mlq_name', $('#fullName').value.trim());
    enter(r);
  } catch (err) {
    if (err.field === 'pin') { known = ''; renderMe({ needCode: true, title: $('#groupName').textContent.replace('· ', '') }, null); showError('Войдите номером телефона и паролем.'); }
    else if (err.field) $('#fullName').classList.add('invalid');
    showError(err.message);
  } finally { back(); }
});
$('#fullName').addEventListener('input', (e) => e.target.classList.remove('invalid'));

if (!(await straight())) load();
