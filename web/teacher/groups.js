// Кабинет · группы и ученики.
//   #/groups       — все группы и новая группа
//   #/groups/<id>  — ученики (ФИО, формат обучения: очно / онлайн), посещаемость по занятиям, результаты тестов, настройки группы
// Ученик — запись: к ней привязаны его тесты уроков, итоговые и посещаемость. Убрать из группы — в архив, результаты остаются.
import { $, $$, api, esc, toast, confirmDialog, pctClass, store } from '/app/core.js';
import { formatPhone } from '/app/validate.js';
import { sendToSupport, meetingWhen } from '/app/support.js';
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
const listHint = 'По одному в строке: Фамилия Имя Отчество. Можно вставить список из таблицы или CRM.';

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
    // ?box=guestsBox — из «Дел»: прокрутить к нужному блоку (гости, латиница, анкета грузятся отдельно — ждём до 4 с)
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
  const gb = app.querySelector('.groups'); if (gb) GR.bindSupport(gb, rowsData.list); // к блоку строк, не к #app: он живёт между страницами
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

// ───────── Анкета учеников по WhatsApp (server/services/enroll.js): личная ссылка каждому → ученик сам вписывает данные
// и сразу попадает в группу с кодом. Отправляет преподаватель: кнопка открывает WhatsApp с готовым сообщением.
const firstWord = (n) => String(n || '').split(' ')[0];
const anketaUrl = (i) => location.origin + '/anketa/?k=' + i.token;
const inviteText = (g, i) => `Здравствуйте, ${firstWord(i.name)}! Это анкета ученика MetaLabs (${g.title}), заполнить — 2 минуты:\n${anketaUrl(i)}\n\nПосле анкеты сразу получите личный код ученика — по нему платформа узнаёт вас на уроках и в тестах. Ссылка личная, не пересылайте её.`;
const remindText = (g, i) => `${firstWord(i.name)}, напоминаю про анкету ученика MetaLabs — пока она не заполнена, платформа вас не знает (посещаемость и тесты не засчитываются):\n${anketaUrl(i)}`;
const dm = (ms) => new Date(ms).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const stateOf = (i) => (i.student ? 'done' : i.openedAt ? 'opened' : i.sentAt ? 'sent' : 'new');

