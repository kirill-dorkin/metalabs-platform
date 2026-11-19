// Кабинет преподавателя — один вход и одна шапка на все разделы:
//   #/l/<трек>/<NN>  страница урока: ссылка группы, CRM, «возврат», результаты теста, вопросы
//   #/groups         группы: список учеников и журнал          #/exams   итоговые тесты блоков
//   #/bank/exam/<b>  вопросы итогового теста                     #/admin   база: копии и перенос
//   #/schedule       неделя занятий всех групп                    #/students  все ученики (#/students/<id> — карточка)
// «Сегодня» и «Программа курса» — главная сайта (/ и /?view=program). Старые адреса (#/lessons, #/bank/lessons) ведут на новые.
import { $, $$, api, esc, credit } from '/app/core.js';
import * as lessons from './lessons.js';
import * as lessonPage from './lesson.js';
import * as groups from './groups.js';
import * as exams from './exams.js';
import * as admin from './admin.js';
import * as people from './people.js';
import { mountShell } from '/app/shell.js';
import { pageTour } from '/app/tours.js';

const app = $('#app');
let ready = false;
let warn = ''; // предупреждение о настройке сервера — над каждым разделом кабинета

function renderLogin(me) {
  $('#hdr').classList.add('hidden');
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
        <label class="field"><span>Пароль</span><input class="input" type="password" id="pw" autocomplete="current-password" required></label>
        <div class="error hidden" id="err" style="margin-top:12px"></div>
        <button class="action big" style="margin-top:18px">Войти ↗</button>
        <p style="margin-top:14px;text-align:center;font-size:13px"><a href="/" style="color:#4e5c3d">Курс</a> · <a href="/quiz/" style="color:#4e5c3d">тесты уроков</a> · <a href="/exam/" style="color:#4e5c3d">итоговый тест</a></p>
      </form>
    </main><footer class="site-footer">${credit()}</footer></div>`;
  $('#pw').focus();
  $('#loginForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!$('#pw').value.trim()) { $('#err').textContent = 'Введите пароль.'; $('#err').classList.remove('hidden'); $('#pw').focus(); return; }
    try {
      await api('/api/teacher/login', { method: 'POST', body: { password: $('#pw').value } });
      start();
    } catch (ex) { $('#err').textContent = ex.message; $('#err').classList.remove('hidden'); }
  };
}

// какой раздел шапки подсвечивать
const NAV = { l: 'program', lessons: 'program', groups: 'groups', students: 'students', schedule: 'schedule', exams: 'program', bank: 'program', admin: 'admin' };
const toHome = () => location.replace('/');

async function route() {
  exams.stop();
  lessonPage.stop();
  app.onclick = null; app.onsubmit = null; // обработчики прошлой страницы не должны срабатывать на новой
  const [path, qs = ''] = (location.hash || '#/').slice(2).split('?');
  const [section, ...rest] = path.split('/').filter(Boolean);
  const query = new URLSearchParams(qs);
  // старые адреса
  if (!section) return toHome();
  if (section === 'bank' && rest[0] !== 'exam') return rest[1] && rest[2] ? location.replace('#/l/' + rest[1] + '/' + rest[2]) : toHome();
  const nav = section === 'l' && query.get('g') ? 'groups' : NAV[section]; // урок группы — раздел «Группы»
  $$('[data-nav]').forEach((a) => (a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  try {
    if (section === 'l') await lessonPage.route(rest, query);
    else if (section === 'lessons') await lessons.route(rest);
    else if (section === 'groups') await groups.route(rest, query);
    else if (section === 'students') await (rest[0] ? groups.renderStudent(rest[0]) : people.renderStudents(query)); // все ученики / карточка
    else if (section === 'schedule') await people.renderSchedule(query);
    else if (section === 'exams') await exams.route(rest);
    else if (section === 'bank') await exams.renderBank(rest[1]);
    else if (section === 'admin') await admin.render();
    else return toHome();
    if (warn) app.querySelector('main')?.insertAdjacentHTML('afterbegin', warn);
    pageTour(section, rest); // «что здесь и зачем»: при первом открытии страницы — сами, потом — кнопкой «?»
    if (!rest.length) window.scrollTo(0, 0);
  } catch (e) {
    if (e.status === 401) return start();
    app.innerHTML = `<main class="t-main"><div class="callout red">${esc(e.message)}</div><p style="margin-top:14px"><a class="action secondary" href="/">К урокам</a></p></main>`;
  }
}

async function start() {
  const me = await api('/api/teacher/me');
  if (!me.teacher) return renderLogin(me);
  warn = me.derivedSecret && me.deployed
    ? '<div class="callout orange" style="margin-bottom:16px">На сервере не задан <b>SESSION_SECRET</b> — вход работает, но ключ входа выводится из пароля. Добавьте в Vercel переменную <code>SESSION_SECRET</code> (случайная строка от 32 символов) и сделайте новую выкладку.</div>'
    : '';
  // вошли без адреса раздела — на карту курса
  if (!location.hash || location.hash === '#' || location.hash === '#/') return toHome();
  $('#hdr').classList.remove('hidden');
  if (!ready) {
    mountShell($('#hdr'), '');
    window.addEventListener('hashchange', route);
    ready = true;
  }
  route();
}

start();
