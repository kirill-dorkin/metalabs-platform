// «Программа курса» у преподавателя (26.11, Кирилл: «в программу курса зашла, а там блоки html css | js и так далее с уроками.
// В уроке учителю надо, чтоб были обязательные навыки и он мог дополнительные поставить. И ссылка на ютуб чтоб ожидалась. Больше ничего»).
//   #/program                 блоки курса: уроки, тестирования и уроки повторения в порядке программы
//   #/program/l/<трек>/<NN>   урок: обязательные навыки, выбор дополнительных, презентация, запись YouTube
// Всё считает движок (engine/kit/tree.js): страница только показывает. Причины элементов: docs/UX.md §5з7.
import { $, api, esc, credit, toast } from '/app/core.js';
import { skillHtml, refs } from './tree.js';
import * as GR from '/app/group-rows.js';

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* закрытый режим: без памяти */ } return null; };
let P = null, tab = '';
// урок → группы, у которых он следующий (26.11: «где сейчас мои группы» на карте курса; docs/UX.md §5з18)
let here = {};
const hereOf = (list) => { const m = {}; for (const g of list) for (const c of g.current || []) (m[c.id] = m[c.id] || []).push({ id: g.id, title: g.title }); return m; };

// ───────── программа: блоки с уроками
// строка урока: номер урока, название, объём. У урока другого раздела (вводные «Старт» в блоке HTML&CSS) номер с названием
// раздела стоит в названии: два «1» в одном списке путали бы
const volume = (p) => (p.intro ? `знакомство: ${p.core} ${plural(p.core, 'навык', 'навыка', 'навыков')}`
  : `${p.core} ${plural(p.core, 'обязательный навык', 'обязательных навыка', 'обязательных навыков')}${p.extra ? ` · ${p.extra} ${plural(p.extra, 'дополнительный', 'дополнительных', 'дополнительных')}` : ''}`);
const lessonRow = (p, main) => { const own = p.id.split('/')[0] === main; return `<a class="pr-row pr-lesson${here[p.id] ? ' pr-here' : ''}" href="#/program/l/${esc(p.id)}"><i class="pr-n">${own ? Number(p.id.split('/')[1]) : ''}</i>
  <b>${own ? '' : esc(p.name) + ' · '}${esc(p.title)}</b><span>${volume(p)}</span>
  ${(here[p.id] || []).map((g) => `<em class="pr-g">${esc(g.title)}: следующий урок</em>`).join('')}</a>`; };
// тестирование ведёт на страницу проведения тестов; урок повторения на страницу со слабыми навыками группы и их процентами
const examRow = (p) => (p.kind === 'exam'
  ? `<a class="pr-row pr-mark" href="#/exams"><b>${esc(p.title)}</b><span>проверяет навыки пройденных уроков; после него два урока повторения</span></a>`
  : `<a class="pr-row pr-mark" href="#/program/review/${esc(p.exam)}/${p.n}"><b>Повторение ${p.n}</b><span>слабо усвоенные навыки группы: у каждого написан процент</span></a>`);
const stageHead = (p) => (p.stage?.first ? `<div class="sk-stage"><b>Этап ${p.stage.n} из ${p.stage.of} · ${esc(p.stage.title)}</b><span>К концу этапа: ${esc(p.stage.result)}</span></div>` : '');

