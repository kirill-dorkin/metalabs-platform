// Ученик видит, когда платить и сколько (25.12, Кирилл: «студент видит, когда платить и сколько осталось»).
// Сценарий: docs/SCENARIOS.md «Ученик смотрит, когда и сколько платить»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as crm from '../../server/services/crm-events.js';
import { reportLink } from '../../server/services/summary.js';

test('кабинет ученика: взнос из напоминания CRM с суммой и сроком; сотрудник при просмотре оплату не видит', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/manager/groups', { title: 'Группа О', position: 'js/14' })).data;
    await crm.apply('students', 'student.sale', { id: 9601, type: 'student.sale', at: '2026-12-24T10:00:00Z', code: 'Pay1Ok', name: 'Исаева Нурай', phone: '0700 600 601', status: 'paid', reason: null });
    const id = (await call('POST', '/api/manager/accounts/codes/Pay1Ok/place', { groupId: g.id })).data.studentId;
    const tok = (await reportLink(id)).token; // личная ссылка ученика: ею же кабинет открывает аккаунт

    // напоминаний ещё нет: оплата есть (этап из CRM), взносов нет — карточка в «Профиле» не рисуется
    const c0 = (await call('GET', `/api/me/${tok}/cabinet`)).data;
    assert.equal(c0.payment.stage, 'paid');
    assert.deepEqual(c0.payment.reminders, []);

    const at = new Date().toISOString();
    const pay = { title: 'Месяц 2', amount: 10000, due: '2027-01-15' };
    await crm.apply('payments', 'payment.reminder', { id: 9602, type: 'payment.reminder', at, code: 'Pay1Ok', name: 'Нурай', phone: null, kind: 'before', days: 3, text: 'Нурай, до 15.01.2027 нужно внести 10 000 сом.', payment: pay });
    const c1 = (await call('GET', `/api/me/${tok}/cabinet`)).data;
    assert.deepEqual(c1.payment.reminders, [{ overdue: false, ...pay }]);
    // по тому же взносу — только последнее (просрочка заменяет напоминание)
    await crm.apply('payments', 'payment.overdue', { id: 9603, type: 'payment.overdue', at, code: 'Pay1Ok', name: 'Нурай', phone: null, kind: 'overdue', days: 2, text: 'Нурай, оплата просрочена на 2 дня.', payment: pay });
    assert.deepEqual((await call('GET', `/api/me/${tok}/cabinet`)).data.payment.reminders, [{ overdue: true, ...pay }]);

    // просмотр кабинета сотрудником (?look=1): про деньги ученика ничего
    assert.equal((await call('GET', `/api/me/${tok}/cabinet?look=1`)).data.payment, null);

  } finally { server.close(); }
});
