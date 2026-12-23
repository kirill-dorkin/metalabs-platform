// 23.12, Кирилл: «Там доступ к паре бесплатных уроков без регистрации только должен быть».
// Сценарий: docs/SCENARIOS.md «Без входа открыты только вводные уроки»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as crm from '../../server/services/crm-events.js';
import { FREE_LESSONS } from '../../server/services/live.js';

const ev = (id, code) => ({ id, type: 'student.sale', at: '2026-12-23T10:00:00Z', code, name: 'Ученик', phone: null, status: 'paid', reason: null });

test('без входа: вводные «Старт» по ссылке группы открыты, JS #8 — «Войдите»; ученик группы после входа логином открывает JS #8', async () => {
  const { call, server } = await startServer();
  try {
    assert.deepEqual([...FREE_LESSONS], ['start/01', 'start/02']);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа бесплатных', position: 'js/08', students: 'Асанова Алина' })).data;
    const start = (await call('POST', '/api/live/create', { lesson: 'start/01', group: g.id })).data.code;
    const js08 = (await call('POST', '/api/live/create', { lesson: 'js/08', group: g.id })).data.code;
    assert.match((await call('GET', `/api/slides/js/08.js?k=${js08}`)).data, /"role":"teacher"/, 'учителю — как раньше');
    await call('POST', '/api/teacher/logout');

    // аноним: вводный урок открыт, JS #8 по той же ссылке группы — нет, и страница знает, что нужен вход (не «нет ссылки»)
    assert.match((await call('GET', `/api/slides/start/01.js?k=${start}`)).data, /"role":"student"/);
    const denied = (await call('GET', `/api/slides/js/08.js?k=${js08}`, undefined, { cookie: 'mlp_dev=chuzhoi-telefon' })).data;
    assert.match(denied, /denied: true, login: true/);
    assert.ok(!/window\.LESSON\s*=/.test(denied), 'слайдов нет');

    // ученик: регистрация логином, код CRM, прежний код — устройство запомнено, урок открывается с него
    await crm.apply('students', 'student.sale', ev(6001, 'Fr1Ls2'));
    const { a } = (await call('POST', '/api/account/register', { login: 'alina.free', password: 'secret-123' })).data;
    const act = await fetch(`http://localhost:${server.address().port}/api/account/activate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a, code: 'Fr1Ls2', oldCode: g.students[0].pin, device: 'telefon-aliny' }) });
    const s = await act.json();
    // номер устройства уходит в cookie только для /api, httpOnly — не в адрес (адреса оседают в журналах)
    assert.match(act.headers.get('set-cookie'), /^mlp_dev=telefon-aliny; Path=\/api; HttpOnly; SameSite=Lax/);
    assert.equal(s.step, 'ready');
    const ok = (await call('GET', `/api/slides/js/08.js?k=${js08}`, undefined, { cookie: 'mlp_dev=telefon-aliny' })).data;
    assert.match(ok, /window\.LESSON\s*=/);
    assert.match(ok, /"role":"student"/);
    assert.match((await call('GET', `/api/slides/js/08.js?k=${js08}`, undefined, { cookie: 'mlp_dev=chuzhoi-telefon' })).data, /login: true/, 'чужой телефон — по-прежнему вход');
    assert.match((await call('GET', `/api/slides/js/08.js?k=${js08}&d=telefon-aliny`)).data, /login: true/, 'номер устройства в адресе урок не открывает: только cookie');
  } finally { server.close(); }
});
