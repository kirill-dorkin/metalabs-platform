// Память навыков и тренировка на сегодня (docs/ENGINE-TZ.md, разделы 6 и 7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mini } from './fixture.js';
import { compile } from '../../engine/kit/pack.js';
import { skillState, states, calibrate, memoryChecks } from '../../engine/kit/memory.js';
import { today, summary, pickItem, PER_DAY } from '../../engine/kit/queue.js';

const DAY = 864e5, T0 = Date.UTC(2026, 10, 2, 6); // понедельник, полдень в Бишкеке
const DAYS = [7, 21, 63, 189];
const fact = { proof: 'pick' }, doing = { proof: 'write' };
const ev = (day, ok = true, how = 'pick', more = {}) => ({ at: T0 + day * DAY, ok, how, ...more });
const at = (events, skill, day) => skillState(events, skill, DAYS, T0 + day * DAY);

test('память: не начат → знакомство; навык годен 7 дней', () => {
  assert.equal(at([], fact, 0).level, 'new');
  const s = at([ev(0)], fact, 1);
  assert.equal(s.level, 'intro');
  assert.equal(s.confirmed, true);
  assert.equal(s.validUntil, T0 + 7 * DAY);
  assert.equal(s.due, false);
});

test('память: срок истёк → «пора подтвердить», в числе подтверждённых навык не считается', () => {
  const s = at([ev(0)], fact, 8);
  assert.equal(s.expired, true);
  assert.equal(s.due, true);
  assert.equal(s.confirmed, false);
  assert.equal(s.level, 'intro', 'уровень не обнуляется: навык нужно подтвердить, а не учить заново');
  assert.equal(at([ev(0)], fact, 14).overdue, 1, 'просрочен на один срок');
});

test('память: подтвердил после середины срока → следующая ступень и срок втрое длиннее', () => {
  const s = at([ev(0), ev(4)], fact, 5);
  assert.equal(s.level, 'consolidating');
  assert.equal(s.validUntil, T0 + (4 + 21) * DAY);
  const m = at([ev(0), ev(7), ev(28)], fact, 29);
  assert.equal(m.level, 'mastered');
  assert.equal(m.validUntil, T0 + (28 + 63) * DAY, 'у «освоен» тоже есть срок годности');
  assert.equal(at([ev(0), ev(7), ev(28), ev(91), ev(280), ev(470)], fact, 471).validUntil, T0 + (470 + 189) * DAY, 'дальше срок не растёт: последний из паспорта');
});

test('память: три ответа за три дня не делают навык «освоенным»: ранний ответ это тренировка', () => {
  const s = at([ev(0), ev(1), ev(2), ev(3)], fact, 3);
  assert.equal(s.level, 'intro');
  assert.equal(s.validUntil, T0 + 7 * DAY, 'срок не сдвигается: иначе ежедневная тренировка никогда не дала бы следующую ступень');
});

test('память: ошибка → «не получается», проверка сразу, ступень на одну ниже; история не обнуляется', () => {
  const s = at([ev(0), ev(7), ev(28), ev(40, false)], fact, 40);
  assert.equal(s.level, 'weak');
  assert.equal(s.due, true);
  assert.equal(s.stage, 2);
  assert.equal(at([ev(0), ev(7), ev(28), ev(40, false), ev(40, false, 'pick'), ev(41, false)], fact, 41).stage, 2, 'несколько ошибок подряд это одна потеря ступени');
  const back = at([ev(0), ev(7), ev(28), ev(40, false), ev(41)], fact, 41);
  assert.equal(back.level, 'consolidating');
  assert.equal(back.validUntil, T0 + (41 + 21) * DAY);
  assert.equal(at([ev(0, false), ev(1)], fact, 1).level, 'intro', 'ошибся на первом же ответе, потом ответил верно');
});

