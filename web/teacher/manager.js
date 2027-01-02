// Кабинет менеджера (23.11, Кирилл: «менеджер находит любого ученика и даёт по нему надёжные данные; ничего лишнего»). 24.11 собран
// по исследованиям (docs/UX.md §5ш) из тех же блоков, что кабинет преподавателя. 28.11 записи на пробный здесь больше нет: людей
// записывает CRM (Кирилл: «"Записать на пробный урок" ненужная функция»); «Пробный урок» — кто пришёл на показы (web/teacher/trial.js).
//   #/students      «Ученики»: один список, метки групп, «Расширенные настройки»; ищет общее поле верхней панели (web/app/student-find.js);
//                   #/students/<id> — карточка:
//                   контакты, посещаемость, учёба, следующее занятие, «Скопировать сводку» для родителя.
// Общее для списков: телефон — ссылкой; WhatsApp — кнопкой в строке.
import { $, api, esc, toast, confirmDialog } from '/app/core.js';
import { findStudents, filterStudents, plain } from '/app/find-student.js';
import { formatPhone, LEAVE, FREEZE, checkFreeze, MOVE, BACK, RESTUDY, SYSTEM, checkWhy } from '/app/validate.js';
import { leaveStudent, askWhy, whyHtml, whyFields, backDialog } from '/app/leave.js';
import { COLS as SM_COLS, rowCells, CSS as SM_CSS } from '/app/summary.js';
import { lessonOptions } from './program.js';
import { loadSess, sessAct } from './sess.js';
import { contactText, askContact } from '/app/contact.js';
import { dates as missedDates, waText } from './clients.js';
import { gradesCard } from '/app/grades-view.js';
if (!document.getElementById('smCss')) { const st = document.createElement('style'); st.id = 'smCss'; st.textContent = SM_CSS; document.head.append(st); }

// Полный расклад успеваемости (21.12, server/services/manager.js progressOf): строка на вид работы — цифра и что за ней
function progressLines(p) {
  const hw = p.homework, cw = p.classwork, t = p.tests, q = p.polls;
  return [
    ['Домашка', hw.lessons ? `сдана по ${hw.lessons} ${plural(hw.lessons, 'уроку', 'урокам', 'урокам')}, полностью ${hw.full}${hw.percent !== null ? `; сделано верно ${hw.percent}% шагов` : ''}` : 'ещё не сдавал(а)', hw.percent],
    ['Практика на уроке', cw.lessons ? `по ${cw.lessons} ${plural(cw.lessons, 'уроку', 'урокам', 'урокам')}, полностью ${cw.full}${cw.percent !== null ? `; сделано верно ${cw.percent}% шагов` : ''}` : 'нет данных', cw.percent],
    ['Тесты после уроков', t.lessons ? `проходил ${t.taken} из ${t.lessons}, сдал ${t.passed}${t.avg !== null ? `; в среднем ${t.avg}%` : ''} (порог ${t.passPercent}%)` : 'тестов ещё не было', t.avg],
    ...p.exams.map((x) => [x.title, x.best !== null ? `${x.best}%${x.tries > 1 ? `, попыток ${x.tries}` : ''}` : 'не сдавал(а)', x.best]),
    ['Вопросы на уроке', q.scored ? `верно ${q.right} из ${q.scored} (${q.percent}%), с первого раза ${q.rightFirst}${q.none ? `; не ответил(а) на ${q.none}` : ''}` : 'ещё не отвечал(а)', q.percent],
  ];
}
const tone = (v) => (v === null || v === undefined ? '' : v >= 80 ? 'ok' : v >= 60 ? 'mid' : 'bad');

const app = $('#app');
const TZ = 'Asia/Bishkek';
const lost = (e) => { if (e.status === 401) dispatchEvent(new Event('teacher-auth-lost')); }; // вход истёк: экран входа (web/teacher/main.js), а не тупик с ошибкой
const fail = (e) => { lost(e); app.innerHTML = `<main class="tq-page mg-page"><div class="callout red">${esc(e.message)}</div></main>`; };
// Ответ сервера пришёл, когда человек уже на другой странице или страница запрошена заново: такой ответ не рисуем (25.12)
let turn = 0;
const visit = () => { const my = ++turn, at = location.pathname; return () => my === turn && at === location.pathname; };
// Перерисовать страницу после действия, только если человек ещё на ней («Отменить» в уведомлении живёт дольше страницы)
const onPage = (draw) => { const at = location.pathname; return () => (at === location.pathname ? draw() : undefined); };
// Кнопка с запросом к серверу: пока ответа нет, второе нажатие не отправляет запрос ещё раз
const once = (btn, run) => btn?.addEventListener('click', async () => { if (btn.disabled) return; btn.disabled = true; try { await run(); } finally { btn.disabled = false; } });
const time = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const date = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const short = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long' });
const MODE = { class: 'очно', online: 'онлайн', hybrid: 'гибрид' }; // как groups.MODES на сервере
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const lessonShort = (title) => String(title || '').split('. ')[0]; // «JavaScript #14. DOM: поиск элементов» → «JavaScript #14»
export const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const WA_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.5z"/></svg>';
export const wa = (phone, label, text, attrs = '') => (phone ? `<a class="wa-btn"${attrs} href="https://wa.me/${esc(phone)}${text ? '?text=' + encodeURIComponent(text) : ''}" target="_blank" rel="noopener">${WA_ICON}<span>${esc(label)}</span></a>` : '');
// телефон — ссылкой: с телефона звонок в одно касание; номера нет — что оставил гость (место в строке остаётся, колонки не съезжают)
export const tel = (phone, none = '') => (phone ? `<a class="mg-tel" href="tel:+${esc(phone)}">${esc(formatPhone(phone))}</a>` : `<span class="mg-tel">${esc(none)}</span>`);
const pill = (text, cls) => `<span class="pill${cls ? ' ' + cls : ''}">${esc(text)}</span>`;

// Аккаунт ученика (21.12): логин (с 23.12 вместо почты), код из CRM, оплата по данным CRM. Нет аккаунта — «ещё не входил» (прежний код из 6 цифр убран 26.12: вход по номеру и паролю 0000)
const STAGE = { prepayment: 'предоплата', paid: 'оплачено' };
function accountRows(a, s) {
  if (!a) {
    const text = `Здравствуйте! Кабинет MetaLabs: ${location.origin}/me/ — войдите своим номером телефона, первый раз пароль 0000.`;
    return `<dt>Аккаунт</dt><dd><span class="muted">ещё не входил</span> ${wa(s.phone, 'Отправить ученику', text)}</dd>`;
  }
  const pay = a.blocked ? pill('заблокировано' + (a.reason ? ': ' + a.reason : ''), 'red') : a.stage ? pill(STAGE[a.stage] || a.stage, a.stage === 'paid' ? 'lime' : '') : '<span class="muted">CRM пока не присылала</span>';
  return `<dt>Аккаунт</dt><dd>логин <b translate="no">${esc(a.login)}</b> <button type="button" class="btn" id="mgReset">Ссылка для нового пароля</button></dd>
          <dt>Оплата</dt><dd>${pay}</dd>`;
}

// CRM (21.12): сначала забрать новое из CRM (не чаще раза в минуту на весь сайт), потом два блока:
// «Ждут группу» — активировали аккаунт кодом из CRM, группы нет (курс выбирает платформа); «Напоминания об оплате» — что CRM просит напомнить.
// Сами напоминания никому не уходят: решает менеджер, кнопка WhatsApp с готовым текстом CRM
const optsOf = (groups) => groups.map((g) => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join('');
let crmTurn = 0, crmFail = '';
async function crmBlocks(groups, again, { sync = true, toPay = false } = {}) {
  const wait = $('#mgWait'), pay = $('#mgPay');
  if (sync) await api('/api/manager/crm/sync', { method: 'POST' }).catch(() => {});
  const my = ++crmTurn;
  crmFail = '';
  const bad = (empty) => (e) => { lost(e); crmFail = e.message; return empty; };
  const [w, r, c] = await Promise.all([api('/api/manager/accounts/waiting').catch(bad(null)), api('/api/manager/crm/reminders').catch(bad(null)), api('/api/manager/accounts/codes').catch(bad(null))]);
  if (my !== crmTurn || !wait.isConnected) return; // уже спросили заново или ушли со страницы
  $('#mgCrmErr').hidden = !crmFail;
  $('#mgCrmErr').textContent = crmFail ? `Данные CRM не загрузились: ${crmFail}. Обновите страницу.` : '';
  if (c) codeBlocks(c); else peopleRedraw?.();
  if (w) {
    const opts = optsOf(groups);
    wait.hidden = !w.list.length;
    keepPlace(wait, () => { wait.innerHTML = `<div class="mg-lesson-h"><b>Ждут группу</b><span>${w.list.length}</span></div>` + w.list.map((x) => `<div class="mg-row" data-acc="${esc(x.id)}">
      <span class="mg-who"><b class="mg-name">${esc(x.name)}</b><small>логин ${esc(x.login)}${x.stage ? ' · ' + esc(STAGE[x.stage] || x.stage) : ''}${x.blocked ? ' · заблокирован' : ''}${x.needsName ? ' · нет фамилии: впишите' : ''}</small>
        ${x.needsName ? `<input class="input" name="name" value="${esc(x.name)}" placeholder="Фамилия Имя" maxlength="80" autocomplete="off" aria-label="Фамилия и имя для ${esc(x.name || x.login)}: в CRM только имя">` : ''}</span>
      <select class="input" aria-label="Группа для ${esc(x.name)}"><option value="">Группа…</option>${opts}</select>
      <button type="button" class="btn" data-place>Поставить в группу</button></div>`).join(''); });
    wait.onclick = async (e) => {
      const b = e.target.closest('[data-place]'); if (!b) return;
      const row = b.closest('[data-acc]'), gid = row.querySelector('select').value;
      if (!gid) return toast('Выберите группу');
      b.disabled = true;
      try { await api('/api/manager/accounts/' + row.dataset.acc + '/place', { method: 'POST', body: { groupId: gid, name: row.querySelector('[name=name]')?.value } }); toast('Ученик в группе: кабинет у него откроется сам'); drafts.delete(row.dataset.acc); again(); } catch (x) { b.disabled = false; toast(x.message); }
    };
  }
  if (r) {
    const due = r.list.filter((x) => !x.gone);
    pay.hidden = !due.length;
    pay.innerHTML = `<div class="mg-lesson-h"><b>Напоминания об оплате</b><span>из CRM</span></div>` + due.map((x) => `<div class="mg-row">
      <span class="mg-who">${x.studentId ? `<a class="mg-name" href="#/students/${esc(x.studentId)}">${esc(x.name)}</a>` : `<b class="mg-name">${esc(x.name)}</b>`}<small>${esc(x.text)}</small></span>
      <span class="mg-tel">${x.overdue ? pill('просрочено ' + x.days + ' дн.', 'red') : pill(x.days ? 'через ' + x.days + ' дн.' : 'сегодня', 'orange')}</span></div>`).join('');
    if (toPay && due.length) pay.scrollIntoView({ block: 'start' }); // пришли из «Сегодня» по «Просрочена оплата» (?to=pay, docs/UX.md §5з69): напоминания под таблицей учеников
  }
}

// 23.12 (Кирилл: «ученики именно с crm были с кодами и отдельно без кодов. Чтобы писали насчёт кода и код менеджер отправлял для активации»):
// с 26.12 кода менеджер не видит: вход по телефону и 0000, код нужен только обмену с CRM
// 24.12, Кирилл: «поиск был и по студентам которые есть в crm, а те кого нет это неактивированные гости» — поиск «Учеников» смотрит и в коды CRM
let crmSeen = null, peopleRedraw = null;
// 24.12, Кирилл: без активации — оплачен, значит вход открыт; логин — номер телефона, первый пароль 0000
const crmText = (x) => `Здравствуйте${x.name ? ', ' + x.name : ''}! Ваш кабинет MetaLabs: ${location.origin}/me/ . Логин: ваш номер телефона, пароль: 0000. При первом входе придумаете свой пароль.`;
// Ученик CRM без группы (26.12): окно «В группу» вместо полей внутри строки. В CRM только имя: фамилию вписывают здесь же
const oneWord = (name) => String(name || '').trim().split(/\s+/).length < 2;
function placeDialog(x, groups, after) {
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="plT"><h2 id="plT">В группу</h2>
    <p><b>${esc(x.name || 'Без имени')}</b>${x.want ? `. В CRM стоит в группе «${esc(x.want.title)}»` : ''}${oneWord(x.name) ? '. В CRM только имя: впишите фамилию' : ''}.</p>
    ${oneWord(x.name) ? `<label class="field"><span>Фамилия и имя</span><input class="input" name="name" value="${esc(x.name)}" maxlength="80" autocomplete="off"></label>` : ''}
    <label class="field"><span>Группа</span><select class="input" name="to"><option value="">Выберите группу</option>${groups.map((g) => `<option value="${esc(g.id)}"${x.want?.id === g.id ? ' selected' : ''}>${esc(g.title)}</option>`).join('')}</select></label>
    <p class="field-error" id="plErr" aria-live="polite"></p>
    <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">Поставить в группу</button></div></form>`;
  document.body.append(wrap);
  const f = wrap.querySelector('form'), close = () => wrap.remove(), err = (t) => { const e = wrap.querySelector('#plErr'); e.textContent = t; e.classList.add('show'); };
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) close(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  (f.name instanceof HTMLElement ? f.name : f.to).focus();
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!f.to.value) return err('Выберите группу');
    const btn = f.querySelector('button:not([type])'); btn.disabled = true;
    try {
      await api('/api/manager/accounts/codes/' + encodeURIComponent(x.code) + '/place', { method: 'POST', body: { groupId: f.to.value, name: f.querySelector('[name=name]')?.value } });
      close(); toast(`${f.querySelector('[name=name]')?.value || x.name}: в группе «${f.to.selectedOptions[0].text}»`); after();
    } catch (x2) { btn.disabled = false; err(x2.message); }
  };
}
const guestRow = (x) => `<div class="mg-row"><span class="mg-who"><b class="mg-name" translate="no">${esc(x.login)}</b><small>гость: зарегистрировался ${esc(new Date(x.at).toLocaleDateString('ru-RU'))}, в CRM не найден</small></span></div>`;
// «Ждут группу» перерисовывается, когда с сервера пришли свежие данные: вписанная фамилия и выбранная группа остаются (25.12: пропадали)
const ROW = '[data-acc]', keyOf = (el) => el.closest(ROW)?.dataset.acc;
const drafts = new Map(); // аккаунт → { INPUT: фамилия, SELECT: группа }
const remember = (f) => { const k = f.matches('input, select') && keyOf(f); if (k) drafts.set(k, { ...drafts.get(k), [f.tagName]: f.value }); };
function keepPlace(box, redraw) {
  const was = new Map([...box.querySelectorAll(ROW)].map((r) => [keyOf(r), [...r.querySelectorAll('input, select')].map((f) => [f.tagName, f.value])]));
  const a = document.activeElement, at = box.contains(a) && keyOf(a) ? [keyOf(a), a.tagName] : null;
  redraw();
  for (const r of box.querySelectorAll(ROW)) for (const f of r.querySelectorAll('.input')) {
    const k = keyOf(r), v = drafts.get(k)?.[f.tagName] ?? was.get(k)?.find(([t]) => t === f.tagName)?.[1];
    if (v && (f.tagName !== 'SELECT' || [...f.options].some((o) => o.value === v))) f.value = v;
    if (at && at[0] === k && at[1] === f.tagName) f.focus({ preventScroll: true });
  }
}
function codeBlocks(c) {
  crmSeen = c;
  const no = $('#mgNoCode');
  if (!no) return;
  no.hidden = !c.noCode.length;
  no.innerHTML = `<div class="mg-lesson-h"><b>Гости: не активированы</b><span>${c.noCode.length}</span></div>
    <p class="mg-none">Создали гостевой аккаунт сами, в CRM их нет. Если это ученик из CRM, ему нужен не этот аккаунт, а вход по номеру телефона и паролю 0000.</p>`
    + c.noCode.map(guestRow).join('');
  peopleRedraw?.();
}

