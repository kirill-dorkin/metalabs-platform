// 16.11, после урока (Кирилл): «предложить один раз войти по коду либо войти как гость и ввести своё имя; те, кто добавлен
// и есть код, — гостем не ходили; саппорту — список, кто был гостем; без людей без имени; ученики не пишут всякую фигню».
// Было: пока анкета не у всех, ученик без кода вписывал что угодно вместо имени — и попадал отдельной строкой, а ученик из списка — «не был».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { nameProblem } from '../../server/services/lesson.js';
import { nameError } from '../../web/app/validate.js';

const SCHOOL = '93.170.1.10';

test('имя проверяется: фамилия и имя русскими буквами (16.11: «только на русском»), без мусора и «побыстрее»', () => {
  for (const bad of ['', 'Алина', 'типо побыстрее', 'Тест Тестов', 'гость гость', 'фыва олдж', 'Ааа Ббб', 'Ученик 5', 'asdf qwer', 'Иван Ivanov', 'Smith John', 'Asanova Alina', 'Я Я', 'х у', 'кто-то неважно'])
    assert.ok(nameProblem(bad), 'не принимается: «' + bad + '»');
  for (const ok of ['Асанова Алина', 'асанова алина бакытовна', 'Өмүрбеков Үмүт', 'Ли Ен', 'Acaнова Алина', 'Абдыкадыр уулу Нурсултан', 'Сукачёв Игорь', 'Петрова Анна-Мария', 'Курманов Дөөлөтбек'])
    assert.equal(nameProblem(ok), null, 'принимается: «' + ok + '»');
  assert.match(nameProblem('Smith John'), /русск/, 'объяснение — писать по-русски');
  // анкета и итоговые — то же правило
  assert.match(nameError('Alina', { label: 'имя' }), /русск/);
  assert.equal(nameError('Алина', { label: 'имя' }), '');
});

test('урок группы со списком (анкета не у всех): код ученика или гость; ученик из списка гостем не заходит; мусор вместо имени — нет', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (method, path, body) => { const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', 'x-real-ip': SCHOOL }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json() }; };
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа 16', students: 'Асанова Алина Бакытовна\nБеков Тимур', position: 'js/14' })).data;
    const created = (await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Данияр +996 704 932 742' })).data; // анкета не у всех
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });

    // экран входа: нужен код (имени вместо кода нет), даже пока анкета не у всех
    assert.equal((await pub('GET', `/api/live/${code}/who?device=x`)).data.group.needCode, true);
    const byName = await pub('POST', `/api/live/${code}/beat`, { device: 'd-as', name: 'Алина Асанова', visible: true });
    assert.equal(byName.status, 401, 'ученик группы — по коду: ' + JSON.stringify(byName.data));
    assert.equal(byName.data.needCode, true);

    // ученик из списка пробует гостем — «Возможно, это вы: Асанова Алина?» (19.11), дальше — код; отчество и код не показываем
    const asGuest = await pub('POST', `/api/live/${code}/guest`, { device: 'd-as', name: 'Алина Асанова' });
    assert.equal(asGuest.status, 409, JSON.stringify(asGuest.data));
    assert.equal(asGuest.data.needCode, true);
    assert.equal(asGuest.data.maybe, 'Асанова Алина');
    assert.ok(!/Бакытовна/.test(JSON.stringify(asGuest.data)), 'отчество не показываем');
    // мусор вместо имени — нет
    for (const junk of ['типо побыстрее', 'Данияр', 'аааа бббб']) assert.equal((await pub('POST', `/api/live/${code}/guest`, { device: 'd-x', name: junk })).status, 400, junk);

    // ученик без анкеты — гостем, с подсказкой про анкету
    const gu = await pub('POST', `/api/live/${code}/guest`, { device: 'd-dan', name: 'усенов данияр', contact: '+996 555 000 111' });
    assert.equal(gu.status, 200); assert.equal(gu.data.name, 'Усенов Данияр'); assert.equal(gu.data.anketa, true);
    for (let i = 0; i < 3; i++) await pub('POST', `/api/live/${code}/beat`, { device: 'd-dan', visible: true });

    // саппорт: гости — с местом, минутами и контактом
    const list = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    const mId = list[0].id;
    const share = (await call('POST', `/api/teacher/meetings/${mId}/share`, {})).data;
    const sv = (await pub('GET', '/api/share/' + share.token)).data;
    assert.equal(sv.guests.length, 1);
    assert.deepEqual({ name: sv.guests[0].name, place: sv.guests[0].place, contact: sv.guests[0].contact }, { name: 'Усенов Данияр', place: 'class', contact: '+996 555 000 111' });
    assert.ok(sv.students.every((s) => s.inRoster), 'без строк «нет в списке»');

    // Данияр заполняет анкету на этом же телефоне — урок, где он был гостем, теперь его
    const tok = created.invites.find((x) => x.name === 'Данияр').token;
    const sub = await pub('POST', `/api/anketa/${tok}`, { lastName: 'Усенов', firstName: 'Данияр', middleName: 'Асанович', mode: 'class', birth: '01.02.2005', phone: '+996 704 932 742', consent: true, device: 'd-dan' });
    assert.equal(sub.status, 200, JSON.stringify(sub.data));
    const after = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data[0];
    const dan = after.students.find((s) => s.name.startsWith('Усенов Данияр'));
    assert.ok(dan, JSON.stringify(after.students));
    assert.equal(dan.status, 'present'); assert.equal(dan.place, 'class');
    assert.equal(after.guests.length, 0, 'гостем больше не числится');
  } finally { server.close(); }
});

