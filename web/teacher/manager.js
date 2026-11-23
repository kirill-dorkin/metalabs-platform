// Кабинет менеджера (23.11, Кирилл: «менеджер легко записывает человека буквально на завтра, находит любого ученика
// и даёт по нему надёжные данные; ничего лишнего»). 24.11 пересобран по исследованиям (docs/UX.md §5ш) из тех же блоков,
// что кабинет преподавателя: тёмный «Сейчас», белые блоки со списком, плашки состояний, переключатель. Три раздела:
//   #/              «Сегодня»: «Сейчас» (что с пробными в эту минуту, «Записать на пробный», ссылка для записи),
//                   «Дела» по видам (кнопка WhatsApp с готовым текстом и «Готово»), «Пробные сегодня» по урокам. Обновляется раз в минуту.
//   #/trials        «Пробные»: записать (имя, телефон, день → время); записи по урокам, переключатель
//                   «Записаны · Были · Не пришли · Без записи · Отменены». Руководитель и владелец видят то же.
//   #/students      «Ученики»: все ученики по группам, поиск по фамилии, имени, телефону или группе; #/students/<id> — карточка:
//                   контакты, посещаемость, учёба, следующее занятие, «Скопировать сводку» для родителя.
// Общее для всех списков: человек — под своим уроком (время, группа и урок — один раз); состояние — плашкой (цвет и слово);
// телефон — ссылкой; частое действие — кнопкой в строке, редкое («Перенести», «Отменить») — за «Изменить».
import { $, api, esc, toast } from '/app/core.js';
import { findStudents } from '/app/find-student.js';
import { formatPhone } from '/app/validate.js';

const app = $('#app');
const TZ = 'Asia/Bishkek';
const MIN = 60_000, DAY = 864e5, PAIR = 90 * MIN; // пара — 90 минут
const fail = (e) => { app.innerHTML = `<main class="tq-page mg-page"><div class="callout red">${esc(e.message)}</div></main>`; };
const dayKey = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: TZ }); // 2026-11-24
const time = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const date = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const short = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long' });
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const NEAR = ['Вчера', 'Сегодня', 'Завтра'];
const dayWord = (t, now) => NEAR[[dayKey(now - DAY), dayKey(now), dayKey(now + DAY)].indexOf(dayKey(t))] || cap(new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, weekday: 'long' }));
// «Завтра, 19:00» · «Четверг, 26 ноября, 19:00»: у ближних дней число не нужно
const dayLabel = (t, now) => (NEAR.includes(dayWord(t, now)) ? dayWord(t, now) : dayWord(t, now) + ', ' + short(t));
const whenText = (t, now) => dayLabel(t, now) + ', ' + time(t);
const firstName = (full) => String(full).split(' ')[1] || String(full).split(' ')[0];
const lessonShort = (title) => String(title || '').split('. ')[0]; // «JavaScript #14. DOM: поиск элементов» → «JavaScript #14»
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const WA_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.5z"/></svg>';
const wa = (phone, label, text, attrs = '') => (phone ? `<a class="wa-btn"${attrs} href="https://wa.me/${esc(phone)}${text ? '?text=' + encodeURIComponent(text) : ''}" target="_blank" rel="noopener">${WA_ICON}<span>${esc(label)}</span></a>` : '');
// телефон — ссылкой: с телефона звонок в одно касание; номера нет — что оставил гость (место в строке остаётся, колонки не съезжают)
const tel = (phone, none = '') => (phone ? `<a class="mg-tel" href="tel:+${esc(phone)}">${esc(formatPhone(phone))}</a>` : `<span class="mg-tel">${esc(none)}</span>`);
const pill = (text, cls) => `<span class="pill${cls ? ' ' + cls : ''}">${esc(text)}</span>`;
const NB = ' '; // неразрывный пробел: «86 мин», «в 20:30» не рвутся между строками

