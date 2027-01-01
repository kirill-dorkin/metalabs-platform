// Пробный урок по презентации ml-free (28.11, docs/SCENARIOS.md «Пробный урок», docs/UX.md §5з22): людей записывает CRM;
// учитель в кабинете → «Провести пробный урок» → презентация с трансляцией → гости открывают короткую ссылку /p/код (24.12: без QR и Wi-Fi), вписывают фамилию, имя
// и телефон → учитель видит, сколько пришло, руководитель и менеджер — все показы с телефонами. «О себе» учителя — на слайде знакомства.
// Записи на пробный в платформе больше нет. Менеджер по-прежнему находит любого ученика и видит его карточку.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as sites from '../../server/services/trial-sites.js';
import { getDb } from '../../server/db.js';
import fs from 'node:fs';

function client(base) {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => null), headers: r.headers };
  };
}

test('Пробный урок: учитель проводит показ → гости по короткой ссылке с телефона → сколько пришло видят учитель, руководитель и менеджер', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const [aidai, other, mgr, guest] = [client(base), client(base), client(base), client(base)];
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const acc = {};
    for (const [login, name, role] of [['aidai', 'Айдай Учитель', 'teacher'], ['bakyt', 'Бакыт Учитель', 'teacher'], ['aigerim', 'Айгерим', 'manager']]) acc[login] = (await owner('POST', '/api/teacher/staff', { name, login, role })).data;
    await aidai('POST', '/api/teacher/login', { login: 'aidai', password: acc.aidai.password });
    await other('POST', '/api/teacher/login', { login: 'bakyt', password: acc.bakyt.password });
    await mgr('POST', '/api/teacher/login', { login: 'aigerim', password: acc.aigerim.password });

    // «Провести пробный урок» открывает презентацию; снова в течение 3 часов — тот же показ (перезагрузил, другой ноутбук).
    // 02.12 (Кирилл: «не по нажатию на провести пробный начало пробного фиксировалось, а когда начата трансляция. Трансляцию
    // учитель сам начинает. Типо щас просто от открытия презентации урок начинается»): урок начинает учитель кнопкой в
    // презентации; пока не начал — в «Кто пришёл» показа нет; начало показа — минута, когда он нажал, а не когда открыл
    const { code } = (await aidai('POST', '/api/teacher/trial')).data;
    assert.equal((await aidai('POST', '/api/teacher/trial')).data.code, code, 'тот же показ');
    assert.equal((await guest('GET', `/api/live/${code}`)).data.lesson, 'free/01');
    assert.equal((await guest('GET', `/api/live/${code}`)).data.mode, 'ready', 'открыл презентацию — урок ещё не идёт');
    assert.deepEqual((await aidai('GET', '/api/teacher/trials')).data.shows, [], 'открыл и не начал — в «Кто пришёл» ничего нет');
    await (await getDb()).run('UPDATE live_rooms SET created_at = created_at - ? WHERE code = ?', [40 * 60_000, code]); // открыл за 40 минут до начала
    const t0 = Date.now();
    assert.equal((await aidai('POST', `/api/live/${code}/go`, { state: { slide: 0 } })).data.mode, 'live', 'учитель нажал «Начать урок»');
    const started = (await aidai('GET', '/api/teacher/trials')).data.shows;
    assert.equal(started.length, 1, 'начал — показ появился');
    assert.ok(started[0].at >= t0 && started[0].at <= Date.now(), 'время показа — когда начал урок, а не когда открыл презентацию');
    await aidai('POST', `/api/live/${code}/go`, { state: { slide: 2 } });
    assert.equal((await aidai('GET', '/api/teacher/trials')).data.shows[0].at, started[0].at, 'повторное «Начать» время начала не меняет');
    assert.equal((await mgr('POST', '/api/teacher/trial')).status, 403, 'менеджер урок не ведёт');

    // 24.12 (Кирилл: «Пробные занятия надо упростить. Убрать qr, убрать отметку по wifi что бы просто по ссылке пройти»):
    // короткая ссылка /p/код открывает презентацию показа; QR для пробного больше нет
    const short = await fetch(`${base}/p/${code}`, { redirect: 'manual' });
    assert.equal(short.status, 302);
    assert.equal(short.headers.get('location'), `/free/01/?live=${code}`, 'короткая ссылка ведёт на презентацию показа');
    // 02.01: потерялась буква или код набран заглавными: ведёт туда же, презентация скажет «Такого урока нет» или откроет урок
    for (const c of [code.slice(0, 6), code.toUpperCase()]) assert.equal((await fetch(`${base}/p/${c}`, { redirect: 'manual' })).headers.get('location'), `/free/01/?live=${c}`);
    const vercel = JSON.parse(fs.readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')).routes.find((r) => r.status && [code, code.slice(0, 6), code.toUpperCase()].every((c) => new RegExp(r.src).test(`/p/${c}`)));
    assert.equal(vercel?.headers?.Location.replace('$1', code), `/free/01/?live=${code}`, 'на сайте (vercel.json) то же правило');
    assert.equal((await aidai('GET', `/api/live/${code}/guest-qr`)).status, 400, 'QR для гостей у пробного нет');
    assert.equal((await aidai('GET', `/api/live/${code}/trial-guests`)).data.guests, 0);

    // гость: все на показе — гости (кода ученика нет); телефон обязателен
    const who = (await guest('GET', `/api/live/${code}/who?device=g1`)).data;
    assert.deepEqual(who, { group: { title: 'Пробный урок', needCode: false, trial: true }, me: null });
    assert.equal((await guest('POST', `/api/live/${code}/guest`, { device: 'g1', name: 'Сыдыков Айбек', contact: '', qr: true })).data.field, 'contact');
    assert.match((await guest('POST', `/api/live/${code}/guest`, { device: 'g1', name: 'Сыдыков Айбек', contact: '0700 12', qr: true })).data.error, /неполный.*0700 123 456/, '02.01: пример тот же, что в поле');
    assert.equal((await guest('POST', `/api/live/${code}/guest`, { device: 'g1', name: 'типо', contact: '0700123456', qr: true })).data.field, 'name');
    assert.equal((await guest('POST', `/api/live/${code}/beat`, { device: 'g1' })).data.field, 'name', 'не вписался — спросим снова');
    assert.equal((await guest('POST', `/api/live/${code}/guest`, { device: 'g1', name: 'сыдыков айбек', contact: '0700 123 456', qr: true })).data.name, 'Сыдыков Айбек');
    assert.deepEqual((await guest('GET', `/api/live/${code}/who?device=g1`)).data.me, { name: 'Сыдыков Айбек', guest: true }, 'устройство узнаётся');
    assert.equal((await guest('POST', `/api/live/${code}/beat`, { device: 'g1', visible: true })).data.tracking, true);
    // тот же человек с ноутбука (практика) — тот же человек; другой гость — второй
    await guest('POST', `/api/live/${code}/guest`, { device: 'g1-laptop', name: 'Сыдыков Айбек', contact: '+996700123456', qr: true });
    await guest('POST', `/api/live/${code}/guest`, { device: 'g2', name: 'Орлова Мира', contact: '0555 987 654', qr: true });
    assert.equal((await aidai('GET', `/api/live/${code}/trial-guests`)).data.guests, 2, 'пришли — люди, а не устройства');
    // «не вы?» — устройство больше не узнаётся, но человек приходил
    await guest('POST', `/api/live/${code}/forget`, { device: 'g2' });
    assert.equal((await guest('GET', `/api/live/${code}/who?device=g2`)).data.me, null);
    assert.equal((await aidai('GET', `/api/live/${code}/trial-guests`)).data.guests, 2);

    // учитель: свои показы и имена, без телефонов (связывается CRM)
    const mine = (await aidai('GET', '/api/teacher/trials')).data;
    assert.equal(mine.shows.length, 1);
    assert.deepEqual(mine.shows[0].guests.map((g) => g.name), ['Сыдыков Айбек', 'Орлова Мира']);
    assert.ok(!JSON.stringify(mine).includes('700123456'), 'учителю — без телефонов');
    assert.equal(mine.shows[0].teacher, 'Айдай Учитель');
    assert.equal((await other('GET', '/api/teacher/trials')).data.shows.length, 0, 'чужие показы учитель не видит');
    // руководитель (владелец) и менеджер: все показы с телефонами
    for (const who2 of [owner, mgr]) {
      const all = (await who2('GET', who2 === mgr ? '/api/manager/trials' : '/api/teacher/trials')).data;
      assert.deepEqual(all.shows[0].guests.map((g) => [g.name, g.phone]), [['Сыдыков Айбек', '996700123456'], ['Орлова Мира', '996555987654']]);
    }
    assert.equal((await aidai('GET', '/api/manager/trials')).status, 403, 'кабинет менеджера учителю закрыт');

    // показ через 3 часа — новый (второй пробный в тот же день)
    await (await getDb()).run('UPDATE live_rooms SET updated_at = updated_at - ? WHERE code = ?', [4 * 3600_000, code]);
    const code2 = (await aidai('POST', '/api/teacher/trial')).data.code;
    assert.notEqual(code2, code);
    assert.equal((await aidai('GET', '/api/teacher/trials')).data.shows.length, 1, 'второй открыт, но не начат: показ по-прежнему один');
    // гость пришёл по ссылке до начала (гости приходят заранее), а учитель «Начать урок» так и не нажал: человек пришёл — показ есть
    assert.equal((await guest('POST', `/api/live/${code2}/guest`, { device: 'g9', name: 'Ибраимов Тилек', contact: '0705 111 222', qr: true })).data.name, 'Ибраимов Тилек');
    assert.equal((await aidai('GET', '/api/teacher/trials')).data.shows.length, 2, 'показ, на который пришли, виден и без нажатия «Начать»');

    // записи на пробный больше нет: ни у менеджера, ни по ссылке /trial/, ни у учителя в «Парах сегодня»
    assert.equal((await mgr('POST', '/api/manager/trials', { fullName: 'Сыдыков Айбек', phone: '0700123456' })).status, 404);
    assert.equal((await mgr('GET', '/api/manager/slots')).status, 404);
    assert.equal((await guest('GET', '/api/trial/slots')).status, 404);
    assert.equal((await aidai('GET', '/api/teacher/trials/today')).status, 404);
  } finally { server.close(); }
});

