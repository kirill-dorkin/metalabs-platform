// Дорожка урока (02.01, docs/UX.md §5з79; Кирилл: «что бы всегда было ясно что делать ученику»): урок → тест → самостоятельное →
// домашнее → очки за дополнительное → следующий урок. Дело сейчас всегда одно: его выбирает nowOf, «Сегодня» и страница урока
// показывают только его кнопку. Чистый модуль без DOM: работает и в тестах Node. Сами дела собирает me.js tasksOf
export const SOLO = 15; // очки за дополнительное задание: столько же в server/services/points.js RULES.solo (сверяет тест)

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
// дополнительное задание урока: сколько очков уже есть и сколько ещё можно взять
export function soloOf(l) {
  const p = l?.parts?.find((x) => x.part === 'solo');
  if (!p?.total) return null;
  const got = Math.round(Math.min(p.done, p.total) / p.total * SOLO);
  return { got, left: SOLO - got };
}

// Что делать прямо сейчас: { kind: 'live' | 'task' | 'solo' | 'daily' | 'lesson', t, l }. lessons: свои прошедшие уроки, свежие первыми; left: не в группе или курс пройден, за очками не зовём.
// Порядок: урок идёт → несданное → очки по желанию → практика дня → следующий урок. В день урока то, что по желанию, уступает уроку
export function nowOf({ tasks, lessons, next, live, left, day }, now = Date.now()) {
  if (live) return { kind: 'live' };
  const today = !!next && sameDay(next.at, now);
  const t = tasks.find((x) => !x.later && !(x.free && today));
  if (t) return { kind: 'task', t, l: lessons.find((x) => x.lessonId === t.lesson) };
  const l = lessons[0];
  if (!left && !today && soloOf(l)?.left > 0) return { kind: 'solo', l };
  if (!left && !today && l && day && day.got < day.need) return { kind: 'daily', l }; // всё сдано, а сегодня ещё не занимался (02.01, docs/UX.md §5з85)
  return { kind: 'lesson' };
}

const by = (text) => (/^(сегодня|завтра) в/.test(text) ? text.replace(' в', ' до') : 'до ' + text); // «сегодня до 19:00», «до чт, 7 января в 19:00»
const work = (w, sent = 'сдано') => (w.pending ? 'на проверке' : w.grade !== null && w.grade !== undefined ? 'оценка ' + w.grade : sent);
// Остановки прошедшего урока: [{ k, name, state: 'done' | 'now' | 'todo', note }]. now: какой шаг делать сейчас
export function pastSteps(l, tasks, now, when) {
  const w = l.work, mine = tasks.filter((t) => t.lesson === l.lessonId), open = (k) => mine.find((t) => t.step === k);
  const out = [], add = (k, name, done, note) => out.push({ k, name, state: k === now ? 'now' : done ? 'done' : 'todo', note });
  const missed = ['absent', 'excused'].includes(l.att?.status) && !l.testResult?.passed;
  const part = now === 'missed'; // был перерыв: дело «Повторите, что прошло без вас» относится к самому уроку
  if (part) now = 'lesson';
  add('lesson', 'Урок', !missed, missed ? 'прошёл без вас' : part ? 'часть без вас' : 'пройден');
  if (l.test) { const t = open('test'), best = l.testResult?.best; add('test', 'Тест', !t, t?.free ? 'по желанию' : t ? (best === undefined ? '' : `пока ${best}%`) : best === undefined ? 'сдан' : best + '%'); }
  if (w?.joint) add('joint', 'Самостоятельное', w.joint.sent, w.joint.sent ? work(w.joint) : w.joint.free ? 'по желанию' : 'с урока');
  if (w?.homework) {
    const t = open('homework'), h = w.homework;
    add('homework', 'Домашнее', h.sent && !t, h.sent ? work(h) + (t ? ', исправьте' : '') : h.free ? 'по желанию' : !h.deadline ? (h.locked ? 'после теста' : '') : h.deadline > Date.now() ? by(when(h.deadline)) : 'срок прошёл');
  } else if (l.homework) add('homework', 'Домашнее', !open('homework'), open('homework') ? `шагов ${l.homework.done} из ${l.homework.total}` : 'сдано');
  const s = soloOf(l);
  if (s) add('solo', 'Дополнительное', s.left <= 0, s.left <= 0 ? `+${s.got} очков` : s.got ? `ещё до ${s.left} очков` : `до ${SOLO} очков`);
  return out;
}
// Остановки урока, который впереди или идёт: has — что у него есть (cabinet.js next.has). Самостоятельное делают на самом уроке: отдельной остановки до него нет
export function nextSteps(next, when) {
  const h = next.has || {}, step = (k, name, note, state = 'todo') => ({ k, name, state, note });
  return [step('lesson', 'Урок', next.live ? 'идёт сейчас' : when(next.at), 'now'), h.test && step('test', 'Тест', 'после урока'),
    h.homework && step('homework', 'Домашнее', h.test ? 'после теста' : 'после урока'), h.solo && step('solo', 'Дополнительное', `до ${SOLO} очков`)].filter(Boolean);
}

