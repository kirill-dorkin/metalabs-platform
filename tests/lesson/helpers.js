// Общие помощники тестов: база в памяти, маленький банк, клиент с cookie
// TEST_DATABASE_URL=postgres://… — прогнать те же тесты на Postgres (база должна быть пустой)
// тесты не трогают настоящие базы и не ведут себя как сайт на Vercel (сборка на Vercel запускает тесты)
for (const k of ['VERCEL', 'DATABASE_URL', 'EXAM_SOURCE_DATABASE_URL', 'ABLY_API_KEY']) delete process.env[k];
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

export async function startServer() {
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
    if (set && !set.startsWith('mlp_dev=')) cookie = set.split(';')[0]; // mlp_dev (устройство ученика, 23.12) не подменяет вход учителя: тесты шлют его сами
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