test('память: навык «делать руками» выбором не подтверждается, только написанным', () => {
  const picked = at([ev(0, true, 'pick')], doing, 0);
  assert.equal(picked.level, 'seen');
  assert.equal(picked.confirmed, false);
  assert.equal(picked.rung, 'build', 'лестница: после «узнал» следующим дать «собрал»');
  assert.equal(at([ev(0, true, 'pick'), ev(0, true, 'build')], doing, 0).rung, 'write');
  const wrote = at([ev(0, true, 'pick'), ev(0, true, 'build'), ev(0, true, 'write')], doing, 0);
  assert.equal(wrote.level, 'intro');
  assert.equal(wrote.confirmed, true);
  assert.equal(at([ev(0, true, 'make')], doing, 0).level, 'intro', 'сделал в задании практики: тоже подтверждение');
  // ошибся на «написал» → ступень ниже: сначала «собрал»
  assert.equal(at([ev(0, true, 'write'), ev(8, false, 'write')], doing, 8).rung, 'build');
});

test('память: повтор того же упражнения в тот же день не подтверждает (это память на ответ)', () => {
  const s = at([ev(0, false), ev(0, true, 'pick', { retry: true })], fact, 0);
  assert.equal(s.level, 'weak');
  assert.equal(s.right, 1);
});

test('память: состояния всех навыков ученика считаются из общей ленты ответов', () => {
  const { pack } = compile(mini());
  const st = states(pack, [{ skill: 'tea.water', ...ev(0) }, { skill: 'tea.pot', ...ev(0, false) }, { skill: 'нет-такого', ...ev(0) }], T0 + DAY);
  assert.deepEqual(Object.keys(st), ['tea.water', 'tea.pot']);
  assert.equal(st['tea.water'].level, 'intro');
  assert.equal(st['tea.pot'].level, 'weak');
});

test('калибровка сроков: держится меньше 85% → срок короче; больше → длиннее; мало данных → не трогаем', () => {
  const checks = (stage, days, okShare, n) => Array.from({ length: n }, (_, i) => ({ stage, days, ok: i < Math.round(n * okShare) }));
  assert.deepEqual(calibrate(checks(1, 7, 0.85, 40), DAYS).days, DAYS, 'ровно цель: срок тот же');
  const shorter = calibrate(checks(1, 7, 0.7, 40), DAYS);
  assert.equal(shorter.days[0], 4, 'при 70% верных период полураспада 13,6 дня: к 85% срок 3,2 дня, но не короче половины исходного');
  assert.deepEqual(shorter.changes, [{ stage: 1, was: 7, now: 4, answers: 40, rate: 70 }]);
  assert.equal(calibrate(checks(1, 7, 0.975, 40), DAYS).days[0], 14, 'не длиннее чем вдвое');
  assert.equal(calibrate(checks(1, 7, 0.9, 40), DAYS).days[0], 11);
  assert.deepEqual(calibrate(checks(1, 7, 0.5, 29), DAYS).days, DAYS, 'меньше 30 ответов: норму по малому числу наблюдений не меняем');
  assert.deepEqual(calibrate(checks(2, 21, 0.2, 40), [7, 12, 63, 189]).days, [7, 8, 63, 189], 'сроки остаются по возрастанию');
  assert.equal(calibrate(checks(1, 7, 1, 40), DAYS).days[0], 14, 'все ответили верно: период не вычислить, срок до верхней границы');
});

test('калибровка: в расчёт идут только проверки памяти «в срок», ранние ответы и повторы нет', () => {
  const { pack } = compile(mini());
  const a = (day, ok, more = {}) => ({ skill: 'tea.water', ...ev(day, ok, 'pick', more) });
  const list = memoryChecks(pack, [[a(0, true), a(1, true), a(8, true), a(30, false), a(30, true, { retry: true })]]);
  assert.deepEqual(list, [{ stage: 1, days: 8, ok: true }, { stage: 2, days: 22, ok: false }]);
});

// ───────── тренировка на сегодня
const { pack } = compile(mini());
const ok1 = (skill, day, how = 'pick') => ({ skill, ...ev(day, true, how) });

