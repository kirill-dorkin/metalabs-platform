// Кабинет ученика (23.11, docs/TZ.md часть 2): по личной ссылке, без пароля; устройство запоминает ссылку — дальше просто /me/.
// Сверху «Сейчас» — одно действие по моменту; «Мои уроки» — у каждого урока действия (повторить, запись, тест, ДЗ, шпаргалка);
// «Мой прогресс» — только своё, без сравнения с другими (docs/TZ.md [24]); «Профиль» — группа, расписание, «Не смогу быть».
// Родитель ученика до 18 лет открывает ту же ссылку. Подробности урока (как отвечал, «сам») — свёрнуты под «Как прошёл урок».
import { esc } from '/app/core.js';
import { attCell, pollCell, selfCell, practiceCell, testCell, signalsCell, CSS } from '/app/summary.js';

const app = document.getElementById('app');
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const fromUrl = new URLSearchParams(location.search).get('k');
if (fromUrl) ls.set('mlp_me', fromUrl);
const key = fromUrl || ls.get('mlp_me') || '';
// то же устройство, что запоминает страница урока (web/app/attend.js): «Не смогу быть» заодно узнаёт ученика на уроке
const device = () => { let d = ls.get('mlp_device'); if (!d) { d = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); ls.set('mlp_device', d); } return d; };
const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
const DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const day = (ms) => (ms ? new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }) : '');
const when = (ms) => { const d = new Date(ms); return (new Date().toDateString() === d.toDateString() ? 'сегодня' : DAYS[d.getDay()] + ', ' + d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })) + ' в ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); };
const absent = (a) => a && (a.status === 'absent' || a.status === 'excused');

