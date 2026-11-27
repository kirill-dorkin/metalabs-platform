// Сводка «ученик на уроке» (server/services/summary.js) — ячейки одинаково на странице урока, странице ученика и личной странице (/me/).
import { esc } from '/app/core.js';

const PART = { joint: 'практика', solo: 'дополнительно', homework: 'домашка' };
export const COLS = ['Был на уроке', 'Вопросы на уроке', '«Сам»', 'Практика', 'Тест после урока', 'Вывод'];

export function attCell(a, live) {
  if (!a) return '<span class="muted">—</span>';
  if (a.status === 'absent') return `<span class="sm-pill bad">${live ? 'ещё нет' : 'не был'}</span>`;
  if (a.status === 'excused') return '<span class="sm-pill mid">отпросился</span>';
  const where = a.place === 'class' ? 'в классе' : a.instead ? 'онлайн вместо очного' : 'онлайн';
  return `<span class="sm-pill ${a.status === 'partial' ? 'mid' : 'good'}">${where}${a.status === 'partial' ? ', частично' : ''}</span>${a.minutes ? `<small>${a.minutes} мин${a.late ? ` · опоздал на ${a.lateMin}` : ''}</small>` : a.late ? `<small>опоздал на ${a.lateMin} мин</small>` : ''}`;
}
export function pollCell(p) {
  if (!p || !p.scored) return p && p.none ? `<span class="sm-pill mid">не ответил</span>` : '<span class="muted">—</span>';
  const tone = p.right / p.scored >= 0.7 ? 'good' : p.right / p.scored >= 0.5 ? 'mid' : 'bad';
  return `<span class="sm-pill ${tone}">верно ${p.right} из ${p.scored}</span><small>с первого раза ${p.rightFirst}${p.fixed ? ` · исправлялся ${p.fixed}` : ''}${p.none ? ` · без ответа ${p.none}` : ''}</small>`;
}
export const selfCell = (s) => (s && s.count ? `<span class="sm-pill good">${s.count} ${s.count % 10 === 1 && s.count % 100 !== 11 ? 'вариант' : 'варианта'}</span><small>свои варианты до ответа</small>` : '<span class="muted">—</span>');
export function practiceCell(pr) {
  if (!pr) return '<span class="muted">—</span>';
  return Object.entries(pr).map(([k, x]) => `<span class="sm-pill ${x.total && x.done >= x.total ? 'good' : 'mid'}">${PART[k] || k}: ${x.done} из ${x.total}</span>`).join(' ');
}
export function testCell(t) {
  if (!t) return '<span class="muted">не проходил</span>';
  return `<span class="sm-pill ${t.passed ? 'good' : 'bad'}">${t.best}%${t.passed ? ' · пройден' : ' · не пройден'}</span>${t.tries > 1 ? `<small>попыток ${t.tries}</small>` : ''}`;
}
export const signalsCell = (s) => (s || []).map((x) => `<span class="sm-sig ${x.tone}">${esc(x.text)}</span>`).join('');
export const rowCells = (r) => [attCell(r.att, r.live), pollCell(r.polls), selfCell(r.self), practiceCell(r.practice), testCell(r.test), signalsCell(r.signals)];

export const CSS = `.sm-table td{vertical-align:top}.sm-table td small{display:block;margin-top:4px;color:var(--muted,#8a8fa0);font-size:12px;line-height:1.35}
.sm-pill{display:inline-block;padding:3px 8px;border-radius:var(--r-sm,7px);font:600 12px/1.35 Inter,system-ui,sans-serif;margin:1px 0;white-space:nowrap}
.sm-pill.good{background:var(--t-ok-bg,#2f6b3a33);color:var(--t-ok-text,#8fe39a)}.sm-pill.mid{background:var(--t-warn-bg,#ffcb8d22);color:var(--t-warn-text,#ffcb8d)}.sm-pill.bad{background:var(--t-bad-bg,#ffa1aa22);color:var(--t-bad-text,#ffa1aa)}
.sm-sig{display:block;font:500 13px/1.4 Inter,system-ui,sans-serif;margin:1px 0}.sm-sig.good{color:var(--t-ok-text,#8fe39a)}.sm-sig.mid{color:var(--t-warn-text,#ffcb8d)}.sm-sig.bad{color:var(--t-bad-text,#ffa1aa)}`;
