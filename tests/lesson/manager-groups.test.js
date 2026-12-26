// 22.12, Кирилл: «надо, что бы менеджер имел возможность создания групп и полный контроль». Группы из CRM не приходят
// (ТЗ CRM: в событиях нет курса и группы), учеников в группы ставит менеджер: значит, и группы заводит он.
// Сценарий: docs/SCENARIOS.md «Менеджер заводит группу и управляет ею»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as groups from '../../server/services/groups.js';

const SLOT = (days, t) => [...days].map((d) => ({ d: Number(d), t }));

function client(base) {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}

test('менеджер создаёт группу с учителем и расписанием, переименовывает, добавляет учеников, отправляет в архив; учителю это закрыто', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const [mgr, teacher] = [client(base), client(base)];
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const acc = {};
    for (const [login, name, role] of [['mg-t', 'Нур Учитель', 'teacher'], ['mg-m', 'Айгерим', 'manager']]) acc[login] = (await owner('POST', '/api/teacher/staff', { name, login, role })).data;
    await mgr('POST', '/api/teacher/login', { login: 'mg-m', password: acc['mg-m'].password });
    await teacher('POST', '/api/teacher/login', { login: 'mg-t', password: acc['mg-t'].password });

    assert.equal((await teacher('POST', '/api/manager/groups', { title: 'Чужая', position: 'html/01' })).status, 403, 'учитель групп не заводит');
    assert.equal((await mgr('POST', '/api/manager/groups', { title: 'Группа 30', position: 'нет/такого' })).status, 400, 'урок из программы');
    // 24.12, Кирилл: «Только ученики из crm могут состоять в группах» — имена списком менеджер не вписывает (ставит по коду CRM: tests/lesson/crm-groups.test.js)
    assert.equal((await mgr('POST', '/api/manager/groups', { title: 'Группа 30', position: 'html/01', students: 'Асанова Алина' })).status, 400, 'имена списком — нет');
    const made = await mgr('POST', '/api/manager/groups', { title: 'Группа 30', position: 'html/01', teacherId: acc['mg-t'].id, schedule: SLOT('246', '19:00') });
    assert.equal(made.status, 200, JSON.stringify(made.data));
    const id = made.data.id;
    assert.equal((await mgr('POST', '/api/manager/groups', { title: 'группа 30', position: 'html/01' })).status, 409, 'название не повторяется');

    const list = (await mgr('GET', '/api/manager/groups')).data;
    const g = list.groups.find((x) => x.id === id);
    assert.deepEqual([g.title, g.teacherId, g.count, g.schedule.length], ['Группа 30', acc['mg-t'].id, 0, 3]);
    // 26.12: на каком уроке группа, видно в списке и на странице группы
    assert.deepEqual([g.unplaced, g.lesson.id, g.lesson.name], [false, 'html/01', 'HTML&CSS #1']);
    assert.ok(list.teachers.some((t) => t.id === acc['mg-t'].id) && !list.teachers.some((t) => t.id === acc['mg-m'].id), 'выбор учителя — только учителя');
    assert.deepEqual((await teacher('GET', '/api/teacher/groups')).data.map((x) => x.title), ['Группа 30'], 'группа сразу у учителя');

    assert.equal((await mgr('PATCH', `/api/manager/groups/${id}`, { title: 'Группа 30 (вечер)' })).status, 200);
    assert.equal((await mgr('PUT', `/api/manager/groups/${id}/schedule`, { schedule: SLOT('135', '17:00') })).status, 200);
    assert.equal((await mgr('PUT', `/api/manager/groups/${id}/schedule`, { schedule: [{ d: 6, t: '11:00' }] })).status, 400, 'только пн-ср-пт или вт-чт-сб в 17:00 или 19:00');
    assert.equal((await mgr('POST', `/api/manager/groups/${id}/students`, { students: 'Кимов Олег' })).status, 400, '«Добавить учеников» по именам — нет');
    await groups.addStudents(id, { students: 'Асанова Алина\nБеков Тимур\nКимов Олег' }); // старый список группы — напрямую
    const one = (await mgr('GET', `/api/manager/groups/${id}`)).data;
    assert.deepEqual([one.title, one.schedule, one.students.map((s) => s.fullName)], ['Группа 30 (вечер)', SLOT('135', '17:00'), ['Асанова Алина', 'Беков Тимур', 'Кимов Олег']]);

    assert.deepEqual([one.unplaced, one.lesson.id, one.jointTitle], [false, 'html/01', null]);
    const bare = await groups.create({ title: 'Без урока' });
    assert.equal((await mgr('PATCH', `/api/manager/groups/${bare.id}`, { jointWith: null })).status, 200);
    const empty = (await mgr('GET', `/api/manager/groups/${bare.id}`)).data;
    assert.deepEqual([empty.unplaced, empty.lesson], [true, null], 'урок не указан: не «курс пройден»');
    await groups.setJoint(bare.id, id);
    assert.equal((await mgr('GET', `/api/manager/groups/${bare.id}`)).data.jointTitle, 'Группа 30 (вечер)', 'с кем учится вместе');
    await groups.setJoint(bare.id, null);

    assert.equal((await mgr('PATCH', `/api/manager/groups/${id}`, { archived: true })).status, 200);
    assert.equal((await mgr('GET', '/api/manager/groups')).data.groups.some((x) => x.id === id), false, 'в архиве — не в списке');
    assert.equal((await mgr('GET', '/api/manager/groups?archived=1')).data.groups.find((x) => x.id === id)?.archived, true, '«Показать группы в архиве»');
    assert.equal((await mgr('PATCH', `/api/manager/groups/${id}`, { archived: false })).status, 200, 'вернуть из архива');
  } finally { server.close(); }
});

