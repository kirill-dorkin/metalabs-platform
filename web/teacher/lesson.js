// Кабинет · страница урока — всё про один урок, по вкладкам (15.11: была одна длинная страница — Кирилл: «не интуитивно»):
//   Подготовка — ссылка группы и поля для CRM (в порядке формы CRM), подготовка учеников, проверка урока
//   Урок — «Открыть урок для группы», присутствие, темп, практика, «возврат» к прошлым темам
//   После урока — тест: кто прошёл, кто нет, трудные вопросы
//   Ответы теста — вопросы с ответами
// Вкладка открывается сама по состоянию урока: ссылки нет или урок не начался — «Подготовка», трансляция идёт — «Урок», прошёл — «После урока».
// Адрес: #/l/<трек>/<NN>[?g=<группа>]; набор «возврата» — #/l/review/<id> (только результаты).
// Группа выбирается вверху и запоминается: ссылка, результаты и «не проходил» — по ней.
import { $, $$, api, esc, rich, codeBlock, toast, confirmDialog, pctClass, store } from '/app/core.js';
import { COLS as SM_COLS, rowCells, CSS as SM_CSS } from '/app/summary.js';
import { sendToSupport } from '/app/support.js';
import { skillHtml, refs } from './tree.js';
if (!document.getElementById('smCss')) { const st = document.createElement('style'); st.id = 'smCss'; st.textContent = SM_CSS; document.head.append(st); }

const app = $('#app');
let timer = null;
export const stop = () => { clearInterval(timer); timer = null; };

const cell = (v) => (v === null || v === undefined ? '<span class="muted">—</span>' : `<span class="pc ${pctClass(v)}">${v}%</span>`);
const when = (ms) => {
  if (!ms) return '';
  const d = new Date(ms);
  return new Date().toDateString() === d.toDateString()
    ? 'сегодня ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const langOf = (id) => (/^(html|review)\//.test(String(id)) ? undefined : 'js');
const MODE = { ready: 'урок не начался', live: 'идёт объяснение', free: 'практика', closed: 'урок прошёл — открыт «сам»' };
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);

async function copy(text, btn) {
  try { await navigator.clipboard.writeText(text); } catch { prompt('Скопируйте:', text); return; }
  if (btn) { const was = btn.textContent; btn.textContent = 'Скопировано ✓'; setTimeout(() => { btn.textContent = was; }, 1400); } else toast('Скопировано');
}

// Урок из карты курса (/course.js): название как в CRM, ДЗ, есть ли самостоятельный режим
function courseLesson(id) {
  // урок второго месяца растянутой группы (htmlx/14, /course.js: COURSE_SECOND): в карте курса его нет, номер и название свои
  const s = window.COURSE_SECOND?.[id];
  if (s) { const t = (window.COURSE?.tracks || []).find((x) => x.id === s.track); return t && { t, l: { n: s.n, title: s.title }, title: (t.prefix || t.name) + ' #' + s.n + '. ' + s.title }; }
  const [tid, nn] = id.split('/');
  const t = (window.COURSE?.tracks || []).find((x) => x.id === tid);
  const l = t?.lessons.find((x) => x.n === Number(nn));
  return t && l ? { t, l, title: (t.prefix || t.name) + ' #' + l.n + '. ' + l.title } : null;
}

// Группа страницы: из адреса (?g=), иначе запомненная (в том числе «все ученики» = ''), иначе первая
function pickGroup(groups, fromHash) {
  const ids = groups.map((g) => g.id);
  if (fromHash !== undefined) return ids.includes(fromHash) ? fromHash : '';
  const saved = store.get('ml_group');
  if (saved === '' || (saved && ids.includes(saved))) return saved;
  return ids[0] || '';
}

let S = null; // состояние открытой страницы урока

export async function route(parts, query) {
  stop();
  const id = parts.join('/');
  if (!/^([a-z]+\/\d{2}|review\/[\w-]+)$/.test(id)) { location.replace('#/program'); return; }
  let groups, rooms = [], quizzes, reviews = [], prog = [];
  try {
    // всё — одним заходом (15.11: было двумя подряд; каждый заход — дорога до сервера и обратно)
    const lessonOnly = !id.startsWith('review/');
    [groups, quizzes, rooms, reviews, prog] = await Promise.all([api('/api/teacher/groups'), api('/api/teacher/lessons'),
      lessonOnly ? api('/api/live/rooms?lesson=' + id) : [], lessonOnly ? api('/api/teacher/reviews') : [], lessonOnly ? api('/api/teacher/lessons/' + id + '/program') : []]);
  } catch (e) { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; return; }
  // без ?g= — группа, у которой этот урок следующий (так не перепутать группу)
  const nextFor = prog.filter((x) => x.state === 'next' || x.state === 'continue').map((x) => x.id);
  let gid = pickGroup(groups, query.get('g') ?? undefined);
  if (query.get('g') === null && nextFor.length && !nextFor.includes(gid)) gid = nextFor[0];
  store.set('ml_group', gid);
  S = { tab: query.get('tab'), byGroup: query.get('g') !== null, id, groups, gid, rooms, prog, reviews: reviews.filter((r) => r.anchor === id), hasQuiz: id.startsWith('review/') || quizzes.some((q) => q.id === id), course: courseLesson(id), openRows: new Set(), hw: null };
  render();
}

const group = () => S.groups.find((g) => g.id === S.gid) || null;
// «для 15 группы», «у 15 группы»: название группы — в родительном падеже. Есть слово «группа» — склоняем его;
// нет («Fullstack-15») — «группы «Fullstack-15»»
const ofGroup = (title) => {
  const t = String(title || '');
  return /(^|\s)[Гг]руппа(?=$|[\s),.])/.test(t) ? t.replace(/(^|\s)[Гг]руппа(?=$|[\s),.])/, '$1группы') : `группы «${t}»`;
};

// урок для группы по её программе: следующий / пройден / рано (сервер всё равно не даст сделать не то)
const progOf = (gid) => (S.prog || []).find((x) => x.id === gid) || null;
const STATE = { next: 'следующий урок', continue: 'проведён · можно продолжить', done: 'пройден', soon: 'через один урок', later: 'рано', locked: 'рано', unset: 'место не задано' };
const nextLinks = (st, gid) => (st.current || []).map((c) => `<a class="action" href="#/l/${c.id}?g=${gid}">Перейти к ${esc(c.name)} →</a>`).join('');
function progGate(st, gid, { teach = false } = {}) {
  const fix = st.state === 'unset' ? `<a class="action" href="#/groups/${gid}">Указать место в программе →</a>` : nextLinks(st, gid);
  return `<div class="callout ${st.state === 'done' ? 'purple' : 'orange'} lp-gate"><b>${teach ? 'Трансляцию этого урока для группы не начать.' : 'Ссылку урока для группы не создать.'}</b> ${esc(st.message)}${fix ? `<div class="actions" style="margin-top:10px">${fix}</div>` : ''}</div>`;
}
const room = () => (S.gid ? S.rooms.find((r) => r.group === S.gid) : null);
const roomUrl = (code) => location.origin + '/' + S.id + '/?live=' + code;
const quizUrl = () => location.origin + '/quiz/?lesson=' + S.id + (room() ? '&g=' + room().code : '');

function groupBar() {
  if (!S.groups.length) {
    return `<div class="lp-groups"><span class="muted small">Групп пока нет — ссылки и результаты общие.</span>${window.MLU?.role === 'teacher' ? '<span class="muted small">Группы назначит руководитель обучения.</span>' : '<a class="text-btn" href="#/groups">+ Создать группу</a>'}</div>`; // группу заводит руководитель (27.11)
  }
  return `<div class="lp-groups" role="tablist" aria-label="Группа">
    ${S.groups.map((g) => { const st = progOf(g.id); return `<button type="button" role="tab" class="lp-chip${g.id === S.gid ? ' on' : ''}${st && !st.canLink ? ' lp-off' : ''}" data-g="${g.id}" aria-selected="${g.id === S.gid}">${esc(g.title)} <small>· ${st ? STATE[st.state] || '' : g.count + ' ' + plural(g.count, 'ученик', 'ученика', 'учеников')}</small></button>`; }).join('')}
    <button type="button" role="tab" class="lp-chip${!S.gid ? ' on' : ''}" data-g="" aria-selected="${!S.gid}">Все ученики</button>
    <a class="text-btn lp-gm" href="#/groups">Группы →</a></div>`;
}

// 1. До урока: ссылка группы и поля для CRM
function beforeHtml() {
  const g = group(), r = room();
  let link;
  if (g && r) {
    link = `<p class="lp-status"><span class="pill lime">ссылка готова</span> для ${esc(ofGroup(g.title))} · ${esc(MODE[r.mode] || r.mode)}. Вставьте поля ниже в CRM. <button type="button" class="action secondary sm" data-tab="lesson">Перейти к уроку →</button></p>`;
  } else if (g && progOf(g.id) && !progOf(g.id).canLink) {
    link = progGate(progOf(g.id), g.id);
  } else if (g) {
    link = `<div class="lp-link"><div class="lp-link-l"><span class="small muted">У <b>${esc(ofGroup(g.title))}</b> ещё нет ссылки на этот урок</span></div>
      <div class="actions"><button class="action" data-new>Создать ссылку для ${esc(ofGroup(g.title))}</button></div></div>
      <p class="note">Одна ссылка на группу: её вставляют в CRM, по ней же ученики потом попадают на тест урока.</p>`;
  } else {
    const list = S.rooms.map((x) => {
      const gg = S.groups.find((y) => y.id === x.group);
      return `<tr><td><b>${gg ? esc(gg.title) : '<span class="muted">без группы</span>'}</b></td><td class="mono small">${esc(roomUrl(x.code))}</td><td class="small muted">${esc(MODE[x.mode] || x.mode)}</td><td><button class="text-btn" data-copy="${esc(roomUrl(x.code))}">Копировать</button></td></tr>`;
    }).join('');
    link = (S.groups.length ? '<p class="note">Выберите группу вверху — у каждой группы своя ссылка на урок.</p>' : '<div class="actions"><button class="action" data-new>Создать ссылку для группы</button></div>')
      + (list ? `<div class="table-wrap" style="margin-top:12px"><table class="t"><thead><tr><th>Группа</th><th>Ссылка</th><th>Статус</th><th></th></tr></thead><tbody>${list}</tbody></table></div>` : '');
  }
  return `<section class="card lp-step"><div class="lp-body"><h2>Для CRM</h2>${link}
    <div id="crmBody"><p class="note">Загружаю…</p></div>
    <div class="lp-sub" id="lpPrep" hidden></div></div></section>`;
}

