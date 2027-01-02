// «Скорость кода» (SPEC.md §7.28): кусок кода из пройденного; скорость = (верные знаки / 5) в минуту; засчитывается от 95%
// точности; свой рекорд, телефон и ноутбук отдельно; вставка и нечеловеческая скорость не засчитываются.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as speed from '../../server/services/speed.js';

test('скорость кода: подсчёт верных знаков без отступов в начале строк, слова по 5 знаков', () => {
  const code = 'if (a) {\n  b();\n}';
  const s = speed.score(code, 'if (a) {\nb();\n}', 6000);
  assert.equal(s.accuracy, 1, 'отступы в начале строки не ошибка');
  assert.equal(s.wpm, Math.round((s.right / 5) / 0.1));
  const half = speed.score(code, 'if (x) {\nb();\n}', 6000);
  assert.ok(half.accuracy < 1 && half.right === s.right - 1);
  assert.equal(speed.score(code, '', 6000).accuracy, 0);
  assert.ok(speed.score(code, code + ' лишнее', 6000).accuracy < 1, 'лишнее в конце снижает точность');
});

test('скорость кода: кусок из пройденного урока; точно — рекорд; неточно, вставка, слишком быстро — не засчитано', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Скорость-' + Math.random().toString(36).slice(2, 6), position: 'js/16', students: 'Асанова Алина' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const stu = { cookie: '' };
    const n = (await call('GET', `/api/me/${token}/speed`, undefined, stu)).data;
    assert.ok(n.snippet.code.length >= 40 && n.snippet.code.length <= 220, 'кусок на 20–40 секунд: ' + n.snippet.code.length);
    assert.deepEqual(n.record, { phone: null, laptop: null });
    const send = (b) => call('POST', `/api/me/${token}/speed`, { snippet: n.snippet.id, device: 'phone', ...b }, stu);
    const ms = Math.round(n.snippet.code.length / 150 * 60_000); // 150 знаков в минуту: обычная скорость
    let r = (await send({ typed: n.snippet.code, ms })).data;
    assert.equal(r.counted, true); assert.equal(r.newRecord, true); assert.equal(r.record, null);
    r = (await send({ typed: n.snippet.code.slice(0, Math.floor(n.snippet.code.length * 0.8)), ms })).data;
    assert.equal(r.counted, false); assert.match(r.why, /засчитывается от 95%/);
    r = (await send({ typed: n.snippet.code, ms, pasted: true })).data;
    assert.equal(r.flagged, true); assert.equal(r.counted, false);
    r = (await send({ typed: n.snippet.code, ms: 1000 })).data;
    assert.equal(r.flagged, true, 'весь кусок за секунду — вставка');
    const again = (await call('GET', `/api/me/${token}/speed`, undefined, stu)).data;
    assert.ok(again.record.phone > 0 && again.record.laptop === null, 'рекорд телефона отдельно от ноутбука');
    assert.equal((await call('POST', `/api/me/${token}/speed`, { snippet: 'js/22#abc', typed: 'x', ms: 5000 }, stu)).status, 403, 'урок, который группа не проходила');
  } finally { server.close(); }
});

// 02.12, Кирилл: «код пусть даётся тот только, который они по программе проходили. Типо если html css только проходят то свойства
// пусть учатся быстро печатать а не интерфейсы с ts». Группа на HTML: каждый кусок из уже пройденного урока HTML и CSS, с его названием
test('скорость кода: группа на HTML получает только код пройденных уроков HTML и CSS', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Печать-' + Math.random().toString(36).slice(2, 6), position: 'html/09', students: 'Асанова Алина' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const seen = new Set();
    for (let i = 0; i < 30; i++) {
      const n = (await call('GET', `/api/me/${token}/speed`, undefined, { cookie: '' })).data;
      assert.match(n.snippet.lesson, /^html\/0[1-8]$/, 'кусок из пройденного урока HTML: ' + n.snippet.lesson);
      assert.match(n.lesson.name, /^HTML&CSS #\d+$/, 'ученик видит, из какого урока код');
      assert.ok(n.lesson.title);
      seen.add(n.snippet.lesson);
    }
    assert.ok(seen.size > 1, 'куски из разных пройденных уроков');
  } finally { server.close(); }
});

