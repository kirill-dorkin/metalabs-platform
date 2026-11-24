// Кабинет ученика (docs/TZ.md часть 2; docs/UX.md §5х, §5ч, §5щ, §5а2): по личной ссылке, без пароля; устройство запоминает ссылку — дальше просто /me/.
// Главная — одна картина: небо, цель словами ученика, её картинка (дом, машина или вершина: §5э) и дорожка от калитки вниз по странице.
// На дорожке — путь к цели: блоки курса (у каждого — кем можно работать после него), следующий урок, прошедшие уроки с тем, что в них осталось.
// Урок раскрывается на месте: шаги с действиями и материалы. Следующий шаг — одна яркая кнопка: на телефоне полосой у нижнего края окна,
// на компьютере — первой в правой панели. Дела, прогресс (только свой, без сравнения с другими: docs/TZ.md [24]) и профиль — на одном листе.
// Родитель ученика до 18 лет открывает ту же ссылку.
import { esc } from '/app/core.js';
import { attCell, pollCell, selfCell, practiceCell, testCell, signalsCell, CSS } from '/app/summary.js';
import { TOTAL, goalOf, pickHtml, PICK_CSS } from '/app/goals.js';
import { stop, leftOf } from '/me/path.js';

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
// следующий шаг — единственная яркая кнопка главной: на телефоне полосой у нижнего края окна (видна при любой прокрутке), на компьютере — в блоке цели.
// На кнопке — короткая подпись, если она есть («Сдать»): что именно сдать, сказано рядом
const stepHtml = (t, label) => `<div class="me-step"><p><span class="me-label">${label}</span><b>${esc(t.title)}</b>${t.sub ? `<span>${esc(t.sub)}</span>` : ''}</p>${act(t, '', t.short || t.btn)}</div>`;
// строка задания: шаг и его кнопка; bright — яркая кнопка (одна на экран)
const taskLi = (t, bright) => `<li class="me-task"><div><b>${esc(t.title)}</b>${t.sub ? `<span>${esc(t.sub)}</span>` : ''}</div>${act(t, bright ? '' : ' secondary todo', t.short || t.btn)}</li>`;

