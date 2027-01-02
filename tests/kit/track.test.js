// Дорожка ученика (web/me/track.js, docs/UX.md §5з79): одно дело за раз, по порядку
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOLO, soloOf, nowOf, pastSteps, nextSteps, wordsOf } from '../../web/me/track.js';
import { RULES } from '../../server/services/points.js';

const now = Date.now(), day = 864e5, when = () => 'завтра в 19:00';
const solo = (done) => [{ part: 'solo', total: 3, done }];
const les = (id, x = {}) => ({ lessonId: id, name: id, parts: solo(0), test: '/quiz', testResult: { best: 100, passed: true }, att: { status: 'present' }, work: { joint: { sent: true, grade: 5 }, homework: { sent: true, grade: 4 } }, ...x });
const base = (x) => ({ tasks: [], lessons: [les('js/15')], next: { at: now + 2 * day }, live: false, left: null, ...x });

test('что делать сейчас: урок идёт, потом несданное, потом очки по желанию, потом следующий урок', () => {
  const t = { lesson: 'js/15', step: 'homework' };
  assert.equal(nowOf(base({ live: true, tasks: [t] })).kind, 'live');
  assert.equal(nowOf(base({ tasks: [t] })).t, t);
  assert.equal(nowOf(base()).kind, 'solo');
  assert.equal(nowOf(base({ lessons: [les('js/15', { parts: solo(3) })] })).kind, 'lesson', 'очки уже взяты');
  assert.equal(nowOf(base({ lessons: [] })).kind, 'lesson', 'новичок: первый урок впереди');
  assert.equal(nowOf(base({ left: { why: 'freeze' } })).kind, 'lesson', 'заморозка: никуда не зовём');
});
test('день урока: по желанию уступает уроку, несданное остаётся; подготовка к дальнему тестированию не загораживает дорожку', () => {
  const today = { at: now }, t = { lesson: 'js/15', step: 'test' };
  assert.equal(nowOf(base({ next: today }), now).kind, 'lesson');
  assert.equal(nowOf(base({ next: today, tasks: [{ ...t, free: true }] }), now).kind, 'lesson', 'первая неделя');
  assert.equal(nowOf(base({ next: today, tasks: [t] }), now).kind, 'task');
  assert.equal(nowOf(base({ tasks: [{ later: true }] })).kind, 'solo');
});
test('остановки урока: сделано, сейчас, потом; слова к делу', () => {
  const l = les('js/15', { testResult: null, work: { joint: { sent: false }, homework: { sent: false, locked: true } } });
  const tasks = [{ lesson: 'js/15', step: 'test' }, { lesson: 'js/15', step: 'joint' }, { lesson: 'js/14', step: 'homework' }];
  assert.deepEqual(pastSteps(l, tasks, 'test', when).map((s) => `${s.k} ${s.state} ${s.note}`), ['lesson done пройден', 'test now ', 'joint todo с урока', 'homework todo после теста', 'solo todo до 15 очков']);
  const fix = les('js/15', { work: { homework: { sent: true, grade: 3 } } });
  assert.deepEqual(pastSteps(fix, [{ lesson: 'js/15', step: 'homework', again: true }], 'homework', when)[2], { k: 'homework', name: 'Домашнее', state: 'now', note: 'оценка 3, исправьте' });
  const due = les('js/15', { work: { homework: { sent: false, deadline: now + day } } });
  assert.equal(pastSteps(due, [{ lesson: 'js/15', step: 'homework' }], 'homework', when)[2].note, 'завтра до 19:00');
  const noDue = les('js/15', { work: { homework: { sent: false, deadline: null } } });
  assert.equal(pastSteps(noDue, [{ lesson: 'js/15', step: 'homework' }], 'homework', when)[2].note, '', 'срока нет: не «срок прошёл»');
  assert.deepEqual(pastSteps(les('js/15'), [], 'missed', when)[0], { k: 'lesson', name: 'Урок', state: 'now', note: 'часть без вас' });
  assert.equal(pastSteps(les('js/15', { att: { status: 'absent' }, testResult: null }), [{ lesson: 'js/15', step: 'test' }], 'test', when)[0].state, 'todo', 'урок пропущен');
  assert.deepEqual(wordsOf({ step: 'homework', again: true, btn: 'x' }), { head: 'Исправьте домашнее задание', go: 'Открыть задание', say: '' });
  assert.deepEqual(wordsOf({ title: 'Тестирование', btn: 'Подготовиться' }), { head: 'Тестирование', go: 'Подготовиться', say: '' });
  assert.equal(wordsOf({ step: 'test', sub: 'ещё и срок' }).say, 'Ответьте верно на все вопросы. Попыток сколько угодно, в оценку идёт первая.', 'про свой шаг, срок на дорожке');
});
test('урок впереди: показаны только шаги, которые у него есть', () => {
  assert.deepEqual(nextSteps({ at: now, has: {} }, when).map((s) => s.k), ['lesson'], 'вводное занятие');
  assert.deepEqual(nextSteps({ at: now, has: { test: true, homework: true, solo: true } }, when).map((s) => s.k), ['lesson', 'test', 'homework', 'solo']);
});
test('обещанные очки за дополнительное задание те же, что считает сервер', () => {
  assert.equal(SOLO, RULES.solo.max);
  assert.deepEqual([soloOf({ parts: solo(1) }), soloOf({ parts: [] }), soloOf(undefined)], [{ got: 5, left: 10 }, null, null]);
});

// 02.01 (Кирилл: «стимул… практиковаться каждый день»; docs/UX.md §5з85)
test('всё сдано, а сегодня ещё не занимался: практика на сегодня; в день урока, на заморозке и когда день засчитан не зовём', () => {
  const done = (more) => base({ lessons: [les('js/15', { parts: solo(3) })], day: { got: 2, need: 5 }, ...more }), now = Date.parse('2027-01-20T10:00:00Z');
  assert.equal(nowOf(done()).kind, 'daily');
  assert.equal(nowOf(done({ day: { got: 5, need: 5 } })).kind, 'lesson');
  assert.equal(nowOf(done({ day: null })).kind, 'lesson', 'ознакомительная неделя');
  assert.equal(nowOf(done({ left: { why: 'freeze' } })).kind, 'lesson');
  assert.equal(nowOf(done({ next: { at: now + 3600e3 } }), now).kind, 'lesson', 'сегодня урок');
  assert.equal(nowOf(base({ day: { got: 0, need: 5 } })).kind, 'solo', 'сначала дополнительное задание');
});
