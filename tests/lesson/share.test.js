// Ссылка для саппорта: после урока — список «в классе / онлайн / не были» по секретной ссылке, живёт час.
// Без входа; только фамилии, имена и отметки (без кодов учеников, устройств, адресов); устаревшая и чужая — не открываются.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as share from '../../server/services/share.js';
import { getDb } from '../../server/db.js';

const SCHOOL = '77.88.1.10', HOME = '95.1.2.3';

test('ссылка для саппорта: список занятия по секретной ссылке, час, без лишнего', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    // группа без списка: ученики пишут фамилию и имя сами
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа для саппорта', students: '', position: 'js/21' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    await att.beat(code, { device: 'd1', name: 'асанова алина', visible: true }, SCHOOL);
    await att.beat(code, { device: 'd2', name: 'Беков Тимур', visible: true }, HOME);
    const db = await getDb();
    const m = await db.get('SELECT id FROM class_meetings WHERE room_code = ?', [code]);
    await call('POST', `/api/live/${code}/stop`, {});

    // «Сегодня» (20.11): пока ссылку не создавали — занятие «саппорту не отправлено», после — отправлено
    const shared = async () => (await call('GET', '/api/teacher/groups-overview')).data.find((x) => x.id === g.id).meeting.shared;
    assert.equal(await shared(), false, 'до ссылки — не отправлено');
    const r = await call('POST', `/api/teacher/meetings/${m.id}/share`, { hours: 1 });
    assert.equal(r.status, 200);
    assert.equal(await shared(), true, 'ссылку создали — отправлено');
    assert.match(r.data.path, /^\/share\/\?k=[A-Za-z0-9_-]{22}$/);
    assert.equal(r.data.phone, '996502004759', 'номер саппорта по умолчанию');
    const k = r.data.path.split('k=')[1];

    // саппорт открывает без входа
    const v = await (await fetch(server.address ? `http://localhost:${server.address().port}/api/share/${k}` : '')).json();
    assert.equal(v.group, 'Группа для саппорта');
    assert.equal(v.totals.inClass, 1); assert.equal(v.totals.online, 1);
    assert.deepEqual(v.students.map((s) => [s.name, s.place]).sort(), [['Асанова Алина', 'class'], ['Беков Тимур', 'online']]);
    const raw = JSON.stringify(v);
    for (const bad of ['d1', 'd2', SCHOOL, HOME, 'pin', 'evidence', 'studentId']) assert.ok(!raw.includes(bad), 'лишнего нет: ' + bad);

    // через час — устарела; чужой код — не найден; без входа ссылку не создать
    await assert.rejects(share.view(k, Date.now() + 61 * 60_000), (e) => e.status === 410);
    assert.equal((await fetch(`http://localhost:${server.address().port}/api/share/AAAAAAAAAAAAAAAAAAAAAA`)).status, 404);
    assert.equal((await fetch(`http://localhost:${server.address().port}/api/teacher/meetings/${m.id}/share`, { method: 'POST' })).status, 401);

    // другой номер саппорта
    assert.equal((await call('PUT', '/api/teacher/support-phone', { phone: '+996 555 12 34 56' })).data.phone, '996555123456');
    assert.equal((await call('POST', `/api/teacher/meetings/${m.id}/share`, {})).data.phone, '996555123456');
    assert.equal((await call('PUT', '/api/teacher/support-phone', { phone: '12' })).status, 400);
  } finally { server.close(); }
});

// 19.11 (Кирилл: «ссылку саппорту — в один клик с главной»): список групп отдаёт последнее занятие группы —
// идёт или уже закончилось (после урока «следующий урок» на главной уже другой, а ссылка нужна за прошедший)
test('главная: у группы — последнее занятие для «Ссылка саппорту», и во время урока, и после', async () => {
  const { call, server } = await startServer();
  try {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Группа главной', students: 'Асанова Алина', position: 'js/21' })).data;
  const other = (await call('POST', '/api/teacher/groups', { title: 'Без занятий', students: '', position: 'js/21' })).data;
  const ov = async () => Object.fromEntries((await call('GET', '/api/teacher/groups-overview')).data.map((x) => [x.id, x]));
  assert.equal((await ov())[g.id].meeting, null, 'занятий не было — пусто');
  const code = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id })).data.code;
  await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
  const live = (await ov())[g.id].meeting;
  assert.equal(live.lessonId, 'js/21'); assert.equal(live.live, true);
  assert.match(live.title, /^JavaScript #21\. /);
  await call('POST', `/api/live/${code}/stop`, {});
  const done = (await ov())[g.id].meeting;
  assert.equal(done.id, live.id); assert.equal(done.live, false); assert.ok(done.endedAt >= done.startedAt);
  assert.equal((await ov())[other.id].meeting, null, 'чужое занятие другой группе не показывается');
  assert.equal((await call('POST', `/api/teacher/meetings/${done.id}/share`, { hours: 1 })).status, 200, 'по нему создаётся ссылка саппорту');
  } finally { server.close(); }
});
