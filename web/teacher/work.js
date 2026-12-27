// Вопросы учеников и кабинет саппорта (22.12, SPEC.md §7.35; docs/UX.md §5з57, §5з74).
// «Вопросы» (/teacher/work): вопросы к заданиям по своим группам, рядом код ученика и итог автопроверки. Оценку ставит автопроверка;
// здесь её можно исправить (тройка и двойка только с комментарием) и поставить там, где автопроверка не смогла. У учителя, саппорта.
// Кабинет саппорта (/teacher/ у роли support): кто требует внимания по всем его группам (не ходит, не сдаёт ДЗ, проседает тест) —
// причины, WhatsApp ученику и родителю, «Связался»; сверху — вопросы учеников и уроки, посещаемость которых он ещё не проверил
// («Всё верно» или «Исправить» по ученику). Сервер: server/services/work.js, analytics.js, contacts.js, checks.js
import { api, esc, toast, waiting, confirmDialog, keepWork, onPage } from '/app/core.js';
import { formatPhone } from '/app/validate.js';
import { contactHtml, askContact } from '/app/contact.js';
import { pageDoc, rel } from '/app/page-doc.js';
import { codeHtml } from './work-code.js';

const day = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const size = (b) => (b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' КБ' : (b / 1024 / 1024).toFixed(1).replace('.', ',') + ' МБ');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);

