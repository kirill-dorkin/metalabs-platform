// Личная страница ученика и родителя (server/services/summary.js → personalReport): все уроки — присутствие, вопросы на уроке,
// «сам», практика, тест и вывод; что повторить. По секретной ссылке, без входа; видно только этого ученика.
import { esc } from '/app/core.js';
import { attCell, pollCell, selfCell, practiceCell, testCell, signalsCell, CSS } from '/app/summary.js';

const app = document.getElementById('app');
const key = new URLSearchParams(location.search).get('k') || '';
const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
const LV = { sure: 'понял сразу', changed: 'верно, сомневался', fixed: 'исправился', broke: 'сбился', wrong: 'ошибся', none: 'не ответил' };
const day = (ms) => (ms ? new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }) : '');

async function load() {
  let d;
  try {
    const r = await fetch('/api/me/' + encodeURIComponent(key), { cache: 'no-store' });
    d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Ссылка не найдена');
  } catch (e) { app.innerHTML = `<span class="eyebrow">MetaLabs</span><div class="callout red" style="margin-top:16px">${esc(e.message)}</div>`; return; }
  document.title = d.name + ' · MetaLabs';
  const k = d.kpi;
  const pollPct = k.pollScored ? Math.round((k.pollRight / k.pollScored) * 100) : null;
  app.innerHTML = `<span class="eyebrow">MetaLabs · ${esc(d.group)}</span>
    <h1>${esc(d.name)}</h1>
    <p class="me-sub">Учится ${d.mode === 'online' ? 'онлайн' : 'очно'} · обновляется само после каждого урока</p>
    <div class="me-kpis">
      <div class="me-kpi"><b>${k.attendance !== null ? k.attendance + '%' : '—'}</b><span>посещаемость</span></div>
      <div class="me-kpi"><b>${k.lessons ? `${k.passed} из ${k.lessons}` : '—'}</b><span>уроков пройдено (тест от ${k.passPercent}%)</span></div>
      <div class="me-kpi"><b>${pollPct !== null ? pollPct + '%' : '—'}</b><span>верно на вопросах во время урока</span></div>
    </div>
    ${d.repeat.length ? `<div class="me-rep"><h2>Что повторить</h2>${d.repeat.map((x) => `<span>${esc(x.title)} · ${esc(x.lesson)}</span>`).join('')}</div>` : ''}
    <h2 class="me-sec">Уроки</h2>
    ${d.lessons.length ? d.lessons.map((l) => `<article class="me-l"><h3>${esc(l.name)}</h3><p class="d">${esc(day(l.date))}${l.live ? ' · идёт сейчас' : ''}</p>${l.recording && l.recording.length ? `<p class="me-rec">Запись урока: ${l.recording.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${l.recording.length > 1 ? 'часть ' + (i + 1) : 'смотреть'}</a>`).join(' · ')}</p>` : ''}
      <div class="me-grid">
        <span>Был на уроке</span><div>${attCell(l.att, l.live)}</div>
        <span>Вопросы на уроке</span><div>${pollCell(l.polls)}</div>
        ${l.self ? `<span>«Сам»</span><div>${selfCell(l.self)}</div>` : ''}
        <span>Практика</span><div>${practiceCell(l.practice)}</div>
        <span>Тест после урока</span><div>${testCell(l.test)}</div>
      </div>
      <div class="me-sig">${signalsCell(l.signals)}</div>
      ${l.answers.length ? `<details class="me-ans"><summary>Ответы на вопросы урока: ${l.answers.length}</summary>${l.answers.map((a) => `<div><b>${esc(a.title)}</b>${a.question && a.question !== a.title ? ' — ' + esc(a.question) : ''}<br><span class="muted">нажимал: ${esc(a.path || '—')} · ${esc(LV[a.status] || '')}${a.correct && a.correct !== '—' ? ' · верно: ' + esc(a.correct) : ''}</span></div>`).join('')}</details>` : ''}
    </article>`).join('') : '<p class="muted">Уроков на платформе пока не было.</p>'}
    <p class="me-note">«Вопросы на уроке» — ответы с телефона во время объяснения: «с первого раза» — понял сам, «исправлялся» — понял по ходу. «Сам» — свои варианты до показа ответа. Практика — сколько шагов задания проверка засчитала. Ссылка личная — не пересылайте её посторонним.</p>`;
}
load();
