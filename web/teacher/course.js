// «Программа курса» у преподавателя (26.11, Кирилл: «в программу курса зашла, а там блоки html css | js и так далее с уроками.
// В уроке учителю надо, чтоб были обязательные навыки и он мог дополнительные поставить. И ссылка на ютуб чтоб ожидалась. Больше ничего»).
//   #/program                 блоки курса: уроки, тестирования и уроки повторения в порядке программы
//   #/program/l/<трек>/<NN>   урок: обязательные навыки, выбор дополнительных, презентация, запись YouTube
// Всё считает движок (engine/kit/tree.js): страница только показывает. Причины элементов: docs/UX.md §5з7.
import { $, api, esc, toast, waiting, once } from '/app/core.js';
import { skillHtml, refs } from './tree.js';
import * as GR from '/app/group-rows.js';

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* закрытый режим: без памяти */ } return null; };
let P = null, tab = '';

// ───────── программа: список уроков (27.11, Кирилл: «кабинет для учителя сложный очень… чтобы красиво выглядела и было удобно»;
// docs/UX.md §5з19). Вся строка открывает урок, как строки групп и учеников; справа «Презентация ↗» (новая вкладка) и «Об уроке ›»:
// две цели из слов Кирилла 26.11, но без 62 одинаковых рамок.
// Цвет технологии (27.11 вечер, Кирилл: «у каждой технологии свой персональный цвет… весь текст хорошо читался с учётом фона»; §5з20):
// выбранная вкладка залита им, номер урока на его мягкой подложке.
// Текст на выбранной вкладке всегда белый (27.11, Кирилл по снимку вкладок HTML&CSS и Git: «белый думаю лучше читаться будет»;
// 02.12 по снимку вкладок JavaScript и React с тёмным текстом: «не подходит же чёрный, на белый надо»): цвет технологии
// затемнён ровно до 5,5:1 с белым, оттенок тот же. Жёлтый JavaScript и голубой React темнеют почти вдвое (docs/UX.md §5з42)
const NEW_TAB = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#808080'); // цвет из данных курса; нет цвета: нейтральный серый
const lum = (rgb) => 0.05 + rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export function tabColors(c) {
  const rgb = hex(c).slice(1).match(/../g).map((x) => parseInt(x, 16));
  for (let k = 0; ; k++) { // при k = 100 цвет чёрный (21:1): цикл всегда кончается
    const f = rgb.map((v) => Math.round(v * (1 - k / 100)));
    if (1.05 / lum(f) >= 5.5) return { fill: '#' + f.map((v) => v.toString(16).padStart(2, '0')).join(''), ink: '#ffffff' };
  }
}
const row = ({ n = '', title, href, deck, go, mark, c }) => `<div class="pr-row pr-lesson${mark ? ' pr-mark' : ''}" style="--c:${hex(c)}"><i class="pr-n">${n}</i><a class="pr-t" href="${href}">${title}</a>`
  + (deck ? `<a class="pr-deck" href="${deck}" target="_blank" rel="noopener" aria-label="Презентация, откроется в новой вкладке">Презентация${NEW_TAB}</a>` : '') + `<span class="pr-go" aria-hidden="true"><span>${go}</span></span></div>`;
// урок: свой номер в своём разделе («Старт» 1–2, HTML&CSS 1–13; 27.11 Кирилл: «начальные тоже надо за уроки считать»); урок второго
// месяца для растянутой группы (27.11, Кирилл: «первые 13 обязательные, а вторые для того, если нужно будет 2 месяца вести»): HTML&CSS #14–26
const lessonRow = (p, c) => row({ n: p.kind === 'second' ? p.n : Number(p.id.split('/')[1]), title: esc(p.title), href: `#/program/l/${esc(p.id)}`, deck: `/kit/?l=${esc(p.id)}`, go: 'Об уроке', c });
// тестирование: проведение тестов; рядом ссылка на слабые навыки группы и презентацию повторения. Отдельных занятий на повторение
// в программе с 02.01 нет (105 занятий: 88 уроков, 7 тестирований, 10 по выбору; SPEC.md §7.43)
const examRow = (p, c) => row({ title: esc(p.title), href: '#/exams', go: 'Провести тест', mark: true, c }).replace('<span class="pr-go"', `<a class="pr-deck" href="#/program/review/${esc(p.exam)}/1">Что повторить</a><span class="pr-go"`);
// подпись раздела внутри блока, как на странице группы: квадрат цвета и название
const sep = (c, name, note = '', id = '') => `<p class="pr-sep"${id ? ` id="${id}"` : ''} style="--c:${hex(c)}"><b>${esc(name)}</b>${note ? `<span>${esc(note)}</span>` : ''}</p>`;