// 22.12, Кирилл: «У нас только 2 аудитории. И дни только либо пн-ср-пт или вт-чт-сб. Время тоже только либо 17:00-18:30 либо
// 19:00-20:30 надо что бы при создании только свободное расписание у менеджера было»
test('расписание группы у менеджера: 4 смены, в каждой 2 аудитории; занятая смена не выбирается', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const mgr = client(base);
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const m = (await owner('POST', '/api/teacher/staff', { name: 'Айгерим', login: 'sl-m', role: 'manager' })).data;
    await mgr('POST', '/api/teacher/login', { login: 'sl-m', password: m.password });
    const free = async (path = '/api/manager/groups') => (await mgr('GET', path)).data.slots.filter((s) => s.free).map((s) => s.id);
    assert.deepEqual(await free(), ['135-17:00', '135-19:00', '246-17:00', '246-19:00']);

    const a = (await mgr('POST', '/api/manager/groups', { title: 'Смена А', position: 'html/01', schedule: SLOT('246', '19:00') })).data;
    const b = await mgr('POST', '/api/manager/groups', { title: 'Смена Б', position: 'html/01', schedule: SLOT('246', '19:00') });
    assert.equal(b.status, 200, 'вторая аудитория свободна');
    assert.deepEqual(await free(), ['135-17:00', '135-19:00', '246-17:00'], 'обе аудитории заняты — смены нет в выборе');
    const c = await mgr('POST', '/api/manager/groups', { title: 'Смена В', position: 'html/01', schedule: SLOT('246', '19:00') });
    assert.equal(c.status, 409, 'третья группа в то же время не создаётся');
    assert.equal((await mgr('GET', '/api/manager/groups')).data.groups.some((g) => g.title === 'Смена В'), false, 'и группа не появилась');
    assert.equal((await mgr('POST', '/api/manager/groups', { title: 'Смена Г', position: 'html/01', schedule: [{ d: 2, t: '19:00' }] })).status, 400, 'только все три дня');

    assert.ok((await free(`/api/manager/groups/${a.id}`)).includes('246-19:00'), 'своя смена у группы остаётся в выборе');
    assert.equal((await mgr('PUT', `/api/manager/groups/${a.id}/schedule`, { schedule: SLOT('246', '19:00') })).status, 200, 'сохранить своё же время');
    assert.equal((await mgr('PATCH', `/api/manager/groups/${b.data.id}`, { archived: true })).status, 200);
    assert.ok((await free()).includes('246-19:00'), 'группа в архиве аудиторию не занимает');
  } finally { server.close(); }
});
