// Вход ученика: код с экрана → фамилия и имя → тест
import { $, $$, api, credit, store } from './common.js';

$('#credit').innerHTML = credit();

// Уже вошёл на этом устройстве — сразу к тесту (или к разбору)
if (store.get('mlq_token')) {
  api('/api/student/state', { token: store.get('mlq_token') })
    .then(() => location.replace('/quiz'))
    .catch(() => store.del('mlq_token'));
}

const boxes = $$('#otp input');
const otp = $('#otp');
let step = 1;
let code = '';

const getCode = () => boxes.map((b) => b.value).join('');
function fillCode(str) {
  const digits = String(str).replace(/\D/g, '').slice(0, 6).split('');
  boxes.forEach((b, i) => { b.value = digits[i] || ''; });
  boxes[Math.min(digits.length, 5)].focus();
}
boxes.forEach((box, i) => {
  box.addEventListener('input', () => {
    const v = box.value.replace(/\D/g, '');
    if (v.length > 1) { fillCode(getCode().slice(0, i) + v); maybeCheck(); return; }
    box.value = v;
    otp.classList.remove('invalid');
    if (v && i < 5) boxes[i + 1].focus();
    maybeCheck();
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !box.value && i > 0) { boxes[i - 1].focus(); boxes[i - 1].value = ''; e.preventDefault(); }
  });
  box.addEventListener('paste', (e) => { e.preventDefault(); fillCode(e.clipboardData?.getData('text') || ''); maybeCheck(); });
  box.addEventListener('focus', () => box.select());
});
const maybeCheck = () => { if (getCode().length === 6) checkCode(); };

function showError(id, text) {
  $(id).textContent = text;
  $(id).classList.toggle('hidden', !text);
}

async function checkCode() {
  const c = getCode();
  showError('#err1', '');
  if (c.length !== 6) { otp.classList.add('invalid'); showError('#err1', 'Введите все 6 цифр.'); return; }
  $('#next').disabled = true;
  try {
    const r = await api('/api/student/check-code', { method: 'POST', body: { code: c } });
    code = c;
    $('#sessTitle').textContent = r.title;
    $('#meta').textContent = r.count + ' вопросов · ' + r.minutes + ' минут' + (r.open ? '' : ' · вход закрыт: можно только продолжить начатый тест');
    step = 2;
    $('#step1').classList.add('hidden');
    $('#step2').classList.remove('hidden');
    $('#lastName').focus();
  } catch (e) {
    otp.classList.add('invalid');
    showError('#err1', e.message);
  } finally {
    $('#next').disabled = false;
  }
}

$('#back').onclick = () => {
  step = 1;
  $('#step2').classList.add('hidden');
  $('#step1').classList.remove('hidden');
  fillCode('');
};

$('#join').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (step === 1) return checkCode();
  showError('#err2', '');
  $('#go').disabled = true;
  try {
    const r = await api('/api/student/join', { method: 'POST', body: { code, lastName: $('#lastName').value, firstName: $('#firstName').value } });
    store.set('mlq_token', r.token);
    location.href = '/quiz';
  } catch (err) {
    if (err.field) $('#' + err.field).classList.add('invalid');
    showError('#err2', err.message);
  } finally {
    $('#go').disabled = false;
  }
});
['lastName', 'firstName'].forEach((id) => $('#' + id).addEventListener('input', (e) => e.target.classList.remove('invalid')));
boxes[0].focus();
