// Кабинет преподавателя — один вход и одна шапка на все разделы:
//   #/l/<трек>/<NN>  страница урока: ссылка группы, CRM, «возврат», результаты теста, вопросы
//   #/groups         группы: список учеников и журнал          #/exams   итоговые тесты блоков
//   #/bank/exam/<b>  вопросы итогового теста                     #/admin   база: копии и перенос
//   #/students  все ученики (#/students/<id> — карточка)
//   #/trials  «Пробные» (менеджер, руководитель, владелец; у менеджера кабинет — «Сегодня», «Пробные» и «Ученики», web/teacher/manager.js)
//   #/program, #/program/l/<трек>/<NN>  «Программа курса» блоками и урок с навыками (course.js, 26.11)
//   #/program/tree  «Дерево навыков» (tree.js): раздел → урок → навык, на чём навык стоит и что открывает
//   #/  «Сегодня»       #/program  «Программа курса» (home.js; с 21.11 — разделы кабинета: меню и верхняя панель не перезагружаются)
// Старые адреса (/ и /?view=program у преподавателя, #/lessons, #/bank/lessons) ведут на новые; #/schedule (вкладка «Расписание» убрана 21.11) — на «Сегодня».
import { $, $$, api, esc, credit } from '/app/core.js';
import * as lessons from './lessons.js';
import * as lessonPage from './lesson.js';
import * as groups from './groups.js';
import * as exams from './exams.js';
import * as admin from './admin.js';
import * as people from './people.js';
import * as staffPage from './staff.js';
import * as home from './home.js';
import * as tree from './tree.js';
import * as course from './course.js';
import * as mgr from './manager.js';
import { mountShell } from '/app/shell.js';
import { pageTour } from '/app/tours.js';

const app = $('#app');
let ready = false;
let warn = ''; // предупреждение о настройке сервера — над каждым разделом кабинета

// у менеджера свой адрес /manager/ (24.11, Кирилл: «какого менеджер сидит по адресу /teacher/?»); код страниц общий
const AT_MANAGER = location.pathname.startsWith('/manager');

function renderLogin(me) {
  $('#hdr').classList.add('hidden');
  if (AT_MANAGER) return renderLoginManager(me);
  app.innerHTML = `<div class="login-page" style="grid-template-rows:minmax(0,1fr) auto">
    <main class="join-hero">
      <section>
        <span class="eyebrow">Для преподавателя</span>
        <h1 class="display">Кабинет<br><span class="accent">MetaLabs.</span></h1>
        <p class="lead" style="margin-top:20px">Уроки, группы и тесты: ссылка урока для каждой группы, результаты в реальном времени, журнал и отчёты.</p>
        <div class="hero-kicker"><span>УРОК → ТЕСТ → РАЗБОР</span></div>
      </section>
      <form class="paper" id="loginForm">
        <div class="tiny"><span>ВХОД</span><span>ТОЛЬКО ДЛЯ ПРЕПОДАВАТЕЛЯ</span></div>
        <h2>Введите пароль</h2>
        <p class="sub">Пароль преподавателя MetaLabs. Вход действует 12 часов на этом устройстве.</p>
        ${me.defaultPassword && !me.deployed ? '<div class="error" style="background:#fdf1d8;color:#6d4a10;margin-bottom:12px">Локальный режим: пароль по умолчанию <b>teacher</b>.</div>' : ''}
        <label class="field"><span>Логин</span><input class="input" id="login" autocomplete="username" autocapitalize="none" placeholder="владелец — пусто"></label>
        <label class="field"><span>Пароль</span><input class="input" type="password" id="pw" autocomplete="current-password" required></label>
        <div class="error hidden" id="err" style="margin-top:12px"></div>
        <button class="action big" style="margin-top:18px">Войти</button>
        <p style="margin-top:14px;text-align:center;font-size:13px"><a href="/" style="color:var(--pa-text)">Курс</a> · <a href="/quiz/" style="color:var(--pa-text)">тесты уроков</a> · <a href="/exam/" style="color:var(--pa-text)">итоговый тест</a></p>
      </form>
    </main><footer class="site-footer">${credit()}</footer></div>`;
  $('#login').focus();
  $('#loginForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!$('#pw').value.trim()) { $('#err').textContent = 'Введите пароль.'; $('#err').classList.remove('hidden'); $('#pw').focus(); return; }
    try {
      await api('/api/teacher/login', { method: 'POST', body: { login: $('#login').value.trim(), password: $('#pw').value } });
      start();
    } catch (ex) { $('#err').textContent = ex.message; $('#err').classList.remove('hidden'); }
  };
}

