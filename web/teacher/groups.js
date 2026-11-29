// Кабинет · группы и ученики.
//   #/groups       — все группы и новая группа
//   #/groups/<id>  — ученики (ФИО, формат обучения: очно / онлайн), посещаемость по занятиям, результаты тестов, настройки группы
// Ученик — запись: к ней привязаны его тесты уроков, итоговые и посещаемость. Убрать из группы — в архив, результаты остаются.
import { $, $$, api, esc, toast, confirmDialog, pctClass, store } from '/app/core.js';
import { formatPhone, AIMS, CHOSE, LEAVE, LEAVE_SELF, checkLeave } from '/app/validate.js';
import { COLS as SM_COLS, rowCells, CSS as SM_CSS } from '/app/summary.js';
if (!document.getElementById('smCss')) { const st = document.createElement('style'); st.id = 'smCss'; st.textContent = SM_CSS; document.head.append(st); }
import { programSetup, bindProgram, lessonOptions, editHtml } from './program.js';
import * as GR from '/app/group-rows.js';
import { pickNow, inNow } from '/app/today.js';
import { presenceState, testsState, paceState, careState } from '/app/group-state.js';

const app = $('#app');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const students = (n) => `${n} ${plural(n, 'ученик', 'ученика', 'учеников')}`;
const fail = (e) => { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; };
const MODE = { class: 'Очно', online: 'Онлайн' };
const listHint = 'По одному в строке: Фамилия Имя Отчество. Можно вставить список из таблицы.';

// Урок по id: «JavaScript #14» и полное название (из карты курса)
function lessonName(id) {
  const [tid, nn] = String(id).split('/');
  const t = (window.COURSE?.tracks || []).find((x) => x.id === tid);
  const l = t?.lessons.find((x) => x.n === Number(nn));
  const head = (t ? t.prefix || t.name : tid) + ' #' + Number(nn);
  return { head, full: l ? head + '. ' + l.title : head };
}
const hm = (ms) => (ms ? new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '');
const dateLong = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export async function route([id], query) {
  const t0 = query?.get('tab'), t = t0 === 'progress' ? 'care' : t0; // #/groups/<id>?tab=att — открыть нужную вкладку; старое «progress» → «Внимание»
  if (id && GTABS.some(([k]) => k === t)) gTabs[id] = t;
  if (id) {
    await renderGroup(id);
    // ?box=careCard — из «Дел»: прокрутить к нужному блоку (блоки грузятся отдельно — ждём до 4 с)
    const box = query?.get('box');
    if (box && /^\w+$/.test(box)) for (let i = 0; i < 20; i++) { const el = document.getElementById(box); if (el && el.offsetHeight) { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); break; } await new Promise((r) => setTimeout(r, 200)); }
    return;
  }
  return renderList();
}

// ───────── Все группы
async function renderList() {
  let groups, all, rowsData;
  try { [groups, all, rowsData] = await Promise.all([api('/api/teacher/groups'), api('/api/teacher/groups?archived=1'), GR.loadGroups()]); } catch (e) { return fail(e); }
  const archived = all.filter((g) => g.archived);
  const showArch = location.hash.includes('archived');
  const list = showArch ? archived : groups;
  const modes = (g) => {
    const online = g.students.filter((s) => s.mode === 'online').length;
    return g.count ? `${students(g.count)}${online ? ` · онлайн ${online}` : ''}` : 'учеников пока нет';
  };
  // «Новая группа» — у руководителя и владельца (27.11, Кирилл: «Учитель не должен иметь возможность создавать группу»; сервер тоже не даст)
  const canCreate = ['head', 'owner'].includes(window.MLU?.role || 'owner');
  app.innerHTML = `<main class="tq-page">
    ${showArch ? `<section class="tq-head"><div><h1 class="title">Архив групп</h1></div><a class="text-btn" href="#/groups">← Действующие группы</a></section>` : ''}
    ${showArch ? `<div class="gp-grid">${list.map((g) => `<a class="card gp-card" href="#/groups/${g.id}"><span class="eyebrow" style="margin:0">${modes(g)}</span><h2>${esc(g.title)}</h2><span class="muted small">Ученики, посещаемость, тесты →</span></a>`).join('')}</div>`
      : rowsData.list.length ? `<div class="groups">${GR.groupRows(rowsData.list, rowsData.rooms, rowsData.tests).html}</div>` : ''}
    <div class="gp-grid">
      ${showArch ? '' : !canCreate ? (list.length ? '' : '<p class="note" id="noGroups">Групп пока нет. Их назначит руководитель обучения.</p>') : `${list.length ? '<details class="card gp-new-wrap" id="newGroupBox"><summary class="gp-new-btn"><b>+</b><span>Новая группа</span><small>название, следующий урок, список</small></summary>' : ''}<form class="${list.length ? '' : 'card '}gp-new stack" id="newGroup" novalidate>
        ${list.length ? '' : '<span class="eyebrow" style="margin:0">Новая группа</span>'}
        <label class="field"><span>Название</span><input class="input" name="title" maxlength="60" placeholder="18 группа" required></label>
        <label class="field"><span>Следующий урок группы</span><select class="input" name="position" required>${lessonOptions('html/01')}</select><small>Новая группа — «HTML&CSS #1». Если группа уже учится — урок, который у неё следующий.</small></label>
        <label class="field"><span>Ученики</span><textarea class="input" name="students" rows="5" placeholder="Асанова Алина Бакытовна&#10;Иванов Пётр Сергеевич"></textarea><small>${listHint} Можно добавить позже.</small></label>
        <div class="error hidden" id="ngErr"></div>
        <div><button class="action">Создать группу</button></div>
      </form>${list.length ? '</details>' : ''}`}
    </div>
    ${!list.length && showArch ? '<p class="note">Архив пуст.</p>' : ''}
    ${!showArch && archived.length ? `<p><a class="text-btn" href="#/groups?archived">Архив групп: ${archived.length}</a></p>` : ''}
  </main>`;
  // профиль группы на карточке — после отрисовки (считается по данным, не задерживает страницу)
  $$('[data-profile]').forEach(async (el) => {
    try {
      const p = await api('/api/teacher/groups/' + el.dataset.profile + '/profile');
      if (p.kind === 'little' || !document.contains(el)) return;
      el.className = 'gpf-kind gpf-' + p.kind + ' gpf-chip';
      el.textContent = KIND[p.kind][0] + (p.mixed ? ' · разнородная' : '');
      el.title = p.reasons.map((r) => r.text).join(' · ');
    } catch { /* без профиля */ }
  });
  $('#newGroup')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    $('#ngErr').classList.add('hidden');
    try {
      const g = await api('/api/teacher/groups', { method: 'POST', body: { title: f.title.value, students: f.students.value, position: f.position.value } });
      location.hash = '#/groups/' + g.id;
    } catch (err) {
      $('#ngErr').textContent = err.message; $('#ngErr').classList.remove('hidden');
      if (err.field && f[err.field]) f[err.field].classList.add('invalid');
    }
  });
  $$('#newGroup .input').forEach((i) => i.addEventListener('input', () => i.classList.remove('invalid')));
}

// WhatsApp, возраст и родитель из анкеты — строкой под ФИО
const ageOf = (iso) => { if (!iso) return null; const [y, m, d] = iso.split('-').map(Number), n = new Date(); return n.getFullYear() - y - (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d) ? 1 : 0); };
function contactLine(s) {
  if (!s.phone && !s.parentPhone && !s.birthDate) return '';
  const a = ageOf(s.birthDate);
  const parts = [s.phone ? `<a href="https://wa.me/${esc(s.phone)}" target="_blank" rel="noopener">${esc(formatPhone(s.phone))}</a>` : 'своего WhatsApp нет',
    a !== null ? `${a} ${plural(a, 'год', 'года', 'лет')}` : '',
    s.parentPhone ? `родитель ${esc(s.parentName)}: <a href="https://wa.me/${esc(s.parentPhone)}" target="_blank" rel="noopener">${esc(formatPhone(s.parentPhone))}</a>` : ''];
  return `<span class="muted small gp-sub">${parts.filter(Boolean).join(' · ')}</span>`;
}

// ───────── Кабинет ученика глазами ученика (24.11, Кирилл: «сделай, чтобы я мог показать кабинет»): та же личная ссылка с look=1 —
// этот телефон ученика не запоминает, нажатия не сохраняются (web/me/me.js). Окно открываем сразу (иначе браузер его заблокирует)
export async function lookCabinet(id) {
  const w = window.open('', '_blank');
  try {
    const r = await api('/api/teacher/students/' + id + '/report-link', { method: 'POST', body: { renew: false } });
    const url = location.origin + r.path + '&look=1';
    if (w) w.location.href = url; else location.href = url;
  } catch (e) { w?.close(); toast(e.message); }
}

// ───────── Почему ушёл (29.11, Кирилл: «если ушёл раньше, почему, обязательно узнавать»): «Убрать из группы» — только с причиной.
// Ушёл с курса — можно сразу спросить самого ученика в WhatsApp: ссылка на его кабинет, там один вопрос (web/me/me.js exitHtml).
// Окно для нажатия открывается сразу, до запроса: иначе Safari его не откроет (как lookCabinet).
const NOT_LEFT = ['moved', 'mistake']; // не ушёл с курса: спрашивать ученика не о чем
function leaveDialog(s, { ask = true } = {}) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    const to = s.phone || s.parentPhone;
    wrap.innerHTML = `<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="lvT" style="max-height:calc(100dvh - 32px);overflow:auto">
      <h2 id="lvT">Почему уходит?</h2><p><b>${esc(s.fullName)}</b>. Тесты и посещаемость сохранятся.</p>
      <div class="lv-list">${Object.entries(LEAVE).map(([k, t]) => `<label class="check-row"><input type="radio" name="reason" value="${k}" ${s.leftReason === k ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>
      <label class="field" style="margin-top:12px"><span>Подробнее</span><textarea class="input" name="note" rows="2" maxlength="500">${esc(s.leftNote || '')}</textarea></label>
      ${ask && to ? `<label class="check-row" id="lvAsk" style="margin-top:12px"><input type="checkbox" name="ask" checked><span>Спросить ученика в WhatsApp, почему ушёл</span></label>` : ''}
      <p class="field-error" id="lvErr" aria-live="polite"></p>
      <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">${s.archived ? 'Сохранить' : 'Убрать из группы'}</button></div></form>`;
    document.body.append(wrap);
    const f = wrap.querySelector('form');
    const done = (v) => { wrap.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } };
    document.addEventListener('keydown', onKey, true);
    const sync = () => { const a = wrap.querySelector('#lvAsk'); if (a) a.hidden = NOT_LEFT.includes(f.reason.value); };
    f.onchange = sync; sync();
    wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) done(null); });
    f.onsubmit = (e) => {
      e.preventDefault();
      const L = checkLeave({ reason: f.reason.value, note: f.note.value });
      if (L.error) { const er = wrap.querySelector('#lvErr'); er.textContent = L.error; er.classList.add('show'); return; }
      const asking = f.ask?.checked && !NOT_LEFT.includes(L.reason);
      done({ leftReason: L.reason, leftNote: L.note, win: asking ? window.open('', '_blank') : null });
    };
    (f.querySelector('[name=reason]:checked') || f.reason[0]).focus();
  });
}
// написать ушедшему: ссылка на кабинет, там вопрос «почему ушли» (ссылка та же, что у ученика: renew: false)
async function askWhy(s, w) {
  try {
    const r = await api('/api/teacher/students/' + s.id + '/report-link', { method: 'POST', body: { renew: false } });
    const text = `Здравствуйте, ${s.firstName || s.fullName.split(' ')[1] || ''}! Это MetaLabs. Жаль, что вы больше не учитесь с нами. Расскажите, пожалуйста, почему: один вопрос, минута времени. Это поможет нам стать лучше.\n${location.origin + r.path}`;
    const url = 'https://wa.me/' + (s.phone || s.parentPhone) + '?text=' + encodeURIComponent(text);
    if (w) w.location.href = url; else location.href = url;
  } catch (e) { w?.close(); toast(e.message); }
}
// убрать из группы (или у убранного поправить причину); результат — ученик или null (отменили)
export async function leaveStudent(s, after) {
  const r = await leaveDialog(s, { ask: !s.exitAt });
  if (!r) return null;
  try { await api('/api/teacher/students/' + s.id, { method: 'PATCH', body: { archived: true, leftReason: r.leftReason, leftNote: r.leftNote } }); } catch (e) { r.win?.close(); toast(e.message); return null; }
  if (r.win) askWhy(s, r.win);
  if (!s.archived) toast(s.fullName + ' убран(а) из группы', 9000, { label: 'Вернуть', run: async () => { await api('/api/teacher/students/' + s.id, { method: 'PATCH', body: { archived: false } }); after(); } });
  else toast('Причина сохранена');
  after();
  return r;
}

