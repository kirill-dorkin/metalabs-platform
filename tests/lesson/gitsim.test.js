// Тренажёр Git в браузере (29.11, Кирилл: «Практика по git и github плохо сейчас продумана… через сайт, чтобы они могли попрактиковаться
// в использовании команд»): каждое задание Git #1–4 проходится командами из подсказок, шаги засчитываются по порядку; команды отвечают,
// как настоящий Git; типичные ошибки новичка — понятным пояснением.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, createWorld, status, ghCreate, ghEdit, ghMergePR } from '../../web/gitsim/git.js';
import { MISSIONS, progress } from '../../web/gitsim/missions.js';

// «Справа: …» — кнопка на панели GitHub (на странице она вызывает то же самое)
function act(w, line, mission) {
  if (/Новый репозиторий/.test(line)) return ghCreate(w, 'coffee-site');
  if (/Правка на GitHub/.test(line)) return ghEdit(w, 'aigul/coffee-site', 'README.md', '# Кофейня Утро', 'Описание проекта');
  if (/Pull Request/.test(line)) return ghMergePR(w, 'aigul/master-site', 'feature/contacts');
  return run(w, line);
}

for (const [id, m] of Object.entries(MISSIONS)) {
  test(`${m.title}: все шаги по подсказкам`, () => {
    const w = m.world();
    let done = [];
    assert.equal(progress(m, w).active, 0, 'в начале активен первый шаг');
    m.steps.forEach((s, i) => {
      for (const line of s.hint.split('\n')) act(w, line, m);
      const p = progress(m, w, done);
      done = p.marks;
      assert.ok(p.marks[i], `${id} шаг ${i + 1} «${s.text}» засчитан`);
    });
    assert.equal(progress(m, w, done).active, -1, 'все шаги сделаны');
  });
}

test('команды: ответы как у Git и пояснения новичку', () => {
  const w = createWorld({ projects: { site: { files: { 'index.html': '<h1>Hi</h1>' }, repo: null } } });
  assert.match(run(w, 'git status').out.join('\n'), /not a git repository[\s\S]*→ вы не в папке проекта/);
  assert.match(run(w, 'git help').out.join('\n'), /usage: git[\s\S]*commit/, 'git help — список команд');
  assert.match(run(w, 'git --help').out.join('\n'), /usage: git/);
  assert.match(run(w, 'git halp').out.join('\n'), /most similar command is[\s\S]*опечатка\? git help/);
  assert.match(run(w, 'gti status').out.join('\n'), /command not found[\s\S]*опечатка\? git/);
  run(w, 'cd site'); run(w, 'git init');
  assert.match(run(w, 'git commit -m "x"').out.join('\n'), /no changes added|nothing/, 'без add — нечего сохранять');
  assert.match(run(w, 'git commit').out.join('\n'), /подпись/);
  run(w, 'git add .'); assert.match(run(w, 'git commit -m "Первый"').out[0], /\[main \(root-commit\) \w{7}\] Первый/);
  assert.deepEqual(status(w), { staged: [], changed: [], untracked: [], deleted: [] });
  run(w, 'echo "<p>a</p>" >> index.html');
  assert.deepEqual(run(w, 'git status --short').out, [' M index.html']);
  assert.match(run(w, 'git push').out.join('\n'), /no upstream branch[\s\S]*git push -u origin main/);
  // 29.11 (снимок Кирилла): «git branch -c имя» — не ветка «-c», а копия; перейти не переходит
  assert.match(run(w, 'git branch -c feature/y').out.join('\n'), /остались в main[\s\S]*git switch -c feature\/y/);
  assert.ok(!run(w, 'git branch').out.some((l) => /-c/.test(l)), 'ветки с именем «-c» нет');
  assert.match(run(w, 'git branch -x').out[0], /unknown switch/);
  assert.match(run(w, 'git switch -x').out[0], /unknown switch/);
  run(w, 'git branch -D feature/y');
  assert.match(run(w, 'git switch -c feature/x').out[0], /Switched to a new branch/, 'изменения переносятся в новую ветку');
  run(w, 'git commit -am "a"');
  run(w, 'echo "<p>b</p>" >> index.html'); // несохранённое, а main на другом снимке — не переключит
  assert.match(run(w, 'git switch main').out.join('\n'), /overwritten[\s\S]*сначала сохраните/);
  run(w, 'git restore index.html'); run(w, 'git switch main');
  assert.match(run(w, 'git branch -d feature/x').out.join('\n'), /not fully merged/);
  assert.match(run(w, 'git merge feature/x').out.join('\n'), /Fast-forward/);
  assert.equal(run(w, 'git branch -d feature/x').out[0], 'Deleted branch feature/x.');
  // push без репозитория на GitHub, потом отказ «fetch first», если на GitHub новее
  run(w, 'git remote add origin https://github.com/aigul/site.git');
  assert.match(run(w, 'git push -u origin main').out.join('\n'), /Repository not found[\s\S]*Новый репозиторий/);
  ghCreate(w, 'site');
  assert.match(run(w, 'git push -u origin main').out.join('\n'), /\[new branch\]\s+main -> main/);
  ghEdit(w, 'aigul/site', 'README.md', '# Site');
  run(w, 'echo "x" > a.txt'); run(w, 'git add a.txt'); run(w, 'git commit -m "a"');
  assert.match(run(w, 'git push').out.join('\n'), /rejected[\s\S]*сначала git pull/);
  assert.match(run(w, 'git pull').out.join('\n'), /Merge made/);
  assert.match(run(w, 'git push').out[0], /To https:\/\/github.com\/aigul\/site.git/);
});