// ───────── тексты сообщений (уходят людям в WhatsApp)
const QR_HINT = 'На уроке отсканируйте телефоном QR «Для гостей» на экране: урок откроется у вас на телефоне.';
const hello = (t) => `Здравствуйте, ${firstName(t.fullName)}! Это MetaLabs. `;
const invite = (t) => `Здравствуйте, ${firstName(t.fullName)}! Вы записаны на пробный урок MetaLabs: ${date(t.at)}, в ${time(t.at)}. ` + QR_HINT;
// дела: заголовок вида — почему человек в списке; кнопка говорит, что уйдёт в WhatsApp
const TODO = {
  confirm: { title: 'Записались сами по ссылке', btn: 'Подтвердить', text: (t) => hello(t) + `Вы записались на пробный урок: ${date(t.at)}, в ${time(t.at)}. ` + QR_HINT },
  walkin: { title: 'Пришли посмотреть без записи', btn: 'Написать', text: (t) => hello(t) + `Вы были у нас на уроке ${short(t.at)}. Как вам урок? Остались вопросы?` },
  after: { title: 'Были на пробном', btn: 'Спросить, как прошло', text: (t) => hello(t) + `Спасибо, что пришли на пробный урок ${short(t.at)}. Как вам урок? Остались вопросы?` },
  missed: { title: 'Не пришли на пробный', btn: 'Предложить другое время', text: (t) => hello(t) + `Не получилось прийти на пробный урок ${short(t.at)}? Можем записать на другое время. Когда вам удобно?` },
  remind: { title: 'Напомнить о пробном', btn: 'Напомнить', text: (t, now) => hello(t) + `Напоминаем: ${dayKey(t.at) === dayKey(now) ? 'сегодня' : 'завтра'}, ${short(t.at)}, в ${time(t.at)} пробный урок. ` + QR_HINT },
};
const MARK = { confirm: 'confirm', remind: 'remind', after: 'follow', missed: 'follow' };
const markUrl = (x) => (x.kind === 'walkin' ? `/api/manager/guests/${encodeURIComponent(x.id)}/mark` : `/api/manager/trials/${encodeURIComponent(x.id)}/mark`);

// ───────── ссылка для записи: человек записывается сам
const trialLink = () => location.origin + '/trial/';
const linkText = () => 'Запишитесь на пробный урок MetaLabs: выберите удобное время по ссылке ' + trialLink();
const share = (lead) => `<div class="mg-share"><span class="mg-share-t">${lead}</span><div class="mg-share-row"><code translate="no">${esc(trialLink().replace(/^https?:\/\//, ''))}</code>
  <button type="button" class="btn" data-copy-link>Скопировать</button><a class="wa-btn" href="https://wa.me/?text=${encodeURIComponent(linkText())}" target="_blank" rel="noopener">${WA_ICON}<span>Отправить в WhatsApp</span></a></div></div>`;
async function copyLink() {
  try { await navigator.clipboard.writeText(linkText()); toast('Ссылка скопирована вместе с текстом: вставьте в сообщение'); } catch { toast('Не удалось скопировать: ' + trialLink()); }
}

// ───────── человек в списке
const isWalk = (x) => x.type === 'walkin' || x.kind === 'walkin' || !!x.walk; // пришёл без записи: время прихода и ухода — в самой строке
// состояние: плашка (цвет и слово) и уточнение под именем; только вошёл — без «0 мин»
function stateOf(x, now) {
  const v = isWalk(x) ? x : x.visit;
  const where = v && v.place === 'online' ? ', онлайн' : '';
  if (x.state === 'cancelled') return ['Отменён', '', ''];
  if (v) return v.live ? ['На уроке' + (v.minutes ? ` · ${v.minutes}${NB}мин` : ''), 'green live', 'с' + NB + time(v.from) + where] : [`Был · ${v.minutes}${NB}мин`, 'green', `${time(v.from)}–${time(v.to)}${where}`];
  if (x.state === 'missed') return ['Не пришёл', 'red', ''];
  return now >= x.at ? ['Ещё не пришёл', 'orange', ''] : ['Ждём', '', ''];
}
// строка: имя и уточнение · телефон · плашка · действия. Без acts — коротко, для «Сегодня»: только имя, приход и состояние
function personRow(x, now, acts) {
  const [text, cls, sub] = stateOf(x, now), walk = isWalk(x), full = acts !== undefined;
  const line = [walk ? 'без записи' : '', full && x.self ? 'записался сам по ссылке' : '', sub].filter(Boolean).join(' · ');
  return `<div class="mg-row${x.state === 'cancelled' ? ' off' : ''}${walk || x.visit ? ' here' : ''}"${walk ? '' : ` id="t-${esc(x.id)}"`}>
    <span class="mg-who"><b>${esc(x.fullName)}</b>${line ? `<small>${esc(line)}</small>` : ''}${full && x.note ? `<small class="mg-note">${esc(x.note)}</small>` : ''}</span>
    ${tel(x.phone, walk ? x.contact || 'без телефона' : '')}${pill(text, cls)}${full ? `<span class="mg-act">${acts}</span>` : ''}
  </div>`;
}
// люди — под своим уроком: время, группа, урок и преподаватель один раз, а не в каждой строке
function byLesson(list) {
  const out = [];
  for (const x of list) {
    let b = out.find((y) => y.groupId === x.groupId && Math.abs(y.at - x.at) < 2 * 60 * MIN);
    if (!b) out.push(b = { groupId: x.groupId, at: x.at, group: x.group, title: x.title, teacher: null, sched: !isWalk(x), people: [] });
    else if (!b.sched && !isWalk(x)) { b.at = x.at; b.sched = true; } // время урока — по записи; у гостя без записи — когда началась трансляция
    b.teacher ||= x.teacher || null;
    b.people.push(x);
  }
  return out;
}
function lessonBlock(b, now, { day = false, past = false, row }) {
  const st = now >= b.at && now < b.at + PAIR ? `идёт до${NB}${time(b.at + PAIR)}` : past && now >= b.at ? 'прошёл' : '';
  return `<div class="mg-lesson"><div class="mg-lesson-h"><time>${day ? esc(dayLabel(b.at, now)) + ', ' : ''}${time(b.at)}</time><b>${esc(b.group)}</b><span>${esc([lessonShort(b.title), b.teacher].filter(Boolean).join(' · '))}</span>${st ? `<i${st === 'прошёл' ? '' : ' class="live"'}>${st}</i>` : ''}</div>
    ${b.people.map(row).join('')}</div>`;
}

