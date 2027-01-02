import { $, $$, api, credit, store, deviceId, accountBox, wireAccountBox } from '/app/core.js';
import { cleanNameInput, capitalizeName, nameError } from '/app/validate.js';

$('#credit').innerHTML = credit();


const boxes = $$('#otp input');
const otp = $('#otp');
let step = 1, retry = false; // retry: код не подошёл, цифры набирают заново поверх старых
function showStep(n) {
  $$('#steps [data-step]').forEach((el) => {
    const k = Number(el.dataset.step);
    el.classList.toggle('active', k === n);
    el.classList.toggle('done', k < n);
  });
}
let code = '';
let goText = 'Войти в тест ↗'; // вход закрыт, открыт разбор: «Открыть разбор» (02.01)
let going = '', stranger = false; // ключ теста, который идёт в этом браузере; «Не вы?»: того, кто здесь был, больше не предлагаем (02.01)
let needCode = false, inGroup = false, known = ''; // тестирование группы: нужен вход ученика / устройство уже знакомо (ФИО)
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const escH = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Вышел посреди теста и вошёл снова на этом же компьютере (02.01): номер устройства уже новый, и тест звал преподавателя. Ключи попыток,
// начатых в этом браузере, остались в именах сохранённого (mlp_cur_<ключ>): сервер продолжит по ним только попытку того же ученика
const had = () => { try { return Object.keys(localStorage).filter((k) => k.startsWith('mlp_cur_')).map((k) => k.slice(8)).slice(-20); } catch { return []; } };
const enter = (token) => { store.set('mlp_token', token); if (!store.get('mlp_cur_' + token)) store.set('mlp_cur_' + token, '0'); showStep(3); location.href = '/exam/test'; };
const getCode = () => boxes.map((b) => b.value).join('');
function fillCode(str) {
  const digits = String(str).replace(/\D/g, '').slice(0, 6).split('');
  retry = false;
  boxes.forEach((b, i) => { b.value = digits[i] || ''; });
  (boxes[Math.min(digits.length, 5)]).focus();
}

boxes.forEach((box, i) => {
  box.addEventListener('input', () => {
    const v = box.value.replace(/\D/g, '');
    if (v.length > 1) { fillCode(getCode().slice(0, i) + v); maybeSubmit(); return; }
    box.value = v;
    otp.classList.remove('invalid');
    if (v && i < 5) boxes[i + 1].focus();
    if (!retry || i === 5) maybeSubmit(); // 02.01: старые цифры ещё на месте, и проверка шла после каждой новой
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !box.value && i > 0) { boxes[i - 1].focus(); boxes[i - 1].value = ''; e.preventDefault(); }
    if (e.key === 'ArrowLeft' && i > 0) boxes[i - 1].focus();
    if (e.key === 'ArrowRight' && i < 5) boxes[i + 1].focus();
  });
  box.addEventListener('paste', (e) => {
    e.preventDefault();
    fillCode((e.clipboardData?.getData('text') || ''));
    maybeSubmit();
  });
  box.addEventListener('focus', () => box.select());
});

function maybeSubmit() { if (getCode().length === 6) checkCode(); }

function showError(id, text) {
  const el = $(id);
  el.textContent = text;
  el.classList.toggle('hidden', !text);
}

let words = () => {}, notMe = () => {};
function toStep2() {
  step = 2;
  showStep(2);
  $('#step1').classList.add('hidden');
  $('#step2').classList.remove('hidden');
}
// Тест уже идёт в этом браузере: сначала имя и «Не вы?». Раньше ссылка сразу открывала его любому, кто сел за этот компьютер (02.01)
function resume(s, token) {
  going = token; known = s.fullName; needCode = true;
  $('#sessTitle').textContent = $('#heroEyebrow').textContent = s.sessionTitle;
  document.title = 'Итоговый тест · ' + s.sessionTitle;
  $('#step3Label').textContent = s.status === 'ready' ? '03 · Тест' : '03 · Тест идёт';
  $('#goR').textContent = goText = s.status === 'ready' ? 'Войти в тест ↗' : 'Продолжить тест ↗';
  notMe = () => { going = ''; stranger = true; store.del('mlp_token'); $('#back').onclick(); fillCode(s.code); checkCode(); };
  toStep2();
  showCode(true);
  $('#manual').parentElement.classList.add('hidden');
  $('#goR').focus();
}

