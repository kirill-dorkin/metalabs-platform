// Общие помощники тестов: база в памяти, маленький банк, клиент с cookie
// TEST_DATABASE_URL=postgres://… — прогнать те же тесты на Postgres (база должна быть пустой)
// тесты не трогают настоящие базы и не ведут себя как сайт на Vercel (сборка на Vercel запускает тесты)
for (const k of ['VERCEL', 'DATABASE_URL', 'EXAM_SOURCE_DATABASE_URL', 'ABLY_API_KEY', 'STUDENT_EVENTS_TOKEN']) delete process.env[k];
process.env.SQLITE_PATH = ':memory:';
process.env.TEACHER_PASSWORD = 'secret';
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
else delete process.env.DATABASE_URL;

import { setBankForTests } from '../../engine/lessons.js';
import { createPlatform } from '../../server/app.js';

export const BANK = {
  slidesUrl: 'https://slides.test',
  lessons: [{
    id: 'js/14', track: 'js', n: 14, title: 'JavaScript #14. DOM: поиск элементов',
    skills: { find: 'querySelector', all: 'querySelectorAll' },
    questions: [
      { id: 'q1', skill: 'find', slide: 3, type: 'single', text: 'Что вернёт querySelector, если ничего не нашёл?', options: ['null', 'undefined', '[]'], correct: 0, explain: 'null — «ничего».' },
      { id: 'q2', skill: 'all', slide: 5, type: 'single', text: 'Что вернёт querySelectorAll?', options: ['NodeList', 'Array', 'Element'], correct: 0, explain: 'NodeList.' },
      { id: 'q3', skill: 'all', slide: 5, type: 'multi', text: 'Что есть у NodeList?', options: ['forEach', 'length', 'map'], correct: [0, 1], explain: 'map нет.' },
    ],
  }],
};
setBankForTests(BANK);

// 24.12, Кирилл: «Только ученики из crm могут состоять в группах» — менеджер больше не вписывает имена списком (сервер отвечает 400).
// Тестам, где важен готовый список группы, а не путь через код CRM, группа создаётся у менеджера, а ученики — напрямую, как старый список
export async function managerGroup(call, { students, ...body }) {
  const r = await call('POST', '/api/manager/groups', body);
  if (r.status === 200 && students) {
    const groups = await import('../../server/services/groups.js');
    await (await import('../../server/services/exam.js')).syncGroupRoster(await groups.addStudents(r.data.id, { students }));
  }
  return r;
}

export async function startServer() {
  // 27.12: каникулы по умолчанию (31.12–03.01) убирают пары — тесты не зависят от даты прогона; кто проверяет каникулы, ставит их сам
  await (await import('../../server/services/settings.js')).setHolidays([]);
  const server = createPlatform().listen(0);
  await new Promise((ok) => server.once('listening', ok));
  const base = 'http://localhost:' + server.address().port;
  let cookie = '';
  async function call(method, path, body, headers = {}) {
    const res = await fetch(base + path, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() };
  }
  return { server, call };
}

// Тест урока js/14 из кабинета ученика (ключ кабинета token): right — сколько вопросов из трёх ответить верно → итог попытки
export async function takeTest(call, token, right) {
  const s = await call('POST', '/api/lesson/start', { lessonId: 'js/14', me: token, device: 'w-dev' });
  if (s.status !== 200) throw new Error('тест не начался: ' + JSON.stringify(s.data));
  const tk = { 'x-attempt-token': s.data.token };
  const st = (await call('GET', '/api/lesson/state', undefined, tk)).data;
  const want = Object.fromEntries(BANK.lessons[0].questions.map((q) => [q.id, [].concat(q.correct).map((i) => q.options[i])]));
  let n = 0;
  for (const q of st.questions) {
    const good = want[q.id].map((t) => q.options.indexOf(t));
    await call('PUT', '/api/lesson/answer', { id: q.id, choice: n++ < right ? good : [q.options.findIndex((_, i) => !good.includes(i))] }, tk);
  }
  return (await call('POST', '/api/lesson/finish', {}, tk)).data;
}