// ───────── Ученики: один список, метки групп, расширенные настройки (26.12, docs/UX.md §5з63)
// Поле поиска — общее, в верхней панели (web/app/student-find.js): здесь событие «student-find» фильтрует список
const SORT = { young: 'сначала младшие', old: 'сначала старшие' };
// почему закрыт доступ — по нажатию на плашку, значок «i» внутри неё без фона (26.12, Кирилл: «Пусть только этот значёк без фона будет и будет частью плажки»)
const whyPill = (label, text) => `<details class="mg-why"><summary class="pill red" title="Почему закрыт доступ"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>${esc(label)}</summary><span>${esc(cap(text))}</span></details>`;
// открытая причина закрывается нажатием мимо и клавишей Escape: одно правило на «Ученики» и «Удержание»
document.addEventListener('click', (e) => { for (const d of document.querySelectorAll('.mg-why[open]')) if (!d.contains(e.target)) d.open = false; });
document.addEventListener('keydown', (e) => { const d = e.key === 'Escape' && document.querySelector('.mg-why[open]'); if (d) { d.open = false; d.querySelector('summary').focus(); } });
let peopleAt = '#/students'; // «← Ученики» в карточке возвращает к тем же фильтрам и поиску
const PAY = { paid: 'оплачено', prepayment: 'предоплата', blocked: 'доступ закрыт' };
export async function renderPeople(query) {
  let data;
  const here = visit();
  // люди из CRM нужны сразу (оплата, вход, кто без группы); CRM не ответила — список групп всё равно есть
  try { [data, crmSeen] = await Promise.all([api('/api/manager/people'), api('/api/manager/accounts/codes').catch((e) => { lost(e); return null; })]); } catch (e) { return here() && fail(e); }
  if (!here()) return;
  drafts.clear();
  const norm = plain;
  const coll = (a, b) => a.localeCompare(b, 'ru', { numeric: true });
  const live = () => data.groups.filter((g) => !g.archived).sort((a, b) => coll(a.title, b.title));
  let groups = live();
  // один человек — одна строка (26.12, Кирилл: «Ученики из CRM вообще отвратительно выглядят»: был второй список тех же людей):
  // ученику группы — его данные CRM; кто в CRM есть, а в группе нет, — «Без группы»
  const everyone = () => {
    const crm = crmSeen?.crm || [], by = new Map(crm.filter((x) => x.studentId).map((x) => [x.studentId, x]));
    return [...data.groups.map((g) => ({ ...g, students: g.students.map((s) => ({ ...s, crm: by.get(s.id) || null })) })),
      { id: 'none', title: 'без группы', students: crm.filter((x) => !x.studentId).map((x) => ({ id: 'crm:' + x.code, fullName: x.name || 'Без имени', phone: x.phone, archived: false, crm: x })) }];
  };
  const F = { group: '', mode: '', pay: '', login: '', sort: '' };
  // номер в CRM записан двоим: вход по нему откажет (accounts.js fromPhone), поэтому «логин и 0000» такому не шлём (27.12)
  const shared = (x) => (crmSeen?.crm || []).filter((y) => y.code !== x.code && x.phone && y.phone === x.phone).map((y) => y.name || 'без имени').join(', ');
  for (const k of Object.keys(F)) F[k] = query?.get(k) || '';
  if (!MODE[F.mode]) F.mode = '';
  if (!PAY[F.pay]) F.pay = '';
  if (!SORT[F.sort]) F.sort = '';
  if (F.login !== 'no') F.login = '';
  // строка ученика: вся ведёт в карточку; WhatsApp — сразу из списка
  const row = (s, sub) => `<div class="mg-row"><span class="mg-who"><a class="mg-name" href="#/students/${esc(s.id)}">${esc(s.fullName)}</a>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
    ${tel(s.phone, 'нет телефона')}<span class="mg-act">${wa(s.phone, 'Написать')}${wa(s.parentPhone, 'Родителю')}</span></div>`;
  const cell = (cls, main, sub) => `<span class="mg-who ${cls}">${main}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`;
  const line = ({ student: s, group: g }) => {
    const x = s.crm, none = g.id === 'none', years = s.birthDate ? `${age(s.birthDate)} ${plural(age(s.birthDate), 'год', 'года', 'лет')}` : '';
    const gone = s.archived ? (s.frozen ? 'заморозка' : 'ушёл') : '';
    return `<div class="mg-row"${none ? ` data-code="${esc(x.code)}"` : ''}>
      ${cell('', none ? `<b class="mg-name">${esc(s.fullName)}</b>` : `<a class="mg-name" href="#/students/${esc(s.id)}">${esc(s.fullName)}</a>`, [years, x && !x.login ? (shared(x) ? `не войдёт: в CRM номер общий с ${shared(x)}` : 'ещё не входил') : ''].filter(Boolean).join(' · '))}
      ${cell('mg-c-group', `<span>${none ? 'без группы' : esc(g.title)}</span>`, none ? (x.want ? 'в CRM: ' + x.want.title : '') : [gone, s.modeSet ? MODE[s.mode] : ''].filter(Boolean).join(' · '))}
      ${tel(s.phone, 'нет телефона')}
      ${cell('mg-c-pay', !x ? `<span class="muted">${crmSeen ? 'нет в CRM' : ''}</span>` : x.blocked && x.reason ? whyPill(PAY.blocked, x.reason) : pill(x.blocked ? PAY.blocked : PAY[x.stage] || x.stage, x.blocked ? 'red' : x.stage === 'paid' ? 'green' : 'orange'))}
      <span class="mg-act">${none ? '<button type="button" class="btn sm" data-to-group>В группу</button>' : ''}${wa(s.phone, 'Написать', x && !x.login && !shared(x) ? crmText(x) : '')}${wa(s.parentPhone, 'Родителю')}</span></div>`;
  };
  const COLS = '<div class="mg-cols" aria-hidden="true"><span>Ученик</span><span>Группа</span><span>Телефон</span><span>Оплата</span><span></span></div>';
  const frozenHtml = () => (data.frozenOver?.length ? `<div class="mg-lesson-h"><b>Срок заморозки вышел</b><span>${data.frozenOver.length}</span></div>
      <p class="mg-none">Ученик сам в группу не возвращается: свяжитесь с ним, затем в карточке «Разморозить» или «Новый срок заморозки».</p>
      ${data.frozenOver.map((x) => row({ ...x, ...(data.groups.flatMap((g) => g.students).find((s) => s.id === x.id) || {}) }, 'заморожен(а) до ' + day(x.until))).join('')}` : '');
  const field = (name, label, first, list, off = false) => `<label class="field"><span>${label}</span><select class="input" name="${name}">${[['', first], ...list].map(([v, t]) => `<option value="${v}"${v === F[name] ? ' selected' : ''}${v && off ? ' disabled' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const caps = (o, pre = '') => Object.entries(o).map(([k, v]) => [k, pre ? pre + v : cap(v)]);
  const born = data.groups.some((g) => g.students.some((s) => s.birthDate)); // дат рождения нет ни у кого: порядок по возрасту ничего не изменит, так и сказано
  if (!born) F.sort = '';
  app.innerHTML = `<main class="tq-page mg-page" id="mgPeople">
    <section class="pairs-card" id="mgFrozen"${data.frozenOver?.length ? '' : ' hidden'}>${frozenHtml()}</section>
    <p class="callout red" id="mgCrmErr" role="alert" hidden></p>
    <section class="pairs-card" id="mgWait" hidden></section>
    <section class="pairs-card" id="mgNoCode" hidden></section>
    <div class="mg-filter">
      <div class="fchips" id="mgGroupsBar" role="group" aria-label="Показать учеников группы"></div>
      <details class="mg-more" id="mgMore"><summary class="btn">Расширенные настройки<i class="mg-dot" aria-hidden="true"></i></summary>
        <div class="card">
          ${field('mode', 'Формат обучения', 'Любой', caps(MODE))}
          ${field('pay', 'Оплата', 'Любая', caps(PAY))}
          ${field('login', 'Вход в кабинет', 'Все', [['no', 'Ещё не входили']])}
          ${field('sort', 'Порядок', 'По алфавиту', caps(SORT, 'По возрасту: '), !born)}
          ${born ? '' : '<small>По возрасту нельзя: ни у кого нет даты рождения, CRM её не присылает.</small>'}
        </div></details>
    </div>
    <section class="pairs-card" id="mgFound"></section>
    <section class="pairs-card" id="mgPay" hidden></section>
  </main>`;
  const input = $('.shell-find-in'), out = $('#mgFound'), page = $('#mgPeople'), bar = $('#mgGroupsBar'), more = $('#mgMore');
  input.value = query?.get('q') || '';
  const active = (g) => g.students.filter((s) => !s.archived);
  // числа на метках — все ученики группы, от поиска и формата не зависят: метки не меняют ширину и не сдвигаются
  const chips = () => {
    const none = everyone().at(-1).students.length;
    if (F.group !== 'none' && !groups.some((g) => g.id === F.group)) F.group = '';
    const at = document.activeElement?.closest?.('#mgGroupsBar') ? document.activeElement.dataset.group : null;
    bar.innerHTML = [['', 'Все ученики', groups.reduce((n, g) => n + active(g).length, none)], ...groups.map((g) => [g.id, g.title, active(g).length]), ...(none || F.group === 'none' ? [['none', 'Без группы', none]] : [])]
      .map(([id, title, n]) => `<button type="button" class="fchip" data-group="${esc(id)}" aria-pressed="${id === F.group}">${esc(title)} <span>${n}</span></button>`).join('');
    if (at !== null) bar.querySelector(`[data-group="${CSS.escape(at)}"]`)?.focus();
  };
  // поставили ученика в группу: обновляются списки, а не вся страница — поиск, фильтры и прокрутка остаются (25.12)
  const refresh = async () => {
    try { data = await api('/api/manager/people'); } catch (e) { lost(e); return toast(e.message); }
    if (!page.isConnected) return;
    groups = live();
    $('#mgFrozen').hidden = !data.frozenOver?.length;
    $('#mgFrozen').innerHTML = frozenHtml();
    crmBlocks(groups, refresh, { sync: false });
  };
  out.addEventListener('click', (e) => { const r = e.target.closest('[data-to-group]')?.closest('[data-code]'), x = r && crmSeen?.crm.find((y) => y.code === r.dataset.code); if (x) placeDialog(x, groups, refresh); });
  for (const type of ['input', 'change']) page.addEventListener(type, (e) => remember(e.target));
  const draw = () => {
    const q = input.value.trim(), nq = norm(q);
    const at = new URLSearchParams(Object.entries({ q, ...F }).filter(([, v]) => v)).toString();
    peopleAt = '#/students' + (at ? '?' + at : '');
    history.replaceState(history.state, '', location.pathname + (at ? '?' + at : ''));
    more.classList.toggle('on', !!(F.mode || F.pay || F.login || F.sort));
    // без запроса — нынешние ученики по алфавиту; с запросом — и ушедшие, и по названию группы («16» → вся 16 группа), логину и коду CRM
    const all = everyone();
    let found = all.filter((g) => !g.archived).flatMap((g) => active(g).map((student) => ({ student, group: g }))).sort((a, b) => coll(a.student.fullName, b.student.fullName));
    if (q) {
      const hit = findStudents(all, q, { limit: Infinity, left: true }), seen = new Set(hit.map((x) => x.student.id));
      const byCrm = (x) => x && (norm(x.name).includes(nq) || norm(x.login).includes(nq) || norm(x.code) === nq);
      found = [...hit, ...found.filter(({ student: s, group: g }) => !seen.has(s.id) && (norm(g.title).includes(nq) || byCrm(s.crm)))];
    }
    found = filterStudents(found, F);
    const title = F.group === 'none' ? 'Без группы' : groups.find((g) => g.id === F.group)?.title || 'Все ученики';
    const noAge = F.sort ? found.filter((x) => !x.student.birthDate).length : 0;
    const unset = F.mode === 'class' ? found.filter((x) => !x.student.modeSet).length : 0; // формат не выбирал: платформа считает очным
    const head = `<div class="mg-lesson-h" role="status"><b>${esc(title)}</b><span>${[`${found.length} ${plural(found.length, 'ученик', 'ученика', 'учеников')}`, F.mode && MODE[F.mode] + (unset ? `, из них формат ещё не выбрали ${unset}` : ''), PAY[F.pay], F.login && 'ещё не входили', SORT[F.sort], noAge ? `без даты рождения ${noAge}, они в конце` : ''].filter(Boolean).join(' · ')}</span></div>`;
    const guests = q && !F.group && !F.mode && !F.pay && !F.login ? (crmSeen?.noCode || []).filter((x) => norm(x.login).includes(nq)) : [];
    const narrow = F.group || F.mode || F.pay || F.login;
    out.innerHTML = head + (found.length ? COLS + found.map(line).join('')
      : guests.length ? ''
      : narrow ? `<p class="mg-none">${q ? 'По этому запросу здесь никого нет.' : 'Таких учеников нет.'}</p><p class="mg-none"><button type="button" class="btn" data-all>${q ? 'Искать среди всех' : 'Показать всех учеников'}</button></p>`
      : `<p class="mg-none">${!q ? 'Учеников пока нет. Они появятся, когда менеджер создаст группы и поставит в них учеников.' : crmSeen && !crmFail ? 'Никого не нашли ни среди учеников, ни в CRM. Проверьте букву или наберите цифры телефона.' : 'Среди учеников не нашли. Данные CRM не загрузились: обновите страницу.'}</p>`)
      + (guests.length ? `<div class="mg-lesson"><div class="mg-lesson-h"><b>Гости: не активированы</b><span>${guests.length}</span></div>${guests.map(guestRow).join('')}</div>` : '');
  };
  peopleRedraw = () => { if (page.isConnected) { chips(); draw(); } };
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-group]'); if (!b) return; F.group = b.dataset.group; for (const x of bar.children) x.setAttribute('aria-pressed', x === b); draw(); });
  more.addEventListener('change', (e) => { F[e.target.name] = e.target.value; draw(); });
  out.addEventListener('click', (e) => { if (!e.target.closest('[data-all]')) return; for (const k of ['group', 'mode', 'pay', 'login']) { F[k] = ''; const s = more.querySelector(`[name=${k}]`); if (s) s.value = ''; } chips(); draw(); });
  // поле поиска и документ живут дольше страницы: ушли с неё — обработчик снимается сам
  const on = (el, type, run) => { const h = (e) => (page.isConnected && here() ? run(e) : el.removeEventListener(type, h)); el.addEventListener(type, h); };
  on(document, 'student-find', (e) => { e.preventDefault(); draw(); });
  on(input, 'keydown', (e) => { if (e.key === 'Enter' && input.value.trim()) out.querySelector('a.mg-name')?.click(); }); // переход как по самой ссылке: кабинет откроет карточку без перезагрузки (web/app/core.js cleanUrls)
  on(document, 'click', (e) => { if (!e.target.closest('#mgMore, .sel-list')) more.open = false; }); // .sel-list — свой выпадающий список, он лежит вне окна настроек
  on(document, 'keydown', (e) => { if (e.key === 'Escape' && more.open && !document.querySelector('.sel-list')) { more.open = false; more.querySelector('summary').focus(); } });
  chips();
  draw();
  const toPay = query.get('to') === 'pay'; // draw() уже переписал адрес по фильтрам, query — каким пришли
  crmBlocks(groups, refresh, { toPay });
  if (matchMedia('(pointer: fine)').matches && !toPay) input.focus();
}

