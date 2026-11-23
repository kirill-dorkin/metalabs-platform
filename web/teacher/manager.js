// Кабинет менеджера (23.11, Кирилл: «менеджер легко записывает человека буквально на завтра, находит любого ученика
// и даёт по нему надёжные данные; ничего лишнего»). Три раздела (24.11, docs/UX.md §5ц):
//   #/              «Сегодня»: ссылка для записи (человек записывается сам), дела с готовым сообщением в WhatsApp и «Готово»,
//                   пробные и гости сегодня — ждём / на уроке / был с … до … / не пришёл. Обновляется сама раз в минуту.
//   #/trials        «Пробные»: записать (имя, телефон, занятие — кнопкой), кто записан и пришёл ли (сам — по QR «Для гостей»),
//                   кто пришёл посмотреть без записи. Руководитель и владелец видят то же.
//   #/students      «Ученики»: поиск по фамилии, имени или телефону; #/students/<id> — карточка: контакты, посещаемость,
//                   учёба, следующее занятие, «Скопировать сводку» для родителя.
import { $, api, esc, toast } from '/app/core.js';
import { findStudents } from '/app/find-student.js';
import { formatPhone } from '/app/validate.js';

const app = $('#app');
const TZ = 'Asia/Bishkek';
const fail = (e) => { app.innerHTML = `<main class="tq-page mg-page"><div class="callout red">${esc(e.message)}</div></main>`; };
const dayKey = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: TZ }); // 2026-11-24
const time = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const date = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const short = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long' });
function dayName(t, now = Date.now()) {
  const d = dayKey(t), today = dayKey(now), tomorrow = dayKey(now + 864e5), yesterday = dayKey(now - 864e5);
  const s = date(t);
  return d === today ? 'Сегодня, ' + short(t) : d === tomorrow ? 'Завтра, ' + s : d === yesterday ? 'Вчера, ' + short(t) : s[0].toUpperCase() + s.slice(1);
}
const firstName = (full) => String(full).split(' ')[1] || String(full).split(' ')[0];
const WA_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.5z"/></svg>';
const wa = (phone, label, text, attrs = '') => (phone ? `<a class="wa-btn"${attrs} href="https://wa.me/${esc(phone)}${text ? '?text=' + encodeURIComponent(text) : ''}" target="_blank" rel="noopener">${WA_ICON}<span>${esc(label)}</span></a>` : '');
const QR_HINT = 'На уроке отсканируйте телефоном QR «Для гостей» на экране — урок откроется у вас на телефоне.';
const invite = (t) => `Здравствуйте, ${firstName(t.fullName)}! Вы записаны на пробный урок MetaLabs: ${date(t.at)}, в ${time(t.at)}. ` + QR_HINT;
const trialLink = () => location.origin + '/trial/';
const linkText = () => 'Запишитесь на пробный урок MetaLabs: выберите удобное время по ссылке ' + trialLink();
// был на уроке: «на уроке с 18:58 · 25 мин» (идёт) или «был 18:58–20:10 · 72 мин»; онлайн — с пометкой
const visitText = (v) => (v.live ? `На уроке с ${time(v.from)}${v.minutes ? ` · ${v.minutes} мин` : ''}` : `Был ${time(v.from)}–${time(v.to)} · ${v.minutes} мин`) + (v.place === 'online' ? ', онлайн' : ''); // только вошёл — без «0 мин»
const linkBox = (lead) => `<div class="mg-share"><p class="note">${lead}</p><div class="mg-share-row"><code>${esc(trialLink().replace(/^https?:\/\//, ''))}</code>
  <button type="button" class="btn${lead.startsWith('Отправьте') ? ' main' : ''}" data-copy-link>Скопировать</button><a class="wa-btn" href="https://wa.me/?text=${encodeURIComponent(linkText())}" target="_blank" rel="noopener">${WA_ICON}<span>Отправить в WhatsApp</span></a></div></div>`;