// ───────── «Вопросы» (27.12, Кирилл: «вопрос, который вместе с заданием пришел бы саппорту»; docs/UX.md §5з74): один вопрос на экране.
// Слева код ученика без текста задания (или его страница), справа вопрос, шаги автопроверки и ответ. Ответил — сразу следующий: он уже
// загружен. После вопросов идут работы, которые автопроверка не смогла оценить: вместо ответа оценка и комментарий.
// one — открыть одну работу из карточки ученика, чтобы исправить оценку; ask — один вопрос, чтобы исправить ответ
const PAGE_RULES = "default-src 'none'; style-src 'unsafe-inline' https:; font-src https: data:; img-src https: data: blob:; media-src https: data:; script-src 'unsafe-inline' data: https:; connect-src https:; form-action 'none'";
const soft = (t) => String(t).replace(/[А-ЯЁ]/g, (ch, i) => (i ? ch.toLowerCase() : ch));
export async function renderQueue(app, one, ask) {
  document.title = 'Вопросы · MetaLabs';
  const live = onPage();
  const single = one || ask;
  const fetchList = async () => { const r = await api('/api/teacher/work'); return [...r.questions.map((x) => ({ ...x, q: true })), ...r.list]; };
  let list = one ? [{ id: one }] : ask ? [{ id: ask, q: true }] : await fetchList();
  if (!live()) return;
  let i = 0, w = null, busy = false;
  const cache = new Map();
  const work = (id) => Promise.all([api('/api/teacher/work/' + encodeURIComponent(id)), api('/api/teacher/work/' + encodeURIComponent(id) + '/content').catch((e) => ({ error: e.message }))]);
  const load = ({ id, q }) => {
    if (!cache.has(id)) {
      const p = q ? api('/api/teacher/work-questions/' + encodeURIComponent(id)).then(async (x) => [...(x.workId ? await work(x.workId) : [{ none: true, history: [] }, {}]), x]) : work(id);
      p.catch(() => cache.delete(id)); // не загрузилась заранее: попробуем, когда до неё дойдёт очередь
      cache.set(id, p);
    }
    return cache.get(id);
  };
  const drop = (id) => { cache.delete(id); list = list.filter((x) => x.id !== id); if (i >= list.length) i = 0; };

  async function show() {
    if (!list.length) {
      if (!single) list = await fetchList(); // пока отвечали, могли спросить ещё
      dispatchEvent(new CustomEvent('work-count', { detail: list.filter((x) => x.q).length }));
      if (!live()) return;
      if (!list.length) { w = null; app.innerHTML = '<main class="t-main"><h1 class="title">Вопросы учеников</h1><section class="card"><p class="note" style="margin:0">Вопросов нет. Задания проверяет и оценивает автопроверка, а когда ученик спросит, вопрос появится здесь вместе с его кодом.</p></section></main>'; return; }
      i = 0;
    }
    const at = list[i], id = at.id;
    w = null;
    if (!cache.has(id)) app.innerHTML = `<main class="t-main">${waiting('Загружаю…', true)}</main>`;
    let got;
    try { got = await load(at); } catch (e) { if (live()) app.innerHTML = `<main class="t-main"><h1 class="title">Вопросы учеников</h1><section class="card"><p class="note">${esc(e.message)}</p><div class="actions"><button type="button" class="action sm" data-again>Попробовать ещё раз</button></div></section></main>`; return; }
    if (!live() || list[i]?.id !== id) return;
    w = { ...at, ...got[0], ...(got[2] ? { ask: got[2], studentId: got[2].studentId, name: got[2].name, group: got[2].group, lesson: got[2].lesson, lessonId: got[2].lessonId, partName: got[2].partName } : {}), code: got[1] };
    draw();
    scrollTo(0, 0);
    if (list.length > 1) load(list[(i + 1) % list.length]).catch(() => {});
  }

  function draw() {
    const files = w.code.files || [], own = files.filter((f) => f.start === null || f.text !== f.start), same = files.filter((f) => !own.includes(f));
    const states = Object.fromEntries((w.auto?.steps || []).map((s) => [s.n, s.state]));
    const hasPage = /^(html|htmlx|js)\//.test(w.lessonId) && !!w.code.page?.['index.html'], pageFirst = hasPage && /^html/.test(w.lessonId);
    const hist = w.history.filter((h) => h.id !== w.id && h.grade !== null);
    const f = w.auto?.fix, q = w.ask;
    app.innerHTML = `<main class="t-main wk-page">
      <div class="wk-head"><div><h1 class="title">${one ? 'Оценка за работу' : ask ? 'Ответ на вопрос' : q ? 'Вопросы учеников · ' + list.filter((x) => x.q).length : 'Работы без оценки · ' + list.length}</h1>
        <p class="wk-who"><a href="#/students/${esc(w.studentId)}"><b>${esc(w.name)}</b></a> <span class="muted">${w.group ? esc(w.group) + ' · ' : ''}${esc(w.lesson)} · ${esc(w.partName)}${w.at && !w.none ? ` · сдано ${esc(day(w.at))}` : ''}</span></p></div>
        ${list.length > 1 ? '<button type="button" class="action ghost sm" data-skip>Пропустить</button>' : ''}</div>
      ${w.left ? '<p class="callout orange">Ученик убран из группы: оценка сохранится, но в его кабинете её уже не увидят.</p>' : ''}
      <div class="wk-grid"><section class="wk-left card">
          ${hasPage ? `<div class="seg wk-seg"><button type="button" data-view="code" aria-pressed="${!pageFirst}">Код</button><button type="button" data-view="page" aria-pressed="${pageFirst}">Страница</button></div>` : ''}
          <div class="wk-code" data-pane="code"${pageFirst ? ' hidden' : ''}>${w.code.error ? `<p class="note">Код не открылся: ${esc(w.code.error)}. Скачайте архив.</p>` : own.map((x) => `<h2 class="wk-file">${esc(x.name)}</h2>${codeHtml(x, states)}`).join('') || `<p class="note">${w.none ? 'Работу ещё не сдавал: кода пока нет.' : 'Ученик ничего не изменил в заготовке.'}</p>`}
            ${same.length ? `<p class="note wk-same">Без изменений: ${same.map((x) => esc(x.name)).join(', ')}</p>` : ''}</div>
          ${hasPage ? `<div data-pane="page"${pageFirst ? '' : ' hidden'}></div>` : ''}
        </section>
        <form class="wk-side card wk-form${q ? ' wk-q' : ''}" data-seen="${(q ? q.reply?.at : w.gradedAt) || 0}" novalidate><div class="wk-info">
          ${q ? `${q.earlier.map((x) => `<div class="wk-ask wk-was"><p>${esc(x.text)}</p><p><b>${esc(x.reply.by || 'Ответ')}:</b> ${esc(x.reply.text)}</p></div>`).join('')}<div class="wk-ask"><p>${esc(q.text)}</p><span class="muted small">Спросил(а) ${esc(day(q.at))}</span></div>` : ''}
          ${w.auto ? `<p class="wk-sum"><b>Автопроверка: ${w.auto.done} из ${w.auto.total}</b></p>
            ${w.auto.steps ? `<ul class="wk-steps">${w.auto.steps.map((s) => `<li><button type="button" data-go="${s.n}" data-s="${s.state}" aria-label="Шаг ${s.n}: ${esc(soft(s.title))}, ${s.state === 'ok' ? 'сделано' : s.state === 'bad' ? 'не сделано' : 'посмотрите сами'}"><i aria-hidden="true">${s.state === 'ok' ? '✓' : s.state === 'bad' ? '✗' : '?'}</i><span>${esc(soft(s.title))}</span></button></li>`).join('')}</ul>` : ''}
            ${f && (f.mine.length || f.expected.length || f.labels.length) ? `<p class="note wk-fix"><b>Шаг ${f.n}.</b> ${f.labels.length ? 'Не совпало: ' + esc(f.labels.join(', ')) + '. ' : ''}${f.expected.length ? 'Ждали: ' + esc(f.expected.join(' · ')) + '. ' : ''}${f.mine.length ? 'Вышло: ' + esc(f.mine.join(' · ')) : f.expected.length ? 'Вышло: ничего' : ''}</p>` : ''}
            ${(w.auto.notes || []).map((n) => `<p class="note wk-fix">${esc(n)}</p>`).join('')}` : q ? '' : '<p class="note" style="margin:0">Автопроверка не смогла проверить эту работу: оценку выбираете вы.</p>'}
          ${hist.length ? `<p class="note" style="margin:0">Раньше: ${hist.map((h) => `${esc(day(h.at))}, оценка ${h.grade}${h.comment ? ` («${esc(h.comment)}»)` : ''}`).join('; ')}</p>` : ''}
          ${w.grade && !q ? `<p class="note" style="margin:0">Сейчас оценка ${w.grade}${w.byRole === 'auto' ? ' от автопроверки' : w.by ? ', поставил(а) ' + esc(w.by) : ''}. Новая заменит её.</p>` : ''}
          ${w.late && !q ? `<p class="note" style="margin:0"><b>Сдано позже срока</b>, после начала следующего урока. ${w.byRole === 'auto' || !w.grade ? 'Автопроверка за это снижает на балл. ' : ''}Оценка, которую поставите вы, останется как есть.</p>` : ''}
          ${q ? (w.grade ? `<p class="note" style="margin:0">Оценка ${w.grade}. <a href="/teacher/work/${esc(w.id)}" target="_blank" rel="noopener">Исправить оценку ↗</a></p>` : '')
    : `<label class="field"><span>Комментарий ученику</span><textarea class="input" name="comment" rows="3" maxlength="1000" placeholder="У 5 и 4 можно не писать">${esc(w.comment || '')}</textarea></label>`}
          <p class="wk-files">${w.none ? '' : `<a href="/api/teacher/work/${esc(w.id)}/download">Скачать архив (${size(w.size)})</a> `}<a href="/teacher/l/${esc(w.lessonId)}" target="_blank" rel="noopener">Урок и решение ↗</a></p>
          </div><div class="wk-foot">
          ${q ? `<label class="field"><span>Ответ ученику</span><textarea class="input" name="text" rows="4" maxlength="1000">${esc(q.reply?.text || '')}</textarea></label>`
    : `<fieldset class="wk-grades"><legend>Оценка</legend>${[5, 4, 3, 2].map((g) => `<label class="wk-g"><input type="radio" name="grade" value="${g}"${w.grade === g ? ' checked' : ''}><span>${g}</span></label>`).join('')}</fieldset>`}
          <p class="wk-msg" aria-live="polite"></p>
          <button type="submit" class="action wk-ok">${q ? 'Ответить' : 'Поставить оценку'}</button>
          <p class="note wk-keys">${q ? 'Ctrl + Enter отправляет ответ' : 'Цифры 5, 4, 3, 2 выбирают оценку, Enter сохраняет'}</p>
          </div>
        </form></div>
      ${list.length > 1 ? `<details class="card lp-more wk-all"><summary><b>Весь список: ${list.length}</b></summary><ul>${list.map((x, k) => `<li><button type="button" class="link" data-pick="${k}"${k === i ? ' aria-current="true"' : ''}>${esc(x.name)}</button> <span class="muted small">${esc(x.group)} · ${esc(x.lesson)}${x.q ? '' : ' · без оценки'}</span></li>`).join('')}</ul></details>` : ''}</main>`;
    if (pageFirst) runPage('index.html');
  }
  const form = () => app.querySelector('.wk-form');
  // страница ученика: в рамке без доступа к сайту и входу проверяющего; скрипты работают только внутри неё
  function runPage(name) {
    const box = app.querySelector('[data-pane="page"]');
    box.innerHTML = '<iframe class="wk-frame" title="Страница ученика" sandbox="allow-scripts"></iframe>';
    box.firstChild.srcdoc = pageDoc({ files: w.code.page, name, images: w.code.images, policy: PAGE_RULES, base: `${location.origin}/${w.lessonId}/materials/${w.part}/` });
  }

  async function save() {
    if (busy || !w) return;
    if (w.ask) { await answer(); return; }
    const el = form(), msg = el.querySelector('.wk-msg'), send = el.querySelector('[type=submit]'), cur = w;
    const grade = Number(el.grade.value), comment = el.comment.value.trim();
    if (!grade) { msg.textContent = 'Выберите оценку'; return; }
    if (grade <= 3 && !comment) { msg.textContent = 'У тройки и двойки нужен комментарий: что исправить'; el.comment.focus(); return; }
    busy = send.disabled = true;
    try {
      await api('/api/teacher/work/' + cur.id + '/grade', { method: 'POST', body: { grade, comment, seen: Number(el.dataset.seen) || 0 } });
      if (!live()) return;
      if (single) { cache.clear(); toast('Оценка ' + grade + ' поставлена'); } else {
        toast(`${cur.name}: ${grade}`, 6000, { label: 'Исправить', run: () => { location.hash = '#/work/' + cur.id; } });
        drop(cur.id);
      }
      await show();
    } catch (err) {
      msg.textContent = err.message; send.disabled = false;
      if (err.status !== 409) return;
      // ученик сдал новую версию: открыть её, набранное остаётся, оценку ставят заново; работу уже оценил другой — из очереди она уходит
      cache.clear();
      const d = await api('/api/teacher/work/' + cur.id).catch(() => null);
      if (!d || !live()) return;
      const fresh = d.history[0];
      if (!one && fresh.status === 'graded') { drop(cur.id); toast(err.message, 6000); await show(); return; }
      list[i] = { ...list[i], id: fresh.id };
      await show();
      if (comment && form()) form().comment.value = comment;
      if (form()) form().querySelector('.wk-msg').textContent = err.message;
    } finally { busy = false; }
  }

  // ответ ученику: придёт в его кабинет. Пока писали, ответил другой — его ответ не стираем, показываем
  async function answer() {
    const el = form(), msg = el.querySelector('.wk-msg'), send = el.querySelector('[type=submit]'), cur = w.ask, text = el.text.value.trim();
    if (!text) { msg.textContent = 'Напишите ответ'; el.text.focus(); return; }
    busy = send.disabled = true;
    try {
      await api('/api/teacher/work-questions/' + cur.id + '/reply', { method: 'POST', body: { text, seen: Number(el.dataset.seen) || 0 } });
      if (!live()) return;
      if (single) { cache.clear(); toast('Ответ исправлен'); } else {
        toast('Ответ отправлен: ' + cur.name, 6000, { label: 'Исправить', run: () => { location.hash = '#/work/q/' + cur.id; } });
        drop(cur.id);
        dispatchEvent(new CustomEvent('work-count', { detail: list.filter((x) => x.q).length }));
      }
      await show();
    } catch (err) {
      msg.textContent = err.message; send.disabled = false;
      if (err.status === 409 && !single) { drop(cur.id); toast(err.message, 6000); await show(); }
    } finally { busy = false; }
  }

  app.onsubmit = (e) => { if (e.target.closest('.wk-form')) { e.preventDefault(); save(); } };
  app.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-again')) show();
    else if (b.hasAttribute('data-skip')) { i = (i + 1) % list.length; show(); }
    else if (b.dataset.pick) { i = Number(b.dataset.pick); show(); }
    else if (b.dataset.view) view(b.dataset.view);
    else if (b.dataset.go) {
      if (app.querySelector('[data-pane="page"]')) view('code');
      app.querySelector(`.wk-step[data-step="${b.dataset.go}"]`)?.scrollIntoView({ block: 'start' });
    }
  };
  function view(name) {
    app.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.view === name)));
    app.querySelectorAll('[data-pane]').forEach((x) => { x.hidden = x.dataset.pane !== name; });
    if (name === 'page' && !app.querySelector('.wk-frame')) runPage('index.html');
  }
  // клавиши работают, пока открыт этот экран и не набирают текст
  const onKey = (e) => {
    if (!live()) { removeEventListener('keydown', onKey); removeEventListener('message', onGo); return; }
    if (!w || e.repeat || e.altKey || document.querySelector('dialog[open]')) return;
    const typing = e.target.closest?.('textarea, input:not([type=radio]), select');
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || (!typing && !e.target.closest?.('button, a, summary')))) {
      e.preventDefault();
      save();
    } else if (!w.ask && !typing && !e.ctrlKey && !e.metaKey && /^[2-5]$/.test(e.key)) { form().querySelector(`[name=grade][value="${e.key}"]`).checked = true; }
  };
  const onGo = (e) => { // ссылка на другую страницу работы (about.html)
    const fr = app.querySelector('.wk-frame');
    if (!fr || e.source !== fr.contentWindow || !e.data?.__mlp || !e.data.go) return;
    const f = rel('index.html', e.data.go);
    if (w?.code.page[f] !== undefined && /\.html?$/i.test(f)) runPage(f);
  };
  addEventListener('keydown', onKey);
  addEventListener('message', onGo);
  await show();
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
    ${s.questions || s.review ? `<section class="card wk-review"><p style="margin:0"><b>${[s.questions && 'Вопросы учеников: ' + s.questions, s.review && 'Работы без оценки: ' + s.review].filter(Boolean).join(' · ')}</b></p><a class="action sm" href="#/work">${s.questions ? 'Ответить' : 'Поставить оценку'}</a></section>` : ''}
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
