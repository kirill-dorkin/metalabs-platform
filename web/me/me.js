// Кабинет ученика (docs/TZ.md часть 2; docs/UX.md §5х, §5ч, §5щ): по личной ссылке, без пароля; устройство запоминает ссылку — дальше просто /me/.
// Первый экран — цель, её картинка (дом, машина или вершина: §5э) и один следующий шаг (войти на урок, тест, домашнее задание): помещается и на маленьком телефоне.
// Ниже — по частоте: следующий урок и «Не смогу быть»; «Что ещё сделать» (несделанные шаги: они достраивают дом); заработок;
// «Мои уроки» — строка на урок, по нажатию шаги урока с действиями и материалы; прогресс — только свой, без сравнения
// с другими (docs/TZ.md [24]); профиль. Родитель ученика до 18 лет открывает ту же ссылку.
import { esc } from '/app/core.js';
import { attCell, pollCell, selfCell, practiceCell, testCell, signalsCell, CSS } from '/app/summary.js';
import { TOTAL, goalOf, pickHtml, PICK_CSS } from '/app/goals.js';
import { tile, road, shift, stateOf } from '/me/path.js';

const app = document.getElementById('app');
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const fromUrl = new URLSearchParams(location.search).get('k');
// просмотр преподавателем (24.11, Кирилл: «сделай, чтобы я мог показать кабинет»): ?look=1 из карточки ученика — этот телефон
// не запоминает ученика, стройка дома каждый раз с начала, нажатия ничего не сохраняют (цель, «Не смогу быть», ДЗ — дело ученика)
const LOOK = new URLSearchParams(location.search).get('look') === '1';
if (fromUrl && !LOOK) ls.set('mlp_me', fromUrl);
const key = fromUrl || ls.get('mlp_me') || '';
const api = '/api/me/' + encodeURIComponent(key);
// то же устройство, что запоминает страница урока (web/app/attend.js): «Не смогу быть» заодно узнаёт ученика на уроке
const device = () => { let d = ls.get('mlp_device'); if (!d) { d = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); ls.set('mlp_device', d); } return d; };
const st = document.createElement('style'); st.textContent = CSS + PICK_CSS; document.head.append(st);
const DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const day = (ms) => (ms ? new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }) : '');
// близкий день — словом: «сегодня в 19:00», «завтра в 19:00»; дальше — «чт, 26 ноября в 19:00»
const when = (ms) => {
  const d = new Date(ms), in_ = (k) => { const x = new Date(); x.setDate(x.getDate() + k); return x.toDateString() === d.toDateString(); };
  return (in_(0) ? 'сегодня' : in_(1) ? 'завтра' : DAYS[d.getDay()] + ', ' + d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })) + ' в\u00a0' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
};
const absent = (a) => a && (a.status === 'absent' || a.status === 'excused');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const post = (path, body, type = 'application/json') => (LOOK ? Promise.resolve(new Response(JSON.stringify({ error: 'Это просмотр кабинета: сохраняет только сам ученик' }), { status: 403, headers: { 'Content-Type': 'application/json' } })) : fetch(api + path, { method: 'POST', headers: { 'Content-Type': type }, body: type === 'application/json' ? JSON.stringify(body) : body }));
const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const top = (who) => `<header class="me-top"><span class="me-brand" translate="no"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</span>${who ? `<span class="me-who" title="${esc(who)}">${esc(who)}</span>` : ''}</header>`;