async function copyLink() {
  try { await navigator.clipboard.writeText(linkText()); toast('Ссылка скопирована вместе с текстом — вставьте в сообщение'); } catch { toast('Не удалось скопировать: ' + trialLink()); }
}

// ───────── Пробные
const STATE = {
  wait: ['Ждём', ''],
  came: ['Пришёл', 'ok'],
  missed: ['Не пришёл', 'bad'],
  cancelled: ['Отменён', 'off'],
};

// занятия кнопками по дням: выбрать — одно нажатие; занятое (выбранное) — подсвечено
function slotPicker(slots, chosen, now) {
  if (!slots.length) return '<p class="note">На неделю вперёд занятий нет: у групп не задано расписание. Его задаёт руководитель на странице группы.</p>';
  const days = new Map();
  for (const s of slots) { const k = dayKey(s.at); if (!days.has(k)) days.set(k, []); days.get(k).push(s); }
  return '<div class="mg-days">' + [...days.values()].map((list) => `<div class="mg-day"><b>${esc(dayName(list[0].at, now))}</b><div class="mg-slots">${list.map((s) => {
    const key = s.groupId + '|' + s.at, on = chosen === key;
    return `<button type="button" class="mg-slot${on ? ' on' : ''}" data-slot="${esc(key)}" aria-pressed="${on}">
      <span class="mg-time">${time(s.at)}</span><span class="mg-what"><b>${esc(s.group)}</b>${s.title ? `<small>${esc(s.title)}</small>` : ''}${s.teacher ? `<small>${esc(s.teacher)}</small>` : ''}</span>
      ${s.booked ? `<span class="mg-n">записано ${s.booked}</span>` : ''}</button>`;
  }).join('')}</div></div>`).join('') + '</div>';
}

function trialRow(t, now) {
  const [label, cls] = t.state === 'wait' && now >= t.at ? ['Ещё не пришёл', 'mid'] : STATE[t.state]; // урок начался, а его нет
  const state = t.state === 'came' ? visitText(t.visit) : label;
  const acts = t.state === 'cancelled'
    ? `<button type="button" class="text-btn" data-restore="${esc(t.id)}">Вернуть</button>`
    : t.state === 'came' ? '' : `<button type="button" class="text-btn" data-move="${esc(t.id)}">Перенести</button><button type="button" class="text-btn" data-cancel="${esc(t.id)}">Отменить</button>`;
  return `<div class="mg-row${t.state === 'cancelled' ? ' off' : ''}" id="t-${esc(t.id)}">
    <span class="mg-time">${time(t.at)}</span>
    <span class="mg-who"><b>${esc(t.fullName)}</b><small>${esc(formatPhone(t.phone))} · ${esc(t.group)}${t.title ? ' · ' + esc(t.title) : ''}${t.self ? ' · записался сам по ссылке' : ''}</small>${t.note ? `<small class="mg-note">${esc(t.note)}</small>` : ''}</span>
    <span class="mg-state ${cls}">${esc(state)}</span>
    <span class="mg-act">${t.state === 'wait' ? wa(t.phone, 'Напомнить', invite(t)) : wa(t.phone, 'Написать')}${acts}</span>
  </div>`;
}

function groupByDay(list, now) {
  const out = new Map();
  for (const t of list) { const k = dayKey(t.at); if (!out.has(k)) out.set(k, []); out.get(k).push(t); }
  return [...out.values()].map((l) => `<div class="mg-day"><b>${esc(dayName(l[0].at, now))}</b>${l.map((t) => trialRow(t, now)).join('')}</div>`).join('');
}