// ───────── выбор занятия: сначала день, под ним — время этого дня (меньше вариантов сразу; так же устроена ссылка /trial/)
function picker(slots, now, { day, chosen = '' } = {}) {
  if (!slots.length) return '<p class="mg-none">На неделю вперёд занятий нет: у групп не задано расписание. Его задаёт руководитель на странице группы.</p>';
  const days = [...new Set(slots.map((s) => dayKey(s.at)))], picked = chosen && dayKey(Number(chosen.split('|')[1]));
  const cur = days.includes(day) ? day : days.includes(picked) ? picked : days[0];
  return `<div class="mg-days" role="group" aria-label="День">${days.map((k) => { const t = slots.find((s) => dayKey(s.at) === k).at;
    return `<button type="button" class="mg-daybtn${k === cur ? ' on' : ''}" data-day="${k}" aria-pressed="${k === cur}"><b>${esc(dayWord(t, now))}</b><span>${esc(short(t))}</span></button>`; }).join('')}</div>
    <div class="mg-slots">${slots.filter((s) => dayKey(s.at) === cur).map((s) => { const key = s.groupId + '|' + s.at, on = chosen === key;
    return `<button type="button" class="mg-slot${on ? ' on' : ''}" data-slot="${esc(key)}" aria-pressed="${on}"><time>${time(s.at)}</time>
      <span class="mg-what"><b>${esc(s.group)}</b><small>${esc([s.title, s.teacher].filter(Boolean).join(' · '))}</small></span>${s.booked ? `<span class="mg-n">записано ${s.booked}</span>` : ''}</button>`; }).join('')}</div>`;
}

// ───────── Пробные
const FILTERS = [
  ['wait', 'Записаны', 'Пока никого. Запишите человека или отправьте ему ссылку: записанные появятся здесь, а «На уроке» встанет само, когда человек отсканирует QR «Для гостей».'],
  ['came', 'Были', 'За две недели на пробном никого не было.'],
  ['missed', 'Не пришли', 'За две недели все записанные пришли.'],
  ['walk', 'Без записи', 'Без записи никто не приходил. Гость на уроке сканирует QR «Для гостей» и появляется здесь сам.'],
  ['off', 'Отменены', 'Отменённых записей нет.'],
];
// сидит на уроке — ещё в «Записаны»: урок не кончился
const bucket = (t) => (t.walk ? 'walk' : t.state === 'cancelled' ? 'off' : t.state === 'missed' ? 'missed' : t.state === 'came' && !t.visit.live ? 'came' : 'wait');
const flashCard = (t, now) => `<section class="card mg-done" role="status"><div><b>Записан: ${esc(t.fullName)}</b><span>${esc(whenText(t.at, now))} · ${esc(t.group)}</span></div>${wa(t.phone, 'Отправить приглашение', invite(t))}</section>`;

