// Анкета ученика по личной ссылке из WhatsApp (server/services/enroll.js). Проверка — те же правила, что на сервере.
import { api, esc, store, deviceId, credit } from '/app/core.js';
import { checkEnroll, cleanNameInput, normalizePhone, formatPhone, parseBirth, AIMS, CHOSE } from '/app/validate.js';

const app = document.getElementById('app');
document.getElementById('credit').innerHTML = credit(); // подпись разработчика, как на страницах теста и отметки
const key = new URLSearchParams(location.search).get('k') || '';
const DRAFT = 'mlp_anketa:' + key;
const MODE = { class: 'В классе (очно)', online: 'Онлайн', hybrid: 'Гибрид: то в классе, то онлайн' };
// пояснения к целям (подпись под кнопкой); сами названия — в validate.js, их видит и преподаватель
const AIM_HINT = { job: 'найти работу в IT', own: 'делать свои сайты и приложения', switch: 'перейти в IT из другой сферы', self: 'для себя, интересно' };
let info = null;

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const fail = (msg) => { app.innerHTML = `<span class="eyebrow">MetaLabs · анкета ученика</span><div class="ak-err" style="margin-top:20px">${esc(msg)}</div>`; };

async function load() {
  if (!key) return fail('В ссылке нет кода. Откройте ссылку из сообщения целиком.');
  try { info = await api(`/api/anketa/${encodeURIComponent(key)}?device=${encodeURIComponent(deviceId())}`); } catch (e) { return fail(e.message); }
  if (info.done) return done();
  form();
}

function done() {
  try { localStorage.removeItem(DRAFT); } catch { /* */ }
  const d = info.data;
  const age = d.birth ? parseBirth(d.birth).age : null;
  document.title = 'Анкета заполнена · MetaLabs';
  app.innerHTML = `<div class="ak-done">
    <span class="eyebrow">MetaLabs · ${esc(info.group)}</span>
    <h1>Готово, ${esc(d.firstName)}! Вы в группе.</h1>
    ${info.cabinet ? `<a class="action" id="cab" href="${esc(info.cabinet)}" style="margin:8px 0 4px">Мой кабинет: уроки, записи, ДЗ</a>` : ''}
    <p class="ak-note">${info.known ? '<b>Этот телефон уже узнаёт вас</b>: на уроке входить не нужно.' : 'Нажмите «Мой кабинет»: этот телефон запомнит вас, и на уроке входить не нужно.'} На другом телефоне или ноутбуке ${info.login ? `войдите на <a href="/me/">странице входа</a> номером ${esc(info.login)}, первый раз пароль 0000.` : 'откройте эту же ссылку и нажмите «Мой кабинет».'}</p>
    ${d.parentPhone ? '<p class="ak-note">Родители входят своим номером из анкеты. Первый раз пароль 0000.</p>' : ''}
    <div class="ak-sum">
      <div><span>Фамилия, имя</span><b>${esc(info.fullName)}</b></div>
      <div><span>Учусь</span><b>${esc(MODE[d.mode])}</b></div>
      <div><span>Дата рождения</span><b>${esc(d.birth.split('-').reverse().join('.'))}${age !== null ? ` (${age} ${plural(age, 'год', 'года', 'лет')})` : ''}</b></div>
      <div><span>WhatsApp</span><b>${d.phone ? esc(formatPhone(d.phone)) : 'своего нет'}</b></div>
      ${d.parentPhone ? `<div><span>Родитель</span><b>${esc(d.parentName)}, ${esc(formatPhone(d.parentPhone))}</b></div>` : ''}
      ${d.aim ? `<div><span>Цель</span><b>${esc(AIMS[d.aim])}</b></div>` : ''}
      ${d.chose.length ? `<div><span>Почему MetaLabs</span><b>${esc(d.chose.map((k) => (k === 'other' && d.choseNote ? d.choseNote : CHOSE[k])).join(', '))}</b></div>` : ''}
    </div>
    <button type="button" class="action ghost" id="edit">Исправить данные</button>
    <p class="ak-note" style="margin-top:18px">Ссылка личная, никому её не пересылайте. Исправить данные можно по ней же.</p>
  </div>`;
  document.getElementById('edit').onclick = () => form(d);
  document.getElementById('cab')?.addEventListener('click', () => { api(`/api/anketa/${encodeURIComponent(key)}/phone`, { method: 'POST', body: { device: deviceId() }, keepalive: true }).catch(() => {}); });
}

