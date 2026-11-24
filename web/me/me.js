// Кабинет ученика (docs/TZ.md часть 2; docs/UX.md §5х, §5ч, §5щ, §5а2): по личной ссылке, без пароля; устройство запоминает ссылку — дальше просто /me/.
// Главная — одна картина: небо, цель словами ученика, её картинка (дом, машина или вершина: §5э) и дорожка от калитки вниз по странице.
// На дорожке — путь к цели: блоки курса (у каждого — кем можно работать после него), следующий урок, прошедшие уроки с тем, что в них осталось.
// Урок раскрывается на месте: шаги с действиями и материалы. Следующий шаг — одна яркая кнопка: на телефоне полосой у нижнего края окна,
// на компьютере — первой в правой панели. Дела, прогресс (только свой, без сравнения с другими: docs/TZ.md [24]) и профиль — на одном листе.
// Родитель ученика до 18 лет открывает ту же ссылку.
import { esc } from '/app/core.js';
import { attCell, pollCell, selfCell, practiceCell, testCell, signalsCell, CSS } from '/app/summary.js';
import { TOTAL, goalOf, pickHtml, PICK_CSS } from '/app/goals.js';
import { stop, slabsUrl, leftOf } from '/me/path.js';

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
// следующий шаг — единственная яркая кнопка экрана: на телефоне полосой у нижнего края окна (видна при любой прокрутке), на компьютере — первой в правой панели.
// На кнопке — короткая подпись, если она есть («Сдать»): что именно сдать, сказано рядом
const stepHtml = (t, label) => `<div class="me-step"><p><span class="me-label">${label}</span><b>${esc(t.title)}</b>${t.sub ? `<span>${esc(t.sub)}</span>` : ''}</p>${act(t, '', t.short || t.btn)}</div>`;

const TASKS = 3; // дел на виду: остальные — по нажатию
function todoHtml(list) {
  const li = (t) => `<li class="me-task"><div><b>${esc(t.title)}</b>${t.sub ? `<span>${esc(t.sub)}</span>` : ''}</div>${act(t, ' secondary todo', t.short || t.btn)}</li>`;
  return `<section class="me-sec me-todo"><h2>Что ещё сделать</h2><ul class="me-tasks">${list.slice(0, TASKS).map(li).join('')}</ul>
    ${list.length > TASKS ? `<details class="me-all"><summary>Показать ещё ${list.length - TASKS}</summary><ul class="me-tasks">${list.slice(TASKS).map(li).join('')}</ul></details>` : ''}</section>`;
}

// ───────── путь к цели (docs/UX.md §5а2): строка пути — слева остановка на дорожке (web/me/path.js), справа подпись
// следующий урок — остановка с флажком «вы здесь»: когда и какой; «Не смогу быть» — поле причины открывается здесь же
function nextHtml(c) {
  if (!c.next) return `<div class="me-st me-now">${stop('next')}<span class="me-cap">Следующий урок</span><b>Уроков по расписанию пока нет</b></div>`;
  return `<div class="me-st me-now">${stop('next')}<div class="me-line"><span class="me-cap">Следующий урок</span><button type="button" class="me-link" data-excuse aria-expanded="false" aria-controls="exForm">Не смогу быть</button></div>
    <b>${esc(cap(when(c.next.at)))}</b><p>${esc(c.next.name + (c.next.title ? '. ' + c.next.title : ''))}</p>
    <form class="me-ex" id="exForm" hidden><div class="me-row"><input class="input" name="reason" aria-label="Причина, почему не сможете быть" placeholder="Причина" maxlength="200" autocomplete="off" enterkeyhint="send" required><button class="action secondary">Отправить</button></div>
      <p class="me-hint" id="exMsg" aria-live="polite">Преподаватель увидит причину.</p></form></div>`;
}

// блок курса — большая остановка с табличкой. Она стоит в конце блока: дошли до неё — блок пройден. Под названием — ступень заработка:
// кем можно работать после блока (server/services/house.js, INCOME); у пройденного — «это вы уже умеете»
function blockHtml(b, done, rung) {
  const count = done ? 'пройден' : b.done ? `пройдено ${b.done} из ${b.total} ${plural(b.total, 'урока', 'уроков', 'уроков')}` : `${b.total} ${plural(b.total, 'урок', 'урока', 'уроков')}`;
  const pay = rung ? rung.title + ' · ' + (done ? 'это вы уже умеете' : rung.pay || rung.note) : '';
  return `<div class="me-st me-blk ${done ? 'done' : 'ahead'}">${stop('block', { done })}<span class="me-cap">Блок\u00a0${b.n} · ${count}</span><h3>${esc(b.title)}</h3>${pay ? `<p class="me-rung">${esc(pay)}</p>` : ''}</div>`;
}

