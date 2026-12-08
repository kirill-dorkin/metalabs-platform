// Кабинет · «Почему пришли и почему ушли» внизу «Групп»: цели и причины из ответов учеников и причины ухода, по своим группам.
// 08.12: сводка жила внизу страницы «Ученики»; страницу убрали (Кирилл: «вообще нужна ли эта страница ведь группе и так есть список
// учеников и есть поиск по ученикам»; docs/UX.md §5з52), сводка переехала сюда.
import { $, api, esc, waiting } from '/app/core.js';
import { AIMS, CHOSE, LEAVE } from '/app/validate.js';

// «Трудоустройство 12 · Свои разработки 3»: по убыванию, пустые не показываем
const tally = (names, n) => Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(names[k] || k)} <b>${v}</b>`).join(' · ') || '<span class="muted">пока нет ответов</span>';
const WORD = { chose: 'Почему MetaLabs, другое', left: 'Почему ушёл, со слов преподавателя', exit: 'Почему ушёл, сам ученик' };
function whyHtml(d) {
  return `<div class="why-sum"><p><b>Цель</b> (ответили ${d.answered}): ${tally(AIMS, d.aim)}</p>
    <p><b>Почему MetaLabs:</b> ${tally(CHOSE, d.chose)}</p>
    <p><b>Почему ушли</b> (убраны из группы с причиной: ${d.leftTotal}): ${tally(LEAVE, d.left)}</p>
    <p><b>Сами ученики</b> (ответили ${Object.values(d.exit).reduce((a, b) => a + b, 0)} из ${d.asked}): ${tally(LEAVE, d.exit)}</p>
    ${d.words.length ? `<ul class="why-words">${d.words.map((w) => `<li><span class="muted small">${WORD[w.kind]}${w.reason ? ' · ' + esc(LEAVE[w.reason] || '') : ''}</span>${esc(w.text)}</li>`).join('')}</ul>` : ''}</div>`;
}

// свёрнута: открывают редко; данные — отдельным запросом, когда раскрыли (29.11)
export const feedbackBox = () => `<details class="card lp-more" id="whyBox"><summary><b>Почему пришли и почему ушли</b></summary><div id="whyBody">${waiting('Загружаю…', true)}</div></details>`;
export function bindFeedback() {
  $('#whyBox')?.addEventListener('toggle', async (e) => { if (e.target.open && !e.target.dataset.done) { e.target.dataset.done = '1'; $('#whyBody').innerHTML = await api('/api/teacher/feedback').then(whyHtml, (err) => `<div class="callout red">${esc(err.message)}</div>`); } });
}