export async function renderProgram(app) {
  P = P || await api('/api/teacher/kit/program');
  document.title = 'Программа · MetaLabs';
  tab = P.blocks.some((b) => b.id === tab) ? tab : (P.blocks.find((b) => b.id === mem('ml-prog-tab')) || P.blocks[0]).id;
  // строки служебных ссылок владельца под списком нет (26.11, Кирилл: «что это за непонятная хрень?»): итоговые тесты в меню
  // «Тесты», дерево навыков открывается нажатием на навык на странице урока
  app.innerHTML = `<main id="course" class="t-main pr">
    <div class="pbar"><div class="tabs" id="tabs" role="tablist"></div></div>
    <div id="list"></div></main>`;
  const draw = () => {
    const b = P.blocks.find((x) => x.id === tab), tracks = b.tracks || [];
    // у вкладки название и цвет технологии; числа уроков нет: «HTML&CSS 28» вместе со вторым месяцем не совпадало с тем, что проходит группа
    $('#tabs', app).innerHTML = P.blocks.map((x) => `<button type="button" role="tab" aria-selected="${x.id === tab}" class="tab${x.id === tab ? ' on' : ''}" data-tab="${esc(x.id)}" style="--c:${hex(x.color)};--fill:${tabColors(x.color).fill};--on:${tabColors(x.color).ink}">${esc(x.name)}</button>`).join('');
    // в блоке из двух разделов (HTML&CSS: «Старт» и «HTML&CSS») перед уроками каждого раздела его подпись: нумерация в разделе своя
    let cur = '', c = b.color;
    const body = (b.id === 'plus' ? `<p class="note">Группа выбирает до ${P.electives} уроков, когда пройдена вся программа. Отмечает их учитель на странице группы.</p>` : '') + b.points.filter((p) => p.kind !== 'second').map((p) => {
      if (p.kind !== 'lesson') return examRow(p, c);
      if (p.topic) { const head = p.topic !== cur ? sep(c, p.topic) : ''; cur = p.topic; return head + row({ n: p.n, title: esc(p.title), href: `#/program/l/${esc(p.id)}`, deck: `/kit/?l=${esc(p.id)}`, go: 'Об уроке', c }); }
      const t = tracks.find((x) => x.id === p.id.split('/')[0]) || { id: '', color: b.color };
      const head = tracks.length > 1 && t.id !== cur ? sep(t.color, t.name) : '';
      cur = t.id; c = t.color;
      return head + lessonRow(p, c);
    }).join('');
    // второй месяц (уроки 14–26) в конце блока под своей подписью: между уроком 13 и тестированием он выглядел так, будто
    // тестирование у всех групп после урока 26. Его ведут только у растянутой группы, порядок для неё знает страница группы
    const second = b.points.filter((p) => p.kind === 'second');
    $('#list', app).innerHTML = `<div class="list">${body}${second.length ? sep(b.color, 'Второй месяц', 'только у группы, растянутой на два месяца', 'prSecond') + second.map((p) => lessonRow(p, b.color)).join('') : ''}</div>`;
    $('#tabs .on', app)?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); // в узком окне выбранная вкладка не обрезана
  };
  draw();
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
      ${taken.length ? `<p><a class="btn main" id="rvDeck" href="/kit/?review=${esc(exam)}&g=${esc(g)}&part=${part}" target="_blank" rel="noopener">Открыть презентацию повторения</a></p>
      <h3>Разбираем на этом уроке</h3><div class="list" id="rvTaken">${taken.map(pct).join('')}</div>` : ''}
      ${d.later.length ? `<h3>${part === 1 ? 'На второй урок повторения и в личную тренировку' : 'В личную тренировку'}</h3><div class="list" id="rvLater">${d.later.map(pct).join('')}</div>` : ''}`;
  };
  app.innerHTML = `<main id="course" class="t-main pr rv">
    <nav class="lp-crumbs" aria-label="Где вы"><a href="#/program">Программа</a><span>›</span><b>Повторение ${part}</b></nav>
    <h1 class="title lp-title" id="rvTitle"></h1>
    ${list.length > 1 ? `<label class="field pl-g"><span>Группа</span><select class="input" id="rvGroup">${list.map((x) => `<option value="${esc(x.id)}"${x.id === g ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>` : list.length ? `<p class="note">Группа: ${esc(list[0].title)}</p>` : ''}
    <div id="rvBody">${waiting('Загружаю…', true)}</div></main>`;
  const exams = (P || (P = await api('/api/teacher/kit/program'))).blocks.flatMap((b) => b.points).find((p) => p.kind === 'exam' && p.exam === exam);
  $('#rvTitle', app).textContent = `Повторение ${part} после «${exams?.title || exam}»`;
  const draw = async () => { const my = g, html = await body(); if (my === g) $('#rvBody', app).innerHTML = html; }; // группу сменили, пока грузили: старый ответ не нужен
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
  return `<p class="note" id="plPlan">Занятие: объяснение ${minutes(p, 'presentation')} мин, перерыв ${minutes(p, 'break')}, практика ${minutes(p, 'practice')}.${auto.length ? ` Вместе с выбранным добавлено: ${auto.map(esc).join(', ')}.` : ''}${late ? ` <b>Не помещается:</b> объяснение дойдёт до навыка «${esc(late)}». ${fix}` : ''}</p>
    <p class="pl-go"><a class="action" id="plDeck" href="${deckUrl(picked.size ? '&extra=' + [...picked].join(',') : '')}" target="_blank" rel="noopener">Открыть презентацию</a></p>`;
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
    <section class="card lp-step" id="plRec"><div class="lp-body"><h2>Запись урока</h2><div id="plRecBody">${waiting('Загружаю…', true)}</div></div></section>
  </main>`;
  const drawRec = async () => { const g = gid, html = await recHtml(), box = $('#plRecBody', app); if (box && g === gid) { box.innerHTML = html; box.dataset.g = g; } }; // data-g: чья запись показана
  // расклад с выбранными навыками считает движок: сколько минут объяснение, что добавилось само, что не помещается
  const replan = async () => { L.plan = (await api(`/api/teacher/kit/lessons/${L.id}/skills${picked.size ? '?extra=' + [...picked].join(',') : ''}`)).plan; $('#plPlanBox', app).innerHTML = planHtml(); };
  // выбор дополнительных навыков запоминается у группы: по нему тренажёр даёт её ученикам упражнения этих навыков
  const drawPicked = async () => {
    const note = $('#plSaved', app), g = gid;
    if (!note || !g) return;
    // 25.12: пока выбор группы не пришёл, галочки закрыты. Раньше сбой загрузки выглядел как «ничего не выбрано», и первая же галочка
    // записывала у группы только себя: прежний выбор пропадал
    const boxes = [...app.querySelectorAll('#lpExtra [data-x]')], off = (v) => boxes.forEach((x) => { x.disabled = v || !L.extra.find((s) => s.id === x.dataset.x)?.slides; });
    off(true);
    const saved = (await api(`/api/teacher/groups/${g}/kit/extras/${L.id}`).catch(() => null))?.skills;
    if (g !== gid) return;
    if (!saved) { note.textContent = 'Выбор группы не загрузился: обновите страницу.'; return; }
    off(false);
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
      } catch (err) { // не сохранилось: галочка возвращается, чтобы не казалась сохранённой
        x.checked = !x.checked; x.checked ? picked.add(x.dataset.x) : picked.delete(x.dataset.x); toast(err.message);
      }
      return;
    }
    if (e.target.id === 'plGroup') { gid = e.target.value; mem('ml_group', gid); drawRec(); drawPicked(); }
  };
  app.onclick = async (e) => {
    const r = e.target.closest('[data-sk]');
    if (r) { location.hash = '#/program/tree?sk=' + encodeURIComponent(r.dataset.sk); return; }
    const rs = e.target.closest('#recSave');
    if (rs) once(rs, async () => {
      const i = $('#recUrl', app);
      try { await api(`/api/teacher/groups/${gid}/lessons/${L.id}/recording`, { method: 'POST', body: { part: Number(i.dataset.part), url: i.value } }); drawRec(); } catch (err) {
        const box = $('#recErr', app);
        if (box && err.field === 'url') { box.textContent = err.message; box.hidden = false; } else toast(err.message);
      }
    });
  };
}
