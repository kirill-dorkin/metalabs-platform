// Кабинет преподавателя — один вход и одна шапка на все разделы:
//   #/lessons   тесты после уроков        #/students  ученики: уроки и итоговые вместе
//   #/exams     итоговые тесты блоков     #/bank      вопросы с ответами (уроки и блоки)
//   #/admin     база: копии и перенос
import { $, $$, api, esc, credit } from '/app/core.js';
import * as lessons from './lessons.js';
import * as exams from './exams.js';
import * as admin from './admin.js';
import { mountShell } from '/app/shell.js';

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
        <p class="lead" style="margin-top:20px">Тесты после уроков и итоговые тесты блоков: ссылки и коды для группы, результаты в реальном времени, отчёты.</p>
        <div class="hero-kicker"><span>УРОК → ТЕСТ → РАЗБОР</span></div>
      </section>
      <form class="paper" id="loginForm">
        <div class="tiny"><span>ВХОД</span><span>ТОЛЬКО ДЛЯ ПРЕПОДАВАТЕЛЯ</span></div>
        <h2>Введите пароль</h2>
        <p class="sub">Пароль задаётся на сервере в переменной TEACHER_PASSWORD.</p>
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

async function route() {
  lessons.stop();
  exams.stop();
  const parts = (location.hash || '#/').slice(2).split('/').filter(Boolean);
  const [section, ...rest] = parts;
  if (!section) { location.replace('#/lessons'); return; }
  $$('[data-nav]').forEach((a) => (a.dataset.nav === section ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $('#period').classList.toggle('hidden', !(section === 'lessons' || section === 'students'));
  try {
    if (section === 'lessons') await lessons.route(rest);
    else if (section === 'students') await lessons.renderStudents();
    else if (section === 'exams') await exams.route(rest);
    else if (section === 'bank') await renderBank(rest);
    else if (section === 'admin') await admin.render();
    else location.replace('#/lessons');
    if (warn) app.querySelector('main')?.insertAdjacentHTML('afterbegin', warn);
    if (!rest.length) window.scrollTo(0, 0);
  } catch (e) {
    if (e.status === 401) return start();
    app.innerHTML = `<main class="t-main"><div class="callout red">${esc(e.message)}</div><p style="margin-top:14px"><a class="action secondary" href="#/lessons">На главную</a></p></main>`;
  }
}

// #/bank/lessons/<трек>/<n> или #/bank/exam/<блок>
async function renderBank([kind, a, b]) {
  if (kind === 'exam') await exams.renderBank(a);
  else await lessons.renderBank(a && b ? `${a}/${b}` : '');
  app.querySelector('main')?.insertAdjacentHTML('afterbegin', `<nav class="seg" aria-label="Какие вопросы">
    <a href="#/bank/lessons" ${kind !== 'exam' ? 'aria-current="page"' : ''}>Тесты уроков</a><a href="#/bank/exam" ${kind === 'exam' ? 'aria-current="page"' : ''}>Итоговые тесты блоков</a></nav>`);
}

async function start() {
  const me = await api('/api/teacher/me');
  if (!me.teacher) return renderLogin(me);
  warn = me.derivedSecret && me.deployed
    ? '<div class="callout orange" style="margin-bottom:16px">На сервере не задан <b>SESSION_SECRET</b> — вход работает, но ключ входа выводится из пароля. Добавьте в Vercel переменную <code>SESSION_SECRET</code> (случайная строка от 32 символов) и сделайте новую выкладку.</div>'
    : '';
  $('#hdr').classList.remove('hidden');
  if (!ready) {
    // общая шапка сайта; справа от разделов — период для результатов
    mountShell($('#hdr'), '', { extra: '<div class="tq-period" id="period" role="group" aria-label="Период"><button data-p="today">Сегодня</button><button data-p="all">Всё время</button></div>' });
    await lessons.init();
    window.addEventListener('hashchange', route);
    ready = true;
  }
  route();
}

start();
