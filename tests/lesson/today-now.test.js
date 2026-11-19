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

test('урок закончился, саппорту не отправлено — «Отправить ссылку саппорту»; отправлено — дальше', () => {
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
  assert.equal(r.kind, 'care'); assert.match(r.title, /5 учеников/); assert.equal(r.href, '/teacher/#/groups/g16?tab=progress');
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
