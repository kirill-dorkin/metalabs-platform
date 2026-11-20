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
  assert.equal(r.kind, 'soon'); assert.equal(r.label, '▶ Начать урок'); assert.equal(r.href, '/teacher/#/l/js/14?g=g15'); assert.match(r.sub, /через 30 мин/);
  assert.equal(pickNow([g()], { 'js/14': [{ group: 'g15', code: 'XYZ' }] }, now).href, '/js/14/?live=XYZ');
});

test('пара началась 10 минут назад, а трансляции нет — всё ещё «Начать урок»', () => {
  assert.match(pickNow([g()], {}, at(19, 10)).sub, /пара началась в 19:00/);
});

test('урок закончился, саппорту не отправлено — «Отправить саппорту»; отправлено — дальше', () => {
  const m = { live: false, lessonId: 'js/14', name: 'JavaScript #14', startedAt: at(19), endedAt: at(20, 30) };
  const r = pickNow([g({ meeting: m })], {}, at(20, 40));
  assert.equal(r.kind, 'support'); assert.equal(r.support, 'g15');
  assert.notEqual(pickNow([g({ meeting: { ...m, shared: true } })], {}, at(20, 40)).kind, 'support');
});

test('урок уже был сегодня — «Начать урок» больше не предлагается', () => {
  const m = { live: false, shared: true, lessonId: 'js/13', name: 'JavaScript #13', startedAt: at(18, 20), endedAt: at(18, 29) };
  assert.notEqual(pickNow([g({ meeting: m })], {}, now).kind, 'soon');
});

test('нечего срочного — кому написать, потом «Подготовиться к уроку»', () => {
  const day = at(12);
  const r = pickNow([g({ attention: 2 }), g({ id: 'g16', title: 'Группа 16', attention: 3 })], {}, day);
  assert.equal(r.kind, 'care'); assert.match(r.title, /5 учеников/); assert.equal(r.href, '/teacher/#/groups/g16?tab=care');
  const p = pickNow([g()], {}, day);
  assert.equal(p.kind, 'prep'); assert.match(p.sub, /сегодня в 19:00/); assert.equal(p.href, '/teacher/#/l/js/14?g=g15&tab=prep');
});

test('у группы нет расписания — «Задать расписание» в её настройках', () => {
  const r = pickNow([g({ schedule: [] })], {}, now);
  assert.equal(r.kind, 'setup'); assert.equal(r.href, '/teacher/#/groups/g15?tab=settings');
});

test('неделя группы: прошедшее занятие, пропущенная пара, будущие пары — уроки по порядку', async () => {
  const { weekOf } = await import('../../web/app/today.js');
  const mon = new Date(2026, 10, 16).getTime(); // пн 16.11
  const sched = [{ d: 2, t: '19:00' }, { d: 4, t: '19:00' }, { d: 6, t: '19:00' }]; // вт, чт, сб
  const met = [{ lessonId: 'js/13', startedAt: new Date(2026, 10, 17, 19, 2).getTime() }]; // вт — провели
  const up = [{ id: 'js/14' }, { id: 'js/15' }, { id: 'js/16' }];
  // сейчас: пт 20.11, 12:00 — чт пропущен, сб — следующий урок js/14
  const w = weekOf(sched, met, up, mon, new Date(2026, 10, 20, 12).getTime());
  assert.deepEqual(w.map((x) => [new Date(x.at).getDay(), x.meeting ? 'было' : x.missed ? 'не было' : x.lesson.id]), [[2, 'было'], [4, 'не было'], [6, 'js/14']]);
  // следующая неделя: уроки продолжаются по порядку
  const w2 = weekOf(sched, met, up, mon + 7 * 864e5, new Date(2026, 10, 20, 12).getTime());
  assert.deepEqual(w2.map((x) => x.lesson.id), ['js/15', 'js/16']);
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
  assert.equal(p[0].href, '/teacher/#/l/js/12?g=g17&tab=lesson', 'прошла — к посещаемости этого урока');
  assert.equal(p[1].href, '/teacher/#/l/js/14?g=g15&tab=prep', 'следующая — подготовка');
  // 19:10 — пара 15 группы началась, трансляции нет: «началась», строка ведёт к уроку
  assert.equal(todayPairs([g15], at(19, 10))[0].state, 'due');
  assert.equal(todayPairs([g15], at(19, 10))[0].href, '/teacher/#/l/js/14?g=g15&tab=lesson');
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
  const sup = { kind: 'support', support: 'g15' };
  assert.ok(inNow(sup, { kind: 'support', group: 'g15' })); assert.ok(!inNow(sup, { kind: 'support', group: 'g16' }));
  const setup = pickNow([g({ schedule: [] })], {}, now);
  assert.ok(inNow(setup, { kind: 'schedule', group: 'g15' })); assert.ok(!inNow(setup, { kind: 'schedule', group: 'g16' }));
});

