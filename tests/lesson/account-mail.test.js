// Письма ученику (22.12, Кирилл: «чтобы по почте подтверждения и сброс пароля был, а код для активации»).
// С 23.12 (Кирилл: «Пусть будет не почта а просто логин пароль что бы упростить») регистрация по логину: почты нет, писем нет,
// новый пароль присылает менеджер. Письма остаются только старым аккаунтам с почтой (если старая база вернётся).
// Сценарий: docs/SCENARIOS.md «Ученик регистрируется и активирует аккаунт кодом из CRM»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { outbox } from '../../server/services/mail.js';
import { getDb } from '../../server/db.js';
import { hash } from '../../server/services/staff.js';

const linkOf = (text, key) => new URL(text.match(/https?:\/\/\S+/)[0]).searchParams.get(key);

test('логин: письмо не уходит и почту не подтверждают даже с ключом почты; старый аккаунт с почтой сбрасывает пароль письмом', async () => {
  const { call, server } = await startServer();
  const was = process.env.RESEND_API_KEY;
  try {
    process.env.RESEND_API_KEY = 'test';
    outbox.length = 0;
    const { a } = (await call('POST', '/api/account/register', { login: 'mail.test', password: 'password1' })).data;
    assert.equal(outbox.length, 0, 'у логина почты нет: письма нет');
    assert.equal((await call('POST', '/api/account/state', { a })).data.step, 'code', 'сразу код от менеджера');
    assert.deepEqual((await call('POST', '/api/account/forgot', { email: 'mail.test' })).data, { mail: false }, 'логин: пароль сбрасывает менеджер');

    // старый аккаунт с почтой (до 23.12): «Забыли пароль?» письмом, на чужую почту ответ тот же
    await (await getDb()).run('INSERT INTO student_accounts (id, email, name, pass_hash, token, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ['old-mail-acc', 'old@example.com', '', await hash('password1'), 'old-token-' + 'x'.repeat(20), Date.now(), Date.now()]);
    assert.deepEqual((await call('POST', '/api/account/forgot', { email: 'nobody@example.com' })).data, { mail: true });
    assert.equal(outbox.length, 0);
    assert.deepEqual((await call('POST', '/api/account/forgot', { email: 'OLD@example.com ' })).data, { mail: true });
    assert.equal(outbox.length, 1, 'письмо со ссылкой сброса');
    assert.equal(outbox[0].to, 'old@example.com');
    assert.equal((await call('POST', '/api/account/reset', { reset: linkOf(outbox[0].text, 'reset'), password: 'newpassword2' })).status, 200);
    assert.equal((await call('POST', '/api/account/login', { login: 'old@example.com', password: 'newpassword2' })).status, 200, 'старый аккаунт входит почтой');

    delete process.env.RESEND_API_KEY;
    assert.deepEqual((await call('POST', '/api/account/forgot', { email: 'old@example.com' })).data, { mail: false }, 'без ключа — к менеджеру');
  } finally {
    if (was === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = was;
    server.close();
  }
});
