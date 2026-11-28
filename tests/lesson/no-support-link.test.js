// 28.11 (Кирилл: «Если всё у нас в LMS, зачем под старую CRM адаптация… "Для CRM" или "отправить саппорту"»; docs/UX.md §5з25):
// посещаемость видна учителю и руководителю на платформе, CRM забирает её сама (docs/CRM-API.md) — «Ссылки для саппорта» нет.
// Раньше (19.11–28.11) учитель создавал по занятию секретную ссылку со списком «в классе / онлайн / не были» и слал саппорту.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

const SCHOOL = '77.88.1.10';

test('ссылки для саппорта нет: ни создать, ни открыть, ни поменять номер саппорта', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа без саппорта', students: 'Асанова Алина', position: 'js/21' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const m = await (await getDb()).get('SELECT id FROM class_meetings WHERE room_code = ?', [code]);
    await call('POST', `/api/live/${code}/stop`, {});
    assert.equal((await call('POST', `/api/teacher/meetings/${m.id}/share`, { hours: 1 })).status, 404, 'ссылку саппорту не создать');
    assert.equal((await call('GET', '/api/share/AAAAAAAAAAAAAAAAAAAAAA')).status, 404, 'страницы саппорта нет');
    assert.equal((await call('PUT', '/api/teacher/support-phone', { phone: '+996 555 12 34 56' })).status, 404, 'номера саппорта нет');
    const ov = (await call('GET', '/api/teacher/groups-overview')).data.find((x) => x.id === g.id);
    assert.equal(ov.meeting.id, m.id, 'последнее занятие группы на месте — по нему «Посещаемость» в один клик');
    assert.ok(!('shared' in ov.meeting), 'без отметки «отправлено саппорту»');
  } finally { server.close(); }
});

// 19.11: список групп отдаёт последнее занятие группы — идёт или уже закончилось (после урока «следующий урок» на главной
// уже другой, а посещаемость нужна за прошедший)
test('главная: у группы — последнее занятие, и во время урока, и после', async () => {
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
  } finally { server.close(); }
});
