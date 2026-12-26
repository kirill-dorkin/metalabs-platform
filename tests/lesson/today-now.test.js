// «Сейчас» на главной: одно главное действие — по расписанию групп и состоянию занятий
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickNow, slots } from '../../web/app/today.js';

const MIN = 60_000;
// четверг 19.11.2026, 18:30 по часам этого компьютера; пара группы — чт 19:00
const now = new Date(2026, 10, 19, 18, 30).getTime();
const at = (h, m = 0) => new Date(2026, 10, 19, h, m).getTime();
const cur = [{ id: 'js/14', name: 'JavaScript #14', title: 'DOM: поиск элементов' }];
const g = (o = {}) => ({ id: 'g15', title: 'Группа 15', set: true, schedule: [{ d: 4, t: '19:00' }], current: cur, meeting: null, attention: 0, ...o });

test('расписание → начало пар по дням недели', () => {
  assert.ok(slots([{ d: 4, t: '19:00' }], now).includes(at(19)));
  assert.equal(slots([], now).length, 0);
});

test('урок идёт — «Вернуться к уроку» в трансляцию группы', () => {
  const r = pickNow([g({ meeting: { live: true, lessonId: 'js/14', name: 'JavaScript #14', startedAt: now - 34 * MIN } })], { 'js/14': [{ group: 'g15', code: 'ABC' }] }, now);
  assert.equal(r.kind, 'live'); assert.equal(r.label, 'Вернуться к уроку'); assert.equal(r.href, '/js/14/?live=ABC'); assert.match(r.sub, /34 мин/);
});

test('пара через 30 минут — «▶ Начать урок»; ссылки группы нет — на страницу урока этой группы', () => {
  const r = pickNow([g()], {}, now);
  assert.equal(r.kind, 'soon'); assert.equal(r.label, '▶ Начать урок'); assert.equal(r.href, '/teacher/l/js/14?g=g15'); assert.match(r.sub, /через 30 мин/);
  assert.equal(pickNow([g()], { 'js/14': [{ group: 'g15', code: 'XYZ' }] }, now).href, '/js/14/?live=XYZ');
});

test('пара началась 10 минут назад, а трансляции нет — всё ещё «Начать урок»', () => {
  assert.match(pickNow([g()], {}, at(19, 10)).sub, /пара началась в 19:00/);
});

// 28.11 (Кирилл: «не надо никуда данные … отправлять»): посещаемость CRM забирает сама — после урока «Отправить саппорту» нет
test('урок закончился — «Отправить саппорту» не предлагается, дальше следующее дело', () => {
  const m = { live: false, lessonId: 'js/14', name: 'JavaScript #14', startedAt: at(19), endedAt: at(20, 30) };
  const r = pickNow([g({ meeting: m, attention: 1 })], {}, at(20, 40));
  assert.equal(r.kind, 'care'); assert.equal(r.support, undefined);
});

test('урок уже был сегодня — «Начать урок» больше не предлагается', () => {
  const m = { live: false, shared: true, lessonId: 'js/13', name: 'JavaScript #13', startedAt: at(18, 20), endedAt: at(18, 29) };
  assert.notEqual(pickNow([g({ meeting: m })], {}, now).kind, 'soon');
});

test('нечего срочного — кому написать, потом «Подготовиться к уроку»', () => {
  const day = at(12);
  const r = pickNow([g({ attention: 2 }), g({ id: 'g16', title: 'Группа 16', attention: 3 })], {}, day);
  assert.equal(r.kind, 'care'); assert.match(r.title, /5 учеников/); assert.equal(r.href, '/teacher/groups/g16?tab=care');
  const p = pickNow([g()], {}, day);
  assert.equal(p.kind, 'prep'); assert.match(p.sub, /сегодня в 19:00/); assert.equal(p.href, '/teacher/l/js/14?g=g15&tab=prep');
});

test('у группы нет расписания — «Задать расписание» в её настройках', () => {
  const r = pickNow([g({ schedule: [] })], {}, now);
  assert.equal(r.kind, 'setup'); assert.equal(r.href, '/teacher/groups/g15?tab=settings');
});

// 21.11 «Пары сегодня» (docs/UX.md §5е): пары по расписанию и занятия сегодня — по времени, у каждой состояние и куда ведёт
test('пары сегодня: прошла (были N из M), идёт, началась без трансляции, следующая, дальше; пара без трансляции', async () => {
  const { todayPairs } = await import('../../web/app/today.js');
  const g17 = g({ id: 'g17', title: 'Группа 17', schedule: [{ d: 4, t: '17:00' }], meeting: { live: false, lessonId: 'js/12', name: 'JavaScript #12', title: 'JavaScript #12. Методы массивов', startedAt: at(17, 2), endedAt: at(18, 30), minutes: 88, here: 21, expected: 24 } });
  const g15 = g(); // чт 19:00, занятия ещё не было
  const g16 = g({ id: 'g16', title: 'Группа 16', schedule: [{ d: 4, t: '20:30' }] });
  const p = todayPairs([g17, g15, g16], at(18, 40));
  assert.deepEqual(p.map((x) => [x.group, x.state]), [['Группа 17', 'done'], ['Группа 15', 'next'], ['Группа 16', 'later']]);
  assert.equal(p[0].lesson, 'JavaScript #12. Методы массивов'); assert.equal(p[0].here, 21); assert.equal(p[0].expected, 24);
  assert.equal(p[0].href, '/teacher/l/js/12?g=g17&tab=lesson', 'прошла — к посещаемости этого урока');
  assert.equal(p[1].href, '/teacher/l/js/14?g=g15&tab=prep', 'следующая — подготовка');
  // 19:10 — пара 15 группы началась, трансляции нет: «началась», строка ведёт к уроку
  assert.equal(todayPairs([g15], at(19, 10))[0].state, 'due');
  assert.equal(todayPairs([g15], at(19, 10))[0].href, '/teacher/l/js/14?g=g15&tab=lesson');
  // 21:00 — пара прошла без трансляции
  assert.equal(todayPairs([g15], at(21))[0].state, 'missed');
  // урок идёт
  assert.equal(todayPairs([g({ meeting: { live: true, lessonId: 'js/14', name: 'JavaScript #14', startedAt: at(19, 1) } })], at(19, 30))[0].state, 'live');
});

