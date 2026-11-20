// «Сегодня» (#/) и «Программа курса» (#/program) — разделы кабинета, как «Группы» и «Расписание».
// 21.11 (Кирилл: «левая панель и верхние элементы при переходе не должны перезагружаться — меняется только содержимое»):
// раньше это была отдельная страница сайта (/ и /?view=program), и переход туда или оттуда грузил всё заново.
// Разметка и классы — прежние; стили — /app/home.css (только внутри #course).
import { esc } from '/app/core.js';
import * as GR from '/app/group-rows.js';
import { pickNow } from '/app/today.js';

const pad = (n) => String(n).padStart(2, '0');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
// запомненное: последний урок, с которым работали, и открытое направление
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };

// данные курса (/course.js → window.COURSE) и марафона (/projects/projects.js → window.PROJECTS) — один раз за сеанс
const script = (src) => new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.append(s); });
let courseReady = null;
const loadCourse = () => courseReady || (courseReady = Promise.all([window.COURSE ? null : script('/course.js'), window.PROJECTS ? null : script('/projects/projects.js').catch(() => null)]));

const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; };
const head = (crumb, title) => `<div class="topbar"><div>${crumb ? `<small class="topbar-crumb">${crumb}</small>` : ''}<h1 class="page-h">${title}</h1></div></div>`;
const credit = '<a class="credit" href="https://www.instagram.com/microstudio_official/" target="_blank" rel="noopener">Разработано <b>MicroStudio</b></a>';