// ───────── Ученики: карточка
const STATUS = { present: ['был', 'green'], partial: ['был частично', 'orange'], excused: ['отпросился', ''], absent: ['не был', 'red'] };
const age = (iso) => { if (!iso) return null; const b = new Date(iso), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const DAYS = ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

export async function renderCard(id) {
  let c;
  const here = visit();
  try { c = await api('/api/manager/students/' + encodeURIComponent(id)); } catch (e) { return here() && fail(e); }
  if (!here()) return;
  const s = c.student, a = c.attendance;
  const counted = a.present + a.partial + a.absent;
  const sched = c.group.schedule.map((x) => DAYS[x.d] + ' ' + x.t).join(', ');
  const summary = [
    `${s.fullName}, ${c.group.title}${c.group.teacher ? ' (преподаватель ' + c.group.teacher + ')' : ''}`,
    counted ? `Посещаемость: ${a.percent}%, был на ${a.present + a.partial} из ${counted} занятий${a.excused ? ', отпрашивался ' + a.excused : ''}` : 'Посещаемость: занятий ещё не было',
    ...progressLines(c.progress).map(([k, v]) => `${k}: ${v}`),
    c.next ? `Следующее занятие: ${date(c.next.at)}, ${time(c.next.at)}${c.next.title ? ', ' + c.next.title : ''}` : '',
  ].filter(Boolean).join('\n');
  // 24.12: как ушёл — по причине; заморожен — до какого числа (последняя заморозка в истории обучения)
  const frozen = s.archived && s.leftReason === 'freeze', fz = frozen ? c.history.find((e) => e.kind === 'freeze' && e.studentId === s.id) : null;
  const gone = frozen ? (fz?.until ? (fz.until <= Date.now() ? 'срок заморозки вышел ' : 'заморожен(а) до ') + day(fz.until) : 'заморожен(а)')
    : s.leftReason === 'done' ? 'закончил(а) курс' : s.leftReason === 'silent' ? 'пропал(а)' : 'ушёл';
  const more = (m) => [m.status === 'present' && m.late ? `опоздал на ${m.lateMin} мин` : '', m.status === 'present' && m.place === 'online' ? 'онлайн' : '', m.reason || ''].filter(Boolean).join(', ');
  app.innerHTML = `<main class="tq-page mg-page" id="mgCard">
    <a class="mg-back" href="${esc(peopleAt)}">← Ученики</a>
    <header class="mg-head">
      <h1 class="title">${esc(s.fullName)}</h1>
      <p>${esc(c.group.title)}${c.group.teacher ? ' · ' + esc(c.group.teacher) : ''}${c.support ? ' · саппорт ' + esc(c.support) : ''} ${sched ? ' · ' + esc(sched) : ''}${s.archived ? ' ' + pill(gone, 'red') : ''}</p>
      <div class="mg-acts">${wa(s.phone, 'Ученику')}${wa(s.parentPhone, 'Родителю')}<button type="button" class="btn" id="mgCopy">Скопировать сводку</button><button type="button" class="btn" id="mgContact">Связался</button></div>
      ${c.contacts?.length ? `<p class="care-contact">${esc(contactText(c.contacts[0]))}${c.contacts.length > 1 ? ` <span class="muted">· всего отметок ${c.contacts.length}</span>` : ''}</p>` : ''}
      ${s.groupArchived && frozen ? '<div class="mg-acts"><button type="button" class="btn" id="mgRe">Повторное обучение</button><button type="button" class="btn" id="mgFreeze">Новый срок заморозки</button></div>' : s.groupArchived || s.leftReason === 'done' ? '' : `<div class="mg-acts">${s.archived ? `<button type="button" class="btn" id="mgBack">${frozen ? 'Разморозить' : 'Вернуть в группу'}</button>${frozen ? '<button type="button" class="btn" id="mgFreeze">Новый срок заморозки</button>' : ''}`
    : '<button type="button" class="btn" id="mgMove">Перевести в группу</button><button type="button" class="btn" id="mgRe">Повторное обучение</button><button type="button" class="btn" id="mgFreeze">Заморозить</button><button type="button" class="btn" id="mgLost">Пропал</button><button type="button" class="btn mg-out" id="mgOut">Отчислить</button>'}</div>`}
    </header>
    ${frozen ? '' : whyHtml({ ...s, archived: s.archived && !s.groupArchived })}
    ${historyCard(c.history, s.id)}
    <div class="mg-grid">
      <section class="card"><h2>Посещаемость</h2>
        ${counted ? `<p class="mg-big ${a.percent >= 80 ? 'ok' : a.percent >= 60 ? 'mid' : 'bad'}">${a.percent}%</p><p class="muted">был на ${a.present + a.partial} из ${counted} занятий${(a.last || []).some((x) => x.group) ? ' этой группы' : ''}${a.partial ? ` (частично ${a.partial})` : ''}${a.excused ? ` · отпрашивался ${a.excused}` : ''}</p>${a.streak >= 2 ? `<p class="mg-warn">${pill(`пропустил ${a.streak} подряд`, 'red')}</p>` : ''}` : '<p class="muted">Занятий ещё не было.</p>'}
        ${a.last.length ? `<div class="mg-last">${a.last.map((m) => `<div><time>${esc(short(m.at))}</time><span>${esc(lessonShort(m.name))}${more(m) ? `<small>${esc(more(m))}</small>` : ''}</span>${pill(STATUS[m.status]?.[0] || m.status, STATUS[m.status]?.[1])}</div>`).join('')}</div>` : ''}
      </section>
      <section class="card"><h2>Учёба</h2>
        <dl class="mg-dl mg-prog">${progressLines(c.progress).map(([k, v, n]) => `<dt>${esc(k)}</dt><dd class="${tone(n)}">${esc(v)}</dd>`).join('')}</dl>
        ${c.progress.weakSkills.length ? `<h3>Не освоено</h3><p>${esc(c.progress.weakSkills.join(', '))}</p>` : ''}
        ${c.attention.length ? `<p class="mg-warn">${esc(c.attention.join(' · '))}</p>` : ''}
        <h3>Следующее занятие</h3>
        <p>${c.next ? `${esc(cap(date(c.next.at)))}, ${time(c.next.at)}${c.next.title ? `<br><span class="muted">${esc(c.next.title)}</span>` : ''}` : '<span class="muted">не запланировано</span>'}</p>
      </section>
      <section class="card"><h2>Контакты</h2>
        <dl class="mg-dl">
          <dt>Телефон</dt><dd>${s.phone ? tel(s.phone) : '<span class="muted">нет: анкета не заполнена</span>'}</dd>
          ${s.birthDate ? `<dt>Дата рождения</dt><dd>${esc(new Date(s.birthDate).toLocaleDateString('ru-RU', { timeZone: 'UTC' }))} · ${age(s.birthDate)} ${plural(age(s.birthDate), 'год', 'года', 'лет')}</dd>` : ''}
          <dt>Родитель</dt><dd>${s.parentName || s.parentPhone ? `${esc(s.parentName || '')} ${s.parentPhone ? tel(s.parentPhone) : ''}${c.parentAccount ? ' <button type="button" class="btn" id="mgParReset">Ссылка для нового пароля</button>' : ''}` : '<span class="muted">нет</span>'}</dd>
          <dt>Формат</dt><dd><select class="input mg-mode" id="mgMode" aria-label="Формат обучения">${Object.entries(MODE).map(([k, t]) => `<option value="${k}"${k === s.mode ? ' selected' : ''}>${t}</option>`).join('')}</select>${s.modeSet ? '' : ' <span class="muted">ученик ещё не выбирал: кабинет спросит при входе</span>'}</dd>
          ${s.since ? `<dt>В группе с</dt><dd>${esc(short(s.since))}</dd>` : ''}
          ${accountRows(c.account, s)}
        </dl>
      </section>
    </div>
    ${extraCard(c.extra)}
    ${gradesCard(c.grades)}
    ${c.byLesson.length ? `<section class="card mg-lessons"><h2>По урокам</h2>
      <div class="table-wrap"><table class="t sm-table"><thead><tr><th>Урок</th>${SM_COLS.map((x) => `<th>${x}</th>`).join('')}</tr></thead>
      <tbody>${c.byLesson.map((r) => `<tr><td><b>${esc(r.name)}</b>${r.date ? `<small class="muted" style="display:block">${esc(short(r.date))}</small>` : ''}</td>${rowCells(r).map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>` : ''}
    <p class="mg-src">Данные на ${esc(new Date(c.updatedAt).toLocaleString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}. Посещаемость считается сама: по трансляции урока и отметке ученика с телефона; короткие проверочные трансляции не считаются.</p>
  </main>`;
  // 29.11 (Кирилл: «если отчисляется, это фиксирует менеджер; обязательно узнавал причину»): отчислить — только с причиной
  const again = onPage(() => renderCard(id)), B = '/api/manager';
  $('#mgOut')?.addEventListener('click', () => leaveStudent(s, again, B, { omit: ['freeze', 'silent', 'done'] }));
  $('#whyEdit')?.addEventListener('click', () => leaveStudent(s, again, B));
  $('#whyAsk')?.addEventListener('click', () => askWhy(s, window.open('', '_blank'), B));
  $('#mgBack')?.addEventListener('click', () => backDialog(s, again, B)); // 26.12: возврат с причиной
  once($('#mgMove'), () => moveDialog(s, c.group, again));
  // 24.12, Кирилл: «Пусть это указывает ученик, а менеджер имеет возможность менять формат»
  $('#mgMode')?.addEventListener('change', async (e) => { try { await api(B + '/students/' + s.id, { method: 'PATCH', body: { mode: e.target.value } }); toast(`${s.fullName}: формат ${MODE[e.target.value]}`); again(); } catch (x) { toast(x.message); again(); } });
  once($('#mgRe'), () => moveDialog(s, c.group, again, { restudy: true }));
  $('#mgFreeze')?.addEventListener('click', () => freezeDialog(s, again));
  // пропал: не выходит на связь — из группы с причиной «Не выходит на связь», отменить можно сразу из уведомления
  once($('#mgLost'), async () => {
    try { await api(B + '/students/' + s.id, { method: 'PATCH', body: { archived: true, leftReason: 'silent' } }); } catch (e) { return toast(e.message); }
    toast(s.fullName + ': отмечен(а) как пропавший(ая)', 9000, { label: 'Отменить', run: async () => { try { await api(B + '/students/' + s.id, { method: 'PATCH', body: { archived: false, backReason: 'mistake' } }); toast(s.fullName + ': снова в группе' + (c.extra.list.some((x) => x.status === 'planned' && x.at > Date.now()) ? '. Доп. занятие отменено: назначьте заново' : '')); again(); } catch (e) { toast(e.message); } } });
    again();
  });
  $('#mgContact')?.addEventListener('click', async () => { if (await askContact(s.id, s.fullName, B)) again(); }); // 22.12: отметку видят учитель и саппорт
  // 21.12: забытый пароль — ссылка от менеджера (писем платформа не шлёт)
  const resetTo = (path, phone, whose) => async () => { // двойное нажатие выпускало две ссылки, первая уже не работала
    const w = phone ? window.open('', '_blank') : null; // сразу по нажатию: после ответа сервера Safari окно не откроет, а ссылка уже выпущена (27.12)
    try {
      const r = await api(B + path, { method: 'POST' });
      const url = location.origin + r.path, text = `Здравствуйте! Ссылка для нового пароля от кабинета ${whose} (действует 3 дня): ${url}`;
      const wa = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
      if (w) { w.opener = null; w.location.href = wa; } else if (phone) location.href = wa;
      else await navigator.clipboard.writeText(url).then(() => toast('Ссылка скопирована: телефона ученика нет, отправьте её сами', 8000), () => prompt('Телефона ученика нет. Скопируйте ссылку и отправьте сами:', url));
    } catch (e) { w?.close(); toast(e.message); }
  };
  once($('#mgReset'), resetTo(`/accounts/${c.account?.id}/reset`, s.phone, 'MetaLabs'));
  once($('#mgParReset'), resetTo(`/students/${s.id}/parent-reset`, s.parentPhone, 'родителя MetaLabs')); // 27.12: родителю новый пароль дать было нечем
  extraClicks(s, c.extra, again);
  $('#mgCopy').onclick = async () => { try { await navigator.clipboard.writeText(summary); toast('Сводка скопирована: вставьте в WhatsApp'); } catch { toast('Не удалось скопировать'); } };
}

// ───────── Доп. занятие (24.12, Кирилл: «назначение доп. занятий через менеджера ученику и его подтверждение так же через менеджера»):
// назначить (сервер проверяет, что преподаватель и аудитория свободны), после занятия отметить, чем кончилось. server/services/extra.js
const EXTRA = { planned: ['назначено', ''], done: ['прошло', 'green'], absent: ['не пришёл', 'red'], moved: ['перенесено', ''], cancelled: ['отменено', ''] };
const PLACE = { room: 'в аудитории', online: 'онлайн' };
function extraCard(x) {
  const now = Date.now();
  const acts = (e) => (e.status !== 'planned' ? '' : `<span class="mg-act">${e.at <= now ? `<button type="button" class="btn" data-ex="done|${esc(e.id)}">Прошло</button><button type="button" class="btn" data-ex="absent|${esc(e.id)}">Не пришёл</button>` : ''}<button type="button" class="text-btn" data-ex="moved|${esc(e.id)}">Перенести</button><button type="button" class="text-btn" data-ex="cancelled|${esc(e.id)}">Отменить</button></span>`);
  const row = (e) => `<div class="mg-row"><span class="mg-who"><b>${esc(cap(date(e.at)))}, ${time(e.at)} · ${esc(e.teacher.name)}, ${PLACE[e.place]}</b><small>${esc([e.topic, e.note, e.movedTo ? 'перенесено на ' + short(e.movedTo) + ', ' + time(e.movedTo) : ''].filter(Boolean).join(' · '))}</small></span>
    <span class="sb-st">${pill(...EXTRA[e.status])}</span>${acts(e)}</div>`;
  return `<section class="card" id="mgExtra"><div class="mg-lesson-h"><b>Доп. занятия</b><button type="button" class="btn" id="mgExtraAdd">Назначить доп. занятие</button></div>
    ${x.list.length ? x.list.map(row).join('') : '<p class="muted">Доп. занятий не было.</p>'}</section>`;
}
function extraClicks(s, x, again) {
  $('#mgExtraAdd')?.addEventListener('click', () => extraDialog(s, x.teachers, null, again));
  $('#mgExtra')?.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-ex]');
    if (!b) return;
    const [status, id] = b.dataset.ex.split('|');
    if (status === 'moved') return extraDialog(s, x.teachers, x.list.find((y) => y.id === id), again);
    b.disabled = true;
    try { await api('/api/manager/extra/' + id, { method: 'POST', body: { status } }); toast('Отмечено: ' + EXTRA[status][0]); again(); } catch (er) { b.disabled = false; toast(er.message); }
  });
}
// old — перенос: только новая дата и время, остальное как было
function extraDialog(s, teachers, old, after) {
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="exT">
    <h2 id="exT">${old ? 'Перенести доп. занятие' : 'Доп. занятие'}</h2><p><b>${esc(s.fullName)}</b>${old ? `, было ${esc(date(old.at))}, ${time(old.at)}` : ''}. Занятие идёт час.</p>
    <label class="field"><span>Дата</span><input class="input" type="date" name="date" required min="${iso(Date.now())}"></label>
    <label class="field"><span>Начало</span><input class="input" type="time" name="time" required></label>
    ${old ? '' : `<label class="field"><span>Преподаватель</span><select class="input" name="teacherId" required><option value="">Выберите</option>${teachers.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select></label>
    <label class="field"><span>Где</span><select class="input" name="place"><option value="room">В аудитории</option><option value="online">Онлайн</option></select></label>
    <label class="field"><span>Что отработать</span><input class="input" name="topic" required maxlength="200"></label>
    <label class="field"><span>Заметка</span><input class="input" name="note" maxlength="500"></label>`}
    <p class="field-error" id="exErr" aria-live="polite"></p>
    <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">${old ? 'Перенести' : 'Назначить'}</button></div></form>`;
  document.body.append(wrap);
  const f = wrap.querySelector('form'), close = () => wrap.remove();
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) close(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  f.date.focus();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button:not([type])'); btn.disabled = true;
    const body = Object.fromEntries(new FormData(f));
    try {
      if (old) await api('/api/manager/extra/' + old.id, { method: 'POST', body: { ...body, status: 'moved' } });
      else await api('/api/manager/students/' + s.id + '/extra', { method: 'POST', body });
      close();
      toast(old ? 'Перенесено: преподаватель узнает в колокольчике' : 'Назначено: ученик увидит в кабинете, преподаватель в колокольчике', 6000);
      after();
    } catch (er) { btn.disabled = false; const el = wrap.querySelector('#exErr'); el.textContent = er.message; el.classList.add('show'); }
  };
}

// ───────── История обучения (24.12, Кирилл: «История обучения ученика должна быть»): server/services/history.js, свежие сверху
const day = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const KIND = { move: 'Перевод', restudy: 'Повторное обучение', freeze: 'Заморозка', unfreeze: 'Разморозка', expel: 'Отчислен(а)', lost: 'Пропал(а): не выходит на связь', return: 'Возвращён(а) в группу' };
// 26.12: у перевода, возврата и повторного обучения причина; объединение и связь с CRM — своим названием вместо «Перевод»
const WHY = { move: MOVE, restudy: RESTUDY, return: BACK, unfreeze: BACK };
const hm = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
function historyCard(list, id) {
  if (!list?.length) return '';
  const busy = new Set(list.filter((e, i) => list.findIndex((x) => day(x.at) === day(e.at)) !== i).map((e) => day(e.at))); // два события в день — со временем, иначе порядок не понять
  const line = (e) => {
    const route = e.fromTitle && e.toTitle ? `«${e.fromTitle}» → «${e.toTitle}»` : '';
    const why = e.kind === 'freeze' ? [e.until ? 'до ' + day(e.until) : '', FREEZE[e.reason] || '', e.note].filter(Boolean).join(', ')
      : ['expel', 'lost'].includes(e.kind) ? [e.kind === 'expel' ? LEAVE[e.reason] : '', e.note].filter(Boolean).join(': ')
      : WHY[e.kind] ? [SYSTEM[e.reason] && e.reason !== 'crm' ? '' : WHY[e.kind][e.reason] || '', e.note].filter(Boolean).join(': ') : '';
    const title = SYSTEM[e.reason] && e.reason !== 'crm' ? SYSTEM[e.reason] : KIND[e.kind] || e.kind;
    const link = e.kind === 'restudy' ? (id === e.other ? ` <a href="#/students/${esc(e.studentId)}">новая запись</a>` : id === e.studentId && e.other ? ` <a href="#/students/${esc(e.other)}">прежняя запись</a>` : '') : '';
    const sub = [route, why, e.by ? (e.role === 'crm' ? 'из CRM' : e.by) : ''].filter(Boolean).join(' · ');
    return `<div><time>${esc(day(e.at))}${busy.has(day(e.at)) ? `<small>${esc(hm(e.at))}</small>` : ''}</time><span><b>${esc(title)}</b>${link}${sub ? `<small>${esc(sub)}</small>` : ''}</span></div>`;
  };
  return `<section class="card mg-lessons mg-history"><h2>История обучения</h2><div class="mg-last">${list.map(line).join('')}</div></section>`;
}

// ───────── Заморозить (24.12): причина из списка, заметка, до какой даты (обязательно). После даты ученик сам не возвращается:
// менеджер видит «срок заморозки вышел» в «Учениках» и в карточке, связывается и размораживает (server/services/history.js overdue)
function freezeDialog(s, after) {
  const min = iso(Date.now() + 864e5), max = iso(Date.now() + 365 * 864e5);
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="fzT" style="max-height:calc(100dvh - 32px);overflow:auto">
    <h2 id="fzT">Заморозить обучение</h2><p><b>${esc(s.fullName)}</b>. Тесты и посещаемость сохранятся; в «Удержании» ученик считается оставшимся.</p>
    <div class="lv-list">${Object.entries(FREEZE).map(([k, t]) => `<label class="check-row"><input type="radio" name="why" value="${k}"><span>${esc(t)}</span></label>`).join('')}</div>
    <label class="field" style="margin-top:12px"><span>Подробнее</span><textarea class="input" name="note" rows="2" maxlength="500"></textarea></label>
    <label class="field" style="margin-top:12px"><span>Заморожен(а) до</span><input class="input" type="date" name="until" min="${min}" max="${max}"></label>
    <p class="field-error" id="fzErr" aria-live="polite"></p>
    <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">Заморозить</button></div></form>`;
  document.body.append(wrap);
  const f = wrap.querySelector('form'), close = () => wrap.remove(), er = wrap.querySelector('#fzErr');
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) close(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  f.why[0].focus();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const body = { why: f.why.value, note: f.note.value, until: f.until.value ? Date.parse(f.until.value + 'T00:00:00+06:00') : 0 }; // начало дня по Бишкеку
    const F = checkFreeze(body);
    if (F.error) { er.textContent = F.error; er.classList.add('show'); return; }
    const btn = f.querySelector('button:not([type])'); btn.disabled = true;
    try { await api('/api/manager/students/' + s.id + '/freeze', { method: 'POST', body }); close(); toast(`${s.fullName}: обучение заморожено до ${day(F.until)}`); after(); }
    catch (x) { btn.disabled = false; er.textContent = x.message; er.classList.add('show'); }
  };
}

// ───────── Перевести в другую группу (29.11, Кирилл: «менеджер мог переводить ученика между группами»): история остаётся при ученике;
// для удержания учителя в старой группе он слился, в новой — переведённый (server/services/retention.js)
async function moveDialog(s, from, after, { restudy = false } = {}) {
  const at = location.pathname;
  let list;
  try { list = (await api('/api/manager/people')).groups.filter((g) => !g.archived && g.id !== from.id).sort((a, b) => a.title.localeCompare(b.title, 'ru', { numeric: true })); } catch (e) { return toast(e.message); }
  if (at !== location.pathname) return;
  if (!list.length) return toast('Других групп нет');
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="mvT" style="max-height:calc(100dvh - 32px);overflow:auto">
    ${restudy ? `<h2 id="mvT">Повторное обучение</h2><p><b>${esc(s.fullName)}</b> закончил(а) курс в группе «${esc(from.title)}» и проходит его заново. В новой группе курс с нуля; прежние тесты, посещаемость и прогресс остаются в истории.</p>`
    : `<h2 id="mvT">Перевести в группу</h2><p><b>${esc(s.fullName)}</b> из группы «${esc(from.title)}». Тесты и посещаемость сохранятся.</p>`}
    <label class="field"><span>В группу</span><select class="input" name="to"><option value="">Выберите группу</option>${list.map((g) => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join('')}</select></label>
    <h3 style="margin-top:14px">Причина</h3>${whyFields(restudy ? RESTUDY : MOVE)}
    <p class="field-error" id="mvErr" aria-live="polite"></p>
    <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">${restudy ? 'Записать заново' : 'Перевести'}</button></div></form>`;
  document.body.append(wrap);
  const f = wrap.querySelector('form'), close = () => wrap.remove();
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) close(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  f.to.focus();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const er = wrap.querySelector('#mvErr');
    if (!f.to.value) { er.textContent = 'Выберите группу'; er.classList.add('show'); f.to.focus(); return; } // раньше стояла первая по списку: легко отправить не туда (27.12)
    const W = checkWhy(restudy ? RESTUDY : MOVE, { reason: f.reason.value, note: f.note.value });
    if (W.error) { er.textContent = W.error; er.classList.add('show'); return; }
    const btn = f.querySelector('button:not([type])'); btn.disabled = true;
    try {
      const r = await api('/api/manager/students/' + s.id + (restudy ? '/restudy' : '/move'), { method: 'POST', body: { groupId: f.to.value, reason: W.reason, note: W.note } });
      close();
      if (restudy) { toast(`${s.fullName}: записан(а) заново в группу «${r.title}»`, 6000); location.hash = '#/students/' + r.id; return; }
      toast(`${s.fullName}: теперь в группе «${r.title}»`, 5000);
      after();
    } catch (x) { btn.disabled = false; const er = wrap.querySelector('#mvErr'); er.textContent = x.message; er.classList.add('show'); }
  };
}

// ───────── Удержание (29.11; 26.12 заново, Кирилл: «непонятно менеджеру она зачем… продумай всё профессионально», docs/UX.md §5з67).
// Три вопроса сверху вниз: кто может уйти (и связались ли с ним), почему уходят, сколько новых остаётся у каждого учителя.
// Денег учителя нет (25.12, Кирилл: «Только аналитику и статистику»): вместо них «порог держится» или нет. Учителя группе ставят
// на странице группы. Как считаем — server/services/retention.js, кто не ходит — server/services/clients.js risk
const ST = { in: ['учится', 'green'], frozen: ['заморозка', ''], done: ['закончил(а) курс', 'green'], left: ['ушёл', 'red'], moved: ['в другой группе', ''] };
const pct = (x) => (x === null ? '—' : Math.round(x * 100) + '%');
const iso = (t) => new Date(t + 6 * 3600_000).toISOString().slice(0, 10);
const month = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, month: 'long' });
const reasonText = (k) => LEAVE[k] || 'Причина не указана';