test('«О себе» на слайде знакомства: учитель пишет сам; на показе — тот, кто ведёт; ссылки проверяются', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const [aidai, guest] = [client(base), client(base)];
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const acc = (await owner('POST', '/api/teacher/staff', { name: 'Айдай', login: 'aidai-about', role: 'teacher' })).data; // база общая на файл: логины разные
    await aidai('POST', '/api/teacher/login', { login: 'aidai-about', password: acc.password });
    // пока не заполнил: имя из входа, подпись по умолчанию, без рассказа
    assert.deepEqual((await aidai('GET', '/api/teacher/about')).data, { name: 'Айдай', role: 'Ментор · MetaLabs', bio: '', instagram: '', site: '' });
    assert.equal((await owner('GET', '/api/teacher/about')).data.name, '', 'владельцу «Владелец» на слайд не подставляем');
    assert.equal((await aidai('PUT', '/api/teacher/about', { name: 'Айдай', site: 'не ссылка' })).data.field, 'site');
    assert.equal((await aidai('PUT', '/api/teacher/about', { name: '  ' })).data.field, 'name');
    const saved = (await aidai('PUT', '/api/teacher/about', { name: 'Айдай', role: '', bio: 'Окончила Atractor School.\r\n\r\n\r\nДелала сайты на фрилансе.', instagram: '@aidai.dev', site: 'aidai.kg' })).data;
    assert.deepEqual(saved, { name: 'Айдай', role: 'Ментор · MetaLabs', bio: 'Окончила Atractor School.\n\nДелала сайты на фрилансе.', instagram: 'https://www.instagram.com/aidai.dev/', site: 'https://aidai.kg/' });

    // на показе слайд знакомства — того, кто ведёт; без показа — вошедший учитель видит свой; гость без показа — ничего
    const { code } = (await aidai('POST', '/api/teacher/trial')).data;
    assert.equal((await guest('GET', `/api/free/mentor?live=${code}`)).data.bio, saved.bio);
    assert.equal((await aidai('GET', '/api/free/mentor')).data.name, 'Айдай');
    assert.equal((await guest('GET', '/api/free/mentor')).data, null);
    // ссылка урока группы — не показ пробного: о преподавателе по ней не отдаём
    const g = (await owner('POST', '/api/teacher/groups', { title: 'Группа 15', students: 'Асанова Алина', position: 'js/10' })).data;
    const room = (await owner('POST', '/api/live/create', { lesson: 'js/10', group: g.id })).data.code;
    assert.equal((await guest('GET', `/api/free/mentor?live=${room}`)).data, null);
  } finally { server.close(); }
});