function renderLoginManager() {
  app.innerHTML = `<div class="login-page" style="grid-template-rows:minmax(0,1fr) auto">
    <main class="join-hero">
      <section>
        <span class="eyebrow">Для менеджера</span>
        <h1 class="display">Кабинет<br><span class="accent">менеджера.</span></h1>
        <p class="lead" style="margin-top:20px">Пробные уроки и ученики: записать на урок, кто пришёл, данные любого ученика.</p>
      </section>
      <form class="paper" id="loginForm">
        <div class="tiny"><span>ВХОД</span><span>ДЛЯ МЕНЕДЖЕРА</span></div>
        <h2>Вход</h2>
        <p class="sub">Логин и пароль выдаёт руководитель. Вход действует 12 часов на этом устройстве.</p>
        <label class="field"><span>Логин</span><input class="input" id="login" autocomplete="username" autocapitalize="none" required></label>
        <label class="field"><span>Пароль</span><input class="input" type="password" id="pw" autocomplete="current-password" required></label>
        <div class="error hidden" id="err" style="margin-top:12px"></div>
        <button class="action big" style="margin-top:18px">Войти</button>
      </form>
    </main><footer class="site-footer">${credit()}</footer></div>`;
  $('#login').focus();
  $('#loginForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!$('#login').value.trim() || !$('#pw').value.trim()) { $('#err').textContent = 'Введите логин и пароль.'; $('#err').classList.remove('hidden'); return; }
    try {
      await api('/api/teacher/login', { method: 'POST', body: { login: $('#login').value.trim(), password: $('#pw').value } });
      start();
    } catch (ex) { $('#err').textContent = ex.message; $('#err').classList.remove('hidden'); }
  };
}

// какой раздел шапки подсвечивать
const NAV = { '': 'home', trials: 'trials', program: 'program', l: 'program', lessons: 'program', groups: 'groups', students: 'students', exams: 'exams', bank: 'program', admin: 'admin', staff: 'staff' };
const toHome = () => location.replace('#/');

// смена раздела (21.11): меню и верхняя панель остаются; старое содержимое — пока новое не готово (без «Загрузка…»),
// дольше 0,3 с — тонкая полоска сверху; новое содержимое проявляется (без анимации — при «Уменьшить движение»)
let seq = 0, shown = '';
async function route() {
  const my = ++seq;
  document.body.classList.add('routing');
  try { await routeInner(); } finally {
    if (my === seq) {
      document.body.classList.remove('routing');
      // проявление — только при смене страницы (раздел и объект), не при смене вкладки внутри неё
      const key = (location.hash || '#/').split('?')[0];
      if (key !== shown) { app.querySelector('main')?.classList.add('page-in'); shown = key; }
    }
  }
}