// ───────── «Нужно внимание» (19.11, Кирилл: «не объясняет, в чём проблема у каждого»): у каждого — причины, заметка,
// «Написать» (готовое сообщение ученику или родителю в WhatsApp, текст можно поправить) и «Заметка / отложить»
const FOREVER = 32503680000000; // как в server/services/groups.js — «убран из списка»
const dayMonth = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
function careCard(an) {
  const row = (x, off) => `<li class="care-row" data-care-row="${esc(x.studentId)}">
      <div class="care-who"><a href="#/students/${esc(x.studentId)}"><b>${esc(x.name)}</b></a>${x.mode === 'online' ? ' <span class="muted small">онлайн</span>' : ''}
        ${off ? `<span class="muted small">${x.until >= FOREVER ? '· убран из списка' : '· отложен до ' + esc(dayMonth(x.until))}</span>` : ''}</div>
      <ul class="care-why">${x.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      ${x.note ? `<p class="care-note">📝 ${esc(x.note)}</p>` : ''}
      <div class="actions care-acts">${off ? `<button type="button" class="action ghost sm" data-care-back="${esc(x.studentId)}">Вернуть в список</button>` : `<button type="button" class="action secondary sm" data-care-write="${esc(x.studentId)}">Написать</button>`}
        <button type="button" class="action ghost sm" data-care-note="${esc(x.studentId)}">${x.note ? 'Заметка / отложить' : 'Добавить заметку / отложить'}</button></div></li>`;
  return `<section class="card" id="careCard">
    <div class="gp-card-head"><h3>Нужно внимание${an.attention.length ? ' — ' + an.attention.length : ''}</h3>${an.attention.length ? '<button type="button" class="action secondary sm" data-care-write="' + esc(an.attention[0].studentId) + '">Написать всем по очереди</button>' : ''}</div>
    ${an.attention.length ? `<p class="note" style="margin:0 0 10px">Причины — по платформе: посещаемость, тесты уроков, практика, анкета. «Написать» — готовое сообщение в WhatsApp, текст можно поправить. Знаете причину («уехал», «болеет») — добавьте заметку и отложите.</p>
      <ul class="care-list">${an.attention.map((x) => row(x, false)).join('')}</ul>`
      : '<p class="note">Никого: пропусков подряд, низкого присутствия, непройденных тестов и несданной практики нет.</p>'}
    ${an.snoozed?.length ? `<details class="lp-more"><summary>Отложены: ${an.snoozed.length}</summary><ul class="care-list">${an.snoozed.map((x) => row(x, true)).join('')}</ul></details>` : ''}
  </section>`;
}