// «Не закончили, продолжим на следующем» (22.11, docs/TZ.md 3.2 п. 4): только что прошедший урок группы (до 2 дней) —
// следующее занятие получит тот же урок; проверку повторяет сервер (program.markContinue)
function contHtml() {
  const p = progOf(S.gid);
  if (!p || !(p.state === 'continue' || (p.state === 'done' && p.date && Date.now() - p.date < 2 * 86_400_000))) return '';
  return `<section class="card lp-step" id="lpCont"><div class="lp-body lp-cont"><p>Урок не уложился в занятие? Следующее занятие ${esc(ofGroup(group()?.title || ''))} начнётся с этого же урока, дальнейшие сдвинутся.</p>
    <button type="button" class="btn" id="contNext">Не закончили, продолжим на следующем</button></div></section>`;
}

// Запись урока (22.11, docs/TZ.md 3.5): после урока — единственное поле преподавателя. Части («+ Продолжение»), «Записи нет»,
// запись этого же урока у другой группы. Карточка — первой на «После урока», пока урок группы не начинался — не видна
const recApi = () => '/api/teacher/groups/' + S.gid + '/lessons/' + S.id + '/recording';
async function loadRec(editPart) {
  const card = $('#lpRec'), p = progOf(S.gid), r = room();
  if (!card || !p || !(p.state === 'done' || p.state === 'continue' || (r && r.mode !== 'ready'))) return;
  let d;
  try { d = await api(recApi()); } catch { return; }
  const form = (n) => `<div class="rec-form"><label class="field"><span>${n === 1 ? 'Ссылка на запись YouTube' : 'Продолжение записи: часть ' + n}</span>
    <input class="input" id="recUrl" data-part="${n}" placeholder="https://youtu.be/…" autocomplete="off" inputmode="url"></label>
    <p class="error" id="recErr" hidden></p><button type="button" class="btn main" id="recSave">Сохранить</button></div>`;
  const parts = d.parts.map((x) => `<li><b>Часть ${x.part}</b> ✓ <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.url)}</a>${x.fromGroup ? ' <span class="muted small">запись другой группы</span>' : ''}</li>`).join('');
  let html = '<h2>Запись урока</h2>';
  if (d.kind === 'video') html += `<ol class="rec-parts">${parts}</ol>` + (editPart ? form(editPart) : '<button type="button" class="btn" id="recMore" data-next="' + (d.parts.length + 1) + '">+ Продолжение</button>');
  else if (d.kind === 'none' && !editPart) html += '<p>Записи нет. По ссылке урока ученикам доступны презентация в режиме «сам», шпаргалка и ДЗ.</p><button type="button" class="btn" id="recAdd">Добавить запись</button>';
  else html += form(editPart || 1) + '<div class="rec-alt">' + d.others.map((o) => `<button type="button" class="btn" data-rec-from="${esc(o.groupId)}">Взять запись: ${esc(o.title)}</button>`).join('') + '<button type="button" class="btn" id="recNone">Записи нет</button></div>';
  $('#lpRecBody').innerHTML = html;
  card.hidden = false;
}
async function recPost(body) {
  try { await api(recApi(), { method: 'POST', body }); await loadRec(); return true; } catch (err) {
    const e = $('#recErr');
    if (e && err.field === 'url') { e.textContent = err.message; e.hidden = false; } else toast(err.message);
    return false;
  }
}

// 2. На уроке
function duringHtml() {
  const r = room(), g = group(), st = g ? progOf(g.id) : null;
  const teach = !st || st.canTeach;
  return `<section class="card lp-step"><div class="lp-body">
    ${st && !teach && (r || st.canLink) ? progGate(st, g.id, { teach: true }) : ''}
    ${st && st.state === 'continue' ? `<p class="note" style="margin:0 0 10px">${esc(st.message)}</p>` : ''}
    <div class="actions">
      ${r && teach ? `<a class="action" href="${esc(roomUrl(r.code))}" target="_blank" rel="noopener">${r.mode === 'live' || r.mode === 'free' ? 'Вернуться к уроку — трансляция идёт' : '▶ Начать урок'}</a><a class="action secondary" href="/${S.id}/" target="_blank" rel="noopener">Показать без учёта учеников</a>`
        : `<a class="action${r || (st && !teach) ? ' secondary' : ''}" href="/${S.id}/" target="_blank" rel="noopener">${st && !teach ? 'Показать без учёта учеников' : '▶ Показать презентацию'}</a>`}
      ${st && st.state === 'next' ? `<button type="button" class="action ghost" id="noBroadcast">Отметить: провели без платформы</button>` : ''}
      ${S.course?.l.self ? `<a class="action ghost" href="/${S.id}/?self#1" target="_blank" rel="noopener">Как видит ученик</a>` : ''}
    </div>
    ${r && teach ? `<details class="lp-more" style="margin-top:8px"><summary class="small">Если Wi-Fi в классе не работает</summary><p class="note">Покажите экран отметки: ученики в классе сканируют QR или вписывают код. Не показывайте его через демонстрацию экрана в Meet — код увидят дома.</p><div class="actions" style="margin-top:6px"><button type="button" class="action secondary" id="qrShow">Экран отметки (QR и код)</button></div></details>
      <details class="lp-more" style="margin-top:8px"><summary class="small">Как провести урок: проектор, второй экран, голосование</summary>
        <ol class="howto">
          <li><b>Начать.</b> «Открыть урок» → в презентации «Начать трансляцию». С этого момента считаются присутствие и опоздания; до этого ученики по ссылке видят «Урок скоро начнётся». Ученики отмечаются сами: в Wi-Fi класса — «в классе», остальные — «онлайн».</li>
          <li><b>Проектор.</b> Mac: Дисплеи → у проектора «Extended display». В презентации «☰ Меню» (справа вверху) → «На проектор» — она уйдёт на проектор во весь экран, у вас откроется второй экран. Не вышло — там же откроется помощник по шагам.</li>
          <li><b>Второй экран — только у вас.</b> Листаете отсюда (← →), видите заметки, кто на уроке, ответы голосования до закрытия. В Meet показывайте «Весь экран» → проектор.</li>
          <li><b>Онлайн-ученики и Meet.</b> В Meet — только голос: слайды ученики видят на платформе по ссылке группы (только так урок им засчитывается). Редактор кода показывайте демонстрацией экрана в Meet на время практики.</li>
          <li><b>Вопросы учеников.</b> Ученик нажимает «✋ Вопрос» — у вас слева внизу презентации и на втором экране очередь. Договорили мысль — «Слушаю»: у ученика «говорите в Meet»; потом «Ответил».</li>
          <li><b>Голосование.</b> На слайде-вопросе нажмите «▶ Начать · 1 мин» — ученики отвечают с телефонов и ноутбуков. Ответ и разбор откроются, когда ответят 80% или вы нажмёте «Показать ответ».</li>
          <li><b>Практика.</b> Ученики жмут «Проверить работу» на слайде практики. Кто где застрял — на втором экране и здесь, в «Практика: автопроверка». «Отпустить на практику» (<kbd>L</kbd>) — онлайн после этого могут отключиться.</li>
          <li><b>Закончить.</b> «☰ Меню» → «Эфир» → «Завершить трансляцию»: урок проведён, время начала и конца записано. Урок отмечается проведённым и сам — после 25 минут трансляции.</li>
        </ol></details>` : ''}

    ${S.id.startsWith('review/') ? '' : '<div class="lp-sub" id="lpAtt"></div>'}
    ${S.gid && /^(html|js|ts|git)\//.test(S.id) ? '<div class="lp-sub" id="lpPrac"></div>' : ''}
    ${S.gid && st && (st.state === 'next' || st.state === 'continue') ? '<div class="lp-sub" id="lpWarm"></div>' : ''}
    ${S.reviews.length ? `<p class="muted small lp-sub">Собранные раньше наборы «возврата»: ${S.reviews.slice(0, 4).map((x) => `<a class="text-btn" href="#/lessons/r/${x.rid}">${esc(when(x.createdAt))}</a>`).join(' · ')}</p>` : ''}
  </div></section>`;
}

// 3. После урока: тест
function afterShell() {
  if (!S.hasQuiz) return `<section class="card lp-step"><div class="lp-body"><p class="note">У этого урока нет теста.</p></div></section>`;
  return `<section class="card lp-step"><div class="lp-body"><div id="lpResults"><p class="note">Загружаю…</p></div></div></section>`;
}

