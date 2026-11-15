// Помощник рассылки на ноутбуке (решение преподавателя 15.11): очередь из кабинета → scripts/wa-send.mjs отправляет по одному
// и отмечает на платформе «отправлено»; повторный запуск не пишет тем, кому уже отправил; «напомнить» — только не заполнившим.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { startServer } from './helpers.js';

const helper = (file) => new Promise((ok, no) => execFile('node', ['scripts/wa-send.mjs', file], { env: { ...process.env, WA_FAKE: '1' } }, (e, out) => (e ? no(e) : ok(out))));

test('помощник рассылки: очередь, отправка с отметкой, без повторов, напоминание — только не заполнившим', async () => {
  const { call, server } = await startServer();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-'));
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Помощник 17', students: '', position: 'js/14' })).data;
    await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Нагима +996703861438\nСергей +996999098293\nАлия +79645036303' });

    const q = (await call('GET', `/api/teacher/groups/${g.id}/invites/queue?what=send`)).data;
    assert.equal(q.items.length, 3); assert.equal(q.what, 'send');
    assert.match(q.items[0].text, /^Здравствуйте, Нагима! Это анкета ученика MetaLabs \(Помощник 17\)/);
    assert.match(q.items[0].text, /\/anketa\/\?k=[A-Za-z0-9_-]{22}/);
    const file = path.join(dir, 'рассылка.json');
    fs.writeFileSync(file, JSON.stringify(q));

    const out = await helper(file);
    assert.match(out, /отправить: 3/); assert.equal((out.match(/отправлено/g) || []).length >= 3, true);
    const inv = (await call('GET', `/api/teacher/groups/${g.id}/invites`)).data;
    assert.ok(inv.every((i) => i.sentAt > 0), 'все отмечены отправленными');
    // повторный запуск — никому второй раз
    assert.match(await helper(file), /отправить: 0 \(уже отправлено раньше: 3\)/);
    // очередь «не отправлено» теперь пустая; «напомнить» — тем, кто не заполнил
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/invites/queue?what=send`)).data.items.length, 0);
    const t = inv[0].token;
    const ok = { lastName: 'Табалдиева', firstName: 'Нагима', mode: 'online', birth: '01.02.2004', phone: '+996703861438', consent: true, device: 'x' };
    assert.equal((await call('POST', `/api/anketa/${t}`, ok)).status, 200);
    const r = (await call('GET', `/api/teacher/groups/${g.id}/invites/queue?what=remind`)).data;
    assert.equal(r.items.length, 2, 'заполнившей не напоминаем'); assert.match(r.items[0].text, /напоминаю про анкету/);
    // очередь — только с входом
    assert.equal((await fetch(`http://localhost:${server.address().port}/api/teacher/groups/${g.id}/invites/queue`)).status, 401);
  } finally { server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