// ───────── разделы кабинета (docs/UX.md §5б2): меню сверху, как в привычных учебных платформах. Адрес раздела — после «#/»: его можно открыть ссылкой и кнопкой «назад»
const NAV = [['', 'Главная'], ['path', 'Путь'], ['tasks', 'Задания'], ['profile', 'Профиль']];
const route = () => { const r = location.hash.replace(/^#\/?/, ''); return NAV.some(([k]) => k === r) ? r : ''; };
// огонёк «дней подряд»: значок из двух языков пламени, без картинок
const FLAME = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 1c.4 2.4 3.6 3.9 3.6 7.6A3.9 3.9 0 0 1 8 15a3.9 3.9 0 0 1-3.6-6.4c.5 1 1.1 1.4 1.7 1.5C5.6 7.4 6.3 4 8 1z" fill="#ff8a3d"/><path d="M8 8.2c.2 1.2 1.5 1.7 1.5 3.3A1.5 1.5 0 0 1 8 13a1.5 1.5 0 0 1-1.5-1.5c0-1.2 1-1.8 1.5-3.3z" fill="#ffd84d"/></svg>';
const daysOf = (n) => `${n} ${plural(n, 'день', 'дня', 'дней')} подряд`; // число не отрывается от слова
// значки разделов: тонкая линия; подпись рядом всегда — значок без подписи понимают хуже [26]
const ICON = {
  '': '<path d="M3 9.5 10 3l7 6.5V17h-4.5v-4.5h-5V17H3z"/>',
  path: '<path d="M5 15V9.5a3 3 0 0 1 3-3h4a3 3 0 0 0 3-3V5"/><circle cx="5" cy="16.5" r="1.5"/><circle cx="15" cy="3.5" r="1.5"/>',
  tasks: '<rect x="3.5" y="3" width="13" height="14" rx="2.5"/><path d="m7 10.2 2 2 4-4.4"/>',
  profile: '<circle cx="10" cy="7" r="3.2"/><path d="M3.6 17c.8-2.9 3.3-4.5 6.4-4.5s5.600 1.600 6.400 4.500"/>'.replace('5.600 1.600 6.400 4.500', '5.6 1.6 6.4 4.5'),
};
const icon = (k) => `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const initials = (name) => String(name).split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
// шапка (на компьютере — колонка слева): знак, чей это кабинет, меню разделов (у «Заданий» — сколько их), дни подряд
function barHtml(S) {
  const c = S.c, r = route();
  return `<div class="me-bar"><header class="me-top"><a class="me-brand" href="#/" translate="no"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</a>
      <span class="me-side">${c.streak ? `<span class="me-streak" title="Дни подряд, когда вы открывали кабинет. Один пропущенный день счёт не обнуляет">${FLAME}${daysOf(c.streak)}</span>` : ''}
        <span class="me-user"><i class="me-ava" aria-hidden="true">${esc(initials(c.student.name))}</i><span class="me-who" title="${esc(c.student.name)}">${esc(c.student.name)}</span><small>${esc(c.student.group)}</small></span></span></header>
    <nav class="me-nav" aria-label="Разделы кабинета">${NAV.map(([k, t]) => `<a href="#/${k}"${k === r ? ' aria-current="page"' : ''}>${icon(k)}<span>${t}</span>${k === 'tasks' && S.tasks.length ? `<span class="me-badge" aria-label="несделанных: ${S.tasks.length}">${S.tasks.length}</span>` : ''}</a>`).join('')}</nav></div>`;
}

// следующий урок: когда и какой; «Не смогу быть» — поле причины открывается здесь же. На главной — блоком, на «Пути» — остановкой с флажком
function nextInner(c) {
  if (!c.next) return '<span class="me-cap">Следующий урок</span><b>Уроков по расписанию пока нет</b>';
  return `<div class="me-line"><span class="me-cap">Следующий урок</span><button type="button" class="me-link" data-excuse aria-expanded="false" aria-controls="exForm">Не смогу быть</button></div>
    <b>${esc(cap(when(c.next.at)))}</b><p>${esc(c.next.name + (c.next.title ? '. ' + c.next.title : ''))}</p>
    <form class="me-ex" id="exForm" hidden><div class="me-row"><input class="input" name="reason" aria-label="Причина, почему не сможете быть" placeholder="Причина" maxlength="200" autocomplete="off" enterkeyhint="send" required><button class="action secondary">Отправить</button></div>
      <p class="me-hint" id="exMsg" aria-live="polite">Преподаватель увидит причину.</p></form>`;
}

// ───────── главная (docs/UX.md §5в2, по образцам, которые выбрал Кирилл): большой фиолетовый блок с приветствием, цифрами и следующим шагом;
// ниже — цель с картинкой и путь к работе; расписание; ближайшие задания; где ученик в курсе
// «уже умеете» и «следующая ступень» — ступени заработка по блокам курса (server/services/house.js, INCOME)
function earnHtml(inc) {
  const got = inc.rungs[inc.now], next = inc.rungs.find((r, i) => i > inc.now && r.block);
  const line = (r) => `${esc(r.title)} · <span class="me-nb">${esc(r.pay || r.note)}</span>`;
  return `<dl class="me-earn">${got ? `<div class="got"><dt>Уже умеете</dt><dd>${line(got)}</dd></div>` : ''}
    ${next ? `<div><dt>Следующая ступень${next.left ? ` · ещё ${next.left} ${plural(next.left, 'урок', 'урока', 'уроков')}` : ''}</dt><dd>${line(next)}</dd></div>` : ''}</dl>`;
}
const hello = () => { const h = new Date().getHours(); return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; };
// расписание: ближайшие занятия группы; первое — следующий урок, у него «Не смогу быть» (поле причины открывается здесь же)
function schedHtml(S) {
  const c = S.c, up = c.upcoming || [];
  if (!c.next || !up.length) return `<section class="me-card me-sched${S.live ? '' : ' me-now'}"><h2>Расписание</h2><p><span class="me-cap">Следующий урок</span><b>Уроков по расписанию пока нет</b></p></section>`;
  const row = (x, i) => { const d = new Date(x.at), first = !i;
    return `<li class="me-slot${first ? ' next' : ''}"><time datetime="${d.toISOString()}"><b>${d.getDate()}</b><span>${DAYS[d.getDay()]}</span></time>
      <div class="me-lesson"><span class="me-cap">${first ? (S.live ? 'Идёт сейчас' : 'Следующий урок') + ' · ' : ''}${esc(when(x.at))}${x.moved ? ' · перенесён' : ''}</span><b>${esc(x.name + (x.title ? '. ' + x.title : ''))}</b></div></li>`; };
  return `<section class="me-card me-sched${S.live ? '' : ' me-now'}"><div class="me-line"><h2>Расписание</h2>${S.live ? '' : '<button type="button" class="me-link" data-excuse aria-expanded="false" aria-controls="exForm">Не смогу быть</button>'}</div>
    ${S.live ? '' : `<form class="me-ex" id="exForm" hidden><div class="me-row"><input class="input" name="reason" aria-label="Причина, почему не сможете быть на следующем уроке" placeholder="Причина" maxlength="200" autocomplete="off" enterkeyhint="send" required><button class="action secondary">Отправить</button></div>
      <p class="me-hint" id="exMsg" aria-live="polite">Про следующий урок. Преподаватель увидит причину.</p></form>`}
    <ol class="me-slots">${up.map(row).join('')}</ol></section>`;
}
function homeHtml(S) {
  const c = S.c, p = c.progress, cur = c.blocks.find((b) => b.done < b.total), pct = (b) => Math.round((b.done / b.total) * 100);
  const stat = (n, of, label) => `<div class="me-stat"><b>${n}${of ? `<small> из ${of}</small>` : ''}</b><span>${label}</span></div>`;
  return `<section class="me-hero">
      <div class="me-hello"><p class="me-hi">${hello()},<br>${esc(c.student.firstName || c.student.name)}.</p>
        <div class="me-stats">${stat(S.mine, TOTAL, 'этап пути к работе')}${stat(c.house.lessonsDone, c.house.lessonsTotal, 'уроков курса')}${p.attendance !== null ? stat(p.attendance + '%', 0, 'посещаемость') : ''}</div></div>
      ${S.main ? stepHtml(S.main, S.live ? 'Сейчас' : 'Следующий шаг') : c.lessons.length ? '<div class="me-step"><p><span class="me-label">Следующий шаг</span><b class="me-done">Все шаги сделаны</b><span>Новые появятся после следующего урока</span></p></div>' : ''}
    </section>
    <div class="me-cols">
      <section class="me-card me-goalc">
        <div id="goalBox">${goalHtml(c.student.goal, false, S.main)}</div>
        <div class="me-pic" data-kind="${esc(kind)}"><div class="me-clouds" aria-hidden="true"><i></i><i></i></div>
          <button type="button" class="me-link" id="peekBtn" aria-expanded="false" aria-controls="peekBox">${PEEK(S.mine)}</button>
          <figure class="me-scene" id="scene">${houseSvg(S.mine, { from: S.seen })}</figure></div>
        <div class="me-info">
          <p class="me-lead">Курс ведёт к работе, с которой на ${c.student.goal ? 'эту цель' : 'свою цель'} можно заработать. Вот где вы сейчас на этом пути:</p>
          <div class="me-stage" id="stage" aria-live="polite">${stageHtml(S.mine, S.mine, S.seen ? S.mine - S.seen : 0, S.left)}</div>
          <div class="me-peek" id="peekBox" hidden><div class="me-range" style="--p:${frac(S.mine)}; --mine:${frac(S.mine)}"><i></i><input type="range" id="peek" min="1" max="${TOTAL}" step="1" value="${S.mine}" aria-label="Этап картинки цели" aria-valuetext="Этап ${S.mine} из ${TOTAL}"></div>
            <button type="button" class="me-link" id="peekBack" hidden>Вернуться ${esc(goalOf(kind).mine)}</button></div>
          ${earnHtml(c.income)}
          <p class="me-hint" id="stepsHint">${esc(goalOf(kind).built + STEPS)}</p>
        </div>
      </section>
      <div class="me-colr">
        ${schedHtml(S)}
        ${S.rest.length ? `<section class="me-card me-todo"><div class="me-line"><h2>Что ещё сделать</h2><a class="me-link" href="#/tasks">Все задания: ${S.tasks.length}</a></div><ul class="me-tasks">${S.rest.slice(0, 3).map((t) => taskLi(t)).join('')}</ul></section>` : ''}
        ${cur ? `<section class="me-card me-where"><div class="me-line"><h2>Путь курса</h2><a class="me-link" href="#/path">Открыть путь</a></div>
          <div class="me-ringrow"><svg class="me-ring" viewBox="0 0 56 56" role="img" aria-label="Пройдено ${pct(cur)}% блока"><circle cx="28" cy="28" r="23" pathLength="100"/><circle cx="28" cy="28" r="23" pathLength="100" stroke-dasharray="${pct(cur)} 100"/><text x="28" y="32.5" text-anchor="middle">${pct(cur)}%</text></svg>
            <p><span class="me-cap">Блок ${cur.n} из ${c.blocks.length}</span><b>${esc(cur.title)}</b><span class="me-hint">Пройдено ${cur.done} из ${cur.total} ${plural(cur.total, 'урока', 'уроков', 'уроков')} блока</span></p></div></section>` : ''}
      </div>
    </div>`;
}

// ───────── «Путь»: вся программа курса по порядку, от первого урока к последнему; с целью ученика не связана (docs/UX.md §5б2)
// Строка пути — слева остановка на дорожке (web/me/path.js), справа подпись
// блок курса — большая остановка с табличкой в начале блока; под названием — кем можно работать после блока; у пройденного — «это вы уже умеете»
function blockHtml(b, rung) {
  const done = b.done >= b.total;
  const count = done ? 'пройден' : b.done ? `пройдено ${b.done} из ${b.total} ${plural(b.total, 'урока', 'уроков', 'уроков')}` : `${b.total} ${plural(b.total, 'урок', 'урока', 'уроков')}`;
  const pay = rung ? (done ? `${rung.title} · это вы уже умеете` : `После блока: ${rung.title} · ${rung.pay || rung.note}`) : '';
  // заголовок блока прилипает к верху, пока листают его уроки: всегда видно, в каком блоке находишься (как раздел в образце, Brilliant [79])
  return `<div class="me-blk"><span class="me-cap">Блок\u00a0${b.n} · ${count}</span><h3>${esc(b.title)}</h3></div>${pay ? `<p class="me-rung">${esc(pay)}</p>` : ''}`;
}
const plainRow = (l) => `<div class="me-st me-pl${l.done ? '' : ' ahead'}">${stop(l.done ? 'lesson' : 'soon')}<span class="me-cap">${esc(l.name)}</span><h3>${esc(l.title)}</h3>${l.done ? '<span class="me-state fine">Пройден</span>' : ''}</div>`;

// под путём — оговорка о заработке: откуда цифры и что это не обещание; ступени после курса (с опытом работы) — здесь же, одной строкой
function payNote(inc) {
  const far = inc.rungs.filter((r) => !r.block).map((r) => `${esc(r.when.replace(/^после курса,\s*/, ''))}: <span class="me-nb">${esc(r.pay || r.note)}</span>`); // сумма не рвётся между строк
  return `У блока написано, кем вы сможете работать после него.${far.length ? ' После курса, с опытом: ' + far.join('; ') + '.' : ''} Ориентир: ${esc(inc.source)}, ${esc(inc.asOf)}. Это не обещание: доход зависит от ваших работ и собеседований.`;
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

const FIRST = 5, SOON = 3; // на виду: столько последних прошедших уроков и столько ближайших будущих; остальные — по нажатию
function pathHtml(S) {
  const c = S.c, mine = Object.fromEntries(c.lessons.map((l) => [l.lessonId, l]));
  const cur = c.blocks.find((b) => b.done < b.total);
  // «вы здесь»: следующий урок по расписанию; расписания нет — первый непройденный урок идущего блока
  const nowId = S.live ? null : c.next ? c.next.lessonId : cur ? cur.lessons.find((l) => !l.done)?.id : null;
  const nowRow = `<div class="me-st me-now">${stop('next')}${nextInner(c)}</div>`;
  const items = []; // по порядку программы: { block, type: 'past' | 'now' | 'soon', html, open }
  for (const b of c.blocks) for (const l of b.lessons) {
    if (l.id === nowId) items.push({ block: b, type: 'now', html: nowRow, open: true });
    if (mine[l.id]) items.push({ block: b, type: 'past', html: lessonHtml(mine[l.id]) });
    else if (l.id !== nowId || !c.next) items.push({ block: b, type: l.done ? 'past' : 'soon', html: plainRow(l) });
  }
  // остановки стоят волной, как тропа на карте: сдвиг вправо 0 · ½ · 1 · ½ (--dx), подпись идёт сразу за своей остановкой
  items.forEach((x, i) => { const k = [0, 23, 46, 23][i % 4]; if (k) x.html = x.html.replace('class="me-st', `style="--dx:calc(${k} * var(--u))" class="me-st`); });
  const at = items.findIndex((x) => x.type === 'now'), edge = at < 0 ? items.length : at;
  items.slice(0, edge).filter((x) => x.type === 'past').slice(-FIRST).forEach((x) => { x.open = true; });
  items.slice(edge).filter((x) => x.type === 'soon').slice(0, SOON).forEach((x) => { x.open = true; });
  const fold = (rows, type, some) => `<details class="me-all"><summary class="me-more">${type === 'soon' ? 'Показать следующие уроки' : 'Показать пройденные уроки'}: ${some ? 'ещё ' : ''}${rows.length}</summary>${rows.join('')}</details>`;
  const html = c.blocks.map((b) => {
    const rows = items.filter((x) => x.block === b), some = rows.some((x) => x.open && x.type !== 'now');
    let out = '', run = [];
    const flush = () => { if (run.length) out += fold(run.map((x) => x.html), run[0].type, some); run = []; };
    for (const x of rows) { if (x.open) { flush(); out += x.html; } else { if (run.length && run[0].type !== x.type) flush(); run.push(x); } }
    flush();
    return `<section class="me-bsec${b.done >= b.total ? ' done' : b === cur ? ' cur' : b.done ? '' : ' ahead'}">${blockHtml(b, c.income.rungs.find((r) => r.block === b.id))}${out}</section>`;
  }).join('');
  const pct = Math.round((c.house.lessonsDone / c.house.lessonsTotal) * 100);
  // слева — карточка курса (остаётся на месте), справа — путь; внизу закреплена карточка следующего шага: раскладка образца (Brilliant [79])
  return `<section class="me-way">
      <aside class="me-course"><div class="me-course-art" aria-hidden="true">${stop('block', { done: pct === 100 })}</div>
        <h1 class="me-h1">Путь курса</h1><p class="me-lead">От первой страницы на HTML до своего сервера на NestJS: вёрстка, Git, JavaScript, TypeScript, React, Node.js.</p>
        <p class="me-course-n"><span><b>${c.house.lessonsTotal}</b> ${plural(c.house.lessonsTotal, 'урок', 'урока', 'уроков')}</span><span><b>${c.blocks.length}</b> ${plural(c.blocks.length, 'блок', 'блока', 'блоков')}</span></p>
        <div class="me-meter" role="img" aria-label="Пройдено ${pct}% курса"><i style="width:${pct}%"></i></div>
        <p class="me-hint">Группа прошла ${c.house.lessonsDone} из ${c.house.lessonsTotal}.</p></aside>
      <div class="me-pathcol"><h2 class="sr">Мои уроки</h2><div class="me-sc">${html}
        <div class="me-foot"><p class="me-hint">Кирпичи на остановке: шаги урока, которые ещё не сделаны (урок, тест, домашнее задание). Пропустили урок: сдайте его тест, и урок засчитается.</p>
          <p class="me-hint">${payNote(c.income)}</p></div></div>
        ${S.main ? stepHtml(S.main, S.live ? 'Сейчас' : 'Следующий шаг') : ''}</div></section>`;
}

// ───────── «Задания»: все несделанные шаги по всем урокам, свежие первыми; первый — следующий шаг, его кнопка яркая
function tasksHtml(S) {
  return `<section class="me-card me-todo"><h1 class="me-h1">Задания</h1>${S.tasks.length
    ? `<p class="me-hint">Тесты и домашние задания, которые ещё не сданы. Каждый шаг достраивает картинку вашей цели.</p><ul class="me-tasks">${S.tasks.map((t, i) => taskLi(t, !i)).join('')}</ul>`
    : `<p class="me-done">Все шаги сделаны</p><p class="me-hint">${S.c.lessons.length ? 'Новые появятся после следующего урока.' : 'Задания появятся после первого урока: тест и домашнее задание.'}</p>`}</section>`;
}

// ───────── «Профиль»: кто, где учится и как идут дела (только свои, без сравнения с другими)
function profileHtml(S) {
  const c = S.c, p = c.progress;
  const sched = (c.student.schedule || []).map((x) => ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'][x.d] + ' ' + x.t).join(', ');
  const repeatOf = (x) => c.lessons.find((l) => l.name === x.lesson)?.repeat; // «Что повторить» ведёт на урок, а не просто сообщает
  return `<section class="me-card me-prof"><h1 class="me-h1">Профиль</h1><div><span>Ученик</span><b>${esc(c.student.name)}</b></div><div><span>Группа</span><b>${esc(c.student.group)}</b></div><div><span>Формат</span><b>${c.student.mode === 'online' ? 'онлайн' : 'очно'}</b></div>${sched ? `<div><span>Расписание</span><b>${esc(sched)}</b></div>` : ''}</section>
    <section class="me-card"><h2>Мой прогресс</h2>
      <div class="me-kpis">
        <div class="me-kpi"><b>${p.attendance !== null ? p.attendance + '%' : '—'}</b><span>посещаемость</span></div>
        <div class="me-kpi"><b>${p.lessons ? `${p.passed} из ${p.lessons}` : '—'}</b><span>тестов сдано: от ${p.passPercent}% верных</span></div>
      </div>
      <p class="me-hint">Группа прошла ${c.house.lessonsDone} из ${c.house.lessonsTotal} ${plural(c.house.lessonsTotal, 'урока', 'уроков', 'уроков')} курса.${c.streak > 1 ? ` Вы заходите в кабинет ${daysOf(c.streak)}. Один пропущенный день счёт не обнуляет.` : ''}</p>
      ${p.repeat.length ? `<div><p class="me-hint" style="margin-bottom:6px">Что повторить</p><div class="me-rep">${p.repeat.map((x) => (repeatOf(x) ? `<a href="${esc(repeatOf(x))}">${esc(x.title)} · ${esc(x.lesson)}</a>` : `<span>${esc(x.title)} · ${esc(x.lesson)}</span>`)).join('')}</div></div>` : ''}
    </section>
    <section class="me-card"><p class="me-note">Это личная ссылка: по ней видно только ваши уроки и результаты. Не пересылайте её другим.</p><div id="meOutSlot"></div></section>`;
}

const frac = (n) => (n - 1) / (TOTAL - 1); // доля пути по шкале «Заглянуть вперёд»
const PEEK = (mine) => (mine < TOTAL ? 'Заглянуть вперёд' : goalOf(kind).how); // у готового дома впереди ничего нет: шкала показывает пройденное

let S = null;       // данные кабинета и то, что из них посчитано один раз
let wantHw = '';    // урок, у которого надо открыть сдачу домашнего задания после перехода на «Путь»
const outBox = () => document.getElementById('meOut');

async function load() {
  // «Выйти на этом устройстве» (enter.js) живёт в «Профиле»: перед перерисовкой возвращаем его на место, чтобы он не пропал вместе со страницей
  if (outBox() && app.contains(outBox())) app.after(outBox());
  if (!key) { app.innerHTML = top() + '<section class="me-card"><h1 class="me-h1">Мой кабинет</h1><p>Откройте личную ссылку из WhatsApp: её присылает школа. Дальше кабинет будет открываться на этом устройстве сам.</p></section>'; return; }
  let c;
  try { c = await get(api + '/cabinet' + (LOOK ? '?look=1' : '')); } catch (e) { app.classList.remove('me-in'); app.innerHTML = top() + `<div class="callout red" role="alert">${esc(e.message)}</div>`; return; }
  document.title = c.student.name + ' · MetaLabs';
  kind = c.student.goalKind || 'house';
  const mine = c.house.stage;
  // стройка проигрывается с этапа, который ученик видел в прошлый раз (в первый раз — с пустого участка)
  const seenKey = 'mlp_house_' + key.slice(0, 8), seen = LOOK ? 0 : Math.min(mine, Number(ls.get(seenKey)) || 0);
  if (!LOOK) ls.set(seenKey, mine);
  // один следующий шаг: урок идёт → войти; иначе первое несделанное. Остальное — «Что ещё сделать» и раздел «Задания»
  const live = c.next?.live;
  if (live) c.lessons.forEach((l) => { if (l.lessonId === c.next.lessonId) l.live = true; }); // урок идёт — его тест и домашнее задание ещё впереди
  const tasks = tasksOf(c);
  const main = live ? { title: 'Урок идёт: ' + c.next.name, sub: c.next.title, href: c.next.path, btn: 'Войти на урок' } : tasks[0];
  S = { c, live, tasks, main, rest: live ? tasks : tasks.slice(1), mine, seen, left: c.house.lessonsTotal - c.house.lessonsDone };
  render();
}

// раздел рисуется из уже полученных данных: переход по меню не ходит на сервер
function render() {
  const c = S.c, r = route(), out = outBox();
  if (out && app.contains(out)) app.after(out);
  app.classList.add('me-in');
  app.dataset.view = r || 'home';
  app.innerHTML = `${LOOK ? `<div class="me-look" role="status"><b>Просмотр кабинета ученика</b><span>${esc(c.student.name)} видит у себя то же самое. Нажатия здесь не сохраняются, и этот телефон ученика не запоминает.</span></div>` : ''}
    ${barHtml(S)}<div class="me-page">${r === 'path' ? pathHtml(S) : r === 'tasks' ? tasksHtml(S) : r === 'profile' ? profileHtml(S) : homeHtml(S)}</div>`;
  const slot = document.getElementById('meOutSlot');
  if (out && slot) slot.append(out);
  if (r === '') bindHome();
  if (r === 'path') { if (wantHw) { const id = wantHw; wantHw = ''; openHw(id); } else app.querySelector('.me-now')?.scrollIntoView({ block: 'center' }); } // «Путь» открывается на «вы здесь»
  app.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, send = f.querySelector('button'), msg = f.querySelector('[aria-live]');
    if (send.disabled) return;
    send.disabled = true; // второй раз не нажмётся, пока идёт запрос
    try {
      const res = await (f.id === 'goalForm' ? post('/goal', { goal: f.goal.value }) : post('/excuse', { reason: f.reason.value, device: device() }));
      const x = await res.json().catch(() => ({}));
      if (!res.ok) msg.textContent = x.error || 'Не получилось: попробуйте ещё раз';
      else if (f.id === 'goalForm') { const first = !c.student.goal && !!x.goal; c.student.goal = x.goal; document.getElementById('goalBox').innerHTML = goalHtml(x.goal, false, S.main, first); } // записал цель впервые — самое время выбрать её картинку
      else { // отправлено — поле больше не нужно: остаётся подтверждение на его месте
        f.querySelector('.me-row').remove(); msg.textContent = 'Отправлено. Преподаватель увидит причину.';
        document.querySelector('[data-excuse]').hidden = true;
      }
    } catch { msg.textContent = 'Нет связи: попробуйте ещё раз'; }
    send.disabled = false;
  };
  app.onclick = (e) => {
    if (e.target.closest('[data-goal-edit]')) { document.getElementById('goalBox').innerHTML = goalHtml(c.student.goal, true, S.main); document.getElementById('goal').focus(); return; }
    const ex = e.target.closest('[data-excuse]');
    if (ex) { const f = document.getElementById('exForm'); f.hidden = !f.hidden; ex.setAttribute('aria-expanded', !f.hidden); if (!f.hidden) f.reason.focus(); return; }
    const b = e.target.closest('[data-hw]');
    if (b) openHw(b.dataset.hw);
  };
}

// главная: «Заглянуть вперёд» и выбор картинки цели
function bindHome() {
  const c = S.c, mine = S.mine, left = S.left;
  S.seen = mine; // вернулись на главную из другого раздела — стройка заново не проигрывается
  // «Заглянуть вперёд»: картинка на любом этапе — чтобы цель была видна целиком; свой этап при этом не меняется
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
    if (open) peek.focus({ preventScroll: true }); else if (Number(peek.value) !== mine) { peek.value = mine; peek.oninput(); } // закрыли — картинка снова своя
  };
  // картинка цели сохраняется сразу, одним нажатием: выбор не теряется, даже если форму цели закрыли без «Сохранить»
  const goalBox = document.getElementById('goalBox');
  goalBox.addEventListener('change', async (e) => {
    if (e.target.name !== 'kind') return;
    const was = kind, msg = document.getElementById('goalMsg');
    kind = e.target.value; redraw(0);
    let err = '';
    try { const res = await post('/goal', { kind }); if (!res.ok) err = (await res.json().catch(() => ({}))).error || 'Не получилось сохранить картинку'; } catch { err = 'Нет связи: картинка не сохранена'; }
    if (err) { kind = was; redraw(); const old = goalBox.querySelector(`input[name="kind"][value="${was}"]`); if (old) old.checked = true; }
    else c.student.goalKind = kind;
    if (msg) msg.textContent = err || `Картинка сохранена. Этап тот же: ${mine} из ${TOTAL}.`;
  });
}
addEventListener('hashchange', () => { if (S) { render(); if (route() !== 'path') scrollTo(0, 0); } });

// «Сдать домашнее задание»: архив → автопроверка → шаги ✓ / ○, у первого несделанного — что проверить (решения нет, docs/TZ.md 3.5а)
function openHw(lessonId) {
  if (route() !== 'path') { wantHw = lessonId; location.hash = '#/path'; return; } // урок со сдачей — на «Пути»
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
      res.querySelector('[data-reload]')?.addEventListener('click', () => { history.replaceState(null, '', '#/'); scrollTo({ top: 0 }); load(); }); // на главную: картинка цели достраивается на глазах
    } catch { res.textContent = 'Нет связи: попробуйте ещё раз'; }
  };
}
const CSS_ESC = (s) => String(s).replace(/["\\]/g, '\\$&');

// вернулся со страницы теста кнопкой «назад» — показать свежие данные: дом достраивается на глазах
addEventListener('pageshow', (e) => { if (e.persisted) load(); });
load();