export async function renderProgram(app) {
  const [prog, board] = await Promise.all([P || api('/api/teacher/kit/program'), GR.loadGroups().catch(() => ({ list: [] }))]);
  P = prog; here = hereOf(board.list || []);
  document.title = 'Программа · MetaLabs';
  // блок открывается там, где следующий урок группы учителя (как календарь открывается на сегодня); дальше — выбранная вкладка
  const blockOf = (id) => P.blocks.find((b) => b.points.some((p) => p.id === id))?.id;
  const first = !tab, mine = new Set(Object.keys(here).map(blockOf).filter(Boolean));
  tab = P.blocks.some((b) => b.id === tab) ? tab : blockOf(Object.keys(here)[0]) || (P.blocks.find((b) => b.id === mem('ml-prog-tab')) || P.blocks[0]).id;
  const owner = !['teacher', 'manager'].includes(window.MLU?.role);
  app.innerHTML = `<main id="course" class="t-main pr">
    <div class="pbar"><div class="tabs" id="tabs" role="tablist"></div></div>
    <p class="about" id="goal"></p>
    <div id="list"></div>
    ${owner ? '<p class="prog-links"><a href="#/program/tree">Дерево навыков →</a> · <a href="#/exams">Итоговые тесты блоков →</a> · <a href="/projects/">Марафон →</a> · <a href="/program/" target="_blank" rel="noopener">Программа без входа →</a></p>' : ''}
    <footer>${credit()}</footer></main>`;
  const draw = () => {
    const b = P.blocks.find((x) => x.id === tab);
    // точка у блока, где следующий урок группы учителя: видно, не открывая вкладки
    $('#tabs', app).innerHTML = P.blocks.map((x) => `<button type="button" role="tab" aria-selected="${x.id === tab}" class="tab${x.id === tab ? ' on' : ''}" data-tab="${esc(x.id)}">${esc(x.name)} <small>${x.lessons}</small>${mine.has(x.id) ? '<i class="pr-dot" title="Здесь следующий урок вашей группы"></i>' : ''}</button>`).join('');
    $('#goal', app).textContent = b.goal || '';
    $('#goal', app).hidden = !b.goal;
    // группы строк: уроки идут списком; перед первым уроком этапа его заголовок
    let html = '', open = false;
    const tracks = b.points.filter((p) => p.kind === 'lesson').map((p) => p.id.split('/')[0]);
    const main = tracks.sort((x, y) => tracks.filter((t) => t === y).length - tracks.filter((t) => t === x).length)[0]; // раздел блока: у него больше всего уроков
    for (const p of b.points) {
      const head = p.kind === 'lesson' ? stageHead(p) : '';
      if (head && open) { html += '</div>'; open = false; }
      html += head;
      if (!open) { html += '<div class="list">'; open = true; }
      html += p.kind === 'lesson' ? lessonRow(p, main) : examRow(p);
    }
    $('#list', app).innerHTML = html + (open ? '</div>' : '');
    $('#tabs .on', app)?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); // в узком окне выбранная вкладка не обрезана
  };
  draw();
  // при первом открытии — к строке следующего урока группы, если она ниже экрана. После кадра: кабинет после отрисовки
  // страницы сам ставит её в начало (main.js, routeInner)
  const row = first && app.querySelector('.pr-here');
  if (row) requestAnimationFrame(() => { if (row.getBoundingClientRect().bottom > innerHeight - 80) row.scrollIntoView({ block: 'center' }); });
  app.onclick = (e) => { const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; mem('ml-prog-tab', tab); draw(); } };
}

