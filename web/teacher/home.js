// «Сегодня» (#/) и «Программа курса» (#/program) — разделы кабинета, как «Группы» и «Ученики».
// 21.11 (Кирилл: «левая панель и верхние элементы при переходе не должны перезагружаться — меняется только содержимое»):
// раньше это была отдельная страница сайта (/ и /?view=program), и переход туда или оттуда грузил всё заново.
// Разметка и классы — прежние; стили — /app/home.css (только внутри #course).
import { api, esc, creditLine } from '/app/core.js';
import * as GR from '/app/group-rows.js';
import { pickNow, todayPairs, nextPair, inNow } from '/app/today.js';

const pad = (n) => String(n).padStart(2, '0');
// запомненное: последний урок, с которым работали, и открытое направление
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };

// данные курса (/course.js → window.COURSE) и марафона (/projects/projects.js → window.PROJECTS) — один раз за сеанс
const script = (src) => new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.append(s); });
let courseReady = null;
const loadCourse = () => courseReady || (courseReady = Promise.all([window.COURSE ? null : script('/course.js'), window.PROJECTS ? null : script('/projects/projects.js').catch(() => null)]));

const credit = creditLine();

// ───────── «Сегодня» (21.11, docs/UX.md §5е): три вопроса учителя при входе — что делать сейчас, какие пары сегодня, что ещё ждёт.
// Каждое — один раз: «Нужно внимание» — только в «Делах» (или в «Сейчас», если это главное); статистика (сколько учеников,
// среднее присутствие) и строки групп — в «Группах», не здесь.
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const PAIR = { live: '● идёт', done: 'прошла', missed: 'урок на платформе не вели', due: 'началась — урок не начат', next: 'следующая', later: '' };