async function routeInner() {
  exams.stop();
  lessonPage.stop();
  app.onclick = null; app.onsubmit = null; // обработчики прошлой страницы не должны срабатывать на новой
  const [path, qs = ''] = (location.hash || '#/').slice(2).split('?');
  const [section, ...rest] = path.split('/').filter(Boolean);
  const query = new URLSearchParams(qs);
  // старые адреса
  if (section === 'bank' && rest[0] !== 'exam') return rest[1] && rest[2] ? location.replace('#/l/' + rest[1] + '/' + rest[2]) : toHome();
  const nav = section === 'l' && query.get('g') ? 'groups' : NAV[section || '']; // урок группы — раздел «Группы»
  $$('[data-nav]').forEach((a) => (a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  // название вкладки браузера — раздел (страница может уточнить: «Сегодня», «Программа курса»)
  document.title = (({ trials: 'Пробные', home: 'Сегодня', groups: 'Группы', students: 'Ученики', exams: 'Тесты', staff: 'Сотрудники', program: 'Программа курса', admin: 'База' })[nav] || 'Кабинет') + ' · MetaLabs';
  try {
    // менеджер (23.11, 24.11): «Сегодня» (главная), «Пробные» и «Ученики» (поиск и карточка без журнала)
    if (window.MLU?.role === 'manager') {
      if (!section) await mgr.renderToday();
      else if (section === 'students') await (rest[0] ? mgr.renderCard(rest[0]) : mgr.renderPeople(query));
      else if (section === 'trials') await mgr.renderTrials(query);
      else return toHome();
    }
    else if (!section) await home.renderToday(app);
    else if (section === 'trials') await mgr.renderTrials(query);
    else if (section === 'program') await (rest[0] === 'tree' ? tree.render(app, query) : rest[0] === 'l' ? course.renderLesson(app, rest.slice(1)) : rest[0] === 'review' ? course.renderReview(app, rest.slice(1)) : course.renderProgram(app));
    else if (section === 'l') await lessonPage.route(rest, query);
    else if (section === 'lessons') await lessons.route(rest);
    else if (section === 'groups') await groups.route(rest, query);
    else if (section === 'students') await (rest[0] ? groups.renderStudent(rest[0]) : people.renderStudents(query)); // все ученики / карточка
    else if (section === 'exams') await exams.route(rest);
    else if (section === 'bank') await exams.renderBank(rest[1]);
    else if (section === 'admin') await admin.render();
    else if (section === 'staff') await staffPage.render();
    else return toHome();
    if (warn) app.querySelector('main')?.insertAdjacentHTML('afterbegin', warn);
    pageTour(section, rest); // «что здесь и зачем»: при первом открытии страницы — сами, потом — кнопкой «?»
    if (!rest.length) window.scrollTo(0, 0);
  } catch (e) {
    if (e.status === 401) return start();
    app.innerHTML = `<main class="t-main"><div class="callout red">${esc(e.message)}</div><p style="margin-top:14px"><a class="action secondary" href="#/program">К урокам</a></p></main>`;
  }
}

async function start() {
  const me = await api('/api/teacher/me');
  if (!me.teacher) return renderLogin(me);
  // менеджер — только на /manager/, остальные — на /teacher/ (старые ссылки и закладки ведут куда надо)
  const home = me.user?.role === 'manager' ? '/manager/' : '/teacher/';
  if (location.pathname !== home) return location.replace(home + location.search + location.hash);
  warn = me.derivedSecret && me.deployed
    ? '<div class="callout orange" style="margin-bottom:16px">На сервере не задан <b>SESSION_SECRET</b> — вход работает, но ключ входа выводится из пароля. Добавьте в Vercel переменную <code>SESSION_SECRET</code> (случайная строка от 32 символов) и сделайте новую выкладку.</div>'
    : '';
  $('#hdr').classList.remove('hidden');
  if (!ready) {
    window.MLU = me.user; // кто вошёл: роль решает, что видно (docs/TZ.md §1)
    mountShell($('#hdr'), '', { role: me.user?.role });
    window.addEventListener('hashchange', route);
    ready = true;
  }
  route();
}

// вход истёк (запрос кабинета → 401, web/app/core.js): один раз заново спросить сервер → экран входа; после входа — та же страница
let relogin = null;
addEventListener('teacher-auth-lost', () => { relogin ||= start().finally(() => { relogin = null; }); });

start();
