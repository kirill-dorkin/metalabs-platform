// Запись урока (22.11, docs/TZ.md 3.5): ссылка YouTube у урока группы, части, «записи нет», запись другой группы.
// Занятия группы (3.2): поправки расписания — отмена и перенос
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

test('таблицы занятий и записей создаются и принимают строки', async () => {
  const { server } = await startServer();
  try {
    const db = await getDb();
    await db.run('INSERT INTO session_changes (group_id, slot_at, kind, to_at, created_at) VALUES (?, ?, ?, ?, ?)', ['g1', 1000, 'move', 2000, 1]);
    await db.run('INSERT INTO lesson_recordings (id, group_id, lesson_id, part, kind, video_id, from_group, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', ['r1', 'g1', 'js/14', 1, 'video', 'dQw4w9WgXcQ', null, 1]);
    assert.equal((await db.get('SELECT to_at FROM session_changes WHERE group_id = ?', ['g1'])).to_at, 2000);
    assert.equal((await db.get('SELECT video_id FROM lesson_recordings WHERE id = ?', ['r1'])).video_id, 'dQw4w9WgXcQ');
  } finally { server.close(); }
});

// ───────── Task 5: запись урока на сервере
import { videoId } from '../../server/services/recordings.js';

test('ссылка YouTube в любом виде → id видео; плейлист, shorts, чужие сайты — ошибка с текстом', () => {
  const ID = 'dQw4w9WgXcQ';
  for (const u of [
    'https://www.youtube.com/watch?v=' + ID,
    'https://youtu.be/' + ID + '?si=AbCdEf',
    'https://www.youtube.com/live/' + ID + '?feature=share',
    'https://m.youtube.com/watch?v=' + ID + '&t=120s',
    'https://www.youtube.com/watch?v=' + ID + '&list=PL0123456789',
    'youtube.com/watch?v=' + ID,
    '  https://youtu.be/' + ID + '  ',
  ]) assert.equal(videoId(u), ID, u);
  for (const u of ['', 'https://www.youtube.com/shorts/' + ID, 'https://vimeo.com/123456', 'https://www.youtube.com/playlist?list=PL0123456789',
    'https://evil.com/watch?v=' + ID, 'https://youtube.com.evil.com/watch?v=' + ID, 'https://www.youtube.com/watch?v=short']) {
    assert.throws(() => videoId(u), (e) => e.status === 400 && e.field === 'url' && /YouTube/.test(e.message), u);
  }
});