export async function renderToday(app) {
  // «Дела» — сразу, вместе с группами, а не после них (22.11, скорость: на один круг до сервера меньше)
  const todoP = api('/api/teacher/todo').catch(() => null); // null — не загрузилось: так и сказать, а не «дел нет»
  // доп. занятия, которые менеджер назначил этому преподавателю (24.12, server/services/extra.js)
  const extraP = api('/api/teacher/extra').then((d) => d.list || []).catch(() => null);
  // группы, где он только саппорт (23.12, SPEC.md §7.36): их уроки ведёт другой — здесь не пары, а одна ссылка на работу саппорта
  const sg = window.MLU?.supportGroups || [];
  const { list: all, rooms } = await GR.loadGroups(), list = all.filter((g) => !sg.includes(g.id));
  document.title = 'Сегодня · MetaLabs';
  if (!list.length) {
    // новый преподаватель: групп нет — одно действие
    // учителю группы назначает руководитель обучения (docs/TZ.md §1) — создавать ему нечего
    if (window.MLU?.role === 'teacher') { app.innerHTML = '<main id="course" class="t-main"><section id="now" class="now"><div class="now-text"><h2>Групп пока нет</h2><p>Их назначит руководитель обучения. Пока можно посмотреть уроки курса.</p><a class="btn main big" href="#/program">Уроки курса</a></div></section></main>'; return; }
    app.innerHTML = `<main id="course" class="t-main"><section id="now" class="now"><div class="now-text"><small>С чего начать</small><h2>Создайте первую группу</h2><p>Название, урок, с которого она начинает, и список учеников. Тогда здесь появятся пары дня и дела по группам.</p><a class="btn main big" href="#/groups">Создать группу</a></div></section></main>`;
    return;
  }
  // 1. «Сейчас»: одно главное действие (web/app/today.js)
  const n = pickNow(list, rooms);
  const KIND = { live: '● Идёт урок', soon: 'Сейчас', care: 'Сегодня', prep: 'Следующий урок', setup: 'Настройка', none: 'Сегодня' };
  // 22.11 (Кирилл: «доработай карточку»): метка «Сегодня» на странице «Сегодня» — повтор, не показываем (метка — только когда говорит, что
  // происходит: идёт урок, скоро, после урока…); «Нужно внимание» — у каждой группы своя ссылка с числом, а не строка «15 группа — 20 · …»
  const tag = n.kind === 'care' || n.kind === 'none' ? '' : '<small>' + KIND[n.kind] + '</small>';
  const sub = n.groups ? '<p class="now-groups">' + n.groups.map((g) => '<a href="' + esc(g.href) + '">' + esc(g.title) + ' <b>' + g.n + '</b></a>').join('') + '</p>' : '<p>' + esc(n.sub) + '</p>';
  const now = '<section id="now" class="now' + (n.kind === 'none' ? ' now-done' : '') + '"><div class="now-text">' + tag + '<h2>' + esc(n.title) + '</h2>' + sub
    + (n.href ? '<a class="btn main big" href="' + esc(n.href) + '"' + (n.blank ? ' target="_blank" rel="noopener"' : '') + '>' + esc(n.label) + '</a>' : '') + '</div></section>';
  // 2. «Пары сегодня»: по времени; строка ведёт туда, где с этой парой работают
  const pairs = todayPairs(list);
  const status = (p) => p.state === 'done' && p.expected ? 'прошла · были ' + p.here + ' из ' + p.expected : PAIR[p.state];
  let body;
  if (pairs.length) body = '<ol class="pairs">' + pairs.map((p) => '<li><a class="pair is-' + p.state + '" href="' + esc(p.href) + '"><time>' + hm(p.at) + '</time><span class="pair-main"><b>' + esc(p.group) + '</b><span>' + esc(p.lesson || (p.state === 'missed' ? 'урок не начинали' : 'урок не задан')) + '</span></span>' + (status(p) ? '<span class="pair-st">' + esc(status(p)) + '</span>' : '') + '</a></li>').join('') + '</ol>';
  else {
    const np = nextPair(list);
    body = np ? '<p class="pairs-none"><b>Сегодня пар нет</b><span>Следующая — ' + np.day + ' в ' + np.time + ', ' + esc(np.group) + '</span></p>'
      : '<p class="pairs-none"><b>Расписание групп не задано</b><span>Задайте его у групп — тогда здесь будут пары дня</span></p>';
  }
  const pairsBox = '<section id="pairs" class="pairs-card"><div class="sec-h"><h2>Пары сегодня</h2></div>' + body + '</section>';
  // 3. «Дела»: всё остальное по всем группам; то, что уже в «Сейчас», не повторяем; первые 5 — видны, остальное — «Ещё N»
  const got = await todoP, todo = got || [];
  if (got) dispatchEvent(new CustomEvent('todo-count', { detail: todo.length })); // число у «Сегодня» в меню — из этого же ответа
  const rest = todo.filter((x) => !inNow(n, x)); // что уже в «Сейчас», в «Дела» не повторяем
  const todoBox = todoHtml(rest, got, 'Других дел нет');
  const supLine = sg.length ? `<p class="note" id="supLine" style="margin:12px 0"><a href="#/support">Вы саппорт в ${sg.length === 1 ? 'группе' : sg.length + ' группах'}: кто требует внимания, работы и посещаемость →</a></p>` : '';
  const extra = await extraP;
  const day = (ms) => new Date(ms).toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' });
  const extraBox = !extra ? '<p class="note" id="extra">Доп. занятия не загрузились: обновите страницу</p>' : extra.length ? '<section id="extra"><div class="sec-h"><h2>Доп. занятия · ' + extra.length + '</h2></div><div class="todo">'
    + extra.map((x) => '<div class="todo-row"><span class="todo-g">' + esc(day(x.at) + ', ' + hm(x.at)) + '</span><span class="todo-t">' + esc(x.student + ', ' + (x.place === 'online' ? 'онлайн' : 'в аудитории') + '. ' + x.topic + (x.note ? '. ' + x.note : '')) + '</span></div>').join('') + '</div></section>' : '';
  app.innerHTML = `<main id="course" class="t-main"><div class="hero" id="hero">${now}${pairsBox}</div>${supLine}${extraBox}${todoBox}</main>`;
}

// «Дела»: строка — группа, что сделать, одна кнопка; первые 5 видны, остальное — «Ещё N»
function todoHtml(list, got, none) {
  const rows = list.map((x) => '<div class="todo-row"><span class="todo-g">' + esc(x.groupTitle) + '</span><span class="todo-t">' + esc(x.text) + '</span>'
    + '<a class="btn sm" href="' + esc(x.href) + '">' + esc(x.label) + '</a></div>');
  return '<section id="todo"><div class="sec-h"><h2>Дела' + (rows.length ? ' · ' + rows.length : '') + '</h2></div><div class="todo">'
    + (rows.length ? rows.slice(0, 5).join('') + (rows.length > 5 ? '<details class="todo-more"><summary>Ещё ' + (rows.length - 5) + '</summary>' + rows.slice(5).join('') + '</details>' : '')
      : '<p class="todo-none">' + (got ? none : 'Дела не загрузились: обновите страницу') + '</p>') + '</div></section>';
}