// «Написать»: ученику или родителю, текст правится; «Следующий →» — следующий в списке (рассылка по очереди)
async function careWrite(list, i) {
  const x = list[i];
  if (!x) return;
  const to = x.phone ? 'student' : x.parentPhone ? 'parent' : 'student';
  const wa = (phone, text) => 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
  const shown = confirmDialog({
    title: `${x.name}${list.length > 1 ? ` · ${i + 1} из ${list.length}` : ''}`,
    text: `<ul class="care-why">${x.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      ${x.note ? `<p class="care-note">📝 Ваша заметка: ${esc(x.note)}</p>` : ''}
      <div class="row care-to" role="radiogroup" style="gap:14px;margin:10px 0 6px">
        <label><input type="radio" name="careTo" value="student"${to === 'student' ? ' checked' : ''}> Ученику${x.phone ? ' · ' + esc(formatPhone(x.phone)) : ' · номера нет'}</label>
        <label><input type="radio" name="careTo" value="parent"${to === 'parent' ? ' checked' : ''}> Родителю${x.parentPhone ? ' · ' + esc(formatPhone(x.parentPhone)) : ' · номера нет'}</label></div>
      <textarea class="input" id="careText" rows="6" style="width:100%">${esc(x.texts[to])}</textarea>
      <div class="actions" style="margin-top:10px;flex-wrap:wrap;gap:8px"><a class="action sm" id="careWa" target="_blank" rel="noopener">Отправить в WhatsApp</a><button type="button" class="action ghost sm" id="careCopy">Копировать текст</button></div>
      <p class="note hidden" id="careNoPhone" style="margin-top:6px">Номера нет — анкета не заполнена. Скопируйте текст и отправьте, где удобно.</p>`,
    ok: i + 1 < list.length ? 'Следующий →' : 'Готово', cancel: 'Закрыть',
  });
  const dlg = document.querySelector('.overlay:last-of-type');
  const ta = dlg.querySelector('#careText');
  const edited = { student: x.texts.student, parent: x.texts.parent };
  let cur = to;
  const sync = () => {
    const phone = cur === 'parent' ? x.parentPhone : x.phone;
    const a = dlg.querySelector('#careWa');
    a.classList.toggle('hidden', !phone);
    dlg.querySelector('#careNoPhone').classList.toggle('hidden', !!phone);
    if (phone) a.href = wa(phone, ta.value);
  };
  ta.addEventListener('input', () => { edited[cur] = ta.value; sync(); });
  dlg.querySelectorAll('[name=careTo]').forEach((r) => r.addEventListener('change', () => { cur = r.value; ta.value = edited[cur]; sync(); }));
  dlg.querySelector('#careCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(ta.value); toast('Текст скопирован'); } catch { prompt('Скопируйте:', ta.value); } });
  sync();
  if (await shown) careWrite(list, i + 1);
}

// «Заметка / отложить»: заметка видна в списке; отложенный уходит вниз «Отложены» до даты (или пока не вернут)
async function careNote(x) {
  const opts = [['0', 'не откладывать'], ['7', 'на неделю'], ['14', 'на 2 недели'], ['30', 'на месяц'], ['forever', 'убрать из списка, пока не верну']];
  const shown = confirmDialog({
    title: x.name,
    text: `<label class="field"><span>Заметка — для вас, ученик её не видит</span><textarea class="input" id="careNoteText" rows="3" maxlength="500" placeholder="Например: улетел в Россию, пока не может; если получится — будет ходить">${esc(x.note)}</textarea></label>
      <label class="field"><span>Не беспокоить</span><select class="input" id="careUntil">${opts.map(([v, t]) => `<option value="${v}"${v === '0' && !(x.until > Date.now()) ? ' selected' : ''}>${t}</option>`).join('')}${x.until > Date.now() ? `<option value="keep" selected>${x.until >= FOREVER ? 'убран из списка' : 'до ' + esc(dayMonth(x.until))} — оставить</option>` : ''}</select></label>`,
    ok: 'Сохранить',
  });
  const dlg = document.querySelector('.overlay:last-of-type');
  const note = dlg.querySelector('#careNoteText'), sel = dlg.querySelector('#careUntil');
  note.focus();
  if (!(await shown)) return false;
  const v = sel.value;
  const body = { note: note.value };
  if (v !== 'keep') body.until = v === 'forever' ? FOREVER : v === '0' ? 0 : Date.now() + Number(v) * 864e5;
  try { await api('/api/teacher/students/' + x.studentId + '/care', { method: 'PUT', body }); toast(body.until ? 'Сохранено — ученик в «Отложены»' : 'Заметка сохранена'); return true; } catch (e) { toast(e.message); return false; }
}

const DAY_SHORT = ['', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
// «Вт, Чт, Сб 19:00» (одно время) или «Вт 19:00, Сб 13:00»
function schedText(sch) {
  if (!sch || !sch.length) return '';
  const times = [...new Set(sch.map((x) => x.t))];
  return times.length === 1 ? sch.map((x) => DAY_SHORT[x.d]).join(', ') + ' ' + times[0] : sch.map((x) => DAY_SHORT[x.d] + ' ' + x.t).join(', ');
}

// ───────── Группа: вкладки (15.11 — была одна длинная страница из 10 блоков)
// Вкладка «Уроки» (20.11): все уроки программы группы строками — нажали строку → этот урок у этой группы.
// Статус — из линии программы; присутствие — последнее занятие по уроку; тест — сдали из учеников списка.
const SRC = { meeting: 'пройден', nobroadcast: 'пройден без трансляции', start: 'до платформы', manual: 'отмечен вручную' };
function lessonsCard(g, an, j) {
  if (!an.program.set) return '<section class="card"><p class="note">Укажите место группы в программе — в «Настройках» внизу. Тогда здесь будут все её уроки.</p></section>';
  const roster = j.rows.filter((r) => r.inRoster);
  const presence = (id) => { const m = an.attendance.meetings.filter((x) => x.lesson === id).pop(); return m ? m.percent + '%' : ''; };
  const test = (id) => { const c = roster.map((r) => r.cells[id]).filter(Boolean); return c.length ? c.filter((x) => x.passed).length + ' из ' + roster.length : ''; };
  // когда: прошёл — дата и запись; впереди — дата по плану занятий (docs/TZ.md 3.2)
  const planned = {};
  for (const x of an.sessions || []) if (x.lessonId && !planned[x.lessonId]) planned[x.lessonId] = x.at;
  const day = (t) => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'numeric' });
  const slot = (t) => new Date(t).toLocaleString('ru-RU', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  const rec = (l) => (an.recordings?.[l.id] === 'video' ? ' · запись ✓' : an.recordings?.[l.id] === 'none' ? ' · записи нет' : l.source === 'meeting' ? ' · без записи' : '');
  const row = (t, l) => {
    const next = t.status === 'open' && t.next && t.next.id === l.id;
    const when = l.done ? (l.source === 'start' ? 'до платформы' : (l.date ? day(l.date) : SRC[l.source] || 'пройден') + rec(l))
      : (next ? (l.lastMeeting ? 'идёт, продолжить' : 'следующий') + (planned[l.id] ? ' · ' : '') : '') + (planned[l.id] ? slot(planned[l.id]) : '');
    return `<a class="gl-row${next ? ' next' : ''}${!l.done && !next ? ' later' : ''}" href="#/l/${esc(l.id)}?g=${esc(g.id)}"><span class="n">#${l.n}</span><span class="t">${esc(l.title)}</span><span class="s">${esc(when)}</span><span class="p">${l.done || l.lastMeeting ? presence(l.id) : ''}</span><span class="q">${l.done || l.lastMeeting ? test(l.id) : ''}</span></a>`;
  };
  // идущее направление — 2 прошлых, следующий и дальше; ранние, пройденные и будущие направления — свёрнуты
  const open = an.program.tracks.filter((t) => t.status === 'open'), done = an.program.tracks.filter((t) => t.status === 'done'), locked = an.program.tracks.filter((t) => t.status === 'locked');
  const fold = (list, label) => (list.length ? `<details class="lp-more"><summary>${label}: ${esc(list.map((t) => t.short).join(', '))}</summary>${list.map((t) => `<div class="gl-track" style="--c:${esc(t.color)}">${esc(t.name)} · ${t.done} из ${t.total}</div>${t.lessons.map((l) => row(t, l)).join('')}`).join('')}</details>` : '');
  return `<section class="card" id="pgList"><div class="gl-list">
    <div class="gl-row gl-head"><span></span><span>Урок</span><span>Когда</span><span class="p">Присутствие</span><span class="q">Тест сдали</span></div>
    ${open.map((t) => { const i = Math.max(0, t.lessons.findIndex((l) => t.next && l.id === t.next.id) - 2), early = t.lessons.slice(0, i);
      return `<div class="gl-track" style="--c:${esc(t.color)}">${esc(t.name)} · ${t.done} из ${t.total}</div>${early.length ? `<details class="lp-more"><summary>Уроки #${early[0].n}–#${early[early.length - 1].n}</summary>${early.map((l) => row(t, l)).join('')}</details>` : ''}${t.lessons.slice(i).map((l) => row(t, l)).join('')}`; }).join('')}
    ${fold(done, 'Пройдено')}${fold(locked, 'Впереди')}
  </div></section>`;
}

// «Ближайшие занятия» (22.11, docs/TZ.md 3.2): занятия группы на 2 недели — урок каждому по программе; отменить, перенести, вернуть.
// Время — по часам этого компьютера (как «Пары сегодня»: расписание задано по Бишкеку)
async function loadSess(gid, moving = null) {
  const box = $('#gSess');
  if (!box) return;
  let d;
  try { d = await api('/api/teacher/groups/' + gid + '/sessions'); } catch { return; }
  const now = Date.now();
  const list = [...d.sessions, ...d.changes.filter((c) => c.kind === 'cancel' && c.slot > now).map((c) => ({ at: c.slot, slot: c.slot, off: true }))].sort((a, b) => a.at - b.at);
  if (!list.length) { box.hidden = true; return; }
  const when = (t) => new Date(t).toLocaleString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const form = (slot) => `<div class="ss-move"><input class="input" type="date" id="ssDate"><input class="input" type="time" id="ssTime" step="300"><button type="button" class="btn" id="ssSave" data-slot="${slot}">Перенести</button><button type="button" class="text-btn" id="ssCancelMove">Не переносить</button><p class="error" id="ssErr" hidden></p></div>`;
  box.innerHTML = '<h3 class="ss-h">Ближайшие занятия: перенести или отменить</h3><div class="ss-list">' + list.map((x) => `<div class="ss-row${x.off ? ' off' : ''}"><time>${esc(when(x.at))}</time>
    <span class="ss-l">${x.off ? 'отменено' : esc(x.lessonId ? lessonName(x.lessonId).full : 'урок не задан')}${x.moved ? ' <span class="muted small">перенесено</span>' : ''}</span>
    <span class="ss-a">${x.off || x.moved ? `<button type="button" class="text-btn" data-ss-restore="${x.slot}">Вернуть</button>` : `<button type="button" class="text-btn" data-ss-move="${x.slot}">Перенести</button><button type="button" class="text-btn" data-ss-cancel="${x.slot}">Отменить</button>`}</span></div>${moving === x.slot ? form(x.slot) : ''}`).join('') + '</div>';
  box.hidden = false;
}
async function sessAct(gid, e) {
  const b = e.target.closest('[data-ss-cancel], [data-ss-restore], [data-ss-move], #ssSave, #ssCancelMove');
  if (!b) return false;
  const base = '/api/teacher/groups/' + gid + '/sessions/';
  try {
    if (b.dataset.ssCancel) await api(base + b.dataset.ssCancel + '/cancel', { method: 'POST' });
    else if (b.dataset.ssRestore) await api(base + b.dataset.ssRestore + '/restore', { method: 'POST' });
    else if (b.dataset.ssMove) { await loadSess(gid, Number(b.dataset.ssMove)); return true; }
    else if (b.id === 'ssSave') {
      const dv = $('#ssDate').value, tv = $('#ssTime').value;
      if (!dv || !tv) { const er = $('#ssErr'); er.textContent = 'Выберите день и время'; er.hidden = false; return true; }
      await api(base + b.dataset.slot + '/move', { method: 'POST', body: { to: new Date(dv + 'T' + tv).getTime() } });
    }
  } catch (err) { const er = $('#ssErr'); if (er) { er.textContent = err.message; er.hidden = false; } else toast(err.message); return true; }
  await loadSess(gid);
  return true;
}

// Страница группы одной лентой (22.11, docs/UX.md §5с): разделов не прячем; старые ссылки ?tab=… и кнопки data-gtab-link ведут к разделу
const GTABS = [['lessons', 'Уроки'], ['students', 'Ученики'], ['care', 'Нужно внимание'], ['att', 'Посещаемость'], ['tests', 'Тесты'], ['settings', 'Настройки']];
const gTabs = {}; // куда вести при открытии (из адреса ?tab=)
const SEGS = ['students', 'care', 'att', 'tests'];
function seg(k) {
  const on = SEGS.includes(k) ? k : 'students';
  for (const x of SEGS) { const el = $(`[data-gpane=${x}]`); if (el) el.hidden = x !== on; }
  $$('#gStudents [data-seg]').forEach((b) => { const v = b.dataset.seg === on; b.classList.toggle('on', v); b.setAttribute('aria-current', v ? 'true' : 'false'); });
}
function showGTab(k, scroll = false) {
  if (SEGS.includes(k)) seg(k);
  if (k === 'settings' && $('#gSettings')) $('#gSettings').open = true;
  const to = { lessons: '#gLessons', students: '#gStudents', care: '#gStudents', att: '#gStudents', tests: '#gStudents', settings: '#gSettings' }[k];
  if (scroll && to && $(to)) $(to).scrollIntoView({ block: 'start' });
}

// Состояние группы с одного взгляда (22.11, docs/UX.md §5у): пять строк — сейчас, по программе, ходят, учатся, внимание.
// У каждой — точка цветом и слово (web/app/group-state.js); строка ведёт к подробностям ниже; панель — в первом экране
function spark(vals) {
  const v = vals.filter((x) => x !== null && x !== undefined).slice(-5);
  if (!v.length) return '';
  const h = (x) => Math.max(2, Math.round(x / 5));
  return `<svg class="gb-spark" viewBox="0 0 ${v.length * 8} 20" width="${v.length * 8}" height="20" aria-hidden="true">${v.map((x, i) => `<rect x="${i * 8}" y="${20 - h(x)}" width="6" height="${h(x)}" rx="1"/>`).join('')}</svg>`;
}
function boardHtml(g, an) {
  const p = an.program, cur = p.current?.[0], track = cur ? p.tracks.find((t) => t.id === cur.track) : null, f = an.forecast;
  const row = (k, label, st, value, extra, link) => `<${link ? 'a href="#" data-gtab-link="' + link + '"' : 'div'} class="gb-row" data-k="${k}" data-state="${st.state}"><i class="gb-dot" aria-hidden="true"></i><span class="gb-k">${label}</span><span class="gb-v">${value}</span><span class="gb-x">${extra}</span><span class="gb-s">${esc(st.word)}</span></${link ? 'a' : 'div'}>`;
  const bar = track ? `<span class="gb-bar" style="--p:${Math.round((track.done / track.total) * 100)}%;--c:${esc(track.color)}"><b></b></span>` : '';
  const care = an.attention.slice(0, 3).map((x) => esc(x.name.split(' ').slice(0, 2).join(' ')) + (x.reasons?.[0] ? ' <span class="muted">(' + esc(x.reasons[0]) + ')</span>' : '')).join(', ') + (an.attention.length > 3 ? ` и ещё ${an.attention.length - 3}` : '');
  const nowRow = `<div class="gb-row" data-k="now" data-state="none"><i class="gb-dot" aria-hidden="true"></i><span class="gb-k">Сейчас</span><span class="gb-v" id="gNowBody">…</span><span class="gb-x" id="gNowBtn"></span><span class="gb-s" id="gNowWord">…</span></div>`;
  // учителю — только «Сейчас»: контроль (ходят, учатся, темп) — у руководителя обучения (docs/TZ.md §3.0)
  if (window.MLU?.role === 'teacher') return `<section class="card g-board" id="gNow">${nowRow}<div class="g-now-list" id="gNowList" hidden></div></section>`;
  return `<section class="card g-board" id="gNow">
    <div class="gb-row" data-k="now" data-state="none"><i class="gb-dot" aria-hidden="true"></i><span class="gb-k">Сейчас</span><span class="gb-v" id="gNowBody">…</span><span class="gb-x" id="gNowBtn"></span><span class="gb-s" id="gNowWord">…</span></div>
    ${row('program', 'По программе', p.set ? paceState(an.pace) : { state: 'none', word: 'место не задано' }, track ? `${esc(track.name)} #${cur.n} из ${track.total}` + (f && f.date ? ` <span class="muted">· блок ${f.block} к ${esc(dateLong(f.date))}</span>` : '') : (p.set ? 'все уроки пройдены' : 'укажите в «Настройках»'), bar, 'lessons')}
    ${row('presence', 'Ходят', presenceState(an.attendance.presence, an.attendance.threshold), an.attendance.presence !== null && an.attendance.presence !== undefined ? an.attendance.presence + '%' : '—', spark(an.attendance.meetings.map((m) => m.percent)), 'att')}
    ${row('tests', 'Учатся', testsState(an.tests.passRate), an.tests.passRate !== null && an.tests.passRate !== undefined ? `тест сдают ${an.tests.passRate}%` : '—', spark(an.tests.lessons.map((l) => l.percent)), 'tests')}
    ${row('care', 'Внимание', careState(an.attention.length), care, '', 'care')}
    <div class="g-now-list" id="gNowList" hidden></div>
  </section>`;
}

// Страница группы у учителя (23.11, docs/TZ.md §3.0: «пришёл, открыл и готово»; «связь с учениками — на учителе»):
// «Сейчас», «Кому написать», «Уроки», «Ученики». Контроль и настройки — у руководителя обучения
function teacherView() {
  const care = $('[data-gpane=care]');
  if (care) {
    const sec = document.createElement('section');
    sec.className = 'g-sec'; sec.id = 'gCare';
    sec.innerHTML = '<h2 class="g-h">Кому написать</h2>';
    care.hidden = false; care.removeAttribute('data-gpane');
    sec.append(care);
    $('#gLessons').before(sec);
  }
  for (const el of document.querySelectorAll('#gSettings, #gStudents .seg, [data-gpane=att], [data-gpane=tests]')) el.remove();
}

// «Сейчас» группы: одна главная кнопка по ситуации (как «Сейчас» на «Сегодня», web/app/today.js) и дела этой группы
async function loadNow(g) {
  const box = $('#gNowBody');
  if (!box) return;
  const [{ list, rooms }, todo] = await Promise.all([GR.loadGroups(), api('/api/teacher/todo').catch(() => [])]);
  if (!$('#gNowBody')) return;
  const item = list.find((x) => x.id === g.id);
  const n = item ? pickNow([item], rooms) : null;
  const mine = todo.filter((x) => x.group === g.id && !(n && inNow(n, x)));
  const inPage = { care: 'care', setup: 'settings', schedule: 'settings', program: 'settings' };
  const btn = (x, main) => {
    const c = 'btn' + (main ? ' main' : ' sm');
    if (inPage[x.kind]) return `<a class="${c}" href="#" data-gtab-link="${inPage[x.kind]}">${esc(x.label)}</a>`;
    return `<a class="${c}" href="${esc(x.href)}"${x.blank ? ' target="_blank" rel="noopener"' : ''}>${esc(x.label)}</a>`;
  };
  const own = (t) => String(t || '').split(' · ' + g.title).join('').split(g.title + ' · ').join('').split(g.title + ', ').join('').split(' · ' + g.title).join('').split(g.title).join('').replace(/:\s*,\s*/, ': ').replace(/^[\s·,]+|[\s·,]+$/g, '');
  const row = $('#gNow .gb-row[data-k=now]');
  let x = null;
  if (n && n.kind !== 'none') x = { text: own(n.title), sub: own(n.sub), btn: btn(n, true), calm: n.kind === 'prep' };
  else if (mine.length) { const t = mine.shift(); x = { text: t.text, btn: btn(t, true), calm: false }; }
  $('#gNowBody').innerHTML = x ? esc(x.text) + (x.sub ? `<small class="gb-sub">${esc(x.sub)}</small>` : '') : 'Дел по группе нет';
  $('#gNowBtn').innerHTML = x ? x.btn : '';
  row.dataset.state = !x || x.calm ? 'ok' : 'warn';
  $('#gNowWord').textContent = !x ? 'всё сделано' : x.calm ? 'готовиться' : 'сделать';
  const more = $('#gNowList');
  more.hidden = !mine.length;
  more.innerHTML = mine.map((t) => `<div class="g-now-row"><span>${esc(t.text)}</span>${btn(t, false)}</div>`).join('');
}

// ───────── Группа
let editing = null; // id ученика, у которого открыта правка ФИО

async function renderGroup(id) {
  let g, j, att, full, an, mg;
  try {
    [{ group: g, journal: j, attendance: att, merges: mg }, full, an] = await Promise.all([api('/api/teacher/groups/' + id), api('/api/teacher/groups/' + id + '/students'), api('/api/teacher/groups/' + id + '/analytics')]);
  } catch (e) { return fail(e); }
  const per = att?.perStudent || {};
  const devs = Object.fromEntries((full.students || []).map((x) => [x.id, x.devices || 0]));
  const tests = Object.fromEntries(j.rows.map((r) => [r.key, r]));
  const online = g.students.filter((s) => s.mode === 'online').length;

  const nextL = an.program && an.program.current && an.program.current[0] ? an.program.current[0] : null;
  // ученики строками (28.11, docs/UX.md §5з23): таблица из шести столбцов в окне 370 уезжала вбок. Имя ведёт в карточку ученика;
  // формат «очно / онлайн» меняют редко — он в «Действиях», а у онлайн-ученика метка у имени (очно учится почти вся группа)
  const studentRow = (s) => {
    const p = per['s:' + s.id], t = tests['s:' + s.id];
    if (editing === s.id) {
      return `<div class="gp-st gp-edit" data-id="${s.id}"><form class="gp-edit-form" data-form="${s.id}">
        <input class="input" name="lastName" value="${esc(s.lastName)}" placeholder="Фамилия" aria-label="Фамилия">
        <input class="input" name="firstName" value="${esc(s.firstName)}" placeholder="Имя" aria-label="Имя">
        <input class="input" name="middleName" value="${esc(s.middleName)}" placeholder="Отчество" aria-label="Отчество">
        <button class="action">Сохранить</button><button type="button" class="action ghost" data-cancel>Отмена</button></form></div>`;
    }
    const pres = p && p.percent !== null ? `<span class="pc ${pctClass(p.percent)}">${p.percent}%</span>` : `<span class="muted">${p && p.excused ? `отпрашивался ${p.excused} ${plural(p.excused, 'раз', 'раза', 'раз')}` : 'занятий не было'}</span>`;
    const done = t && t.lessons ? `<span class="pc ${pctClass(Math.round((t.passed / t.lessons) * 100))}">${t.passed} из ${t.lessons}</span><span class="muted small gp-sub">${t.avg !== null ? `тест в среднем ${t.avg}%` : 'тестов не проходил'}</span>` : '<span class="muted">уроков с тестом нет</span>';
    return `<div class="gp-st" data-name="${esc(s.fullName.toLowerCase())}">
      <div class="gp-who"><a class="gp-st-link" href="#/students/${s.id}">${esc(s.fullName)}</a>${s.mode === 'online' ? ' <span class="pill">онлайн</span>' : ''}${contactLine(s)}</div>
      <div class="gp-code"><span class="gp-l">Код</span><button type="button" class="gp-pin" data-pin="${esc(s.id)}" title="Нажмите — показать код ученика">${esc(s.pin || '')}</button><span class="muted small gp-sub">${devs[s.id] ? `введён на ${devs[s.id]} ${plural(devs[s.id], 'устройстве', 'устройствах', 'устройствах')}` : 'ещё не вводил'}</span></div>
      <div class="gp-pres"><span class="gp-l">Присутствие</span>${pres}${p && p.streak >= 2 ? `<span class="pill red gp-sub">пропустил ${p.streak} ${plural(p.streak, 'занятие', 'занятия', 'занятий')} подряд</span>` : ''}</div>
      <div class="gp-done"><span class="gp-l">Уроков пройдено</span>${done}</div>
      <div class="gp-act"><details class="gp-menu"><summary class="text-btn">Действия ▾</summary><div class="gp-menu-list">
        <button type="button" data-look="${s.id}">Кабинет ученика</button>
        <button type="button" data-mode="${s.mode === 'online' ? 'class' : 'online'}" data-id="${s.id}">${s.mode === 'online' ? 'Учится очно' : 'Учится онлайн'}</button>
        <button type="button" data-edit="${s.id}">Изменить ФИО</button>
        <button type="button" data-code="${s.id}">Выдать новый код</button>
        ${devs[s.id] ? `<button type="button" data-reset="${s.id}">Сбросить устройства</button>` : ''}
        <button type="button" data-out="${s.id}">Убрать из группы</button></div></details></div></div>`;
  };

  // добавить учеников — у руководителя и владельца: учитель записи о людях не ведёт (28.11)
  const canAdd = window.MLU?.role !== 'teacher';
  const studentsCard = `<section class="card" id="studentsCard">
    ${g.count ? `<div class="gp-toolbar"><input class="input" id="find" placeholder="Поиск по фамилии" aria-label="Поиск по фамилии"><span class="gp-sp"></span><button type="button" class="action secondary" id="showPins" aria-pressed="false">Показать коды</button><button type="button" class="action secondary" id="printCodes">Печать карточек</button></div>
      <div class="gp-students"><div class="gp-st gp-head" aria-hidden="true"><span>Ученик</span><span>Код</span><span>Присутствие</span><span>Уроков пройдено</span><span></span></div>${g.students.map(studentRow).join('')}</div>
      <details class="lp-more"><summary class="small">Что такое код ученика</summary><p class="note"><b>Код ученика</b> — у каждого свой. Ученик вводит его один раз на своём телефоне или ноутбуке — дальше платформа узнаёт его сама: на уроке, в тесте, в итоговом. Если код узнал кто-то другой — «Действия → Выдать новый код».</p>
      <p class="note" style="margin-top:6px">Метка <b>онлайн</b> у имени — ученик учится удалённо; если очный ученик подключился онлайн, в посещаемости будет «онлайн вместо очного».</p></details>` : '<p class="note">Учеников пока нет.</p>'}
    ${canAdd ? `${g.count ? '<details class="lp-more"><summary>Добавить учеников вручную</summary>' : ''}<form class="gp-add" id="addForm" novalidate>
      <label class="field"><span>${g.count ? 'Добавить учеников' : 'Добавьте учеников группы'}</span><textarea class="input" name="students" rows="${g.count ? 3 : 6}" placeholder="Асанова Алина Бакытовна&#10;Иванов Пётр Сергеевич"></textarea><small>${listHint}</small></label>
      <div class="gp-add-row"><label class="field" style="margin:0"><span>Формат обучения</span><select class="input" name="mode"><option value="class">Очно</option><option value="online">Онлайн</option></select></label>
        <button class="action">Добавить</button></div>
      <div class="error hidden" id="addErr"></div>
    </form>${g.count ? '</details>' : ''}` : ''}
    ${full.archivedStudents?.length ? `<details class="lp-more"><summary>Убраны из группы: ${full.archivedStudents.length}</summary><div class="gp-out">${full.archivedStudents.map((s) => `<span>${esc(s.fullName)} <button type="button" class="text-btn" data-back="${s.id}">Вернуть в группу</button></span>`).join('')}</div></details>` : ''}
  </section>`;

  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><nav class="lp-crumbs" aria-label="Где вы"><a href="#/groups">← Группы</a></nav>
      <h1 class="title" style="font-size:40px;margin-top:16px">${esc(g.title)}</h1>
      <p class="note" style="margin-top:6px">${esc([(g.archived ? 'в архиве · ' : '') + (g.count ? students(g.count) : 'учеников пока нет'), schedText(g.schedule)].filter(Boolean).join(' · ') || 'Расписание и место в программе — в «Настройках» внизу')}</p></div>
    </div></section>
    ${boardHtml(g, an)}
    ${mergeBanner(g, mg)}
    ${mg && mg.into || an.program.set ? '' : programSetup(g)}
    <section class="g-sec" id="gLessons" data-gpane="lessons"><h2 class="g-h">Уроки</h2>${lessonsCard(g, an, j)}</section>
    <section class="g-sec" id="gStudents"><h2 class="g-h">Ученики</h2>
    <div class="seg" role="group"><button type="button" class="seg-i on" data-seg="students" aria-current="true">Все <span>${g.count}</span></button><button type="button" class="seg-i" data-seg="care" aria-current="false">Нужно внимание <span>${an.attention.length}</span></button><button type="button" class="seg-i" data-seg="att" aria-current="false">Посещаемость</button><button type="button" class="seg-i" data-seg="tests" aria-current="false">Тесты</button></div>
    <div data-gpane="care" hidden>${mg && mg.into ? '' : careCard(an)}</div>
    <div data-gpane="att" id="gAtt" hidden>${attendanceCard(g, att, j)}</div>
    <div data-gpane="tests" id="gTests" hidden>${testsCard(g, j)}${an.tests.weak.length ? `<section class="card"><h3>Слабые темы</h3><ul class="pg-att">${an.tests.weak.map((l) => `<li><a href="#/l/${esc(l.id)}?g=${esc(g.id)}"><b>${esc(l.name)}</b></a> <span class="muted">${esc(l.title)}: урок прошли ${l.passed} из ${l.total}</span></li>`).join('')}</ul></section>` : ''}
      <details class="card lp-more"><summary><b>Профиль группы и темы по навыкам</b></summary><div id="profileBox"></div><div id="skillsBox"></div></details>
      <p class="gp-tail"><a class="glink" href="#/exams" id="toExam">Провести итоговый тест блока →</a></p></div>
    <div data-gpane="students">
    ${studentsCard}</div></section>
    <details class="card lp-more g-settings" id="gSettings" data-gpane="settings"><summary><b>Настройки группы</b> <span class="muted small">— расписание, место в программе, объединение, название и архив</span></summary>
    <section class="card" id="gTeacherBox"></section>
    ${scheduleCard(g)}
    <section class="card ss-card"><div id="gSess" hidden></div></section>
    ${mg && mg.into || !an.program.set ? '' : `<section class="card">${editHtml(an.group, an.program)}</section>`}
    ${g.archived ? '' : `<details class="card lp-more" id="mergeCard"><summary><b>Объединить с другой группой</b> <span class="muted small">— две группы стали учиться вместе</span></summary><div id="mergeBody"><p class="note">Загружаю…</p></div></details>`}
    <details class="card lp-more" id="settings"><summary><b>Название группы и архив</b></summary>
      <form class="row" id="titleForm" novalidate style="margin-top:14px;align-items:flex-end">
        <label class="field" style="flex:1;min-width:220px;margin:0"><span>Название</span><input class="input" name="title" maxlength="60" value="${esc(g.title)}"></label>
        <button class="action secondary">Сохранить название</button>
        <button type="button" class="action ghost" id="arch">${g.archived ? 'Вернуть группу из архива' : 'Убрать группу в архив'}</button>
      </form><div class="error hidden" id="tErr"></div></details></details>
  </main>`;
  if (gTabs[g.id]) { showGTab(gTabs[g.id], true); delete gTabs[g.id]; }
  loadNow(g);


  $('#find')?.addEventListener('input', (e) => {
    const v = e.target.value.trim().toLowerCase();
    $$('.gp-st[data-name]').forEach((r) => r.classList.toggle('hidden', !!v && !r.dataset.name.includes(v)));
  });
  $('#toExam')?.addEventListener('click', () => store.set('mle_group', g.id));
  const again = () => renderGroup(g.id);
  bindProgram(app, g.id, { api, toast, confirmDialog, after: again });
  loadSess(g.id);
  loadTeacher(g);
  loadSkills(g);
  loadProfile(g);
  $('#mergeCard')?.addEventListener('toggle', (e) => { if (e.target.open) loadMerge(g); });
  $$('[data-undo-merge]').forEach((b) => b.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Отменить объединение?', text: '<p class="note">Ученики вернутся в свою группу (со своими устройствами и кодами), ссылки уроков — тоже. Занятия, которые уже прошли вместе, останутся в истории объединённой группы.</p>', ok: 'Отменить объединение' });
    if (!ok) return;
    try { const r = await api('/api/teacher/merges/' + b.dataset.undoMerge + '/undo', { method: 'POST' }); toast('Объединение отменено: вернулось учеников — ' + r.back); renderGroup(g.id); } catch (err) { toast(err.message); }
  }));

  app.onclick = async (e) => {
    if (await sessAct(g.id, e)) return;
    const sg = e.target.closest('#gStudents [data-seg]');
    if (sg) { seg(sg.dataset.seg === 'all' ? 'students' : sg.dataset.seg); return; }
    const gl = e.target.closest('[data-gtab-link]');
    if (gl) { e.preventDefault(); showGTab(gl.dataset.gtabLink, !gl.dataset.scroll); if (gl.dataset.scroll) document.getElementById(gl.dataset.scroll)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    // «Нужно внимание»: написать / заметка и отложить / вернуть в список
    const cw = e.target.closest('[data-care-write]');
    if (cw) { careWrite(an.attention, an.attention.findIndex((x) => x.studentId === cw.dataset.careWrite)); return; }
    const cn = e.target.closest('[data-care-note]');
    if (cn) { const x = [...an.attention, ...an.snoozed].find((y) => y.studentId === cn.dataset.careNote); if (x && await careNote(x)) again(); return; }
    const cb = e.target.closest('[data-care-back]');
    if (cb) { try { await api('/api/teacher/students/' + cb.dataset.careBack + '/care', { method: 'PUT', body: { until: 0 } }); toast('Ученик снова в списке «Нужно внимание»'); again(); } catch (err) { toast(err.message); } return; }
    const m = e.target.closest('[data-mode]');
    if (m && !m.classList.contains('on')) {
      try { await api('/api/teacher/students/' + m.dataset.id, { method: 'PATCH', body: { mode: m.dataset.mode } }); toast(`Формат обучения: ${MODE[m.dataset.mode].toLowerCase()}`); again(); } catch (err) { toast(err.message); }
      return;
    }
    // код ученика: нажатие на точки — показать код этого ученика (15.11: «не могу посмотреть номер ученика»)
    const lkB = e.target.closest('[data-look]');
    if (lkB) { lookCabinet(lkB.dataset.look); return; }
    const pinB = e.target.closest('[data-pin]');
    if (pinB) { pinB.closest('.gp-st').classList.toggle('pin-open'); return; }
    if (e.target.closest('#printCodes')) { printCodes(g); return; }
    if (e.target.closest('#showPins')) {
      const t = $('.gp-students'), on = !t.classList.contains('show-pins');
      t.classList.toggle('show-pins', on);
      e.target.closest('#showPins').textContent = on ? 'Скрыть коды' : 'Показать коды';
      e.target.closest('#showPins').setAttribute('aria-pressed', on);
      return;
    }
    const nc = e.target.closest('[data-code]');
    if (nc) {
      const s = g.students.find((x) => x.id === nc.dataset.code);
      if (!(await confirmDialog({ title: `Новый код для ${s.fullName}?`, text: '<p class="note">Старый код перестанет работать, устройства ученика снова спросят код. Сообщите ученику новый код.</p>', ok: 'Выдать новый код' }))) return;
      const st = await api('/api/teacher/students/' + s.id, { method: 'PATCH', body: { newCode: true } });
      toast(`Новый код ${s.fullName}: ${st.pin}`, 8000); again();
      return;
    }
    const rs = e.target.closest('[data-reset]');
    if (rs) {
      await api('/api/teacher/students/' + rs.dataset.reset, { method: 'PATCH', body: { resetDevices: true } });
      toast('Устройства сброшены — ученик введёт код заново'); again();
      return;
    }
    const ed = e.target.closest('[data-edit]');
    if (ed) { editing = ed.dataset.edit; again(); return; }
    if (e.target.closest('[data-cancel]')) { editing = null; again(); return; }
    const out = e.target.closest('[data-out]');
    if (out) {
      // причина — обязательно (29.11), дальше как было: «Вернуть» 9 секунд (docs/UX.md, К5); тесты и посещаемость ученика сохраняются
      await leaveStudent(g.students.find((x) => x.id === out.dataset.out), again);
      return;
    }
    const back = e.target.closest('[data-back]');
    if (back) { await api('/api/teacher/students/' + back.dataset.back, { method: 'PATCH', body: { archived: false } }); again(); }
  };
  app.onsubmit = async (e) => {
    const f = e.target;
    if (f.dataset.form) {
      e.preventDefault();
      try {
        await api('/api/teacher/students/' + f.dataset.form, { method: 'PATCH', body: { lastName: f.lastName.value, firstName: f.firstName.value, middleName: f.middleName.value } });
        editing = null; toast('ФИО сохранено'); again();
      } catch (err) { toast(err.message); }
    } else if (f.id === 'addForm') {
      e.preventDefault();
      $('#addErr').classList.add('hidden');
      try {
        await api('/api/teacher/groups/' + g.id + '/students', { method: 'POST', body: { students: f.students.value, mode: f.mode.value } });
        toast('Ученики добавлены'); again();
      } catch (err) { $('#addErr').textContent = err.message; $('#addErr').classList.remove('hidden'); }
    } else if (f.id === 'schedForm') {
      e.preventDefault();
      const days = [...f.querySelectorAll('input[name=d]:checked')].map((x) => Number(x.value));
      try { await api('/api/teacher/groups/' + g.id + '/schedule', { method: 'PUT', body: { schedule: days.map((d) => ({ d, t: f.t.value })) } }); toast('Расписание сохранено'); again(); }
      catch (err) { toast(err.message); }
    } else if (f.id === 'titleForm') {
      e.preventDefault();
      try { await api('/api/teacher/groups/' + g.id, { method: 'PATCH', body: { title: f.title.value } }); toast('Название сохранено'); again(); }
      catch (err) { $('#tErr').textContent = err.message; $('#tErr').classList.remove('hidden'); }
    }
  };
  $('#arch').addEventListener('click', async () => {
    await api('/api/teacher/groups/' + g.id, { method: 'PATCH', body: { archived: !g.archived } });
    if (!g.archived) toast('«' + g.title + '» — в архиве', 9000, { label: 'Вернуть', run: async () => { await api('/api/teacher/groups/' + g.id, { method: 'PATCH', body: { archived: false } }); location.hash = '#/groups/' + g.id; } });
    location.hash = '#/groups';
  });
  if (window.MLU?.role === 'teacher') teacherView(); // в конце: обработчики настроек уже привязаны, лишнее убираем
}