// 02.12, Кирилл: «надо, чтобы если один раз неправильно, чтобы дальше ученика не пропускало». Экран не пропускает неверный знак,
// поэтому набранное всегда верно: точность считается по нажатиям, ошибки присылает экран
test('скорость кода: неверные нажатия снижают точность, даже если набранное в итоге верно', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Ошибки-' + Math.random().toString(36).slice(2, 6), position: 'html/09', students: 'Асанова Алина' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const n = (await call('GET', `/api/me/${token}/speed`, undefined, { cookie: '' })).data;
    const total = speed.score(n.snippet.code, n.snippet.code, 60_000).right;
    const ms = Math.round(total / 150 * 60_000);
    const send = (errors) => call('POST', `/api/me/${token}/speed`, { snippet: n.snippet.id, typed: n.snippet.code, ms, device: 'laptop', errors }, { cookie: '' });
    let r = (await send(1)).data;
    assert.equal(r.accuracy, total / (total + 1), 'одна ошибка: верные знаки из всех нажатий');
    assert.equal(r.counted, true, 'одна ошибка на кусок: выше 95%');
    r = (await send(Math.ceil(total * 0.1))).data;
    assert.ok(r.accuracy < 0.95 && r.counted === false, 'много ошибок: не засчитано, хотя набранное верно');
    assert.match(r.why, /засчитывается от 95%/);
    assert.equal((await send('много')).data.accuracy, 1, 'непонятное число ошибок не ломает подсчёт');
  } finally { server.close(); }
});

// 02.01: на «—» и «ёлочках» набор вставал навсегда (на клавиатуре Windows их нет); «Точность 95%: засчитывается от 95%» при 94,8%
test('скорость кода: в кусках только знаки с клавиатуры; точность округлена вниз; слишком долгий набор объяснён', async () => {
  const fs = await import('node:fs');
  for (const t of ['html', 'htmlx', 'js', 'git', 'ts', 'react', 'node', 'nest', 'plus']) for (const n of fs.readdirSync(new URL(`../../course/${t}/`, import.meta.url)).filter((x) => /^\d\d$/.test(x))) {
    for (const s of speed.snippetsOf(`${t}/${n}`)) assert.match(s.code, /^[\n -~А-Яа-яЁё]+$/, s.id);
  }
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Знаки-' + Math.random().toString(36).slice(2, 6), position: 'js/16', students: 'Асанова Алина' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const sn = speed.snippetsOf('js/15').map((s) => ({ ...s, n: speed.score(s.code, s.code, 1).right })).find((s) => { const e = Math.floor(s.n * 0.05 / 0.95) + 1; return Math.round(s.n / (s.n + e) * 100) === 95; });
    assert.ok(sn, 'есть кусок, где 94,5–95%');
    const send = (b) => call('POST', `/api/me/${token}/speed`, { snippet: sn.id, typed: sn.code, ms: 60_000, device: 'laptop', ...b }, { cookie: '' });
    const r = (await send({ errors: Math.floor(sn.n * 0.05 / 0.95) + 1 })).data;
    assert.deepEqual([r.counted, r.why], [false, 'Точность 94%: засчитывается от 95%']);
    const long = await send({ ms: 11 * 60_000 });
    assert.equal(long.status, 400); assert.match(long.data.error, /дольше 10 минут/);
  } finally { server.close(); }
});

// 26.12 (STATUS «Известные проблемы» 01.12): резка кода берётся из движка между явными метками. Перестановка соседнего кода её не ломает;
// пропавшие метки — понятная ошибка, а не тихо пустая «Печать кода»
test('скорость кода: резка из движка по меткам <type-snippet>, без меток — явная ошибка', async () => {
  const fs = await import('node:fs');
  const E = fs.readFileSync(new URL('../../course/engine/engine.js', import.meta.url), 'utf8');
  const cut = speed.engineSnippet(E);
  assert.equal(cut('const a = 1; // пояснение\nconsole.log(a);'), 'const a = 1;\nconsole.log(a);', 'комментарии срезаны, код тот же, что на слайде');
  // соседний код переставили: метки едут вместе с куском — работает
  const moved = 'let TYPE_ITEMS = null;\nfunction other() {}\n' + E.slice(E.indexOf('// <type-snippet>'), E.indexOf('// </type-snippet>') + 18) + '\nconst x = 1;';
  assert.equal(speed.engineSnippet(moved)('let b = 2;\nb++;'), 'let b = 2;\nb++;');
  assert.throws(() => speed.engineSnippet(E.replace('// <type-snippet>', '')), /нет меток/);
  assert.throws(() => speed.engineSnippet('// <type-snippet>\nconst y = 1;\n// </type-snippet>'), /нет функции typeSnippet/);
});