export async function renderTrials(flash = null) {
  let slots, data;
  try { [slots, data] = await Promise.all([api('/api/manager/slots'), api('/api/manager/trials')]); } catch (e) { return fail(e); }
  const now = data.now;
  let chosen = '';
  const ahead = data.trials.filter((t) => t.state === 'wait' || (t.state === 'cancelled' && t.at > now) || t.visit?.live); // сидит на уроке — ещё не «прошли»
  const past = data.trials.filter((t) => !ahead.includes(t)).reverse();
  app.innerHTML = `<main class="tq-page mg-page">
    ${flash ? `<section class="card mg-done" role="status"><div><b>Записан: ${esc(flash.fullName)}</b><span>${esc(dayName(flash.at, now))}, ${time(flash.at)} · ${esc(flash.group)}</span></div>
      ${wa(flash.phone, 'Отправить приглашение', invite(flash))}</section>` : ''}
    <form class="card mg-form" id="trialForm" novalidate>
      <h2>Записать на пробный урок</h2>
      ${linkBox('Или отправьте ссылку: человек выберет время сам, запись появится здесь и на «Сегодня».')}
      <div class="mg-fields">
        <label class="field"><span>Фамилия и имя</span><input class="input" name="fullName" autocomplete="off" autocapitalize="words" placeholder="Сыдыков Айбек" required></label>
        <label class="field"><span>Телефон (WhatsApp)</span><input class="input" name="phone" type="tel" inputmode="tel" autocomplete="off" placeholder="0700 123 456" required></label>
      </div>
      <div class="field"><span>Когда</span><div id="slotPick">${slotPicker(slots, chosen, now)}</div></div>
      <label class="field"><span>Заметка — по желанию</span><input class="input" name="note" autocomplete="off" placeholder="возраст, откуда узнал, что интересно"></label>
      <p class="error" id="trialErr" hidden></p>
      <button type="submit" class="btn main">Записать</button>
    </form>
    <section class="card"><h2>Записаны${ahead.length ? ` <span class="muted">${ahead.length}</span>` : ''}</h2>
      ${ahead.length ? groupByDay(ahead, now) : '<p class="note">Пока никого. Записанные появятся здесь; когда человек придёт и отсканирует QR «Для гостей», отметка «Пришёл» встанет сама.</p>'}</section>
    ${past.length ? `<section class="card"><h2>Прошли</h2>${groupByDay(past, now)}</section>` : ''}
    ${data.walkIns.length ? `<section class="card"><h2>Пришли посмотреть без записи</h2><p class="note">Подключились к уроку по QR «Для гостей» за 2 недели. Свяжитесь с ними.</p>
      ${data.walkIns.map((w) => `<div class="mg-row"><span class="mg-time">${short(w.at)}</span><span class="mg-who"><b>${esc(w.name)}</b><small>${esc(w.phone ? formatPhone(w.phone) : w.contact || 'без телефона')} · ${esc(w.group)}${w.title ? ' · ' + esc(w.title) : ''}</small></span>
        <span class="mg-state ok">${esc(visitText(w))}</span><span class="mg-act">${wa(w.phone, 'Написать')}</span></div>`).join('')}</section>` : ''}
  </main>`;

  const form = $('#trialForm'), err = $('#trialErr');
  const showErr = (text, field) => {
    err.textContent = text; err.hidden = false;
    form.querySelectorAll('.input').forEach((i) => i.classList.toggle('invalid', i.name === field));
    if (field && form[field]) form[field].focus();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!chosen) return showErr('Выберите занятие — нажмите на время.', 'slot');
    const [groupId, at] = chosen.split('|');
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    try {
      const t = await api('/api/manager/trials', { method: 'POST', body: { fullName: form.fullName.value, phone: form.phone.value, note: form.note.value, groupId, at: Number(at) } });
      await renderTrials(t);
      window.scrollTo(0, 0);
    } catch (x) { btn.disabled = false; showErr(x.message, x.field); }
  };

  let moving = null; // запись, которую переносим: выбор занятия — в той же строке
  app.onclick = async (e) => {
    if (e.target.closest('[data-copy-link]')) return copyLink();
    const slot = e.target.closest('[data-slot]');
    if (slot && moving) {
      const [groupId, at] = slot.dataset.slot.split('|');
      try { await api(`/api/manager/trials/${moving}/move`, { method: 'POST', body: { groupId, at: Number(at) } }); toast('Перенесено'); renderTrials(); } catch (x) { toast(x.message); }
      return;
    }
    if (slot) {
      chosen = slot.dataset.slot;
      $('#slotPick').innerHTML = slotPicker(slots, chosen, now);
      err.hidden = true;
      return;
    }
    const b = e.target.closest('[data-move], [data-cancel], [data-restore]');
    if (!b) return;
    if (b.dataset.move) {
      document.querySelectorAll('.mg-pick').forEach((x) => x.remove());
      if (moving === b.dataset.move) { moving = null; return; }
      moving = b.dataset.move;
      $('#t-' + CSS.escape(moving)).insertAdjacentHTML('afterend', `<div class="mg-pick"><p class="note">На какое занятие перенести?</p>${slotPicker(slots, '', now)}</div>`);
      return;
    }
    try {
      if (b.dataset.cancel) {
        await api(`/api/manager/trials/${b.dataset.cancel}/cancel`, { method: 'POST', body: {} });
        toast('Запись отменена', 6000, { label: 'Вернуть', run: async () => { await api(`/api/manager/trials/${b.dataset.cancel}/cancel`, { method: 'POST', body: { on: false } }); renderTrials(); } });
      } else await api(`/api/manager/trials/${b.dataset.restore}/cancel`, { method: 'POST', body: { on: false } });
      renderTrials();
    } catch (x) { toast(x.message); }
  };
}

