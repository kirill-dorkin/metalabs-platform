import { $, $$, api, credit } from './common.js';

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
  api('/api/student/state', { token: store.get('mlp_token') })
    .then((s) => { if (s.status === 'submitted') store.del('mlp_token'); else location.replace('/test'); })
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
    const r = await api('/api/student/check-code', { method: 'POST', body: { code: c } });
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

async function join() {
  showError('#err2', '');
  $$('.invalid').forEach((el) => el.classList.remove('invalid'));
  const btn = $('#go');
  btn.disabled = true;
  btn.textContent = 'Входим…';
  try {
    const r = await api('/api/student/join', {
      method: 'POST',
      body: { code, lastName: $('#lastName').value, firstName: $('#firstName').value, middleName: $('#middleName').value, confirm: $('#confirm').checked, device: deviceId() },
    });
    store.set('mlp_token', r.token);
    showStep(3);
    location.href = '/test';
  } catch (e) {
    showError('#err2', e.message);
    const f = e.field && e.field !== 'code' && document.getElementById(e.field);
    if (f) { f.classList.add('invalid'); f.focus(); }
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
