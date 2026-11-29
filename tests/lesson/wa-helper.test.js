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
    const g = (await call('POST', '/api/teacher/groups', { title: 'Помощник рассылки', students: '', position: 'js/14' })).data;
    await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Нагима +996703861438\nСергей +996999098293\nАлия +79645036303' });

    const q = (await call('GET', `/api/teacher/groups/${g.id}/invites/queue?what=send`)).data;
    assert.equal(q.items.length, 3); assert.equal(q.what, 'send');
    assert.match(q.items[0].text, /^Здравствуйте, Нагима! Это анкета ученика MetaLabs \(Помощник рассылки\)/);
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
    const ok = { lastName: 'Табалдиева', firstName: 'Нагима', middleName: 'Асановна', mode: 'online', birth: '01.02.2004', phone: '+996703861438', consent: true, aim: 'job', chose: ['program'], device: 'x' };
    assert.equal((await call('POST', `/api/anketa/${t}`, ok)).status, 200);
    const r = (await call('GET', `/api/teacher/groups/${g.id}/invites/queue?what=remind`)).data;
    assert.equal(r.items.length, 2, 'заполнившей не напоминаем'); assert.match(r.items[0].text, /напоминаю про анкету/);
    // очередь — только с входом
    assert.equal((await fetch(`http://localhost:${server.address().port}/api/teacher/groups/${g.id}/invites/queue`)).status, 401);
  } finally { server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});

const auto = (env) => new Promise((ok) => execFile('node', ['scripts/wa-auto.mjs'], { env: { ...process.env, WA_FAKE: '1', WA_YES: '1', ...env } }, (e, out) => ok({ code: e ? e.code : 0, out })));

test('рассылка «в одно нажатие»: пароль → группы по номеру → ссылки из списков → отправка → итог; второй запуск — напоминание', async () => {
  const { call, server } = await startServer();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-auto-'));
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    for (const t of ['15 группа', '16 группа (вечер)', 'Fullstack 17']) await call('POST', '/api/teacher/groups', { title: t, students: '', position: 'js/14' });
    fs.writeFileSync(path.join(dir, 'invites-15.txt'), 'Даулет +996704932742\nЗулайка +996995016116\n');
    fs.writeFileSync(path.join(dir, 'invites-16.txt'), 'Гордей +996550134093\n');
    fs.writeFileSync(path.join(dir, 'invites-17.txt'), 'Нагима +996703861438\nАлия +79645036303\n');
    const env = { METALABS_URL: `http://localhost:${server.address().port}`, WA_PASSWORD: 'secret', WA_DATA: dir };
    // неверный пароль — выход, ничего не создано
    const bad = await auto({ ...env, WA_PASSWORD: 'wrong' });
    assert.equal(bad.code, 1); assert.match(bad.out, /Пароль не подошёл/);

    // вход по ключу из кабинета (вместо пароля): верный — пускает, поддельный — нет
    const key = (await call('POST', '/api/teacher/helper-key', {})).data.key;
    assert.match(key, /^\d{13}\.[A-Za-z0-9_~-]+\.[A-Za-z0-9_-]{20,}$/, 'ключ — «срок.кто.подпись»');
    const fake = await auto({ ...env, WA_PASSWORD: '', WA_KEY: '1700000000000.root.' + 'x'.repeat(43) });
    assert.equal(fake.code, 1); assert.match(fake.out, /Ключ не подошёл/);
    const byKey = await auto({ ...env, WA_PASSWORD: '', WA_KEY: key });
    assert.match(byKey.out, /Вход по ключу — готово/);
    assert.equal((await fetch(`http://localhost:${server.address().port}/api/teacher/helper-key`, { method: 'POST' })).status, 401, 'ключ — только из кабинета');

    const r1 = await auto(env);
    assert.equal(byKey.code, 0, byKey.out);
    assert.match(byKey.out, /Всего 5/);
    assert.equal(r1.code, 0, r1.out);
    assert.match(r1.out, /15 группа: отправлено 2 из 2/); assert.match(r1.out, /Fullstack 17: отправлено 2 из 2/);
    const groups = (await call('GET', '/api/teacher/groups')).data;
    const g17 = groups.find((g) => g.title === 'Fullstack 17');
    const inv = (await call('GET', `/api/teacher/groups/${g17.id}/invites`)).data;
    assert.ok(inv.every((i) => i.sentAt), 'отмечены отправленными');
    // ученица заполнила анкету — в итоге «заполнили 1»
    await call('POST', `/api/anketa/${inv[0].token}`, { lastName: 'Табалдиева', firstName: 'Нагима', middleName: 'Асановна', mode: 'online', birth: '01.02.2004', phone: '+996703861438', consent: true, aim: 'job', chose: ['program'], device: 'x' });
    // второй запуск: новых нет — напоминание только не заполнившим (4 из 5), ссылки не дублируются
    const r2 = await auto(env);
    assert.equal(r2.code, 0, r2.out);
    assert.match(r2.out, /Напомнить тем, кто не заполнил \(4\)/); assert.match(r2.out, /Напоминание: .*Всего 4/);
    assert.match(r2.out, /Fullstack 17: отправлено 2 из 2 · заполнили 1 · открыли, но не заполнили 0 · ещё не открывали 1/);
    assert.equal((await call('GET', `/api/teacher/groups/${g17.id}/invites`)).data.length, 2, 'ссылки не задвоились');
  } finally { server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