function resultsHtml(d) {
  S.results = d; // для присутствия: «не был, но прошёл урок сам»
  const real = d.students.filter((s) => !s.missing);
  const tried = real.filter((s) => s.tries > 0).length;
  const passed = d.passedCount ?? 0, pass = d.passPercent ?? 70;
  const lessonPill = (s) => (s.passed ? '<span class="pill lime">урок пройден</span>' : s.tries ? '<span class="pill orange">урок не пройден</span>' : '');
  const total = d.group ? d.group.count : real.length;
  const active = real.filter((s) => s.active).length;
  const missing = d.students.filter((s) => s.missing).length;
  const link = quizUrl();
  const rows = d.students.map((s) => {
    const open = S.openRows.has(s.key);
    const name = `<b>${esc(s.name)}</b>${s.devices > 1 ? ` <span class="pill orange" title="Под этим именем проходили с ${s.devices} разных устройств (телефон и компьютер — нормально). Если ученик был один — проверьте, сам ли он проходил.">${s.devices} ${plural(s.devices, 'устройство', 'устройства', 'устройств')}</span>` : ''}${s.active ? ` <span class="pill lime">проходит · ${s.active.answered}/${s.active.total}</span>` : ''}`;
    if (s.missing) return `<tr class="lp-miss"><td><span class="tq-caret" style="visibility:hidden">▸</span> ${name}</td><td colspan="4"><span class="pill red">не проходил</span></td><td class="lp-hm"></td><td class="lp-hm"></td></tr>`;
    return `<tr class="tq-st${open ? ' open' : ''}" data-key="${esc(s.key)}">
      <td><span class="tq-caret">▸</span> ${name}</td>
      <td>${lessonPill(s)}</td><td class="lp-hm">${s.tries}</td><td>${cell(s.first)}</td><td>${cell(s.best)}</td>
      <td class="small lp-hm">${s.tries ? (s.weak.map(esc).join(', ') || '<span class="tq-green">всё верно</span>') : ''}</td>
      <td class="mono small lp-hm">${when(s.lastAt)}</td></tr>
      <tr class="tq-tries${open ? '' : ' hidden'}" data-for="${esc(s.key)}"><td colspan="7"><div class="tq-trylist">
        ${s.attempts.map((a, i) => `<div class="tq-try"><span class="mono small">Попытка ${i + 1} · ${when(a.createdAt)}</span>
          ${a.status === 'done' ? cell(a.percent) : `<span class="pill lime">проходит · ${a.answered}/${a.total}</span>`}
          ${a.status === 'done' ? `<a class="text-btn" href="#/lessons/a/${a.id}">Ответы →</a>` : '<span></span>'}
          <button class="text-btn tq-del" data-del="${a.id}" title="Удалить попытку">Удалить</button></div>`).join('')}
      </div></td></tr>`;
  }).join('');
  const hard = [...d.questions].filter((q) => q.n).sort((a, b) => a.right / a.n - b.right / b.n);
  const none = !tried && !active;
  return `${none ? `<p class="lp-status"><span class="pill">тест ещё никто не проходил</span>${missing ? ` не проходили: ${d.students.filter((s) => s.missing).map((s) => esc(s.name)).join(', ')}` : ''}</p>` : `<div class="kpis lp-kpis">
      <div class="kpi"><span>Урок пройден</span><b class="lime">${passed}${d.group ? ` <small>из ${total}</small>` : ''}</b></div>
      <div class="kpi"><span>Проходили тест</span><b>${tried}</b></div>
      <div class="kpi"><span>С первой попытки</span><b>${d.avgFirst ?? '—'}${d.avgFirst !== null ? '%' : ''}</b></div>
      <div class="kpi"><span>Лучший, в среднем</span><b>${d.avgBest ?? '—'}${d.avgBest !== null ? '%' : ''}</b></div>
      <div class="kpi"><span>Проходят сейчас</span><b>${active}</b></div>
    </div>`}
    ${S.id.startsWith('review/') ? '' : `<div class="lp-link" style="margin-top:14px"><div class="lp-link-l"><span class="small muted">Ссылка на тест${room() ? ' для ' + esc(group().title) + ' — ученики подтверждают себя кодом ученика' : ''}</span><span class="mono lp-url">${esc(link)}</span></div>
      <div class="actions"><button class="action secondary" data-copy="${esc(link)}">Копировать</button><button class="action ghost" id="pj">Показать на экране</button></div></div>
      <p class="note">${room() ? 'Ученики, которые открыли урок по ссылке группы, попадают на тест кнопкой в конце презентации.' : 'Без ссылки группы ученики сами выбирают урок и пишут фамилию и имя.'}</p>`}
    ${none ? '' : d.students.length ? `<div class="table-wrap" style="margin-top:14px"><table class="t tq-table tq-students"><thead><tr><th>Ученик${missing ? ` <span class="muted small" style="font-weight:400">· не проходили: ${missing}</span>` : ''}</th><th>Урок</th><th class="lp-hm">Попыток</th><th>Первая</th><th>Лучшая</th><th class="lp-hm">Ошибки в последней</th><th class="lp-hm">Когда</th></tr></thead><tbody>${rows}</tbody></table></div>`
      : '<p class="note" style="margin-top:14px">Этот тест ещё никто не проходил.</p>'}
    <p class="note" style="margin-top:10px">Урок пройден — лучший результат теста не ниже ${pass}% (порог — в «Базе»). Это не то же самое, что присутствие на занятии: урок можно пройти и потом самостоятельно.</p>
    ${hard.length ? `<details class="lp-more" id="hardQ"${S.hardOpen ? ' open' : ''}><summary>Вопросы по первой попытке — что осталось непонятным (${hard.length})</summary>
      ${hard.map((qq) => {
        const p = Math.round((qq.right / qq.n) * 100);
        return `<article class="tq-q"><div class="tq-qhead"><h4>${rich(qq.text)}</h4>${cell(p)}<span class="muted small">${qq.right} из ${qq.n}</span>${qq.slide && qq.slideUrl ? `<a class="text-btn" href="${esc(qq.slideUrl)}" target="_blank" rel="noopener">слайд ${qq.slide}</a>` : ''}</div>
          ${qq.code ? codeBlock(qq.code, langOf(S.id)) : ''}
          <div class="tq-opts">${qq.options.map((o, i) => {
            const share = Math.round((qq.picks[i] / qq.n) * 100);
            return `<div class="tq-opt${qq.correct.includes(i) ? ' right' : ''}"><span>${qq.correct.includes(i) ? '✓' : ''}</span><span>${rich(o)}</span><div class="tq-bar sm"><i style="width:${share}%"></i></div><b>${qq.picks[i]}</b></div>`;
          }).join('')}</div></article>`;
      }).join('')}</details>` : ''}
    <p style="margin-top:12px"><a class="text-btn" href="/api/teacher/lessons/${S.id}/results.csv${S.gid ? '?group=' + S.gid : ''}">Скачать CSV</a></p>`;
}

// Проверка урока по правилам презентации (SPEC.md, модуль 6): для автора — что сократить, где добавить действие
// ───────── Навыки урока (docs/UX.md §5з5): урок это набор навыков. Обязательные это одно занятие; дополнительные это второе занятие,
// если группа идёт подробно; «новичку до урока» это то, без чего сегодняшнее не понять тому, кто пришёл в группу позже
const skillsShell = () => '<section class="card lp-step lp-skills" id="lpSkills" hidden><div class="lp-body" id="lpSkillsBody"></div></section>';
function skillsHtml(v) {
  const n = v.entry.length;
  // этап блока: что должно быть готово у ученика к его концу (docs/UX.md §5з6)
  const stage = v.stage ? `<p class="note" id="lpStage">Этап ${v.stage.n} из ${v.stage.of} · ${esc(v.stage.title)}. К концу этапа: ${esc(v.stage.result)}.</p>` : '';
  return `<h2>Навыки урока</h2>${stage}
    <p class="note">${v.intro ? `Ознакомительное занятие: знакомимся с ${v.core.length} ${plural(v.core.length, 'навыком', 'навыками', 'навыками')}. Ничего не требуем: подтверждать их ученики начнут со второй недели, тренажёр сам даст их каждому.` : `Обязательных: ${v.core.length}. Это одно занятие.`}${v.extra.length ? ` Дополнительных: ${v.extra.length}. Их можно поставить в занятие галочкой, если хватает времени.` : ''}</p>
    <div class="sk-rows" id="lpCore">${v.core.map(skillHtml).join('')}</div>
    ${v.extra.length ? `<h3>Дополнительные · по выбору учителя</h3><div class="sk-rows" id="lpExtra">${v.extra.map(skillHtml).join('')}</div>` : ''}
    ${n ? `<details class="lp-more" id="lpEntry"><summary>Новичку до этого урока: ${n} ${plural(n, 'навык', 'навыка', 'навыков')}</summary>
      <p class="note">Без них сегодняшнее не понять. Тому, кто пришёл в группу позже, тренажёр даёт их первыми, от основы.</p><p class="sk-entry">${refs(v.entry)}</p></details>` : ''}`;
}
async function loadSkills() {
  const box = $('#lpSkills');
  if (!box) return;
  let v;
  try { v = await api('/api/teacher/kit/lessons/' + S.id + '/skills'); } catch { return; } // урока нет в пакете курса: блока нет
  if (!document.contains(box)) return;
  $('#lpSkillsBody').innerHTML = skillsHtml(v);
  box.hidden = false;
  // связь ведёт на страницу дерева: там видно, где навык стоит в программе
  box.onclick = (e) => { const r = e.target.closest('[data-sk]'); if (r) location.hash = '#/program/tree?sk=' + encodeURIComponent(r.dataset.sk); };
}

function rulesShell() {
  if (S.id.startsWith('review/') || S.byGroup) return ''; // проверка урока — для автора, в «Программе курса» (docs/UX.md 3.6)
  return '<section class="card lp-rules" id="lpRules" hidden></section>';
}
async function loadRules() {
  const box = $('#lpRules');
  if (!box) return;
  let r;
  try { r = await api('/api/teacher/lessons/' + S.id + '/rules'); } catch { return; }
  if (!r || !r.issues.length || !document.contains(box)) return;
  const item = (x) => `<li class="${x.level}">${x.slide !== null && x.slide !== undefined ? `<a href="/${S.id}/#${x.slide + 1}" target="_blank" rel="noopener">${esc(x.text)}</a>` : esc(x.text)}</li>`;
  const errs = r.issues.filter((x) => x.level === 'error'), warns = r.issues.filter((x) => x.level !== 'error');
  box.innerHTML = `<details class="lp-more"><summary><b>Проверка урока</b> <span class="muted small">— ${r.minutes} мин по плану (пара — 90) · слайдов с действием ученика ${r.share}% · ${errs.length ? `<span class="rl-err">${errs.length} ${plural(errs.length, 'ошибка', 'ошибки', 'ошибок')}</span>, ` : ''}${warns.length} ${plural(warns.length, 'замечание', 'замечания', 'замечаний')}</span></summary>
    <ul class="rl-list">${errs.map(item).join('')}${warns.map(item).join('')}</ul>
    <p class="note">Правила хорошей презентации: не больше двух объясняющих слайдов подряд, текст — коротко (подробности — в заметки), урок — в пару, перед новой темой — вопрос классу. Ошибки — исправить; замечания — по возможности.</p></details>`;
  box.hidden = false;
}