async function get(path) {
  const r = await fetch(path, { cache: 'no-store' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Ссылка не найдена');
  return d;
}

// картинка цели (docs/UX.md §5э): дом, машина или вершина — выбирает ученик; этап общий, меняются рисунок и слова
let kind = 'house';
const houseSvg = (n, o) => goalOf(kind).scene.svg(n, o), stageName = (n) => goalOf(kind).scene.name(n);
const STEPS = ': быть на уроке, сдать тест, сдать домашнее задание. Пропустили урок: сдайте его тест, и урок засчитается.';

// цель своими словами: записанную цель учатся достигать лучше (docs/UX.md §5ч); пока её нет — вопрос и поле.
// Выбор картинки (pick, §5э) — сразу после первой записанной цели и по «Изменить цель и картинку»; в исходной форме его нет: первый экран не растёт.
// Длинная цель — шрифтом меньше: дом и следующий шаг остаются на первом экране. quiet — яркая кнопка на экране уже есть
function goalHtml(goal, editing, quiet, pick) {
  if (goal && !editing) return `<div class="me-goal"><div class="me-line"><span class="me-label">Моя цель</span><button type="button" class="me-link" data-goal-edit>Изменить цель и картинку</button></div><h1${goal.length > 30 ? ' class="long"' : ''}>${esc(goal)}</h1>${pick ? pickHtml(kind) + '<p class="me-hint" id="goalMsg" aria-live="polite"></p>' : ''}</div>`;
  return `<form class="me-goal-form" id="goalForm"><h1><label for="goal">Ради чего вы учитесь?</label></h1>
    <div class="me-row"><input class="input" id="goal" name="goal" maxlength="80" value="${esc(goal)}" placeholder="Моя цель" autocomplete="off" enterkeyhint="done"><button class="action${quiet ? ' secondary' : ''}">Сохранить</button></div>
    ${editing ? pickHtml(kind) : ''}
    <p class="me-hint" id="goalMsg" aria-live="polite">Видна только в этом кабинете.</p></form>`;
}

// подпись под домом: свой этап; при «Заглянуть вперёд» — что это ещё не построено
function stageHtml(n, mine, gain, left = 0) {
  const w = goalOf(kind);
  const next = n !== mine ? (n > mine ? w.later : w.past) + ': вы сейчас на этапе ' + mine + '.'
    : n < TOTAL ? '' : left ? `${w.done}. До конца курса ещё ${left} ${plural(left, 'урок', 'урока', 'уроков')}.` : w.done + '. Вы прошли весь путь.';
  return `<p class="me-stage-n">Этап <b>${n}</b> из ${TOTAL}${gain ? `<span class="me-gain">+${gain} с прошлого раза</span>` : ''}</p>
    <p class="me-stage-name">${esc(stageName(n))}</p>${next ? `<p class="me-stage-next">${esc(next)}</p>` : ''}`;
}

// Несделанные шаги по урокам, свежие первыми: пропущенный урок (запись) → тест → домашнее задание. Каждый шаг достраивает дом.
function tasksOf(c) {
  const out = [];
  c.lessons.forEach((l, i) => {
    if (l.live) return; // урок ещё идёт — его шаги впереди
    const passed = l.testResult?.passed, missed = absent(l.att) && !passed, see = l.recording[0] || l.repeat;
    if (missed && see) out.push({ title: 'Урок без вас: ' + l.name, sub: 'Посмотрите и сдайте тест: урок засчитается', href: see, blank: !!l.recording[0], btn: l.recording[0] ? 'Смотреть запись' : 'Повторить урок' });
    if (l.test && !passed) out.push({ title: 'Тест: ' + l.name, sub: l.testResult ? `лучший результат ${l.testResult.best}%, нужно от ${c.progress.passPercent}%` : missed && !see ? 'Вы пропустили урок: сдайте тест, и урок засчитается' : '', href: l.test, btn: l.testResult ? 'Пересдать тест' : 'Пройти тест' });
    const hw = l.homework;
    if (hw && hw.done < hw.total) out.push({ title: 'Домашнее задание: ' + l.name, sub: `сдано шагов ${hw.done} из ${hw.total}` + (i === 0 && c.next ? ' · до урока ' + when(c.next.at) : ''), hw: l.lessonId, btn: 'Сдать домашнее задание', short: 'Сдать' });
  });
  return out;
}
const act = (t, cls = '', text = t.btn) => (t.hw ? `<button type="button" class="action${cls}" data-hw="${esc(t.hw)}">${text}</button>`
  : `<a class="action${cls}" href="${esc(t.href)}"${t.blank ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`);
// следующий шаг — в карточке дома, под этапом: единственная яркая кнопка экрана
const stepHtml = (t, label) => `<div class="me-step"><p><span class="me-label">${label}</span><b>${esc(t.title)}</b>${t.sub ? `<span>${esc(t.sub)}</span>` : ''}</p>${act(t)}</div>`;

const TASKS = 3; // дел на виду: остальные — по нажатию
function todoHtml(list) {
  const li = (t) => `<li class="me-task"><div><b>${esc(t.title)}</b>${t.sub ? `<span>${esc(t.sub)}</span>` : ''}</div>${act(t, ' secondary todo', t.short || t.btn)}</li>`;
  return `<section class="me-card me-todo"><h2>Что ещё сделать</h2><ul class="me-tasks">${list.slice(0, TASKS).map(li).join('')}</ul>
    ${list.length > TASKS ? `<details class="me-all"><summary>Показать ещё ${list.length - TASKS}</summary><ul class="me-tasks">${list.slice(TASKS).map(li).join('')}</ul></details>` : ''}</section>`;
}

// следующий урок: когда и какой; «Не смогу быть» — поле причины открывается здесь же
function nextHtml(c) {
  if (!c.next) return '<section class="me-card me-now"><span class="me-label">Следующий урок</span><b>Уроков по расписанию пока нет</b></section>';
  return `<section class="me-card me-now"><div class="me-line"><span class="me-label">Следующий урок</span><button type="button" class="me-link" data-excuse aria-expanded="false" aria-controls="exForm">Не смогу быть</button></div>
    <b>${esc(cap(when(c.next.at)))}</b><p>${esc(c.next.name + (c.next.title ? '. ' + c.next.title : ''))}</p>
    <form class="me-ex" id="exForm" hidden><div class="me-row"><input class="input" name="reason" aria-label="Причина, почему не сможете быть" placeholder="Причина" maxlength="200" autocomplete="off" enterkeyhint="send" required><button class="action secondary">Отправить</button></div>
      <p class="me-hint" id="exMsg" aria-live="polite">Преподаватель увидит причину.</p></form></section>`;
}

// ступени дохода: на виду своя и следующая, весь путь — по нажатию (docs/UX.md §5щ); пройденные — «это вы уже умеете»
function incomeHtml(inc) {
  const far = (i) => i < inc.now || i > inc.now + 1, hidden = inc.rungs.filter((r, i) => far(i)).length;
  return `<section class="me-card me-income"><h2>Сколько платят за такие навыки</h2><ol class="me-rungs" id="rungs">${inc.rungs.map((r, i) => {
    const cls = (i <= inc.now ? 'got' : i === inc.now + 1 ? 'next' : 'later') + (far(i) ? ' far' : '');
    // дальние ступени — короче, одной строкой: подробности нужны у своей и следующей
    if (i > inc.now + 1) return `<li class="me-rung ${cls}"><b>${esc(r.title)}</b><small>${esc((r.pay || r.note) + ' · ' + r.when)}</small></li>`;
    const note = i <= inc.now ? 'это вы уже умеете' : r.when + (r.left ? `, ещё ${r.left} ${plural(r.left, 'урок', 'урока', 'уроков')}` : '');
    return `<li class="me-rung ${cls}"><b>${esc(r.title)}</b><span class="me-rung-pay">${esc(r.pay || r.note)}</span><small>${esc(note)}</small></li>`;
  }).join('')}</ol>
    ${hidden ? `<button type="button" class="me-link me-path" data-path="Весь путь: ещё ${hidden} ${plural(hidden, 'ступень', 'ступени', 'ступеней')}" aria-expanded="false" aria-controls="rungs">Весь путь: ещё ${hidden} ${plural(hidden, 'ступень', 'ступени', 'ступеней')}</button>` : ''}
    <p class="me-hint">Ориентир: ${esc(inc.source)}, ${esc(inc.asOf)}. Это не обещание: доход зависит от ваших работ и собеседований.</p></section>`;
}

// Урок — строка: название, дата, что осталось, три «кирпича» (урок, тест, домашнее задание). По нажатию — шаги с действиями,
// всегда в одном порядке, и материалы. Несделанный шаг — заметнее: он достраивает дом.
// На дороге уроков (§5а2) урок — остановка: плитка состояния слева, от неё отрезок дороги к следующей остановке (k — номер остановки, last — дальше дороги нет)
function lessonHtml(l, k = 0, last = true) {
  const hw = l.homework, s = l.steps, passed = l.testResult?.passed, hwLeft = hw && hw.done < hw.total;
  const left = s ? [l.test && !s.test ? 'тест' : '', s.hw !== null && s.hw < 1 ? 'домашнее задание' : ''].filter(Boolean) : [];
  const state = l.live ? 'идёт сейчас' : !s ? '' : [s.lesson ? '' : 'пропущен', left.length ? 'осталось: ' + left.join(', ') : s.lesson ? 'всё сделано' : ''].filter(Boolean).join(' · ');
  const bricks = s ? `<span class="me-bricks" aria-hidden="true">${[s.lesson, s.test, s.hw].filter((x) => x !== null).map((x) => `<i${x >= 1 ? ' class="on"' : ''}></i>`).join('')}</span>` : '';
  const link = (href, text, cls = '', blank = true) => `<a class="action secondary${cls}" href="${esc(href)}"${blank ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
  const row = (k, v, acts) => `<dt>${k}</dt><dd>${v}${acts ? `<div class="me-acts">${acts}</div>` : ''}</dd>`;
  const hwState = !hw ? '' : !hwLeft ? '<span class="sm-pill good">сдано</span>' : hw.done ? `<span class="sm-pill mid">сдано шагов ${hw.done} из ${hw.total}</span>` : '<span class="muted">не сдавали</span>';
  const { homework: _, ...inClass } = l.practice || {}; // домашнее задание — своей строкой, в «Практике на уроке» его нет
  const materials = l.recording.map((u, i) => link(u, 'Запись урока' + (l.recording.length > 1 ? ', часть ' + (i + 1) : ''))).join('')
    + (l.repeat ? link(l.repeat, 'Повторить урок', '', false) : '') + link(l.cheat, 'Шпаргалка');
  return `<details class="me-card me-l" data-lesson="${esc(l.lessonId)}" style="--x:${shift(k)}px"><summary>${last ? '' : road(k)}${tile(stateOf(l))}<span class="me-l-t"><h3>${esc(l.name)}${l.title ? '. ' + esc(l.title) : ''}</h3>
      <span class="d">${esc(day(l.date))}${state ? ` · <span class="${state === 'всё сделано' ? 'ok' : ''}">${state}</span>` : ''}</span></span>${bricks}</summary>
    <dl class="me-grid">
      ${row('Урок', attCell(l.att, l.live))}
      ${l.test ? row('Тест', testCell(l.testResult), link(l.test, passed ? 'Пройти ещё раз' : l.testResult ? 'Пересдать тест' : 'Пройти тест', passed ? '' : ' todo', false)) : ''}
      ${hw ? row('Домашнее задание', hwState, link(hw.task, 'Открыть задание') + `<button type="button" class="action secondary${hwLeft ? ' todo' : ''}" data-hw="${esc(l.lessonId)}">${hwLeft ? 'Сдать' : 'Сдать ещё раз'}</button>`) : ''}
      ${row('Материалы', '', materials)}
      ${l.polls && (l.polls.scored || l.polls.none) ? row('Вопросы на уроке', pollCell(l.polls)) : ''}
      ${l.self?.count ? row('«Сам»', selfCell(l.self)) : ''}
      ${Object.keys(inClass).length ? row('Практика на уроке', practiceCell(inClass)) : ''}
    </dl>
    ${l.signals?.length ? `<div class="me-sig">${signalsCell(l.signals)}</div>` : ''}
    <div class="me-hw" hidden></div>
  </details>`;
}

const frac = (n) => (n - 1) / (TOTAL - 1); // доля пути по шкале «Заглянуть вперёд»
const PEEK = (mine) => (mine < TOTAL ? 'Заглянуть вперёд' : goalOf(kind).how); // у готового дома впереди ничего нет: шкала показывает пройденное
const FIRST = 5; // уроков на виду: остальные — по нажатию

async function load() {
  if (!key) { app.innerHTML = top() + '<section class="me-card"><h1 class="me-h1">Мой кабинет</h1><p>Откройте личную ссылку из WhatsApp: её присылает школа. Дальше кабинет будет открываться на этом устройстве сам.</p></section>'; return; }
  let c;
  try { c = await get(api + '/cabinet' + (LOOK ? '?look=1' : '')); } catch (e) { app.innerHTML = top() + `<div class="callout red" role="alert">${esc(e.message)}</div>`; return; }
  document.title = c.student.name + ' · MetaLabs';
  kind = c.student.goalKind || 'house';
  const p = c.progress, mine = c.house.stage, left = c.house.lessonsTotal - c.house.lessonsDone;
  // стройка проигрывается с этапа, который ученик видел в прошлый раз (в первый раз — с пустого участка)
  const seenKey = 'mlp_house_' + key.slice(0, 8), seen = LOOK ? 0 : Math.min(mine, Number(ls.get(seenKey)) || 0);
  if (!LOOK) ls.set(seenKey, mine);
  const sched = (c.student.schedule || []).map((x) => ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'][x.d] + ' ' + x.t).join(', ');
  // один следующий шаг — в карточке дома: урок идёт → войти; иначе первое несделанное. Остальное — «Что ещё сделать»
  const live = c.next?.live;
  if (live) c.lessons.forEach((l) => { if (l.lessonId === c.next.lessonId) l.live = true; }); // урок идёт — его тест и домашнее задание ещё впереди
  const tasks = tasksOf(c);
  const main = live ? { title: 'Урок идёт: ' + c.next.name, sub: c.next.title, href: c.next.path, btn: 'Войти на урок' } : tasks[0];
  const rest = live ? tasks : tasks.slice(1);
  // дорога уроков: цель → следующий урок → прошедшие уроки, свежие первыми. Впереди дорога пунктиром, пройденная — сплошная
  const stops = [];
  const stop = (st, title, sub) => { const k = stops.length; stops.push(`<div class="me-stop" style="--x:${shift(k)}px">${road(k, true)}${tile(st)}<span class="me-l-t"><b>${esc(title)}</b><span class="d">${esc(sub)}</span></span></div>`); };
  if (c.lessons.length || c.next) stop('goal', c.student.goal || goalOf(kind).title, left ? `до конца курса ещё ${left} ${plural(left, 'урок', 'урока', 'уроков')}` : 'вы прошли весь путь');
  if (c.next && !live) stop('next', c.next.name + (c.next.title ? '. ' + c.next.title : ''), 'следующий урок: ' + when(c.next.at));
  const k0 = stops.length;
  const cards = c.lessons.map((l, i) => lessonHtml(l, k0 + i, i === c.lessons.length - 1));
  // «N дней подряд»: считает сервер по дням Бишкека; до первого своего входа (просмотр преподавателем) плашки нет
  const streak = c.streak ? `<span class="me-streak" title="Дней подряд, когда вы открывали кабинет"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 1c.4 2.4 3.6 3.9 3.6 7.6A3.9 3.9 0 0 1 8 15a3.9 3.9 0 0 1-3.6-6.4c.5 1 1.1 1.4 1.7 1.5C5.6 7.4 6.3 4 8 1z" fill="#ff8a3d"/><path d="M8 8.200c.2 1.2 1.500 1.700 1.500 3.300A1.500 1.500 0 0 1 8 13a1.500 1.500 0 0 1-1.500-1.500c0-1.200 1-1.800 1.500-3.300z" fill="#ffd84d"/></svg><b>${c.streak}</b> ${plural(c.streak, 'день', 'дня', 'дней')} подряд</span>` : '';
  const repeatOf = (x) => c.lessons.find((l) => l.name === x.lesson)?.repeat; // «Что повторить» ведёт на урок, а не просто сообщает
  app.innerHTML = `${top(c.student.name)}
    <div class="me-left"><section class="me-card me-hero">
      <div id="goalBox">${goalHtml(c.student.goal, false, main)}</div>
      <div class="me-scene-box">${streak}<figure class="me-scene" id="scene">${houseSvg(mine, { from: seen })}</figure>
        <button type="button" class="me-link" id="peekBtn" aria-expanded="false" aria-controls="peekBox">${PEEK(mine)}</button></div>
      <div class="me-peek" id="peekBox" hidden><div class="me-range" style="--p:${frac(mine)}; --mine:${frac(mine)}"><i></i><input type="range" id="peek" min="1" max="${TOTAL}" step="1" value="${mine}" aria-label="Этап картинки цели" aria-valuetext="Этап ${mine} из ${TOTAL}"></div>
        <button type="button" class="me-link" id="peekBack" hidden>Вернуться ${esc(goalOf(kind).mine)}</button></div>
      <div class="me-stage" id="stage" aria-live="polite">${stageHtml(mine, mine, seen ? mine - seen : 0, left)}</div>
      ${main ? stepHtml(main, live ? 'Сейчас' : 'Следующий шаг') : c.lessons.length ? '<p class="me-done">Все шаги сделаны</p>' : ''}
    </section></div>
    <div class="me-right">
    ${live ? '' : nextHtml(c)}
    ${rest.length ? todoHtml(rest) : ''}
    ${incomeHtml(c.income)}
    <section class="me-lessons"><h2>Мои уроки</h2>
      <p class="me-hint" id="stepsHint">${esc(goalOf(kind).built + STEPS)}</p>
      ${stops.join('')}${cards.length ? cards.slice(0, FIRST).join('') + (cards.length > FIRST ? `<details class="me-all"><summary>Показать все уроки: ещё ${cards.length - FIRST}</summary>${cards.slice(FIRST).join('')}</details>` : '') : '<p class="me-hint">Уроков на платформе пока не было. После первого урока здесь появятся запись, тест и домашнее задание.</p>'}
    </section>
    <section class="me-card"><h2>Мой прогресс</h2>
      <div class="me-kpis">
        <div class="me-kpi"><b>${p.attendance !== null ? p.attendance + '%' : '—'}</b><span>посещаемость</span></div>
        <div class="me-kpi"><b>${p.lessons ? `${p.passed} из ${p.lessons}` : '—'}</b><span>тестов сдано: от ${p.passPercent}% верных</span></div>
      </div>
      <p class="me-hint">Группа прошла ${c.house.lessonsDone} из ${c.house.lessonsTotal} ${plural(c.house.lessonsTotal, 'урока', 'уроков', 'уроков')} курса.</p>
      ${p.repeat.length ? `<div><p class="me-hint" style="margin-bottom:6px">Что повторить</p><div class="me-rep">${p.repeat.map((x) => (repeatOf(x) ? `<a href="${esc(repeatOf(x))}">${esc(x.title)} · ${esc(x.lesson)}</a>` : `<span>${esc(x.title)} · ${esc(x.lesson)}</span>`)).join('')}</div></div>` : ''}
    </section>
    <section class="me-card me-prof"><h2>Профиль</h2><div><span>Ученик</span><b>${esc(c.student.name)}</b></div><div><span>Группа</span><b>${esc(c.student.group)}</b></div><div><span>Формат</span><b>${c.student.mode === 'online' ? 'онлайн' : 'очно'}</b></div>${sched ? `<div><span>Расписание</span><b>${esc(sched)}</b></div>` : ''}</section>
    </div>
    <p class="me-note">Это личная ссылка: по ней видно только ваши уроки и результаты. Не пересылайте её другим.</p>`;

  // «Заглянуть вперёд»: дом на любом этапе — чтобы цель была видна целиком; свой этап при этом не меняется
  const scene = document.getElementById('scene'), stage = document.getElementById('stage'), peek = document.getElementById('peek'), back = document.getElementById('peekBack');
  const peekBtn = document.getElementById('peekBtn'), peekBox = document.getElementById('peekBox');
  peek.oninput = () => {
    const n = Number(peek.value);
    scene.innerHTML = houseSvg(n); stage.innerHTML = stageHtml(n, mine, 0, left); back.hidden = n === mine;
    peek.parentNode.style.setProperty('--p', frac(n));
    peek.setAttribute('aria-valuetext', `Этап ${n} из ${TOTAL}: ${stageName(n)}`);
  };
  back.onclick = () => { peek.value = mine; peek.oninput(); peek.focus(); };
  // сменили картинку: она собирается заново до своего этапа, слова на странице — под неё
  const redraw = (from) => {
    peek.value = mine; peek.oninput(); scene.innerHTML = houseSvg(mine, { from });
    back.textContent = 'Вернуться ' + goalOf(kind).mine; document.getElementById('stepsHint').textContent = goalOf(kind).built + STEPS;
    if (peekBox.hidden) peekBtn.textContent = PEEK(mine);
  };
  peekBtn.onclick = () => {
    const open = peekBox.hidden;
    peekBox.hidden = !open; peekBtn.setAttribute('aria-expanded', open); peekBtn.textContent = open ? 'Свернуть' : PEEK(mine);
    if (open) peek.focus({ preventScroll: true }); else if (Number(peek.value) !== mine) { peek.value = mine; peek.oninput(); } // закрыли — дом снова свой
  };

  const goalBox = document.getElementById('goalBox');
  // картинка цели сохраняется сразу, одним нажатием: выбор не теряется, даже если форму цели закрыли без «Сохранить»
  if (LOOK) app.insertAdjacentHTML('afterbegin', `<div class="me-look" role="status"><b>Просмотр кабинета ученика</b><span>${esc(c.student.name)} видит у себя то же самое. Нажатия здесь не сохраняются, и этот телефон ученика не запоминает.</span></div>`);
  goalBox.addEventListener('change', async (e) => {
    if (e.target.name !== 'kind') return;
    const was = kind, msg = document.getElementById('goalMsg');
    kind = e.target.value; redraw(0);
    let err = '';
    try { const r = await post('/goal', { kind }); if (!r.ok) err = (await r.json().catch(() => ({}))).error || 'Не получилось сохранить картинку'; } catch { err = 'Нет связи: картинка не сохранена'; }
    if (err) { kind = was; redraw(); const old = goalBox.querySelector(`input[name="kind"][value="${was}"]`); if (old) old.checked = true; }
    else c.student.goalKind = kind;
    if (msg) msg.textContent = err || `Картинка сохранена. Этап тот же: ${mine} из ${TOTAL}.`;
  });
  app.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, send = f.querySelector('button'), msg = f.querySelector('[aria-live]');
    if (send.disabled) return;
    send.disabled = true; // второй раз не нажмётся, пока идёт запрос
    try {
      const r = await (f.id === 'goalForm' ? post('/goal', { goal: f.goal.value }) : post('/excuse', { reason: f.reason.value, device: device() }));
      const x = await r.json().catch(() => ({}));
      if (!r.ok) msg.textContent = x.error || 'Не получилось: попробуйте ещё раз';
      else if (f.id === 'goalForm') { const first = !c.student.goal && !!x.goal; c.student.goal = x.goal; goalBox.innerHTML = goalHtml(x.goal, false, main, first); } // записал цель впервые — самое время выбрать её картинку
      else { // отправлено — поле больше не нужно: остаётся подтверждение на его месте
        f.querySelector('.me-row').remove(); msg.textContent = 'Отправлено. Преподаватель увидит причину.';
        document.querySelector('[data-excuse]').hidden = true;
      }
    } catch { msg.textContent = 'Нет связи: попробуйте ещё раз'; }
    send.disabled = false;
  };
  app.onclick = (e) => {
    if (e.target.closest('[data-goal-edit]')) { goalBox.innerHTML = goalHtml(c.student.goal, true, main); document.getElementById('goal').focus(); return; }
    const ex = e.target.closest('[data-excuse]');
    if (ex) { const f = document.getElementById('exForm'); f.hidden = !f.hidden; ex.setAttribute('aria-expanded', !f.hidden); if (!f.hidden) f.reason.focus(); return; }
    const path = e.target.closest('[data-path]');
    if (path) { const all = document.getElementById('rungs').classList.toggle('all'); path.setAttribute('aria-expanded', all); path.textContent = all ? 'Свернуть' : path.dataset.path; return; } // кнопка остаётся: фокус клавиатуры не теряется
    const b = e.target.closest('[data-hw]');
    if (b) openHw(b.dataset.hw, c);
  };
}

// «Сдать домашнее задание»: архив → автопроверка → шаги ✓ / ○, у первого несделанного — что проверить (решения нет, docs/TZ.md 3.5а)
function openHw(lessonId, c) {
  const card = document.querySelector(`.me-l[data-lesson="${CSS_ESC(lessonId)}"]`);
  if (!card) return;
  const hidden = card.closest('details.me-all'); if (hidden) hidden.open = true;
  card.open = true;
  const box = card.querySelector('.me-hw');
  box.hidden = false;
  box.innerHTML = `<p>Сделайте шаги задания, сожмите папку проекта в архив .zip и выберите его.</p>
    <label class="action secondary me-file">Выбрать архив<input type="file" class="sr" accept=".zip,application/zip"></label><div class="me-hw-res" aria-live="polite"></div>`;
  box.scrollIntoView({ behavior: smooth(), block: 'center' });
  box.querySelector('input').onchange = async (e) => {
    const f = e.target.files[0], res = box.querySelector('.me-hw-res');
    if (!f) return;
    res.textContent = 'Проверяю…';
    try {
      const r = await post(`/practice/${lessonId}/homework`, f, 'application/zip');
      const x = await r.json().catch(() => ({}));
      if (!r.ok) { res.textContent = x.error || 'Не получилось проверить'; return; }
      // отзыв по делу: что получилось (шаги ✓), один следующий шаг и что в нём проверить; без похвалы «ты молодец» (docs/TZ.md 3.5а)
      const steps = (x.steps || []).filter((s) => s.state !== 'skip');
      res.innerHTML = `${(x.notes || []).map((n) => `<p class="me-next">${esc(n)}</p>`).join('')}<p><b>Сделано шагов: ${x.done} из ${x.total}</b></p><ul class="me-steps">${steps.map((s) => `<li class="${s.state === 'ok' ? 'ok' : 'no'}">${s.state === 'ok' ? '✓' : '○'} ${esc(s.title || '')}</li>`).join('')}</ul>${x.first ? `<p class="me-next">Следующий шаг: <b>${esc(x.first.title || '')}</b>${x.first.what ? '. Проверьте: ' + esc(x.first.what) : ''}${x.first.more?.hint ? '. Подсказка: ' + esc(x.first.more.hint) : ''}</p>` : x.total && x.done >= x.total ? '<p class="me-next">Все шаги выполнены и проверены. <button type="button" class="me-link" data-reload>${esc(goalOf(kind).look)}</button></p>' : ''}`;
      res.querySelector('[data-reload]')?.addEventListener('click', () => { scrollTo({ top: 0 }); load(); });
    } catch { res.textContent = 'Нет связи: попробуйте ещё раз'; }
  };
}
const CSS_ESC = (s) => String(s).replace(/["\\]/g, '\\$&');

// вернулся со страницы теста кнопкой «назад» — показать свежие данные: дом достраивается на глазах
addEventListener('pageshow', (e) => { if (e.persisted) load(); });
load();
