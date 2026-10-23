import { $, api } from './common.js';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } },
};

function deviceId() {
  let d = store.get('mlp_device');
  if (!d) {
    d = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now());
    store.set('mlp_device', d);
  }
  return d;
}

// Уже вошёл на этом устройстве — сразу в тест
if (store.get('mlp_token')) {
  api('/api/student/state', { token: store.get('mlp_token') })
    .then((s) => {
      if (s.status === 'submitted') { try { localStorage.removeItem('mlp_token'); } catch { /* */ } return; }
      location.replace('/test');
    })
    .catch(() => {});
}

const codeEl = $('#code');
codeEl.addEventListener('input', () => {
  codeEl.value = codeEl.value.replace(/\D/g, '').slice(0, 6);
});
const params = new URLSearchParams(location.search);
if (params.get('code')) codeEl.value = params.get('code').replace(/\D/g, '').slice(0, 6);

$('#join').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#err');
  err.classList.add('hidden');
  document.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));
  const body = {
    code: codeEl.value,
    lastName: $('#lastName').value,
    firstName: $('#firstName').value,
    middleName: $('#middleName').value,
    confirm: $('#confirm').checked,
    device: deviceId(),
  };
  const btn = $('#go');
  btn.disabled = true;
  btn.textContent = 'Проверяем…';
  try {
    const r = await api('/api/student/join', { method: 'POST', body });
    store.set('mlp_token', r.token);
    location.href = '/test';
  } catch (ex) {
    err.textContent = ex.message;
    err.classList.remove('hidden');
    const f = ex.field && document.getElementById(ex.field);
    if (f) { f.classList.add('invalid'); f.focus(); }
    btn.disabled = false;
    btn.textContent = 'Войти в тест';
  }
});