// 21.11 «Расписание»: неделя по дням — те же состояния, что в «Парах сегодня»; ссылки — туда, где с парой работают
test('расписание недели: прошла (были N из M), не было, идёт, следующая, впереди; «следующая» — только на текущей неделе', async () => {
  const { weekView } = await import('../../web/app/today.js');
  const mon = new Date(2026, 10, 16).getTime(); // пн 16.11
  const sched = [{ d: 2, t: '19:00' }, { d: 4, t: '19:00' }, { d: 6, t: '19:00' }]; // вт, чт, сб
  const up = [{ id: 'js/14', name: 'JavaScript #14', title: 'DOM: поиск элементов' }, { id: 'js/15', name: 'JavaScript #15', title: 'DOM: изменение страницы' }];
  const met = [{ lessonId: 'js/13', name: 'JavaScript #13', startedAt: new Date(2026, 10, 17, 19, 2).getTime(), here: 21, expected: 24 }];
  const nowThu = new Date(2026, 10, 19, 19, 30).getTime(); // чт 19:30 — урок идёт
  const row = { g: g({ schedule: sched, meeting: { live: true, lessonId: 'js/14', name: 'JavaScript #14', startedAt: new Date(2026, 10, 19, 19, 1).getTime() } }), upcoming: up, meetings: met };
  const w = weekView([row], mon, nowThu);
  assert.equal(w.length, 7);
  const st = w.flatMap((d) => d.items.map((i) => [new Date(i.at).getDay(), i.state]));
  assert.deepEqual(st, [[2, 'done'], [4, 'live'], [6, 'next']]);
  const done = w[1].items[0];
  assert.equal(done.here, 21); assert.equal(done.href, '/teacher/#/l/js/13?g=g15&tab=lesson');
  assert.equal(w[3].items[0].href, '/teacher/#/l/js/14?g=g15&tab=lesson', 'идёт — в урок');
  assert.equal(w[5].items[0].href, '/teacher/#/l/js/15?g=g15&tab=prep', 'следующая — подготовка следующего урока по программе');
  assert.ok(w[3].today && w[0].past && !w[4].past);
  // пятница 12:00: четверг без трансляции — «не было»
  const noLive = { ...row, g: g({ schedule: sched }) };
  assert.deepEqual(weekView([noLive], mon, new Date(2026, 10, 20, 12).getTime()).flatMap((d) => d.items.map((i) => i.state)), ['done', 'missed', 'next']);
  // группа появилась в платформе в среду: вторник до этого — не «трансляции не было», его просто нет
  const late = { ...noLive, g: g({ schedule: sched, createdAt: new Date(2026, 10, 18).getTime() }), meetings: [] };
  assert.deepEqual(weekView([late], mon, new Date(2026, 10, 20, 12).getTime()).flatMap((d) => d.items.map((i) => [new Date(i.at).getDay(), i.state])), [[4, 'missed'], [6, 'next']]);
  // следующая неделя: «следующая» не ставится
  assert.ok(!weekView([noLive], mon + 7 * 864e5, new Date(2026, 10, 20, 12).getTime()).some((d) => d.items.some((i) => i.state === 'next')));
});
