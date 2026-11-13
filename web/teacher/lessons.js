// Кабинет · ответы ученика в тесте урока и наборы «возврата». Всё остальное про урок — на странице урока (lesson.js).
// Адреса: #/lessons/a/<попытка>, #/lessons/r/<набор>; старые #/lessons/l/<урок> ведут на страницу урока.
import { $, api, esc, rich, codeBlock, toast, pctClass } from '/app/core.js';

const app = $('#app');
const langOf = (lessonId) => (/^(html|review)\//.test(String(lessonId)) ? undefined : 'js'); // review — смешанный набор: язык угадывается по коду
const when = (ms) => {
  const d = new Date(ms);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};
const short = (title) => title.replace(/^(\S+ #\d+)\..*$/, '$1');
const fail = (e) => { app.innerHTML = `<main class="tq-page"><p class="error">${esc(e.message)}</p></main>`; };

// parts — адрес после #/lessons/
export function route(parts) {
  const [page] = parts;
  if (page === 'l' && parts[2]) return location.replace('#/l/' + parts[1] + '/' + parts[2]);
  if (page === 'a' && parts[1]) return renderAttempt(parts[1]);
  if (page === 'r' && parts[1]) return renderReviewSet(parts[1]);
  location.replace('/');
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Ссылка скопирована'); } catch { prompt('Скопируйте ссылку:', text); }
}

// ───────── Одна попытка: что ученик ответил
async function renderAttempt(attemptId) {
  let a;
  try { a = await api('/api/teacher/lesson-attempts/' + attemptId); } catch (e) { return fail(e); }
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
      ${it.code ? codeBlock(it.code, langOf(a.lessonId)) : ''}
      <div class="qz-ropts">${it.options.map((o, i) => {
        const right = it.correct.includes(i), chosen = it.chosen.includes(i);
        return `<div class="qz-ropt${right ? ' right' : ''}${chosen && !right ? ' wrong' : ''}"><span>${right ? '✓' : chosen ? '✗' : ''}</span><span>${rich(o)}</span>${chosen ? '<em>ответ ученика</em>' : ''}</div>`;
      }).join('')}</div>
    </article>`).join('')}</section>
  </main>`;
  scrollTo(0, 0);
}

// ───────── Набор «возврата»: вопросы с ответами, показ на экране, ссылка, результаты
async function renderReviewSet(rid) {
  let r;
  try { r = await api('/api/teacher/reviews/' + rid); } catch (e) { return fail(e); }
  const link = location.origin + '/quiz/?lesson=review/' + rid;
  const statLine = (q) => (q.stat?.rate === null || q.stat?.rate === undefined
    ? '<span class="muted small">мало данных — выбран для повторения</span>'
    : `<span class="pc ${pctClass(100 - q.stat.rate)}">ошиблись ${q.stat.rate}%</span><span class="muted small">из ${q.stat.n}</span>`);
  app.innerHTML = `<main class="tq-page">
    <section class="tq-head">
      <div><a class="text-btn" href="#/l/${r.anchor}">← Урок</a><span class="eyebrow" style="margin-top:12px">${when(r.createdAt)} · ${r.questions.length} вопросов</span><h1 class="title" style="font-size:34px">${esc(r.title)}</h1></div>
      <div class="actions">
        <button class="action" id="rshow">Показать на экране</button>
        <button class="action secondary" id="rcopy">Ссылка для учеников</button>
        <a class="action ghost" href="#/l/review/${rid}">Результаты →</a>
      </div>
    </section>
    <p class="note">Два способа: показать вопросы на экране и разобрать вслух, или дать ссылку — ученики ответят с телефонов, а результаты появятся здесь же, как у теста урока. Ссылка: <span class="mono small">${esc(link)}</span></p>
    ${r.questions.map((qq, n) => `<article class="card tq-q">
      <div class="tq-qhead"><span class="mono small">${n + 1}</span><h4>${rich(qq.text)}</h4>${statLine(qq)}</div>
      <p class="note" style="margin:4px 0 0">${esc(qq.fromTitle)}${qq.slideUrl ? ` · <a class="text-btn" href="${esc(qq.slideUrl)}" target="_blank" rel="noopener">слайд ${qq.slide}</a>` : ''}</p>
      ${qq.code ? codeBlock(qq.code, langOf(qq.from)) : ''}
      <div class="tq-opts">${qq.options.map((o, i) => `<div class="tq-opt${qq.correct.includes(i) ? ' right' : ''}"><span>${qq.correct.includes(i) ? '✓' : ''}</span><span>${rich(o)}</span></div>`).join('')}</div>
      ${qq.explain ? `<p class="qz-explain">${rich(qq.explain)}</p>` : ''}
    </article>`).join('')}
  </main>`;
  $('#rcopy').onclick = () => copy(link);
  $('#rshow').onclick = () => showReviewScreen(r);
}

// Вопросы на экран по одному: сначала без ответа, по кнопке — правильный вариант и объяснение
function showReviewScreen(r) {
  let i = 0, open = false;
  const wrap = document.createElement('div');
  wrap.className = 'rv-screen';
  document.body.append(wrap);
  const paint = () => {
    const qq = r.questions[i];
    wrap.innerHTML = `<div class="rv-card">
      <div class="rv-top"><span class="eyebrow" style="margin:0">${esc(r.title)} · ${i + 1} / ${r.questions.length}</span><span class="muted small">${esc(qq.fromTitle)}</span></div>
      <h2 class="rv-q">${rich(qq.text)}</h2>
      ${qq.code ? codeBlock(qq.code, langOf(qq.from)) : ''}
      <div class="rv-opts">${qq.options.map((o, k) => `<div class="rv-opt${open && qq.correct.includes(k) ? ' right' : ''}"><b>${String.fromCharCode(65 + k)}</b><span>${rich(o)}</span></div>`).join('')}</div>
      ${open && qq.explain ? `<p class="qz-explain">${rich(qq.explain)}</p>` : ''}
      <div class="rv-nav">
        <button class="action ghost" data-go="-1" ${i === 0 ? 'disabled' : ''}>← Назад</button>
        <button class="action" data-open>${open ? 'Скрыть ответ' : 'Показать ответ'}</button>
        <button class="action ghost" data-go="1" ${i === r.questions.length - 1 ? 'disabled' : ''}>Дальше →</button>
        <button class="action secondary" data-close>Закрыть (Esc)</button>
      </div></div>`;
  };
  const go = (d) => { const j = i + d; if (j >= 0 && j < r.questions.length) { i = j; open = false; paint(); } };
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); open = !open; paint(); }
  };
  wrap.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.go) go(Number(b.dataset.go));
    else if ('open' in b.dataset) { open = !open; paint(); }
    else if ('close' in b.dataset) close();
  });
  document.addEventListener('keydown', onKey);
  paint();
}