// ───────── «Сегодня» менеджера (26.12, Кирилл: «Надо Сегодня, что бы у всех ролей было. Это всё, что нужно сделать сегодня»):
// только дела из его разделов (подмены, оплата, ждут группу, заморозка, настройка групп; server/services/todo.js manager), без сводок
// 26.12, второй проход (Кирилл: «это то, что первое видит менеджер… понятно и красиво и что бы не было ничего лишнего»; docs/UX.md §5з66):
// одна карточка, как на других страницах менеджера; строка — что сделать крупно, под ним кто и когда, справа одна кнопка. Строки одной высоты
export async function renderManagerToday(app) {
  const got = await api('/api/manager/todo').catch(() => null);
  document.title = 'Сегодня · MetaLabs';
  if (got) dispatchEvent(new CustomEvent('todo-count', { detail: got.length }));
  const rows = (got || []).map((x) => '<div class="mg-row td-row"><span class="mg-who"><b>' + esc(x.title) + '</b></span><span class="td-text muted">' + esc(x.text || '') + '</span>'
    + '<a class="btn" href="' + esc(x.href) + '">' + esc(x.label) + '</a></div>').join('');
  app.innerHTML = '<main class="tq-page mg-page" id="mgToday"><section class="pairs-card" id="todo"><div class="mg-lesson-h"><b>Дела</b></div>'
    + (rows || '<p class="mg-none">' + (got ? 'Дел нет: у занятий есть учителя, ученики в группах, оплата в срок.' : 'Дела не загрузились: обновите страницу.') + '</p>') + '</section></main>';
}

