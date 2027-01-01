// Отметка «в классе» по QR с экрана преподавателя: /att/?c=<код ссылки группы>&t=<код на 30 секунд>.
// Устройство уже знакомо (ученик входил на уроке или в тесте) — отметка сразу; иначе — один раз номер телефона и пароль кабинета.
// Список ФИО группы здесь не показывается.
import { $, api, esc, credit, deviceId, accountBox, wireAccountBox } from '/app/core.js';

$('#credit').innerHTML = credit();
const qs = new URLSearchParams(location.search);
const code = qs.get('c') || '', t = qs.get('t') || '';
const body = $('#body');
let group = null;

// retry — нет связи: «Попробовать ещё раз» с тем же кодом (25.12: раньше оставалось только обновлять страницу и вводить код заново)
const fail = (text, retry, title = 'Не получилось') => {
  body.innerHTML = `<h2>${title}</h2><p class="sub">${esc(text)}</p>${retry ? '<button class="action big" type="button" id="retry" style="margin-top:8px">Попробовать ещё раз</button>' : ''}`;
  $('#retry')?.addEventListener('click', retry);
};

// entered: только что вошёл номером и паролем на этой странице
async function send(extra = {}, entered = false) {
  body.innerHTML = '<p class="sub" style="margin-top:16px">Отмечаю…</p>';
  try {
    const r = await api('/api/live/' + code + '/checkin', { method: 'POST', body: { t, device: deviceId(), ...extra } });
    body.innerHTML = `<h2>Готово ✓</h2>
      <p class="sub">${esc(r.name)} — вы отмечены <b>в классе</b>${r.late ? `, с опозданием на ${r.lateMin} мин` : ''}.</p>
      <a class="action big" href="${esc(r.lessonUrl)}" style="margin-top:8px">Открыть урок на телефоне ↗</a>
      <p class="note" style="margin-top:12px;font-size:13px;color:#5d6455">Не вы? <button type="button" class="link-btn" id="other">Войти другим номером</button></p>`;
    $('#other').addEventListener('click', async () => {
      try { await api('/api/live/' + code + '/forget', { method: 'POST', body: { device: deviceId() } }); } catch { /* всё равно спросим */ }
      askCode();
    });
  } catch (e) {
    if (e.field === 'qr' && entered) fail('QR-код сменился, пока вы вводили пароль. Наведите камеру на экран ещё раз: вводить больше ничего не нужно.', null, 'Вы вошли');
    else if (e.field === 'qr') fail('QR-код уже сменился. Наведите камеру на экран ещё раз — код обновляется каждые 30 секунд.');
    else if (e.field === 'pin') askCode(e.status !== 401 ? e.message : entered ? 'Вы учитесь в другой группе: это не ваше занятие. Если это ошибка, напишите менеджеру.' : '');
    else fail(e.message, e.network || e.status >= 500 ? () => send(extra, entered) : null);
  }
}

function askCode(err = '') {
  if (!group.needCode) { // группа без списка — фамилия и имя вводом
    body.innerHTML = `<h2>Кто вы?</h2><label class="field" style="margin-top:14px"><span>Фамилия и имя — по-русски</span><input class="input" id="nm" autocomplete="name" placeholder="Иванова Айпери"></label><div class="error hidden" id="err" style="margin-top:10px"></div>
      <button class="action big" type="button" id="go" style="margin-top:14px">Отметиться ↗</button>`;
    $('#go').addEventListener('click', () => { const v = $('#nm').value.trim(); if (v.split(/\s+/).length >= 2) send({ name: v }); else { $('#err').textContent = 'Напишите фамилию и имя.'; $('#err').classList.remove('hidden'); } });
    return;
  }
  // 26.12: старый код из 6 цифр убран — только номер телефона и пароль кабинета
  body.innerHTML = `<h2>Кто вы?</h2><p class="sub">Номер телефона и пароль от кабинета MetaLabs (первый раз 0000). Спросим один раз на этом телефоне.</p>
    <div class="error${err ? '' : ' hidden'}" id="err" style="margin-top:10px">${esc(err)}</div>${accountBox()}`;
  wireAccountBox(() => send({}, true));
  $('#accMail').focus();
}

async function start() {
  if (!code || !t) return fail('Ссылка неполная. Отсканируйте QR-код с экрана в классе.');
  let info;
  try { info = await api('/api/live/' + code + '/who?device=' + encodeURIComponent(deviceId())); } catch (e) { return fail(e.message, e.network || e.status >= 500 ? start : null); }
  group = info.group;
  if (!group) return fail('Эта ссылка не привязана к группе.');
  $('#groupTitle').textContent = group.title.toUpperCase();
  $('#eyebrow').textContent = 'Отметка на занятии · ' + group.title;
  if (info.me) send(); else askCode();
}
start();
