// Работы учеников и кабинет саппорта (22.12, SPEC.md §7.35; docs/UX.md §5з57).
// «Работы» (/teacher/work): очередь «На проверке» по своим группам — архив ученика, что менялось от сдачи к сдаче, оценка 2–5 с
// комментарием (тройка и двойка — только с комментарием: ученик должен понять, что исправить). У учителя, саппорта, руководителя.
// Кабинет саппорта (/teacher/ у роли support): кто требует внимания по всем его группам (не ходит, не сдаёт ДЗ, проседает тест) —
// причины, WhatsApp ученику и родителю, «Связался»; сверху — сколько работ ждёт оценки и уроки, посещаемость которых он ещё не проверил
// («Всё верно» или «Исправить» по ученику). Сервер: server/services/work.js, analytics.js, contacts.js, checks.js
import { api, esc, toast, waiting, confirmDialog, keepWork, onPage } from '/app/core.js';
import { formatPhone } from '/app/validate.js';
import { contactHtml, askContact } from '/app/contact.js';

const day = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const size = (b) => (b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' КБ' : (b / 1024 / 1024).toFixed(1).replace('.', ',') + ' МБ');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);

// ───────── «Работы»: очередь на проверку
// one — открыть одну работу из карточки ученика, чтобы исправить оценку (27.12)
export async function renderQueue(app, one) {
  document.title = 'Работы · MetaLabs';
  const live = onPage();
  const single = one ? await api('/api/teacher/work/' + encodeURIComponent(one)) : null;
  const list = single ? [{ ...single, group: '' }] : (await api('/api/teacher/work')).list;
  if (!live()) return;
  const row = (w) => `<li class="care-row wk-row" data-work="${esc(w.id)}">
      <div class="care-who"><a href="#/students/${esc(w.studentId)}"><b>${esc(w.name)}</b></a> <span class="muted small">${esc(w.group)}</span></div>
      <p class="wk-what">${esc(w.lesson)} · ${esc(w.partName)} <span class="muted small">· сдано ${esc(day(w.at))}, ${w.files} ${plural(w.files, 'файл', 'файла', 'файлов')}${w.auto ? `, автопроверка: шагов ${w.auto.done} из ${w.auto.total}` : ''}${w.before ? ` · прошлая оценка ${w.before.grade}` : ''}</span></p>
      <div class="actions care-acts"><button type="button" class="action secondary sm" data-open="${esc(w.id)}" aria-expanded="false">Проверить</button></div>
      <div class="wk-box" hidden></div></li>`;
  app.innerHTML = `<main class="t-main"><h1 class="title">${single ? 'Оценка за работу' : 'Работы на проверке' + (list.length ? ' · ' + list.length : '')}</h1>
    <p class="note" style="margin:4px 0 16px">Самостоятельные задания с автопроверкой оцениваются сами; здесь домашние задания и работы без автопроверки, старые сверху. Оценка 2–5, у тройки и двойки — комментарий: что исправить. Ученик видит оценку и комментарий в своём кабинете.</p>
    ${list.length ? `<ul class="care-list">${list.map(row).join('')}</ul>` : '<section class="card"><p class="note" style="margin:0">Все работы проверены.</p></section>'}</main>`;
  if (single) openWork(app.querySelector('.wk-row'), app.querySelector('[data-open]'));
  app.onclick = async (e) => {
    const b = e.target.closest('[data-open]');
    if (b) { openWork(b.closest('.wk-row'), b); return; }
  };
  app.onsubmit = async (e) => {
    const f = e.target.closest('.wk-form');
    if (!f) return;
    e.preventDefault();
    const msg = f.querySelector('[aria-live]'), send = f.querySelector('button[type=submit]');
    const grade = Number(f.grade.value), comment = f.comment.value.trim();
    if (!grade) { msg.textContent = 'Выберите оценку'; return; }
    if (grade <= 3 && !comment) { msg.textContent = 'У тройки и двойки нужен комментарий: что исправить'; f.comment.focus(); return; }
    send.disabled = true;
    try {
      await api('/api/teacher/work/' + f.dataset.id + '/grade', { method: 'POST', body: { grade, comment, seen: Number(f.dataset.seen) || 0 } });
      toast('Оценка ' + grade + ' поставлена');
      if (!live()) return;
      if (single) return renderQueue(app, one);
      // убираем только эту работу: перерисовка всей очереди стирала начатый комментарий к соседней (25.12)
      f.closest('.wk-row').remove();
      const left = app.querySelectorAll('.wk-row').length;
      if (left) app.querySelector('h1').textContent = 'Работы на проверке · ' + left; else renderQueue(app);
    } catch (err) { msg.textContent = err.message; send.disabled = false; }
  };
}