// ───────── Навыки группы: уровень освоения по каждому навыку (из ответов в тестах уроков и разминке), самые слабые — первыми
const LV = [['weak', 'не освоен'], ['intro', 'знакомство'], ['consolidating', 'закрепляется'], ['mastered', 'освоен']];
function skillBar(c) {
  const total = LV.reduce((a, [k]) => a + c[k], 0) || 1;
  return `<span class="sk-bar" title="${LV.map(([k, t]) => `${t}: ${c[k]}`).join(' · ')}">${LV.map(([k]) => (c[k] ? `<i class="sk-${k}" style="flex:${c[k]}"></i>` : '')).join('')}</span>`;
}
// ───────── Профиль группы (SPEC.md, модуль 13): из данных последних 4 уроков; меняет только подсказки
const KIND = { little: ['Данных мало', 'Профиль появится, когда у группы будет 3 урока с данными на платформе: тест урока, время по слайдам, практика урока или разминка с устройств.'], support: ['Нужна опора', 'Хотя бы два из трёх: понимание ниже 60%, практика «сам» ниже 60%, урок идёт дольше плана в 1,25 раза.'], mixed: ['Смешанная', 'Не «нужна опора» и не «уверенная».'], confident: ['Уверенная', 'Понимание выше 80%, практика «сам» выше 85%, удержание выше 70%, урок не дольше плана.'] };
async function loadProfile(g) {
  const box = $('#profileBox');
  let d;
  try { d = await api('/api/teacher/groups/' + g.id + '/profile'); } catch { return; }
  if (!box || !document.contains(box)) return;
  const [name, why] = KIND[d.kind];
  const cell = (v, f = (x) => x + '%') => (v === null || v === undefined ? '<span class="muted">—</span>' : f(v));
  box.innerHTML = `<section class="card"><div class="gp-card-head"><h3>Профиль группы <span class="muted small" style="font-weight:400">— по последним ${d.lessons.length || 4} урокам, пересчитывается сам</span></h3></div>
    <div class="gpf-top"><span class="gpf-kind gpf-${d.kind}">${name}</span>${d.mixed ? '<span class="gpf-kind gpf-mixedflag">Разнородная</span>' : ''}
      <span class="gpf-why">${d.reasons.map((r) => `<span class="${r.flag === 'low' ? 'pg-low' : r.flag === 'high' ? 'gpf-high' : ''}">${esc(r.text)}</span>`).join(' · ') || ''}${d.spread !== null ? ` · разброс ${d.spread} п. п.` : ''}</span></div>
    <p class="note" style="margin-top:6px">${esc(why)}${d.kind !== 'little' && d.missing.length ? ` Пока нет данных: ${esc(d.missing.join(', '))} — профиль по остальным показателям.` : ''}${d.mixed ? ' Разнородная — сильная треть группы понимает тему заметно лучше слабой (разница от 35 п. п.).' : ''}</p>
    ${d.advice.length ? `<ul class="gpf-adv">${d.advice.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    ${d.lessons.length ? `<details class="lp-more"><summary>Показатели по урокам</summary><div class="table-wrap"><table class="t gpf-t"><thead><tr><th>Урок</th><th>Понимание</th><th>Практика «сам»</th><th>Удержание</th><th>Темп</th><th>Присутствие</th></tr></thead><tbody>
      ${d.lessons.map((l) => `<tr><td><a href="#/l/${esc(l.id)}?g=${g.id}">${esc(l.name)}</a></td><td>${cell(l.understanding)}</td><td>${cell(l.practice)}</td><td>${cell(l.retention)}</td><td>${cell(l.pace, (x) => '×' + String(x).replace('.', ','))}</td><td>${cell(l.presence)}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="note">Понимание — верные ответы в первой попытке теста урока. Практика — доля шагов практики урока, сделанных к концу дня урока (автопроверка). Удержание — верные ответы на вопросы прошлых уроков в разминке, «нет ответа» = неверно. Темп — время урока по слайдам ÷ план автора. Профиль меняет только подсказки (число вопросов разминки, совет по практике): деление на «сильных» и «слабых» с урезанной программой в исследованиях почти не помогает, а работа в парах внутри класса — помогает.</p></details>` : ''}
    <div class="gpf-notes"><b>Наблюдения</b> <span class="muted small">— с датой; профиль не меняют</span>
      ${d.notes.length ? `<ul>${d.notes.map((n) => `<li><span class="muted small">${esc(dateLong(n.at))}</span> ${esc(n.text)}</li>`).join('')}</ul>` : ''}
      <form class="row" id="gpfNote" style="margin-top:8px"><input class="input" name="text" maxlength="500" placeholder="Например: группа устала после каникул" style="flex:1;min-width:220px"><button class="action secondary">Сохранить наблюдение</button></form></div>
  </section>`;
  $('#gpfNote', box).addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = e.target.text.value.trim();
    if (!t) return;
    try { await api('/api/teacher/groups/' + g.id + '/notes', { method: 'POST', body: { text: t } }); toast('Записано'); loadProfile(g); } catch (err) { toast(err.message); }
  });
}