export async function renderTrials(query) {
  let slots, data;
  const load = async () => { [slots, data] = await Promise.all([api('/api/manager/slots'), api('/api/manager/trials')]); };
  try { await load(); } catch (e) { return fail(e); }
  let f = FILTERS.some(([k]) => k === query?.get('f')) ? query.get('f') : 'wait';
  let chosen = '';
  const edit = (t) => `<button type="button" class="text-btn" data-edit="${esc(t.id)}" aria-expanded="false">Изменить</button>`;
  const acts = (t) => {
    const b = bucket(t);
    if (b === 'walk') return wa(t.phone, 'Написать', TODO.walkin.text(t));
    if (b === 'off') return wa(t.phone, 'Написать') + `<button type="button" class="text-btn" data-restore="${esc(t.id)}">Вернуть</button>`;
    if (b === 'came') return wa(t.phone, 'Написать', TODO.after.text(t));
    if (b === 'missed') return wa(t.phone, 'Написать', TODO.missed.text(t)) + edit(t);
    return t.state === 'came' ? wa(t.phone, 'Написать') : wa(t.phone, 'Напомнить', invite(t)) + edit(t); // сидит на уроке — менять нечего
  };
  const list = () => {
    const now = data.now, all = [...data.trials, ...data.walkIns.map((w) => ({ ...w, walk: true, fullName: w.name }))];
    const rows = all.filter((t) => bucket(t) === f).sort((a, b) => (f === 'wait' ? a.at - b.at : b.at - a.at)); // ждём — ближайшие сверху; прошедшее — свежее сверху
    return `<div class="st-filters"><div class="seg" role="group" aria-label="Какие записи показать">${FILTERS.map(([k, label]) => `<a class="seg-i${k === f ? ' on' : ''}" href="#/trials${k === 'wait' ? '' : '?f=' + k}" data-f="${k}"${k === f ? ' aria-current="true"' : ''}>${label} <span>${all.filter((t) => bucket(t) === k).length}</span></a>`).join('')}</div></div>
      <section class="pairs-card" id="mgList">${rows.length ? byLesson(rows).map((b) => lessonBlock(b, now, { day: true, row: (t) => personRow(t, now, acts(t)) })).join('') : `<p class="mg-none">${FILTERS.find(([k]) => k === f)[2]}</p>`}</section>`;
  };
  app.innerHTML = `<main class="tq-page mg-page st-page" id="mgTrials">
    <div id="mgFlash"></div>
    <form class="card mg-form" id="trialForm" novalidate>
      <div class="mg-h"><h2>Записать на пробный урок</h2></div>
      <div class="mg-fields">
        <label class="field"><span>Фамилия и имя</span><input class="input" name="fullName" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next" placeholder="Сыдыков Айбек" required></label>
        <label class="field"><span>Телефон (WhatsApp)</span><input class="input" name="phone" type="tel" inputmode="tel" autocomplete="off" spellcheck="false" enterkeyhint="next" placeholder="0700 123 456" required></label>
      </div>
      <div class="field"><span id="whenLbl">Когда</span><div id="slotPick" data-picker role="group" aria-labelledby="whenLbl">${picker(slots, data.now)}</div></div>
      <div class="mg-fields mg-send">
        <label class="field"><span>Заметка, по желанию</span><input class="input" name="note" autocomplete="off" enterkeyhint="done" placeholder="возраст, откуда узнал, что интересно"></label>
        <button type="submit" class="btn main">Записать</button>
      </div>
      <span class="mg-err" id="trialErr" role="alert" hidden></span>
      ${share('Или отправьте ссылку: человек выберет время сам')}
    </form>
    <div class="mg-body" id="mgBody">${list()}</div>
  </main>`;

  const form = $('#trialForm'), err = $('#trialErr'), body = $('#mgBody'), pick = $('#slotPick');
  const redraw = () => { body.innerHTML = list(); };
  const reload = async () => { await load(); if (!body.isConnected) return; redraw(); pick.innerHTML = picker(slots, data.now, { day: pick.dataset.cur, chosen }); };
  // ошибка — у своего поля (и поле в фокусе): где ошибка, там и подсказка
  const showErr = (text, field) => {
    err.textContent = text; err.hidden = false;
    form.querySelectorAll('.input').forEach((i) => i.classList.toggle('invalid', i.name === field));
    (field === 'slot' ? pick : form[field]?.closest('.field') || form.querySelector('.mg-send')).after(err);
    (field === 'slot' ? pick.querySelector('.mg-daybtn.on') : form[field])?.focus(); // с клавиатуры — сразу туда, где исправлять
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!chosen) return showErr('Выберите занятие: нажмите на время.', 'slot');
    const [groupId, at] = chosen.split('|'), btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Записываю…';
    try {
      const t = await api('/api/manager/trials', { method: 'POST', body: { fullName: form.fullName.value, phone: form.phone.value, note: form.note.value, groupId, at: Number(at) } });
      form.reset(); chosen = ''; err.hidden = true; f = 'wait';
      form.querySelectorAll('.invalid').forEach((i) => i.classList.remove('invalid'));
      $('#mgFlash').innerHTML = flashCard(t, data.now);
      await reload();
      window.scrollTo(0, 0);
    } catch (x) { showErr(x.message, x.field); }
    btn.disabled = false; btn.textContent = 'Записать';
  };

  app.onclick = async (e) => {
    if (e.target.closest('[data-copy-link]')) return copyLink();
    const seg = e.target.closest('[data-f]');
    if (seg) { // переключатель — без перезагрузки страницы: набранное в форме остаётся; выбор виден в адресе
      e.preventDefault();
      f = seg.dataset.f; history.replaceState(null, '', seg.getAttribute('href')); redraw();
      body.querySelector('.seg-i.on')?.focus(); // список перерисован — фокус остаётся на выбранном, с клавиатуры можно идти дальше
      return;
    }
    const day = e.target.closest('[data-day]');
    if (day) {
      const p = day.closest('[data-picker]');
      p.dataset.cur = day.dataset.day; // выбранный день — у блока выбора (не data-day: так помечены кнопки дней, а занятия лежат внутри блока)
      p.innerHTML = picker(slots, data.now, { day: p.dataset.cur, chosen: p === pick ? chosen : '' });
      p.querySelector('.mg-daybtn.on')?.focus();
      return;
    }
    const slot = e.target.closest('[data-slot]');
    if (slot) {
      const p = slot.closest('[data-picker]'), [groupId, at] = slot.dataset.slot.split('|');
      if (p.dataset.move) { // перенос: занятие выбирается тем же способом, что при записи
        const id = p.dataset.move, old = data.trials.find((t) => t.id === id);
        const move = (g, a) => api(`/api/manager/trials/${id}/move`, { method: 'POST', body: { groupId: g, at: a } });
        try {
          await move(groupId, Number(at));
          // куда перенесли — словами; «Вернуть» — на случай нажатия не туда, пока прежнее занятие ещё впереди (на прошедшее записать нельзя)
          toast('Перенесено: ' + whenText(Number(at), data.now), 6000, old && old.at > data.now ? { label: 'Вернуть', run: () => move(old.groupId, old.at).then(reload, (x) => toast(x.message)) } : undefined);
          await reload();
        } catch (x) { toast(x.message); }
        return;
      }
      chosen = slot.dataset.slot; err.hidden = true;
      p.innerHTML = picker(slots, data.now, { day: p.dataset.cur, chosen });
      p.querySelector('.mg-slot.on')?.focus();
      return;
    }
    const ed = e.target.closest('[data-edit]');
    if (ed) { // «Изменить» — под строкой: перенести на другое занятие или отменить; открыто одно
      const id = ed.dataset.edit, was = document.getElementById('edit-' + id);
      body.querySelectorAll('.mg-edit').forEach((x) => x.remove());
      body.querySelectorAll('[data-edit]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
      if (was) return;
      ed.setAttribute('aria-expanded', 'true');
      ed.closest('.mg-row').insertAdjacentHTML('afterend', `<div class="mg-edit" id="edit-${esc(id)}"><div class="mg-edit-h"><b>Перенести на другое занятие</b><button type="button" class="text-btn mg-danger" data-cancel="${esc(id)}">Отменить запись</button></div><div data-picker data-move="${esc(id)}">${picker(slots, data.now)}</div></div>`);
      return;
    }
    const b = e.target.closest('[data-cancel], [data-restore]');
    if (!b) return;
    const id = b.dataset.cancel || b.dataset.restore, set = (on) => api(`/api/manager/trials/${id}/cancel`, { method: 'POST', body: { on } });
    try {
      await set(!!b.dataset.cancel);
      if (b.dataset.cancel) toast('Запись отменена', 6000, { label: 'Вернуть', run: async () => { await set(false); reload(); } });
      await reload();
    } catch (x) { toast(x.message); }
  };
  if (matchMedia('(pointer: fine)').matches) form.fullName.focus({ preventScroll: true }); // с клавиатурой — сразу печатать; на телефоне клавиатура закрыла бы список
}