async function get(path) {
  const r = await fetch(path, { cache: 'no-store' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Ссылка не найдена');
  return d;
}

// «Сейчас»: урок идёт → войти; пропустил прошлый → запись; ДЗ не сдано → сдать; иначе — следующий урок
function nowHtml(c) {
  const last = c.lessons[0];
  const card = (title, sub, btn) => `<section class="me-now"><b>${title}</b>${sub ? `<p>${sub}</p>` : ''}${btn || ''}</section>`;
  if (c.next?.live) return card('Урок идёт: ' + esc(c.next.name), esc(c.next.title || ''), `<a class="action" href="${esc(c.next.path)}">Войти на урок</a>`);
  if (last && absent(last.att) && (last.recording.length || last.repeat)) return card('Урок без вас: ' + esc(last.name), esc(last.title || ''), `<div class="me-acts">${last.recording[0] ? `<a class="action" href="${esc(last.recording[0])}" target="_blank" rel="noopener">Смотреть запись</a>` : ''}${last.repeat ? `<a class="action secondary" href="${esc(last.repeat)}">Повторить урок</a>` : ''}${last.test ? `<a class="action secondary" href="${esc(last.test)}">Тест</a>` : ''}</div>`);
  if (last && last.homework && last.homework.done < last.homework.total) return card('Домашнее задание: ' + esc(last.name), `сдано шагов ${last.homework.done} из ${last.homework.total}${c.next ? ' · сдать до ' + esc(when(c.next.at)) : ''}`, `<button type="button" class="action" data-hw="${esc(last.lessonId)}">Сдать ДЗ</button>`);
  if (c.next) return card('Следующий урок: ' + esc(when(c.next.at)), esc(c.next.name + (c.next.title ? '. ' + c.next.title : '')), '<button type="button" class="action secondary" data-excuse>Не смогу быть</button>');
  return card('Уроков по расписанию пока нет', '', '');
}

function lessonHtml(l, d) {
  const hw = l.homework;
  const acts = [
    l.repeat ? `<a class="action secondary" href="${esc(l.repeat)}">Повторить урок</a>` : '',
    l.recording.length ? l.recording.map((u, i) => `<a class="action secondary" href="${esc(u)}" target="_blank" rel="noopener">Запись урока${l.recording.length > 1 ? ', часть ' + (i + 1) : ''}</a>`).join('') : '',
    l.test ? `<a class="action secondary" href="${esc(l.test)}">${l.testResult?.passed ? 'Тест ✓' : 'Тест'}</a>` : '',
    hw ? `<button type="button" class="action secondary" data-hw="${esc(l.lessonId)}">ДЗ: ${hw.done} из ${hw.total}${hw.done >= hw.total ? ' ✓' : ''}</button>` : '',
    `<a class="action secondary" href="${esc(l.cheat)}" target="_blank" rel="noopener">Шпаргалка</a>`,
  ].join('');
  return `<article class="me-l" data-lesson="${esc(l.lessonId)}"><h3>${esc(l.name)}${l.title ? '. ' + esc(l.title) : ''}</h3>
    <p class="d">${esc(day(l.date))}${l.live ? ' · идёт сейчас' : ''}</p>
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

async function load() {
  if (!key) { app.innerHTML = '<span class="eyebrow">MetaLabs</span><h1>Мой кабинет</h1><p class="me-sub">Откройте личную ссылку из WhatsApp — её присылает школа. Дальше кабинет будет открываться на этом устройстве сам.</p>'; return; }
  let c, d;
  try { [c, d] = await Promise.all([get('/api/me/' + encodeURIComponent(key) + '/cabinet'), get('/api/me/' + encodeURIComponent(key))]); } catch (e) { app.innerHTML = `<span class="eyebrow">MetaLabs</span><div class="callout red" style="margin-top:16px">${esc(e.message)}</div>`; return; }
  document.title = c.student.name + ' · MetaLabs';
  const detail = Object.fromEntries((d.lessons || []).map((x) => [x.lessonId, x]));
  const p = c.progress;
  const sched = (c.student.schedule || []).map((x) => ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'][x.d] + ' ' + x.t).join(', ');
  app.innerHTML = `<span class="eyebrow">MetaLabs · ${esc(c.student.group)}</span>
    <h1>${esc(c.student.name)}</h1>
    ${nowHtml(c)}
    <h2 class="me-sec">Мои уроки</h2>
    ${c.lessons.length ? c.lessons.map((l) => lessonHtml(l, detail[l.lessonId])).join('') : '<p class="muted">Уроков на платформе пока не было.</p>'}
    <h2 class="me-sec">Мой прогресс</h2>
    <div class="me-kpis">
      <div class="me-kpi"><b>${p.attendance !== null ? p.attendance + '%' : '—'}</b><span>посещаемость</span></div>
      <div class="me-kpi"><b>${p.lessons ? `${p.passed} из ${p.lessons}` : '—'}</b><span>уроков пройдено (тест от ${p.passPercent}%)</span></div>
    </div>
    ${p.repeat.length ? `<div class="me-rep"><h2>Что повторить</h2>${p.repeat.map((x) => `<span>${esc(x.title)} · ${esc(x.lesson)}</span>`).join('')}</div>` : ''}
    <h2 class="me-sec">Профиль</h2>
    <section class="me-prof"><div><span>Группа</span><b>${esc(c.student.group)}</b></div><div><span>Формат</span><b>${c.student.mode === 'online' ? 'онлайн' : 'очно'}</b></div>${sched ? `<div><span>Расписание</span><b>${esc(sched)}</b></div>` : ''}
      ${c.next ? `<form class="me-ex" id="exForm"><label class="field"><span>Не смогу быть на уроке ${esc(when(c.next.at))}</span><input class="input" name="reason" placeholder="Причина" maxlength="200"></label><button class="action secondary">Отправить</button><p class="muted small" id="exMsg"></p></form>` : ''}</section>
    <p class="me-note">Это личная ссылка: по ней видно только ваши уроки и результаты. Не пересылайте её другим.</p>`;

  document.getElementById('exForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('exMsg');
    try {
      const r = await fetch('/api/me/' + encodeURIComponent(key) + '/excuse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: e.target.reason.value, device: device() }) });
      const x = await r.json().catch(() => ({}));
      msg.textContent = r.ok ? 'Отправлено. Преподаватель увидит причину.' : (x.error || 'Не получилось');
    } catch { msg.textContent = 'Нет связи'; }
  });
  app.onclick = (e) => {
    if (e.target.closest('[data-excuse]')) { const f = document.getElementById('exForm'); f?.scrollIntoView({ behavior: 'smooth', block: 'center' }); f?.reason.focus(); return; }
    const b = e.target.closest('[data-hw]');
    if (b) openHw(b.dataset.hw, c);
  };
}

// «Сдать ДЗ»: архив → автопроверка → шаги ✓ / ✗, у первого несделанного — что проверить (решения нет, docs/TZ.md 3.5а)
function openHw(lessonId, c) {
  const card = document.querySelector(`.me-l[data-lesson="${CSS_ESC(lessonId)}"]`);
  if (!card) return;
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const box = card.querySelector('.me-hw');
  const l = c.lessons.find((x) => x.lessonId === lessonId);
  box.hidden = false;
  box.innerHTML = `<p>Задание: <a href="${esc(l.homework.task)}" target="_blank" rel="noopener">ТЗ домашки</a>. Сожмите папку проекта в архив .zip и выберите его.</p>
    <label class="action me-file">Выбрать архив<input type="file" accept=".zip,application/zip" hidden></label><div class="me-hw-res"></div>`;
  box.querySelector('input').onchange = async (e) => {
    const f = e.target.files[0], res = box.querySelector('.me-hw-res');
    if (!f) return;
    res.textContent = 'Проверяю…';
    try {
      const r = await fetch(`/api/me/${encodeURIComponent(key)}/practice/${lessonId}/homework`, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: f });
      const x = await r.json().catch(() => ({}));
      if (!r.ok) { res.textContent = x.error || 'Не получилось проверить'; return; }
      // отзыв по делу: что получилось (шаги ✓), один следующий шаг и что в нём проверить; без похвалы «ты молодец» (docs/TZ.md 3.5а)
      const steps = (x.steps || []).filter((s) => s.state !== 'skip');
      res.innerHTML = `${(x.notes || []).map((n) => `<p class="me-next">${esc(n)}</p>`).join('')}<p><b>Сделано шагов: ${x.done} из ${x.total}</b></p><ul class="me-steps">${steps.map((s) => `<li class="${s.state === 'ok' ? 'ok' : 'no'}">${s.state === 'ok' ? '✓' : '○'} ${esc(s.title || '')}</li>`).join('')}</ul>${x.first ? `<p class="me-next">Следующий шаг: <b>${esc(x.first.title || '')}</b>${x.first.what ? '. Проверьте: ' + esc(x.first.what) : ''}${x.first.more?.hint ? '. Подсказка: ' + esc(x.first.more.hint) : ''}</p>` : x.total && x.done >= x.total ? '<p class="me-next">Все шаги выполнены и проверены.</p>' : ''}`;
    } catch { res.textContent = 'Нет связи — попробуйте ещё раз'; }
  };
}
const CSS_ESC = (s) => String(s).replace(/["\\]/g, '\\$&');

load();
