// Запись на пробный урок по ссылке, которую менеджер отправляет людям (24.11, docs/UX.md §5ц, server/services/trials.js selfBook).
// Сначала день, потом время этого дня (вариантов на экране меньше — выбор быстрее, закон Хика), потом фамилия и имя, телефон;
// ошибка — у поля. Запись сразу видна менеджеру: дело «Подтвердить».
import { api, esc } from '/app/core.js';
import { normalizePhone } from '/app/validate.js';

const app = document.getElementById('app');
const TZ = 'Asia/Bishkek';
const dayKey = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: TZ });
const time = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const day = (t) => { const s = new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }); return s[0].toUpperCase() + s.slice(1); };
function dayName(t) {
  const d = dayKey(t), now = Date.now();
  return d === dayKey(now) ? 'Сегодня, ' + day(t).split(', ')[1] : d === dayKey(now + 864e5) ? 'Завтра, ' + day(t).split(', ')[1] : day(t);
}
const head = '<span class="eyebrow">MetaLabs · пробный урок</span>';
// кнопка дня: «Завтра» / «Четверг» и «26 ноября»
function dayChip(t) {
  const d = dayKey(t), now = Date.now();
  const top = d === dayKey(now) ? 'Сегодня' : d === dayKey(now + 864e5) ? 'Завтра' : new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, weekday: 'long' });
  return `<b>${esc(top[0].toUpperCase() + top.slice(1))}</b><span>${esc(new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long' }))}</span>`; // без сокращений «Чт», «нояб»
}

async function load() {
  let slots;
  try { slots = await api('/api/trial/slots'); } catch (e) { app.innerHTML = `${head}<div class="tr-err">${esc(e.message)}</div>`; return; }
  if (!slots.length) { app.innerHTML = `${head}<h1>Запись на пробный урок</h1><p class="tr-lead">На ближайшую неделю свободных занятий в расписании нет. Напишите менеджеру, который прислал вам эту ссылку.</p>`; return; }
  const days = new Map();
  for (const s of slots) { const k = dayKey(s.at); if (!days.has(k)) days.set(k, []); days.get(k).push(s); }
  app.innerHTML = `${head}
    <h1>Запись на пробный урок</h1>
    <p class="tr-lead">Выберите время и оставьте телефон. Менеджер напишет вам в WhatsApp.</p>
    <form id="f" novalidate>
      <fieldset><legend>Когда</legend>
        <div class="tr-days" id="days">${[...days.keys()].map((k, i) => `<button type="button" class="tr-day-btn" data-day="${esc(k)}" aria-pressed="${i === 0}">${dayChip(days.get(k)[0].at)}</button>`).join('')}</div>
        <div id="slots"></div>
        <p class="tr-ferr" id="err-slot" hidden></p>
      </fieldset>
      <fieldset><legend>Вы</legend>
        <div class="tr-f"><label class="field"><span>Фамилия и имя</span><input class="input" name="fullName" autocomplete="name" autocapitalize="words" enterkeyhint="next" placeholder="Сыдыков Айбек" aria-describedby="err-fullName"></label>
        <p class="tr-ferr" id="err-fullName" hidden></p></div>
        <div class="tr-f"><label class="field"><span>Телефон (WhatsApp)</span><input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="done" placeholder="0700 123 456" aria-describedby="err-phone"></label>
        <p class="tr-ferr" id="err-phone" hidden></p></div>
      </fieldset>
      <button type="submit" class="action tr-send">Записаться</button>
      <div class="tr-err" id="err" hidden></div>
    </form>`;

  const f = document.getElementById('f');
  let chosen = '', picked = [...days.keys()][0]; // выбранные время и день
  const drawSlots = () => {
    document.getElementById('slots').innerHTML = `<p class="tr-dayname">${esc(dayName(days.get(picked)[0].at))}</p><div class="tr-slots">${days.get(picked).map((s) => `
      <button type="button" class="tr-slot" data-key="${esc(s.key)}" aria-pressed="${s.key === chosen}"><b>${time(s.at)}</b>${s.title ? `<span>${esc(s.title)}</span>` : ''}</button>`).join('')}</div>`;
  };
  drawSlots();
  document.getElementById('days').onclick = (e) => {
    const b = e.target.closest('.tr-day-btn');
    if (!b) return;
    picked = b.dataset.day;
    f.querySelectorAll('.tr-day-btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    drawSlots();
  };
  const clear = () => { f.querySelectorAll('.tr-ferr, #err').forEach((e) => { e.hidden = true; }); f.querySelectorAll('.invalid').forEach((e) => e.classList.remove('invalid')); };
  const show = (field, text) => {
    const box = document.getElementById('err-' + field);
    if (!box) { const e = document.getElementById('err'); e.textContent = text; e.hidden = false; return; }
    box.textContent = text; box.hidden = false;
    if (field === 'slot') { f.querySelectorAll('.tr-slots').forEach((x) => x.classList.add('invalid')); f.querySelector('.tr-slot').focus(); }
    else { f[field].classList.add('invalid'); f[field].focus(); }
  };
  document.getElementById('slots').onclick = (e) => {
    const b = e.target.closest('.tr-slot');
    if (!b) return;
    chosen = b.dataset.key;
    f.querySelectorAll('.tr-slot').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    document.getElementById('err-slot').hidden = true;
    f.querySelectorAll('.tr-slots').forEach((x) => x.classList.remove('invalid'));
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    clear();
    if (!chosen) return show('slot', 'Выберите время: нажмите на него.');
    if (!f.fullName.value.trim()) return show('fullName', 'Впишите фамилию и имя.');
    const p = normalizePhone(f.phone.value);
    if (p.error) return show('phone', p.error);
    const btn = f.querySelector('[type=submit]');
    btn.disabled = true;
    try {
      const r = await api('/api/trial', { method: 'POST', body: { slot: chosen, fullName: f.fullName.value, phone: f.phone.value } });
      done(r);
    } catch (x) { btn.disabled = false; show(x.field || '', x.message); }
  };
}

function done(r) {
  document.title = 'Вы записаны · MetaLabs';
  app.innerHTML = `${head}
    <h1>Вы записаны, ${esc(r.fullName.split(' ')[1] || r.fullName)}!</h1>
    <div class="tr-when" role="status"><b>${esc(dayName(r.at))}, ${time(r.at)}</b>${r.title ? `<span>${esc(r.title)}</span>` : ''}</div>
    <ol class="tr-next">
      <li>Менеджер напишет вам в WhatsApp.</li>
      <li>На уроке отсканируйте телефоном QR «Для гостей» на экране: урок откроется у вас на телефоне.</li>
    </ol>
    <p class="tr-note">Сделайте скриншот, чтобы не забыть время.</p>`;
  window.scrollTo(0, 0);
}

load();