// ───────── «Программа курса»: все уроки по направлениям, поиск, итоговые тесты и марафон
export async function renderProgram(app) {
  const [, groups] = await Promise.all([loadCourse(), GR.loadGroups().catch(() => ({ list: [] }))]);
  document.title = 'Программа · MetaLabs';
  const C = window.COURSE, byId = Object.fromEntries(C.tracks.map((t) => [t.id, t])), blocks = C.blocks || [];
  // у какой группы урок следующий (15.11: список не знал о группах)
  const next = {};
  for (const g of groups.list || []) for (const c of g.current || []) (next[c.id] = next[c.id] || []).push(g.title);
  const lid = (t, l) => t.id + '/' + pad(l.n);
  const findLesson = (id) => { const [tid, nn] = String(id || '').split('/'); const t = byId[tid]; const l = t && t.lessons.find((x) => x.n === Number(nn)); return l ? { t, l } : null; };
  // строка сама ведёт на страницу урока (как строки групп) — в кнопках только «Презентация»
  const actions = (t, l) => (l.exam ? '<div class="acts"><a class="btn main sm" href="#/exams">Итоговый тест</a></div>'
    : !l.ready ? '<span class="tag">готовится</span>' : '<div class="acts"><a class="btn sm" href="/' + lid(t, l) + '/" data-go="' + lid(t, l) + '">Презентация</a></div>');
  const extra = (t, l) => (!l.ready || l.exam ? '' : '<div class="more"><a href="/view/?l=' + lid(t, l) + '&p=homework" target="_blank" rel="noopener">ТЗ домашки</a>' + (l.self ? '<a href="/' + lid(t, l) + '/?self#1" target="_blank" rel="noopener">Как видит ученик</a>' : '') + '</div>');
  const row = (t, l, withTrack) => '<div class="row' + (l.ready || l.exam ? '' : ' soon') + (mem('ml-home-last') === lid(t, l) ? ' last' : '') + '"><span class="n">#' + l.n + '</span><div><h3>' + (withTrack ? '<em>' + esc(t.short || t.name) + '</em>' : '')
    + (l.ready && !l.exam ? '<a class="row-link" href="#/l/' + lid(t, l) + '" data-go="' + lid(t, l) + '">' + esc(l.title) + '</a>' : esc(l.title))
    + (next[lid(t, l)] || []).map((x) => ' <span class="gnext">следующий · ' + esc(x) + '</span>').join('') + '</h3><div class="hw">' + (l.exam ? esc(l.hw) : 'ДЗ: ' + esc(l.hw)) + '</div>' + extra(t, l) + '</div>' + actions(t, l) + '</div>';
  const examHtml = (b) => {
    const names = b.tracks.map((id) => byId[id].name).join(' + ');
    const own = b.tracks.flatMap((id) => byId[id].lessons.filter((l) => l.exam)); // блок 1: у HTML&CSS и Git — свои итоговые
    return '<div class="pexam ' + (b.exam ? 'ready' : '') + '"><div><h3>' + (own.length > 1 ? esc(own.map((l) => l.title).join(' и ')) : 'Итоговый тест блока ' + b.n) + '</h3><p>' + esc(names) + ': база, чтение кода, анализ ошибок и практика. Выберите группу — список учеников подставится, ученики входят по коду.</p></div>'
      + (b.exam ? '<a href="#/exams">Провести тест</a>' : '<span class="soon">готовится</span>') + '</div>';
  };
  const projectHtml = (b) => { // марафон Zerno — один продукт кофейни через весь курс
    const p = (window.PROJECTS || {})[b.n];
    return p ? '<div class="pexam project"><div><h3>Марафон «Zerno», серия ' + b.n + ': ' + esc(p.title) + '</h3><p>' + esc(p.lead) + ' <a class="inline" href="/projects/">Все серии →</a></p></div>'
      + (p.soon ? '<span class="soon">готовится</span>' : '<a href="/projects/?b=' + b.n + '">Открыть марафон</a>') + '</div>' : '';
  };
  const TABS = C.tracks.map((t) => ({ id: t.id, name: t.name, c: t.color, count: t.lessons.length })).concat([{ id: 'exams', name: 'Тесты и марафон', c: '#8a8fa0', count: blocks.length }]);
  let tab = mem('ml-home-tab') || (findLesson(mem('ml-home-last')) || {}).t?.id || 'js';
  if (!TABS.some((x) => x.id === tab)) tab = 'js';

  // 21.11 (Кирилл: «заголовки с подзаголовками не нужны — и так ясно, куда зашёл; как пользоваться — подсказки»): раздел виден в меню,
  // наверху — только действия: итоговые тесты и программа без входа (отправить родителям)
  app.innerHTML = `<main id="course" class="t-main">
    <p class="prog-links"><a href="#/program/tree">Дерево навыков →</a> · <a href="#/exams">Итоговые тесты блоков →</a> · <a href="/projects/">Марафон →</a> · <a href="/program/" target="_blank" rel="noopener">Программа без входа</a> <button type="button" class="btn" id="copyProg">Скопировать ссылку</button></p>
    <div class="sec-h cat-h"><input class="search" id="q" type="search" placeholder="Поиск: номер или тема урока" autocomplete="off"></div>
    <div class="pbar"><div class="tabs" id="tabs" role="tablist"></div></div>
    <p class="about" id="about"></p>
    <div id="list"></div>
    <footer>${credit}</footer></main>`;
  const $q = app.querySelector('#q'), $list = app.querySelector('#list'), $about = app.querySelector('#about'), $tabs = app.querySelector('#tabs');
  const renderTabs = () => { $tabs.innerHTML = TABS.map((x) => '<button type="button" role="tab" class="tab' + (x.id === tab ? ' on' : '') + '" data-ptab="' + x.id + '" style="--c:' + x.c + '"><b></b>' + esc(x.name) + ' <small>' + x.count + '</small></button>').join(''); };
  const renderList = () => {
    const q = $q.value.trim().toLowerCase();
    if (q) {
      const hits = [];
      C.tracks.forEach((t) => t.lessons.forEach((l) => { const hay = (t.name + ' #' + l.n + ' ' + l.n + ' ' + l.title + ' ' + l.hw).toLowerCase(); if (q.split(/\s+/).every((w) => hay.includes(w))) hits.push(row(t, l, true)); }));
      $about.textContent = 'Найдено уроков: ' + hits.length;
      $list.innerHTML = '<div class="list">' + (hits.length ? hits.join('') : '<div class="empty">Ничего не нашлось — попробуйте номер урока или одно слово из темы.</div>') + '</div>';
      return;
    }
    if (tab === 'exams') {
      $about.textContent = '';
      $list.innerHTML = '<div class="pexams">' + blocks.map((b) => projectHtml(b) + examHtml(b)).join('') + '</div>';
      return;
    }
    $about.textContent = ''; // описание направления — лишний текст (21.11); «Найдено уроков» — только при поиске
    $list.innerHTML = '<div class="list">' + byId[tab].lessons.map((l) => row(byId[tab], l)).join('') + '</div>';
  };
  renderTabs(); renderList();
  $q.addEventListener('input', renderList);
  app.onclick = (e) => {
    const tb = e.target.closest('[data-ptab]');
    if (tb) { tab = tb.dataset.ptab; mem('ml-home-tab', tab); $q.value = ''; renderTabs(); renderList(); return; }
    const go = e.target.closest('[data-go]');
    if (go) { mem('ml-home-last', go.dataset.go); return; } // переход по ссылке — запомнили урок
    if (e.target.closest('#copyProg')) {
      const url = location.origin + '/program/', b = e.target.closest('#copyProg');
      navigator.clipboard.writeText(url).then(() => { b.textContent = 'Скопировано ✓'; }, () => prompt('Скопируйте:', url));
    }
  };
}