async function openWork(li, btn) {
  const box = li.querySelector('.wk-box');
  const open = box.hidden;
  box.hidden = !open; btn.setAttribute('aria-expanded', open);
  if (!open || box.dataset.ready || box._load) return; // уже грузится: второй ответ стёр бы начатую оценку
  box._load = true;
  box.innerHTML = waiting('Загружаю работу…', true);
  let w;
  try { w = await api('/api/teacher/work/' + li.dataset.work); } catch (e) { box.textContent = e.message; return; } finally { box._load = false; }
  box.dataset.ready = '1';
  const hist = w.history.filter((h) => h.id !== w.id);
  box.innerHTML = `${w.left ? '<p class="callout orange">Ученик убран из группы: оценка сохранится, но в его кабинете её уже не увидят.</p>' : ''}
    <p class="wk-files"><a class="action secondary sm" href="/api/teacher/work/${esc(w.id)}/download">Скачать архив (${size(w.size)})</a>
      <a class="action ghost sm" href="/teacher/l/${esc(w.lessonId)}" target="_blank" rel="noopener">Урок и решение для учителя ↗</a></p>
    <details class="lp-more"><summary>Файлы в архиве: ${w.fileNames.length}</summary><ul class="wk-names">${w.fileNames.map((n) => `<li><code>${esc(n)}</code></li>`).join('')}</ul></details>
    ${w.auto ? `<p class="note">Автопроверка: сделано шагов ${w.auto.done} из ${w.auto.total}${w.auto.first ? `; первый несделанный: ${esc(w.auto.first)}` : ''}.</p>` : ''}
    ${hist.length ? `<p class="note">Прошлые сдачи: ${hist.map((h) => `${esc(day(h.at))}${h.grade !== null ? ' — ' + h.grade + (h.comment ? ' («' + esc(h.comment) + '»)' : '') : ''}`).join('; ')}</p>` : ''}
    <form class="wk-form" data-id="${esc(w.id)}" data-seen="${w.gradedAt || 0}" novalidate>
      ${w.grade !== null ? `<p class="note" style="margin:0">Сейчас оценка ${w.grade}${w.byRole === 'auto' ? ' от автопроверки' : w.by ? ', поставил(а) ' + esc(w.by) : ''}. Новая заменит её.</p>` : ''}
      <fieldset class="wk-grades"><legend>Оценка</legend>${[5, 4, 3, 2].map((g) => `<label class="wk-g"><input type="radio" name="grade" value="${g}"${w.grade === g ? ' checked' : ''}><span>${g}</span></label>`).join('')}</fieldset>
      <label class="field"><span>Комментарий ученику (у 3 и 2 обязателен)</span><textarea class="input" name="comment" rows="3" maxlength="1000" placeholder="Что получилось, что исправить: шаг и что именно">${esc(w.comment || '')}</textarea></label>
      <p class="note" aria-live="polite" style="margin:0"></p>
      <div class="actions"><button type="submit" class="action sm">Поставить оценку</button></div></form>`;
}