// 02.01: ошибка в адресе origin была навсегда, хотя урок Git #2 сам учит git remote set-url
test('origin: неверный адрес исправляется, remove убирает, незнакомая подкоманда не молчит', () => {
  const w = MISSIONS['git/02'].world();
  ghCreate(w, 'coffee-site');
  run(w, 'git remote add origin https://github.com/alina/coffee-site.git');
  assert.match(run(w, 'git push -u origin main').out.join('\n'), /Repository not found[\s\S]*git remote set-url origin/);
  assert.match(run(w, 'git remote add origin https://github.com/aigul/coffee-site.git').out.join('\n'), /already exists[\s\S]*git remote set-url origin https:\/\/github.com\/aigul\/coffee-site.git/);
  assert.deepEqual(run(w, 'git remote set-url origin https://github.com/aigul/coffee-site.git'), { out: [], ok: true });
  assert.match(run(w, 'git push -u origin main').out.join('\n'), /main -> main/);
  assert.equal(run(w, 'git remote remove origin').ok, true); assert.deepEqual(run(w, 'git remote').out, []);
  assert.equal(run(w, 'git remote rm origin').ok, false); assert.equal(run(w, 'git remote foo').ok, false);
});
test('шаг закрывает своя команда: git status с ошибкой и git status до правки не в счёт', () => {
  const m = MISSIONS['git/01'], w = m.world(), n = (done) => progress(m, w, done).marks.filter(Boolean).length;
  for (const c of ['cd coffee-site', 'git status', 'git init']) run(w, c);
  assert.equal(n(), 2, 'git status ответил ошибкой: шаг 3 ещё ждёт');
  for (const c of ['git status', 'git add .', 'git commit -m "Главная"', 'echo "<p>Меню</p>" >> index.html']) run(w, c);
  assert.equal(n(), 6, 'шаг 7 ждёт git diff после правки');
  run(w, 'git diff'); assert.equal(n(), 7);
});
test('Pull Request: правка напарника в main остаётся, разные правки одного файла это конфликт', () => {
  const w = MISSIONS['git/04'].world(), gh = w.github['aigul/master-site'];
  for (const c of ['git switch -c feature/contacts', 'echo "<h1>Контакты</h1>" > contacts.html', 'git add .', 'git commit -m "Контакты"', 'git push -u origin feature/contacts']) run(w, c);
  ghEdit(w, 'aigul/master-site', 'README.md', '# Мастерская');
  assert.equal(ghMergePR(w, 'aigul/master-site', 'feature/contacts'), '');
  assert.deepEqual(Object.keys(gh.commits[gh.branches.main].tree).sort(), ['README.md', 'contacts.html', 'index.html', 'style.css']);
  for (const c of ['echo "<h1>Мы тут</h1>" > contacts.html', 'git commit -am "Мы тут"', 'git push']) run(w, c);
  ghEdit(w, 'aigul/master-site', 'contacts.html', '<h1>Где мы</h1>');
  const main = gh.branches.main;
  assert.match(ghMergePR(w, 'aigul/master-site', 'feature/contacts'), /Конфликт в contacts.html/); assert.equal(gh.branches.main, main);
});
test('вступление называет столько снимков, сколько в проекте', () => {
  assert.match(MISSIONS['git/02'].intro, /один снимок/); assert.equal(run(MISSIONS['git/02'].world(), 'git log --oneline').out.length, 1);
});

// 29.11 (Кирилл: «чтобы результаты тренажёра записывались за учеником»)
import { startServer } from './helpers.js';
test('результат тренажёра записывается за учеником: из кабинета и со слайда урока; виден учителю и в кабинете', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (method, path, body) => { const r = await fetch(base + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json() }; };
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Гит 17', students: 'Асанова Алина', position: 'js/14' })).data, st = g.students[0];
    const k = (await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: false })).data.token;
    assert.deepEqual((await pub('POST', `/api/me/${k}/gitsim`, { mission: 'git/01', done: 4 })).data, { mission: 'git/01', done: 4, total: 10, completed: false });
    assert.equal((await pub('POST', `/api/me/${k}/gitsim`, { mission: 'git/01', done: 2 })).data.done, 4, '«Начать заново» сделанное не стирает');
    assert.equal((await pub('POST', `/api/me/${k}/gitsim`, { mission: 'git/09', done: 1 })).status, 400);
    assert.equal((await pub('POST', `/api/me/${k}/gitsim`, { mission: 'git/01', done: 11 })).status, 400);
    // со слайда урока группы: по коду урока и устройству, которое уже отметилось
    const code = (await call('POST', '/api/live/create', { lesson: 'git/04', group: g.id })).data.code;
    await pub('POST', `/api/live/${code}/beat`, { device: 'dev-a', pin: st.pin, visible: true });
    assert.equal((await pub('POST', `/api/live/${code}/gitsim`, { device: 'чужое', mission: 'git/04', done: 6 })).status, 401, 'незнакомое устройство');
    assert.deepEqual((await pub('POST', `/api/live/${code}/gitsim`, { device: 'dev-a', mission: 'git/04', done: 6 })).data, { mission: 'git/04', done: 6, total: 6, completed: true });
    const card = (await call('GET', `/api/teacher/students/${st.id}/report`)).data.gitsim;
    assert.deepEqual(card.map((x) => [x.mission, x.done, x.completed]), [['git/01', 4, false], ['git/04', 6, true]]);
    assert.deepEqual((await pub('GET', `/api/me/${k}/cabinet`)).data.gitsim.map((x) => x.mission), ['git/01', 'git/04']);
  } finally { server.close(); }
});
