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
  assert.match(run(w, 'gti status').out.join('\n'), /command not found[\s\S]*опечатка: git/);
  run(w, 'cd site'); run(w, 'git init');
  assert.match(run(w, 'git commit -m "x"').out.join('\n'), /no changes added|nothing/, 'без add — нечего сохранять');
  assert.match(run(w, 'git commit').out.join('\n'), /подпись/);
  run(w, 'git add .'); assert.match(run(w, 'git commit -m "Первый"').out[0], /\[main \(root-commit\) \w{7}\] Первый/);
  assert.deepEqual(status(w), { staged: [], changed: [], untracked: [], deleted: [] });
  run(w, 'echo "<p>a</p>" >> index.html');
  assert.deepEqual(run(w, 'git status --short').out, [' M index.html']);
  assert.match(run(w, 'git push').out.join('\n'), /no upstream branch[\s\S]*git push -u origin main/);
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