async function checkCode() {
  const c = getCode();
  showError('#err1', '');
  if (c.length !== 6) { otp.classList.add('invalid', 'shake'); setTimeout(() => otp.classList.remove('shake'), 400); showError('#err1', 'Введите все 6 цифр.'); return; }
  $('#next').disabled = true;
  $('#next').textContent = 'Проверяем…';
  try {
    const r = await api('/api/exam/check-code', { method: 'POST', body: { code: c, device: deviceId(), had: had() } });
    if (!r.open && !r.back) throw new Error(r.timeUp ? 'Время на этот тест вышло. Напишите преподавателю.' : 'Вход в это тестирование закрыт преподавателем.');
    code = c;
    // можно пройти и позже, из дома — до конца срока (обычно 2 дня после урока)
    const until = r.openUntil ? new Date(r.openUntil).toLocaleString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
    $('#heroEyebrow').textContent = r.title;
    document.title = 'Итоговый тест · ' + r.title; // вкладка называет тест группы, а не всегда «HTML, CSS, Git»
    const h = Math.floor(r.durationMin / 60), m = r.durationMin % 60;
    words = (review) => {
      $('#sessTitle').textContent = r.title + (until && !review ? ' · пройти до ' + until : '');
      $('#step3Label').textContent = review ? '03 · Разбор ошибок' : '03 · ' + (h ? `${h} ${plural(h, 'час', 'часа', 'часов')}` : '') + (m ? ` ${m} мин` : '') + ' на тест';
      $('#step2 h2').textContent = review ? 'Чей разбор открыть?' : 'Кто проходит тест?';
      $('#go').textContent = $('#goR').textContent = goText = review ? 'Открыть разбор ↗' : 'Войти в тест ↗';
    };
    going = '';
    words(r.review && !(r.open && stranger));
    toStep2();
    // тестирование группы — ученик подтверждает себя кодом ученика (или устройство уже знакомо), иначе вводит ФИО
    needCode = inGroup = !!r.group?.needCode;
    known = stranger ? '' : r.me?.name || '';
    notMe = () => { known = ''; stranger = true; if (r.open) words(false); showCode(true); }; // вход открыт: другой ученик идёт в тест, а не в разбор
    showCode(needCode);
    if (!needCode) $('#lastName').focus();
  } catch (e) {
    retry = true;
    otp.classList.add('invalid', 'shake');
    setTimeout(() => otp.classList.remove('shake'), 400);
    showError('#err1', e.message);
    if (boxes.includes(document.activeElement) || document.activeElement === document.body) boxes[0].focus(); // набор заново с первой клетки: в последней он уходил в никуда (02.01)
  } finally {
    $('#next').disabled = false;
    $('#next').textContent = 'Продолжить →';
  }
}

function showCode(on) {
  showError('#errR', ''); showError('#err2', '');
  $('#goR').classList.toggle('hidden', !known); // кнопка на экране одна: не вошёл — «Войти в тест» входит и сразу открывает тест (02.01)
  $('#toPhone').classList.toggle('hidden', !inGroup);
  $('#rosterBox').classList.toggle('hidden', !on);
  $('#manualBox').classList.toggle('hidden', on);
  $('#step2Label').textContent = on ? '02 · Вход' : '02 · ФИО';
  $('#step2 .tiny span:last-child').textContent = on ? 'ТЕЛЕФОН И ПАРОЛЬ' : 'КАК В ПАСПОРТЕ';
  if (!on) return;
  if (known) {
    $('#rosterBox .jn-who').textContent = 'Это вы';
    $('#roster').innerHTML = `<div class="session-chip"><span>●</span><span><b>${escH(known)}</b></span><button type="button" id="notMe">Не вы?</button></div>`;
    $('#notMe').onclick = () => notMe();
  } else {
    // 26.12: старый код из 6 цифр убран — только номер телефона и пароль кабинета
    $('#rosterBox .jn-who').textContent = 'Номер телефона и пароль от кабинета MetaLabs';
    $('#roster').innerHTML = accountBox();
    $('#accGo').textContent = goText; $('#accGo').classList.add('big');
    wireAccountBox((st) => { known = st.name; showCode(true); joinPicked(); }); // вошёл: устройство привязано
    $('#accMail').focus();
  }
}
$('#manual').onclick = () => { needCode = false; showCode(false); $('#lastName').focus(); };
$('#phoneIn').onclick = () => { needCode = true; showCode(true); };

