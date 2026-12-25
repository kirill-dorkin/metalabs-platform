// Ошибки страниц у учеников — в журнал сайта (26.12, web/app/oops.js → POST /api/oops → console.warn «client error»).
// Строки обрезаны и в одну строку: это чужой ввод, журнал не должен разрастаться и путаться
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

test('ошибка страницы уходит в журнал сайта одной обрезанной строкой', async () => {
  const { server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const was = console.warn, got = [];
  console.warn = (...a) => got.push(a.join(' '));
  try {
    const r = await fetch(base + '/api/oops', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ m: 'x is not defined\nвторая строка' + 'я'.repeat(1000), s: '/app/attend.js', l: 12, c: 3, p: '/js/14/' }) });
    assert.equal(r.status, 204);
    const line = got.find((x) => x.startsWith('client error'));
    assert.ok(line, 'строка в журнале');
    const o = JSON.parse(line.slice('client error '.length));
    assert.equal(o.s, '/app/attend.js'); assert.equal(o.l, 12); assert.equal(o.p, '/js/14/');
    assert.ok(o.m.length <= 300 && !/\n/.test(o.m), 'текст обрезан, без переводов строки');
  } finally { console.warn = was; server.close(); }
});