async function loadSkills(g) {
  const box = $('#skillsBox');
  let d;
  try { d = await api('/api/teacher/groups/' + g.id + '/skills'); } catch { return; }
  if (!box || !d.skills.length) return;
  const weak = d.skills.filter((s) => s.tested);
  const due = d.skills.filter((s) => s.due).length;
  box.innerHTML = `<section class="card"><div class="gp-card-head"><h3>Навыки группы <span class="muted small" style="font-weight:400">— по ответам в тестах уроков и разминке; самые слабые первыми</span></h3><span class="muted small">${weak.length} ${plural(weak.length, 'навык', 'навыка', 'навыков')} проверено${due ? ` · пора повторить: ${due}` : ''}</span></div>
    ${d.warmup && d.warmup.answered ? `<p class="note" style="margin:6px 0 0"><b>Разминка:</b> ${d.warmup.answered} ${plural(d.warmup.answered, 'ответ', 'ответа', 'ответов')} на вопросы прошлых уроков, верно ${d.warmup.rate}%${d.warmup.improved.length ? ` · после повтора уровень вырос: ${d.warmup.improved.map((x) => `${esc(x.title)} (${x.students})`).join(', ')}` : ''}</p>` : ''}
    <p class="sk-legend">${LV.map(([k, t]) => `<i class="sk-${k}"></i> ${t}`).join(' ')}</p>
    <div class="sk-list">${weak.slice(0, 12).map((s) => `<div class="sk-row"><div class="sk-name"><b>${esc(s.title)}</b><a class="muted small" href="#/l/${s.lesson}?g=${g.id}">${esc(s.lessonName)}</a></div>${skillBar(s.counts)}<span class="sk-num">${s.counts.weak ? `<b class="pg-low">${s.counts.weak}</b> не освоили` : `${s.counts.mastered + s.counts.consolidating} из ${s.tested} закрепили`}</span></div>`).join('')}</div>
    ${weak.length > 12 ? `<details class="lp-more"><summary>Все навыки: ${weak.length}</summary><div class="sk-list">${weak.slice(12).map((s) => `<div class="sk-row"><div class="sk-name"><b>${esc(s.title)}</b><a class="muted small" href="#/l/${s.lesson}?g=${g.id}">${esc(s.lessonName)}</a></div>${skillBar(s.counts)}<span class="sk-num">${s.counts.weak ? `${s.counts.weak} не освоили` : `${s.counts.mastered + s.counts.consolidating} из ${s.tested} закрепили`}</span></div>`).join('')}</div></details>` : ''}
    <p class="note">«Знакомство» — ответил верно один раз; «закрепляется» — верно в двух разных днях; «освоен» — верно в трёх, последний раз не раньше чем через 3 недели (знание удержалось). Один верный ответ можно угадать — поэтому нужны ответы через время: их даёт разминка.</p></section>`;
}

