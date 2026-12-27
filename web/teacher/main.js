// Кабинет преподавателя — один вход и одна шапка на все разделы:
//   #/l/<трек>/<NN>  страница урока: урок для группы, «возврат», результаты теста, вопросы
//   #/groups         группы: список учеников и журнал          #/exams   итоговые тесты блоков
//   #/bank/exam/<b>  вопросы итогового теста                     #/admin   база: копии и перенос
//   #/students  все ученики (#/students/<id> — карточка)
//   #/trials  «Пробный урок» (28.11, trial.js): провести по презентации ml-free, «О себе» на слайде знакомства, кто пришёл; у менеджера — только кто пришёл
//   #/program, #/program/l/<трек>/<NN>  «Программа курса» блоками и урок с навыками (course.js, 26.11)
//   #/program/tree  «Дерево навыков» (tree.js): раздел → урок → навык, на чём навык стоит и что открывает
//   #/  «Сегодня»       #/program  «Программа курса» (home.js; с 21.11 — разделы кабинета: меню и верхняя панель не перезагружаются)
// Старые адреса (/ и /?view=program у преподавателя, #/lessons, #/bank/lessons) ведут на новые; #/schedule (вкладка «Расписание» убрана 21.11) — на «Сегодня».
import { $, $$, api, esc, toast, cleanUrls, here, newPage } from '/app/core.js';
import * as lessons from './lessons.js';
import * as lessonPage from './lesson.js';
import * as groups from './groups.js';
import * as exams from './exams.js';
import * as admin from './admin.js';
import * as staffPage from './staff.js';
import * as home from './home.js';
import * as tree from './tree.js';
import * as course from './course.js';
import * as mgr from './manager.js';
import * as trial from './trial.js';
import * as work from './work.js';
import * as clientsPage from './clients.js';
import { mountShell } from '/app/shell.js';
import { pageTour } from '/app/tours.js';

const app = $('#app');
let ready = false;
let warn = ''; // предупреждение о настройке сервера — над каждым разделом кабинета

// у менеджера свой адрес /manager/ (24.11, Кирилл: «какого менеджер сидит по адресу /teacher/?»); код страниц общий, вход — общий экран /me/

// Входа на этой странице нет (27.11, Кирилл: «отдельная страница входа для преподавателя не нужна»): один экран входа /me/ для всех —
// ученик по коду, сотрудник логином и паролем в той же карточке; после входа — обратно сюда, на тот же раздел
function renderLogin() {
  $('#hdr').classList.add('hidden');
  location.replace('/me/?staff=1&next=' + encodeURIComponent(location.pathname + location.search + location.hash));
}

// какой раздел шапки подсвечивать
const NAV = { '': 'home', support: 'home', work: 'work', trials: 'trials', program: 'program', l: 'program', lessons: 'program', groups: 'groups', students: 'students', exams: 'exams', bank: 'program', admin: 'admin', staff: 'staff', pay: 'pay', subs: 'subs', reviews: 'reviews' };
const toHome = () => location.replace('#/');

// смена раздела (21.11): меню и верхняя панель остаются; старое содержимое — пока новое не готово (без «Загрузка…»),
// дольше 0,3 с — тонкая полоска сверху; новое содержимое проявляется (без анимации — при «Уменьшить движение»)
let seq = 0, shown = '';
async function route() {
  const my = ++seq;
  newPage(); // ответы, которых ждала прошлая страница, эту не перерисуют (web/app/core.js)
  document.body.classList.add('routing');
  try { await routeInner(); } finally {
    if (my === seq) {
      document.body.classList.remove('routing');
      // проявление — только при смене страницы (раздел и объект), не при смене вкладки внутри неё
      const key = location.pathname;
      if (key !== shown) { app.querySelector('main')?.classList.add('page-in'); shown = key; }
    }
  }
}