async function lessonGroup(call, title, students = 'Асанова Алина') {
  return (await call('POST', '/api/teacher/groups', { title: title + '-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students })).data;
}
const rec = (id) => `/api/teacher/groups/${id}/lessons/js/14/recording`;

test('запись: две части по порядку; «записи нет»; без входа — 401', async () => {
  const { call, server } = await startServer();
  try {
    assert.equal((await call('POST', rec('x'), { part: 1, url: 'https://youtu.be/dQw4w9WgXcQ' })).status, 401);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = await lessonGroup(call, 'Запись');
    assert.equal((await call('GET', rec(g.id))).data.kind, null);
    await call('POST', rec(g.id), { part: 1, url: 'https://youtu.be/AAAAAAAAAAA' });
    await call('POST', rec(g.id), { part: 2, url: 'https://youtu.be/BBBBBBBBBBB' });
    const r = (await call('GET', rec(g.id))).data;
    assert.equal(r.kind, 'video');
    assert.deepEqual(r.parts.map((x) => [x.part, x.videoId]), [[1, 'AAAAAAAAAAA'], [2, 'BBBBBBBBBBB']]);
    assert.equal(r.parts[0].url, 'https://www.youtube.com/watch?v=AAAAAAAAAAA');
    assert.equal((await call('POST', rec(g.id), { part: 4, url: 'https://youtu.be/CCCCCCCCCCC' })).status, 400, 'часть через одну — нельзя');
    await call('POST', rec(g.id), { part: 1, url: 'https://youtu.be/DDDDDDDDDDD' }); // заменить первую
    assert.equal((await call('GET', rec(g.id))).data.parts[0].videoId, 'DDDDDDDDDDD');
    const g2 = await lessonGroup(call, 'Без записи');
    await call('POST', rec(g2.id), { none: true });
    assert.equal((await call('GET', rec(g2.id))).data.kind, 'none');
    await call('POST', rec(g2.id), { part: 1, url: 'https://youtu.be/EEEEEEEEEEE' }); // нашлась запись
    assert.equal((await call('GET', rec(g2.id))).data.kind, 'video');
  } finally { server.close(); }
});

test('запись другой группы: предлагается, копируется; у той заменили — у нас прежняя', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const a = await lessonGroup(call, 'Источник'), b = await lessonGroup(call, 'Берёт');
    await call('POST', rec(a.id), { part: 1, url: 'https://youtu.be/AAAAAAAAAAA' });
    const offer = (await call('GET', rec(b.id))).data.others;
    assert.ok(offer.some((x) => x.groupId === a.id && x.parts === 1), 'предлагается запись группы-источника');
    assert.ok(!offer.some((x) => x.groupId === b.id), 'своей группы в предложениях нет');
    await call('POST', rec(b.id), { from: a.id });
    await call('POST', rec(a.id), { part: 1, url: 'https://youtu.be/ZZZZZZZZZZZ' });
    const r = (await call('GET', rec(b.id))).data;
    assert.deepEqual(r.parts.map((x) => [x.videoId, x.fromGroup]), [['AAAAAAAAAAA', a.id]]);
    assert.equal((await call('POST', rec(b.id), { from: b.id })).status, 400, 'у самой себя — нельзя');
  } finally { server.close(); }
});

test('урок прошёл без записи — в missing; «записи нет» или запись — нет; по ссылке группы ученик видит запись', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = await lessonGroup(call, 'Нет записи');
    const db = await getDb();
    const st = Date.now() - 3 * 3600_000;
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['rm1', 'RM1', g.id, 'js/14', st, st + 80 * 60_000, st + 80 * 60_000]);
    const { missing } = await import('../../server/services/recordings.js');
    assert.deepEqual(await missing(g.id), ['js/14']);
    await call('POST', rec(g.id), { none: true });
    assert.deepEqual(await missing(g.id), []);
    // по ссылке группы — запись (без входа)
    const room = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data;
    await call('POST', rec(g.id), { part: 1, url: 'https://youtu.be/AAAAAAAAAAA' });
    const pub = await call('GET', `/api/live/${room.code}/recording`, undefined, { cookie: '' });
    assert.equal(pub.status, 200); assert.deepEqual(pub.data.parts.map((x) => x.url), ['https://www.youtube.com/watch?v=AAAAAAAAAAA']);
  } finally { server.close(); }
});

test('объединённые группы: по старой ссылке влитой группы — запись продолжающей', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const into = await lessonGroup(call, 'Продолжает'), from = await lessonGroup(call, 'Вливается', 'Беков Тимур');
    const old = (await call('POST', '/api/live/create', { lesson: 'js/14', group: from.id })).data;
    await call('POST', '/api/live/create', { lesson: 'js/14', group: into.id });
    const m = await call('POST', `/api/teacher/groups/${into.id}/merge`, { from: from.id });
    assert.equal(m.status, 200, JSON.stringify(m.data));
    await call('POST', rec(into.id), { part: 1, url: 'https://youtu.be/AAAAAAAAAAA' });
    const pub = await call('GET', `/api/live/${old.code}/recording`, undefined, { cookie: '' });
    assert.deepEqual(pub.data.parts.map((x) => x.videoId), ['AAAAAAAAAAA']);
  } finally { server.close(); }
});

// найдено при проверке ветки (22.11): урок ещё идёт (трансляция 40 минут, не закончена) — «Добавьте запись» рано
test('урок ещё идёт — дела «Добавьте запись» нет; закончился — есть', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = await lessonGroup(call, 'Идёт');
    const db = await getDb();
    const st = Date.now() - 40 * 60_000;
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['live1', 'LIVE1', g.id, 'js/14', st, null, Date.now() - 5_000]);
    const { missing } = await import('../../server/services/recordings.js');
    assert.deepEqual(await missing(g.id), [], 'идёт — рано');
    await db.run('UPDATE class_meetings SET ended_at = ? WHERE id = ?', [Date.now(), 'live1']);
    assert.deepEqual(await missing(g.id), ['js/14'], 'закончился — пора');
  } finally { server.close(); }
});