const S_AK = { open: false };
async function loadAnketa(g, again) {
  const box = $('#anketaBox');
  if (!box) return;
  let list = [];
  try { list = await api('/api/teacher/groups/' + g.id + '/invites'); } catch { return; }
  const n = { done: 0, opened: 0, sent: 0, new: 0 };
  for (const i of list) n[stateOf(i)]++;
  const next = list.find((i) => stateOf(i) === 'new');
  const kpi = document.getElementById('ghAnketa');
  if (kpi) kpi.innerHTML = list.length ? `<span>Анкету заполнили</span><b>${n.done} <small>из ${list.length}</small></b><i><em style="width:${Math.round((n.done / list.length) * 100)}%"></em></i>` : '<span>Анкета</span><b>—</b><span>ссылки ещё не созданы</span>';
  const addForm = (open) => `<form class="gp-add" id="invForm" novalidate>
      <label class="field"><span>${open ? 'Имя и номер WhatsApp — по одному в строке' : 'Добавить номера'}</span><textarea class="input" name="list" rows="${open ? 6 : 3}" placeholder="Даулет +996 704 932 742&#10;Билал 0509 208 079&#10;Марат +7 925 799-61-80"></textarea>
      <small>Имя — как у вас в контактах: им начнётся сообщение. Номер — любой записью: +996 …, 0555 …, +7 …. Можно вставить из контактов или таблицы. Кому ссылка уже создана — повторно не добавится.</small></label>
      <div class="gp-add-row"><button class="action secondary">Создать ссылки</button></div>
      <div class="error hidden" id="invErr"></div></form>`;
  const status = (i) => {
    const st = stateOf(i);
    if (st === 'done') return `<span class="pill lime">заполнил</span> <b>${esc(i.student.fullName)}</b>${i.student.archived ? ' <span class="muted small">(убран из группы)</span>' : ''}<span class="muted small gp-sub">${dm(i.doneAt)}${i.updatedAt > i.doneAt + 60_000 ? ' · исправлял ' + dm(i.updatedAt) : ''}</span>`;
    if (st === 'opened') return `<span class="pill orange">открыл, не заполнил</span><span class="muted small gp-sub">открыл ${dm(i.openedAt)}${i.remindedAt ? ' · напомнили ' + dm(i.remindedAt) : ''}</span>`;
    if (st === 'sent') return `<span class="pill blue">отправлено</span><span class="muted small gp-sub">${dm(i.sentAt)}${i.remindedAt ? ' · напомнили ' + dm(i.remindedAt) : ''} · ещё не открывал</span>`;
    return '<span class="pill">не отправлено</span>';
  };
  const row = (i) => {
    const st = stateOf(i);
    return `<tr data-inv="${esc(i.token)}"><td><b>${esc(i.name)}</b><span class="muted small gp-sub">${esc(i.phoneText)}</span></td><td>${status(i)}</td>
      <td class="gp-act">${st === 'new' ? `<button type="button" class="action sm" data-wa="send">Отправить</button>` : st !== 'done' ? `<button type="button" class="action ghost sm" data-wa="remind">Напомнить</button>` : ''}
        <details class="gp-menu"><summary class="text-btn">Действия ▾</summary><div class="gp-menu-list">
          ${st !== 'new' && st !== 'done' ? '<button type="button" data-wa="send">Отправить ещё раз</button>' : ''}
          <button type="button" data-copy-inv>Копировать ссылку</button>
          <button type="button" data-revoke>Убрать ссылку</button></div></details></td></tr>`;
  };
  // 15.11 (стиль «Фирменный»): сверху — одна строка: прогресс и главное действие; список ссылок и рассылка — по раскрытию
  const pct = list.length ? Math.round((n.done / list.length) * 100) : 0;
  const wait = n.sent + n.opened;
  box.innerHTML = `<section class="card ak-card" id="anketaCard">
    ${list.length ? `<div class="ak-row">
        <div class="ak-main"><div class="ak-top"><h3>Анкета учеников</h3><span>заполнили <b>${n.done}</b> из ${list.length}</span></div>
          <i class="ak-bar"><em style="width:${pct}%"></em></i>
          <div class="ak-counts">${n.opened ? `<span>открыли, не заполнили — ${n.opened}</span>` : ''}${n.sent ? `<span>ещё не открывали — ${n.sent}</span>` : ''}${n.new ? `<span>не отправлено — ${n.new}</span>` : ''}${!n.new && !wait ? '<span>все заполнили</span>' : ''}</div></div>
        <div class="ak-act">${next ? `<button type="button" class="action" id="sendNext">Отправить анкету: ${esc(next.name)}</button>` : wait ? `<button type="button" class="action secondary" id="remindAll">Напомнить ${wait}</button>` : ''}</div>
      </div>
      <details class="lp-more" id="akList"${S_AK.open ? ' open' : ''}><summary>Список: ${list.length} ${plural(list.length, 'ссылка', 'ссылки', 'ссылок')} · кто открыл, кто заполнил</summary>
        <div class="table-wrap" style="margin-top:10px"><table class="t"><thead><tr><th>Кому</th><th>Анкета</th><th></th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div>
        <div class="actions" style="margin-top:10px;flex-wrap:wrap"><a class="action ghost sm" href="/api/teacher/groups/${g.id}/anketa.csv">↓ Скачать анкеты (CSV)</a></div>
        <details class="lp-more"><summary>Добавить номера</summary>${addForm(false)}</details>
      </details>`
    : `<div class="gp-card-head"><h3>Анкета учеников</h3></div><p class="note" style="margin:8px 0 14px">Вставьте имена и номера из контактов — у каждого будет личная ссылка на анкету. Ученик заполняет анкету — и сразу в группе, с кодом.</p>${addForm(true)}`}
    <details class="lp-more" id="akHelp"><summary>Разослать или напомнить всем сразу — помощник на ноутбуке</summary>
      <ol class="howto">
        <li>В кабинете нажмите <button type="button" class="action secondary sm" id="helperKey">Скопировать ключ для помощника</button></li>
        <li>Дважды щёлкните на рабочем столе <b>«MetaLabs — рассылка анкеты»</b>, вставьте ключ (Cmd+V) и нажмите Enter.</li>
        <li>Помощник сам разошлёт тем, кому ещё не отправлено, а если всем отправлено — предложит напомнить тем, кто не заполнил. Первое сообщение проверьте вы, дальше — сам.</li>
      </ol></details>
  </section>`;

  $('#invForm', box).addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#invErr', box);
    err.classList.add('hidden');
    try {
      const r = await api('/api/teacher/groups/' + g.id + '/invites', { method: 'POST', body: { list: e.target.list.value } });
      toast(`Ссылок создано: ${r.added}${r.skipped ? ` · уже были: ${r.skipped}` : ''}`);
      loadAnketa(g, again);
    } catch (x) { err.textContent = x.message; err.classList.remove('hidden'); e.target.list.classList.add('invalid'); }
  });
  const wa = async (i, what) => {
    window.open('https://wa.me/' + i.phone + '?text=' + encodeURIComponent(what === 'remind' ? remindText(g, i) : inviteText(g, i)), '_blank', 'noopener');
    try { await api('/api/teacher/invites/' + encodeURIComponent(i.token) + '/sent', { method: 'POST', body: { what } }); } catch (x) { toast(x.message); }
    loadAnketa(g, again);
  };
  $('#sendNext', box)?.addEventListener('click', () => wa(next, 'send'));
  $('#akList', box)?.addEventListener('toggle', (e) => { S_AK.open = e.target.open; });
  $('#remindAll', box)?.addEventListener('click', () => { const d = $('#akHelp', box); d.open = true; d.scrollIntoView({ block: 'center', behavior: 'smooth' }); toast('Напомнить всем — помощником на ноутбуке: шаги ниже'); });
  $('#helperKey', box)?.addEventListener('click', async () => {
    try { const r = await api('/api/teacher/helper-key', { method: 'POST' }); await navigator.clipboard.writeText(r.key); toast('Ключ скопирован — в окне помощника нажмите Cmd+V и Enter (действует 6 часов)'); }
    catch (x) { toast(x.message || 'Не получилось скопировать'); }
  });
  box.onclick = async (e) => {
    const tr = e.target.closest('[data-inv]');
    const i = tr && list.find((x) => x.token === tr.dataset.inv);
    if (!i) return;
    const b = e.target.closest('[data-wa]');
    if (b) return wa(i, b.dataset.wa);
    if (e.target.closest('[data-copy-inv]')) {
      try { await navigator.clipboard.writeText(anketaUrl(i)); toast('Ссылка для ' + i.name + ' скопирована'); } catch { prompt('Ссылка:', anketaUrl(i)); }
      return;
    }
    if (e.target.closest('[data-revoke]')) {
      const ok = await confirmDialog({ title: 'Убрать ссылку?', text: `<p class="note">Ссылка для ${esc(i.name)} перестанет открываться.${i.student ? ' Ученик останется в группе — убрать его можно в списке учеников.' : ''}</p>`, ok: 'Убрать из группы' });
      if (!ok) return;
      try { await api('/api/teacher/invites/' + encodeURIComponent(i.token), { method: 'DELETE' }); loadAnketa(g, again); } catch (x) { toast(x.message); }
    }
  };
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