test('тренировка: новые навыки пройденных уроков, не больше дневной порции', () => {
  const t = today(pack, { taught: ['tea/01'], seed: 'u1' });
  assert.equal(t.items.length, 2);
  assert.deepEqual(new Set(t.items.map((i) => i.skill)), new Set(['tea.water', 'tea.pot']));
  assert.ok(t.items.every((i) => i.why === 'новое'));
  assert.equal(t.minutes, 1);
  assert.equal(today(pack, { taught: [], seed: 'u1' }).done, true, 'уроков ещё не было: тренировать нечего');
});

test('тренировка: порядок: не получается → нужно к следующему уроку → истёк срок → новое', () => {
  const answers = [ok1('tea.water', 0), { skill: 'tea.pot', ...ev(0, false) }];
  const st = states(pack, answers, T0 + 9 * DAY); // вода: срок истёк; заварник: не получается
  const t = today(pack, { states: st, taught: ['tea/01'], seed: 'u1' });
  assert.deepEqual(t.items.map((i) => [i.skill, i.why]), [['tea.pot', 'не получается'], ['tea.water', 'пора подтвердить']]);
  // следующий урок стоит на заварнике, а заварник на воде: к уроку нужно всё до корня, и идёт оно по порядку программы (основа первой)
  const t2 = today(pack, { states: states(pack, [ok1('tea.water', 0)], T0 + 9 * DAY), taught: ['tea/01'], next: 'tea/02', seed: 'u1' });
  assert.deepEqual(t2.items.map((i) => [i.skill, i.why]), [['tea.water', 'нужно к следующему уроку'], ['tea.pot', 'нужно к следующему уроку']]);
  // новичок, который пришёл позже: ответов нет вовсе. Тренажёр даёт ему то же: всё, на чём стоит ближайший урок, от основы
  const late = today(pack, { states: {}, taught: ['tea/01'], next: 'tea/02', seed: 'u2' });
  assert.deepEqual(late.items.map((i) => [i.skill, i.why]), [['tea.water', 'нужно к следующему уроку'], ['tea.pot', 'нужно к следующему уроку']]);
  // неделя перед тестированием: его навыки вперёд
  const t3 = today(pack, { states: st, taught: ['tea/01', 'tea/02'], focus: ['tea/02'], seed: 'u1' });
  assert.equal(t3.items[1].why, 'к тестированию');
});

test('тренировка: дополнительный навык приходит только тому, кто его уже встречал (быстрой группе его не объясняли)', () => {
  const s = mini();
  s.skills.push({ id: 'tea.cups', title: 'Чашки', can: 'Подбирает чашки под сорт чая', kind: 'rule', needs: ['tea.pot'], extra: true });
  s.lessons[0].skills.push('tea.cups');
  s.lessons[0].scenes.push({ id: 'cups', skills: ['tea.cups'], role: 'model', type: 'theory', minutes: 5, must: true, title: 'Чашки' });
  s.lessons[0].items.push(...['c1', 'c2'].map((id) => ({ id, skill: 'tea.cups', type: 'choice', text: 'Вопрос ' + id, options: ['да', 'нет', 'иногда'], correct: 0, explain: 'Потому что да.' })));
  const P = compile(s).pack;
  const fast = today(P, { states: {}, taught: ['tea/01'], seed: 'u1' });
  assert.deepEqual(fast.items.map((i) => i.skill).sort(), ['tea.pot', 'tea.water'], 'ученик быстрой группы: дополнительного навыка в тренировке нет');
  assert.equal(summary(P, { states: {}, taught: ['tea/01'] }).total, 2, 'и в счёте «подтверждено N из M» его нет');
  const met = states(P, [{ skill: 'tea.cups', ...ev(0, false) }], T0 + DAY);
  assert.deepEqual(today(P, { states: met, taught: ['tea/01'], seed: 'u1' }).items[0], { item: today(P, { states: met, taught: ['tea/01'], seed: 'u1' }).items[0].item, skill: 'tea.cups', why: 'не получается' }, 'группа брала второе занятие: навык у ученика в тренировке');
  assert.equal(summary(P, { states: met, taught: ['tea/01'] }).total, 3);
});