async function routeInner() {
  const my = seq;
  exams.stop();
  lessonPage.stop();
  app.onclick = null; app.onsubmit = null; // обработчики прошлой страницы не должны срабатывать на новой
  const path = here(), qs = location.search.slice(1); // раздел в пути адреса (с 03.12, web/app/core.js cleanUrls)
  const [section, ...rest] = path.split('/').filter(Boolean);
  const query = new URLSearchParams(qs);
  // старые адреса
  if (section === 'bank' && rest[0] !== 'exam') return rest[1] && rest[2] ? location.replace('#/l/' + rest[1] + '/' + rest[2]) : toHome();
  const mgr0 = window.MLU?.role === 'manager', cl0 = location.pathname.startsWith('/clients/'); // кабинет менеджера по работе с клиентами (24.12)
  // карточка ученика у учителя, руководителя, владельца — из группы: выделены «Группы» (своего пункта «Ученики» с 08.12 нет; у менеджера есть)
  const nav = (section === 'l' && query.get('g')) || (section === 'students' && !mgr0) ? 'groups' : cl0 ? 'calls' : NAV[section || '']; // урок группы — раздел «Группы»
  $$('[data-nav]').forEach((a) => (a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  // название вкладки браузера — раздел (страница может уточнить: «Сегодня», «Программа курса»)
  document.title = (({ calls: 'С кем связаться', work: 'Вопросы', trials: 'Пробный урок', home: 'Сегодня', groups: 'Группы', students: 'Ученики', exams: 'Тесты', staff: 'Сотрудники', pay: 'Удержание', subs: 'Подмены', reviews: 'Отзывы', program: 'Программа', admin: 'База' })[nav] || 'Кабинет') + ' · MetaLabs';
  try {
    // менеджер (23.11; 28.11 записи на пробный нет — записывает CRM): «Сегодня» (главная, с 26.12), «Пробный урок» (кто пришёл), «Ученики» (поиск и карточка без журнала)
    // менеджер по работе с клиентами (24.12): один экран «С кем связаться»; руководитель и владелец тоже могут его открыть
    if (cl0) {
      if (section) return toHome();
      await clientsPage.render();
    } else if (window.MLU?.role === 'manager') {
      if (!section) await home.renderManagerToday(app); // 26.12: главная менеджера — «Сегодня», его дела из разделов
      else if (section === 'trials') await trial.render();
      else if (section === 'students') await (rest[0] ? mgr.renderCard(rest[0]) : mgr.renderPeople(query));
      else if (section === 'pay') await mgr.renderRetention();
      else if (section === 'subs') await mgr.renderSubs();
      else if (section === 'reviews') await mgr.renderReviews();
      else if (section === 'groups') await mgr.renderGroups(rest[0]);
      else return toHome();
    }
    // 23.12 (SPEC.md §7.36): роль одна — преподаватель; главная — «Сегодня» с его уроками и ссылкой на работу саппорта (#/support).
    // Только саппорт, своих уроков нет — главная сразу работа саппорта: кто требует внимания
    else if (!section) await (!window.MLU?.teachGroups?.length && window.MLU?.supportGroups?.length ? work.renderSupport(app) : home.renderToday(app));
    else if (section === 'support') await work.renderSupport(app);
    else if (section === 'work') await (rest[0] === 'q' ? work.renderQueue(app, null, rest[1]) : work.renderQueue(app, rest[0]));
    else if (section === 'trials') await trial.render();
    else if (section === 'program') await (rest[0] === 'tree' ? tree.render(app, query) : rest[0] === 'l' ? course.renderLesson(app, rest.slice(1)) : rest[0] === 'review' ? course.renderReview(app, rest.slice(1)) : course.renderProgram(app));
    else if (section === 'l') await lessonPage.route(rest, query);
    else if (section === 'lessons') await lessons.route(rest);
    else if (section === 'groups') await groups.route(rest, query);
    else if (section === 'students') { if (!rest[0]) return location.replace('#/groups'); await groups.renderStudent(rest[0]); } // карточка ученика; списка всех учеников нет с 08.12 (docs/UX.md §5з52)
    else if (section === 'exams') await exams.route(rest);
    else if (section === 'bank') await exams.renderBank(rest[1]);
    else if (section === 'admin') await admin.render();
    else if (section === 'staff') await staffPage.render();
    else if (section === 'pay' && !['teacher', 'support'].includes(window.MLU?.role)) await mgr.renderRetention(); // руководитель и владелец (сервер: учителю 403)
    else if (section === 'subs' && !['teacher', 'support'].includes(window.MLU?.role)) await mgr.renderSubs(); // подмены: руководитель и владелец тоже (сервер: учителю 403)
    else if (section === 'reviews' && !['teacher', 'support'].includes(window.MLU?.role)) await mgr.renderReviews(); // отзывы учеников (26.12): учителю 403
    else return toHome();
    if (warn) app.querySelector('main')?.insertAdjacentHTML('afterbegin', warn);
    pageTour(section, rest); // «что здесь и зачем»: только по кнопке «?» (с 02.12 сами не всплывают)
    if (!rest.length) window.scrollTo(0, 0);
  } catch (e) {
    if (my !== seq) return; // ошибка страницы, с которой уже ушли
    if (e.status === 401) return start();
    app.innerHTML = `<main class="t-main"><div class="callout red">${esc(e.message)}</div><p style="margin-top:14px"><a class="action secondary" href="#/program">К урокам</a></p></main>`;
  }
}

async function start() {
  const me = await api('/api/teacher/me');
  if (!me.teacher) return renderLogin(me);
  // менеджер — только на /manager/, остальные — на /teacher/ (старые ссылки и закладки ведут куда надо)
  const role = me.user?.role, home = role === 'manager' ? '/manager/' : role === 'client' ? '/clients/' : '/teacher/';
  const clientsOk = ['head', 'owner'].includes(role) && location.pathname.startsWith('/clients/'); // «надо связаться» в их колокольчике ведёт сюда
  if (!location.pathname.startsWith(home) && !clientsOk) return location.replace(home + (role === 'client' ? '' : location.pathname.replace(/^\/(teacher|manager|clients)\/?/, '')) + location.search + location.hash);
  warn = me.derivedSecret && me.deployed
    ? '<div class="callout orange" style="margin-bottom:16px">На сервере не задан <b>SESSION_SECRET</b> — вход работает, но ключ входа выводится из пароля. Добавьте в Vercel переменную <code>SESSION_SECRET</code> (случайная строка от 32 символов) и сделайте новую выкладку.</div>'
    : '';
  $('#hdr').classList.remove('hidden');
  if (!ready) {
    window.MLU = me.user; // кто вошёл: роль решает, что видно (docs/TZ.md §1)
    mountShell($('#hdr'), '', { role: me.user?.role, name: me.user?.name });
    cleanUrls(route); // адреса без «#»: /teacher/groups/7; старые с «#/» переписываются
    ready = true;
  }
  route();
}

// вход истёк (запрос кабинета → 401, web/app/core.js): один раз заново спросить сервер → экран входа; после входа — та же страница
let relogin = null;
addEventListener('teacher-auth-lost', () => {
  // открыто окно или набран комментарий: не уводим, иначе текст пропадёт (27.12)
  if (document.querySelector('.overlay form') || $$('textarea').some((t) => t.value !== t.defaultValue)) return toast('Вход истёк. Войдите в новой вкладке, вернитесь сюда и нажмите ещё раз: набранное останется', 15_000, { label: 'Войти', run: () => window.open('/me/?staff=1', '_blank') });
  relogin ||= start().finally(() => { relogin = null; });
});

// «Сегодня» открыто с обеда или со вчера: вернулись к вкладке — пары и кнопка «Начать урок» нынешние (27.12)
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (ready && hiddenAt && Date.now() - hiddenAt > 5 * 60_000 && !document.querySelector('.overlay') && /^\/(teacher|manager)\/?$/.test(location.pathname)) route();
});

start();