// ───────── «Сегодня»: «Сейчас» (одно главное действие), кольцо присутствия, «Дела», «Мои группы»
export async function renderToday(app) {
  const { list, tests, rooms } = await GR.loadGroups();
  document.title = 'Сегодня · MetaLabs';
  if (!list.length) {
    // новый преподаватель: групп нет — сказать, с чего начать
    app.innerHTML = `<main id="course" class="t-main">${head('Сегодня', greet())}<section id="groupsToday"><div class="sec-h"><h2>Мои группы</h2></div><div class="groups"><div class="gempty"><b>Групп пока нет</b><p>Создайте группу и вставьте список учеников (фамилия и имя, по одному в строке). Тогда здесь у каждой группы появятся её следующий урок и кнопки «▶ Провести урок», «Ссылка саппорту» и «Посещаемость».</p><a class="btn main" href="#/groups">Создать группу</a></div></div></section></main>`;
    return;
  }
  const sum = (f) => list.reduce((n, g) => n + (f(g) || 0), 0);
  // кольцо присутствия: одна доля от целого; ссылка — к расписанию с присутствием
  const pres = list.filter((g) => g.presence !== null && g.presence !== undefined);
  const avg = pres.length ? Math.round(pres.reduce((n, g) => n + g.presence * g.count, 0) / Math.max(1, pres.reduce((n, g) => n + g.count, 0))) : null;
  const R = 52, C = 2 * Math.PI * R, pct = avg || 0;
  const ring = '<section id="stats" class="ring-card"><small class="ring-h">Присутствие</small><svg class="ring" viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="' + R + '" class="ring-track"/><circle cx="66" cy="66" r="' + R + '" class="ring-val' + (pct ? '' : ' zero') + '" stroke-dasharray="' + (C * pct / 100).toFixed(1) + ' ' + C.toFixed(1) + '"/><text x="66" y="74" text-anchor="middle">' + (avg === null ? '—' : avg + '%') + '</text></svg>'
    + '<p>' + (avg === null ? 'Занятий на платформе ещё не было' : 'по занятиям на платформе · ' + list.length + ' ' + plural(list.length, 'группа', 'группы', 'групп')) + '</p><a class="ring-btn" href="#/schedule">Расписание и занятия →</a></section>';
  // «Сейчас»: урок идёт / скоро / саппорту / написать / подготовиться (web/app/today.js)
  const n = pickNow(list, rooms);
  const KIND = { live: '● Идёт урок', soon: 'Сейчас', support: 'После урока', care: 'Сегодня', prep: 'Дальше', setup: 'Настройка', none: 'Сегодня' };
  const care = sum((g) => g.attention), kids = sum((g) => g.count);
  const glass = (href, label, num, note, bad) => '<a class="glass' + (bad ? ' glass-bad' : '') + '" href="' + href + '"><small>' + label + '</small><b>' + num + '</b><span>' + note + '</span></a>';
  const now = '<section id="now" class="now' + (n.kind === 'none' ? ' now-done' : '') + '"><div class="now-text"><small>' + KIND[n.kind] + '</small><h2>' + esc(n.title) + '</h2><p>' + esc(n.sub) + '</p>'
    + (n.support ? '<button type="button" class="btn main" data-support="' + esc(n.support) + '">' + esc(n.label) + '</button>'
      : n.href ? '<a class="btn main" href="' + esc(n.href) + '"' + (n.blank ? ' target="_blank" rel="noopener"' : '') + '>' + esc(n.label) + '</a>' : '') + '</div>'
    + '<div class="now-tiles">' + glass('#/students', 'Ученики', kids, 'в ' + list.length + ' ' + plural(list.length, 'группе', 'группах', 'группах'))
    + glass('#/students?f=care', 'Нужно внимание', care, care ? 'кто и почему →' : 'у всех всё в порядке', care > 0) + '</div></section>';
  // «Дела»: всё остальное по всем группам; то, что уже в «Сейчас», не повторяем; первые 5 — видны, остальное — «Ещё N»
  const todo = await fetch('/api/teacher/todo', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const rest = todo.filter((x) => !(x.kind === n.kind && (x.support ? n.support === x.group : x.href && n.href && n.href.startsWith(x.href.split('&box=')[0]))));
  const rows = rest.map((x) => '<div class="todo-row"><span class="todo-g">' + esc(x.groupTitle) + '</span><span class="todo-t">' + esc(x.text) + '</span>'
    + (x.support ? '<button type="button" class="btn sm" data-support="' + esc(x.group) + '">' + esc(x.label) + '</button>' : '<a class="btn sm" href="' + esc(x.href) + '">' + esc(x.label) + '</a>') + '</div>');
  const todoBox = rows.length ? '<section id="todo"><div class="sec-h"><h2>Дела · ' + rows.length + '</h2></div><div class="todo">' + rows.slice(0, 5).join('')
    + (rows.length > 5 ? '<details class="todo-more"><summary>Ещё ' + (rows.length - 5) + '</summary>' + rows.slice(5).join('') + '</details>' : '') + '</div></section>' : '';
  // «Мои группы» — те же строки, что в «Группах» (web/app/group-rows.js)
  const { html, rest: more } = GR.groupRows(list, rooms, tests);
  const groups = '<section id="groupsToday"><div class="sec-h"><h2>Мои группы</h2><a href="#/groups">Все группы →</a></div><div class="groups">' + html
    + (more.length ? '<details class="others"><summary>Ещё тесты сегодня: ' + more.length + '</summary><ul>' + more.map((x) => '<li>' + GR.testLine(x) + '</li>').join('') + '</ul></details>' : '') + '</div></section>';
  app.innerHTML = `<main id="course" class="t-main">${head('Сегодня', greet())}<div class="hero" id="hero">${now}${ring}</div>${todoBox}${groups}</main>`;
  GR.bindSupport(app.querySelector('#course'), list);
}

// ───────── «Программа курса»: все уроки по направлениям, поиск, итоговые тесты и марафон
export async function renderProgram(app) {
  const [, groups] = await Promise.all([loadCourse(), GR.loadGroups().catch(() => ({ list: [] }))]);
  document.title = 'Программа курса · MetaLabs';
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

  app.innerHTML = `<main id="course" class="t-main">${head('', 'Программа курса')}
    <p class="prog-links">Уроки для подготовки: слайды, материалы, ответы и тесты. Урок конкретной группы — в «Группы» → группа → «Уроки». <a href="#/exams">Итоговые тесты блоков →</a><br>
      Отправить программу (только темы, без входа): <a href="/program/" target="_blank" rel="noopener">открыть</a> · <button type="button" class="btn" id="copyProg">Скопировать ссылку</button></p>
    <div class="sec-h cat-h"><h2>Все уроки курса</h2><input class="search" id="q" type="search" placeholder="Поиск: номер или тема урока" autocomplete="off"></div>
    <div class="pbar"><div class="tabs" id="tabs" role="tablist"></div></div>
    <p class="about" id="about"></p>
    <div id="list"></div>
    <footer>${credit}<br>Название урока — его страница: ссылка для группы, поля для CRM, присутствие и результаты теста. «Презентация» — урок без трансляции.<br>
      Клавиши в презентации: <kbd>←</kbd> <kbd>→</kbd> слайды · <kbd>Пробел</kbd> шаг · <kbd>G</kbd> все слайды · <kbd>N</kbd> заметки · <kbd>L</kbd> практика на трансляции · <kbd>F</kbd> полный экран.</footer></main>`;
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
      $about.textContent = 'Итоговые тесты блоков создаются в кабинете, ученики входят по коду группы. Марафон «Zerno» — проект в конце блока.';
      $list.innerHTML = '<div class="pexams">' + blocks.map((b) => projectHtml(b) + examHtml(b)).join('') + '</div>';
      return;
    }
    $about.textContent = byId[tab].about;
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