// ───────── Сегодня
function todoRow(x, i, now) {
  const k = TODO[x.kind], v = x.kind === 'walkin' ? x : x.kind === 'after' ? x.visit : null;
  const ctx = [whenText(x.at, now) + (v ? ` · был ${v.minutes}${NB}мин` : ''), x.group, lessonShort(x.title)].filter(Boolean).join(' · ');
  return `<div class="mg-row mg-todo" data-i="${i}">
    <span class="mg-who"><b>${esc(x.fullName)}</b><small>${esc(ctx)}</small>${tel(x.phone, x.contact || 'без телефона')}</span>
    <span class="mg-act">${wa(x.phone, k.btn, k.text(x, now), ` data-done="${i}"`)}<button type="button" class="text-btn" data-done="${i}">Готово</button></span>
  </div>`;
}
// «Сейчас» — одной фразой, что с пробными в эту минуту: кто на уроке, кого ждём, как прошёл день
function nowLine(today, now) {
  const live = today.filter((x) => (isWalk(x) ? x : x.visit || {}).live);
  const late = today.filter((x) => x.state === 'wait' && now >= x.at), next = today.filter((x) => x.state === 'wait' && now < x.at);
  if (live.length) return ['● Идёт урок', `Сейчас на уроке ${live.length} ${plural(live.length, 'гость', 'гостя', 'гостей')}`,
    byLesson(live).map((b) => `${b.group}, урок до${NB}${time(b.at + PAIR)}`).join(' · ') + (late.length ? ` · ещё ждём: ${late.length}` : '')];
  if (next.length) { const same = next.filter((x) => x.at === next[0].at);
    return ['', `Следующий пробный в${NB}${time(next[0].at)}`, `${same[0].fullName}${same.length > 1 ? ' и ещё ' + (same.length - 1) : ''} · ${same[0].group}`]; }
  if (today.length) { const came = today.filter((x) => isWalk(x) || x.visit).length, missed = today.length - came;
    return ['', 'Пробные на сегодня прошли', `Были на уроке: ${came}` + (missed ? ` · не пришли: ${missed}` : '')]; }
  return ['', 'Сегодня пробных нет', 'Запишите человека сами или отправьте ему ссылку: он выберет время.'];
}

