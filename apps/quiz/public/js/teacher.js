// Кабинет преподавателя: результаты по урокам, попытки каждого ученика, сводная таблица, вопросы.
import { $, $$, api, esc, rich, codeBlock, toast, confirmDialog, pctClass, store } from './common.js';

const app = $('#app');
let lessons = [];
let refresh = null;
const open = new Set(); // раскрытые строки учеников — переживают автообновление

const TRACKS = { html: 'HTML/CSS', js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS' };
const cell = (v) => (v === null || v === undefined ? '<span class="muted">—</span>' : `<span class="pc ${pctClass(v)}">${v}%</span>`);
const when = (ms) => {
  const d = new Date(ms);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};
const short = (title) => title.replace(/^(\S+ #\d+)\..*$/, '$1');
const studentLink = (id) => location.origin + '/quiz/?lesson=' + id;

// ───────── Период: сегодня / всё время
let period = store.get('mlq_period') || 'all';
const since = () => (period === 'today' ? new Date(new Date().setHours(0, 0, 0, 0)).getTime() : 0);
const q = () => (since() ? '?since=' + since() : '');
function paintPeriod() { $$('#period [data-p]').forEach((b) => b.classList.toggle('on', b.dataset.p === period)); }
$$('#period [data-p]').forEach((b) => b.addEventListener('click', () => { period = b.dataset.p; store.set('mlq_period', period); paintPeriod(); route(); }));

function lessonOptions(selected) {
  const byTrack = {};
  for (const l of lessons) (byTrack[l.track] ||= []).push(l);
  return Object.entries(byTrack).map(([t, ls]) => `<optgroup label="${esc(TRACKS[t] || t)}">${ls.map((l) => `<option value="${l.id}" ${l.id === selected ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}</optgroup>`).join('');
}

// ───────── Вход
async function start() {
  const me = await api('/quiz/api/teacher/me');
  if (!me.teacher) return renderLogin(me);
  $('#hdr').classList.remove('hidden');
  paintPeriod();
  lessons = await api('/quiz/api/teacher/lessons');
  window.addEventListener('hashchange', () => { open.clear(); route(); });
  route();
}

function renderLogin(me) {
  app.innerHTML = `<div class="tq-login"><form class="paper" id="login">
    <div class="tiny"><span>КАБИНЕТ</span><span>ПРЕПОДАВАТЕЛЬ</span></div>
    <h2>Тесты уроков</h2>
    <label class="field" style="margin-top:16px"><span>Пароль</span><input class="input" type="password" id="pw" autocomplete="current-password" required></label>
    ${me.defaultPassword && !me.deployed ? '<p class="sub" style="margin-top:10px">Локально пароль по умолчанию: <b>teacher</b></p>' : ''}
    <div class="error hidden" id="lerr" style="margin-top:12px"></div>
    <button class="action big" style="margin-top:16px">Войти</button>
  </form></div>`;
  $('#pw').focus();
  $('#login').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/quiz/api/teacher/login', { method: 'POST', body: { password: $('#pw').value } });
      location.reload();
    } catch (err) {
      $('#lerr').textContent = err.message;
      $('#lerr').classList.remove('hidden');
    }
  };
}

$('#logout').onclick = async () => { await api('/quiz/api/teacher/logout', { method: 'POST' }); location.reload(); };

function route() {
  clearInterval(refresh);
  const parts = (location.hash || '#/').slice(1).split('/').filter(Boolean);
  const [page] = parts;
  $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === (page === 'l' || page === 'a' || !page ? 'home' : page)));
  if (page === 'l' && parts[2]) return renderLesson(parts[1] + '/' + parts[2]);
  if (page === 'a' && parts[1]) return renderAttempt(parts[1]);
  if (page === 'students') return renderStudents();
  if (page === 'bank') return renderBank(parts[1] && parts[2] ? parts[1] + '/' + parts[2] : '');
  return renderHome();
}

const fail = (e) => { app.innerHTML = `<main class="tq-page"><p class="error">${esc(e.message)}</p></main>`; };
const bindRows = () => $$('tr[data-href]').forEach((tr) => tr.addEventListener('click', (e) => { if (!e.target.closest('a,button')) location.hash = tr.dataset.href; }));

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Ссылка скопирована'); } catch { prompt('Скопируйте ссылку:', text); }
}

function showProjector(lessonId) {
  const l = lessons.find((x) => x.id === lessonId);
  const wrap = document.createElement('div');
  wrap.className = 'tq-projector';
  wrap.innerHTML = `<div><span class="eyebrow">${esc(l?.title || '')}</span>
    <p class="tq-site">Откройте в телефоне или ноутбуке:</p>
    <div class="tq-url">${esc(location.host + '/quiz')}</div>
    <p class="tq-site">выберите урок <b>${esc(l ? short(l.title) : '')}</b> и напишите фамилию и имя</p>
    <button class="action secondary" id="pjClose" style="margin-top:28px">Закрыть (Esc)</button></div>`;
  document.body.append(wrap);
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  $('#pjClose').onclick = close;
}

// ───────── Главная: какие уроки проходили
async function renderHome() {
  let rows;
  try { rows = await api('/quiz/api/teacher/overview' + q()); } catch (e) { return fail(e); }
  const pick = store.get('mlq_pick') || rows[0]?.lessonId || lessons[0]?.id;
  app.innerHTML = `<main class="tq-page">
    <section class="card tq-give">
      <span class="eyebrow">Дать тест ученикам</span>
      <div class="tq-give-row">
        <select class="input" id="gl">${lessonOptions(pick)}</select>
        <button class="action secondary" id="gcopy">Скопировать ссылку</button>
        <button class="action" id="gpj">Показать на экране</button>
        <a class="action ghost" id="gopen" href="#">Результаты урока →</a>
      </div>
      <p class="note" style="margin-top:10px">Ученики открывают <b>${esc(location.host + '/quiz')}</b>, выбирают урок и пишут фамилию и имя. По ссылке урок выбран сразу: <span class="mono small" id="glink"></span></p>
    </section>
    <section>
      <div class="section-head"><h2>${period === 'today' ? 'Сегодня' : 'Все уроки с результатами'}</h2></div>
      ${rows.length ? `<div class="table-wrap"><table class="t tq-table"><thead><tr><th>Урок</th><th>Учеников</th><th>Попыток</th><th>Сейчас проходят</th><th>Средний (лучшая попытка)</th><th>Последняя</th></tr></thead><tbody>
        ${rows.map((r) => `<tr data-href="#/l/${r.lessonId}"><td><b>${esc(r.title)}</b></td><td>${r.students}</td><td>${r.attempts}</td><td>${r.active ? `<span class="pill lime">● ${r.active}</span>` : '—'}</td><td>${cell(r.avgBest)}</td><td class="mono small">${when(r.last)}</td></tr>`).join('')}
      </tbody></table></div>` : `<p class="note">${period === 'today' ? 'Сегодня тест ещё никто не проходил.' : 'Пока никто не проходил тесты.'}</p>`}
    </section>
  </main>`;
  bindRows();
  const sync = () => {
    store.set('mlq_pick', $('#gl').value);
    $('#glink').textContent = studentLink($('#gl').value);
    $('#gopen').href = '#/l/' + $('#gl').value;
  };
  $('#gl').onchange = sync;
  sync();
  $('#gcopy').onclick = () => copy(studentLink($('#gl').value));
  $('#gpj').onclick = () => showProjector($('#gl').value);
  refresh = setInterval(() => { if (!document.querySelector('.overlay, .tq-projector') && document.activeElement?.id !== 'gl') renderHome(); }, 8000);
}

// ───────── Урок: ученики, их попытки, трудные вопросы
async function renderLesson(id) {
  let d;
  try { d = await api('/quiz/api/teacher/results/' + id + q()); } catch (e) { return fail(e); }
  const active = d.students.filter((s) => s.active);
  const scroll = scrollY;
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head">
      <div><a class="text-btn" href="#/">← Все уроки</a><h1 class="title" style="font-size:34px;margin-top:12px">${esc(d.lesson.title)}</h1></div>
      <div class="actions">
        <button class="action secondary" id="copy">Ссылка для учеников</button>
        <button class="action secondary" id="pj">На экран</button>
        <a class="action ghost" href="/quiz/api/teacher/results/${id}/csv${q()}">CSV</a>
      </div>
    </section>
    <section class="kpis">
      <div class="kpi"><b>${d.students.length}</b><span>учеников</span></div>
      <div class="kpi"><b>${d.attempts}</b><span>попыток</span></div>
      <div class="kpi"><b>${active.length}</b><span>проходят сейчас</span></div>
      <div class="kpi"><b>${d.avgFirst ?? '—'}${d.avgFirst !== null ? '%' : ''}</b><span>средний с первой попытки</span></div>
      <div class="kpi"><b>${d.avgBest ?? '—'}${d.avgBest !== null ? '%' : ''}</b><span>средний лучший</span></div>
    </section>

    <section class="card">
      <h3>Ученики <span class="muted small" style="font-weight:400">— нажмите на строку, чтобы увидеть все попытки</span></h3>
      ${d.students.length ? `<div class="table-wrap"><table class="t tq-table tq-students"><thead><tr><th>Ученик</th><th>Попыток</th><th>Первая</th><th>Последняя</th><th>Лучшая</th><th>Ошибки в последней</th><th>Когда</th></tr></thead><tbody>
        ${d.students.map((s) => `<tr class="tq-st${open.has(s.key) ? ' open' : ''}" data-key="${esc(s.key)}">
          <td><span class="tq-caret">▸</span> <b>${esc(s.name)}</b>${s.active ? ` <span class="pill lime">проходит · ${s.active.answered}/${s.active.total}</span>` : ''}</td>
          <td>${s.tries}</td><td>${cell(s.first)}</td><td>${cell(s.last)}</td><td>${cell(s.best)}</td>
          <td class="small">${s.tries ? (s.weak.map(esc).join(', ') || '<span class="tq-green">всё верно</span>') : ''}</td>
          <td class="mono small">${when(s.lastAt)}</td></tr>
          <tr class="tq-tries${open.has(s.key) ? '' : ' hidden'}" data-for="${esc(s.key)}"><td colspan="7"><div class="tq-trylist">
            ${s.attempts.map((a, i) => `<div class="tq-try"><span class="mono small">Попытка ${i + 1} · ${when(a.createdAt)}</span>
              ${a.status === 'done' ? cell(a.percent) : `<span class="pill lime">проходит · ${a.answered}/${a.total}</span>`}
              ${a.status === 'done' ? `<a class="text-btn" href="#/a/${a.id}">Ответы →</a>` : '<span></span>'}
              <button class="text-btn tq-del" data-del="${a.id}" title="Удалить попытку">Удалить</button></div>`).join('')}
          </div></td></tr>`).join('')}
      </tbody></table></div>` : `<p class="note">${period === 'today' ? 'Сегодня этот тест ещё никто не проходил.' : 'Этот тест ещё никто не проходил.'} Дайте ученикам ссылку: <span class="mono small">${esc(studentLink(id))}</span></p>`}
    </section>

    <section class="card">
      <h3>Вопросы <span class="muted small" style="font-weight:400">— по первой попытке каждого ученика: что было непонятно после урока</span></h3>
      ${d.questions.map((qq, n) => {
        const p = qq.n ? Math.round((qq.right / qq.n) * 100) : null;
        return `<article class="tq-q">
          <div class="tq-qhead"><span class="mono small">${n + 1}</span><h4>${rich(qq.text)}</h4>${cell(p)}${qq.n ? `<span class="muted small">${qq.right} из ${qq.n}</span>` : ''}${qq.slide && d.lesson.url ? `<a class="text-btn" href="${esc(d.lesson.url)}#${qq.slide}" target="_blank" rel="noopener">слайд ${qq.slide}</a>` : ''}</div>
          ${qq.code ? codeBlock(qq.code) : ''}
          <div class="tq-opts">${qq.options.map((o, i) => {
            const share = qq.n ? Math.round((qq.picks[i] / qq.n) * 100) : 0;
            return `<div class="tq-opt${qq.correct.includes(i) ? ' right' : ''}"><span>${qq.correct.includes(i) ? '✓' : ''}</span><span>${rich(o)}</span><div class="tq-bar sm"><i style="width:${share}%"></i></div><b>${qq.picks[i]}</b></div>`;
          }).join('')}</div>
        </article>`;
      }).join('')}
    </section>
  </main>`;
  scrollTo(0, scroll);

  $('#copy').onclick = () => copy(studentLink(id));
  $('#pj').onclick = () => showProjector(id);
  $$('.tq-st').forEach((tr) => tr.addEventListener('click', () => {
    const key = tr.dataset.key;
    if (open.has(key)) open.delete(key); else open.add(key);
    tr.classList.toggle('open');
    $(`.tq-tries[data-for="${CSS.escape(key)}"]`).classList.toggle('hidden');
  }));
  $$('[data-del]').forEach((b) => b.addEventListener('click', async () => {
    if (!(await confirmDialog({ title: 'Удалить попытку?', text: '<p class="note">Например, если ученик ошибся в имени или это была проверка. Вернуть нельзя.</p>', ok: 'Удалить', danger: true }))) return;
    await api('/quiz/api/teacher/attempts/' + b.dataset.del, { method: 'DELETE' });
    renderLesson(id);
  }));
  refresh = setInterval(() => { if (!document.querySelector('.overlay, .tq-projector')) renderLesson(id); }, 6000);
}

// ───────── Одна попытка: что ученик ответил
async function renderAttempt(attemptId) {
  let a;
  try { a = await api('/quiz/api/teacher/attempts/' + attemptId); } catch (e) { return fail(e); }
  const back = `<a class="text-btn" href="#/l/${a.lessonId}">← ${esc(short(a.title))}: все ученики</a>`;
  if (!a.review) {
    app.innerHTML = `<main class="tq-page"><div>${back}</div><h1 class="title" style="font-size:30px">${esc(a.name)}</h1><p class="note">Ещё проходит: отвечено ${a.answered} из ${a.total}.</p></main>`;
    return;
  }
  const r = a.review;
  app.innerHTML = `<main class="tq-page" style="max-width:900px">
    <div>${back}</div>
    <section class="tq-head"><div><span class="eyebrow">${esc(a.title)} · ${when(a.finishedAt || a.createdAt)}</span><h1 class="title" style="font-size:34px">${esc(a.name)}</h1></div>
      <div class="qz-big"><b class="${pctClass(r.percent)}-text">${r.percent}%</b><span>${r.right} из ${r.total}</span></div></section>
    <section class="qz-ritems">${r.items.map((it, n) => `<article class="qz-ritem ${it.ok ? 'good' : 'bad'}">
      <div class="qz-rhead"><span>Вопрос ${n + 1}</span><span class="qz-tag ${it.ok ? 'good' : 'bad'}">${it.ok ? 'Верно' : it.chosen.length ? 'Неверно' : 'Без ответа'}</span><span class="muted small">${esc(it.skill)}</span></div>
      <h3>${rich(it.text)}</h3>
      ${it.code ? codeBlock(it.code) : ''}
      <div class="qz-ropts">${it.options.map((o, i) => {
        const right = it.correct.includes(i), chosen = it.chosen.includes(i);
        return `<div class="qz-ropt${right ? ' right' : ''}${chosen && !right ? ' wrong' : ''}"><span>${right ? '✓' : chosen ? '✗' : ''}</span><span>${rich(o)}</span>${chosen ? '<em>ответ ученика</em>' : ''}</div>`;
      }).join('')}</div>
    </article>`).join('')}</section>
  </main>`;
  scrollTo(0, 0);
}

// ───────── Ученики × уроки
async function renderStudents() {
  let t;
  try { t = await api('/quiz/api/teacher/students' + q()); } catch (e) { return fail(e); }
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head">
      <div><span class="eyebrow">${period === 'today' ? 'Сегодня' : 'Всё время'}</span><h1 class="title" style="font-size:34px">Кто насколько усвоил</h1></div>
      <div class="actions"><input class="input" id="find" placeholder="Поиск по фамилии" style="min-width:220px"><a class="action secondary" href="/quiz/api/teacher/students/csv${q()}">Скачать CSV</a></div>
    </section>
    ${t.rows.length ? `<div class="table-wrap"><table class="t tq-table tq-journal"><thead><tr><th>Ученик</th>${t.columns.map((c) => `<th><a href="#/l/${c.id}" title="${esc(c.title)}">${esc(short(c.title))}</a></th>`).join('')}<th>Среднее</th></tr></thead><tbody>
      ${t.rows.map((r) => `<tr data-name="${esc(r.name.toLowerCase())}"><td><b>${esc(r.name)}</b></td>
        ${t.columns.map((c) => { const v = r.cells[c.id]; return `<td class="tq-cell ${v ? pctClass(v.best) : 'none'}">${v ? v.best + (v.tries > 1 ? `<sup title="попыток">×${v.tries}</sup>` : '') : '—'}</td>`; }).join('')}
        <td>${cell(r.avg)}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="note" style="margin-top:12px">В клетке — лучший результат по уроку, ×N — сколько раз проходил. Зелёный — 80% и выше, жёлтый — 60–79%, красный — ниже 60%. Нажмите на урок, чтобы увидеть попытки.</p>` : '<p class="note">Пока нет результатов.</p>'}
  </main>`;
  $('#find')?.addEventListener('input', (e) => {
    const v = e.target.value.trim().toLowerCase();
    $$('tr[data-name]').forEach((tr) => tr.classList.toggle('hidden', !!v && !tr.dataset.name.includes(v)));
  });
}

// ───────── Вопросы урока с ответами
async function renderBank(lessonId) {
  lessonId ||= store.get('mlq_pick') || lessons[0]?.id;
  if (!lessonId) { app.innerHTML = '<main class="tq-page"><p class="note">Банк вопросов пуст.</p></main>'; return; }
  let b;
  try { b = await api('/quiz/api/teacher/bank/' + lessonId); } catch (e) { return fail(e); }
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head"><div><span class="eyebrow">Вопросы с ответами</span><h1 class="title" style="font-size:34px">${esc(b.title)}</h1></div>
      <select class="input" id="bl" style="min-width:320px">${lessonOptions(lessonId)}</select></section>
    ${b.questions.map((qq, n) => `<article class="card tq-q">
      <div class="tq-qhead"><span class="mono small">${n + 1}</span><h4>${rich(qq.text)}</h4><span class="pill purple">${esc(qq.skill)}</span>${qq.slideUrl ? `<a class="text-btn" href="${esc(qq.slideUrl)}" target="_blank" rel="noopener">слайд ${qq.slide}</a>` : ''}</div>
      ${qq.code ? codeBlock(qq.code) : ''}
      <div class="tq-opts">${qq.options.map((o, i) => `<div class="tq-opt${qq.correct.includes(i) ? ' right' : ''}"><span>${qq.correct.includes(i) ? '✓' : ''}</span><span>${rich(o)}</span></div>`).join('')}</div>
      ${qq.explain ? `<p class="qz-explain">${rich(qq.explain)}</p>` : ''}
    </article>`).join('')}
  </main>`;
  $('#bl').onchange = () => { location.hash = '#/bank/' + $('#bl').value; };
}

start();