test('пары сегодня: занятие не по расписанию — тоже в списке; короткая проверочная трансляция — не занятие', async () => {
  const { todayPairs } = await import('../../web/app/today.js');
  const off = g({ schedule: [], meeting: { live: false, lessonId: 'js/14', name: 'JavaScript #14', startedAt: at(11), endedAt: at(12, 20), minutes: 80 } });
  assert.deepEqual(todayPairs([off], at(13)).map((x) => x.state), ['done']);
  const test3 = g({ meeting: { live: false, lessonId: 'js/14', name: 'JavaScript #14', startedAt: at(10), endedAt: at(10, 3), minutes: 3 } });
  assert.deepEqual(todayPairs([test3], now).map((x) => x.state), ['next'], 'проверка утром — пара вечером всё ещё впереди');
});

test('короткая проверочная трансляция утром — вечером всё равно «▶ Начать урок», а не «Отправить саппорту»', () => {
  const m = { live: false, shared: false, lessonId: 'js/14', name: 'JavaScript #14', startedAt: at(10), endedAt: at(10, 3), minutes: 3 };
  assert.equal(pickNow([g({ meeting: m })], {}, now).kind, 'soon');
});

test('сегодня пар нет — следующая пара: день недели и время', async () => {
  const { nextPair } = await import('../../web/app/today.js');
  const n = nextPair([g({ schedule: [{ d: 1, t: '17:00' }] })], now); // чт → пн
  assert.equal(n.day, 'пн'); assert.equal(n.time, '17:00'); assert.equal(n.group, 'Группа 15');
  assert.equal(nextPair([g({ schedule: [] })], now), null, 'расписания нет ни у кого');
});

test('«Дела» не повторяют «Сейчас»: «Нужно внимание» — ни одной группы; саппорт и расписание — той же группы', async () => {
  const { inNow } = await import('../../web/app/today.js');
  const care = pickNow([g({ attention: 2 }), g({ id: 'g16', title: 'Группа 16', attention: 3 })], {}, at(12));
  assert.equal(care.kind, 'care');
  assert.ok(inNow(care, { kind: 'care', group: 'g15' }) && inNow(care, { kind: 'care', group: 'g16' }), 'сводка по всем — оба дела «Нужно внимание» лишние');
  assert.ok(!inNow(care, { kind: 'guests', group: 'g15' }));
  const setup = pickNow([g({ schedule: [] })], {}, now);
  assert.ok(inNow(setup, { kind: 'schedule', group: 'g15' })); assert.ok(!inNow(setup, { kind: 'schedule', group: 'g16' }));
});

// 22.11 (docs/TZ.md 3.2 п. 5): отменённая пара не показывается и не даёт «▶ Начать урок»; перенесённая — в новое время
test('отменённая пара — нет в «Парах сегодня» и в «Сейчас»; перенесённая — в новое время', async () => {
  const { todayPairs } = await import('../../web/app/today.js');
  const cancelled = g({ changes: [{ slot: at(19), kind: 'cancel', to: null }] });
  assert.deepEqual(todayPairs([cancelled], at(18, 40)), [], 'пары нет');
  assert.notEqual(pickNow([cancelled], {}, now).kind, 'soon', 'не «Начать урок»');
  const moved = g({ changes: [{ slot: at(19), kind: 'move', to: at(20, 30) }] });
  assert.deepEqual(todayPairs([moved], at(18, 40)).map((p) => p.at), [at(20, 30)]);
  assert.match(pickNow([moved], {}, at(20)).sub, /20:30/);
});

// 26.12, Кирилл (скриншот «Пары сегодня»: Fullstack-14 и Fullstack-15 в 19:00 двумя строками): «У меня, как у учителя тоже они
// объединенными должны отобразиться»
test('пары сегодня: группы, которые учатся вместе, — одна строка «A + B»; несвязанная группа в то же время — своей строкой', async () => {
  const { todayPairs } = await import('../../web/app/today.js');
  const a = g({ id: 'g14', title: 'Fullstack-14', jointWith: 'g15' }), b = g({ id: 'g15', title: 'Fullstack-15', jointWith: 'g14' }), c = g({ id: 'g18', title: 'Fullstack-18' });
  const p = todayPairs([a, b, c], at(18, 40));
  assert.deepEqual(p.map((x) => x.group).sort(), ['Fullstack-14 + Fullstack-15', 'Fullstack-18']);
});