// ───────── Карточки с кодами учеников: печать, разрезать, раздать лично (код — личный, в общий чат не отправлять)
function printCodes(g) {
  const w = window.open('', '_blank');
  if (!w) { toast('Разрешите всплывающие окна для печати карточек'); return; }
  // окно печати не видит стилей сайта: цвет компании берём у страницы кабинета (web/app/colors.css)
  const tone = getComputedStyle(document.documentElement), brand = tone.getPropertyValue('--ml-brand').trim() || '#111', onBrand = tone.getPropertyValue('--ml-on-brand').trim() || '#fff';
  const card = (s) => `<div class="c"><b>${esc(s.fullName)}</b><span class="k">${esc(s.pin || '')}</span><small>Код ученика MetaLabs · ${esc(g.title)}. Введите один раз на странице урока на своём телефоне или ноутбуке — дальше урок засчитывается вам сам. Код личный.</small></div>`;
  w.document.write(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Коды учеников · ${esc(g.title)}</title><style>
    body{margin:0;font:14px/1.4 Inter,-apple-system,Segoe UI,sans-serif;color:#111}
    .top{padding:12px 16px;display:flex;gap:12px;align-items:center;border-bottom:1px solid #ddd}.top button{font:600 14px inherit;padding:8px 14px;border-radius:8px;border:1px solid ${brand};background:${brand};color:${onBrand};cursor:pointer}
    .g{display:grid;grid-template-columns:repeat(3,1fr)}
    .c{display:flex;flex-direction:column;gap:6px;padding:14px 16px;border:1px dashed #999;break-inside:avoid;min-height:120px}
    .k{font:700 30px/1.1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.12em}
    small{color:#555;font-size:11px}
    @media print{.top{display:none}@page{margin:10mm}}
  </style></head><body><div class="top"><button onclick="print()">Печать</button><span>${esc(g.title)} · ${g.students.length} учеников · разрежьте по пунктиру и раздайте лично</span></div>
  <div class="g">${g.students.map(card).join('')}</div></body></html>`);
  w.document.close();
}

// ───────── Объединение групп
function mergeBanner(g, mg) {
  if (!mg) return '';
  const day = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  if (mg.into) return `<div class="callout orange" style="margin-bottom:16px"><b>Группа объединена в «${esc(mg.into.title)}» ${esc(day(mg.into.at))}.</b> Ученики, их коды и ссылки уроков теперь там; прошлые занятия этой группы — ниже, как были.
    <div class="actions" style="margin-top:10px"><a class="action secondary" href="#/groups/${esc(mg.into.group)}">Открыть «${esc(mg.into.title)}»</a><button type="button" class="action ghost" data-undo-merge="${esc(mg.into.id)}">Отменить объединение</button></div></div>`;
  if (mg.from && mg.from.length) return `<p class="note" style="margin:-6px 0 16px">Влиты: ${mg.from.map((x) => `«${esc(x.title)}» (${esc(day(x.at))}, учеников: ${x.students}) <button type="button" class="text-btn" data-undo-merge="${esc(x.id)}">отменить</button>`).join(' · ')}</p>`;
  return '';
}

async function loadMerge(g) {
  const box = $('#mergeBody');
  if (!box || box.dataset.ready) return;
  let all = [];
  try { all = (await api('/api/teacher/groups')).filter((x) => x.id !== g.id && !x.archived); } catch (e) { box.innerHTML = `<p class="error">${esc(e.message)}</p>`; return; }
  box.dataset.ready = '1';
  if (!all.length) { box.innerHTML = '<p class="note">Других групп нет — объединять не с чем.</p>'; return; }
  box.innerHTML = `<form class="stack mg-form" id="mergeForm" style="margin-top:12px">
    <label class="field"><span>С какой группой</span><select class="input" name="other">${all.map((x) => `<option value="${esc(x.id)}">${esc(x.title)} · ${students(x.count)}</option>`).join('')}</select></label>
    <div class="field"><span>Какая группа продолжает — её программа, ссылки и история; другая вливается в неё и уходит в архив</span>
      <div class="gp-mode mg-keep" role="radiogroup"><button type="button" class="on" data-keep="this">${esc(g.title)}</button><button type="button" data-keep="other"></button></div></div>
    <label class="field"><span>Название объединённой группы</span><input class="input" name="gname" maxlength="60"></label>
    <label class="field"><span>Следующий урок объединённой группы</span><select class="input" name="position"><option value="">— как сейчас у продолжающей группы —</option>${lessonOptions('')}</select></label>
    <div class="field"><span>Расписание объединённой группы (вместе — например, в 19:00)</span>
      <div class="gp-days mg-days">${DAYS.map((d, i) => `<label><input type="checkbox" name="d" value="${i + 1}"> ${d}</label>`).join('')}</div>
      <input class="input" type="time" name="t" style="max-width:160px;margin-top:6px"></div>
    <div class="mg-preview note"></div>
    <div class="actions"><button class="action">Объединить</button></div></form>`;
  const f = $('#mergeForm', box);
  let keep = 'this';
  const other = () => all.find((x) => x.id === f.other.value);
  const cont = () => (keep === 'this' ? g : other());
  const fill = async () => {
    const o = other(), c = cont();
    $('[data-keep="other"]', f).textContent = o.title;
    $$('[data-keep]', f).forEach((b) => b.classList.toggle('on', b.dataset.keep === keep));
    f.gname.value = c.title;
    const sch = c.schedule || [];
    $$('input[name="d"]', f).forEach((x) => { x.checked = sch.some((y) => y.d === Number(x.value)); });
    f.t.value = sch[0]?.t || '';
    const into = keep === 'this' ? g.id : o.id, from = keep === 'this' ? o.id : g.id;
    const pv = $('.mg-preview', f);
    pv.textContent = 'Проверяю…';
    try {
      const d = await api(`/api/teacher/groups/${into}/merge-preview?from=${from}`);
      pv.innerHTML = `«${esc(d.from.title)}» (${students(d.from.count)}) вольётся в «${esc(d.into.title)}» — вместе ${students(d.total)}. Коды учеников и их устройства сохранятся${d.newCodes.length ? `; новый код (совпал с кодом в другой группе): ${esc(d.newCodes.join(', '))}` : ''}. Прошлые занятия обеих групп останутся как были; ссылки уроков «${esc(d.from.title)}» будут вести в объединённую группу.`
        + (d.problems.length ? `<br><b class="pg-low">${d.problems.map(esc).join('<br>')}</b>` : '');
      f.querySelector('button.action').disabled = !d.ok;
    } catch (e) { pv.textContent = e.message; }
  };
  f.other.addEventListener('change', fill);
  $$('[data-keep]', f).forEach((b) => b.addEventListener('click', () => { keep = b.dataset.keep; fill(); }));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const o = other(), into = keep === 'this' ? g.id : o.id, from = keep === 'this' ? o.id : g.id;
    const days = $$('input[name="d"]:checked', f).map((x) => Number(x.value));
    const schedule = days.length && f.t.value ? days.map((d) => ({ d, t: f.t.value })) : null;
    const fromTitle = keep === 'this' ? o.title : g.title;
    const ok = await confirmDialog({ title: `Объединить: «${fromTitle}» → «${f.gname.value || cont().title}»?`, text: `<p class="note">«${esc(fromTitle)}» уйдёт в архив, её ученики перейдут со всей историей. Объединение можно отменить на странице группы.</p>`, ok: 'Объединить' });
    if (!ok) return;
    try {
      const r = await api(`/api/teacher/groups/${into}/merge`, { method: 'POST', body: { from, title: f.gname.value, position: f.position.value || null, schedule } });
      if (r.newCodes.length) await confirmDialog({ title: 'У этих учеников новый код', text: `<p class="note">Их код совпал с кодом в другой группе. Отправьте им новый код лично (устройства, где код уже введён, по-прежнему узнаются):</p><ul>${r.newCodes.map((x) => `<li>${esc(x.name)} — <b>${esc(x.pin)}</b></li>`).join('')}</ul>`, ok: 'Понятно' });
      toast(`Объединено: перешло учеников — ${r.moved}`);
      if (into === g.id) renderGroup(g.id); else location.hash = '#/groups/' + into;
    } catch (err) { toast(err.message); }
  });
  fill();
}

// ───────── Расписание пар: по нему опоздание (от начала пары) и «нет данных» (пара без трансляции)
const DAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
// «Преподаватель группы» (23.11, docs/TZ.md §1): назначает руководитель или владелец
async function loadTeacher(g) {
  const box = $('#gTeacherBox');
  if (!box || !['head', 'owner'].includes(window.MLU?.role || 'owner')) return;
  let list;
  try { list = (await api('/api/teacher/staff')).filter((x) => x.active && x.role === 'teacher'); } catch { return; }
  box.innerHTML = `<label class="field"><span>Преподаватель группы</span><select class="input" id="gTeacher"><option value="">не назначен</option>${list.map((t) => `<option value="${esc(t.id)}"${t.id === g.teacherId ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
    ${list.length ? '' : '<p class="note">Учителей пока нет — <a href="#/staff">добавьте в «Сотрудниках»</a>.</p>'}`;
  $('#gTeacher').onchange = async (e) => { try { await api('/api/teacher/groups/' + g.id + '/teacher', { method: 'PUT', body: { teacherId: e.target.value || null } }); toast('Преподаватель группы сохранён'); } catch (err) { toast(err.message); } };
}

function scheduleCard(g) {
  const sch = g.schedule || [];
  const t = sch[0]?.t || '18:00';
  const text = sch.length ? sch.map((x) => DAYS[x.d - 1] + ' ' + x.t).join(', ') : 'не задано';
  return `<details class="card lp-more" id="schedCard"${sch.length ? '' : ' open'}><summary><b>Расписание пар</b> <span class="muted small">— ${esc(text)}${sch.length ? '' : ': опоздание считается от начала трансляции, пары без трансляции не видны'}</span></summary>
    <form class="gp-sched" id="schedForm">
      <div class="gp-days">${DAYS.map((d, i) => `<label><input type="checkbox" name="d" value="${i + 1}"${sch.some((x) => x.d === i + 1) ? ' checked' : ''}> ${d}</label>`).join('')}</div>
      <label class="field" style="margin:0"><span>Начало пары</span><input class="input" type="time" name="t" value="${esc(t)}" required></label>
      <button class="action secondary">Сохранить расписание</button>
    </form>
    <p class="note">По расписанию: опоздание — от начала пары, а не от нажатия «Начать трансляцию»; пара без трансляции — «нет данных» (а не «не был»). Пара длится 90 минут.</p></details>`;
}

// ───────── Посещаемость: занятия по датам — сами, по ссылкам уроков группы
const CELL = {
  present: (c) => (c.place === 'class' ? ['В классе', 'good'] : [c.instead ? 'Онлайн вместо очного' : 'Онлайн', 'good', `${c.minutes} мин`]),
  partial: (c) => ['Частично', 'mid', `онлайн ${c.minutes} мин`],
  excused: (c) => ['Отпросился', 'att-ex', c.reason || ''],
  absent: () => ['Не был', 'bad'],
};

function attendanceCard(g, att, j = { rows: [] }) {
  if (!att || !att.meetings.length) {
    return `<section class="card"><h3>Присутствие на занятиях</h3><p class="note">Ведётся само, ничего отмечать не нужно. На странице урока выберите эту группу, откройте урок и нажмите «Начать трансляцию» — занятие запишется. Ученик по ссылке группы один раз вводит свой код ученика; дальше платформа видит, кто в классе (подключён к той же сети, что ваш компьютер), кто онлайн и сколько минут, кто опоздал. Кто не может прийти — заранее нажимает «Не смогу быть» по той же ссылке и пишет причину.</p></section>`;
  }
  // последние 12: занятия + пары по расписанию без трансляции («нет данных»)
  const ms = [...att.meetings, ...(att.nodata || [])].sort((a, b) => a.startedAt - b.startedAt).slice(-12);
  const done = Object.fromEntries((j.rows || []).map((r) => [r.key, r.cells]));
  const cell = (c, live, key, lessonId) => {
    if (!c) return '<td class="att-cell none">—</td>';
    if (c === 'nodata') return '<td class="att-cell none" title="Пара по расписанию, но трансляции для группы не было">нет данных</td>';
    if (live && c.status === 'absent') return '<td class="att-cell none">ещё не пришёл</td>';
    const [label, cls, sub = ''] = CELL[c.status](c);
    const caught = !live && (c.status === 'absent' || c.status === 'excused') && done[key]?.[lessonId]?.passed;
    const late = c.late ? `опоздал на ${c.lateMin} мин` : '';
    const left = c.left ? 'ушёл раньше' : '';
    const tip = (c.evidence || []).join(' · ');
    return `<td class="att-cell ${cls}${c.flags?.length && !c.manual ? ' att-flag' : ''}"${tip ? ` title="${esc(tip)}"` : ''}><b>${esc(label)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}${late ? `<span class="att-late">${late}</span>` : ''}${left ? `<span class="att-late">${left}</span>` : ''}${c.manual ? '<span class="att-caught">вручную</span>' : ''}${c.flags?.length && !c.manual ? '<span class="att-late">спорно</span>' : ''}${caught ? '<span class="att-caught">прошёл урок сам</span>' : ''}</td>`;
  };
  const signals = g.students.map((s) => ({ s, p: att.perStudent['s:' + s.id] }))
    .filter(({ p }) => p && (p.streak >= 2 || (p.percent !== null && p.percent < 70 && p.present + p.partial + p.absent >= 3)));
  return `<section class="card">
    <h3>Присутствие на занятиях <span class="muted small" style="font-weight:400">— ведётся само по ссылкам уроков группы · ${att.meetings.length} ${plural(att.meetings.length, 'занятие', 'занятия', 'занятий')}</span></h3>
    ${signals.length ? `<div class="att-signals">${signals.map(({ s, p }) => `<span class="pill red">${esc(s.fullName)} — ${p.streak >= 2 ? `пропустил ${p.streak} ${plural(p.streak, 'занятие', 'занятия', 'занятий')} подряд` : `посещаемость ${p.percent}%`}</span>`).join('')}</div>` : ''}
    <div class="table-wrap"><table class="t att-journal"><thead><tr><th>Ученик</th>${ms.map((m) => { if (m.nodata) return `<th title="Пара по расписанию, трансляции не было">${esc(dateLong(m.startedAt))}<br><span class="muted">нет трансляции</span></th>`; const l = lessonName(m.lessonId); return `<th><a href="#/l/${m.lessonId}?g=${g.id}" title="${esc(l.full)}">${esc(dateLong(m.startedAt))}<br><span class="muted">${esc(l.head)}<br>${esc(hm(m.startedAt))}–${m.live ? 'идёт' : esc(hm(m.endedAt))}</span>${m.live ? '<br><span class="accent">● идёт сейчас</span>' : ''}${m.disputed ? `<br><span class="att-late">спорных: ${m.disputed}</span>` : ''}</a></th>`; }).join('')}<th>За всё время</th></tr></thead>
      <tbody>${g.students.map((s) => { const p = att.perStudent['s:' + s.id]; return `<tr data-name="${esc(s.fullName.toLowerCase())}"><td><b><a class="gp-st-link" href="#/students/${s.id}">${esc(s.fullName)}</a></b><span class="muted small gp-sub">${MODE[s.mode].toLowerCase()}</span></td>${ms.map((m) => cell(m.nodata ? 'nodata' : m.cells['s:' + s.id], m.live, 's:' + s.id, m.lessonId)).join('')}<td>${p && p.percent !== null ? `<span class="pc ${pctClass(p.percent)}">${p.percent}%</span>` : '<span class="muted">—</span>'}${p && p.excused ? `<span class="muted small gp-sub">отпрашивался ${p.excused} ${plural(p.excused, 'раз', 'раза', 'раз')}</span>` : ''}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="note" style="margin-top:12px">В классе — отметился QR (телефон) или кодом класса с экрана (ноутбук). Онлайн — минуты, пока урок был открыт у ученика (страница открыта — не значит, что слушал). «Частично» — меньше порога (в «Базе»). «Ушёл раньше» в классе — не отметился во второй раз. «Нет данных» — пара по расписанию без трансляции: в процент не идёт. Наведите на клетку — почему такая отметка; нажмите на ученика — подробная страница.</p>
  </section>`;
}

// ───────── Тесты: лучший результат теста урока и итоговых
function testsCard(g, j) {
  const rows = j.rows, pass = j.passPercent ?? 70;
  if (!j.columns.length) return `<section class="card"><h3>Уроки пройдены</h3><p class="note">Пока никто не проходил тесты уроков. Урок засчитывается пройденным, когда тест урока сдан не ниже ${pass}% — на занятии или потом самостоятельно.</p></section>`;
  const head = (c) => (c.exam ? `<a href="#/exams" class="accent">${esc(c.title)}</a>` : (() => { const l = lessonName(c.id); return `<a href="#/l/${c.id}?g=${g.id}" title="${esc(l.full)}">${esc(l.head)}</a>`; })());
  const tries = (v) => (v.tries > 1 ? `<span class="gp-tries">${v.tries} ${plural(v.tries, 'попытка', 'попытки', 'попыток')}</span>` : '');
  const cell = (r, c) => {
    const v = r.cells[c.id];
    if (!v) return `<td class="att-cell ${r.inRoster ? 'gp-gap' : 'none'}">${r.inRoster ? '<b>Не проходил</b>' : '—'}</td>`;
    if (c.exam) return `<td class="tq-cell ${pctClass(v.best)}">${v.best}%${tries(v)}${v.late ? `<span class="gp-tries">позже · ${new Date(v.late).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>` : ''}</td>`;
    return `<td class="att-cell ${v.passed ? 'good' : 'bad'}"><b>${v.passed ? 'Пройден' : 'Не пройден'}</b><span>тест ${v.best}%</span>${tries(v)}</td>`;
  };
  return `<section class="card">
    <h3>Уроки пройдены <span class="muted small" style="font-weight:400">— тест урока сдан не ниже ${pass}%, на занятии или потом самостоятельно</span></h3>
    <div class="table-wrap"><table class="t tq-journal att-journal"><thead><tr><th>Ученик</th>${j.columns.map((c) => `<th>${head(c)}</th>`).join('')}<th>Итого</th></tr></thead>
      <tbody>${rows.map((r) => `<tr data-name="${esc(r.name.toLowerCase())}"><td><b>${esc(r.name)}</b>${r.inRoster ? '' : '<span class="muted small gp-sub" title="Проходил по ссылке группы, но его нет в списке — добавьте его в группу или проверьте ФИО">нет в списке группы</span>'}</td>${j.columns.map((c) => cell(r, c)).join('')}<td>${r.lessons ? `<span class="pc ${pctClass(Math.round((r.passed / r.lessons) * 100))}">${r.passed} из ${r.lessons}</span>` : '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table></div>
    <p class="note" style="margin-top:12px">«Присутствовал» и «прошёл урок» — разные вещи: можно быть на занятии и не пройти урок, а можно пропустить занятие и пройти урок самостоятельно по ссылке группы. Порог — в «Базе». Итоговые тесты — в процентах.</p>
  </section>`;
}

// зачем пришёл (анкета) и почему ушёл (со слов преподавателя и самого ученика)
function whyHtml(s) {
  const chose = (s.chose || []).map((k) => (k === 'other' && s.choseNote ? 'другое: ' + s.choseNote : CHOSE[k])).filter(Boolean).join(', ');
  const rows = [];
  if (s.aim || chose) rows.push(`<p><b>Цель:</b> ${esc(AIMS[s.aim] || 'не указана')}${chose ? ` · <b>Почему MetaLabs:</b> ${esc(chose)}` : ''}</p>`);
  if (s.archived) {
    const to = s.phone || s.parentPhone;
    rows.push(`<p><b>Почему ушёл:</b> ${s.leftReason ? esc(LEAVE[s.leftReason] + (s.leftNote ? ': ' + s.leftNote : '')) : 'не указано'} <button type="button" class="text-btn" id="whyEdit">Изменить</button></p>`);
    if (!NOT_LEFT.includes(s.leftReason)) rows.push(s.exitAt ? `<p><b>Сам ученик:</b> ${esc(LEAVE[s.exitReason] + (s.exitNote ? ': ' + s.exitNote : ''))}</p>`
      : `<p><b>Сам ученик:</b> ещё не ответил${to ? ' <button type="button" class="text-btn" id="whyAsk">Спросить в WhatsApp</button>' : ''}</p>`);
  }
  return rows.length ? `<section class="card why-card">${rows.join('')}</section>` : '';
}

// ───────── Ученик: присутствие по каждому занятию (с объяснением), уроки и тесты, на что обратить внимание
const ST = { present: 'был', partial: 'частично', excused: 'отпросился', absent: 'не был' };
export async function renderStudent(id) {
  let d;
  try { d = await api('/api/teacher/students/' + id + '/report'); } catch (e) { return fail(e); }
  const s = d.student, sum = d.attendance.summary;
  const rows = d.attendance.meetings;
  const real = rows.filter((m) => !m.nodata && !m.live && m.cell);
  const count = (f) => real.filter((m) => f(m.cell)).length;
  const lateN = count((c) => c.late), leftN = count((c) => c.left), classN = count((c) => c.place === 'class' && c.status !== 'absent'), onlineN = count((c) => c.place === 'online' && c.status !== 'absent');
  const statusCell = (m) => {
    if (m.nodata) return '<span class="muted">нет данных — трансляции не было</span>';
    const c = m.cell;
    if (!c) return '<span class="muted">—</span>';
    if (m.live && c.status === 'absent') return '<span class="muted">идёт занятие — ещё не пришёл</span>';
    const label = c.status === 'present' ? (c.place === 'class' ? 'в классе' : c.instead ? 'онлайн вместо очного' : 'онлайн') : ST[c.status];
    const cls = c.status === 'present' ? 'lime' : c.status === 'partial' ? 'orange' : c.status === 'excused' ? 'purple' : 'red';
    return `<span class="pill ${cls}">${label}</span>${c.late ? ` <span class="pill orange">опоздал на ${c.lateMin} мин</span>` : ''}${c.left ? ' <span class="pill orange">ушёл раньше</span>' : ''}${c.manual ? ' <span class="pill purple">вручную</span>' : ''}${c.flags?.length && !c.manual ? ' <span class="pill orange">спорно</span>' : ''}`;
  };
  const lesson = (l) => {
    const c = l.cell;
    if (l.exam) return `<tr><td><b>${esc(l.title)}</b></td><td>${c ? `<span class="pc ${pctClass(c.best)}">${c.best}%</span>${c.late ? ` <span class="muted small">позже · ${new Date(c.late).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>` : ''}` : '<span class="muted">не сдавал</span>'}</td><td>${c ? c.tries : ''}</td></tr>`;
    return `<tr><td><a href="#/l/${l.id}?g=${d.group.id}"><b>${esc(l.title)}</b></a></td><td>${c ? `<span class="pill ${c.passed ? 'lime' : 'orange'}">${c.passed ? 'урок пройден' : 'не пройден'}</span> <span class="muted small">лучший тест ${c.best}%</span>` : '<span class="pill red">тест не проходил</span>'}</td><td>${c ? c.tries : ''}</td></tr>`;
  };
  setTimeout(() => {
    const l = document.getElementById('lookMe'); if (l) l.onclick = () => lookCabinet(s.id);
    const ed = document.getElementById('whyEdit'); if (ed) ed.onclick = () => leaveStudent(s, () => renderStudent(id));
    const ask = document.getElementById('whyAsk'); if (ask) ask.onclick = () => askWhy(s, window.open('', '_blank'));
  }, 0);
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><nav class="lp-crumbs" aria-label="Где вы"><a href="#/students">Ученики</a><span>›</span><b>${esc(s.fullName.split(' ').slice(0, 2).join(' '))}</b></nav>
      <span class="eyebrow" style="margin:16px 0 6px"><a href="#/groups/${d.group.id}?tab=students">${esc(d.group.title)}</a> · ${MODE[s.mode].toLowerCase()}${s.archived ? ' · убран из группы' : ''} · код введён на ${s.devices} ${plural(s.devices, 'устройстве', 'устройствах', 'устройствах')}</span>
      <h1 class="title" style="font-size:40px">${esc(s.fullName)}</h1></div>
      <div class="actions">${s.phone ? `<a class="action" href="https://wa.me/${esc(s.phone)}" target="_blank" rel="noopener">Написать ученику</a>` : ''}${s.parentPhone ? `<a class="action${s.phone ? ' secondary' : ''}" href="https://wa.me/${esc(s.parentPhone)}" target="_blank" rel="noopener">Написать родителю</a>` : ''}<button type="button" class="action secondary" id="lookMe">Кабинет ученика</button></div></section>
    ${d.attention.length ? `<div class="callout orange"><b>На что обратить внимание:</b> ${d.attention.map(esc).join(' · ')}</div>` : ''}
    ${whyHtml(s)}
    <section class="kpis">
      <div class="kpi"><span>Присутствие</span><b class="${sum && sum.percent !== null && sum.percent < 75 ? 'pg-low' : 'lime'}">${sum && sum.percent !== null ? sum.percent + '%' : '—'}</b><small class="muted">${real.length} ${plural(real.length, 'занятие', 'занятия', 'занятий')}: в классе ${classN}, онлайн ${onlineN}</small></div>
      <div class="kpi"><span>Пропуски</span><b>${sum ? sum.absent : 0}</b><small class="muted">${sum && sum.excused ? `отпрашивался ${sum.excused}` : 'без отпрашиваний'}${sum && sum.streak >= 2 ? ` · ${sum.streak} подряд` : ''}</small></div>
      <div class="kpi"><span>Опоздания</span><b>${lateN}</b><small class="muted">ушёл раньше: ${leftN}</small></div>
      <div class="kpi"><span>Уроки пройдены</span><b>${d.lessonsTotal ? `${d.passed} <small>из ${d.lessonsTotal}</small>` : '—'}</b><small class="muted">${d.avg !== null ? `тест в среднем ${d.avg}%` : 'тестов нет'} · порог ${d.passPercent}%</small></div>
    </section>
    ${d.byLesson && d.byLesson.length ? `<section class="card"><h3>Уроки <span class="muted small" style="font-weight:400">— по каждому: был ли, вопросы на уроке, «сам», практика, тест и вывод</span></h3>
      <div class="table-wrap"><table class="t sm-table"><thead><tr><th>Урок</th>${SM_COLS.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${d.byLesson.map((r) => `<tr><td><a href="#/l/${esc(r.lessonId)}?g=${d.group.id}"><b>${esc(r.name)}</b></a>${r.date ? `<small class="muted" style="display:block">${esc(dateLong(r.date))}</small>` : ''}</td>${rowCells(r).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>` : ''}
    <details class="card lp-more"><summary><b>Занятия подробно</b> <span class="muted small">— отметка, время и почему так</span></summary>
      ${rows.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Дата</th><th>Урок</th><th>Отметка</th><th>Почему</th></tr></thead><tbody>
        ${rows.map((m) => `<tr><td class="small">${esc(dateLong(m.startedAt))}${m.nodata ? '' : `<br><span class="muted">${esc(hm(m.startedAt))}–${m.live ? 'идёт' : esc(hm(m.endedAt))}</span>`}</td><td>${m.nodata ? '<span class="muted">—</span>' : `<a href="#/l/${m.lessonId}?g=${d.group.id}">${esc(m.name)}</a>`}</td><td>${statusCell(m)}</td><td class="small muted">${m.cell ? esc([...(m.cell.evidence || []), m.cell.reason && !m.cell.manual ? 'причина: «' + m.cell.reason + '»' : ''].filter(Boolean).join(' · ')) : ''}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="note">Занятий по ссылкам уроков группы ещё не было.</p>'}
    </details>
    ${d.practice && d.practice.length ? `<details class="card lp-more"><summary><b>Практика подробно</b> <span class="muted small">— сколько шагов сделано и попыток</span></summary>
      <div class="table-wrap"><table class="t"><thead><tr><th>Урок</th><th>Практика</th><th>Дополнительно</th><th>Домашка</th></tr></thead><tbody>
      ${d.practice.map((l) => `<tr><td><a href="#/l/${esc(l.lesson)}?g=${d.group.id}">${esc(l.name)}</a></td>${['joint', 'solo', 'homework'].map((k) => { const p = l.parts[k]; if (!p) return '<td class="muted">—</td>'; const full = p.total && p.done === p.total; return `<td class="${full ? 'pr-full' : ''}">${p.done} из ${p.total}${!full && p.firstBad ? ` <span class="muted">· шаг ${p.firstBad}</span>` : ''}<span class="pr-tries">${p.tries}×</span></td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div><p class="note">Последняя попытка: сделано шагов из проверяемых; «шаг N» — первый несделанный; N× — сколько раз присылал(а).</p></details>` : ''}
    ${d.skills && d.skills.length ? `<section class="card"><h3>Навыки <span class="muted small" style="font-weight:400">— ${LV.map(([k, t]) => `${t}: ${d.skills.filter((x) => x.level === k).length}`).join(' · ')}</span></h3>
      ${d.skills.filter((x) => x.level === 'weak').length ? `<div class="sk-chips">${d.skills.filter((x) => x.level === 'weak').map((x) => `<a class="pill orange" href="#/l/${x.lesson}?g=${d.group.id}">${esc(x.title)} · ${esc(x.lessonName)}</a>`).join('')}</div>` : '<p class="note">Не освоенных навыков нет.</p>'}
      <details class="lp-more"><summary>Все навыки: ${d.skills.length}</summary><div class="table-wrap"><table class="t"><thead><tr><th>Навык</th><th>Урок</th><th>Уровень</th><th>Ответов</th></tr></thead><tbody>${d.skills.map((x) => `<tr><td>${esc(x.title)}</td><td><a href="#/l/${x.lesson}?g=${d.group.id}">${esc(x.lessonName)}</a></td><td><span class="sk-dot sk-${x.level}"></span>${esc(LV.find(([k]) => k === x.level)?.[1] || x.level)}${x.due ? ' <span class="muted small">· пора повторить</span>' : ''}</td><td>${x.answers}</td></tr>`).join('')}</tbody></table></div></details>
    </section>` : ''}
    ${d.polls && d.polls.length ? `<details class="card lp-more"><summary><b>Вопросы на уроках подробно</b> <span class="muted small">— как отвечал во время объяснения</span></summary>
      <div class="table-wrap"><table class="t"><thead><tr><th>Урок</th><th>Верно</th><th>С первого раза</th><th>Как отвечал</th></tr></thead><tbody>
      ${d.polls.map((l) => { const s = l.summary; return `<tr><td><a href="#/l/${esc(l.lessonId)}?g=${d.group.id}"><b>${esc(l.name)}</b></a><span class="muted small gp-sub">${esc(dateLong(l.startedAt))}</span></td>
        <td>${s.scored ? `<span class="pc ${pctClass(Math.round((s.right / s.scored) * 100))}">${s.right} из ${s.scored}</span>` : '<span class="muted">—</span>'}</td>
        <td>${s.scored ? `${s.rightFirst} из ${s.scored}` : '—'}</td>
        <td class="small">${l.items.map((x) => `<span class="pv-chip pv-${x.status}" title="${esc((x.question || x.title) + ' · нажимал: ' + (x.pathText || '—') + (x.sec !== null ? ' · через ' + x.sec + ' с' : ''))}">${esc(x.pathText || '—')}</span>`).join(' ')}${s.none ? ` <span class="muted">· не ответил ${s.none}</span>` : ''}${s.guess ? ' <span class="muted">· похоже, угадывал</span>' : ''}</td></tr>`; }).join('')}
      </tbody></table></div><p class="note">Цвет: зелёный — понял сразу, светло-зелёный — исправился, оранжевый — сбился, красный — ошибся, серый — не ответил. Наведите — вопрос, что нажимал и через сколько секунд.</p></details>` : ''}
    <details class="card lp-more"><summary><b>Все тесты</b> <span class="muted small">— тесты уроков и итоговые, с попытками</span></summary>
      ${d.lessons.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Урок</th><th>Результат</th><th>Попыток</th></tr></thead><tbody>${d.lessons.map(lesson).join('')}</tbody></table></div>` : '<p class="note">Тесты по урокам группы ещё не проходили.</p>'}
    </details>
  </main>`;
}
