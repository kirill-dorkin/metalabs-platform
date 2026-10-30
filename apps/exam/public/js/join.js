import { $, $$, api, credit } from './common.js';
import { cleanNameInput, capitalizeName, nameError } from './validate.js';

$('#credit').innerHTML = credit();

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* */ } },
};

function deviceId() {
  let d = store.get('mlp_device');
  if (!d) {
    d = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
    store.set('mlp_device', d);
  }
  return d;
}

// Уже вошёл на этом устройстве и тест не завершён — сразу в тест
if (store.get('mlp_token')) {
  api('/exam/api/student/state', { token: store.get('mlp_token') })
    .then((s) => { if (s.status === 'submitted') store.del('mlp_token'); else location.replace('/exam/test'); })
    .catch(() => {});
}

const boxes = $$('#otp input');
const otp = $('#otp');
let step = 1;
function showStep(n) {
  $$('#steps [data-step]').forEach((el) => {
    const k = Number(el.dataset.step);
    el.classList.toggle('active', k === n);
    el.classList.toggle('done', k < n);
  });
}
let code = '';

const getCode = () => boxes.map((b) => b.value).join('');
function fillCode(str) {
  const digits = String(str).replace(/\D/g, '').slice(0, 6).split('');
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
    maybeSubmit();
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

async function checkCode() {
  const c = getCode();
  showError('#err1', '');
  if (c.length !== 6) { otp.classList.add('invalid', 'shake'); setTimeout(() => otp.classList.remove('shake'), 400); showError('#err1', 'Введите все 6 цифр.'); return; }
  $('#next').disabled = true;
  $('#next').textContent = 'Проверяем…';
  try {
    const r = await api('/exam/api/student/check-code', { method: 'POST', body: { code: c } });
    if (!r.open) throw new Error('Вход в это тестирование закрыт преподавателем.');
    code = c;
    $('#sessTitle').textContent = r.title;
    step = 2;
    showStep(2);
    $('#step1').classList.add('hidden');
    $('#step2').classList.remove('hidden');
    $('#lastName').focus();
  } catch (e) {
    otp.classList.add('invalid', 'shake');
    setTimeout(() => otp.classList.remove('shake'), 400);
    showError('#err1', e.message);
  } finally {
    $('#next').disabled = false;
    $('#next').textContent = 'Продолжить →';
  }
}

$('#back').onclick = () => {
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
    const r = await api('/exam/api/student/join', {
      method: 'POST',
      body: { code, lastName: $('#lastName').value, firstName: $('#firstName').value, middleName: $('#middleName').value, confirm: $('#confirm').checked, device: deviceId() },
    });
    store.set('mlp_token', r.token);
    showStep(3);
    location.href = '/exam/test';
  } catch (e) {
    const f = e.field && e.field !== 'code' && document.getElementById(e.field);
    if (f) { setFieldError(e.field, e.message); f.focus(); } else showError('#err2', e.message);
    btn.disabled = false;
    btn.textContent = 'Войти в тест ↗';
  }
}

$('#join').addEventListener('submit', (e) => {
  e.preventDefault();
  if (step === 1) checkCode(); else join();
});

const preset = new URLSearchParams(location.search).get('code');
if (preset) { fillCode(preset); if (getCode().length === 6) checkCode(); } else boxes[0].focus();
