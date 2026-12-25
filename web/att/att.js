// Отметка «в классе» по QR с экрана преподавателя: /att/?c=<код ссылки группы>&t=<код на 30 секунд>.
// Устройство уже знакомо (ученик вводил код на уроке или в тесте) — отметка сразу; иначе — один раз код ученика.
// Список ФИО группы здесь не показывается.
import { $, api, esc, credit, deviceId, accountBox, wireAccountBox } from '/app/core.js';

$('#credit').innerHTML = credit();
const qs = new URLSearchParams(location.search);
const code = qs.get('c') || '', t = qs.get('t') || '';
const body = $('#body');
let group = null;

// retry — нет связи: «Попробовать ещё раз» с тем же кодом (25.12: раньше оставалось только обновлять страницу и вводить код заново)
const fail = (text, again, retry) => {
  body.innerHTML = `<h2>Не получилось</h2><p class="sub">${esc(text)}</p>${retry ? '<button class="action big" type="button" id="retry" style="margin-top:8px">Попробовать ещё раз</button>' : ''}${again ? '<button class="action big" type="button" id="again" style="margin-top:8px">Ввести код ученика</button>' : ''}`;
  $('#again')?.addEventListener('click', () => askCode());
  $('#retry')?.addEventListener('click', retry);
};

async function send(extra = {}) {
  body.innerHTML = '<p class="sub" style="margin-top:16px">Отмечаю…</p>';
  try {
    const r = await api('/api/live/' + code + '/checkin', { method: 'POST', body: { t, device: deviceId(), ...extra } });
    body.innerHTML = `<h2>Готово ✓</h2>
      <p class="sub">${esc(r.name)} — вы отмечены <b>в классе</b>${r.late ? `, с опозданием на ${r.lateMin} мин` : ''}.</p>
      <a class="action big" href="${esc(r.lessonUrl)}" style="margin-top:8px">Открыть урок на телефоне ↗</a>
      <p class="note" style="margin-top:12px;font-size:13px;color:#5d6455">Не вы? <button type="button" class="link-btn" id="other">Ввести другой код</button></p>`;
    $('#other').addEventListener('click', async () => {
      try { await api('/api/live/' + code + '/forget', { method: 'POST', body: { device: deviceId() } }); } catch { /* всё равно спросим */ }
      askCode();
    });
  } catch (e) {
    if (e.field === 'qr') fail('QR-код уже сменился. Наведите камеру на экран ещё раз — код обновляется каждые 30 секунд.');
    else if (e.field === 'pin') askCode(e.status === 401 ? '' : e.message);
    else fail(e.message, e.field === 'device', e.network || e.status >= 500 ? () => send(extra) : null);
  }
}

function askCode(err = '') {
  if (!group.needCode) { // группа без списка — фамилия и имя вводом
    body.innerHTML = `<h2>Кто вы?</h2><label class="field" style="margin-top:14px"><span>Фамилия и имя — по-русски</span><input class="input" id="nm" autocomplete="name" placeholder="Иванова Айпери"></label><div class="error hidden" id="err" style="margin-top:10px"></div>
      <button class="action big" type="button" id="go" style="margin-top:14px">Отметиться ↗</button>`;
    $('#go').addEventListener('click', () => { const v = $('#nm').value.trim(); if (v.split(/\s+/).length >= 2) send({ name: v }); else { $('#err').textContent = 'Напишите фамилию и имя.'; $('#err').classList.remove('hidden'); } });
    return;
  }
  body.innerHTML = `<h2>Кто вы?</h2><p class="sub">Код ученика из 6 цифр или логин и пароль от кабинета MetaLabs. Спросим один раз на этом телефоне.</p>
    <input class="input jn-pin" id="pin" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" aria-label="Код ученика из 6 цифр">
    <div class="error${err ? '' : ' hidden'}" id="err" style="margin-top:10px">${esc(err)}</div>
    <button class="action big" type="button" id="go" style="margin-top:14px">Отметиться ↗</button>${accountBox()}`;
  wireAccountBox(() => send());
  const pin = $('#pin');
  pin.focus();
  pin.addEventListener('input', () => { pin.value = pin.value.replace(/\D/g, '').slice(0, 6); });
  const go = () => { if (pin.value.length === 6) send({ pin: pin.value }); else { $('#err').textContent = 'В коде 6 цифр.'; $('#err').classList.remove('hidden'); } };
  $('#go').addEventListener('click', go);
  pin.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
}

async function start() {
  if (!code || !t) return fail('Ссылка неполная. Отсканируйте QR-код с экрана в классе.');
  let info;
  try { info = await api('/api/live/' + code + '/who?device=' + encodeURIComponent(deviceId())); } catch (e) { return fail(e.message, false, e.network || e.status >= 500 ? start : null); }
  group = info.group;
  if (!group) return fail('Эта ссылка не привязана к группе.');
  $('#groupTitle').textContent = group.title.toUpperCase();
  $('#eyebrow').textContent = 'Отметка на занятии · ' + group.title;
  if (info.me) send(); else askCode();
}
start();
