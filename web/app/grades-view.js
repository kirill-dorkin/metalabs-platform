// Оценки ученика для сотрудников (22.12, SPEC.md §7.35): блоки курса, уроки (тест, самостоятельное, домашнее, оценка урока) и что
// ему сделать дальше. Одна карточка в карточке ученика у учителя и саппорта (web/teacher/groups.js) и у менеджера (web/teacher/manager.js).
// Данные — server/services/grades.js ofStudent
import { esc } from '/app/core.js';

const mark = (n) => `<b class="gr-n" data-g="${n}">${n}</b>`;
// edit — оценка ведёт к работе: посмотреть и исправить (учитель и саппорт; у менеджера просто цифра) (27.12)
function part(p, test, edit) {
  if (!p) return '<span class="muted">—</span>';
  if (p.missing) return `<span class="muted">${p.free ? 'по желанию' : 'не сдано'}</span>`; // free: ознакомительная неделя
  if (test) return `${p.free && p.mark === 2 ? '' : mark(p.mark)} <small class="muted">${p.first}% с первой попытки${p.ok ? '' : ', не все верно'}</small>`;
  if (p.pending) return `<span class="pill orange">на проверке</span>${p.mark !== null ? ` <small class="muted">было ${p.mark}</small>` : ''}`;
  const late = p.late ? ' <small class="muted">сдано позже</small>' : '';
  return (edit && p.id ? `<a href="/teacher/work/${esc(p.id)}" title="Открыть работу">${mark(p.mark)}</a>` : mark(p.mark)) + late;
}
const lessonMark = (g) => (!g ? '' : g.mark !== null ? mark(g.mark) + (g.state === 'debt' ? ' <small class="muted">долг</small>' : '') : `<span class="muted">${g.state === 'wait' ? 'ждёт проверки' : 'не всё сдано'}</span>`);

export function gradesCard(g, { edit = false } = {}) {
  if (!g || (!g.lessons.length && !g.recommend?.length)) return '';
  const mods = g.modules.map((m) => `<div class="kpi"><span>${esc(m.title)}</span><b>${m.mark !== null ? m.mark : '—'}</b><small class="muted">${m.allDone ? 'всё сдано' : m.due ? `сдано уроков ${m.done} из ${m.due}` : 'по сданным урокам'}</small></div>`).join('');
  const rows = [...g.lessons].reverse().map((l) => `<tr><td><b>${esc(l.name)}</b></td><td>${part(l.parts.test, true)}</td><td>${part(l.parts.joint, false, edit)}</td><td>${part(l.parts.homework, false, edit)}</td><td>${lessonMark(l.grade)}</td></tr>`).join('');
  return `<section class="card gr-card"><h3>Оценки <span class="muted small" style="font-weight:400">— урок: тест по первой попытке, самостоятельное, домашнее (вес 2); блок: средняя по урокам</span></h3>
    ${mods ? `<section class="kpis">${mods}</section>` : ''}
    ${rows ? `<div class="table-wrap"><table class="t"><thead><tr><th>Урок</th><th>Тест</th><th>Самостоятельное</th><th>Домашнее</th><th>Оценка</th></tr></thead><tbody>${rows}</tbody></table></div>` : ''}
    ${g.recommend?.length ? `<p class="note" style="margin:12px 0 4px"><b>Что ученику сделать дальше</b> (это же видит ученик в кабинете):</p><ol class="gr-rec">${g.recommend.map((r) => `<li>${esc(r.text)}</li>`).join('')}</ol>` : ''}
  </section>`;
}