function riskHtml({ list, clients }) {
  const cell = (cls, main, sub) => `<span class="mg-who ${cls}">${main}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`;
  const paid = (p) => pill(p.state === 'overdue' ? 'просрочена' : PAY[p.state] || p.state, { blocked: 'red', overdue: 'orange', paid: 'green' }[p.state] || '');
  const row = (x) => {
    const c = x.contact, said = c && [c.outcomeText, c.note].filter(Boolean).join('; ');
    return `<div class="mg-row rt-r" data-risk="${esc(x.id)}">
      ${cell('', `<a class="mg-name" href="#/students/${esc(x.id)}">${esc(x.name)}</a>`, x.group)}
      ${cell('', `<span>${x.missed.length} ${plural(x.missed.length, 'пропуск', 'пропуска', 'пропусков')} подряд</span>`, missedDates(x.missed))}
      ${cell(x.payment?.state ? '' : 'rt-no', !x.payment?.state ? '<span class="muted">CRM не сообщала</span>' : x.payment.why ? whyPill(PAY.blocked, x.payment.why) : paid(x.payment))}
      <span class="mg-who${c ? '' : ' rt-no'}"${c ? ` title="${esc(contactText(c))}"` : ''}>${c ? `<span>${esc(short(c.at))}, ${esc(c.by)}</span>${said ? `<small class="rt-said">${esc(said)}</small>` : ''}` : '<span class="muted">ещё не связывались</span>'}</span>
      <span class="mg-act">${wa(x.phone || x.parentPhone, x.phone ? 'Написать' : 'Родителю', waText({ ...x, contract: false }))}<button type="button" class="btn sm" data-called>Связался</button></span></div>`;
  };
  const cols = '<div class="mg-cols rt-r" aria-hidden="true"><span>Ученик</span><span>Пропуски</span><span>Оплата</span><span>Последняя связь</span><span></span></div>';
  const todo = list.filter((x) => !x.contacted), done = list.filter((x) => x.contacted);
  return `<section class="pairs-card" id="rtRisk"><div class="mg-h"><h2>Могут уйти</h2><b>${todo.length}</b></div>
    <p class="rt-sub">Не были на двух и больше занятиях подряд и не отпросились.${clients ? ' Связывается менеджер по клиентам, его отметки видны здесь.' : ' Свяжитесь, пока ученик не ушёл.'}</p>
    ${list.length ? cols : ''}${todo.map(row).join('') || `<p class="mg-none">${done.length ? 'Со всеми уже связались.' : 'Сейчас таких нет.'}</p>`}
    ${done.length ? `<details class="rt-d" data-k="done"><summary class="rt-sum"><span>Уже связались, ждём на занятии</span><b>${done.length}</b></summary>${done.map(row).join('')}</details>` : ''}</section>`;
}