let todayTimer = null;
export async function renderToday() {
  let d;
  try { d = await api('/api/manager/today'); } catch (e) { return fail(e); }
  const now = d.now, [tag, title, sub] = nowLine(d.today, now);
  dispatchEvent(new CustomEvent('todo-count', { detail: d.todo.length })); // число дел у «Сегодня» в меню — без второго запроса
  const groups = []; // дела — по видам, в порядке срочности с сервера
  d.todo.forEach((x, i) => { const g = groups.at(-1); if (g && g.kind === x.kind) g.rows.push([x, i]); else groups.push({ kind: x.kind, rows: [[x, i]] }); });
  app.innerHTML = `<main class="tq-page mg-page" id="mgToday">
    <div class="mg-main">
      <div class="hero mg-hero"><section class="now" id="mgNow"><div class="now-text">${tag ? `<small>${tag}</small>` : ''}<h2>${esc(title)}</h2><p>${esc(sub)}</p><a class="btn main" href="#/trials">Записать на пробный</a></div>
        ${share('Или отправьте ссылку: человек выберет время сам')}</section></div>
      <section class="pairs-card" id="mgTodo"><div class="mg-h"><h2>Дела${d.todo.length ? ' · ' + d.todo.length : ''}</h2></div>
        ${groups.length ? groups.map((g) => `<div class="mg-group"><h3>${TODO[g.kind].title} · ${g.rows.length}</h3>${g.rows.map(([x, i]) => todoRow(x, i, now)).join('')}</div>`).join('')
    : '<p class="mg-none">Дел нет. Новые записи по ссылке, гости с урока и кому напомнить появятся здесь сами.</p>'}</section>
    </div>
    <section class="pairs-card" id="mgDay"><div class="mg-h"><h2>Пробные сегодня${d.today.length ? ' · ' + d.today.length : ''}</h2></div>
      ${d.today.length ? byLesson(d.today).map((b) => lessonBlock(b, now, { past: true, row: (x) => personRow(x, now) })).join('')
    : '<p class="mg-none">Сегодня никто не записан и гостей не было. Гость на уроке отсканирует QR «Для гостей» и появится здесь сам: когда пришёл и сколько был.</p>'}</section>
  </main>`;
  app.onclick = async (e) => {
    if (e.target.closest('[data-copy-link]')) return copyLink();
    const b = e.target.closest('[data-done]');
    if (!b) return;
    const x = d.todo[Number(b.dataset.done)], row = b.closest('.mg-todo');
    const body = (on) => (x.kind === 'walkin' ? { on } : { kind: MARK[x.kind], on });
    row.classList.add('leaving'); // отклик сразу, не дожидаясь сервера; не вышло — строка возвращается
    try {
      await api(markUrl(x), { method: 'POST', body: body(true) });
      toast('Готово: ' + x.fullName, 6000, { label: 'Вернуть', run: async () => { await api(markUrl(x), { method: 'POST', body: body(false) }); if (document.getElementById('mgToday')) renderToday(); } });
      if (document.getElementById('mgToday')) renderToday();
    } catch (x2) { row.classList.remove('leaving'); toast(x2.message); }
  };
  // идёт урок — минуты гостей растут: обновить раз в минуту, пока «Сегодня» открыто и вкладка на виду
  clearInterval(todayTimer);
  todayTimer = setInterval(() => { if (!document.getElementById('mgToday')) clearInterval(todayTimer); else if (!document.hidden) renderToday(); }, 60_000);
}