// ───────── Кабинет саппорта: кто требует внимания
// ───────── Проверка посещаемости (22.12, SPEC.md §7.35; docs/UX.md §5з58): кого система посчитала на уроке, «Всё верно» или «Исправить»
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const FIX = [['class', 'в классе'], ['online', 'онлайн'], ['absent', 'не был'], ['excused', 'отпросился (уважительная причина)']];
function seenAs(x) { // как решила система (или ручная отметка), словами и цветом, как в журнале группы
  const [t, cls] = x.status === 'present' ? [x.place === 'online' ? 'онлайн' : 'в классе', 'lime'] : x.status === 'partial' ? ['был частично', 'orange'] : x.status === 'excused' ? ['отпросился', 'purple'] : ['не был', 'red'];
  return `<span class="pill ${cls}">${t}</span>${x.late ? ` <span class="pill orange">опоздал на ${x.lateMin} мин</span>` : ''}${x.left ? ' <span class="pill orange">ушёл раньше</span>' : ''}`
    + `${x.manual ? ' <span class="pill purple">исправлено вручную</span>' : ''}${x.disputed ? ' <span class="pill orange">спорно: проверьте</span>' : ''}${x.newcomer ? ' <span class="pill">первый урок в группе</span>' : ''}`;
}
const fixLine = (f) => `<li>${esc(f.name)}: ${esc(f.was)} → <b>${esc(f.now)}</b>${f.reason ? ` («${esc(f.reason)}»)` : ''} <span class="muted small">· ${esc(f.roleWord ? f.roleWord + ' ' : '')}${esc(f.by)}</span></li>`;
function checkCard(x, open) {
  const n = x.students.length, here = x.students.filter((s) => s.status === 'present' || s.status === 'partial').length;
  return `<details class="ac-lesson"${open ? ' open' : ''}><summary><b>${esc(x.lesson)}</b> <span class="muted small">· ${esc(x.group)} · ${esc(day(x.startedAt))}, ${esc(hm(x.startedAt))}</span>
      <span class="ac-sum">был ${here} из ${n}${x.disputed ? ` · <b class="ac-warn">спорных ${x.disputed}</b>` : ''}${x.changed ? ' · <b class="ac-warn">исправлено после проверки</b>' : ''}</span></summary>
    <ul class="ac-list">${x.students.map((st) => `<li class="ac-row"><span class="ac-name">${esc(st.name)}</span><span class="ac-seen">${seenAs(st)}</span>
      <button type="button" class="action ghost sm" data-fix="${esc(st.studentId)}" data-m="${esc(x.meetingId)}" data-name="${esc(st.name)}" data-manual="${st.manual ? 1 : ''}">Исправить</button></li>`).join('')}</ul>
    ${x.outside ? `<p class="note">Ещё ${x.outside} — вписали имя сами, их нет в списке группы: посмотрите в журнале группы.</p>` : ''}
    ${x.fixes.length ? `<p class="note" style="margin-bottom:4px">Исправлено:</p><ul class="ac-fixes">${x.fixes.map(fixLine).join('')}</ul>` : ''}
    <div class="actions"><button type="button" class="action sm" data-confirm="${esc(x.meetingId)}" data-g="${esc(x.groupId)}">Всё верно</button><span class="muted small">Подтвердите, когда сверили со списком класса. Неверно — «Исправить» у ученика.</span></div></details>`;
}
function checksHtml(c) {
  if (!c) return '';
  const live = c.live.map((x) => `<p class="note" style="margin:0 0 8px">Идёт урок: ${esc(x.lesson)}, ${esc(x.group)}. Проверить посещаемость можно после его окончания.</p>`).join('');
  return `<section class="card ac-card"><h3>Проверить посещаемость${c.pending.length ? ' · ' + c.pending.length : ''}</h3>${live}
      ${c.pending.length ? `<p class="note" style="margin:0 0 8px">Кого платформа посчитала на уроке. Сверьте с тем, кто был на самом деле: ошибки системы видно по вашим исправлениям. Спорные — первыми.</p>${c.pending.map((x, i) => checkCard(x, i === 0)).join('')}`
        : '<p class="note" style="margin:0">Все уроки за две недели проверены.</p>'}
      ${c.done.length ? `<details class="lp-more"><summary><b>Проверено: ${c.done.length}</b> <span class="muted small">— за две недели</span></summary><ul class="ac-done">${c.done.map((x) => `<li><b>${esc(x.lesson)}</b> <span class="muted small">· ${esc(x.group)} · ${esc(day(x.startedAt))}</span><br><span class="small">Всё верно: ${esc(x.check.roleWord ? x.check.roleWord + ' ' : '')}${esc(x.check.by)}, ${esc(day(x.check.at))} ${esc(hm(x.check.at))}</span>${x.fixes.length ? `<ul class="ac-fixes">${x.fixes.map(fixLine).join('')}</ul>` : ''}</li>`).join('')}</ul></details>` : ''}</section>`;
}
async function askFix(b) {
  const opts = [...FIX, ...(b.dataset.manual ? [['auto', 'вернуть, как решила система']] : [])];
  // не записалось (нет причины, сбой): окно снова, с тем, что уже набрали (27.12)
  for (let status = opts[0][0], reason = ''; ;) {
    const ok = await confirmDialog({ title: 'Исправить: ' + b.dataset.name, ok: 'Исправить',
      text: `<fieldset class="ac-opts">${opts.map(([v, t]) => `<label><input type="radio" name="acFix" value="${v}"${v === status ? ' checked' : ''}> ${t}</label>`).join('')}</fieldset>
      <label class="field"><span>Почему (увидят учитель и менеджер)</span><input class="input" id="acWhy" maxlength="200" value="${esc(reason)}" placeholder="Например: была в классе, сел телефон" style="width:100%"></label>` });
    if (!ok) return false;
    status = document.querySelector('input[name=acFix]:checked')?.value || 'class';
    reason = (document.getElementById('acWhy')?.value || '').trim();
    try { await api('/api/teacher/meetings/' + b.dataset.m + '/mark', { method: 'POST', body: { studentId: b.dataset.fix, status, reason } }); toast('Исправлено: сразу в журнале и статистике'); return true; }
    catch (err) { toast(err.message); }
  }
}