// ───────── Сегодня
// дело → почему оно, кнопка WhatsApp с готовым текстом; нажал кнопку или «Готово» — дело уходит (с «Вернуть»)
const hello = (t) => `Здравствуйте, ${firstName(t.fullName)}! Это MetaLabs. `;
const TODO = {
  confirm: { why: 'Записался сам по ссылке', btn: 'Подтвердить', text: (t) => hello(t) + `Вы записались на пробный урок: ${date(t.at)}, в ${time(t.at)}. ` + QR_HINT },
  walkin: { why: 'Пришёл посмотреть без записи', btn: 'Написать', text: (t) => hello(t) + `Вы были у нас на уроке ${short(t.at)}. Как вам урок? Остались вопросы?` },
  after: { why: 'Был на пробном', btn: 'Спросить, как прошло', text: (t) => hello(t) + `Спасибо, что пришли на пробный урок ${short(t.at)}. Как вам урок? Остались вопросы?` },
  missed: { why: 'Не пришёл на пробный', btn: 'Предложить другое время', text: (t) => hello(t) + `Не получилось прийти на пробный урок ${short(t.at)}? Можем записать на другое время — когда вам удобно?` },
  remind: { why: 'Напомнить о пробном', btn: 'Напомнить', text: (t, now) => hello(t) + `Напоминаем: ${dayKey(t.at) === dayKey(now) ? 'сегодня' : 'завтра'}, ${short(t.at)}, в ${time(t.at)} пробный урок. ` + QR_HINT },
};
const MARK = { confirm: 'confirm', remind: 'remind', after: 'follow', missed: 'follow' };
const markUrl = (x) => (x.kind === 'walkin' ? `/api/manager/guests/${encodeURIComponent(x.id)}/mark` : `/api/manager/trials/${encodeURIComponent(x.id)}/mark`);

