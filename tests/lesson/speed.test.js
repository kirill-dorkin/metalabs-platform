// «Скорость кода» (SPEC.md §7.28): кусок кода из пройденного; скорость = (верные знаки / 5) в минуту; засчитывается от 95%
// точности; свой рекорд, телефон и ноутбук отдельно; вставка и нечеловеческая скорость не засчитываются.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as speed from '../../server/services/speed.js';

test('скорость кода: подсчёт верных знаков без отступов в начале строк, слова по 5 знаков', () => {
  const code = 'if (a) {\n  b();\n}';
  const s = speed.score(code, 'if (a) {\nb();\n}', 6000);
  assert.equal(s.accuracy, 1, 'отступы в начале строки не ошибка');
  assert.equal(s.wpm, Math.round((s.right / 5) / 0.1));
  const half = speed.score(code, 'if (x) {\nb();\n}', 6000);
  assert.ok(half.accuracy < 1 && half.right === s.right - 1);
  assert.equal(speed.score(code, '', 6000).accuracy, 0);
  assert.ok(speed.score(code, code + ' лишнее', 6000).accuracy < 1, 'лишнее в конце снижает точность');
});

test('скорость кода: кусок из пройденного урока; точно — рекорд; неточно, вставка, слишком быстро — не засчитано', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Скорость-' + Math.random().toString(36).slice(2, 6), position: 'js/16', students: 'Асанова Алина' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const stu = { cookie: '' };
    const n = (await call('GET', `/api/me/${token}/speed`, undefined, stu)).data;
    assert.ok(n.snippet.code.length >= 40 && n.snippet.code.length <= 220, 'кусок на 20–40 секунд: ' + n.snippet.code.length);
    assert.deepEqual(n.record, { phone: null, laptop: null });
    const send = (b) => call('POST', `/api/me/${token}/speed`, { snippet: n.snippet.id, device: 'phone', ...b }, stu);
    const ms = Math.round(n.snippet.code.length / 150 * 60_000); // 150 знаков в минуту: обычная скорость
    let r = (await send({ typed: n.snippet.code, ms })).data;
    assert.equal(r.counted, true); assert.equal(r.newRecord, true); assert.equal(r.record, null);
    r = (await send({ typed: n.snippet.code.slice(0, Math.floor(n.snippet.code.length * 0.8)), ms })).data;
    assert.equal(r.counted, false); assert.match(r.why, /засчитывается от 95%/);
    r = (await send({ typed: n.snippet.code, ms, pasted: true })).data;
    assert.equal(r.flagged, true); assert.equal(r.counted, false);
    r = (await send({ typed: n.snippet.code, ms: 1000 })).data;
    assert.equal(r.flagged, true, 'весь кусок за секунду — вставка');
    const again = (await call('GET', `/api/me/${token}/speed`, undefined, stu)).data;
    assert.ok(again.record.phone > 0 && again.record.laptop === null, 'рекорд телефона отдельно от ноутбука');
    assert.equal((await call('POST', `/api/me/${token}/speed`, { snippet: 'js/22#abc', typed: 'x', ms: 5000 }, stu)).status, 403, 'урок, который группа не проходила');
  } finally { server.close(); }
});
