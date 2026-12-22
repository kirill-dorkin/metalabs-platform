// Письма ученику (22.12, Кирилл: «чтобы по почте подтверждения и сброс пароля был, а код для активации»).
// Сценарий: docs/SCENARIOS.md «Ученик подтверждает почту и сам сбрасывает пароль»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { outbox } from '../../server/services/mail.js';

const linkOf = (text, key) => new URL(text.match(/https?:\/\/\S+/)[0]).searchParams.get(key);

test('почта: подтверждение после регистрации, письмо не чаще раза в минуту, «Забыли пароль?»; без ключа — как раньше', async () => {
  const { call, server } = await startServer();
  const was = process.env.RESEND_API_KEY;
  try {
    process.env.RESEND_API_KEY = 'test';
    outbox.length = 0;
    const { a } = (await call('POST', '/api/account/register', { email: 'Mail.Test@example.com', password: 'password1' })).data;
    assert.equal(outbox.length, 1, 'письмо подтверждения ушло');
    assert.equal(outbox[0].to, 'mail.test@example.com');
    assert.match(outbox[0].text, /^[\s\S]*https:\/\/metalabs-platform\.vercel\.app\/me\/\?verify=/, 'ссылка от адреса сайта, не от запроса');
    assert.equal((await call('POST', '/api/account/state', { a })).data.step, 'verify', 'сначала подтвердить почту');
    assert.equal((await call('POST', '/api/account/verify/resend', { a })).status, 429, 'второе письмо сразу — нет');
    assert.equal((await call('POST', '/api/account/verify', { verify: linkOf(outbox[0].text, 'verify') })).status, 200);
    assert.equal((await call('POST', '/api/account/state', { a })).data.step, 'code', 'после подтверждения — код от менеджера');
    assert.equal((await call('POST', '/api/account/verify', { verify: linkOf(outbox[0].text, 'verify') })).status, 410, 'ссылка одноразовая');

    // «Забыли пароль?»: на чужую почту ответ тот же, письма нет
    outbox.length = 0;
    assert.deepEqual((await call('POST', '/api/account/forgot', { email: 'nobody@example.com' })).data, { mail: true });
    assert.equal(outbox.length, 0);
    // письмо подтверждения было меньше минуты назад — сброс тоже ждёт (одна минута на аккаунт)
    await (await import('../../server/db.js')).getDb().then((db) => db.run("UPDATE student_accounts SET mail_at = 0 WHERE email = 'mail.test@example.com'"));
    assert.deepEqual((await call('POST', '/api/account/forgot', { email: 'MAIL.test@example.com ' })).data, { mail: true });
    assert.equal(outbox.length, 1, 'письмо со ссылкой сброса');
    const r = await call('POST', '/api/account/reset', { reset: linkOf(outbox[0].text, 'reset'), password: 'newpassword2' });
    assert.equal(r.status, 200);
    assert.equal((await call('POST', '/api/account/login', { email: 'mail.test@example.com', password: 'newpassword2' })).status, 200, 'вход с новым паролем');
    assert.equal((await call('POST', '/api/account/login', { email: 'mail.test@example.com', password: 'password1' })).status, 401, 'старый не подходит');

    // без ключа: почту не подтверждают, «Забыли пароль?» отправляет к менеджеру
    delete process.env.RESEND_API_KEY;
    const b = (await call('POST', '/api/account/register', { email: 'nomail@example.com', password: 'password1' })).data.a;
    assert.equal((await call('POST', '/api/account/state', { a: b })).data.step, 'code');
    assert.deepEqual((await call('POST', '/api/account/forgot', { email: 'nomail@example.com' })).data, { mail: false });
  } finally {
    if (was === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = was;
    server.close();
  }
});