function todoRow(x, i, now) {
  const k = TODO[x.kind];
  const ctx = x.kind === 'walkin' || x.kind === 'after' ? `${short(x.at)} · ${visitText(x.kind === 'after' ? x.visit : x)}` : `${dayName(x.at, now)}, ${time(x.at)}`;
  const phone = x.phone ? formatPhone(x.phone) : (x.contact || 'без телефона');
  return `<div class="mg-row mg-todo" data-i="${i}">
    <span class="mg-who"><span class="mg-why">${esc(k.why)}</span><b>${esc(x.fullName)}</b><small>${esc(ctx)} · ${esc(x.group)}${x.title ? ' · ' + esc(x.title) : ''} · ${esc(phone)}</small></span>
    <span class="mg-act">${wa(x.phone, k.btn, k.text(x, now), ` data-done="${i}"`)}<button type="button" class="text-btn" data-done="${i}">Готово</button></span>
  </div>`;
}
function todayState(x, now) {
  if (x.type === 'walkin') return [visitText(x), 'ok'];
  if (x.state === 'came') return [visitText(x.visit), 'ok'];
  if (x.state === 'missed') return ['Не пришёл', 'bad'];
  return now < x.at ? ['Ждём', ''] : ['Ещё не пришёл', 'mid'];
}
function todayRow(x, now) {
  const [st, cls] = todayState(x, now);
  return `<div class="mg-row">
    <span class="mg-time">${time(x.at)}</span>
    <span class="mg-who"><b>${esc(x.fullName)}</b><small>${x.type === 'walkin' ? 'без записи · ' : ''}${esc(x.group)}${x.title ? ' · ' + esc(x.title) : ''}</small></span>
    <span class="mg-state ${cls}">${esc(st)}</span>
  </div>`;
}

let todayTimer = null;
export async function renderToday() {
  let d;
  try { d = await api('/api/manager/today'); } catch (e) { return fail(e); }
  const now = d.now;
  dispatchEvent(new CustomEvent('todo-count', { detail: d.todo.length })); // число дел у «Сегодня» в меню — без второго запроса
  app.innerHTML = `<main class="tq-page mg-page" id="mgToday">
    <section class="card"><h2>Ссылка для записи на пробный</h2>${linkBox('Отправьте человеку: он сам выберет время, запись появится в делах ниже.')}</section>
    <section class="card"><h2>Дела${d.todo.length ? ` <span class="muted">${d.todo.length}</span>` : ''}</h2>
      ${d.todo.length ? d.todo.map((x, i) => todoRow(x, i, now)).join('') : '<p class="note">Дел нет. Новые записи по ссылке, гости с урока и кому напомнить появятся здесь сами.</p>'}</section>
    <section class="card"><h2>Пробные сегодня${d.today.length ? ` <span class="muted">${d.today.length}</span>` : ''}</h2>
      ${d.today.length ? d.today.map((x) => todayRow(x, now)).join('') : '<p class="note">Сегодня никто не записан и гостей не было. Когда гость на уроке отсканирует QR «Для гостей», он появится здесь: когда пришёл, сколько был, когда ушёл.</p>'}</section>
  </main>`;
  app.onclick = async (e) => {
    if (e.target.closest('[data-copy-link]')) return copyLink();
    const b = e.target.closest('[data-done]');
    if (!b) return;
    const x = d.todo[Number(b.dataset.done)];
    const body = (on) => (x.kind === 'walkin' ? { on } : { kind: MARK[x.kind], on });
    try {
      await api(markUrl(x), { method: 'POST', body: body(true) });
      toast('Готово: ' + x.fullName, 6000, { label: 'Вернуть', run: async () => { await api(markUrl(x), { method: 'POST', body: body(false) }); if (document.getElementById('mgToday')) renderToday(); } });
      // дело уходит плавно, потом список обновляется (без движения — сразу)
      b.closest('.mg-todo')?.classList.add('leaving');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise((r) => setTimeout(r, 200));
      renderToday();
    } catch (x2) { toast(x2.message); }
  };
  // идёт урок — минуты гостей растут: обновить раз в минуту, пока «Сегодня» открыто и вкладка на виду
  clearInterval(todayTimer);
  todayTimer = setInterval(() => { if (!document.getElementById('mgToday')) clearInterval(todayTimer); else if (!document.hidden) renderToday(); }, 60_000);
}