// под путём — оговорка о заработке: откуда цифры и что это не обещание; ступени после курса (с опытом работы) — здесь же, одной строкой
function payNote(inc) {
  const far = inc.rungs.filter((r) => !r.block).map((r) => `${esc(r.when.replace(/^после курса,\s*/, ''))}: <span class="me-nb">${esc(r.pay || r.note)}</span>`); // сумма не рвётся между строк
  return `Под названием блока: кем вы сможете работать после него.${far.length ? ' После курса, с опытом: ' + far.join('; ') + '.' : ''} Ориентир: ${esc(inc.source)}, ${esc(inc.asOf)}. Это не обещание: доход зависит от ваших работ и собеседований.`;
}

// Урок — остановка пути: название, дата и словами, что осталось. На остановке лежат кирпичи — несделанные шаги урока (урок, тест, домашнее
// задание): сделали шаг — кирпич ушёл в дом; всё сделано — зелёный знак. По нажатию — шаги с действиями, всегда в одном порядке, и материалы.
function lessonHtml(l) {
  const hw = l.homework, s = l.steps, passed = l.testResult?.passed, hwLeft = hw && hw.done < hw.total;
  const left = s ? [l.test && !s.test ? 'тест' : '', s.hw !== null && s.hw < 1 ? 'домашнее задание' : ''].filter(Boolean) : [];
  const state = l.live ? 'идёт сейчас' : !s ? '' : [s.lesson ? '' : 'пропущен', left.length ? 'осталось: ' + left.join(', ') : s.lesson ? 'всё сделано' : ''].filter(Boolean).join(' · ');
  const n = leftOf(l);
  const link = (href, text, cls = '', blank = true) => `<a class="action secondary${cls}" href="${esc(href)}"${blank ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
  const row = (k, v, acts) => `<dt>${k}</dt><dd>${v}${acts ? `<div class="me-acts">${acts}</div>` : ''}</dd>`;
  const hwState = !hw ? '' : !hwLeft ? '<span class="sm-pill good">сдано</span>' : hw.done ? `<span class="sm-pill mid">сдано шагов ${hw.done} из ${hw.total}</span>` : '<span class="muted">не сдавали</span>';
  const { homework: _, ...inClass } = l.practice || {}; // домашнее задание — своей строкой, в «Практике на уроке» его нет
  const materials = l.recording.map((u, i) => link(u, 'Запись урока' + (l.recording.length > 1 ? ', часть ' + (i + 1) : ''))).join('')
    + (l.repeat ? link(l.repeat, 'Повторить урок', '', false) : '') + link(l.cheat, 'Шпаргалка');
  return `<details class="me-st me-l" data-lesson="${esc(l.lessonId)}" data-left="${n}"><summary>${stop(l.live ? 'next' : 'lesson', { left: n, plain: !s })}<span class="me-cap">${esc(l.name)} · ${esc(day(l.date))}</span>
      <h3>${esc(l.title || l.name)}</h3>${state ? `<span class="me-state ${l.live ? 'live' : n ? 'left' : 'fine'}">${esc(cap(state))}</span>` : ''}</summary>
    <div class="me-l-body"><dl class="me-grid">
      ${row('Урок', attCell(l.att, l.live))}
      ${l.test ? row('Тест', testCell(l.testResult), link(l.test, passed ? 'Пройти ещё раз' : l.testResult ? 'Пересдать тест' : 'Пройти тест', passed ? '' : ' todo', false)) : ''}
      ${hw ? row('Домашнее задание', hwState, link(hw.task, 'Открыть задание') + `<button type="button" class="action secondary${hwLeft ? ' todo' : ''}" data-hw="${esc(l.lessonId)}">${hwLeft ? 'Сдать' : 'Сдать ещё раз'}</button>`) : ''}
      ${row('Материалы', '', materials)}
      ${l.polls && (l.polls.scored || l.polls.none) ? row('Вопросы на уроке', pollCell(l.polls)) : ''}
      ${l.self?.count ? row('«Сам»', selfCell(l.self)) : ''}
      ${Object.keys(inClass).length ? row('Практика на уроке', practiceCell(inClass)) : ''}
    </dl>
    ${l.signals?.length ? `<div class="me-sig">${signalsCell(l.signals)}</div>` : ''}
    <div class="me-hw" hidden></div></div>
  </details>`;
}

const FIRST = 5; // уроков на виду: остальные — по нажатию в своём блоке
// Путь сверху вниз: у дома — конец курса, ниже — сегодняшний день, ещё ниже — пройденное. Блоки идут от последнего к первому; под блоком —
// его уроки, свежие первыми; следующий урок — над уроками своего блока. Всё, что выше него, ещё впереди (песок и бледные плиты)
function roadHtml(c, live) {
  const blocks = c.blocks || [], blockOf = (id) => blocks.find((b) => b.tracks.includes(String(id).split('/')[0]));
  const cur = blocks.find((b) => b.done < b.total), nowAt = (c.next && blockOf(c.next.lessonId)) || cur || blocks[blocks.length - 1];
  let shown = 0;
  const part = (rows) => {
    const open = rows.slice(0, Math.max(0, FIRST - shown)), rest = rows.slice(open.length);
    shown += open.length;
    return open.join('') + (rest.length ? `<details class="me-all"><summary class="me-st me-more">${open.length ? 'Показать все уроки: ещё ' + rest.length : 'Показать уроки: ' + rest.length}</summary>${rest.join('')}</details>` : '');
  };
  const html = [...blocks].reverse().map((b) => blockHtml(b, b.done >= b.total, c.income.rungs.find((r) => r.block === b.id))
    + (b === nowAt && !live ? nextHtml(c) : '') + part(c.lessons.filter((l) => blockOf(l.lessonId) === b).map(lessonHtml))).join('');
  // блоков нет (старый ответ сервера) или урок не из блоков курса — ничего не теряем: следующий урок и уроки списком
  return html + (blocks.length || live ? '' : nextHtml(c)) + part(c.lessons.filter((l) => !blockOf(l.lessonId)).map(lessonHtml));
}

const frac = (n) => (n - 1) / (TOTAL - 1); // доля пути по шкале «Заглянуть вперёд»
const PEEK = (mine) => (mine < TOTAL ? 'Заглянуть вперёд' : goalOf(kind).how); // у готового дома впереди ничего нет: шкала показывает пройденное

// огонёк «дней подряд»: значок из двух языков пламени, без картинок
const FLAME = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 1c.4 2.4 3.6 3.9 3.6 7.6A3.9 3.9 0 0 1 8 15a3.9 3.9 0 0 1-3.6-6.4c.5 1 1.1 1.4 1.7 1.5C5.6 7.4 6.3 4 8 1z" fill="#ff8a3d"/><path d="M8 8.2c.2 1.2 1.5 1.7 1.5 3.3A1.5 1.5 0 0 1 8 13a1.5 1.5 0 0 1-1.5-1.5c0-1.2 1-1.8 1.5-3.3z" fill="#ffd84d"/></svg>';

async function load() {
  // «Выйти на этом устройстве» (enter.js) живёт в конце листа: перед перерисовкой возвращаем его на место, чтобы он не пропал вместе со страницей
  const out = document.getElementById('meOut');
  if (out && app.contains(out)) app.after(out);
  if (!key) { app.innerHTML = top() + '<section class="me-card"><h1 class="me-h1">Мой кабинет</h1><p>Откройте личную ссылку из WhatsApp: её присылает школа. Дальше кабинет будет открываться на этом устройстве сам.</p></section>'; return; }
  let c;
  app.classList.add('me-in'); // небо — сразу, ещё до ответа сервера: страница не мигает серым перед картиной
  try { c = await get(api + '/cabinet' + (LOOK ? '?look=1' : '')); } catch (e) { app.classList.remove('me-in'); app.innerHTML = top() + `<div class="callout red" role="alert">${esc(e.message)}</div>`; return; }
  document.title = c.student.name + ' · MetaLabs';
  kind = c.student.goalKind || 'house';
  const p = c.progress, mine = c.house.stage, left = c.house.lessonsTotal - c.house.lessonsDone;
  // стройка проигрывается с этапа, который ученик видел в прошлый раз (в первый раз — с пустого участка)
  const seenKey = 'mlp_house_' + key.slice(0, 8), seen = LOOK ? 0 : Math.min(mine, Number(ls.get(seenKey)) || 0);
  if (!LOOK) ls.set(seenKey, mine);
  const sched = (c.student.schedule || []).map((x) => ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'][x.d] + ' ' + x.t).join(', ');
  // один следующий шаг: урок идёт → войти; иначе первое несделанное. Остальное — «Что ещё сделать»
  const live = c.next?.live;
  if (live) c.lessons.forEach((l) => { if (l.lessonId === c.next.lessonId) l.live = true; }); // урок идёт — его тест и домашнее задание ещё впереди
  const tasks = tasksOf(c);
  const main = live ? { title: 'Урок идёт: ' + c.next.name, sub: c.next.title, href: c.next.path, btn: 'Войти на урок' } : tasks[0];
  const rest = live ? tasks : tasks.slice(1);
  // «N дней подряд»: считает сервер по дням Бишкека; один пропущенный день счёт не обнуляет. До первого своего входа (просмотр преподавателем) плашки нет
  const days = c.streak ? `${c.streak}\u00a0${plural(c.streak, 'день', 'дня', 'дней')} подряд` : ''; // число не отрывается от слова
  const repeatOf = (x) => c.lessons.find((l) => l.name === x.lesson)?.repeat; // «Что повторить» ведёт на урок, а не просто сообщает
  app.innerHTML = `${top(c.student.name)}
    <div class="me-left"><div class="me-sc">
      <section class="me-hero">
        <div id="goalBox">${goalHtml(c.student.goal, false, main)}</div>
        <div class="me-pic" data-kind="${esc(kind)}"><div class="me-clouds" aria-hidden="true"><i></i><i></i></div>
          ${days ? `<span class="me-streak" title="Дни подряд, когда вы открывали кабинет. Один пропущенный день счёт не обнуляет">${FLAME}${days}</span>` : ''}
          <button type="button" class="me-link" id="peekBtn" aria-expanded="false" aria-controls="peekBox">${PEEK(mine)}</button>
          <figure class="me-scene" id="scene">${houseSvg(mine, { from: seen })}</figure><i class="me-way0" aria-hidden="true"></i></div>
      </section>
      <section class="me-way"><h2 class="sr">Мои уроки</h2>
        <div class="me-st me-stage-row ahead"><div class="me-stage" id="stage" aria-live="polite">${stageHtml(mine, mine, seen ? mine - seen : 0, left)}</div>
          <div class="me-peek" id="peekBox" hidden><div class="me-range" style="--p:${frac(mine)}; --mine:${frac(mine)}"><i></i><input type="range" id="peek" min="1" max="${TOTAL}" step="1" value="${mine}" aria-label="Этап картинки цели" aria-valuetext="Этап ${mine} из ${TOTAL}"></div>
            <button type="button" class="me-link" id="peekBack" hidden>Вернуться ${esc(goalOf(kind).mine)}</button></div></div>
        ${roadHtml(c, live)}
        <div class="me-st me-foot">${c.lessons.length ? '' : '<p class="me-hint">Уроков на платформе пока не было. После первого урока здесь появятся запись, тест и домашнее задание.</p>'}
          <p class="me-hint" id="stepsHint">${esc(goalOf(kind).built + STEPS)}</p>
          <p class="me-hint">${payNote(c.income)}</p></div>
      </section>
    </div></div>
    <div class="me-right"><div class="me-sheet">
      ${main ? stepHtml(main, live ? 'Сейчас' : 'Следующий шаг') : c.lessons.length ? '<p class="me-done">Все шаги сделаны</p>' : ''}
      ${rest.length ? todoHtml(rest) : ''}
      <section class="me-sec"><h2>Мой прогресс</h2>
        <div class="me-kpis">
          <div class="me-kpi"><b>${p.attendance !== null ? p.attendance + '%' : '—'}</b><span>посещаемость</span></div>
          <div class="me-kpi"><b>${p.lessons ? `${p.passed} из ${p.lessons}` : '—'}</b><span>тестов сдано: от ${p.passPercent}% верных</span></div>
        </div>
        <p class="me-hint">Группа прошла ${c.house.lessonsDone} из ${c.house.lessonsTotal} ${plural(c.house.lessonsTotal, 'урока', 'уроков', 'уроков')} курса.${c.streak > 1 ? ` Вы заходите в кабинет ${days}. Один пропущенный день счёт не обнуляет.` : ''}</p>
        ${p.repeat.length ? `<div><p class="me-hint" style="margin-bottom:6px">Что повторить</p><div class="me-rep">${p.repeat.map((x) => (repeatOf(x) ? `<a href="${esc(repeatOf(x))}">${esc(x.title)} · ${esc(x.lesson)}</a>` : `<span>${esc(x.title)} · ${esc(x.lesson)}</span>`)).join('')}</div></div>` : ''}
      </section>
      <section class="me-sec me-prof"><h2>Профиль</h2><div><span>Ученик</span><b>${esc(c.student.name)}</b></div><div><span>Группа</span><b>${esc(c.student.group)}</b></div><div><span>Формат</span><b>${c.student.mode === 'online' ? 'онлайн' : 'очно'}</b></div>${sched ? `<div><span>Расписание</span><b>${esc(sched)}</b></div>` : ''}</section>
      <p class="me-note">Это личная ссылка: по ней видно только ваши уроки и результаты. Не пересылайте её другим.</p>
      <div id="meOutSlot"></div>
    </div></div>`;
  app.querySelector('.me-sc').style.setProperty('--slabs', slabsUrl()); // плиты дорожки — один рисунок, повторяется по высоте
  if (out) document.getElementById('meOutSlot').append(out);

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
    app.querySelector('.me-pic').dataset.kind = kind;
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