test('тренировка: всё подтверждено и ничего не истекло → на сегодня всё', () => {
  const answers = [ok1('tea.water', 0), ok1('tea.pot', 0)];
  const st = states(pack, answers, T0 + DAY);
  const t = today(pack, { states: st, taught: ['tea/01'], seed: 'u1' });
  assert.deepEqual(t.items, []);
  assert.equal(t.done, true);
  assert.deepEqual(summary(pack, { states: st, taught: ['tea/01'], now: T0 + DAY }), { total: 2, confirmed: 2, due: 0, soon: 0, levels: { intro: 2 } });
  assert.equal(summary(pack, { states: states(pack, answers, T0 + 5 * DAY), taught: ['tea/01'], now: T0 + 5 * DAY }).soon, 2, 'срок истекает до следующего урока (3 урока в неделю: ближайшие 2,3 дня)');
  const later = summary(pack, { states: states(pack, answers, T0 + 9 * DAY), taught: ['tea/01'], now: T0 + 9 * DAY });
  assert.equal(later.confirmed, 0, 'сроки истекли: цифра прогресса уменьшилась');
  assert.equal(later.due, 2);
});

test('тренировка: дела не копятся: сверх дневной порции ученик видит «ещё есть», а не список долгов', () => {
  const t = today(pack, { taught: ['tea/01'], spent: 10, seed: 'u1' });
  assert.deepEqual(t.items, []);
  assert.equal(t.more, 2);
  assert.equal(t.done, false);
  assert.equal(today(pack, { taught: ['tea/01'], spent: 10, extra: true, seed: 'u1' }).items.length, 2, '«ещё» сверх порции по желанию ученика');
  assert.equal(today(pack, { taught: ['tea/01'], spent: 9.5, seed: 'u1' }).items.length, 1);
  // следующее по порядку упражнение не помещается в остаток дня: порция закончена, упражнение попроще вне очереди не подставляется
  const tail = today(pack, { states: states(pack, [ok1('tea.brew', 0, 'build')], T0), taught: ['tea/01', 'tea/02'], spent: 9, seed: 'u1' }); // урок 2 последний: его навык идёт первым
  assert.deepEqual([tail.items.length, tail.more], [0, 3], 'первым идёт «написать» на 1,5 минуты, а осталась одна');
});

test('тренировка: один навык не больше трёх раз в день; упражнение то, которое видел давнее всего', () => {
  assert.equal(PER_DAY, 3);
  const t = today(pack, { taught: ['tea/01'], answered: { 'tea.water': 3 }, seed: 'u1' });
  assert.deepEqual(t.items.map((i) => i.skill), ['tea.pot']);
  assert.equal(pickItem(pack, 'tea.water', 'pick', { seen: { 'tea/01#w1': 5 } }).id, 'tea/01#w2');
  assert.equal(pickItem(pack, 'tea.water', 'pick', { seen: { 'tea/01#w1': 5, 'tea/01#w2': 9 } }).id, 'tea/01#w1');
  // сегодня на упражнение уже отвечали: даётся другое, даже с соседней ступени; других нет: тогда повтор
  assert.equal(pickItem(pack, 'tea.brew', 'build', { avoid: ['tea/02#b1'] }).id, 'tea/02#b2');
  assert.equal(pickItem(pack, 'tea.brew', 'build', { avoid: ['tea/02#b1', 'tea/02#b2'] }).id, 'tea/02#b1');
  assert.equal(today(pack, { taught: ['tea/01'], avoid: ['tea/01#w1'], seed: 'u1' }).items.find((i) => i.skill === 'tea.water').item, 'tea/01#w2');
});

test('тренировка: лестница: нужной ступени нет → ближайшая; после «собрал» даётся «написал»', () => {
  assert.equal(pickItem(pack, 'tea.brew', 'pick').id, 'tea/02#b1', 'упражнений «узнал» у навыка нет: даём «собрал», а не сразу «написал»');
  assert.equal(pickItem(pack, 'tea.brew', 'write').id, 'tea/02#b2');
  const st = states(pack, [ok1('tea.brew', 0, 'build')], T0);
  assert.equal(st['tea.brew'].level, 'seen');
  assert.equal(today(pack, { states: st, taught: ['tea/02'], seed: 'u1' }).items[0].item, 'tea/02#b2');
});