test('Сайт гостя с практики: .html до 2 МБ → ссылка; открывается в песочнице 14 дней; удалить — только своим ключом', async () => {
  const { server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const send = (name, text, type = 'text/html') => { const f = new FormData(); f.append('file', new Blob([text], { type }), name); return fetch(base + '/api/free/publish', { method: 'POST', body: f }); };
  try {
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>Кофейня</title></head><body><h1>Nova Coffee — кофе с собой</h1></body></html>';
    assert.equal((await send('site.txt', html)).status, 400, 'только .html');
    assert.equal((await send('index.html', '<h1>кусок</h1>')).status, 400, 'нужен полный документ до </html>');
    assert.equal((await send('index.html', '<html>' + 'x'.repeat(sites.MAX) + '</html>')).status, 400, 'больше 2 МБ — нет');
    const r = await send('мой сайт.html', html);
    const d = await r.json();
    assert.equal(r.status, 200);
    assert.equal(d.originalName, 'мой сайт.html');
    assert.equal(d.retentionDays, 14);
    assert.match(d.url, /\/api\/free\/site\/[\w-]{12}$/);

    const page = await fetch(d.url);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    assert.match(page.headers.get('content-security-policy'), /sandbox allow-scripts/, 'чужой HTML — в песочнице, без доступа к платформе');
    assert.match(page.headers.get('content-security-policy'), /connect-src 'none'/);
    assert.match(page.headers.get('content-security-policy'), /allow-popups allow-popups-to-escape-sandbox/, 'ссылка на Instagram в новой вкладке открывается (02.01)');
    assert.match(page.headers.get('content-security-policy'), /form-action 'none'.*allow-forms allow-modals/, 'форма и alert работают, отправить наружу нельзя (02.01)');
    assert.doesNotMatch(page.headers.get('content-security-policy'), /allow-same-origin/);
    assert.equal(await page.text(), html);

    // удалить: чужой ключ — нет, свой — да; удалённый не открывается
    const del = (body) => fetch(base + '/api/free/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal((await del({ publicationId: d.publicationId, deleteToken: 'f'.repeat(48) })).status, 403);
    assert.equal((await del({ publicationId: d.publicationId, deleteToken: d.deleteToken })).status, 200);
    assert.equal((await fetch(d.url)).status, 404);
    // через 14 дней сайт не открывается
    const d2 = await (await send('index.html', html)).json();
    assert.equal(await sites.site(d2.publicationId, Date.now() + 15 * 864e5), null);
    assert.equal(await sites.site(d2.publicationId), html);
  } finally { server.close(); }
});

test('Менеджер: находит любого ученика и видит карточку; кабинет преподавателя и уроки ему закрыты', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const mgr = client(base);
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await owner('POST', '/api/teacher/groups', { title: 'Пробная 15', students: 'Асанова Алина\nБеков Тимур', position: 'js/10' })).data;
    await owner('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '19:00' })) });
    const acc = (await owner('POST', '/api/teacher/staff', { name: 'Айгерим', login: 'aigerim-find', role: 'manager' })).data;
    assert.equal((await mgr('POST', '/api/teacher/login', { login: 'aigerim-find', password: acc.password })).status, 200);
    assert.equal((await mgr('GET', '/api/teacher/me')).data.user.role, 'manager');
    assert.equal((await mgr('GET', '/api/teacher/groups')).status, 403, 'группы преподавателя менеджеру не открываются');
    assert.equal((await mgr('POST', '/api/live/create', { lesson: 'js/10', group: g.id })).status, 403, 'урок менеджер не запускает');

    const db = await getDb();
    await db.run("UPDATE students SET phone = '996700111222', parent_name = 'Асанова Гульнара', parent_phone = '996700333444' WHERE id = ?", [g.students[0].id]);
    const ppl = (await mgr('GET', '/api/manager/people')).data;
    assert.deepEqual(ppl.groups.find((x) => x.id === g.id).students.map((x) => x.fullName), ['Асанова Алина', 'Беков Тимур']);
    assert.ok(!JSON.stringify(ppl).includes(g.students[0].pin), 'коды учеников менеджеру не нужны');
    const card = (await mgr('GET', `/api/manager/students/${g.students[0].id}`)).data;
    assert.equal(card.student.parentName, 'Асанова Гульнара');
    assert.equal(card.group.title, 'Пробная 15');
    assert.ok(card.next && card.next.title, 'следующее занятие');
    assert.equal(card.student.code, g.students[0].pin, '21.12: коды учеников выдаёт менеджер, в карточке код есть');
    assert.equal((await mgr('GET', '/api/manager/students/nope')).status, 404);
  } finally { server.close(); }
});