// ───────── Ученики: поиск
export async function renderPeople(query) {
  let data;
  try { data = await api('/api/manager/people'); } catch (e) { return fail(e); }
  const q0 = query?.get('q') || '';
  app.innerHTML = `<main class="tq-page mg-page">
    <section class="card mg-find"><label class="field"><span>Найти ученика</span>
      <input class="input" type="search" id="mgQ" value="${esc(q0)}" placeholder="Фамилия, имя или цифры телефона" autocomplete="off" autofocus></label>
      <div id="mgFound"></div></section>
  </main>`;
  const input = $('#mgQ'), out = $('#mgFound');
  const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е');
  const draw = () => {
    const q = input.value.trim();
    history.replaceState(null, '', '#/students' + (q ? '?q=' + encodeURIComponent(q) : ''));
    if (!q) { out.innerHTML = `<p class="note">Всего учеников: ${data.groups.reduce((n, g) => n + g.students.filter((s) => !s.archived).length, 0)}. Ищутся и ушедшие, и записанные на пробный.</p>`; return; }
    const found = findStudents(data.groups.map((g) => ({ ...g, students: g.students.map((s) => ({ ...s, archived: false, gone: s.archived })) })), q, 30);
    const digits = q.replace(/\D/g, '');
    const trials = data.trials.filter((t) => (digits.length >= 3 && digits.length === q.replace(/[\s+()-]/g, '').length ? t.phone.includes(digits) : q.split(/\s+/).every((w) => norm(t.fullName).split(' ').some((p) => p.startsWith(norm(w))))));
    out.innerHTML = found.length || trials.length
      ? `<div class="mg-list">${found.map(({ student: s, group: g }) => `<a class="mg-row mg-link" href="#/students/${esc(s.id)}"><span class="mg-who"><b>${esc(s.fullName)}</b><small>${esc(g.title)}${s.gone ? ' · ушёл' : ''}</small></span><span class="mg-go" aria-hidden="true">›</span></a>`).join('')}
        ${trials.map((t) => `<a class="mg-row mg-link" href="#/trials"><span class="mg-who"><b>${esc(t.fullName)}</b><small>пробный · ${esc(short(t.at))}, ${time(t.at)} · ${esc(t.group)} · ${esc(STATE[t.state][0].toLowerCase())}</small></span><span class="mg-go" aria-hidden="true">›</span></a>`).join('')}</div>`
      : '<p class="note">Никого не нашли. Проверьте букву или наберите цифры телефона.</p>';
  };
  input.addEventListener('input', draw);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = out.querySelector('a'); if (a) location.hash = a.getAttribute('href'); } });
  draw();
  input.focus();
}