// ───────── урок повторения после тестирования: слабые навыки группы и процент по каждому (считает движок: engine/kit/review.js)
export async function renderReview(app, [exam, n = '1']) {
  const part = n === '2' ? 2 : 1;
  const list = await api('/api/teacher/groups').catch(() => []);
  let g = list.some((x) => x.id === mem('ml_group')) ? mem('ml_group') : list[0]?.id || '';
  document.title = `Повторение ${part} · MetaLabs`;
  const pct = (b) => `<div class="pr-row"><b>${esc(b.title)}</b><span>${esc(b.lessonName)} · верных ответов у группы: ${b.percent}%</span></div>`;
  const body = async () => {
    if (!g) return '<p class="note">Повторение собирается по ответам группы. Групп пока нет.</p>';
    let d;
    try { d = await api(`/api/teacher/groups/${g}/kit/review/${exam}?part=${part}`); } catch (e) { return `<div class="callout red">${esc(e.message)}</div>`; }
    const taken = d.presentation.blocks;
    return `<p class="note" id="rvWhy">${d.why.map(esc).join(' ')}</p>
      <p class="note" id="rvSource">${d.source === 'exam' ? `Проценты посчитаны по итогам тестирования: писали ${d.wrote} из ${d.students}.` : d.asked ? 'Тестирование эта группа ещё не писала: проценты посчитаны по ответам на уроках и в тренажёре.' : 'Ответов этой группы по навыкам тестирования пока нет: проценты появятся после тестов уроков и тестирования.'}</p>
      ${taken.length ? `<p><a class="btn primary" id="rvDeck" href="/kit/?review=${esc(exam)}&g=${esc(g)}&part=${part}" target="_blank" rel="noopener">Открыть презентацию повторения</a></p>
      <h3>Разбираем на этом уроке</h3><div class="list" id="rvTaken">${taken.map(pct).join('')}</div>` : ''}
      ${d.later.length ? `<h3>${part === 1 ? 'На второй урок повторения и в личную тренировку' : 'В личную тренировку'}</h3><div class="list" id="rvLater">${d.later.map(pct).join('')}</div>` : ''}`;
  };
  app.innerHTML = `<main id="course" class="t-main pr rv">
    <nav class="lp-crumbs" aria-label="Где вы"><a href="#/program">Программа</a><span>›</span><b>Повторение ${part}</b></nav>
    <h1 class="title lp-title" id="rvTitle"></h1>
    ${list.length > 1 ? `<label class="field pl-g"><span>Группа</span><select class="input" id="rvGroup">${list.map((x) => `<option value="${esc(x.id)}"${x.id === g ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>` : list.length ? `<p class="note">Группа: ${esc(list[0].title)}</p>` : ''}
    <div id="rvBody"><p class="note">Загружаю…</p></div>
    <footer>${credit()}</footer></main>`;
  const exams = (P || (P = await api('/api/teacher/kit/program'))).blocks.flatMap((b) => b.points).find((p) => p.kind === 'exam' && p.exam === exam);
  $('#rvTitle', app).textContent = `Повторение ${part} после «${exams?.title || exam}»`;
  const draw = async () => { $('#rvBody', app).innerHTML = await body(); };
  draw();
  app.onchange = (e) => { if (e.target.id === 'rvGroup') { g = e.target.value; mem('ml_group', g); draw(); } };
}

// ───────── урок: обязательные навыки, выбор дополнительных, презентация, запись
let L = null, picked = new Set(), groups = [], gid = '';
const deckUrl = (more = '') => `/kit/?l=${L.id}${more}`;
const minutes = (plan, kind) => String(plan.parts.find((p) => p.kind === kind)?.minutes ?? 0).replace('.', ',');

function planHtml() {
  const p = L.plan, auto = p.picked.filter((id) => !picked.has(id)).map((id) => L.extra.find((s) => s.id === id)?.title).filter(Boolean);
  const late = p.rest ? [...L.core, ...L.extra].find((s) => s.id === p.rest)?.title : '';
  // не помещается само обязательное: убирать нечего, остаток темы идёт на следующее занятие (26.11: раньше просило убрать
  // дополнительные, даже когда ни один не выбран)
  const fix = picked.size || auto.length ? 'Уберите часть дополнительных.' : `С этого навыка продолжите на следующем занятии.`;
  return `<p class="note" id="plPlan">Занятие: объяснение ${minutes(p, 'presentation')} мин, тест ${minutes(p, 'test')}, перерыв ${minutes(p, 'break')}, практика ${minutes(p, 'practice')}.${auto.length ? ` Вместе с выбранным добавлено: ${auto.map(esc).join(', ')}.` : ''}${late ? ` <b>Не помещается:</b> объяснение дойдёт до навыка «${esc(late)}». ${fix}` : ''}</p>
    <p class="pl-go"><a class="action" id="plDeck" href="${deckUrl(picked.size ? '&extra=' + [...picked].join(',') : '')}" target="_blank" rel="noopener">Открыть презентацию</a>
    ${L.extra.length ? `<a class="text-btn" id="plSecond" href="${deckUrl('&part=extra')}" target="_blank" rel="noopener">Второе занятие урока →</a>` : ''}</p>`;
}
// дополнительный навык: галочка «в занятие» слева от строки навыка. Без слайдов поставить нечего: галочка выключена и сказано почему
const extraHtml = (s) => `<div class="pl-x"><label class="pl-pick" title="${s.slides ? 'Поставить в это занятие' : 'У навыка ещё нет слайдов: поставить в занятие нечего'}"><input type="checkbox" data-x="${esc(s.id)}"${picked.has(s.id) ? ' checked' : ''}${s.slides ? '' : ' disabled'}><span>${s.slides ? 'в занятие' : 'нет слайдов'}</span></label>${skillHtml(s)}</div>`;

function lessonHtml() {
  const n = L.entry.length;
  return `<section class="card lp-step lp-skills"><div class="lp-body"><h2>Навыки урока</h2>
    ${L.stage ? `<p class="note" id="lpStage">Этап ${L.stage.n} из ${L.stage.of} · ${esc(L.stage.title)}. К концу этапа: ${esc(L.stage.result)}.</p>` : ''}
    <p class="note">${L.intro ? `Ознакомительное занятие: знакомимся с ${L.core.length} ${plural(L.core.length, 'навыком', 'навыками', 'навыками')}. Ничего не требуем.` : `Обязательных: ${L.core.length}. Они в занятии всегда.`}</p>
    <div class="sk-rows" id="lpCore">${L.core.map(skillHtml).join('')}</div>
    ${L.extra.length ? `<h3>Дополнительные: отметьте, что поставить в занятие</h3>
      <p class="note" id="plSaved"${groups.length ? '' : ' hidden'}></p>
      <div class="sk-rows" id="lpExtra">${L.extra.map(extraHtml).join('')}</div>` : ''}
    <div id="plPlanBox">${planHtml()}</div>
    ${n ? `<details class="lp-more" id="lpEntry"><summary>Новичку до этого урока: ${n} ${plural(n, 'навык', 'навыка', 'навыков')}</summary>
      <p class="note">Без них сегодняшнее не понять. Тому, кто пришёл в группу позже, тренажёр даёт их первыми, от основы.</p><p class="sk-entry">${refs(L.entry)}</p></details>` : ''}
  </div></section>`;
}

// запись урока на YouTube: у каждой группы своя. Поле ждёт ссылку, пока её нет
async function recHtml() {
  if (!groups.length) return '<p class="note">Запись добавляют для группы. Групп пока нет.</p>';
  const pickG = groups.length > 1 ? `<label class="field pl-g"><span>Группа</span><select class="input" id="plGroup">${groups.map((g) => `<option value="${esc(g.id)}"${g.id === gid ? ' selected' : ''}>${esc(g.title)}</option>`).join('')}</select></label>` : `<p class="note">Группа: ${esc(groups[0].title)}</p>`;
  let d;
  try { d = await api(`/api/teacher/groups/${gid}/lessons/${L.id}/recording`); } catch (e) { return pickG + `<p class="note">${esc(e.message)}</p>`; }
  const parts = d.parts.map((x) => `<li><b>Часть ${x.part}</b> ✓ <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.url)}</a></li>`).join('');
  const next = d.parts.length + 1;
  return `${pickG}${parts ? `<ol class="rec-parts">${parts}</ol>` : '<p class="note" id="plWait"><span class="pill orange">ждём ссылку</span> Записи этого урока у группы ещё нет.</p>'}
    <div class="rec-form"><label class="field"><span>${next === 1 ? 'Ссылка на запись YouTube' : 'Продолжение записи: часть ' + next}</span>
      <input class="input" id="recUrl" data-part="${next}" placeholder="https://youtu.be/…" autocomplete="off" inputmode="url"></label>
      <p class="error" id="recErr" hidden></p><button type="button" class="btn main" id="recSave">Сохранить</button></div>`;
}

export async function renderLesson(app, parts) {
  const id = parts.join('/');
  if (!/^[a-z]+\/\d{2}$/.test(id)) { location.replace('#/program'); return; }
  picked = new Set();
  try { [L, groups] = await Promise.all([api(`/api/teacher/kit/lessons/${id}/skills`), GR.loadGroups().then((b) => b.list || []).catch(() => [])]); } catch (e) { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; return; }
  // группа по умолчанию — та, у которой этот урок следующий: галочки и запись сразу её (26.11; раньше бралась первая в списке)
  gid = groups.find((g) => (g.current || []).some((c) => c.id === id))?.id || (groups.some((g) => g.id === mem('ml_group')) ? mem('ml_group') : groups[0]?.id || '');
  document.title = `${L.name} · MetaLabs`;
  app.innerHTML = `<main class="tq-page lp pl">
    <section class="lp-head"><nav class="lp-crumbs" aria-label="Где вы"><a href="#/program">Программа</a><span>›</span><b>${esc(L.name)}</b></nav>
      <h1 class="title lp-title">${esc(L.title)}</h1></section>
    ${lessonHtml()}
    <section class="card lp-step" id="plRec"><div class="lp-body"><h2>Запись урока</h2><div id="plRecBody"><p class="note">Загружаю…</p></div></div></section>
  </main>`;
  const drawRec = async () => { const g = gid, html = await recHtml(), box = $('#plRecBody', app); if (box && g === gid) { box.innerHTML = html; box.dataset.g = g; } }; // data-g: чья запись показана
  // расклад с выбранными навыками считает движок: сколько минут объяснение, что добавилось само, что не помещается
  const replan = async () => { L.plan = (await api(`/api/teacher/kit/lessons/${L.id}/skills${picked.size ? '?extra=' + [...picked].join(',') : ''}`)).plan; $('#plPlanBox', app).innerHTML = planHtml(); };
  // выбор дополнительных навыков запоминается у группы: по нему тренажёр даёт её ученикам упражнения этих навыков
  const drawPicked = async () => {
    const note = $('#plSaved', app), g = gid;
    if (!note || !g) return;
    const saved = (await api(`/api/teacher/groups/${g}/kit/extras/${L.id}`).catch(() => ({ skills: [] }))).skills;
    if (g !== gid) return;
    picked = new Set(saved);
    app.querySelectorAll('#lpExtra [data-x]').forEach((x) => { x.checked = picked.has(x.dataset.x); });
    note.textContent = `Выбор запоминается для группы «${groups.find((x) => x.id === g)?.title || ''}»: тренажёр даст её ученикам упражнения по этим навыкам.`;
    note.dataset.g = g;
    await replan().catch(() => {});
  };
  drawRec();
  drawPicked();
  app.onchange = async (e) => {
    const x = e.target.closest('[data-x]');
    if (x) {
      x.checked ? picked.add(x.dataset.x) : picked.delete(x.dataset.x);
      try {
        await replan();
        if (gid) await api(`/api/teacher/groups/${gid}/kit/extras/${L.id}`, { method: 'PUT', body: { skills: [...picked] } });
      } catch (err) { toast(err.message); }
      return;
    }
    if (e.target.id === 'plGroup') { gid = e.target.value; mem('ml_group', gid); drawRec(); drawPicked(); }
  };
  app.onclick = async (e) => {
    const r = e.target.closest('[data-sk]');
    if (r) { location.hash = '#/program/tree?sk=' + encodeURIComponent(r.dataset.sk); return; }
    if (e.target.closest('#recSave')) {
      const i = $('#recUrl', app);
      try { await api(`/api/teacher/groups/${gid}/lessons/${L.id}/recording`, { method: 'POST', body: { part: Number(i.dataset.part), url: i.value } }); drawRec(); } catch (err) {
        const box = $('#recErr', app);
        if (box && err.field === 'url') { box.textContent = err.message; box.hidden = false; } else toast(err.message);
      }
    }
  };
}
