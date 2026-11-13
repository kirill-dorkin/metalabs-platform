// Отметка «в классе» по QR с экрана преподавателя: /att/?c=<код ссылки группы>&t=<код на 30 секунд>.
// Телефон уже знает ученика (выбирал себя на уроке или в тесте) — отметка сразу; иначе — нажать на своё ФИО.
import { $, $$, api, esc, credit, store, deviceId } from '/app/core.js';

$('#credit').innerHTML = credit();
const qs = new URLSearchParams(location.search);
const code = qs.get('c') || '', t = qs.get('t') || '';
const body = $('#body');
let group = null;

const fail = (text, retry) => {
  body.innerHTML = `<h2>Не получилось</h2><p class="sub">${esc(text)}</p>${retry ? '<button class="action big" type="button" id="again" style="margin-top:8px">Выбрать себя ещё раз</button>' : ''}`;
  $('#again')?.addEventListener('click', pick);
};

async function send(student) {
  body.innerHTML = '<p class="sub" style="margin-top:16px">Отмечаю…</p>';
  try {
    const r = await api('/api/live/' + code + '/checkin', { method: 'POST', body: { studentId: student.id || undefined, name: student.name, t, device: deviceId() } });
    store.set('ml_me:' + group.title, student.id || student.name);
    body.innerHTML = `<h2>Готово ✓</h2>
      <p class="sub">${esc(r.name)} — вы отмечены <b>в классе</b>${r.late ? `, с опозданием на ${r.lateMin} мин` : ''}.</p>
      <a class="action big" href="${esc(r.lessonUrl)}" style="margin-top:8px">Открыть урок на телефоне ↗</a>
      <p class="note" style="margin-top:12px;font-size:13px;color:#5d6455">Не вы? <button type="button" class="link-btn" id="other">Выбрать другое ФИО</button></p>`;
    $('#other').addEventListener('click', () => { store.set('ml_me:' + group.title, ''); pick(); });
  } catch (e) {
    if (e.field === 'qr') fail('QR-код уже сменился. Наведите камеру на экран ещё раз — код обновляется каждые 30 секунд.');
    else if (e.field === 'name') { store.set('ml_me:' + group.title, ''); pick(); }
    else fail(e.message, e.field === 'device');
  }
}

function pick() {
  if (!group.students.length) {
    body.innerHTML = `<h2>Кто вы?</h2><label class="field" style="margin-top:14px"><span>Фамилия и имя</span><input class="input" id="nm" autocomplete="name" placeholder="Иванова Айпери"></label>
      <button class="action big" type="button" id="go" style="margin-top:14px">Отметиться ↗</button>`;
    $('#go').addEventListener('click', () => { const v = $('#nm').value.trim(); if (v.split(/\s+/).length >= 2) send({ id: '', name: v }); });
    return;
  }
  body.innerHTML = `<h2>Кто вы?</h2><p class="sub">Нажмите на свои фамилию, имя и отчество.</p>
    <div class="jn-list jn-roster" role="radiogroup" aria-label="Ученик">${group.students.map((x) => `<button type="button" class="jn-lesson jn-person" data-s="${esc(x.id)}"><span>${esc(x.name)}</span></button>`).join('')}</div>`;
  $$('[data-s]', body).forEach((b) => b.addEventListener('click', () => send(group.students.find((x) => x.id === b.dataset.s))));
}

async function start() {
  if (!code || !t) return fail('Ссылка неполная. Отсканируйте QR-код с экрана в классе.');
  try { group = (await api('/api/live/' + code + '/who')).group; } catch (e) { return fail(e.message); }
  if (!group) return fail('Эта ссылка не привязана к группе.');
  $('#groupTitle').textContent = group.title.toUpperCase();
  $('#eyebrow').textContent = 'Отметка на занятии · ' + group.title;
  const saved = store.get('ml_me:' + group.title) || '';
  const me = group.students.find((x) => x.id === saved) || (!group.students.length && saved.includes(' ') ? { id: '', name: saved } : null);
  if (me) send(me); else pick();
}
start();