// «Почему уходят» и (26.12) «Почему переводят»: одна раскладка — по месяцам числом, причины полосой, раскрыть причину — кто именно
function reasonsHtml({ since, list }, { id, title, verb, skip, none, text, where }) {
  const by = new Map();
  for (const x of list) by.set(x.reason, [...(by.get(x.reason) || []), x]);
  const rows = [...by].sort((a, b) => b[1].length - a[1].length || text(a[0]).localeCompare(text(b[0]), 'ru')), max = rows[0]?.[1].length;
  const months = new Map();
  for (const x of [...list].reverse()) months.set(month(x.at), (months.get(month(x.at)) || 0) + 1);
  return `<section class="pairs-card" id="${id}"><div class="mg-h"><h2>${title}</h2><b>${list.length}</b></div>
    <p class="rt-sub">${verb} с ${esc(short(since))}${list.length ? ': ' + esc([...months].map(([m, n]) => `${m} ${n}`).join(', ')) : ''}. ${skip}</p>
    ${rows.map(([k, l]) => `<details class="rt-d" data-k="${id}-${esc(k)}"><summary class="rt-sum rt-why"><span>${esc(text(k))}</span><i class="rt-bar" aria-hidden="true"><i style="width:${(l.length / max) * 100}%"></i></i><b>${l.length}</b></summary>
      ${l.map((x) => `<div class="mg-row rt-l"><a class="mg-name" href="#/students/${esc(x.id)}">${esc(x.name)}</a><span>${esc(where(x))}</span><span>${esc(x.note)}</span><span>${esc(short(x.at))}</span></div>`).join('')}</details>`).join('')
      || `<p class="mg-none">${none}</p>`}</section>`;
}
const leftHtml = (d) => reasonsHtml(d, { id: 'rtLeft', title: 'Почему уходят', verb: 'Ушли', skip: 'Заморозка и перевод в другую группу не считаются.', none: 'Ушедших нет.', text: reasonText, where: (x) => x.group });
const movesHtml = (d) => reasonsHtml(d, { id: 'rtMoves', title: 'Почему переводят', verb: 'Переведены', skip: 'Объединение групп не считается.', none: 'Переводов нет.',
  text: (k) => MOVE[k] || SYSTEM[k] || 'Причина не указана', where: (x) => `${x.from} → ${x.to}` });

const goalOf = (g) => (g.early ? ['начала до платформы', ''] : g.held !== null ? (g.held ? ['держится', 'green'] : ['не держится', 'red']) : g.cohort ? ['с 4-го месяца', ''] : ['новых нет', '']);
const rtNum = (label, v) => `<span class="rt-n"><small>${label}</small>${v}</span>`;
// 26.12 (Кирилл: «объединенные группы в Удержание… по умолчанию смотреть вместе слитыми, но при нажатии… что бы разделялись»):
// группы, которые учатся вместе (jointWith), одной строкой с суммами; раскрыл — внутри обе группы, как отдельные строки
function pairHtml(a, b) {
  const early = a.early || b.early || !a.cohort || !b.cohort, kept = a.kept + b.kept, cohort = a.cohort + b.cohort;
  const ga = goalOf(a), gb = goalOf(b), goal = ga[0] === gb[0] ? ga : a.held === false || b.held === false ? ['не держится', 'red'] : ga;
  return `<details class="rt-d rt-pair" data-k="pair-${esc(a.id)}"><summary class="rt-sum rt-g">
      <span class="mg-who"><b>${esc(a.title)} + ${esc(b.title)}</b><small>учатся вместе · ${a.month ? a.month + '-й месяц' : 'старт ' + esc(short(a.start))}</small></span>
      ${rtNum('Учатся', a.studying + b.studying)}${rtNum('Ушли', a.gone + b.gone)}${rtNum('Осталось новых', early ? '—' : `${kept} из ${cohort} · ${pct(kept / cohort)}`)}
      <span class="rt-goal">${pill(goal[0], goal[1])}</span></summary>
    <div class="rt-in rt-split">${groupHtml(a)}${groupHtml(b)}</div></details>`;
}