// ───────── Ученики: все по группам и поиск
export async function renderPeople(query) {
  let data;
  try { data = await api('/api/manager/people'); } catch (e) { return fail(e); }
  const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е');
  const coll = (a, b) => a.localeCompare(b, 'ru', { numeric: true });
  const groups = data.groups.filter((g) => !g.archived).sort((a, b) => coll(a.title, b.title));
  // строка ученика: вся ведёт в карточку; WhatsApp — сразу из списка
  const row = (s, sub) => `<div class="mg-row"><span class="mg-who"><a class="mg-name" href="#/students/${esc(s.id)}">${esc(s.fullName)}</a>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
    ${tel(s.phone, 'нет телефона')}<span class="mg-act">${wa(s.phone, 'Ученику')}${wa(s.parentPhone, 'Родителю')}</span></div>`;
  app.innerHTML = `<main class="tq-page mg-page" id="mgPeople">
    <label class="mg-search"><input class="input" type="search" id="mgQ" value="${esc(query?.get('q') || '')}" placeholder="Фамилия, имя, телефон или группа" aria-label="Найти ученика: фамилия, имя, цифры телефона или группа" autocomplete="off" spellcheck="false">
      <small>Ищутся и ушедшие ученики, и записанные на пробный.</small></label>
    <section class="pairs-card" id="mgFound"></section>
  </main>`;
  const input = $('#mgQ'), out = $('#mgFound');
  const draw = () => {
    const q = input.value.trim();
    history.replaceState(null, '', '#/students' + (q ? '?q=' + encodeURIComponent(q) : ''));
    out.classList.toggle('mg-browse', !q);
    if (!q) { // без запроса — все ученики по группам: можно и пролистать, и найти глазами
      out.innerHTML = groups.map((g) => { const list = g.students.filter((s) => !s.archived).sort((a, b) => coll(a.fullName, b.fullName));
        return list.length ? `<div class="mg-lesson"><div class="mg-lesson-h"><b>${esc(g.title)}</b><span>${list.length} ${plural(list.length, 'ученик', 'ученика', 'учеников')}</span></div>${list.map((s) => row(s)).join('')}</div>` : ''; }).join('')
        || '<p class="mg-none">Учеников пока нет. Они появятся, когда руководитель заведёт группы.</p>';
      return;
    }
    const all = data.groups.map((g) => ({ ...g, students: g.students.map((s) => ({ ...s, archived: false, gone: s.archived })) }));
    const hit = new Map(findStudents(all, q, 50).map((x) => [x.student.id, x]));
    for (const g of all) if (norm(g.title).includes(norm(q))) for (const s of g.students) if (!s.gone && !hit.has(s.id)) hit.set(s.id, { student: s, group: g }); // «16» → вся 16 группа
    const digits = q.replace(/\D/g, '');
    const trials = data.trials.filter((t) => (digits.length >= 3 && digits.length === q.replace(/[\s+()-]/g, '').length ? t.phone.includes(digits) : q.split(/\s+/).every((w) => norm(t.fullName).split(' ').some((p) => p.startsWith(norm(w))))));
    out.innerHTML = hit.size || trials.length
      ? [...hit.values()].map(({ student: s, group: g }) => row(s, g.title + (s.gone ? ' · ушёл' : ''))).join('')
        + trials.map((t) => `<div class="mg-row"><span class="mg-who"><a class="mg-name" href="#/trials">${esc(t.fullName)}</a><small>пробный · ${esc(whenText(t.at, Date.now()))} · ${esc(t.group)}</small></span>${tel(t.phone)}<span class="mg-act">${wa(t.phone, 'Написать')}</span></div>`).join('')
      : '<p class="mg-none">Никого не нашли. Проверьте букву или наберите цифры телефона.</p>';
  };
  input.addEventListener('input', draw);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = out.querySelector('a.mg-name'); if (a) location.hash = a.getAttribute('href'); } });
  draw();
  if (matchMedia('(pointer: fine)').matches) input.focus();
}