// Слова дела: что сделать (head), одна строка как (say) и надпись на кнопке (go). Только про этот шаг: срок и следующие шаги видны
// на дорожке, повторять их незачем (docs/UX.md §5з80). Нет своих — берутся из самого дела
const DO = {
  lesson: { head: 'Посмотрите урок, который прошёл без вас', say: 'Чтобы дальше всё было понятно.' },
  test: { head: 'Пройдите тест', again: 'Пройдите тест ещё раз', say: 'Ответьте верно на все вопросы. Попыток сколько угодно, в оценку идёт первая.' },
  joint: { head: 'Сдайте самостоятельное задание', say: 'Доделайте то, что начали на уроке.', go: 'Открыть задание' },
  homework: { head: 'Сделайте домашнее задание', again: 'Исправьте домашнее задание', say: 'В браузере или в своём редакторе, как удобнее.', go: 'Открыть задание' },
  missed: { head: 'Повторите, что прошло без вас' },
};
export const wordsOf = (t) => { const d = DO[t.step] || {}, big = (s) => s && s[0].toUpperCase() + s.slice(1); return { head: (t.again && d.again) || d.head || t.title, go: d.go || t.btn, say: t.free ? 'По желанию: в первую неделю не обязательно.' : t.again || !d.say ? big(t.say || t.sub || '') : d.say }; };

const MARK = { done: '<svg viewBox="0 0 16 16" width="14" height="14"><path d="m3.5 8.4 3 3 6-6.6"/></svg>', next: '<svg viewBox="0 0 16 16" width="14" height="14"><path d="M4.5 14V2.5H12l-2 2.8 2 2.8H4.5"/></svg>' };
const SAY = { done: 'сделано', now: 'сейчас', todo: 'потом' };
// steps → список; строки уже безопасны: свои слова, даты и числа. tail: что под подписью последней остановки (ссылка «Не смогу быть»).
// open: какой шаг открыт под дорожкой (страница урока): тогда остановки нажимаются
export const trackHtml = (steps, tail = '', open = '') => `<ol class="me-track" aria-label="Шаги урока">${steps.map((s, i) => `<li data-s="${s.state}"${s.state === 'now' ? ' aria-current="step"' : ''}><i aria-hidden="true">${MARK[s.state] || ''}</i><b>${open ? `<button type="button" data-step="${s.k}" aria-pressed="${s.k === open}">${s.name}</button>` : s.name}</b><span>${s.note || ''}${SAY[s.state] ? `<span class="sr"> (${SAY[s.state]})</span>` : ''}</span>${i === steps.length - 1 ? tail : ''}</li>`).join('')}</ol>`;
