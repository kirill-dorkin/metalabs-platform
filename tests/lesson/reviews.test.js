// Отзывы учеников (26.12, Кирилл: «Надо сделать отзывы, что бы ученики оставлять могли и менеджерам в категорию обучения вкладку
// для чтения отзывов добавить. Надо сделать, что бы менеджера могли отвечать на отзывы клиентов и им в платформе приходил ответ»).
// docs/SCENARIOS.md «Отзыв ученика и ответ менеджера».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as staff from '../../server/services/staff.js';

test('ученик оставляет отзыв, менеджер читает и отвечает, ответ приходит ученику; учитель отзывы не видит', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const t = await staff.create({ name: 'Азамат Учитель', login: 'rv-azamat', role: 'teacher' });
    const m = await staff.create({ name: 'Мээрим Менеджер', login: 'rv-meerim', role: 'manager' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Отзывы-А', position: 'js/14', students: 'Асанова Алина\nБеков Тимур' })).data;
    assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/teacher`, { teacherId: t.id })).status, 200);
    const [a, b] = g.students;
    const tokenOf = async (id) => (await call('POST', `/api/teacher/students/${id}/report-link`, {})).data.token;
    const ta = await tokenOf(a.id), tb = await tokenOf(b.id);
    const as = async (u, login) => { await call('POST', '/api/teacher/logout'); assert.equal((await call('POST', '/api/teacher/login', { login, password: u.password })).status, 200); };
    await call('POST', '/api/teacher/logout');
    const me = (tok, p, body) => call('POST', `/api/me/${tok}${p}`, body, { cookie: '' });

    // проверка на сервере: оценка 1–5, текст не пустой и не длиннее 1000 знаков
    assert.equal((await me(ta, '/reviews', { rating: 6, text: 'Хорошо' })).status, 400);
    assert.equal((await me(ta, '/reviews', { rating: 2.5, text: 'Хорошо' })).status, 400);
    assert.equal((await me(ta, '/reviews', { rating: 5, text: '   ' })).status, 400);
    assert.equal((await me(ta, '/reviews', { rating: 5, text: 'я'.repeat(1001) })).status, 400);
    assert.equal((await me('нет-такой-ссылки-1234567', '/reviews', { rating: 5, text: 'Хорошо' })).status, 404);
    let r = await me(ta, '/reviews', { rating: 4, text: 'Понятно объясняют,\n\n\n\nно домашки много' });
    assert.equal(r.status, 200);
    assert.equal(r.data.reviews[0].text, 'Понятно объясняют,\n\nно домашки много', 'лишние пустые строки убраны');
    assert.equal((await me(tb, '/reviews', { rating: 2, text: 'Слишком быстро' })).status, 200);

    // ученик видит только свои
    let cab = (await call('GET', `/api/me/${ta}/cabinet`, undefined, { cookie: '' })).data;
    assert.deepEqual(cab.reviews.map((x) => [x.rating, x.reply]), [[4, null]]);

    // учитель (и о себе тоже) отзывы не читает и не отвечает
    await as(t, 'rv-azamat');
    assert.equal((await call('GET', '/api/manager/reviews')).status, 403);
    assert.equal((await call('POST', '/api/manager/reviews/x/reply', { text: 'Нет' })).status, 403);

    // менеджер: новые сверху, группа и учитель на момент отзыва, непрочитанные
    await as(m, 'rv-meerim');
    let l = (await call('GET', '/api/manager/reviews')).data;
    assert.equal(l.unread, 2);
    assert.deepEqual(l.items.map((x) => [x.student.name, x.rating, x.group.title, x.teacher?.name, x.read]), [
      ['Беков Тимур', 2, 'Отзывы-А', 'Азамат Учитель', false], ['Асанова Алина', 4, 'Отзывы-А', 'Азамат Учитель', false]]);
    const id = l.items[1].id;
    // 27.12: отзыв, пришедший уже после загрузки списка, остаётся новым
    assert.equal((await call('POST', '/api/manager/reviews/read', { until: l.items[1].at - 1 })).status, 200);
    assert.equal((await call('GET', '/api/manager/reviews')).data.unread, 2, 'не показанные отзывы не прочитаны');
    assert.equal((await call('POST', '/api/manager/reviews/read', { until: l.items[0].at })).status, 200);
    assert.equal((await call('GET', '/api/manager/reviews')).data.unread, 0, 'открыл вкладку — прочитаны');
    assert.equal((await call('POST', `/api/manager/reviews/${id}/reply`, { text: '' })).status, 400, 'пустой ответ нельзя');
    assert.equal((await call('POST', '/api/manager/reviews/nope/reply', { text: 'Спасибо' })).status, 404);
    assert.equal((await call('POST', `/api/manager/reviews/${id}/reply`, { text: 'Спасибо! Передали учителю, домашки станет меньше.' })).status, 200);

    // ответ приходит ученику: под отзывом и как новый, пока не открыл «Профиль»
    cab = (await call('GET', `/api/me/${ta}/cabinet`, undefined, { cookie: '' })).data;
    assert.deepEqual({ ...cab.reviews[0].reply, at: 0 }, { text: 'Спасибо! Передали учителю, домашки станет меньше.', by: 'Мээрим Менеджер', at: 0, seen: false });
    assert.equal((await me(ta, '/reviews/seen', {})).status, 200);
    cab = (await call('GET', `/api/me/${ta}/cabinet`, undefined, { cookie: '' })).data;
    assert.equal(cab.reviews[0].reply.seen, true);
    assert.equal((await call('GET', `/api/me/${tb}/cabinet`, undefined, { cookie: '' })).data.reviews[0].reply, null, 'второму ученику ответа нет');

    // исправил ответ — приходит снова как новый
    assert.equal((await call('POST', `/api/manager/reviews/${id}/reply`, { text: 'Спасибо! Домашки станет меньше.' })).status, 200);
    cab = (await call('GET', `/api/me/${ta}/cabinet`, undefined, { cookie: '' })).data;
    assert.equal(cab.reviews[0].reply.seen, false);

    // руководитель и владелец тоже читают
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    assert.equal((await call('GET', '/api/manager/reviews')).data.items.length, 2);
  } finally { server.close(); }
});
