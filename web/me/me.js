// Кабинет ученика (docs/TZ.md часть 2; docs/UX.md §5х, §5ч): по личной ссылке, без пароля; устройство запоминает ссылку — дальше просто /me/.
// Первое, что видит ученик, — своя цель и её картинка (дом, машина или вершина: docs/UX.md §5э), которая растёт от его шагов
// (был на уроке, сдал тест, сдал домашнее задание).
// Ниже: «Сейчас» — одно действие по моменту; сколько платят за такие навыки; «Мои уроки» с действиями; прогресс — только свой,
// без сравнения с другими (docs/TZ.md [24]); профиль и «Не смогу быть». Родитель ученика до 18 лет открывает ту же ссылку.
import { esc } from '/app/core.js';
import { attCell, pollCell, selfCell, practiceCell, testCell, signalsCell, CSS } from '/app/summary.js';
import { TOTAL, goalOf, pickHtml, PICK_CSS } from '/app/goals.js';

const app = document.getElementById('app');
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const fromUrl = new URLSearchParams(location.search).get('k');
if (fromUrl) ls.set('mlp_me', fromUrl);
const key = fromUrl || ls.get('mlp_me') || '';
const api = '/api/me/' + encodeURIComponent(key);
// то же устройство, что запоминает страница урока (web/app/attend.js): «Не смогу быть» заодно узнаёт ученика на уроке
const device = () => { let d = ls.get('mlp_device'); if (!d) { d = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); ls.set('mlp_device', d); } return d; };
const st = document.createElement('style'); st.textContent = CSS + PICK_CSS; document.head.append(st);
const DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const day = (ms) => (ms ? new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }) : '');
const when = (ms) => { const d = new Date(ms); return (new Date().toDateString() === d.toDateString() ? 'сегодня' : DAYS[d.getDay()] + ', ' + d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })) + ' в ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); };
const absent = (a) => a && (a.status === 'absent' || a.status === 'excused');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const post = (path, body, type = 'application/json') => fetch(api + path, { method: 'POST', headers: { 'Content-Type': type }, body: type === 'application/json' ? JSON.stringify(body) : body });