function form(prev) {
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch { /* */ }
  const d = prev || draft || { firstName: info.hint.split(' ')[0], phone: info.phoneText };
  if (prev) d.birth = prev.birth ? prev.birth.split('-').reverse().join('.') : '';
  if (prev && prev.phone) d.phone = formatPhone(prev.phone);
  if (prev && prev.parentPhone) d.parentPhone = formatPhone(prev.parentPhone);
  const val = (k) => esc(d[k] || '');
  document.title = 'Анкета ученика · MetaLabs';
  app.innerHTML = `<span class="eyebrow">MetaLabs · ${esc(info.group)}</span>
    <h1>${prev ? 'Исправить анкету' : 'Анкета ученика'}</h1>
    <p class="ak-lead">${prev ? 'Исправьте, что нужно, и сохраните.' : 'Две минуты. После анкеты этот телефон узнаёт вас на уроках и в тестах.'}</p>
    <form id="f" novalidate autocomplete="on">
      <fieldset><legend>Вы</legend>
        <label class="field"><span>Фамилия</span><input class="input" name="lastName" autocomplete="family-name" autocapitalize="words" value="${val('lastName')}" placeholder="Например: Асанова или Курманбек уулу"><small class="field-error" data-err="lastName"></small><small>Как в паспорте</small></label>
        <label class="field"><span>Имя</span><input class="input" name="firstName" autocomplete="given-name" autocapitalize="words" value="${val('firstName')}"><small class="field-error" data-err="firstName"></small></label>
        <label class="field"><span>Отчество</span><input class="input" name="middleName" autocomplete="additional-name" autocapitalize="words" value="${val('middleName')}" placeholder="Например: Бакытовна"><small class="field-error" data-err="middleName"></small><small>Как в паспорте. Если фамилия вида «Курманбек уулу» — отчество не нужно.</small></label>
        <label class="field"><span>Дата рождения</span><input class="input" name="birth" inputmode="numeric" autocomplete="bday" placeholder="ДД.ММ.ГГГГ" maxlength="10" value="${val('birth')}"><small class="field-error" data-err="birth"></small><div class="ak-age" id="age"></div></label>
      </fieldset>
      <fieldset><legend>Как учитесь</legend>
        <div class="ak-modes" id="modes">
          <label class="ak-mode"><input type="radio" name="mode" value="class" ${d.mode === 'class' ? 'checked' : ''}><b>В классе</b><small>прихожу на занятия очно</small></label>
          <label class="ak-mode"><input type="radio" name="mode" value="online" ${d.mode === 'online' ? 'checked' : ''}><b>Онлайн</b><small>подключаюсь из дома или из другого города</small></label>
          <label class="ak-mode"><input type="radio" name="mode" value="hybrid" ${d.mode === 'hybrid' ? 'checked' : ''}><b>Гибрид</b><small>то в классе, то онлайн</small></label>
        </div><small class="field-error" data-err="mode"></small>
      </fieldset>
      <fieldset><legend>Связь</legend>
        <label class="field" id="phoneField"><span>Ваш WhatsApp</span><input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" value="${val('phone')}" placeholder="+996 555 123 456"><small class="field-error" data-err="phone"></small><small>Сообщение пришло на ${esc(info.phoneText)}. Если это номер родителя — впишите свой.</small></label>
        <label class="check-row hidden" id="noPhoneRow" style="margin-top:12px"><input type="checkbox" name="noPhone" ${d.noPhone ? 'checked' : ''}><span>У меня нет своего WhatsApp</span></label>
        <div class="ak-parent ak-block hidden" id="parent">
          <p class="ak-note" style="margin:0 0 14px">Вам нет 18 — укажите контакт родителя.</p>
          <label class="field"><span>Имя родителя</span><input class="input" name="parentName" autocapitalize="words" value="${val('parentName')}" placeholder="Например: Мээрим"><small class="field-error" data-err="parentName"></small></label>
          <label class="field"><span>WhatsApp родителя</span><input class="input" name="parentPhone" type="tel" inputmode="tel" value="${val('parentPhone')}" placeholder="+996 555 123 456"><small class="field-error" data-err="parentPhone"></small></label>
        </div>
      </fieldset>
      <fieldset><legend>Зачем учитесь</legend>
        <div class="ak-modes" id="aims">${Object.entries(AIMS).map(([k, t]) => `<label class="ak-mode"><input type="radio" name="aim" value="${k}" ${d.aim === k ? 'checked' : ''}><b>${esc(t)}</b><small>${esc(AIM_HINT[k])}</small></label>`).join('')}</div>
        <small class="field-error" data-err="aim"></small>
      </fieldset>
      <fieldset id="chose"><legend>Почему выбрали MetaLabs <i>можно несколько</i></legend>
        <div class="ak-checks">${Object.entries(CHOSE).map(([k, t]) => `<label class="check-row"><input type="checkbox" name="chose" value="${k}" ${(d.chose || []).includes(k) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>
        <label class="field hidden" id="choseNoteField" style="margin-top:12px"><span>Что именно</span><input class="input" name="choseNote" maxlength="200" value="${val('choseNote')}" placeholder="Например: друг посоветовал"></label>
        <small class="field-error" data-err="chose"></small>
      </fieldset>
      <label class="check-row ak-block" id="consentRow"><input type="checkbox" name="consent" ${prev ? 'checked' : ''}><span>Согласен(на) на обработку моих данных в MetaLabs — для учёта посещаемости и успеваемости, аналитики обучения и связи со мной.</span></label>
      <small class="field-error" data-err="consent"></small>
      <div id="msg"></div>
      <button class="action ak-send" id="send">${prev ? 'Сохранить' : 'Отправить анкету'}</button>
      ${prev ? '<button type="button" class="action ghost" id="back" style="width:100%">Отмена</button>' : ''}
    </form>`;

  const f = document.getElementById('f');
  const touched = new Set();
  const data = () => ({
    lastName: f.lastName.value, firstName: f.firstName.value, middleName: f.middleName.value, birth: f.birth.value,
    mode: f.mode.value, aim: f.aim.value, chose: [...f.querySelectorAll('[name=chose]:checked')].map((x) => x.value), choseNote: f.choseNote.value, phone: f.phone.value, noPhone: f.noPhone.checked, parentName: f.parentName.value, parentPhone: f.parentPhone.value, consent: f.consent.checked,
  });
  const setErr = (k, msg) => {
    const el = f.querySelector(`[data-err="${k}"]`);
    if (el) { el.textContent = msg || ''; el.classList.toggle('show', !!msg); }
    if (k === 'mode' || k === 'aim') document.getElementById(k === 'mode' ? 'modes' : 'aims').classList.toggle('invalid', !!msg);
    else if (k === 'chose') f.choseNote.classList.toggle('invalid', !!msg && f.querySelector('[name=chose][value=other]').checked);
    else if (f[k] && f[k].classList) f[k].classList.toggle('invalid', !!msg);
  };
  // показываем ошибку поля, когда из него ушли (или после «Отправить»), — не во время набора
  const check = (all = false) => {
    const r = checkEnroll(data(), { hint: info.hint });
    for (const k of ['lastName', 'firstName', 'middleName', 'birth', 'mode', 'phone', 'parentName', 'parentPhone', 'aim', 'chose', 'consent']) setErr(k, all || touched.has(k === 'chose' && f.querySelector('[name=chose][value=other]').checked ? 'choseNote' : k) ? r.errors[k] : ''); // «Другое»: ошибку про пустое поле — когда из поля ушли
    const b = parseBirth(f.birth.value);
    const minor = !b.error && b.age < 18;
    document.getElementById('age').textContent = b.error ? '' : `${b.age} ${plural(b.age, 'год', 'года', 'лет')}`;
    document.getElementById('parent').classList.toggle('hidden', !minor);
    document.getElementById('choseNoteField').classList.toggle('hidden', !f.querySelector('[name=chose][value=other]').checked);
    document.getElementById('noPhoneRow').classList.toggle('hidden', !minor);
    if (!minor && f.noPhone.checked) f.noPhone.checked = false;
    f.phone.disabled = minor && f.noPhone.checked;
    document.getElementById('phoneField').style.opacity = f.phone.disabled ? '.5' : '';
    return r;
  };
  const saveDraft = () => { if (!prev) { try { const x = data(); delete x.consent; localStorage.setItem(DRAFT, JSON.stringify(x)); } catch { /* */ } } };

  // ввод: в ФИО только буквы, дефис, пробел; дата — точки сами
  for (const k of ['lastName', 'firstName', 'middleName', 'parentName']) f[k].addEventListener('input', () => { const p = f[k].selectionStart, v = cleanNameInput(f[k].value); if (v !== f[k].value) { f[k].value = v; try { f[k].setSelectionRange(p - 1, p - 1); } catch { /* */ } } });
  f.birth.addEventListener('input', (e) => {
    f.birth.value = f.birth.value.replace(/[^\d./\-]/g, '').replace(/[/\-]/g, '.');
    if (e.inputType === 'insertText' && /\d/.test(e.data || '') && /^(\d{2}|\d{1,2}\.\d{2})$/.test(f.birth.value)) f.birth.value += '.';
  });
  f.addEventListener('focusout', (e) => { if (e.target.name) { touched.add(e.target.name); if (/phone/i.test(e.target.name)) { const p = normalizePhone(e.target.value); if (p.digits) e.target.value = formatPhone(p.digits); } check(); } });
  f.addEventListener('input', () => { document.getElementById('msg').innerHTML = ''; check(); saveDraft(); });
  f.addEventListener('change', (e) => { if (e.target.name) touched.add(e.target.name); check(); saveDraft(); });
  document.getElementById('back')?.addEventListener('click', done);
  check();

  const send = async (confirm = false) => {
    const r = check(true);
    const msg = document.getElementById('msg');
    const first = Object.keys(r.errors)[0];
    if (first) {
      msg.innerHTML = `<div class="ak-err">Проверьте: ${esc(r.errors[first])}</div>`;
      (first === 'mode' || first === 'aim' ? f.querySelector(`[name=${first}]`) : first === 'chose' ? (f.querySelector('[name=chose][value=other]').checked ? f.choseNote : f.querySelector('[name=chose]')) : f[first])?.focus?.();
      f.querySelector(`[data-err="${first}"]`)?.closest('.field, fieldset, .check-row')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (!confirm && Object.keys(r.warnings).length) return warn(r.warnings, r.value);
    const btn = document.getElementById('send');
    btn.disabled = true; btn.textContent = 'Отправляю…';
    try {
      info = await api('/api/anketa/' + encodeURIComponent(key), { method: 'POST', body: { ...data(), confirm, device: deviceId() } });
      done();
      window.scrollTo(0, 0);
    } catch (e) {
      btn.disabled = false; btn.textContent = prev ? 'Сохранить' : 'Отправить анкету';
      if (e.needConfirm) return warn(e.warnings || { [e.field]: e.message }, r.value);
      if (e.errors) for (const [k, m] of Object.entries(e.errors)) { touched.add(k); setErr(k, m); }
      else if (e.field) setErr(e.field, e.message);
      msg.innerHTML = `<div class="ak-err">${esc(e.network ? 'Нет связи — проверьте интернет и нажмите ещё раз.' : e.message)}${e.status === 409 && e.field === 'lastName' ? ' <a href="/me/">Войти в кабинет</a>' : ''}</div>`;
    }
  };
  // предупреждение: можно исправить или подтвердить
  const warn = (w, v) => {
    const swap = !!w.lastName;
    document.getElementById('msg').innerHTML = `<div class="ak-warn">${Object.values(w).map((t) => `<p>${esc(t)}</p>`).join('')}
      <div class="row">${swap ? `<button type="button" class="action sm" id="swap">Поменять местами: ${esc(v.firstName)} — фамилия</button>` : ''}
      <button type="button" class="action ${swap ? 'ghost' : ''} sm" id="ok">Да, всё верно</button></div></div>`;
    document.getElementById('msg').scrollIntoView({ block: 'center', behavior: 'smooth' });
    document.getElementById('ok').onclick = () => send(true);
    const sw = document.getElementById('swap');
    if (sw) sw.onclick = () => { const a = f.lastName.value; f.lastName.value = f.firstName.value; f.firstName.value = a; document.getElementById('msg').innerHTML = ''; saveDraft(); check(); };
  };
  f.addEventListener('submit', (e) => { e.preventDefault(); send(false); });
}

load();
