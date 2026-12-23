// Время по слайдам (SPEC.md, модуль 5): переключения на пульте пишутся сами, паузы не в счёт,
// «Как прошёл урок» — план автора и факт по частям урока; урок на два занятия — один урок.
import { test } from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as pace from '../../server/services/pace.js';
import { getDb } from '../../server/db.js';

const MIN = 60_000;
// Практика урока html/11: ищем по содержимому, а не по номеру (номера сдвигаются, когда урок дорабатывают)
const lesson11 = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../../course/html/11/lesson.js', import.meta.url), 'utf8'), lesson11);
const P = lesson11.window.LESSON.slides.findIndex((s) => s.type === 'practice');

test('время по слайдам: пишется само, паузы не в счёт, план и факт по частям урока', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Темп 15', students: 'Асанова Алина', position: 'html/11' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'html/11', group: g.id })).data.code;
    // «Вести урок» → слайд 0 записан
    assert.equal((await call('POST', `/api/live/${code}/go`, { state: { slide: 0, st: {} } })).status, 200);
    const db = await getDb();
    const m = await db.get('SELECT id, started_at FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at);
    const at = (min) => t0 + min * MIN;
    // как пульт: каждое состояние — PUT (повторное то же самое не пишется)
    // пульт сам шлёт «я здесь» раз в минуту — до момента переключения
    let alive = 0;
    const beat = async (to) => { for (let k = Math.floor(alive) + 1; k < to; k++) await att.teacherSeen(code, '10.0.0.1', at(k)); alive = to; };
    const push = async (min, slide, step = 0) => { await beat(min); await att.teacherSeen(code, '10.0.0.1', at(min)); await pace.log(m.id, { slide, st: { step } }, at(min)); };
    await push(2, 1); await push(2.5, 1); // повтор того же слайда — без новой записи
    await push(10, 3); await push(12, 3, 1); await push(13, 3, 2);
    // пульт закрыли на 20 минут (ноутбук уснул) — пауза; вернулись — тот же слайд
    await beat(19); // ещё живой до 18-й минуты
    await att.teacherSeen(code, '10.0.0.1', at(38)); // вернулись: занятие продолжается, 20 минут — пауза
    await pace.log(m.id, { slide: 3, st: { step: 2 } }, at(38));
    alive = 38;
    await push(45, P); // практика урока
    await beat(71);
    await att.teacherStop(code, at(70));

    const rows = await db.all('SELECT slide FROM slide_log WHERE meeting_id = ? ORDER BY at', [m.id]);
    assert.deepEqual(rows.map((r) => Number(r.slide)), [0, 1, 3, 3, 3, -1, 3, P], 'повтор не пишется, пауза отмечена');

    const r = (await call('GET', `/api/teacher/lessons/html/11/pace?group=${g.id}`)).data;
    assert.equal(r.recorded, true);
    const s = Object.fromEntries(r.slides.map((x) => [x.i, x.fact]));
    assert.equal(s[0], 2); assert.equal(s[1], 8);
    assert.equal(s[3], 15, 'слайд 3: 10→18 мин до паузы и 38→45 после; 20 минут паузы не засчитаны');
    assert.equal(s[P], 25);
    assert.equal(r.factTotal, 50, 'занятие 70 минут минус 20 паузы');
    const part = Object.fromEntries(r.parts.map((p) => [p.title, p]));
    assert.equal(part['Практика урока'].fact, 25);
    assert.ok(r.notes.some((n) => n.kind === 'long' && n.slide === P) || part['Практика урока'].plan >= 25 / 3, 'долгие слайды помечаются относительно плана');
  } finally { server.close(); }
});