function groupHtml(g) {
  const goal = goalOf(g), num = rtNum;
  const person = (p) => `<a class="rt-row" href="#/students/${esc(p.id)}"><span>${esc(p.fullName)}</span>${pill(p.status === 'left' && p.leftReason ? 'ушёл: ' + reasonText(p.leftReason).toLowerCase() : ST[p.status][0], ST[p.status][1])}</a>`;
  const part = (title, list) => (list.length ? `<h3>${title}: ${list.length}</h3><div class="rt-list">${list.map(person).join('')}</div>` : '');
  return `<details class="rt-d" data-g="${esc(g.id)}" data-k="g-${esc(g.id)}"><summary class="rt-sum rt-g">
      <span class="mg-who"><b>${esc(g.title)}</b><small>${g.month ? g.month + '-й месяц' : 'старт ' + esc(short(g.start))}</small></span>
      ${num('Учатся', g.studying)}${num('Ушли', g.gone)}${num('Осталось новых', g.early || !g.cohort ? '—' : `${g.kept} из ${g.cohort} · ${pct(g.cohort ? g.kept / g.cohort : null)}`)}
      <span class="rt-goal">${pill(goal[0], goal[1])}</span></summary>
    <div class="rt-in">
      ${g.early ? `<p>На платформе группа с ${esc(short(g.since))}, а начала раньше. Кто пришёл в первый месяц и кто успел уйти, платформа не знает, поэтому долю новых не считаем.</p>` : ''}
      <p class="muted">Старт ${esc(short(g.start))}${g.startSource === 'set' ? '' : g.startSource === 'meeting' ? ' (первое занятие на платформе)' : ' (когда завели группу)'}
        <button type="button" class="text-btn" data-start="${esc(g.id)}" data-date="${esc(iso(g.start))}">Изменить старт</button></p>
      ${g.early ? part('Ученики', [...g.people, ...g.late, ...g.transferred]) : `
      ${g.months.length > 1 ? `<h3>Осталось новых по месяцам</h3><div class="table-wrap"><table class="t"><thead><tr><th>Месяц</th><th>Осталось</th></tr></thead><tbody>
        ${g.months.map((m) => `<tr><td>${m.n}-й, с ${esc(short(m.from))}${m.current ? ' <span class="muted small">идёт</span>' : ''}</td><td>${m.cohort ? `${m.kept} из ${m.cohort} · ${pct(m.share)}` : '—'}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${part(`Новые, пришли до ${esc(short(g.firstMonthEnd))}`, g.people)}${part('Не в счёте, пришли позже', g.late)}${part('Не в счёте, переведены из групп, начавших раньше', g.transferred)}`}
    </div></details>`;
}

export async function renderRetention() {
  let d;
  const here = visit();
  try { d = await api('/api/manager/retention'); } catch (e) { return here() && fail(e); }
  if (!here()) return;
  // после отметки или новой даты раскрытое остаётся раскрытым, вписанная дата старта у других групп на месте
  const old = $('#mgRetention');
  const open = [...(old?.querySelectorAll('.rt-d[open]') || [])].map((x) => x.dataset.k);
  const dates = [...(old?.querySelectorAll('.rt-start [name=date]') || [])].map((x) => [x.closest('[data-g]').dataset.g, x.value]);
  const teachers = [...d.byTeacher, ...(d.groups.some((g) => !d.byTeacher.some((t) => t.id === g.teacherId)) ? [null] : [])];
  const block = (t) => {
    const mine = d.groups.filter((g) => (t ? g.teacherId === t.id : !d.byTeacher.some((x) => x.id === g.teacherId)));
    const seen = new Set(), rows = [];
    for (const g of mine) {
      if (seen.has(g.id)) continue;
      const p = g.jointWith && mine.find((x) => x.id === g.jointWith && x.jointWith === g.id);
      seen.add(g.id); if (p) seen.add(p.id);
      const [a, b] = p ? [g, p].sort((x, y) => x.title.localeCompare(y.title, 'ru', { numeric: true })) : [g];
      rows.push(p ? pairHtml(a, b) : groupHtml(g));
    }
    return `<div class="rt-t"><div class="rt-th"><h3>${t ? esc(t.name) : 'Учитель не назначен'}</h3><span>${!t ? 'назначить можно на странице группы' : t.cohort ? `новых осталось ${t.kept} из ${t.cohort} · ${pct(t.kept / t.cohort)}` : ''}</span></div>${rows.join('')}</div>`;
  };
  app.innerHTML = `<main class="tq-page mg-page" id="mgRetention">
    ${riskHtml(d.risk)}
    ${leftHtml(d.left)}
    ${movesHtml(d.moves)}
    <section class="pairs-card" id="rtGroups"><div class="mg-h"><h2>Сколько остаётся у учителей</h2></div>
      <p class="rt-sub">Новые пришли в первый месяц группы. Остался: учится, на заморозке или закончил курс. Порог держится, если с 4-го месяца каждый месяц остаётся больше половины новых.</p>
      ${d.groups.length ? `<div class="mg-cols rt-g" aria-hidden="true"><span>Группа</span><span>Учатся</span><span>Ушли</span><span>Осталось новых</span><span>Порог</span></div>${teachers.map(block).join('')}` : '<p class="mg-none">Групп пока нет.</p>'}</section>
  </main>`;
  const page = $('#mgRetention'), again = onPage(renderRetention);
  // «Изменить старт» — поле даты на месте; пусто и «Сохранить» — снова по первому занятию
  const edit = (b, value = b.dataset.date) => {
    const box = document.createElement('form');
    box.className = 'rt-start';
    box.innerHTML = `<input class="input" type="date" name="date" value="${esc(value)}" aria-label="Дата старта группы"><button class="btn">Сохранить</button><button type="button" class="text-btn" data-r="0">Отмена</button>`;
    b.replaceWith(box);
    box.querySelector('[data-r="0"]').onclick = () => box.replaceWith(b);
    box.onsubmit = async (x) => {
      x.preventDefault();
      try { await api('/api/manager/groups/' + b.dataset.start + '/start', { method: 'PUT', body: { date: box.date.value } }); toast('Старт группы сохранён'); box.remove(); again(); } catch (err) { toast(err.message); }
    };
    return box;
  };
  app.onclick = async (e) => {
    const s = e.target.closest('[data-start]');
    if (s) return edit(s).date.focus();
    const c = e.target.closest('[data-called]');
    if (!c) return;
    const x = d.risk.list.find((r) => r.id === c.closest('[data-risk]').dataset.risk);
    if (await askContact(x.id, x.name, '/api/manager')) again();
  };
  for (const x of page.querySelectorAll('.rt-d')) x.open = open.includes(x.dataset.k);
  for (const [id, value] of dates) { const b = page.querySelector(`[data-start="${CSS.escape(id)}"]`); if (b) edit(b, value); }
}

// ───────── Подмены (08.12, Кирилл: «подмену назначает менеджер с согласия учителя. Либо можно высветить учителям другим в уведомлениях,
// что нужно подменить учителя в такой-то группе»). Занятия всех групп на неделю по дням; «Нужна подмена» — попросить одного учителя
// или всех (берёт первый). Учитель отвечает кнопкой в колокольчике, ответ приходит менеджеру в колокольчик. Журнал — кто кого подменял.
// Как устроено на сервере: server/services/substitutions.js
const SUB = {
  asked: (s) => [s.askedTo ? `просили: ${s.askedToName}, ждём ответа` : 'попросили всех, ждём, кто возьмёт', ''],
  accepted: (s) => [`ведёт ${s.teacher?.name || ''}`, 'green'],
  declined: (s) => [`${s.askedToName} не может`, 'red'],
};
export async function renderSubs() {
  let d;
  const here = visit();
  try { d = await api('/api/manager/subs'); } catch (e) { return here() && fail(e); }
  if (!here()) return;
  const again = onPage(renderSubs);
  const days = new Map();
  for (const x of d.sessions) { const k = cap(date(x.at)); if (!days.has(k)) days.set(k, []); days.get(k).push(x); }
  const row = (x) => {
    const s = x.sub && x.sub.status !== 'cancelled' ? x.sub : null;
    const st = s ? SUB[s.status](s) : null;
    const act = !s || s.status === 'declined' ? `<button type="button" class="btn" data-ask="${esc(x.groupId)}|${x.slot}">${s ? 'Попросить другого' : 'Нужна подмена'}</button>`
      : `<button type="button" class="text-btn" data-cancel="${esc(s.id)}">Отменить</button>`;
    return `<div class="mg-row"><span class="mg-who"><b>${time(x.at)} · ${esc(x.group)}</b><small>${esc([x.teacher?.name || 'учитель не назначен', x.room ? 'аудитория ' + x.room : '', lessonShort(x.lesson)].filter(Boolean).join(' · '))}</small></span>
      <span class="sb-st">${st ? pill(st[0], st[1]) : ''}</span><span class="mg-act">${act}</span></div>`;
  };
  app.innerHTML = `<main class="tq-page mg-page" id="mgSubs">
    <p class="muted">Учитель не может провести занятие — нажмите «Нужна подмена» и выберите, кого попросить, или попросите всех учителей. Им придёт уведомление с кнопками, ответ придёт вам в колокольчик. Согласившемуся группа открывается в кабинете на день занятия.</p>
    <section class="pairs-card">${[...days].map(([day, list]) => `<div class="mg-lesson"><div class="mg-lesson-h"><b>${esc(day)}</b></div>${list.map(row).join('')}</div>`).join('')
      || '<p class="mg-none">На неделю занятий нет: у групп не задано расписание.</p>'}</section>
    ${d.journal.length ? `<details class="lp-more"><summary>Журнал подмен: ${d.journal.length}</summary><div class="rt-list">${d.journal.map((s) => `<div class="mg-row"><span class="mg-who"><b>${esc(short(s.at))}, ${time(s.at)} · ${esc(s.group || '')}</b><small>${esc(`вёл(а) ${s.teacher?.name || ''}${s.fromTeacher ? ' вместо ' + s.fromTeacher.name : ''} · попросил(а) ${s.askedBy}`)}</small></span></div>`).join('')}</div></details>` : ''}
  </main>`;
  app.onclick = async (e) => {
    const c = e.target.closest('[data-cancel]');
    if (c) { c.disabled = true; try { await api('/api/manager/subs/' + c.dataset.cancel + '/cancel', { method: 'POST', body: {} }); toast('Просьба отменена: учитель узнает'); } catch (x) { toast(x.message); } return again(); }
    const a = e.target.closest('[data-ask]');
    if (!a) return;
    const [groupId, slot] = a.dataset.ask.split('|');
    const x = d.sessions.find((s) => s.groupId === groupId && String(s.slot) === slot);
    askDialog(x, d.teachers.filter((t) => t.id !== x.teacher?.id && t.id !== x.sub?.askedTo), again);
  };
}

// «Отзывы» (26.12, Кирилл: «менеджерам в категорию обучения вкладку для чтения отзывов добавить… могли отвечать на отзывы клиентов»;
// docs/UX.md §5з73). Новые сверху; новые отмечены, пока страница открыта (как в почте), открыл — прочитаны у всех менеджеров.
// Ответ — на месте, под отзывом; ученик видит его в своём кабинете. Как устроено на сервере: server/services/reviews.js
const stars = (n) => `<span class="rv-stars" role="img" aria-label="оценка ${n} из 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
export async function renderReviews() {
  let d;
  const here = visit();
  try { d = await api('/api/manager/reviews'); } catch (e) { return here() && fail(e); }
  if (!here()) return;
  const again = onPage(renderReviews);
  const card = (id) => (location.pathname.startsWith('/manager/') ? '/manager/students/' : '/teacher/students/') + encodeURIComponent(id);
  // фильтр — только по тем группам и учителям, о ком есть отзывы; один выбор — кнопки не нужны
  const uniq = (key) => [...new Map(d.items.filter((x) => x[key]).map((x) => [x[key].id, x[key].title || x[key].name])).entries()];
  const groupsF = uniq('group'), teachersF = uniq('teacher');
  const opt = (list, all) => `<option value="">${all}</option>${list.map(([id, t]) => `<option value="${esc(id)}">${esc(t)}</option>`).join('')}`;
  const item = (x) => `<article class="rv-item${x.read ? '' : ' is-new'}" data-g="${esc(x.group.id || '')}" data-t="${esc(x.teacher?.id || '')}">
      <div class="rv-head">${stars(x.rating)}<a class="mg-name" href="${card(x.student.id)}">${esc(x.student.name)}</a>${x.read ? '' : pill('новый', 'lime')}<time>${esc(short(x.at))}, ${time(x.at)}</time></div>
      <small class="rv-sub">${esc([x.group.title, x.teacher ? 'ведёт ' + x.teacher.name : ''].filter(Boolean).join(' · '))}</small>
      <p class="rv-text">${esc(x.text)}</p>
      ${x.reply ? `<div class="rv-reply"><small>Ответ${x.reply.by ? ': ' + esc(x.reply.by) : ''}, ${esc(short(x.reply.at))}${x.reply.seen ? ' · ученик прочитал' : ''}</small><p>${esc(x.reply.text)}</p></div>` : ''}
      <button type="button" class="${x.reply ? 'text-btn' : 'btn'}" data-reply="${esc(x.id)}" aria-expanded="false">${x.reply ? 'Изменить ответ' : 'Ответить'}</button>
      <form class="rv-form" data-for="${esc(x.id)}" hidden><label class="field"><span>Ответ ученику</span><textarea class="input" name="text" rows="3" maxlength="1000" required>${esc(x.reply?.text || '')}</textarea></label>
        <p class="field-error" aria-live="polite"></p><div class="mg-act"><button type="button" class="text-btn" data-cancel>Отмена</button><button class="btn">Отправить</button></div></form>
    </article>`;
  app.innerHTML = `<main class="tq-page mg-page" id="mgReviews">
    <p class="muted">Отзывы учеников о курсе, новые сверху. Ответ ученик увидит в своём кабинете, под отзывом.</p>
    ${d.items.length > 1 && (groupsF.length > 1 || teachersF.length > 1) ? `<div class="rv-bar">${groupsF.length > 1 ? `<select class="input" id="rvG" aria-label="Группа">${opt(groupsF, 'Все группы')}</select>` : ''}${teachersF.length > 1 ? `<select class="input" id="rvT" aria-label="Учитель">${opt(teachersF, 'Все учителя')}</select>` : ''}</div>` : ''}
    <section class="pairs-card" id="rvList">${d.items.map(item).join('') || '<p class="mg-none">Отзывов пока нет. Ученик оставляет отзыв в своём кабинете, в «Профиле».</p>'}</section>
  </main>`;
  // открыли — прочитаны: число у пункта меню уходит сразу, отметки «новый» видны, пока страница открыта
  if (d.unread) api('/api/manager/reviews/read', { method: 'POST', body: { until: d.items[0].at } }).then(() => dispatchEvent(new CustomEvent('reviews-count', { detail: 0 })), lost);
  const filter = () => {
    const g = $('#rvG')?.value || '', t = $('#rvT')?.value || '';
    app.querySelectorAll('.rv-item').forEach((el) => { el.hidden = (g && el.dataset.g !== g) || (t && el.dataset.t !== t); });
  };
  app.querySelector('.rv-bar')?.addEventListener('change', filter);
  app.onclick = (e) => {
    const b = e.target.closest('[data-reply]');
    if (b) { const f = app.querySelector(`.rv-form[data-for="${b.dataset.reply}"]`); f.hidden = false; b.hidden = true; f.text.focus(); return; }
    const c = e.target.closest('[data-cancel]');
    if (c) { const f = c.closest('form'); f.hidden = true; const r = app.querySelector(`[data-reply="${f.dataset.for}"]`); r.hidden = false; r.focus(); }
  };
  app.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, send = f.querySelector('button:not([type])'), err = f.querySelector('.field-error');
    if (send.disabled) return;
    if (!f.text.value.trim()) { err.textContent = 'Напишите ответ'; f.text.focus(); return; }
    send.disabled = true;
    try { await api(`/api/manager/reviews/${encodeURIComponent(f.dataset.for)}/reply`, { method: 'POST', body: { text: f.text.value } }); toast('Ответ отправлен: ученик увидит его в кабинете'); again(); } catch (x) { lost(x); err.textContent = x.message; send.disabled = false; }
  };
}

function askDialog(x, teachers, after) {
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="sbT">
    <h2 id="sbT">Нужна подмена</h2><p><b>${esc(x.group)}</b>, ${esc(date(x.at))}, ${time(x.at)}${x.teacher ? ` · ведёт ${esc(x.teacher.name)}` : ''}</p>
    <label class="field"><span>Кого попросить</span><select class="input" name="to"><option value="">Всех учителей: возьмёт первый</option>${teachers.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select></label>
    <p class="field-error" id="sbErr" aria-live="polite"></p>
    <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">Попросить</button></div></form>`;
  document.body.append(wrap);
  const f = wrap.querySelector('form'), close = () => wrap.remove();
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) close(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  f.to.focus();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button:not([type])'); btn.disabled = true;
    try {
      await api('/api/manager/subs', { method: 'POST', body: { groupId: x.groupId, slot: x.slot, teacherId: f.to.value || null } });
      close();
      toast(f.to.value ? 'Просьба отправлена: ответ придёт в колокольчик' : 'Попросили всех учителей: кто возьмёт — придёт в колокольчик', 6000);
      after();
    } catch (er) { btn.disabled = false; const el = wrap.querySelector('#sbErr'); el.textContent = er.message; el.classList.add('show'); }
  };
}

// ───────── Группы (22.12, Кирилл: «надо, что бы менеджер имел возможность создания групп и полный контроль»): из CRM группы
// тогда не приходили (с 24.12 приходят). Здесь только управление: преподаватель, расписание, урок, старт, архив.
// Уроки, журнал и место в программе — у учителя в его кабинете
const SLOT_DAYS = { '135': 'пн, ср, пт', '246': 'вт, чт, сб' };
const END = { '17:00': '18:30', '19:00': '20:30' };
const slotId = (sch) => (sch.length === 3 ? sch.map((x) => x.d).join('') + '-' + sch[0].t : '');
const WEEK = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const schedLine = (sch) => (!sch.length ? 'расписание не задано' : SLOT_DAYS[slotId(sch).slice(0, 3)] && sch.every((x) => x.t === sch[0].t) ? SLOT_DAYS[slotId(sch).slice(0, 3)] + ', ' + sch[0].t : sch.map((x) => WEEK[x.d - 1] + ' ' + x.t).join(', '));
const people = (n) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'ученик' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'ученика' : 'учеников');
// 22.12: смена из 4 (пн-ср-пт или вт-чт-сб, 17:00 или 19:00); 26.12 (Кирилл: «в какой аудитории занимается группа вместе с графиком»):
// выбор — смена и аудитория одним полем («135-17:00@1»); занятая аудитория видна с названием группы, но не выбирается
const slotText = (s) => `${SLOT_DAYS[s.id.slice(0, 3)]}, ${s.t}–${END[s.t]}`;
const schedFields = (slots, sch = [], room = null) => {
  const cur = slotId(sch), own = slots.find((s) => s.id === cur), odd = sch.length && !own;
  return `<label class="field"><span>Расписание и аудитория</span><select class="input" name="slot">
    ${odd ? `<option value="old" selected>${esc(schedLine(sch))} (старое: выберите смену)</option>` : ''}<option value="">Пока без расписания</option>
    ${own && !room ? `<option value="${cur}" selected>${slotText(own)} · аудитория не указана</option>` : ''}
    ${slots.flatMap((s) => s.rooms.map((r) => `<option value="${s.id}@${r.id}"${s.id === cur && r.id === room ? ' selected' : ''}${r.free ? '' : ' disabled'}>${slotText(s)} · аудитория ${r.id}${r.free ? '' : ' · занята' + (r.by ? ': ' + esc(r.by) : '')}</option>`)).join('')}
  </select></label>`;
};
const schedOf = (f) => { const v = f.slot.value.split('@')[0]; return v === 'old' ? null : v ? [...v.slice(0, 3)].map((d) => ({ d: Number(d), t: v.slice(4) })) : []; };
const roomOf = (f) => f.slot.value.split('@')[1] || null;
const teacherSelect = (list, cur) => `<option value="">Не назначен</option>` + list.map((t) => `<option value="${esc(t.id)}"${t.id === cur ? ' selected' : ''}>${esc(t.name)}</option>`).join('');