// ───────── Личная ссылка ученика и родителя (15.11): все уроки ученика — присутствие, вопросы, практика, тест; без входа
export async function shareReport(st, { renew = false } = {}) {
  let r;
  try { r = await api('/api/teacher/students/' + st.id + '/report-link', { method: 'POST', body: { renew } }); } catch (e) { toast(e.message); return; }
  const url = location.origin + r.path;
  const first = st.firstName || String(st.fullName || '').split(' ')[1] || '';
  const toSt = `${first}, ваши результаты в MetaLabs — посещаемость, ответы на уроках, практика и тесты по всем урокам:\n${url}\nСсылка личная.`;
  const toPar = `Здравствуйте! Это результаты ${st.fullName || first} в MetaLabs — посещаемость, ответы на уроках, практика и тесты по всем урокам:\n${url}\nСсылка личная, обновляется сама.`;
  const wa = (phone, text) => 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
  const ok = await confirmDialog({
    title: 'Ссылка ученику и родителю',
    text: `<p class="note">Личная страница: ${esc(st.fullName || '')} — все уроки, без входа. Видно только этого ученика.</p>
      <p class="mono small" style="word-break:break-all;margin:10px 0">${esc(url)}</p>
      <div class="actions" style="flex-wrap:wrap;gap:8px">
        ${st.phone ? `<a class="action sm" target="_blank" rel="noopener" href="${esc(wa(st.phone, toSt))}">Написать ученику</a>` : ''}
        ${st.parentPhone ? `<a class="action sm" target="_blank" rel="noopener" href="${esc(wa(st.parentPhone, toPar))}">Написать родителю</a>` : ''}
        <a class="action ghost sm" target="_blank" rel="noopener" href="${esc(url)}">Открыть страницу ученика</a>
        <button type="button" class="action ghost sm" data-copy-link="${esc(url)}">Копировать ссылку</button></div>
      ${!st.phone && !st.parentPhone ? '<p class="note" style="margin-top:8px">Номеров нет — они появятся, когда ученик заполнит анкету.</p>' : ''}`,
    ok: 'Новая ссылка (старая перестанет работать)',
  });
  if (ok) shareReport(st, { renew: true }).then(() => toast('Новая ссылка готова: старая больше не открывается, на своих устройствах ученик войдёт заново', 8000));
}
document.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-copy-link]');
  if (!c) return;
  try { await navigator.clipboard.writeText(c.dataset.copyLink); toast('Ссылка скопирована'); } catch { prompt('Ссылка:', c.dataset.copyLink); }
});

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
    if (x.support) return `<button type="button" class="${c}" data-to-support>${esc(x.label)}</button>`;
    if (inPage[x.kind]) return `<a class="${c}" href="#" data-gtab-link="${inPage[x.kind]}">${esc(x.label)}</a>`;
    return `<a class="${c}" href="${esc(x.href)}"${x.blank ? ' target="_blank" rel="noopener"' : ''}>${esc(x.label)}</a>`;
  };
  const own = (t) => String(t || '').split(' · ' + g.title).join('').split(g.title + ' · ').join('').split(g.title + ', ').join('').split(' · ' + g.title).join('').split(g.title).join('').replace(/:\s*,\s*/, ': ').replace(/^[\s·,]+|[\s·,]+$/g, '');
  const row = $('#gNow .gb-row[data-k=now]');
  let x = null;
  if (n && n.kind !== 'none') x = { text: own(n.title), sub: own(n.sub), btn: btn({ ...n, support: !!n.support }, true), calm: n.kind === 'prep' };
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
  const studentRow = (s) => {
    const p = per['s:' + s.id], t = tests['s:' + s.id];
    if (editing === s.id) {
      return `<tr class="gp-edit" data-id="${s.id}"><td colspan="6"><form class="gp-edit-form" data-form="${s.id}">
        <input class="input" name="lastName" value="${esc(s.lastName)}" placeholder="Фамилия" aria-label="Фамилия">
        <input class="input" name="firstName" value="${esc(s.firstName)}" placeholder="Имя" aria-label="Имя">
        <input class="input" name="middleName" value="${esc(s.middleName)}" placeholder="Отчество" aria-label="Отчество">
        <button class="action">Сохранить</button><button type="button" class="action ghost" data-cancel>Отмена</button></form></td></tr>`;
    }
    return `<tr data-name="${esc(s.fullName.toLowerCase())}">
      <td><b><a class="gp-st-link" href="#/students/${s.id}">${esc(s.fullName)}</a></b>${contactLine(s)}</td>
      <td><button type="button" class="gp-pin" data-pin="${esc(s.id)}" title="Нажмите — показать код ученика">${esc(s.pin || '')}</button><button type="button" class="text-btn gp-msg" data-msg="${esc(s.id)}" title="Скопировать личное сообщение с кодом — для WhatsApp или Telegram">Копировать сообщение</button><span class="muted small gp-sub">${devs[s.id] ? `код введён на ${devs[s.id]} ${plural(devs[s.id], 'устройстве', 'устройствах', 'устройствах')}` : 'код ещё не вводил'}</span></td>
      <td><div class="gp-mode" role="radiogroup" aria-label="Формат обучения">${Object.entries(MODE).map(([k, v]) => `<button type="button" role="radio" aria-checked="${s.mode === k}" class="${s.mode === k ? 'on' : ''}" data-mode="${k}" data-id="${s.id}">${v}</button>`).join('')}</div></td>
      <td>${p && p.percent !== null ? `<span class="pc ${pctClass(p.percent)}">${p.percent}%</span>` : `<span class="muted">${p && p.excused ? `отпрашивался ${p.excused} ${plural(p.excused, 'раз', 'раза', 'раз')}` : 'занятий ещё не было'}</span>`}${p && p.streak >= 2 ? ` <span class="pill red">пропустил ${p.streak} ${plural(p.streak, 'занятие', 'занятия', 'занятий')} подряд</span>` : ''}</td>
      <td>${t && t.lessons ? `<span class="pc ${pctClass(Math.round((t.passed / t.lessons) * 100))}">${t.passed} из ${t.lessons}</span><span class="muted small gp-sub">${t.avg !== null ? `тест в среднем ${t.avg}%` : 'тестов не проходил'}</span>` : '<span class="muted">уроков с тестом нет</span>'}</td>
      <td class="gp-act"><details class="gp-menu"><summary class="text-btn">Действия ▾</summary><div class="gp-menu-list">
        <button type="button" data-look="${s.id}">Кабинет ученика</button>
        <button type="button" data-share="${s.id}">Ссылка ученику и родителю</button>
        <button type="button" data-edit="${s.id}">Изменить ФИО</button>
        <button type="button" data-code="${s.id}">Выдать новый код</button>
        ${devs[s.id] ? `<button type="button" data-reset="${s.id}">Сбросить устройства</button>` : ''}
        <button type="button" data-out="${s.id}">Убрать из группы</button></div></details></td></tr>`;
  };

  const studentsCard = `<section class="card" id="studentsCard">
    <p class="muted small">${g.count ? `очно ${g.count - online}, онлайн ${online}` : 'Учеников пока нет'}</p>
    ${g.count ? `<div class="gp-toolbar"><input class="input" id="find" placeholder="Поиск по фамилии"><span class="gp-sp"></span><button type="button" class="action secondary" id="showPins" aria-pressed="false">Показать все коды</button><button type="button" class="action secondary" id="printCodes">Печать карточек с кодами</button><a class="action ghost" href="/api/teacher/groups/${g.id}/codes.csv">↓ Скачать коды (CSV)</a></div>` : ''}
    ${g.count ? `<div class="table-wrap"><table class="t gp-students"><thead><tr><th>Фамилия, имя, отчество</th><th>Код ученика</th><th>Формат обучения</th><th>Присутствие</th><th>Уроков пройдено</th><th></th></tr></thead>
      <tbody>${g.students.map(studentRow).join('')}</tbody></table></div>
      <details class="lp-more"><summary class="small">Что такое код ученика и формат обучения</summary><p class="note"><b>Код ученика</b> — у каждого свой. Ученик вводит его один раз на своём телефоне или ноутбуке — дальше платформа узнаёт его сама: на уроке, в тесте, в итоговом. Заполнил анкету — код уже введён. Если код узнал кто-то другой — «Ещё → Выдать новый код».</p>
      <p class="note" style="margin-top:6px"><b>Очно</b> — ходит в класс, <b>онлайн</b> — учится удалённо. Если очный ученик подключился онлайн, в посещаемости будет «онлайн вместо очного».</p></details>` : ''}
    ${g.count ? '<details class="lp-more"><summary>Добавить учеников вручную</summary>' : ''}<form class="gp-add" id="addForm" novalidate>
      <label class="field"><span>${g.count ? 'Добавить учеников' : 'Добавьте учеников группы'}</span><textarea class="input" name="students" rows="${g.count ? 3 : 6}" placeholder="Асанова Алина Бакытовна&#10;Иванов Пётр Сергеевич"></textarea><small>${listHint}</small></label>
      <div class="gp-add-row"><label class="field" style="margin:0"><span>Формат обучения</span><select class="input" name="mode"><option value="class">Очно</option><option value="online">Онлайн</option></select></label>
        <button class="action">Добавить</button></div>
      <div class="error hidden" id="addErr"></div>
    </form>${g.count ? '</details>' : ''}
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
    <div data-gpane="att" id="gAtt" hidden>${an.attendance.last ? '<p class="ss-tail"><button type="button" class="text-btn" data-to-support>Отправить саппорту список последнего занятия</button></p>' : ''}${attendanceCard(g, att, j)}</div>
    <div data-gpane="tests" id="gTests" hidden>${testsCard(g, j)}${an.tests.weak.length ? `<section class="card"><h3>Слабые темы</h3><ul class="pg-att">${an.tests.weak.map((l) => `<li><a href="#/l/${esc(l.id)}?g=${esc(g.id)}"><b>${esc(l.name)}</b></a> <span class="muted">${esc(l.title)}: урок прошли ${l.passed} из ${l.total}</span></li>`).join('')}</ul></section>` : ''}
      <details class="card lp-more"><summary><b>Профиль группы и темы по навыкам</b></summary><div id="profileBox"></div><div id="skillsBox"></div></details>
      <p class="gp-tail"><a class="glink" href="#/exams" id="toExam">Провести итоговый тест блока →</a><a class="glink" href="/api/teacher/groups/${g.id}/journal.csv">↓ Скачать результаты (CSV)</a></p></div>
    <div data-gpane="students">
    ${studentsCard}
    ${g.archived ? '' : '<div id="anketaBox"></div>'}
    <div id="linksBox"></div>
    <div id="latinBox"></div>
    <div id="guestsBox"></div></div></section>
    <details class="card lp-more g-settings" id="gSettings" data-gpane="settings"><summary><b>Настройки группы</b> <span class="muted small">— расписание, место в программе, объединение, название и архив</span></summary>
    <section class="card" id="gTeacherBox"></section>
    ${scheduleCard(g)}
    <section class="card ss-card"><div id="gSess" hidden></div></section>
    ${mg && mg.into || !an.program.set ? '' : `<section class="card">${editHtml(an.group, an.program)}</section>`}
    ${g.archived ? '' : `<details class="card lp-more" id="mergeCard"><summary><b>Объединить с другой группой</b> <span class="muted small">— две группы стали учиться вместе (в CRM компании такого нет)</span></summary><div id="mergeBody"><p class="note">Загружаю…</p></div></details>`}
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
    $$('tr[data-name]').forEach((tr) => tr.classList.toggle('hidden', !!v && !tr.dataset.name.includes(v)));
  });
  $('#toExam')?.addEventListener('click', () => store.set('mle_group', g.id));
  const again = () => renderGroup(g.id);
  bindProgram(app, g.id, { api, toast, confirmDialog, after: again });
  loadGuests(g, again);
  loadLatin(g, again);
  loadLinks(g);
  loadSess(g.id);
  loadTeacher(g);
  loadAnketa(g, again);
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
    if (e.target.closest('[data-to-support]') && an.attendance.last) { sendToSupport(an.attendance.last, { group: g.title, lesson: an.attendance.last.title }).then(() => toast('Ссылка создана — отправьте сообщение в WhatsApp'), (er) => toast(er.message)); return; }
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
    // личное сообщение с кодом — копируем; коды не рассылать в общий чат: по чужому коду можно отметиться за другого
    const mb = e.target.closest('[data-msg]');
    if (mb) {
      const st = g.students.find((x) => x.id === mb.dataset.msg);
      if (!st) return;
      const text = `${st.firstName}, ваш код ученика MetaLabs: ${st.pin}\nВведите его один раз на странице урока (ссылка от преподавателя) на своём телефоне или ноутбуке — дальше урок засчитывается вам сам. Код личный, никому не передавайте.`;
      try { await navigator.clipboard.writeText(text); toast('Сообщение для ' + st.firstName + ' скопировано — вставьте в личный чат'); } catch { prompt('Скопируйте сообщение:', text); }
      return;
    }
    // код ученика: нажатие на точки — показать код этого ученика (15.11: «не могу посмотреть номер ученика»)
    const shB = e.target.closest('[data-share]');
    const lkB = e.target.closest('[data-look]');
    if (lkB) { lookCabinet(lkB.dataset.look); return; }
    if (shB) { const st = g.students.find((x) => x.id === shB.dataset.share); if (st) shareReport(st); return; }
    const pinB = e.target.closest('[data-pin]');
    if (pinB) { pinB.closest('tr').classList.toggle('pin-open'); return; }
    if (e.target.closest('#printCodes')) { printCodes(g); return; }
    if (e.target.closest('#showPins')) {
      const t = $('.gp-students'), on = !t.classList.contains('show-pins');
      t.classList.toggle('show-pins', on);
      e.target.closest('#showPins').textContent = on ? 'Скрыть коды' : 'Показать все коды';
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
      const s = g.students.find((x) => x.id === out.dataset.out);
      await api('/api/teacher/students/' + s.id, { method: 'PATCH', body: { archived: true } });
      // обратимо — без вопроса, но с «Вернуть» (docs/UX.md, К5); тесты и посещаемость ученика сохраняются
      toast(s.fullName + ' убран(а) из группы', 9000, { label: 'Вернуть', run: async () => { await api('/api/teacher/students/' + s.id, { method: 'PATCH', body: { archived: false } }); again(); } });
      again();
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

// ───────── Ссылки на пройденные уроки (16.11, Кирилл: «ученица попросила уроки с 1 по 8, а скинуть нельзя — трансляцию не запустить»).
// Ссылка на пройденный урок открывает его «сам» — без трансляции и отметки. Ссылки создаются при первом открытии списка.
async function loadLinks(g) {
  const box = $('#linksBox');
  if (!box || g.archived) return;
  box.innerHTML = `<section class="card"><details id="plDet"><summary style="cursor:pointer"><b>Ссылки на пройденные уроки</b> <span class="muted small">— для повторения: урок открывается сам, без трансляции и без отметки</span></summary><div id="plBody" class="muted small" style="margin-top:12px">Загрузка…</div></details></section>`;
  let list = null;
  const textOf = (rows) => g.title + ' — уроки для повторения:\n\n' + rows.map((x) => `${x.name}. ${x.title}\n${location.origin}${x.path}`).join('\n\n');
  const copy = (t, what) => navigator.clipboard.writeText(t).then(() => toast(what), () => prompt('Скопируйте:', t));
  const picked = () => list.filter((x, i) => box.querySelector(`[data-pl="${i}"]`)?.checked);
  $('#plDet').addEventListener('toggle', async (e) => {
    if (!e.target.open || list) return;
    try { list = await api('/api/teacher/groups/' + g.id + '/links'); } catch (err) { $('#plBody').textContent = err.message; return; }
    if (!list.length) { $('#plBody').textContent = 'Пройденных уроков пока нет — или место группы в программе не задано.'; return; }
    $('#plBody').className = '';
    $('#plBody').innerHTML = `<p class="note" style="margin:0 0 10px">Отметьте нужные уроки и нажмите «Скопировать» — вставьте в WhatsApp группы или ученику. Ссылка у каждого урока одна и та же, её можно отправлять сколько угодно раз.</p>
      <div class="actions" style="margin-bottom:10px;flex-wrap:wrap"><button type="button" class="action" id="plCopy">Скопировать выбранные</button><a class="action secondary" id="plWa" target="_blank" rel="noopener">Отправить в WhatsApp</a><button type="button" class="text-btn" id="plAll">Снять все</button></div>
      <div class="table-wrap"><table class="t"><tbody>${list.map((x, i) => `<tr><td style="width:28px"><input type="checkbox" data-pl="${i}" checked aria-label="${esc(x.name)}"></td><td><b>${esc(x.name)}</b> ${esc(x.title)}</td><td style="white-space:nowrap"><a href="${esc(x.path)}" target="_blank" rel="noopener" class="small">открыть</a> · <button type="button" class="text-btn" data-pl1="${i}">копировать</button></td></tr>`).join('')}</tbody></table></div>`;
    const sync = () => { const n = picked().length; $('#plCopy').textContent = n === list.length ? 'Скопировать все (' + n + ')' : 'Скопировать выбранные (' + n + ')'; $('#plAll').textContent = n === list.length ? 'Снять все' : 'Отметить все'; $('#plWa').href = 'https://wa.me/?text=' + encodeURIComponent(textOf(picked())); };
    sync();
    $('#plBody').onchange = sync;
    $('#plBody').onclick = (ev) => {
      if (ev.target.id === 'plAll') { const on = picked().length !== list.length; box.querySelectorAll('[data-pl]').forEach((c) => { c.checked = on; }); sync(); }
      if (ev.target.id === 'plCopy') { const rows = picked(); if (!rows.length) return toast('Отметьте хотя бы один урок'); copy(textOf(rows), 'Скопировано: ' + rows.length + ' ' + plural(rows.length, 'урок', 'урока', 'уроков')); }
      if (ev.target.id === 'plWa' && !picked().length) { ev.preventDefault(); toast('Отметьте хотя бы один урок'); }
      const one = ev.target.closest('[data-pl1]');
      if (one) { const x = list[Number(one.dataset.pl1)]; copy(`${x.name}. ${x.title}\n${location.origin}${x.path}`, 'Ссылка скопирована'); }
    };
  });
}

// ───────── Имена латиницей (записаны до 16.11, когда ещё можно было по-английски): русское написание — предложение,
// преподаватель проверяет, правит и нажимает «Исправить»; исправляется везде (список, посещаемость, тесты урока)
async function loadLatin(g, again) {
  const box = $('#latinBox');
  let list = [];
  try { list = await api('/api/teacher/groups/' + g.id + '/latin'); } catch { return; }
  if (!box || !list.length) return;
  box.innerHTML = `<section class="card"><h3>Имена латиницей — ${list.length} <span class="muted small" style="font-weight:400">— записаны до того, как имена стали только по-русски. Проверьте русское написание и нажмите «Исправить»</span></h3>
    <div class="table-wrap"><table class="t"><thead><tr><th>Сейчас</th><th>Где</th><th>По-русски</th><th></th></tr></thead><tbody>
    ${list.map((x, i) => `<tr><td>${esc(x.name)}</td><td class="small muted">${esc(x.where)}</td>
      <td><input class="input" data-ru="${i}" value="${esc(x.suggest)}" style="width:100%;min-width:180px" aria-label="Как писать по-русски"></td>
      <td><button type="button" class="action" data-fix="${i}">Исправить</button></td></tr>`).join('')}
    </tbody></table></div>
    ${list.length > 1 ? '<div class="actions" style="margin-top:10px"><button type="button" class="action secondary" id="latinAll">Исправить все</button></div>' : ''}</section>`;
  const one = async (i) => {
    const x = list[i], name = box.querySelector(`[data-ru="${i}"]`).value;
    await api('/api/teacher/groups/' + g.id + '/latin', { method: 'POST', body: { kind: x.kind, id: x.id, name } });
  };
  box.onclick = async (e) => {
    const b = e.target.closest('[data-fix]');
    if (b) { b.disabled = true; try { await one(Number(b.dataset.fix)); toast('Исправлено'); again(); } catch (err) { toast(err.message); b.disabled = false; } return; }
    if (e.target.id === 'latinAll') {
      e.target.disabled = true;
      let done = 0, fail = '';
      for (let i = 0; i < list.length; i++) { try { await one(i); done++; } catch (err) { fail = fail || list[i].name + ': ' + err.message; } }
      toast(fail ? `Исправлено ${done} из ${list.length}. ${fail}` : 'Исправлено: ' + done);
      again();
    }
  };
}

// ───────── Гости урока: кто приходил посмотреть; «Записать в группу» — гость становится учеником (его устройство — тоже)
async function loadGuests(g, again) {
  const box = $('#guestsBox');
  let list = [];
  try { list = await api('/api/teacher/groups/' + g.id + '/guests'); } catch { return; }
  const open = list.filter((x) => !x.studentId);
  if (!box || !open.length) return;
  box.innerHTML = `<section class="card"><h3>Гости уроков <span class="muted small" style="font-weight:400">— вошли без кода; в статистику группы не входят. Ученик без кода — «Это ученик…»: его уроки гостем засчитаются ему</span></h3>
    <div class="table-wrap"><table class="t"><thead><tr><th>Имя</th><th>Контакт</th><th>Был на уроках</th><th></th></tr></thead><tbody>
    ${open.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td>${x.contact ? esc(x.contact) : '<span class="muted">—</span>'}</td><td class="small">${x.visits.length ? x.visits.map((v) => `${esc(dateLong(v.at))} · ${esc(lessonName(v.lessonId).head)} (${v.place === 'class' ? 'в классе' : 'онлайн'})`).join('<br>') : '<span class="muted">ещё не смотрел</span>'}</td>
      <td style="white-space:nowrap">${g.students.length ? `<button type="button" class="action" data-link="${x.id}" data-name="${esc(x.name)}">Это ученик…</button> ` : ''}<button type="button" class="action secondary" data-enroll="${x.id}" data-name="${esc(x.name)}">Записать в группу</button></td></tr>`).join('')}
    </tbody></table></div></section>`;
  box.onclick = async (e) => {
    const l = e.target.closest('[data-link]');
    if (l) {
      const opts = g.students.map((s) => `<option value="${esc(s.id)}">${esc(s.fullName)}</option>`).join('');
      const dlg = confirmDialog({ title: 'Это ученик группы?', text: '<p class="note">Гость «' + esc(l.dataset.name) + '» — на самом деле ученик из списка. Уроки, где он был гостем, засчитаются ученику, его телефон дальше будет узнаваться без кода.</p><select class="input" id="lnSt" style="width:100%"><option value="">— выберите ученика —</option>' + opts + '</select>', ok: 'Да, это он' });
      let sid = ''; // окно убирается до ответа — выбор запоминаем сразу
      document.getElementById('lnSt').onchange = (ev) => { sid = ev.target.value; };
      if (!(await dlg)) return;
      if (!sid) return toast('Выберите ученика');
      try { await api('/api/teacher/guests/' + l.dataset.link + '/link', { method: 'POST', body: { studentId: sid } }); toast('Уроки засчитаны ученику'); again(); }
      catch (err) { toast(err.message); }
      return;
    }
    const b = e.target.closest('[data-enroll]');
    if (!b) return;
    const dlg = confirmDialog({ title: 'Записать в группу?', text: '<p class="note">Гость станет учеником группы: получит код ученика, его устройство уже привязано. Впишите фамилию и имя полностью.</p><input class="input" id="enName" style="width:100%" value="' + esc(b.dataset.name) + '" placeholder="Фамилия Имя Отчество">', ok: 'Записать' });
    let fullName = b.dataset.name; // окно убирается до ответа — вписанное запоминаем сразу
    document.getElementById('enName').oninput = (ev) => { fullName = ev.target.value; };
    if (!(await dlg)) return;
    try { await api('/api/teacher/guests/' + b.dataset.enroll + '/enroll', { method: 'POST', body: { fullName } }); toast('Записан в группу'); again(); }
    catch (err) { toast(err.message); }
  };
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
  setTimeout(() => { const l = document.getElementById('lookMe'); if (l) l.onclick = () => lookCabinet(s.id); }, 0);
  setTimeout(() => { const b = document.getElementById('shareMe'); if (b) b.onclick = () => shareReport({ id: s.id, fullName: s.fullName, firstName: s.fullName.split(' ')[1], phone: s.phone, parentPhone: s.parentPhone }); }, 0);
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><nav class="lp-crumbs" aria-label="Где вы"><a href="#/students">Ученики</a><span>›</span><b>${esc(s.fullName.split(' ').slice(0, 2).join(' '))}</b></nav>
      <span class="eyebrow" style="margin:16px 0 6px"><a href="#/groups/${d.group.id}?tab=students">${esc(d.group.title)}</a> · ${MODE[s.mode].toLowerCase()}${s.archived ? ' · убран из группы' : ''} · код введён на ${s.devices} ${plural(s.devices, 'устройстве', 'устройствах', 'устройствах')}</span>
      <h1 class="title" style="font-size:40px">${esc(s.fullName)}</h1></div>
      <div class="actions">${s.phone ? `<a class="action" href="https://wa.me/${esc(s.phone)}" target="_blank" rel="noopener">Написать ученику</a>` : ''}${s.parentPhone ? `<a class="action${s.phone ? ' secondary' : ''}" href="https://wa.me/${esc(s.parentPhone)}" target="_blank" rel="noopener">Написать родителю</a>` : ''}<button type="button" class="action secondary" id="shareMe">Ссылка на успехи — ученику и родителю</button><button type="button" class="action secondary" id="lookMe">Кабинет ученика</button></div></section>
    ${d.attention.length ? `<div class="callout orange"><b>На что обратить внимание:</b> ${d.attention.map(esc).join(' · ')}</div>` : ''}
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