// ───────── Ученики: карточка
const STATUS = { present: ['был', 'green'], partial: ['был частично', 'orange'], excused: ['отпросился', ''], absent: ['не был', 'red'] };
const TRIAL = { wait: 'ждём', came: 'пришёл', missed: 'не пришёл', cancelled: 'отменён' };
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
    counted ? `Посещаемость: ${a.percent}%, был на ${a.present + a.partial} из ${counted} занятий${a.excused ? ', отпрашивался ' + a.excused : ''}` : 'Посещаемость: занятий ещё не было',
    t.total ? `Тесты после уроков: сдано ${t.passed} из ${t.total}${t.avg !== null ? ', средний результат ' + t.avg + '%' : ''}` : '',
    c.next ? `Следующее занятие: ${date(c.next.at)}, ${time(c.next.at)}${c.next.title ? ', ' + c.next.title : ''}` : '',
  ].filter(Boolean).join('\n');
  const more = (m) => [m.status === 'present' && m.late ? `опоздал на ${m.lateMin} мин` : '', m.status === 'present' && m.place === 'online' ? 'онлайн' : '', m.reason || ''].filter(Boolean).join(', ');
  app.innerHTML = `<main class="tq-page mg-page" id="mgCard">
    <a class="mg-back" href="#/students">← Ученики</a>
    <header class="mg-head">
      <h1 class="title">${esc(s.fullName)}</h1>
      <p>${esc(c.group.title)}${c.group.teacher ? ' · ' + esc(c.group.teacher) : ''} · ${s.mode === 'online' ? 'онлайн' : 'очно'}${sched ? ' · ' + esc(sched) : ''}${s.archived ? ' ' + pill('ушёл', 'red') : ''}</p>
      <div class="mg-acts">${wa(s.phone, 'Ученику')}${wa(s.parentPhone, 'Родителю')}<button type="button" class="btn" id="mgCopy">Скопировать сводку</button></div>
    </header>
    <div class="mg-grid">
      <section class="card"><h2>Посещаемость</h2>
        ${counted ? `<p class="mg-big ${a.percent >= 80 ? 'ok' : a.percent >= 60 ? 'mid' : 'bad'}">${a.percent}%</p><p class="muted">был на ${a.present + a.partial} из ${counted} занятий${a.partial ? ` (частично ${a.partial})` : ''}${a.excused ? ` · отпрашивался ${a.excused}` : ''}</p>${a.streak >= 2 ? `<p class="mg-warn">${pill(`пропустил ${a.streak} подряд`, 'red')}</p>` : ''}` : '<p class="muted">Занятий ещё не было.</p>'}
        ${a.last.length ? `<div class="mg-last">${a.last.map((m) => `<div><time>${esc(short(m.at))}</time><span>${esc(lessonShort(m.name))}${more(m) ? `<small>${esc(more(m))}</small>` : ''}</span>${pill(STATUS[m.status]?.[0] || m.status, STATUS[m.status]?.[1])}</div>`).join('')}</div>` : ''}
      </section>
      <section class="card"><h2>Учёба</h2>
        ${t.total ? `<p class="mg-big">${t.passed} из ${t.total}</p><p class="muted">тестов после уроков сдано${t.avg !== null ? ` · средний результат ${t.avg}%` : ''}</p>` : '<p class="muted">Тестов ещё не было.</p>'}
        ${c.attention.length ? `<p class="mg-warn">${esc(c.attention.join(' · '))}</p>` : ''}
        <h3>Следующее занятие</h3>
        <p>${c.next ? `${esc(cap(date(c.next.at)))}, ${time(c.next.at)}${c.next.title ? `<br><span class="muted">${esc(c.next.title)}</span>` : ''}` : '<span class="muted">не запланировано</span>'}</p>
      </section>
      <section class="card"><h2>Контакты</h2>
        <dl class="mg-dl">
          <dt>Телефон</dt><dd>${s.phone ? tel(s.phone) : '<span class="muted">нет: анкета не заполнена</span>'}</dd>
          ${s.birthDate ? `<dt>Дата рождения</dt><dd>${esc(new Date(s.birthDate).toLocaleDateString('ru-RU', { timeZone: 'UTC' }))} · ${age(s.birthDate)} ${plural(age(s.birthDate), 'год', 'года', 'лет')}</dd>` : ''}
          <dt>Родитель</dt><dd>${s.parentName || s.parentPhone ? `${esc(s.parentName || '')} ${s.parentPhone ? tel(s.parentPhone) : ''}` : '<span class="muted">нет</span>'}</dd>
          ${s.since ? `<dt>В группе с</dt><dd>${esc(short(s.since))}</dd>` : ''}
          ${c.trials.length ? `<dt>Пробный</dt><dd>${c.trials.map((x) => `${esc(short(x.at))} · ${TRIAL[x.state]}`).join('<br>')}</dd>` : ''}
        </dl>
      </section>
    </div>
    <p class="mg-src">Данные на ${esc(new Date(c.updatedAt).toLocaleString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}. Посещаемость считается сама: по трансляции урока и отметке ученика с телефона; короткие проверочные трансляции не считаются.</p>
  </main>`;
  $('#mgCopy').onclick = async () => { try { await navigator.clipboard.writeText(summary); toast('Сводка скопирована: вставьте в WhatsApp'); } catch { toast('Не удалось скопировать'); } };
}