// Страница перерисовывается после «Сохранить» в одной форме: вписанное в других, ещё не сохранённых, остаётся (25.12).
// Помним только поля, которые человек трогал; form — форма, которую сейчас сохранили: её значения уже с сервера
const touched = (root) => { for (const t of ['input', 'change']) root.addEventListener(t, (e) => { if (e.target.form && e.target.name) e.target.dataset.touched = '1'; }); };
const unsaved = (root, form) => [...(root?.querySelectorAll('[data-touched]') || [])].filter((f) => f.form !== form).map((f) => [f.form.id, f.name, f.value]);
const putBack = (list, formId) => { for (const [id, name, value] of list) {
  const f = (!formId || id === formId) && document.getElementById(id)?.elements[name];
  if (f && (f.tagName !== 'SELECT' || [...f.options].some((o) => o.value === value && !o.disabled))) { f.value = value; f.dataset.touched = '1'; }
} };

// 26.12 (Кирилл: «Над страницей „Группы“ тоже надо поработать», docs/UX.md §5з67): таблица «кто ведёт, когда, на каком уроке, сколько учеников».
// Чего не хватает — плашкой в той колонке, где должно стоять. Строка ведёт на страницу группы, настраивают там
const when = (sch) => (SLOT_DAYS[slotId(sch).slice(0, 3)] ? [SLOT_DAYS[slotId(sch).slice(0, 3)], sch[0].t + (END[sch[0].t] ? '–' + END[sch[0].t] : '')] : [schedLine(sch), '']);
const startText = (t) => 'старт ' + short(t);
// 26.12: даты группы в строке (Кирилл: «сразу в таблице группы надо отображать Старт и окончание, что бы не надо было заходить внутрь»)
const year = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, year: 'numeric' }).replace(/\D/g, '');
const dayText = (t) => short(t) + (year(t) !== year(Date.now()) ? ' ' + year(t) : '');
const wdText = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'long' });
const roomText = (g) => (g.room ? 'аудитория ' + g.room : 'аудитория не указана');
function groupRow(g, d) {
  const name = (id) => d.teachers.find((t) => t.id === id)?.name || 'сотрудник';
  const cell = (cls, main, sub = '') => `<span class="mg-who ${cls}">${main}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`;
  const miss = (text) => (g.archived ? '<span class="muted">не указано</span>' : pill(text, g.planned ? 'orange' : 'red')); // до старта ещё есть время: жёлтая
  const mate = g.jointWith && d.groups.find((x) => x.id === g.jointWith)?.title;
  const [days, hours] = when(g.schedule), dt = g.dates || {};
  const day = (label, t) => `<span class="mg-who mg-g-d"><span><i>${label} </i>${t ? esc(dayText(t)) : '<span class="muted">—</span>'}</span></span>`;
  return `<a class="mg-row" href="#/groups/${esc(g.id)}">
    ${cell('mg-g-title', `<b class="mg-name">${esc(g.title)}</b>`, [g.planned && !g.archived ? startText(g.startsAt) : '', mate ? 'вместе с ' + mate : ''].filter(Boolean).join(' · '))}
    ${cell('', g.teacherId ? `<span>${esc(name(g.teacherId))}</span>` : miss('назначьте преподавателя'), g.supportId ? 'саппорт ' + name(g.supportId) : '')}
    ${cell('', days && g.schedule.length ? `<span class="mg-g-when">${esc([days, hours].filter(Boolean).join(' · '))}</span>` : miss('укажите расписание'), g.schedule.length ? roomText(g) : '')}
    ${day('старт', dt.start)}${day('окончание', dt.end)}
    ${cell('', g.unplaced ? miss('укажите урок') : `<span>${esc(g.lesson?.name || 'курс пройден')}</span>`, [dt.next && g.lesson ? wdText(dt.next) : '', g.lesson?.title].filter(Boolean).join(' · '))}
    <span class="mg-g-n">${g.count}<i> ${people(g.count).split(' ')[1]}</i></span></a>`;
}
const GROUP_COLS = '<div class="mg-cols" aria-hidden="true"><span>Группа</span><span>Преподаватель</span><span>Расписание</span><span>Старт</span><span>Окончание</span><span>Следующий урок</span><span class="mg-g-n">Ученики</span></div>';

export async function renderGroups(id) {
  if (id) return renderGroup(id);
  let d;
  const here = visit();
  let hol;
  try { [d, hol] = await Promise.all([api('/api/manager/groups'), api('/api/manager/holidays')]); } catch (e) { return here() && fail(e); }
  if (!here()) return;
  const now = d.groups.filter((g) => !g.planned), soon = d.groups.filter((g) => g.planned), rows = (l) => l.map((g) => groupRow(g, d)).join('');
  app.innerHTML = `<main class="tq-page mg-page" id="mgGroups">
    <section class="pairs-card mg-g"><div class="mg-h"><h2>Группы <span>${now.length}</span></h2><button type="button" class="text-btn" id="mgHolGo">Каникулы</button><button type="button" class="btn" id="mgNew">Создать группу</button></div>
      ${now.length ? GROUP_COLS + rows(now) : `<p class="mg-none">${soon.length ? 'Сейчас ни одна группа не учится.' : 'Групп пока нет. Они сами появятся здесь из CRM.'}</p>`}
    </section>
    ${soon.length ? `<section class="pairs-card mg-g" id="mgSoon"><div class="mg-h"><h2>Ещё не начались <span>${soon.length}</span></h2></div>${now.length ? '' : GROUP_COLS}${rows(soon)}</section>` : ''}
    ${holidaysHtml(hol.list)}
    <details class="pairs-card mg-g mg-fold" id="mgArch"><summary><b>Архив</b></summary><div><p class="mg-none">Загрузка…</p></div></details>
  </main>`;
  $('#mgNew').onclick = () => newGroupDialog(d);
  // блок «Каникулы» стоит под всеми группами, его не находили (02.01): сверху переход к нему
  $('#mgHolGo').onclick = () => { $('#mgHol').scrollIntoView({ block: 'center' }); $('#mgHolF').from.focus({ preventScroll: true }); };
  holidayClicks(hol.list, onPage(() => renderGroups()));
  // архив последним на странице: раскрывается вниз и ничего не сдвигает; грузится, только когда его открыли
  const arch = $('#mgArch');
  arch.ontoggle = async () => {
    if (!arch.open) return;
    const box = arch.querySelector('div');
    try { const r = await api('/api/manager/groups?archived=1'), old = r.groups.filter((g) => g.archived); box.innerHTML = old.map((g) => groupRow(g, r)).join('') || '<p class="mg-none">В архиве пусто.</p>'; }
    catch (e) { lost(e); box.innerHTML = `<p class="mg-none">${esc(e.message)}</p>`; }
  };
}

// Каникулы школы (26.12, Кирилл: «Надо добавить механику каникул… выходные с 31 по 3 включительно и 4 уже учимся снова»): периоды
// у всех групп сразу; занятия, следующий урок и окончание сдвигаются сами (server/services/sessions.js). Прошедшие не показываем
const today = () => new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);
const isoDay = (v) => new Date(v + 'T12:00:00+06:00').getTime();
const holidaysHtml = (list) => `<section class="pairs-card" id="mgHol"><div class="mg-h"><h2>Каникулы</h2></div>
  ${list.map((x, i) => (x.to < today() ? '' : `<div class="mg-row"><span class="mg-who"><b>${esc(short(isoDay(x.from)) + (x.to === x.from ? '' : ' – ' + dayText(isoDay(x.to))))}</b><small>${esc(x.title || 'без названия')}</small></span><button type="button" class="text-btn" data-hol="${i}">Убрать</button></div>`)).join('')}
  <form class="mg-hol-f" id="mgHolF" novalidate><label class="field"><span>С</span><input class="input" type="date" name="from" required></label><label class="field"><span>По (включительно)</span><input class="input" type="date" name="to" required></label>
    <label class="field"><span>Название</span><input class="input" name="title" maxlength="40" placeholder="Например, Новый год" autocomplete="off"></label><button class="action secondary">Добавить</button></form>
  <p class="mg-none">В эти дни занятий нет: уроки, даты и окончание групп сдвигаются сами.</p></section>`;
function holidayClicks(list, again) {
  // список берём заново: другой менеджер мог поменять каникулы, пока страница открыта (27.12)
  const same = (a) => (b) => a.from === b.from && a.to === b.to;
  const save = async (change, ok) => { try { await api('/api/manager/holidays', { method: 'PUT', body: { list: change((await api('/api/manager/holidays')).list) } }); toast(ok); again(); } catch (x) { lost(x); toast(x.message); document.querySelectorAll('#mgHol [data-hol]').forEach((b) => { b.disabled = false; }); } };
  $('#mgHol').addEventListener('click', (e) => { const b = e.target.closest('[data-hol]'); if (b) { b.disabled = true; save((now) => now.filter((x) => !same(list[Number(b.dataset.hol)])(x)), 'Каникулы убраны'); } });
  const f = $('#mgHolF');
  f.onsubmit = (e) => {
    e.preventDefault();
    if (!f.from.value) return toast('Укажите, с какого дня каникулы');
    save((now) => [...now, { from: f.from.value, to: f.to.value || f.from.value, title: f.title.value }], 'Каникулы добавлены: даты групп пересчитаны');
  };
}

// Группы приходят из CRM, создают их здесь редко: окно, а не форма над списком
function newGroupDialog(d) {
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<form class="dialog" id="mgNewForm" role="dialog" aria-modal="true" aria-labelledby="ngT" novalidate><h2 id="ngT">Создать группу</h2>
    <p>Группа появится и в CRM. Учеников добавляют в CRM, здесь они встанут в группу сами.</p>
    <label class="field"><span>Название</span><input class="input" name="title" maxlength="60" autocomplete="off"></label>
    <label class="field"><span>Преподаватель</span><select class="input" name="teacher">${teacherSelect(d.teachers, '')}</select></label>
    ${schedFields(d.slots)}
    <label class="field"><span>С какого урока начинает</span><select class="input" name="position">${lessonOptions('html/01')}</select></label>
    <p class="field-error" id="ngErr" aria-live="polite"></p>
    <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">Создать группу</button></div></form>`;
  document.body.append(wrap);
  const f = wrap.querySelector('form'), field = f.querySelector('[name=title]'), close = () => wrap.remove(), err = (t) => { const e = wrap.querySelector('#ngErr'); e.textContent = t; e.classList.add('show'); };
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) close(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  field.focus();
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!field.value.trim()) { err('Впишите название группы'); return field.focus(); }
    const b = f.querySelector('button.action:not(.secondary)'), sch = schedOf(f); // просто 'button' — это кнопка своего списка (web/app/select.js)
    b.disabled = true;
    try {
      const g = await api('/api/manager/groups', { method: 'POST', body: { title: field.value, position: f.position.value, teacherId: f.teacher.value || null, schedule: sch.length ? sch : undefined, room: roomOf(f) } });
      close();
      toast('Группа создана' + (g.crmReply && !g.crmReply.ok ? '. В CRM не ушло: ' + g.crmReply.error : ''));
      location.hash = '#/groups/' + g.id;
    } catch (x) { b.disabled = false; lost(x); err(x.message); }
  };
}