// ───────── Ученики: карточка
const STATUS = { present: ['был', 'ok'], partial: ['был частично', 'mid'], excused: ['отпросился', ''], absent: ['не был', 'bad'] };
const age = (iso) => { if (!iso) return null; const b = new Date(iso), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const DAYS = ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

export async function renderCard(id) {
  let c;
  try { c = await api('/api/manager/students/' + encodeURIComponent(id)); } catch (e) { return fail(e); }
  const s = c.student, a = c.attendance, t = c.tests;
  const counted = a.present + a.partial + a.absent;
  const sched = c.group.schedule.map((x) => DAYS[x.d] + ' ' + x.t).join(', ');
  const summary = [
    `${s.fullName}, ${c.group.title}${c.group.teacher ? ' (преподаватель ' + c.group.teacher + ')' : ''}`,
    counted ? `Посещаемость: ${a.percent}% — был на ${a.present + a.partial} из ${counted} занятий${a.excused ? ', отпрашивался ' + a.excused : ''}` : 'Посещаемость: занятий ещё не было',
    t.total ? `Тесты после уроков: сдано ${t.passed} из ${t.total}${t.avg !== null ? ', средний результат ' + t.avg + '%' : ''}` : '',
    c.next ? `Следующее занятие: ${date(c.next.at)}, ${time(c.next.at)}${c.next.title ? ' — ' + c.next.title : ''}` : '',
  ].filter(Boolean).join('\n');
  app.innerHTML = `<main class="tq-page mg-page">
    <a class="mg-back" href="#/students">← Ученики</a>
    <section class="card mg-head">
      <h1>${esc(s.fullName)}</h1>
      <p>${esc(c.group.title)}${c.group.teacher ? ' · ' + esc(c.group.teacher) : ''} · ${s.mode === 'online' ? 'онлайн' : 'очно'}${sched ? ' · ' + esc(sched) : ''}${s.archived ? ' · <b class="mg-state bad">ушёл</b>' : ''}</p>
      <div class="mg-acts">${wa(s.phone, 'Ученику')}${wa(s.parentPhone, 'Родителю')}<button type="button" class="text-btn" id="mgCopy">Скопировать сводку</button></div>
    </section>
    <div class="mg-grid">
      <section class="card"><h2>Посещаемость</h2>
        ${counted ? `<p class="mg-big ${a.percent >= 80 ? 'ok' : a.percent >= 60 ? 'mid' : 'bad'}">${a.percent}%</p><p class="muted">был на ${a.present + a.partial} из ${counted} занятий${a.partial ? ` (частично ${a.partial})` : ''}${a.excused ? ` · отпрашивался ${a.excused}` : ''}${a.streak >= 2 ? ` · <b class="mg-state bad">пропустил ${a.streak} подряд</b>` : ''}</p>` : '<p class="note">Занятий ещё не было.</p>'}
        ${a.last.length ? `<div class="mg-last">${a.last.map((m) => `<div><span>${esc(short(m.at))}</span><span class="mg-l">${esc(m.name || '')}</span><span class="mg-state ${STATUS[m.status]?.[1] || ''}">${esc(STATUS[m.status]?.[0] || m.status)}${m.status === 'present' && m.late ? `, опоздал на ${m.lateMin} мин` : ''}${m.status === 'present' && m.place === 'online' ? ', онлайн' : ''}${m.reason ? ': ' + esc(m.reason) : ''}</span></div>`).join('')}</div>` : ''}
      </section>
      <section class="card"><h2>Учёба</h2>
        ${t.total ? `<p class="mg-big">${t.passed} <span class="muted">из ${t.total}</span></p><p class="muted">тестов после уроков сдано${t.avg !== null ? ` · средний результат ${t.avg}%` : ''}</p>` : '<p class="note">Тестов ещё не было.</p>'}
        ${c.attention.length ? `<p class="mg-warn">${esc(c.attention.join(' · '))}</p>` : ''}
        <h3>Следующее занятие</h3>
        <p>${c.next ? `${esc(date(c.next.at))}, ${time(c.next.at)}${c.next.title ? `<br><span class="muted">${esc(c.next.title)}</span>` : ''}` : '<span class="muted">не запланировано</span>'}</p>
      </section>
      <section class="card"><h2>Контакты</h2>
        <dl class="mg-dl">
          <dt>Телефон</dt><dd>${s.phone ? esc(formatPhone(s.phone)) : '<span class="muted">нет — анкета не заполнена</span>'}</dd>
          ${s.birthDate ? `<dt>Дата рождения</dt><dd>${esc(s.birthDate.split('-').reverse().join('.'))} · ${age(s.birthDate)} лет</dd>` : ''}
          <dt>Родитель</dt><dd>${s.parentName || s.parentPhone ? `${esc(s.parentName || '')} ${s.parentPhone ? esc(formatPhone(s.parentPhone)) : ''}` : '<span class="muted">нет</span>'}</dd>
          ${s.since ? `<dt>В группе с</dt><dd>${esc(short(s.since))}</dd>` : ''}
          ${c.trials.length ? `<dt>Пробный</dt><dd>${c.trials.map((x) => `${esc(short(x.at))} · ${esc(STATE[x.state][0].toLowerCase())}`).join('<br>')}</dd>` : ''}
        </dl>
      </section>
    </div>
    <p class="note mg-src">Данные на ${esc(new Date(c.updatedAt).toLocaleString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}. Посещаемость считается сама: по трансляции урока и отметке ученика с телефона; короткие проверочные трансляции не считаются.</p>
  </main>`;
  $('#mgCopy').onclick = async () => { try { await navigator.clipboard.writeText(summary); toast('Сводка скопирована — вставьте в WhatsApp'); } catch { toast('Не удалось скопировать'); } };
}