async function get(path) {
  const r = await fetch(path, { cache: 'no-store' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Ссылка не найдена');
  return d;
}

// картинка цели (docs/UX.md §5э): дом, машина или вершина — выбирает ученик; этап общий, меняются рисунок и слова
let kind = 'house';
const houseSvg = (n, o) => goalOf(kind).scene.svg(n, o), stageName = (n) => goalOf(kind).scene.name(n);
const STEPS = ': быть на уроке, сдать тест, сдать домашнее задание. Пропустили урок: сдайте его тест, и шаг засчитается.';

// цель своими словами: записанную цель учатся достигать лучше (docs/UX.md §5ч); пока её нет — вопрос и поле.
// Выбор картинки (pick, docs/UX.md §5э) — сразу после первой записанной цели и по «Изменить цель и картинку»;
// в исходной форме его нет: первый экран нового ученика не растёт
function goalHtml(goal, editing, pick) {
  if (goal && !editing) return `<div class="me-goal"><div class="me-goal-line"><span class="me-goal-label">Моя цель</span><button type="button" class="me-link" data-goal-edit>Изменить цель и картинку</button></div><h1>${esc(goal)}</h1>${pick ? pickHtml(kind) + '<p class="me-hint" id="goalMsg" aria-live="polite"></p>' : ''}</div>`;
  return `<form class="me-goal-form" id="goalForm"><h1><label for="goal">Ради чего вы учитесь?</label></h1>
    <div class="me-goal-row"><input class="input" id="goal" name="goal" maxlength="80" value="${esc(goal)}" placeholder="Моя цель" autocomplete="off" enterkeyhint="done"><button class="action">Сохранить</button></div>
    ${editing ? pickHtml(kind) : ''}
    <p class="me-hint" id="goalMsg" aria-live="polite">Цель будет встречать вас здесь при каждом входе. Она видна только в этом кабинете.</p></form>`;
}

// подпись под картинкой: свой этап и что дальше; при «Заглянуть вперёд» — что это ещё впереди
function stageHtml(n, mine, gain, left = 0) {
  const w = goalOf(kind);
  const next = n !== mine ? (n > mine ? w.later : w.past) + ': вы сейчас на этапе ' + mine + '.'
    : n < TOTAL ? 'Дальше: ' + stageName(n + 1) : left ? `${w.done}. До конца курса ещё ${left} ${plural(left, 'урок', 'урока', 'уроков')}.` : w.done + '. Вы прошли весь путь.';
  return `<p class="me-stage-n">Этап <b>${n}</b> из ${TOTAL}${gain ? `<span class="me-gain">+${gain} с прошлого раза</span>` : ''}</p>
    <p class="me-stage-name">${esc(stageName(n))}</p><p class="me-stage-next">${esc(next)}</p>`;
}

// «Сейчас»: урок идёт → войти; пропустил прошлый → запись; ДЗ не сдано → сдать; иначе — следующий урок
function nowHtml(c) {
  const last = c.lessons[0];
  const card = (title, sub, btn) => `<section class="me-card me-now"><b>${title}</b>${sub ? `<p>${sub}</p>` : ''}${btn || ''}</section>`;
  if (c.next?.live) return card('Урок идёт: ' + esc(c.next.name), esc(c.next.title || ''), `<a class="action" href="${esc(c.next.path)}">Войти на урок</a>`);
  if (last && absent(last.att) && (last.recording.length || last.repeat)) return card('Урок без вас: ' + esc(last.name), esc(last.title || ''), `<div class="me-acts">${last.recording[0] ? `<a class="action" href="${esc(last.recording[0])}" target="_blank" rel="noopener">Смотреть запись</a>` : ''}${last.repeat ? `<a class="action secondary" href="${esc(last.repeat)}">Повторить урок</a>` : ''}${last.test ? `<a class="action secondary" href="${esc(last.test)}">Пройти тест</a>` : ''}</div>`);
  if (last && last.homework && last.homework.done < last.homework.total) return card('Домашнее задание: ' + esc(last.name), `сдано шагов ${last.homework.done} из ${last.homework.total}${c.next ? ' · сдать до ' + esc(when(c.next.at)) : ''}`, `<button type="button" class="action" data-hw="${esc(last.lessonId)}">Сдать домашнее задание</button>`);
  if (c.next) return card('Следующий урок: ' + esc(when(c.next.at)), esc(c.next.name + (c.next.title ? '. ' + c.next.title : '')), '<button type="button" class="action secondary" data-excuse>Не смогу быть</button>');
  return card('Уроков по расписанию пока нет', '', '');
}

// ступени дохода: пройденные блоки — «это вы уже умеете», у следующей — сколько уроков осталось
function incomeHtml(inc) {
  return `<section class="me-card me-income"><h2>Сколько платят за такие навыки</h2><ol class="me-rungs">${inc.rungs.map((r, i) => {
    const cls = i <= inc.now ? 'got' : i === inc.now + 1 ? 'next' : 'later';
    // дальние ступени — короче, одной строкой: подробности нужны у своей и следующей
    if (cls === 'later') return `<li class="me-rung later"><b>${esc(r.title)}</b><small>${esc((r.pay || r.note) + ' · ' + r.when)}</small></li>`;
    const note = cls === 'got' ? 'это вы уже умеете' : r.when + (r.left ? `, ещё ${r.left} ${plural(r.left, 'урок', 'урока', 'уроков')}` : '');
    return `<li class="me-rung ${cls}"><b>${esc(r.title)}</b><span class="me-rung-pay">${esc(r.pay || r.note)}</span><small>${esc(note)}</small></li>`;
  }).join('')}</ol>
    <p class="me-hint">Ориентир: ${esc(inc.source)}, ${esc(inc.asOf)}. Это не обещание: доход зависит от ваших работ и собеседований.</p></section>`;
}

function lessonHtml(l, d) {
  const hw = l.homework, s = l.steps;
  const step = (on, text) => `<li class="${on ? 'on' : ''}"><span class="sr">${on ? 'сделано: ' : 'не сделано: '}</span>${text}</li>`;
  const steps = s ? `<ul class="me-steps3" aria-label="Шаги за этот урок">${step(s.lesson, 'Урок')}${step(s.test, 'Тест')}${s.hw !== null ? step(s.hw >= 1, 'Домашнее задание' + (hw && s.hw < 1 ? `: ${hw.done} из ${hw.total}` : '')) : ''}</ul>` : '';
  const hwLeft = hw && hw.done < hw.total;
  // несделанные шаги — первыми и заметнее: это то, что достраивает дом
  const acts = [
    l.test && !l.testResult?.passed ? `<a class="action secondary todo" href="${esc(l.test)}">${l.testResult ? 'Пересдать тест' : 'Пройти тест'}</a>` : '',
    hwLeft ? `<button type="button" class="action secondary todo" data-hw="${esc(l.lessonId)}">Сдать домашнее задание</button>` : '',
    l.repeat ? `<a class="action secondary" href="${esc(l.repeat)}">Повторить урок</a>` : '',
    l.recording.map((u, i) => `<a class="action secondary" href="${esc(u)}" target="_blank" rel="noopener">Запись урока${l.recording.length > 1 ? ', часть ' + (i + 1) : ''}</a>`).join(''),
    l.test && l.testResult?.passed ? `<a class="action secondary" href="${esc(l.test)}">Тест</a>` : '',
    hw && !hwLeft ? `<button type="button" class="action secondary" data-hw="${esc(l.lessonId)}">Домашнее задание</button>` : '',
    `<a class="action secondary" href="${esc(l.cheat)}" target="_blank" rel="noopener">Шпаргалка</a>`,
  ].join('');
  return `<article class="me-card me-l" data-lesson="${esc(l.lessonId)}"><div><h3>${esc(l.name)}${l.title ? '. ' + esc(l.title) : ''}</h3>
    <p class="d">${esc(day(l.date))}${l.live ? ' · идёт сейчас' : ''}</p></div>
    ${steps}
    <div class="me-acts">${acts}</div>
    <div class="me-hw" hidden></div>
    ${d ? `<details class="me-more"><summary>Как прошёл урок</summary><div class="me-grid">
      <span>Был на уроке</span><div>${attCell(d.att, d.live)}</div>
      <span>Вопросы на уроке</span><div>${pollCell(d.polls)}</div>
      ${d.self ? `<span>«Сам»</span><div>${selfCell(d.self)}</div>` : ''}
      <span>Практика</span><div>${practiceCell(d.practice)}</div>
      <span>Тест после урока</span><div>${testCell(d.test)}</div>
    </div><div class="me-sig">${signalsCell(d.signals)}</div></details>` : ''}
  </article>`;
}

const frac = (n) => (n - 1) / (TOTAL - 1); // доля пути по шкале «Заглянуть вперёд»
const FIRST = 4; // уроков на виду: остальные — по нажатию (с телефона лента иначе слишком длинная)

async function load() {
  if (!key) { app.innerHTML = '<header class="me-top"><span class="me-brand"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</span></header><section class="me-card"><h1 class="me-h1">Мой кабинет</h1><p>Откройте личную ссылку из WhatsApp: её присылает школа. Дальше кабинет будет открываться на этом устройстве сам.</p></section>'; return; }
  let c, d;
  try { [c, d] = await Promise.all([get(api + '/cabinet'), get(api)]); } catch (e) { app.innerHTML = `<header class="me-top"><span class="me-brand"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</span></header><div class="callout red">${esc(e.message)}</div>`; return; }
  document.title = c.student.name + ' · MetaLabs';
  kind = c.student.goalKind || 'house';
  const detail = Object.fromEntries((d.lessons || []).map((x) => [x.lessonId, x]));
  const p = c.progress, mine = c.house.stage, left = c.house.lessonsTotal - c.house.lessonsDone;
  // стройка проигрывается с этапа, который ученик видел в прошлый раз (в первый раз — с пустого участка)
  const seenKey = 'mlp_house_' + key.slice(0, 8), seen = Math.min(mine, Number(ls.get(seenKey)) || 0);
  ls.set(seenKey, mine);
  const sched = (c.student.schedule || []).map((x) => ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'][x.d] + ' ' + x.t).join(', ');
  const cards = c.lessons.map((l) => lessonHtml(l, detail[l.lessonId]));
  app.innerHTML = `<header class="me-top"><span class="me-brand"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</span><span class="me-who">${esc(c.student.name)}, ${esc(c.student.group)}</span></header>
    <div class="me-left"><section class="me-card me-hero">
      <div id="goalBox">${goalHtml(c.student.goal)}</div>
      <figure class="me-scene" id="scene">${houseSvg(mine, { from: seen })}</figure>
      <div class="me-stage" id="stage" aria-live="polite">${stageHtml(mine, mine, seen ? mine - seen : 0, left)}</div>
      <div class="me-peek"><div class="me-peek-top"><label for="peek">Заглянуть вперёд</label><button type="button" class="me-link" id="peekBack" hidden>Вернуться ${esc(goalOf(kind).mine)}</button></div>
        <div class="me-range" style="--p:${frac(mine)}; --mine:${frac(mine)}"><i></i><input type="range" id="peek" min="1" max="${TOTAL}" step="1" value="${mine}" aria-valuetext="Этап ${mine} из ${TOTAL}"></div></div>
    </section></div>
    <div class="me-right">
    ${nowHtml(c)}
    ${incomeHtml(c.income)}
    <section class="me-lessons"><h2>Мои уроки</h2>
      <p class="me-hint" id="stepsHint">${esc(goalOf(kind).built + STEPS)}</p>
      ${cards.length ? cards.slice(0, FIRST).join('') + (cards.length > FIRST ? `<details class="me-all"><summary>Показать все уроки: ещё ${cards.length - FIRST}</summary>${cards.slice(FIRST).join('')}</details>` : '') : '<p class="me-hint">Уроков на платформе пока не было.</p>'}
    </section>
    <section class="me-card"><h2>Мой прогресс</h2>
      <div class="me-kpis">
        <div class="me-kpi"><b>${p.attendance !== null ? p.attendance + '%' : '—'}</b><span>посещаемость</span></div>
        <div class="me-kpi"><b>${p.lessons ? `${p.passed} из ${p.lessons}` : '—'}</b><span>тестов сдано: от ${p.passPercent}% верных</span></div>
      </div>
      <p class="me-hint">Группа прошла ${c.house.lessonsDone} из ${c.house.lessonsTotal} ${plural(c.house.lessonsTotal, 'урока', 'уроков', 'уроков')} курса.</p>
      ${p.repeat.length ? `<div><p class="me-hint" style="margin-bottom:6px">Что повторить</p><div class="me-rep">${p.repeat.map((x) => `<span>${esc(x.title)} · ${esc(x.lesson)}</span>`).join('')}</div></div>` : ''}
    </section>
    <section class="me-card me-prof"><h2>Профиль</h2><div><span>Группа</span><b>${esc(c.student.group)}</b></div><div><span>Формат</span><b>${c.student.mode === 'online' ? 'онлайн' : 'очно'}</b></div>${sched ? `<div><span>Расписание</span><b>${esc(sched)}</b></div>` : ''}
      ${c.next ? `<form class="me-ex" id="exForm"><label class="field"><span>Не смогу быть на уроке ${esc(when(c.next.at))}</span><input class="input" name="reason" placeholder="Причина" maxlength="200" autocomplete="off"></label><button class="action secondary">Отправить</button><p class="me-hint" id="exMsg" aria-live="polite"></p></form>` : ''}</section>
    </div>
    <p class="me-note">Это личная ссылка: по ней видно только ваши уроки и результаты. Не пересылайте её другим.</p>`;

  // «Заглянуть вперёд»: дом на любом этапе — чтобы цель была видна целиком; свой этап при этом не меняется
  const scene = document.getElementById('scene'), stage = document.getElementById('stage'), peek = document.getElementById('peek'), back = document.getElementById('peekBack');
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
  };

  const goalBox = document.getElementById('goalBox');
  goalBox.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('goalMsg');
    try {
      const r = await post('/goal', { goal: e.target.goal.value });
      const x = await r.json().catch(() => ({}));
      if (!r.ok) { msg.textContent = x.error || 'Не получилось сохранить'; return; }
      const first = !c.student.goal && !!x.goal; // записал цель впервые — самое время выбрать её картинку
      c.student.goal = x.goal; goalBox.innerHTML = goalHtml(x.goal, false, first);
    } catch { msg.textContent = 'Нет связи: попробуйте ещё раз'; }
  });
  // картинка цели сохраняется сразу, одним нажатием: выбор не теряется, даже если цель словами ещё не записана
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
  document.getElementById('exForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('exMsg');
    try {
      const r = await post('/excuse', { reason: e.target.reason.value, device: device() });
      const x = await r.json().catch(() => ({}));
      msg.textContent = r.ok ? 'Отправлено. Преподаватель увидит причину.' : (x.error || 'Не получилось');
    } catch { msg.textContent = 'Нет связи'; }
  });
  app.onclick = (e) => {
    if (e.target.closest('[data-goal-edit]')) { goalBox.innerHTML = goalHtml(c.student.goal, true); document.getElementById('goal').focus(); return; }
    if (e.target.closest('[data-excuse]')) { const f = document.getElementById('exForm'); f?.scrollIntoView({ behavior: 'smooth', block: 'center' }); f?.reason.focus({ preventScroll: true }); return; }
    const b = e.target.closest('[data-hw]');
    if (b) openHw(b.dataset.hw, c);
  };
}

// «Сдать домашнее задание»: архив → автопроверка → шаги ✓ / ○, у первого несделанного — что проверить (решения нет, docs/TZ.md 3.5а)
function openHw(lessonId, c) {
  const card = document.querySelector(`.me-l[data-lesson="${CSS_ESC(lessonId)}"]`);
  if (!card) return;
  const hidden = card.closest('details.me-all'); if (hidden) hidden.open = true;
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const box = card.querySelector('.me-hw');
  const l = c.lessons.find((x) => x.lessonId === lessonId);
  box.hidden = false;
  box.innerHTML = `<p>Задание: <a href="${esc(l.homework.task)}" target="_blank" rel="noopener">что нужно сделать</a>. Сожмите папку проекта в архив .zip и выберите его.</p>
    <label class="action secondary me-file">Выбрать архив<input type="file" accept=".zip,application/zip" hidden></label><div class="me-hw-res" aria-live="polite"></div>`;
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