// 24.12, группы из CRM: в CRM указан сотрудник, которого в LMS не узнали по имени — менеджер выбирает его здесь один раз, дальше связь сама
const crmWho = (crmName, chosen) => (crmName && !chosen ? `Выберите, как в CRM: ${crmName}` : '');
// Страница группы (26.12, docs/UX.md §5з68): сверху четыре поля, без которых группа не учится (выбрал — сохранено), ниже ученики;
// редкое свёрнуто последним блоком: раскрывается вниз и ничего не сдвигает
async function renderGroup(id, left = [], focus = '') {
  let g;
  const here = visit();
  try { g = await api('/api/manager/groups/' + encodeURIComponent(id)); } catch (e) { return here() && fail(e); }
  if (!here()) return;
  const rareOpen = $('#mgGroup')?.dataset.id === g.id && $('#mgRare')?.open;
  const sessOpen = $('#mgGroup')?.dataset.id === g.id && $('#mgSess')?.open;
  const again = onPage(() => renderGroup(id, unsaved($('#mgGroup'), saved), document.activeElement?.closest('[data-f]')?.dataset.f));
  const pick = (key, label, inner, note, miss) => `<label class="field" data-f="${key}"><span>${label}</span>${inner}<small${miss && !g.archived ? ' class="mg-miss"' : ''}>${esc((!g.archived && miss) || note)}</small></label>`;
  const staffPick = (key, list, cur, other) => `<select class="input" id="${key}">${teacherSelect((!cur || list.some((t) => t.id === cur) ? list : [...list, { id: cur, name: 'сотрудник' }]).filter((t) => t.id !== other), cur)}</select>`;
  // нынешнего урока может не быть в списке (второй месяц HTML&CSS, два направления сразу, курс пройден): он первой строкой, выбрать его нельзя
  const options = lessonOptions(g.lesson?.id || ''), listed = g.lesson?.id && options.includes(`value="${g.lesson.id}"`);
  const nowAt = g.unplaced ? 'Выберите урок' : g.lesson ? [g.lesson.name, g.lesson.title].filter(Boolean).join('. ') : 'Курс пройден';
  const rare = (title, text, control) => `<div class="mg-set"><div><b>${title}</b><small>${text}</small></div>${control}</div>`;
  const form = (fid, control, button) => `<form id="${fid}">${control}<button class="action secondary">${button}</button></form>`;
  const waiting = (name, label) => `<select class="input" name="${name}" aria-label="${label}"><option value="">Загрузка…</option></select>`;
  app.innerHTML = `<main class="tq-page mg-page" id="mgGroup" data-id="${esc(g.id)}">
    <a class="mg-back" href="#/groups">← Все группы</a>
    <header class="mg-head"><h1>${esc(g.title)}</h1><p>${esc([people(g.students.length), g.dates?.start ? 'старт ' + dayText(g.dates.start) : '', g.dates?.end ? 'окончание ' + dayText(g.dates.end) : '', g.jointTitle ? 'учится вместе с ' + g.jointTitle : ''].filter(Boolean).join(' · '))}</p></header>
    ${g.archived ? '<section class="pairs-card"><div class="mg-h"><span>Группа в архиве: преподаватель её не видит, прогресс учеников сохранён.</span><button type="button" class="btn" id="mgArchive">Вернуть из архива</button></div></section>'
      : g.planned ? `<section class="pairs-card"><div class="mg-h"><span>Группа ещё не началась: до ${esc(short(g.startsAt))} преподаватель её не видит.</span></div></section>` : ''}
    <section class="card mg-form mg-main">
      ${pick('teacher', 'Преподаватель', staffPick('mgTeacher', g.teachers, g.teacherId, g.supportId), 'Ведёт уроки, группа у него в кабинете', g.teacherId ? '' : crmWho(g.crmMentor, g.teacherId) || 'Не назначен: уроки вести некому')}
      ${pick('support', 'Саппорт', staffPick('mgSupport', g.supports || [], g.supportId, g.teacherId), g.supportId ? 'Проверяет работы и посещаемость' : 'Можно не назначать', crmWho(g.crmSupport, g.supportId))}
      <div id="mgSched" data-f="slot">${schedFields(g.slots, g.schedule, g.room)}<small${(g.schedule.length && g.room) || g.archived ? '' : ' class="mg-miss"'}>${g.archived ? 'Занятое время не выбирается' : !g.schedule.length ? 'Не указано: занятий у учеников не видно' : !g.room ? 'Аудитория не указана: выберите смену с аудиторией' : `Аудитория ${esc(g.room)}. Занятое время не выбирается`}</small></div>
      ${pick('lesson', 'Следующий урок', `<select class="input" id="mgPos">${listed ? '' : `<option value="" selected disabled>${esc(nowAt)}</option>`}${options}</select>`, g.dates?.next && g.lesson ? cap(wdText(g.dates.next)) + ', ' + time(g.dates.next) + ' · сдвигается сам' : 'Сдвигается сам, когда урок проведён', g.unplaced ? 'Не указан: у учеников «0 уроков»' : '')}
    </section>
    <section class="pairs-card" id="mgPupils"><div class="mg-h"><h2>Ученики <span>${g.students.length}</span></h2>${g.students.length ? `<a class="btn" href="#/students?group=${esc(g.id)}">Телефоны и оплата</a>` : ''}</div>
      ${g.students.length ? `<div class="mg-names">${g.students.map((s) => `<a href="#/students/${esc(s.id)}"><b class="mg-name">${esc(s.fullName)}</b>${s.modeSet && s.mode !== 'class' ? `<small>${esc(MODE[s.mode] || '')}</small>` : ''}</a>`).join('')}</div>` : '<p class="mg-none">Учеников пока нет.</p>'}
      <p class="mg-none">${g.crm ? 'Состав приходит из CRM: новых учеников добавляют там.' : 'Добавить ученика: <a class="me-link" href="#/students?group=none">«Без группы»</a>, кнопка «В группу».'}</p>
    </section>
    ${!g.archived ? `<details class="pairs-card mg-fold" id="mgSess"${sessOpen ? ' open' : ''}><summary><b>Перенести или отменить занятие</b><small>${esc(g.jointTitle ? 'сразу у обеих групп, преподавателю придёт уведомление' : 'преподавателю придёт уведомление')}</small></summary><div id="gSess"${g.schedule.length ? ' hidden' : ''}>${g.schedule.length ? '' : '<p class="muted">Сначала выберите расписание: занятия появятся здесь.</p>'}</div></details>` : ''}
    <details class="pairs-card mg-fold" id="mgRare"${rareOpen ? ' open' : ''}><summary><b>Редкие настройки</b><small>название, старт, совместные занятия, второй месяц HTML&amp;CSS${g.crm && !g.archived ? ', связь с прежней группой' : ''}${g.archived ? '' : ', архив'}</small></summary>
      ${rare('Название', g.crm ? 'Изменится и в CRM.' : 'Видят преподаватель и ученики.', form('mgTitle', `<input class="input" name="title" maxlength="60" aria-label="Название" value="${esc(g.title)}">`, 'Сохранить'))}
      ${rare('Старт группы', 'Если дата ещё впереди, преподаватель до неё группу не видит.', form('mgStart', `<input class="input" type="date" name="startsOn" aria-label="Старт группы" required value="${g.startsAt ? iso(g.startsAt) : ''}">`, 'Сохранить'))}
      ${rare('Учится вместе с', 'Две группы в одной аудитории, одна трансляция. Посещаемость и прогресс у каждой свои.', form('mgJoint', waiting('jointWith', 'Учится вместе с'), 'Сохранить'))}
      <label class="mg-set"><div><b>Второй месяц HTML&amp;CSS</b><small>Ещё 13 занятий. Группе, которая ушла дальше, они засчитаются пройденными.</small></div><input type="checkbox" id="mgStretch"${g.stretch ? ' checked' : ''}></label>
      ${g.crm && !g.archived ? rare('Связать с прежней группой', 'Группа уже была здесь под другим названием: ученики перейдут в прежнюю, уроки и прогресс сохранятся, эта уйдёт в архив.', form('mgLinkF', waiting('groupId', 'Прежняя группа'), 'Связать'))
        + rare('Поменять местами', 'Связали не ту группу: названия, преподаватели и ученики поменяются, уроки и расписание останутся.', form('mgSwapF', waiting('groupId', 'Поменять местами с группой'), 'Поменять')) : ''}
      ${g.archived ? '' : rare('Архив', 'Группа закончила учиться. Прогресс учеников сохранится, группу можно вернуть.', '<button type="button" class="action danger" id="mgArchive">Отправить в архив</button>')}
    </details>
  </main>`;
  // crmReply: изменение сохранено в LMS, а CRM его не приняла — сказать об этом, а не молча разойтись
  // Пока ответа нет, второй запрос не уходит (двойное нажатие); отказ → false: выбор на странице вернуть как был
  let busy = false, saved = null;
  const send = async (path, method, body, ok, from = null) => { if (busy) { toast('Подождите: сохраняется предыдущее изменение'); return false; } busy = true; try { const r = await api('/api/manager/groups/' + g.id + path, { method, body }); toast(r?.crmReply && !r.crmReply.ok ? ok + '. В CRM не ушло: ' + r.crmReply.error : ok); saved = from; again(); return true; } catch (x) { toast(x.message); return false; } finally { busy = false; } };
  // списки групп приходят отдельно: до ответа «Сохранить» выключена, иначе «Загрузка…» сохранялась как «отдельно» и пара групп разъединялась
  const wait = (f, load, first, list) => {
    const b = f.querySelector('button.action'), sel = f.querySelector('select'); b.disabled = true;
    load.then((r) => { sel.innerHTML = `<option value="">${first(r)}</option>` + list(r).map((x) => `<option value="${esc(x.id)}"${x.id === g.jointWith && f.id === 'mgJoint' ? ' selected' : ''}>${esc(x.label || x.title)}</option>`).join(''); b.disabled = false; putBack(left, f.id); })
      .catch((x) => { sel.querySelector('option').textContent = 'Не загрузилось: обновите страницу'; toast(x.message); });
  };
  touched($('#mgGroup'));
  // занятия на две недели (27.12): грузятся, когда открыли; после отмены или переноса даты группы сверху пересчитываются
  const sess = $('#mgSess'), sessBase = '/api/manager/groups/' + g.id;
  if (sess) { sess.ontoggle = () => { if (sess.open && g.schedule.length) loadSess(sessBase); }; sess.onclick = async (e) => { if (e.target.closest('#gSess') && await sessAct(sessBase, e) === 'saved') again(); }; }
  putBack(left);
  if (focus) setTimeout(() => { const s = $(`#mgGroup [data-f="${focus}"] select`); (s?._mlBtn || s)?.focus({ preventScroll: true }); }); // свой список (select.js) появляется следом за страницей
  // выбор сохраняется сразу; сервер отказал — на месте прежнее значение
  const choose = (sel, run) => { const was = sel.value; sel.onchange = async () => { if (!await run(sel.value)) sel.value = was; }; };
  choose($('#mgTeacher'), (v) => send('/teacher', 'PUT', { teacherId: v || null }, v ? 'Преподаватель сохранён' : 'Преподаватель снят с группы'));
  choose($('#mgSupport'), (v) => send('/support', 'PUT', { supportId: v || null }, v ? 'Саппорт сохранён' : 'Саппорт снят с группы'));
  choose($('#mgSched [name=slot]'), () => { const sch = schedOf({ slot: $('#mgSched [name=slot]') }); return sch ? send('/schedule', 'PUT', { schedule: sch, room: roomOf({ slot: $('#mgSched [name=slot]') }) }, sch.length ? 'Расписание сохранено' : 'Расписание убрано') : false; });
  choose($('#mgPos'), async (v) => {
    const to = $('#mgPos').selectedOptions[0].textContent;
    // место уже есть: смена переписывает пройденное, поэтому с вопросом
    if (!g.unplaced && !await confirmDialog({ title: 'Сменить следующий урок?', text: `<p>«${esc(g.title)}»: сейчас ${esc(nowAt)}, будет ${esc(to)}. Всё раньше по курсу станет пройденным, остальное непройденным.${g.jointTitle ? ` У группы «${esc(g.jointTitle)}», которая учится вместе с ней, урок меняют отдельно.` : ''}</p>`, ok: 'Сменить урок' })) return false;
    return send('', 'PATCH', { position: v }, 'Следующий урок сохранён');
  });
  const on = (fid, run) => { const f = $('#' + fid); if (f) f.onsubmit = (e) => { e.preventDefault(); run(f); }; };
  on('mgTitle', (f) => { const t = f.elements.title.value; if (!t.trim()) return toast('Впишите название группы'); send('', 'PATCH', { title: t }, 'Название сохранено', f); });
  on('mgStart', (f) => send('', 'PATCH', { startsOn: f.startsOn.value }, 'Старт группы сохранён', f));
  on('mgJoint', (f) => { const v = f.jointWith.value; send('', 'PATCH', { jointWith: v || null }, v ? 'Группы учатся вместе: одна трансляция на обе' : 'Группа учится отдельно', f); });
  $('#mgStretch').onchange = async (e) => (await send('', 'PATCH', { stretch: e.target.checked }, e.target.checked ? 'Второй месяц HTML&CSS включён' : 'Второй месяц HTML&CSS выключен')) || (e.target.checked = !!g.stretch);
  on('mgLinkF', async (f) => {
    if (!f.groupId.value) return toast('Выберите прежнюю группу');
    if (!await confirmDialog({ title: 'Связать с прежней группой?', text: `<p>Ученики «${esc(g.title)}» перейдут в «${esc(f.groupId.selectedOptions[0].textContent)}», а эта группа уйдёт в архив. Отменить нельзя.</p>`, ok: 'Связать' })) return;
    const b = f.querySelector('button.action'); b.disabled = true;
    try { const r = await api('/api/manager/groups/' + g.id + '/link', { method: 'POST', body: { groupId: f.groupId.value } }); toast(`Связано: перешли ${r.moved}, объединены с прежней записью ${r.joined}`, 7000); location.hash = '#/groups/' + r.id; }
    catch (x) { b.disabled = false; toast(x.message); }
  });
  on('mgSwapF', async (f) => {
    if (!f.groupId.value) return toast('Выберите группу');
    if (await confirmDialog({ title: 'Поменять группы местами?', text: `<p>«${esc(g.title)}» и «${esc(f.groupId.selectedOptions[0].textContent)}» обменяются названием, преподавателями и учениками. Повторный обмен вернёт как было.</p>`, ok: 'Поменять' })) send('/swap', 'POST', { groupId: f.groupId.value }, 'Группы поменялись местами', f);
  });
  $('#mgArchive').onclick = async () => {
    if (g.archived) return send('', 'PATCH', { archived: false }, 'Группа снова учится');
    if (await confirmDialog({ title: 'Отправить в архив?', text: `<p>«${esc(g.title)}» пропадёт у преподавателя и из списка групп. Прогресс учеников сохранится, группу можно вернуть.</p>`, ok: 'В архив', danger: true }) && await send('', 'PATCH', { archived: true }, 'Группа в архиве')) location.hash = '#/groups';
  };
  // чужие группы нужны только редким настройкам: запрашиваем, когда их открыли
  const load = () => {
    const list = api('/api/manager/groups');
    wait($('#mgJoint'), list, () => 'Отдельно', (r) => r.groups.filter((x) => x.id !== g.id));
    if (!$('#mgLinkF')) return;
    wait($('#mgLinkF'), api('/api/manager/groups/' + g.id + '/lms-match'), (r) => (r.groups.length ? 'Выберите группу' : 'Прежних групп нет'), (r) => r.groups.map((x) => ({ id: x.id, label: `${x.title} · ${people(x.students)}${x.same ? ' · совпали ' + x.same : ''}` })));
    wait($('#mgSwapF'), list, () => 'Выберите группу', (r) => r.groups.filter((x) => x.crm && x.id !== g.id));
  };
  for (const f of ['mgJoint', 'mgLinkF', 'mgSwapF']) { const b = $(`#${f} button.action`); if (b) b.disabled = true; }
  let loaded = false;
  const rareBox = $('#mgRare');
  rareBox.ontoggle = () => { if (rareBox.open && !loaded) { loaded = true; load(); } };
}