test('преподаватель: гость — «Это ученик…» → урок засчитан ученику из списка, телефон узнаётся дальше', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа 17', students: 'Беков Тимур Эркинович\nОсмонов Бакыт', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    // написал имя так, что сопоставить нельзя (кличка), — гость
    assert.equal((await call('POST', `/api/live/${code}/guest`, { device: 'd-t', name: 'Тима Беков' })).status, 200);
    await call('POST', `/api/live/${code}/beat`, { device: 'd-t', visible: true }, { 'x-real-ip': SCHOOL });
    const guests = (await call('GET', `/api/teacher/groups/${g.id}/guests`)).data;
    const bek = g.students.find((s) => s.fullName.startsWith('Беков'));
    const r = await call('POST', `/api/teacher/guests/${guests[0].id}/link`, { studentId: bek.id });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    const m = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data[0];
    assert.equal(m.students.find((s) => s.studentId === bek.id).status, 'present');
    assert.equal(m.guests.length, 0);
    const again = await call('POST', `/api/live/${code}/beat`, { device: 'd-t', visible: true }, { 'x-real-ip': SCHOOL });
    assert.equal(again.data.guest, false); assert.equal(again.data.name, 'Беков Тимур Эркинович');
    const m2 = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data[0];
    assert.equal(m2.students.filter((s) => s.studentId === bek.id).length, 1, 'одна строка у ученика');
  } finally { server.close(); }
});

// 19.11, Кирилл: гость вписал ФИО, похожее на ученика из списка, — пусть сам поймёт, что он ученик, и введёт код.
// «Возможно, это вы: Фамилия Имя?» — «Да» → код ученика (уточнить у преподавателя), «Нет» → гостем. Код не раскрываем,
// по одному имени урок ученику не засчитываем.
test('гость с похожим ФИО: «Возможно, это вы…» → код засчитывает урок ученику; «Нет» — гостем, урок ученику не засчитан', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (method, path, body) => { const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', 'x-real-ip': SCHOOL }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json() }; };
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа 15', students: 'Асанова Алина Бакытовна\nBekov Timur\nОсмонов Бакыт', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const asan = g.students.find((s) => s.fullName.startsWith('Асанова'));

    // опечатка, порядок слов, без отчества, латиница — подсказка с фамилией и именем из списка
    for (const [typed, maybe] of [['Асонова Алина', 'Асанова Алина'], ['алина асанова', 'Асанова Алина'], ['Asanova Alina', 'Асанова Алина'], ['Беков Тимур', 'Bekov Timur']]) {
      const r = await pub('POST', `/api/live/${code}/guest`, { device: 'd-1', name: typed });
      assert.equal(r.status, 409, typed + ': ' + JSON.stringify(r.data));
      assert.equal(r.data.maybe, maybe, typed);
      assert.ok(!JSON.stringify(r.data).includes(asan.pin), 'код ученика не раскрываем');
    }
    // непохожее имя — сразу гость, без подсказки
    const other = await pub('POST', `/api/live/${code}/guest`, { device: 'd-2', name: 'Усенов Данияр' });
    assert.equal(other.status, 200); assert.equal(other.data.maybe, undefined);

    // «Нет, это не я» — гостем; урок Асановой по одному имени не засчитан
    const no = await pub('POST', `/api/live/${code}/guest`, { device: 'd-3', name: 'Асонова Алина', notMe: true });
    assert.equal(no.status, 200, JSON.stringify(no.data)); assert.equal(no.data.guest, true);
    for (let i = 0; i < 2; i++) await pub('POST', `/api/live/${code}/beat`, { device: 'd-3', visible: true });
    let m = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data[0];
    assert.notEqual(m.students.find((s) => s.studentId === asan.id)?.status, 'present', 'по имени не засчитываем');
    assert.equal(m.guests.length, 1);

    // «Да» → код ученика: неверный — нет, верный — урок её
    assert.equal((await pub('POST', `/api/live/${code}/beat`, { device: 'd-1', pin: '000000', visible: true })).status >= 400, true);
    const yes = await pub('POST', `/api/live/${code}/beat`, { device: 'd-1', pin: asan.pin, visible: true });
    assert.equal(yes.status, 200, JSON.stringify(yes.data)); assert.equal(yes.data.name, 'Асанова Алина Бакытовна');
    m = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data[0];
    assert.equal(m.students.find((s) => s.studentId === asan.id).status, 'present');
  } finally { server.close(); }
});