export async function renderSupport(app) {
  document.title = 'Сегодня · MetaLabs';
  const live = onPage(), s = await api('/api/teacher/support');
  const back = app.querySelector('.sup-page') ? keepWork(app) : () => {}; // «Связался» в свёрнутом списке его не закрывает
  const wa = (phone, text) => `https://wa.me/${esc(phone)}?text=${encodeURIComponent(text)}`;
  const row = (x) => `<li class="care-row">
      <div class="care-who"><a href="#/students/${esc(x.studentId)}"><b>${esc(x.name)}</b></a> <span class="muted small">${esc(x.group)}${x.mode === 'online' ? ' · онлайн' : x.mode === 'hybrid' ? ' · гибрид' : ''}</span></div>
      <ul class="care-why">${x.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      ${x.note ? `<p class="care-note">📝 ${esc(x.note)}</p>` : ''}${contactHtml(x.contact)}
      <div class="actions care-acts">${x.phone ? `<a class="action secondary sm" href="${wa(x.phone, x.texts.student)}" target="_blank" rel="noopener">Ученику · ${esc(formatPhone(x.phone))}</a>` : ''}${x.parentPhone ? `<a class="action secondary sm" href="${wa(x.parentPhone, x.texts.parent)}" target="_blank" rel="noopener">Родителю${x.parentName ? ' ' + esc(x.parentName) : ''} · ${esc(formatPhone(x.parentPhone))}</a>` : ''}${!x.phone && !x.parentPhone ? '<span class="muted small">Номеров нет: спросите у менеджера</span>' : ''}
        <button type="button" class="action ghost sm" data-contact="${esc(x.studentId)}" data-name="${esc(x.name)}">Связался</button></div></li>`;
  const fresh = s.attention.filter((x) => !x.contact), done = s.attention.filter((x) => x.contact);
  app.innerHTML = `<main class="t-main sup-page"><h1 class="title">Требуют внимания${s.attention.length ? ' · ' + s.attention.length : ''}</h1>
    <p class="note" style="margin:4px 0 16px">Ваши группы: ${s.groups.map((g) => `<a href="#/groups/${esc(g.id)}">${esc(g.title)}</a>`).join(', ') || 'пока не назначены (их назначает менеджер)'}. Причины считает платформа: пропуски, несданные домашние задания, тесты уроков. Связались с учеником или родителем — нажмите «Связался»: отметку увидят учитель и менеджер, второй не будет звонить о том же.</p>
    ${checksHtml(s.checks)}
    ${s.review ? `<section class="card wk-review"><p style="margin:0"><b>Работы на проверке: ${s.review}</b></p><a class="action sm" href="#/work">Проверить</a></section>` : ''}
    <section class="card"><h3>Связаться${fresh.length ? ' · ' + fresh.length : ''}</h3>${fresh.length ? `<ul class="care-list">${fresh.map(row).join('')}</ul>` : '<p class="note" style="margin:0">Со всеми, кому нужно внимание, уже связались за последние две недели.</p>'}</section>
    ${done.length ? `<details class="card lp-more"><summary><b>Уже связались: ${done.length}</b> <span class="muted small">— причина осталась; через две недели без связи ученик вернётся наверх</span></summary><ul class="care-list">${done.map(row).join('')}</ul></details>` : ''}
    ${s.watch.length ? `<details class="card lp-more"><summary><b>Присмотреться: ${s.watch.length}</b> <span class="muted small">— пока одна причина</span></summary><ul class="care-list">${s.watch.map(row).join('')}</ul></details>` : ''}
    ${s.snoozed.length ? `<details class="card lp-more"><summary><b>Отложены учителем: ${s.snoozed.length}</b></summary><ul class="care-list">${s.snoozed.map(row).join('')}</ul></details>` : ''}</main>`;
  back();
  const again = () => live() && renderSupport(app);
  app.onclick = async (e) => {
    const b = e.target.closest('[data-contact]');
    if (b && await askContact(b.dataset.contact, b.dataset.name)) again();
    const f = e.target.closest('[data-fix]');
    if (f && await askFix(f)) again();
    const c = e.target.closest('[data-confirm]');
    if (c) {
      c.disabled = true;
      try { const r = await api('/api/teacher/meetings/' + c.dataset.confirm + '/confirm', { method: 'POST', body: { groupId: c.dataset.g } }); toast('Посещаемость подтверждена' + (r.check.fixes ? ', исправлений: ' + r.check.fixes : '')); again(); }
      catch (err) { c.disabled = false; toast(err.message); }
    }
  };
}