async function joinPicked() {
  if (going) return enter(going);
  if (!known) { showError('#errR', 'Сначала войдите номером телефона и паролем.'); return; }
  const btn = $('#goR');
  btn.disabled = true; btn.textContent = 'Входим…';
  try {
    const r = await api('/api/exam/join', { method: 'POST', body: { code, device: deviceId(), had: had() } });
    enter(r.token);
  } catch (e) {
    if (e.field === 'pin' && known) { known = ''; showCode(true); }
    showError('#errR', e.status === 401 ? 'Войдите номером телефона и паролем.' : e.message);
    btn.disabled = false; btn.textContent = goText;
  }
}

$('#back').onclick = () => {
  going = '';
  $('#manual').parentElement.classList.remove('hidden');
  step = 1;
  showStep(1);
  $('#step2').classList.add('hidden');
  $('#step1').classList.remove('hidden');
  fillCode('');
};

// ── Проверка ФИО прямо при вводе
const NAME_FIELDS = [
  ['lastName', 'фамилию', true],
  ['firstName', 'имя', true],
  ['middleName', 'отчество', false],
];

function setFieldError(id, msg) {
  const input = document.getElementById(id);
  const box = document.querySelector(`.field-error[data-for="${id}"]`);
  input.classList.toggle('invalid', !!msg);
  input.classList.toggle('valid', !msg && !!input.value.trim());
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (box) { box.textContent = msg || ''; box.classList.toggle('show', !!msg); }
}

function checkField(id) {
  const [, label, required] = NAME_FIELDS.find((f) => f[0] === id);
  const err = nameError(document.getElementById(id).value, { label, required });
  setFieldError(id, err);
  return !err;
}

for (const [id] of NAME_FIELDS) {
  const input = document.getElementById(id);
  input.addEventListener('input', () => {
    const before = input.value;
    const cleaned = cleanNameInput(before);
    if (cleaned !== before) {
      const pos = Math.max(0, input.selectionStart - (before.length - cleaned.length));
      input.value = cleaned;
      input.setSelectionRange(pos, pos);
      setFieldError(id, /\d/.test(before) ? 'Только буквы, без цифр.' : 'Только буквы, дефис или апостроф.');
      return;
    }
    if (input.classList.contains('invalid')) checkField(id); else setFieldError(id, '');
  });
  input.addEventListener('blur', () => {
    if (input.value.trim()) input.value = capitalizeName(input.value.trim());
    if (input.value.trim() || input.classList.contains('invalid')) checkField(id);
  });
}
$('#confirm').addEventListener('change', () => $('#confirmRow').classList.remove('invalid'));

async function join() {
  showError('#err2', '');
  let firstBad = null;
  for (const [id] of NAME_FIELDS) {
    const el = document.getElementById(id);
    if (el.value.trim()) el.value = capitalizeName(el.value.trim());
    if (!checkField(id) && !firstBad) firstBad = el;
  }
  if (!$('#confirm').checked) {
    $('#confirmRow').classList.add('invalid');
    if (!firstBad) { showError('#err2', 'Поставьте галочку: подтвердите, что ФИО введено как в паспорте.'); return; }
  }
  if (firstBad) { firstBad.focus(); return; }
  const btn = $('#go');
  btn.disabled = true;
  btn.textContent = 'Входим…';
  try {
    const r = await api('/api/exam/join', {
      method: 'POST',
      body: { code, lastName: $('#lastName').value, firstName: $('#firstName').value, middleName: $('#middleName').value, confirm: $('#confirm').checked, device: deviceId(), had: had(), manual: true },
    });
    enter(r.token);
  } catch (e) {
    const f = e.field && e.field !== 'code' && document.getElementById(e.field);
    if (f) { setFieldError(e.field, e.message); f.focus(); } else showError('#err2', e.message);
    btn.disabled = false;
    btn.textContent = goText;
  }
}

$('#join').addEventListener('submit', (e) => {
  e.preventDefault();
  if (step === 1) checkCode(); else if (needCode && !$('#rosterBox').classList.contains('hidden')) joinPicked(); else join();
});

const preset = new URLSearchParams(location.search).get('code');
async function begin() {
  const kept = store.get('mlp_token');
  const s = kept && await api('/api/exam/state', { token: kept, timeout: 8_000 }).catch(() => null);
  if (s && s.status === 'submitted') store.del('mlp_token');
  else if (s && step === 1 && (preset ? preset.replace(/\D/g, '') === s.code : !getCode())) return resume(s, kept); // по ссылке другого теста: к нему
  if (preset && step === 1) { fillCode(preset); if (getCode().length === 6) checkCode(); }
}
if (!preset) boxes[0].focus();
begin();