function bankShell() {
  if (!S.hasQuiz || S.id.startsWith('review/')) return '';
  return `<section class="card lp-step"><div class="lp-body"><div id="bankBody"><p class="note">Загружаю…</p></div></div></section>`;
}

// Вкладки. Сама — по состоянию урока; выбранную вручную помним, пока страница открыта
const TABS = [['prep', 'Подготовка'], ['lesson', 'Урок'], ['after', 'После урока'], ['bank', 'Ответы теста']];
function autoTab() {
  if (S.id.startsWith('review/')) return 'after';
  const r = room();
  if (r && (r.mode === 'live' || r.mode === 'free')) return 'lesson';
  if (r && r.mode === 'closed') return 'after';
  return 'prep';
}
function tabsHtml(review) {
  if (review) return '';
  const r = room();
  const hint = { prep: !r && S.gid ? 'нет ссылки' : '', lesson: r && (r.mode === 'live' || r.mode === 'free') ? 'идёт' : '', after: '', bank: '' };
  return `<nav class="lp-tabs" role="tablist">${TABS.filter(([k]) => k !== 'bank' || S.hasQuiz).map(([k, t]) => `<button type="button" role="tab" class="lp-tab" data-tab="${k}" aria-selected="false">${t}${hint[k] ? ` <small>${hint[k]}</small>` : ''}</button>`).join('')}</nav>`;
}
function showTab(k) {
  if (!$(`[data-pane="${k}"]`)) k = $('[data-pane]')?.dataset.pane || k;
  $$('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== k; });
  $$('[data-tab]').forEach((b) => { const on = b.dataset.tab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  if (k === 'bank') loadBank();
}

// «Где я»: Группы › Группа 15 › JavaScript #14 и соседние уроки этой группы (← →); без группы — к программе курса
function crumbs() {
  const g = group(), c = S.course;
  if (!S.byGroup || !g || !c) return `<nav class="lp-crumbs" aria-label="Где вы"><a href="#/program">Программа</a><span>›</span><b>${c ? esc(c.t.prefix || c.t.name) + ' #' + c.l.n : ''}</b></nav>`; // урок курса: путь из «Программы», группы — переключателем ниже
  const list = c.t.lessons.filter((l) => !l.exam), i = list.findIndex((l) => l.n === c.l.n);
  const to = (l, txt) => (l ? `<a class="text-btn" href="#/l/${c.t.id}/${String(l.n).padStart(2, '0')}?g=${g.id}" title="${esc(c.t.prefix || c.t.name)} #${l.n}. ${esc(l.title)}">${txt}</a>` : '');
  return `<nav class="lp-crumbs" aria-label="Где вы"><a href="#/groups">Группы</a><span>›</span><a href="#/groups/${g.id}?tab=lessons">${esc(g.title)}</a><span>›</span><b>${esc(c.t.prefix || c.t.name)} #${c.l.n}</b>
    <span class="lp-crumbs-sp"></span>${to(list[i - 1], '← #' + (list[i - 1]?.n ?? ''))}${to(list[i + 1], '#' + (list[i + 1]?.n ?? '') + ' →')}</nav>`;
}

function render() {
  const c = S.course;
  const review = S.id.startsWith('review/');
  const title = review ? 'Возврат к прошлым темам' : c ? c.title : S.id;
  app.innerHTML = `<main class="tq-page lp">
    <section class="lp-head">
      ${review ? `<a class="text-btn" href="#/lessons/r/${S.id.slice(7)}">← Вопросы возврата</a>` : crumbs()}
      ${c ? `<span class="eyebrow lp-track" style="margin:16px 0 6px;--c:${esc(c.t.color)}">${esc(c.t.name)} · урок ${c.l.n}</span>` : '<span class="eyebrow" style="margin:16px 0 6px"> </span>'}
      <h1 class="title lp-title">${esc(title)}</h1>
      ${c && c.l.hw ? `<p class="note" style="margin-top:8px">ДЗ: ${esc(c.l.hw)} · <a href="/view/?l=${S.id}&p=homework" target="_blank" rel="noopener">ТЗ онлайн</a></p>` : ''}
      ${S.byGroup ? '' : groupBar()}
    </section>
    ${tabsHtml(review)}
    ${review ? '' : `<div class="lp-pane" data-pane="prep">${skillsShell()}${beforeHtml()}${rulesShell()}</div><div class="lp-pane" data-pane="lesson">${duringHtml()}</div>`}
    <div class="lp-pane" data-pane="after">${review || !S.gid ? '' : '<section class="card lp-step" id="lpRec" hidden><div class="lp-body" id="lpRecBody"></div></section>' + contHtml()}${review || !S.gid ? '' : '<section class="card lp-step" id="lpSumCard" hidden><div class="lp-body" id="lpSum"></div></section><section class="card lp-step" id="lpPollsCard" hidden><div class="lp-body" id="lpPolls"></div></section>'}${afterShell()}${review || !S.gid ? '' : '<section class="card lp-step" id="lpPaceCard" hidden><div class="lp-body"><div id="lpPace"></div></div></section>'}</div>
    ${bankShell() ? `<div class="lp-pane" data-pane="bank">${bankShell()}</div>` : ''}
  </main>`;
  showTab(S.tab || autoTab());
  bind();
  loadCrm();
  loadRec();
  loadResults();
  loadSummary();
  loadPolls();
  loadAttendance();
  loadPace();
  loadRules();
  loadSkills();
  loadWarm();
  loadPrac();
  loadPrep();
  stop();
  timer = setInterval(() => { if (!document.hidden && !document.querySelector('.overlay, .tq-projector, .rv-screen')) { loadResults(); loadAttendance(); loadPace(); loadPolls(); loadSummary(); } }, 8000);
}

// ───────── Посещаемость: сама, по ссылке группы (ученик один раз вводит код ученика, дальше «я здесь» раз в 30 с)
const ATT = {
  present: (s) => (s.place === 'class' ? ['в классе', 'lime'] : [`${s.instead ? 'онлайн вместо очного' : 'онлайн'} · ${s.minutes} мин`, s.instead ? 'orange' : 'lime']),
  partial: (s) => [`${s.instead ? 'онлайн вместо очного' : 'онлайн'}, частично · ${s.minutes} мин`, 'orange'],
  excused: () => ['отпросился', 'purple'],
  absent: () => ['не был', 'red'],
};
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const dayTime = (ms) => new Date(ms).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

// WhatsApp ученика (из анкеты) — написать тому, кого нет; нет своего — родителю
function waOf(s) {
  const st = s.studentId && (group()?.students || []).find((x) => x.id === s.studentId);
  if (!st) return null;
  return st.phone ? { phone: st.phone } : st.parentPhone ? { phone: st.parentPhone, parent: true } : null;
}
function attendanceHtml(list) {
  const g = group();
  if (!g) return '<b>Присутствие на занятии</b> <span class="muted small">— выберите группу вверху: посещаемость ведётся по ссылке группы</span>';
  const m = list[S.attPick ?? 0] || list[0];
  if (!m) {
    return `<b>Присутствие</b> <span class="muted small">— появится после «Начать трансляцию»: кто в классе, кто онлайн, кто опоздал</span>`;
  }
  const t = m.totals;
  const pill = (s) => {
    const [txt, cls] = s.status === 'absent' && m.live ? ['ещё нет', 'orange'] : ATT[s.status](s);
    return `<span class="pill ${cls}">${txt}</span>`;
  };
  const extra = (s) => [
    s.late ? `опоздал на ${s.lateMin} мин` : '',
    s.left ? 'ушёл раньше' : '',
    s.place === 'online' && s.watched !== null && s.watched < 70 ? `урок был на экране ${s.watched}% времени` : '',
    s.gaps > 1 ? `связь прерывалась ${s.gaps} ${plural(s.gaps, 'раз', 'раза', 'раз')}` : '',
    s.status === 'excused' && s.reason ? 'причина: «' + esc(s.reason) + '»' : '',
    !m.live && (s.status === 'absent' || s.status === 'excused') && S.results?.students.find((x) => x.studentId && x.studentId === s.studentId)?.passed ? 'прошёл урок сам' : '',
    s.mode === 'online' ? 'учится онлайн' : '',
    s.inRoster ? '' : 'нет в списке группы',
  ].filter(Boolean).join(' · ');
  return `<div class="att-head"><b>Присутствие на занятии</b>
      ${m.live ? `<span class="pill lime"><span class="dot"></span>идёт урок · с ${esc(hm(m.startedAt))}</span>` : `<span class="muted small">урок ${esc(dayTime(m.startedAt))}–${esc(hm(m.endedAt))} · ${m.minutes} мин · ${m.endReason === 'stop' ? 'завершили вы' : 'закончился сам: пульт молчал 5 минут'}</span>`}
      ${m.scheduledAt && m.startedAt - m.scheduledAt > 3 * 60_000 ? `<span class="muted small">пара по расписанию — ${esc(hm(m.scheduledAt))}, трансляцию начали в ${esc(hm(m.startedAt))}: опоздание — от начала трансляции</span>` : ''}
      ${list.length > 1 ? `<span class="att-dates">${list.map((x, i) => `<button type="button" class="text-btn${x === m ? ' on' : ''}" data-att="${i}">${esc(new Date(x.startedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }))}</button>`).join('')}</span>` : ''}</div>
    ${m.practiceAt ? `<p class="att-phase">Объяснение — до ${esc(new Date(m.practiceAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }))}, дальше самостоятельная практика: онлайн-ученики могли отключиться — присутствие онлайн считается по объяснению.</p>` : ''}
    <div class="att-copy"><button type="button" class="action secondary sm" data-share-att>Отправить саппорту</button><button type="button" class="action ghost sm" data-copy-att>Копировать список</button><button type="button" class="text-btn small" data-support-phone>Сменить номер саппорта</button></div>
    <div class="att-big"><span><b>${t.inClass}</b> в классе</span><span><b>${t.online}</b> онлайн</span>${m.guests?.length ? `<span><b>${m.guests.length}</b> ${plural(m.guests.length, 'гость', 'гостя', 'гостей')}</span>` : ''}<small>сверьте «в классе» с числом людей в классе</small></div>
    <div class="att-sum">
      <span><b>${t.here}</b> из ${t.roster || m.students.length} на уроке</span>
${t.instead ? `<span>онлайн вместо очного <b>${t.instead}</b></span>` : ''}
      ${t.late ? `<span>опоздали <b>${t.late}</b></span>` : ''}${t.excused ? `<span>отпросились <b>${t.excused}</b></span>` : ''}
      <span class="${t.absent ? 'att-bad' : ''}">${m.live ? 'ещё нет' : 'не были'} <b>${t.absent}</b></span>
    </div>
    ${m.live && !m.placeKnown ? `<p class="note att-phase">Местоположение ноутбука на этом уроке неизвестно — ученики с VPN не смогут подтвердить «в классе» местоположением. В окне презентации разрешите доступ к местоположению (значок в адресной строке) — дальше само.</p>` : ''}
    ${m.wifiHint ? `<div class="callout orange att-disp"><b>${m.wifiHint.count} ${plural(m.wifiHint.count, 'ученик', 'ученика', 'учеников')} «онлайн» из одной и той же сети</b> — скорее всего, это Wi-Fi класса, а ваш ноутбук вышел в интернет по-другому (VPN или мобильный интернет). Если они сидят в классе — подтвердите: отметки занятия пересчитаются.
      <div class="actions" style="margin-top:10px"><button type="button" class="action" data-class-net="${esc(m.wifiHint.net)}" data-m="${esc(m.id)}">Да, это Wi-Fi класса</button></div></div>` : ''}
    ${m.disputed ? `<div class="callout orange att-disp"><b>Проверьте ${m.disputed} ${plural(m.disputed, 'отметку', 'отметки', 'отметок')}</b> — отмечены «в классе», но не из сети класса: возможно, код переслали. У ученика — «верно» или «на самом деле онлайн / не был».</div>` : ''}
    ${m.guests?.length ? `<p class="att-guests"><b>Гости урока:</b> ${m.guests.map((x) => `${esc(x.name)} <span class="muted">(${x.place === 'class' ? 'в классе' : 'онлайн'}${x.minutes ? ', ' + x.minutes + ' мин' : ''})</span>`).join(', ')} · <a href="#/groups/${g.id}">гость — ученик без кода? «Это ученик…» →</a></p>` : ''}
    <div class="att-grid">${m.students.map((s) => `<div class="att-st att-${s.status}${s.flags?.length && !s.manual ? ' att-flag' : ''}"><b>${s.studentId ? `<a href="#/students/${s.studentId}">${esc(s.name)}</a>` : esc(s.name)}</b>${pill(s)}${s.manual ? '<span class="pill purple">вручную</span>' : ''}${s.flags?.includes('net') && !s.manual ? '<span class="pill orange">спорно: не из сети класса</span>' : ''}${s.vpn && s.place !== 'class' ? '<span class="pill orange">через VPN</span>' : ''}
      ${extra(s) ? `<span class="muted small">${extra(s)}</span>` : ''}
      ${(s.status === 'absent' || s.status === 'partial') && waOf(s) ? `<a class="text-btn small" href="https://wa.me/${esc(waOf(s).phone)}" target="_blank" rel="noopener">${waOf(s).parent ? 'Написать родителю' : 'Написать ученику'}</a>` : ''}
      ${s.evidence?.length ? `<span class="att-why">${s.evidence.map(esc).join(' · ')}</span>` : ''}
      ${s.studentId && !m.live ? markButtons(s, m) : s.studentId && m.live && s.status === 'absent' ? `<span class="att-acts"><button type="button" class="text-btn" data-mark="class" data-st="${s.studentId}" data-m="${m.id}">в классе без устройства</button></span>` : ''}</div>`).join('')}</div>
    <details class="lp-more"><summary class="small">Как считается присутствие</summary><p class="note">В классе — устройство ученика в Wi-Fi класса (платформа запоминает сеть класса по вашему ноутбуку). Онлайн — страница урока открыта не из сети класса (минуты и доля времени на экране). «Ушёл раньше» в классе — не начал тест урока на занятии, хотя класс его проходил. Ручная отметка — только исключения, с причиной. Список саппорту — ссылка на «в классе / онлайн / не были», живёт 1 час.</p></details>
    ${t.roster ? '' : `<p class="note" style="margin-top:8px">Список группы пуст — добавьте учеников в <a href="#/groups/${g.id}">группу</a>, чтобы видеть, кого нет.</p>`}`;
}

// Список для саппорта (WhatsApp / Telegram): простой текст, по группам «в классе / онлайн / не были»
function attendanceText(m) {
  const g = group(), t = m.totals;
  const day = new Date(m.startedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const when = m.live ? `${day}, с ${hm(m.startedAt)} (урок идёт)` : `${day}, ${hm(m.startedAt)}–${hm(m.endedAt)}`;
  const lesson = (document.querySelector('.lp-title')?.textContent || S.id).trim();
  const note = (s) => [s.late ? `опоздал на ${s.lateMin} мин` : '', s.left ? 'ушёл раньше' : '', s.manual ? 'отмечен вручную' : ''].filter(Boolean);
  const line = (s, more = []) => { const x = [...more, ...note(s)]; return `• ${s.name}${x.length ? ' — ' + x.join(', ') : ''}`; };
  const here = m.students.filter((s) => s.status === 'present' || s.status === 'partial');
  const inClass = here.filter((s) => s.place === 'class');
  const online = here.filter((s) => s.place !== 'class');
  const out = [`${g ? g.title + ' · ' : ''}${lesson}`, when, `На уроке: ${t.here}${t.roster ? ' из ' + t.roster : ''} (в классе ${t.inClass}, онлайн ${t.online})`];
  if (inClass.length) out.push('', 'В классе:', ...inClass.map((s) => line(s)));
  if (online.length) out.push('', 'Онлайн:', ...online.map((s) => line(s, [`${s.minutes} мин${s.status === 'partial' ? ', частично' : ''}`, s.instead ? 'вместо очного' : ''].filter(Boolean))));
  const exc = m.students.filter((s) => s.status === 'excused');
  if (exc.length) out.push('', 'Отпросились:', ...exc.map((s) => line(s, s.reason ? ['«' + s.reason + '»'] : [])));
  const abs = m.students.filter((s) => s.status === 'absent');
  if (abs.length) out.push('', m.live ? 'Ещё нет:' : 'Не были:', ...abs.map((s) => line(s)));
  if (m.guests?.length) out.push('', 'Гости (вошли без кода):', ...m.guests.map((x) => `• ${x.name} (${x.place === 'class' ? 'в классе' : 'онлайн'}${x.minutes ? ', ' + x.minutes + ' мин' : ''}${x.contact ? ', ' + x.contact : ''})`));
  return out.join('\n');
}

// Ручная отметка — исключения: «в классе без устройства», разбор спорного (с причиной; «авто» — вернуть автоматическую)
function markButtons(s, m) {
  const b = (st, t) => `<button type="button" class="text-btn" data-mark="${st}" data-st="${s.studentId}" data-m="${m.id}">${t}</button>`;
  if (s.manual) return `<span class="att-acts">${b('auto', 'вернуть автоматическую')}</span>`;
  if (s.flags?.includes('net')) return `<span class="att-acts">${b('class', 'верно, был в классе')}${b('online', 'был онлайн')}${b('absent', 'не был')}</span>`;
  if (s.status === 'absent') return `<span class="att-acts">${b('class', 'был в классе без устройства')}${b('excused', 'уважительная причина')}</span>`;
  return '';
}
const MARK_TEXT = { class: 'в классе', online: 'онлайн', absent: 'не был', excused: 'уважительная причина', auto: 'автоматическая отметка' };

async function loadAttendance() {
  const box = $('#lpAtt');
  if (!box) return;
  const id = S.id, gid = S.gid;
  let list = [];
  if (gid) { try { list = await api('/api/teacher/lessons/' + id + '/attendance?group=' + gid); } catch { return; } }
  if (!S || S.id !== id || S.gid !== gid || !document.contains(box)) return;
  box.innerHTML = attendanceHtml(list);
  box.onclick = async (e) => {
    const b = e.target.closest('[data-att]');
    if (b) { S.attPick = Number(b.dataset.att); box.innerHTML = attendanceHtml(list); return; }
    const cn = e.target.closest('[data-class-net]');
    if (cn) {
      try { const r = await api('/api/teacher/meetings/' + cn.dataset.m + '/class-net', { method: 'POST', body: { net: cn.dataset.classNet } }); toast(`Сеть класса подтверждена — в классе: ${r.moved}`); loadAttendance(); } catch (err) { toast(err.message); }
      return;
    }
    if (e.target.closest('[data-share-att]')) {
      const m = list[S.attPick ?? 0] || list[0];
      if (!m) return;
      const lesson = (document.querySelector('.lp-title')?.textContent || S.id).trim();
      try { await sendToSupport(m, { group: group()?.title || '', lesson }); toast('Ссылка создана — отправьте сообщение в WhatsApp'); } catch (err) { toast(err.message); }
      return;
    }
    if (e.target.closest('[data-support-phone]')) {
      const v = prompt('WhatsApp саппорта (с кодом страны):', '+996 ');
      if (!v) return;
      try { const r = await api('/api/teacher/support-phone', { method: 'PUT', body: { phone: v } }); toast('Номер саппорта: +' + r.phone); } catch (err) { toast(err.message); }
      return;
    }
    if (e.target.closest('[data-copy-att]')) {
      const m = list[S.attPick ?? 0] || list[0];
      if (!m) return;
      const text = attendanceText(m);
      try { await navigator.clipboard.writeText(text); toast('Список скопирован — вставьте в чат с саппортом'); } catch { prompt('Скопируйте список:', text); }
      return;
    }
    const mk = e.target.closest('[data-mark]');
    if (!mk) return;
    const st = mk.dataset.mark;
    let reason = '';
    if (st !== 'auto') {
      const ok = await confirmDialog({ title: 'Отметить: ' + MARK_TEXT[st] + '?', text: '<p class="note">Ручная отметка — только для исключений. Напишите причину — она сохранится в истории.</p><input class="input" id="markWhy" placeholder="Например: был в классе, сел телефон" maxlength="200" style="width:100%">', ok: 'Отметить' });
      if (!ok) return;
      reason = (document.getElementById('markWhy')?.value || '').trim();
    }
    try { await api('/api/teacher/meetings/' + mk.dataset.m + '/mark', { method: 'POST', body: { studentId: mk.dataset.st, status: st, reason } }); toast('Отмечено'); loadAttendance(); }
    catch (err) { toast(err.message); }
  };
}

// ───────── Разминка под группу: какие вопросы попадут в начало урока и почему (SPEC.md, модуль 3)
async function loadWarm(action, qid) {
  const box = $('#lpWarm');
  if (!box || !S.gid) return;
  const id = S.id, gid = S.gid, g = group();
  let d;
  try {
    d = action ? await api('/api/teacher/lessons/' + id + '/warmup', { method: 'POST', body: { group: gid, action, qid } })
      : await api('/api/teacher/lessons/' + id + '/warmup?group=' + gid);
  } catch (e) { box.innerHTML = `<b>Разминка для ${esc(ofGroup(g.title))}</b> <span class="muted small">— ${esc(e.message)}</span>`; return; }
  if (!S || S.id !== id || S.gid !== gid || !document.contains(box)) return;
  box.innerHTML = `<b>Разминка для ${esc(ofGroup(g.title))}</b> <span class="muted small">— после вашего вопроса разминки ${d.picks.length ? `${d.picks.length} ${plural(d.picks.length, 'вопрос', 'вопроса', 'вопросов')} по ошибкам группы` : 'вопросов по ошибкам группы нет'}${d.locked ? ' · закреплено: урок идёт' : ''}</span>
    ${d.picks.length ? `<ol class="wu-list">${d.picks.map((x) => `<li><div><b>${esc(x.skillTitle)}</b> <span class="muted small">· ${esc(x.lessonName)}</span><span class="wu-why">${esc(x.reason)}</span></div>${d.locked ? '' : `<span class="wu-acts"><button type="button" class="text-btn" data-wu="replace" data-q="${esc(x.lesson + ':' + x.qid)}">другой вопрос</button><button type="button" class="text-btn" data-wu="remove" data-q="${esc(x.lesson + ':' + x.qid)}">убрать</button></span>`}</li>`).join('')}</ol>`
      : ''}
    ${d.locked || !d.picks.length ? '' : '<p class="note" style="margin-top:6px">Встанут в презентацию сами, с голосованием. <button type="button" class="text-btn" data-wu="refresh">подобрать заново</button></p>'}`;
  box.onclick = (e) => { const b = e.target.closest('[data-wu]'); if (b) loadWarm(b.dataset.wu, b.dataset.q); };
  // профиль группы (модуль 13): почему столько вопросов и совет по практике
  try {
    const p = await api('/api/teacher/groups/' + gid + '/profile');
    if (p.kind === 'little' || !document.contains(box) || S.gid !== gid) return;
    const name = { support: 'нужна опора', mixed: 'смешанная', confident: 'уверенная' }[p.kind];
    box.insertAdjacentHTML('beforeend', `<p class="note" style="margin-top:8px">Профиль группы: <b>${name}</b>${p.mixed ? ', разнородная' : ''} — ${esc(p.advice.join(' '))} <a href="#/groups/${esc(gid)}">Почему</a></p>`);
  } catch { /* без профиля */ }
}

// ───────── «Как прошёл урок»: план автора (минуты слайдов) и факт по пульту — само, по занятиям группы (SPEC.md, модуль 5)
const mins = (v) => (v >= 10 ? Math.round(v) : String(Math.round(v * 10) / 10).replace('.', ',')) + ' мин';
function paceHtml(d) {
  const g = group();
  if (!d.meetings.length) return '';
  if (!d.recorded) return '<b>Как прошёл урок</b> <span class="muted small">— у этого занятия записи нет: время по слайдам пишется с 13 ноября 2026</span>';
  const max = Math.max(...d.parts.map((p) => Math.max(p.plan, p.fact)), 1);
  const w = (v) => Math.round((v / max) * 100);
  return `<b>Как прошёл урок</b> <span class="muted small">— план ${d.planTotal} мин · факт ${d.factTotal} мин${d.meetings.length > 1 ? ` · ${d.meetings.length} ${plural(d.meetings.length, 'занятие', 'занятия', 'занятий')}` : ''}${d.meetings.some((m) => m.live) ? ' · идёт сейчас' : ''}</span>
    <div class="pc-parts">${d.parts.map((p) => `<div class="pc-row${p.fact > p.plan * 1.5 && p.fact - p.plan >= 5 ? ' over' : p.plan >= 10 && p.fact < p.plan * 0.5 ? ' under' : ''}">
      <span class="pc-name">${esc(p.title)}</span>
      <span class="pc-bars" title="${esc(p.title)}: план ${p.plan} мин, факт ${Math.round(p.fact)} мин"><i class="pc-plan" style="width:${w(p.plan)}%"></i><i class="pc-fact" style="width:${w(p.fact)}%"></i></span>
      <span class="pc-num">${mins(p.fact)} <small>из ${p.plan}</small></span></div>`).join('')}</div>
    <p class="pc-legend"><i class="pc-plan"></i> план автора <i class="pc-fact"></i> факт по пульту</p>
    ${d.notes.length ? `<ul class="pc-notes">${d.notes.slice(0, 6).map((n) => `<li>${esc(n.text)}</li>`).join('')}</ul>` : ''}`;
}
async function loadPace() {
  const box = $('#lpPace');
  if (!box || !S.gid) return;
  const id = S.id, gid = S.gid;
  let d;
  try { d = await api('/api/teacher/lessons/' + id + '/pace?group=' + gid); } catch { return; }
  if (!S || S.id !== id || S.gid !== gid || !document.contains(box)) return;
  box.innerHTML = paceHtml(d);
  const card = $('#lpPaceCard');
  if (card) card.hidden = !box.innerHTML;
}

// ───────── Подготовка к уроку (SPEC.md, модуль 9): что ученикам сделать до урока и кто подтвердил
async function loadPrep() {
  const box = $('#lpPrep');
  if (!box) return;
  const id = S.id, gid = S.gid;
  let d;
  try { d = await api('/api/teacher/lessons/' + id + '/prep' + (gid ? '?group=' + gid : '')); } catch { return; }
  if (!S || S.id !== id || S.gid !== gid || !document.contains(box) || !d.items.length) return;
  const ready = d.students.filter((s) => s.ready), not = d.students.filter((s) => !s.ready);
  box.hidden = false;
  box.innerHTML = `<b>Подготовка к уроку</b> <span class="muted small">— ученики видят этот список по ссылке группы до начала урока и отмечают «Всё готово»</span>
    <ol class="pp-list">${d.items.map((x) => `<li><b>${esc(x.title)}</b><span class="muted small">Проверка: ${esc(x.check)}</span></li>`).join('')}</ol>
    ${d.noRoster ? `<p class="note" style="margin-top:6px">${ready.length ? `Подтвердили: ${ready.map((s) => esc(s.name)).join(', ')}` : 'Пока никто не подтвердил'} · список группы пуст — сколько всего учеников, неизвестно</p>` : d.students.length ? `<p class="note" style="margin-top:6px">Подтвердили: <b>${ready.length} из ${d.students.length}</b>${not.length && ready.length ? ` · ещё нет: ${not.map((s) => esc(s.name)).join(', ')}` : ''}${!ready.length ? ' · напомните в чате группы: ссылка урока → «Подготовка»' : ''}</p>` : ''}`;
}

// ───────── Автопроверка практики (SPEC.md, модуль 12): кто прислал, сколько шагов сделано, где застряли
const PRAC_PARTS = [['joint', 'Практика'], ['solo', 'Дополнительно'], ['homework', 'Домашка']];
async function loadPrac() {
  const box = $('#lpPrac');
  if (!box || !S.gid) return;
  const id = S.id, gid = S.gid, g = group();
  let d;
  try { d = await api('/api/teacher/groups/' + gid + '/practice?lesson=' + id); } catch { return; }
  if (!S || S.id !== id || S.gid !== gid || !document.contains(box)) return;
  const parts = PRAC_PARTS.filter(([k]) => d.parts[k]);
  if (!parts.length) { box.remove(); return; }
  const any = parts.some(([k]) => d.parts[k].tried);
  const cap = (t) => { const s = String(t || '').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
  const head = parts.map(([k, name]) => { const p = d.parts[k]; return `<span class="pr-part"><b>${name}</b> прислали ${p.tried} из ${p.students.length}${p.tried ? ` · все шаги — ${p.complete}` : ''}${p.stuck && p.stuck.count >= 2 ? ` · <span class="pr-stuck">застряли на шаге ${p.stuck.n} «${esc(cap(p.stuck.title))}» — ${p.stuck.count}</span>` : ''}</span>`; }).join('');
  const cell = (p, sid) => {
    const s = p.students.find((x) => x.id === sid);
    if (!s || !s.tries) return '<td class="muted">—</td>';
    const full = s.total && s.done === s.total;
    return `<td class="${full ? 'pr-full' : ''}" title="попыток: ${s.tries}">${s.done} из ${s.total}${full ? '' : s.firstBad ? ` <span class="muted">· шаг ${s.firstBad}</span>` : ''}<span class="pr-tries">${s.tries}×</span></td>`;
  };
  const studs = d.parts[parts[0][0]].students;
  if (!any) { box.innerHTML = '<b>Практика</b> <span class="muted small">— пока никто не присылал работу на автопроверку (кнопка «Проверить работу» на слайде практики)</span>'; return; }
  box.innerHTML = `<b>Практика: автопроверка</b> <span class="muted small">— шаг засчитан, если совпала проверка ТЗ</span>
    <div class="pr-head">${head}</div>
    ${any ? `<div class="pr-wrap"><table class="pr-table"><thead><tr><th>Ученик</th>${parts.map(([, n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>
      ${studs.map((s) => `<tr><td><a href="#/students/${esc(s.id)}">${esc(s.name)}</a></td>${parts.map(([k]) => cell(d.parts[k], s.id)).join('')}</tr>`).join('')}
    </tbody></table></div><p class="note" style="margin-top:6px">«3 из 7 · шаг 4» — сделано 3 шага, первый несделанный — 4; 2× — сколько раз присылал(а).</p>`
      : `<p class="note" style="margin-top:6px">Пока никто не присылал. На слайде практики у учеников есть кнопка «Проверить работу»: архив папки → шаги ✓/✗ и подсказка к первому несделанному, без готового решения.</p>`}`;
}

async function loadResults() {
  const box = $('#lpResults');
  if (!box) return;
  const id = S.id, gid = S.gid;
  let d;
  try { d = await api('/api/teacher/lessons/' + id + '/results' + (gid ? '?group=' + gid : '')); } catch (e) { box.innerHTML = `<p class="error">${esc(e.message)}</p>`; return; }
  if (!S || S.id !== id || S.gid !== gid || !document.contains(box)) return;
  const y = scrollY;
  box.innerHTML = resultsHtml(d);
  scrollTo(0, y);
  $$('.tq-st', box).forEach((tr) => tr.addEventListener('click', (e) => {
    if (e.target.closest('a,button')) return;
    const key = tr.dataset.key;
    if (S.openRows.has(key)) S.openRows.delete(key); else S.openRows.add(key);
    tr.classList.toggle('open');
    $(`.tq-tries[data-for="${CSS.escape(key)}"]`, box).classList.toggle('hidden');
  }));
  $('#hardQ', box)?.addEventListener('toggle', (e) => { S.hardOpen = e.target.open; });
  $('#pj', box)?.addEventListener('click', () => showProjector(d));
  $$('[data-del]', box).forEach((b) => b.addEventListener('click', async () => {
    if (!(await confirmDialog({ title: 'Удалить попытку?', text: '<p class="note">Например, если ученик ошибся в имени или это была проверка. Вернуть нельзя.</p>', ok: 'Удалить', danger: true }))) return;
    await api('/api/teacher/lesson-attempts/' + b.dataset.del, { method: 'DELETE' });
    loadResults();
  }));
}

function showProjector(d) {
  const wrap = document.createElement('div');
  wrap.className = 'tq-projector';
  const r = room();
  wrap.innerHTML = `<div style="max-width:1100px"><span class="eyebrow">${esc(d.lesson.title)}</span>
    ${r ? `<p class="tq-site">Откройте урок по ссылке группы из CRM — в конце кнопка <b>«Пройти тест»</b>.</p><p class="tq-site">Или откройте:</p>`
      : '<p class="tq-site">Откройте в телефоне или ноутбуке:</p>'}
    <div class="tq-url" style="font-size:clamp(28px,4.4vw,64px)">${esc(quizUrl().replace(/^https?:\/\//, ''))}</div>
    <p class="tq-site">${r ? 'и выберите себя из списка группы' : 'и напишите фамилию и имя'}</p>
    <button class="action secondary" id="pjClose" style="margin-top:28px">Закрыть</button></div>`;
  document.body.append(wrap);
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  $('#pjClose').onclick = close;
}

// ───────── Сводка «ученик на уроке» (15.11): присутствие, вопросы, «сам», практика, тест и вывод — одной строкой; сначала те, кому нужно внимание
async function loadSummary() {
  const box = $('#lpSum'), card = $('#lpSumCard');
  if (!box || !S.gid) return;
  const id = S.id, gid = S.gid;
  let d;
  try { d = await api('/api/teacher/lessons/' + id + '/summary?group=' + gid); } catch { return; }
  if (!S || S.id !== id || S.gid !== gid || !document.contains(box)) return;
  const any = d.meeting || d.rows.some((r) => r.test || r.practice);
  card.hidden = !any || !d.rows.length;
  if (card.hidden) return;
  const bad = d.rows.filter((r) => r.signals.some((x) => x.tone === 'bad')).length;
  box.innerHTML = `<div class="att-head"><b>Ученики на уроке</b> <span class="muted small">— ${d.meeting ? esc(new Date(d.meeting.startedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })) + (d.meeting.live ? ' · идёт сейчас' : '') : 'занятия по ссылке группы не было'}${bad ? ` · нужно внимание: ${bad}` : ''}</span></div>
    <div class="table-wrap" style="margin-top:12px"><table class="t sm-table"><thead><tr><th>Ученик</th>${SM_COLS.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
    <tbody>${d.rows.map((r) => `<tr><td><a href="#/students/${esc(r.id)}"><b>${esc(r.name)}</b></a></td>${rowCells(r).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="note" style="margin-top:8px">Сначала те, кому нужно внимание. «Вопросы на уроке» — голосования (подробно — ниже), «Сам» — свои варианты до ответа, тест — лучший результат (порог ${d.passPercent}%).</p>`;
}

// ───────── Голосования на уроке (15.11): ученики × вопросы — первый и итоговый ответ, путь, время; по вопросам — типичная ошибка
const PV = { sure: ['понял сразу', 'pv-sure'], changed: ['верно, сомневался', 'pv-changed'], fixed: ['исправился', 'pv-fixed'], broke: ['сбился', 'pv-broke'], wrong: ['ошибся', 'pv-wrong'], none: ['не ответил', 'pv-none'] };
const LT = (i) => (Number.isInteger(i) && i >= 0 ? String.fromCharCode(65 + i) : '—');
function pollsHtml(list, pick) {
  const r = list[pick] || list[0];
  const qs = r.questions;
  const qName = (q, n) => 'В' + (n + 1) + (q.round === 2 ? '·2' : '');
  const cell = (q, c) => {
    if (!c) return '<td class="pv-cell pv-absent" title="не был на уроке во время вопроса">·</td>';
    const [label, cls] = PV[c.status] || ['', 'pv-open'];
    const path = c.path.map(LT).join(' → ');
    const txt = c.status === 'none' ? '—' : c.status === 'fixed' || c.status === 'broke' ? LT(c.first) + '→' + LT(c.final) : LT(c.final);
    return `<td class="pv-cell ${cls}" title="${esc(`${label}${path ? ' · нажимал: ' + path : ''}${c.sec !== null ? ' · первый ответ через ' + c.sec + ' с' : ''}`)}">${txt}${c.changes && c.status !== 'fixed' && c.status !== 'broke' ? '<i>↻</i>' : ''}</td>`;
  };
  const sum = (s) => {
    const flags = [s.fixed ? `исправился ${s.fixed}` : '', s.broke ? `сбился ${s.broke}` : '', s.none ? `не ответил ${s.none}` : '', s.guess ? `похоже, угадывал ${s.guess}` : '', s.speed === 'fast' ? 'отвечает быстро' : s.speed === 'slow' ? 'отвечает медленно' : ''].filter(Boolean);
    return `<td class="pv-sum">${s.scored ? `<b class="pc ${pctClass(Math.round((s.right / s.scored) * 100))}">${s.right} из ${s.scored}</b> <span class="muted small">с первого раза ${s.rightFirst}</span>` : '<span class="muted">—</span>'}${flags.length ? `<span class="muted small gp-sub">${flags.join(' · ')}</span>` : ''}</td>`;
  };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
  return `<div class="att-head"><b>Голосования на уроке</b> <span class="muted small">— ${qs.length} ${plural(qs.length, 'вопрос', 'вопроса', 'вопросов')} · ${esc(new Date(r.startedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }))}</span>
      ${list.length > 1 ? `<span class="att-dates">${list.map((x, i) => `<button type="button" class="text-btn${x === r ? ' on' : ''}" data-pv="${i}">${esc(new Date(x.startedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }))}</button>`).join('')}</span>` : ''}</div>
    <div class="table-wrap" style="margin-top:12px"><table class="t pv-table"><thead><tr><th>Ученик</th>${qs.map((q, n) => `<th class="pv-q" title="${esc(q.title + (q.question ? ' — ' + q.question : ''))}">${qName(q, n)}</th>`).join('')}<th>Итог</th></tr></thead>
      <tbody>${r.students.map((s) => `<tr><td>${s.id.startsWith('n:') ? esc(s.name) : `<a href="#/students/${esc(s.id)}">${esc(s.name)}</a>`}</td>${qs.map((q) => cell(q, q.cells[s.id])).join('')}${sum(s)}</tr>`).join('')}</tbody></table></div>
    <p class="pv-legend">${Object.values(PV).map(([t, c]) => `<span><i class="${c}"></i>${t}</span>`).join('')}<span>A→C — первый и итоговый ответ · ↻ — менял ответ · наведите на клетку: что нажимал и через сколько секунд</span></p>
    <details class="lp-more"${S.pvOpen ? ' open' : ''} id="pvQs"><summary>По вопросам: что поняли, типичные ошибки</summary>
      ${qs.map((q, n) => { const st = q.stats, a = st.answered; return `<article class="pv-qa"><div class="pv-qh"><b>${qName(q, n)} · ${esc(q.title)}</b>${q.question && q.question !== q.title ? ' — ' + esc(q.question) : ''}${q.warmup ? ' <span class="pill">разминка</span>' : ''}</div>
        <div class="pv-nums">${q.correct !== null ? `<span>верно с первого раза <b>${pct(st.rightFirst, a) ?? '—'}%</b></span><span>в итоге <b>${pct(st.rightFinal, a) ?? '—'}%</b></span>` : ''}<span>ответили <b>${a}</b>${st.none ? `, не ответили ${st.none}` : ''}</span>${st.changed ? `<span>меняли ответ <b>${st.changed}</b></span>` : ''}${st.medianSec !== null ? `<span>обычно отвечали за <b>${Math.round(st.medianSec)} с</b></span>` : ''}</div>
        ${st.topWrong ? `<p class="pv-topwrong">Частая ошибка: <b>${st.topWrong.letter}</b> «${esc(st.topWrong.text)}» — ${st.topWrong.count} ${plural(st.topWrong.count, 'ученик', 'ученика', 'учеников')}. Верно: <b>${LT(q.correct)}</b> «${esc(q.choices[q.correct] || '')}».</p>` : ''}</article>`; }).join('')}
    </details>`;
}
async function loadPolls() {
  const box = $('#lpPolls'), card = $('#lpPollsCard');
  if (!box || !S.gid) return;
  const id = S.id, gid = S.gid;
  let list = [];
  try { list = await api('/api/teacher/lessons/' + id + '/polls?group=' + gid); } catch { return; }
  if (!S || S.id !== id || S.gid !== gid || !document.contains(box)) return;
  card.hidden = !list.length;
  if (!list.length) return;
  box.innerHTML = pollsHtml(list, S.pvPick || 0);
  box.onclick = (e) => { const b = e.target.closest('[data-pv]'); if (b) { S.pvPick = Number(b.dataset.pv); box.innerHTML = pollsHtml(list, S.pvPick); } };
  $('#pvQs', box)?.addEventListener('toggle', (e) => { S.pvOpen = e.target.open; });
}

// «Для CRM»: поля в том же порядке, что в форме урока в CRM
// код задания для расширения VS Code: html/13 + joint → html13-1 (как на слайде практики)
const taskCode = (id, part) => id.split('/')[0] + Number(id.split('/')[1]) + '-' + ({ joint: 1, solo: 2, homework: 3 }[part] || 1);

async function loadCrm() {
  const box = $('#crmBody');
  if (!box || box.dataset.done) return;
  box.dataset.done = '1';
  const id = S.id, base = location.origin;
  let text = '', zips = [];
  try {
    const md = await (await fetch('/' + id + '/HOMEWORK.md', { cache: 'no-store' })).text();
    text = (md.match(/## Домашнее задание — описание\s*\n```\n([\s\S]*?)\n```/) || [])[1]?.trim() || '';
    zips = [...md.matchAll(/^- `materials\/([\w-]+\.zip)` — (.+)$/gm)].map((x) => [x[1], x[2]]);
  } catch { /* покажем без ДЗ */ }
  if (!zips.length) zips = [['joint.zip', 'практика урока'], ['solo.zip', 'дополнительное задание'], ['homework.zip', 'домашнее задание']];
  const links = [['Тест после урока', quizUrl()], ['ТЗ домашки онлайн', base + '/view/?l=' + id + '&p=homework'], ['Шпаргалка', base + '/' + id + '/materials/SUMMARY.md']];
  const r = room();
  const btn = (v, t = 'Копировать') => `<button type="button" class="action secondary sm" data-copy="${esc(v)}">${t}</button>`;
  const row = (label, value, buttons) => `<div class="lp-crm-row"><span class="lp-crm-l">${label}</span><div class="lp-crm-v">${value}</div><div class="lp-crm-b">${buttons}</div></div>`;
  box.innerHTML = `<div class="lp-crm">
    ${row('Название урока', esc(S.course?.title || id), btn(S.course?.title || id))}
    ${row('Материалы (ZIP)', zips.map(([f, what]) => `<a href="/${id}/materials/${f}" download>↓ ${esc(f)}</a> <span class="muted small">— ${esc(what)}</span>`).join('<br>'), '<button type="button" class="action secondary sm" data-zips>Скачать все</button>')}
    ${zips.some(([f]) => /^(joint|solo|homework)\.zip$/.test(f)) ? row('Коды заданий<br><b>для VS Code</b>', zips.filter(([f]) => /^(joint|solo|homework)\.zip$/.test(f)).map(([f, what]) => { const c = taskCode(id, f.replace('.zip', '')); return `<span class="mono"><b>${esc(c)}</b></span> <span class="muted small">— ${esc(what)}</span> <button type="button" class="text-btn" data-copy="${esc(c)}">Копировать</button>`; }).join('<br>'), '<a class="action secondary sm" href="/vscode/" target="_blank" rel="noopener">Как поставить</a>') : ''}
    ${r ? row('Ссылка урока', `<span class="mono">${esc(roomUrl(r.code))}</span>`, btn(roomUrl(r.code), 'Копировать')) : row('Ссылка урока', `<span class="muted">${S.gid ? 'ещё нет — кнопка «Создать ссылку» выше' : 'выберите группу вверху'}</span>`, '')}
    ${links.map(([n, u]) => row(`Доп. ссылка<br><b>${esc(n)}</b>`, `<span class="mono small">${esc(u)}</span>`, btn(u, 'Копировать ссылку') + btn(n, 'Копировать название'))).join('')}
    ${text ? row('Описание ДЗ', `<details class="lp-more"><summary>Показать описание</summary><pre class="lp-crm-pre">${esc(text)}</pre></details>`, btn(text)) : ''}
  </div>`;
  $('[data-zips]', box).onclick = () => zips.forEach(([f], i) => setTimeout(() => { const a = document.createElement('a'); a.href = '/' + id + '/materials/' + f; a.download = f; document.body.append(a); a.click(); a.remove(); }, i * 600));
}

async function loadBank() {
  const box = $('#bankBody');
  if (!box || box.dataset.done) return;
  box.dataset.done = '1';
  let b;
  try { b = await api('/api/teacher/lessons/' + S.id + '/bank'); } catch (e) { box.innerHTML = `<p class="error">${esc(e.message)}</p>`; return; }
  box.innerHTML = b.questions.map((qq, n) => `<article class="tq-q">
    <div class="tq-qhead"><span class="mono small">${n + 1}</span><h4>${rich(qq.text)}</h4><span class="pill purple">${esc(qq.skill)}</span>${qq.slideUrl ? `<a class="text-btn" href="${esc(qq.slideUrl)}" target="_blank" rel="noopener">слайд ${qq.slide}</a>` : ''}</div>
    ${qq.code ? codeBlock(qq.code, langOf(S.id)) : ''}
    <div class="tq-opts">${qq.options.map((o, i) => `<div class="tq-opt${qq.correct.includes(i) ? ' right' : ''}"><span>${qq.correct.includes(i) ? '✓' : ''}</span><span>${rich(o)}</span></div>`).join('')}</div>
    ${qq.explain ? `<p class="qz-explain">${rich(qq.explain)}</p>` : ''}</article>`).join('');
}

function bind() {
  app.onclick = async (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { S.tab = tab.dataset.tab; showTab(S.tab); return; }
    const chip = e.target.closest('[data-g]');
    if (chip) { S.gid = chip.dataset.g; S.attPick = 0; store.set('ml_group', S.gid); history.replaceState(null, '', '#/l/' + S.id + (S.gid ? '?g=' + S.gid : '')); render(); return; }
    const c = e.target.closest('[data-copy]');
    if (c) { copy(c.dataset.copy, c); return; }
    const nb = e.target.closest('[data-new]');
    if (nb) {
      nb.disabled = true;
      try {
        await api('/api/live/create', { method: 'POST', body: { lesson: S.id, group: S.gid || null } });
        S.rooms = await api('/api/live/rooms?lesson=' + S.id);
        render();
        const r = room();
        if (r) copy(roomUrl(r.code));
      } catch (err) { toast(err.message); nb.disabled = false; }
      return;
    }
    if (e.target.closest('#recSave')) { const i = $('#recUrl'); await recPost({ part: Number(i.dataset.part), url: i.value }); return; }
    if (e.target.closest('#recMore')) { await loadRec(Number(e.target.closest('#recMore').dataset.next)); $('#recUrl')?.focus(); return; }
    if (e.target.closest('#recAdd')) { await loadRec(1); $('#recUrl')?.focus(); return; }
    if (e.target.closest('#recNone')) { await recPost({ none: true }); return; }
    if (e.target.closest('[data-rec-from]')) { await recPost({ from: e.target.closest('[data-rec-from]').dataset.recFrom }); return; }
    if (e.target.closest('#contNext')) {
      try { await api('/api/teacher/groups/' + S.gid + '/lessons/' + S.id + '/continue', { method: 'POST' }); toast('Следующее занятие начнётся с этого урока'); S.prog = await api('/api/teacher/lessons/' + S.id + '/program'); render(); } catch (err) { toast(err.message); }
      return;
    }
    if (e.target.closest('#noBroadcast')) {
      const g = group();
      if (!(await confirmDialog({ title: `${S.course ? S.course.title.replace(/\..*$/, '') : S.id} для ${g.title} провели без трансляции?`, text: '<p class="note">Урок будет отмечен проведённым сегодня, следующим станет урок после него. Посещаемость за это занятие не записана — её вели вне платформы.</p>', ok: 'Отметить проведённым' }))) return;
      try { await api('/api/teacher/groups/' + g.id + '/program', { method: 'POST', body: { done: S.id } }); toast('Урок отмечен проведённым'); S.prog = await api('/api/teacher/lessons/' + S.id + '/program'); render(); } catch (err) { toast(err.message); }
      return;
    }
    if (e.target.closest('#qrShow') && room()) {
      const code = room().code;
      if (window.MLQR) window.MLQR.toggle(code);
      else { const sc = document.createElement('script'); sc.src = '/app/checkin-qr.js'; sc.onload = () => window.MLQR.toggle(code); document.head.append(sc); }
      return;
    }
    if (e.target.closest('#rmake')) {
      const b = e.target.closest('#rmake'); b.disabled = true;
      try { const r = await api('/api/teacher/reviews', { method: 'POST', body: { lessonId: S.id } }); location.hash = '#/lessons/r/' + r.rid; }
      catch (err) { toast(err.message); b.disabled = false; }
    }
  };

}

