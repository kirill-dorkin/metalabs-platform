// Хуки Claude Code (.claude/settings.json). 28.11 (проход по всему проекту):
//  1) проверка перед выкладкой смотрела ветку и коммиты папки, где лежит скрипт (основной), а не той рабочей копии, откуда отправляют;
//  2) сводка в начале сессии обрезала STATUS.md до 9500 знаков, а одна строка «Обновлено» была длиннее — «Ждёт Кирилла» и
//     «Известные проблемы» до сессии не доходили.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '../..');
const run = (script, input, env = {}) => execFileSync('node', [path.join(ROOT, 'scripts', script)], { input: JSON.stringify(input), encoding: 'utf8', env: { ...process.env, ...env } });

test('выкладка из рабочей копии: проверяется её ветка и её коммиты, а не основной папки', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
  const git = (...a) => execFileSync('git', a, { cwd: tmp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', path.join(tmp, 'origin.git')]);
  const work = path.join(tmp, 'work');
  execFileSync('git', ['clone', '-q', path.join(tmp, 'origin.git'), work], { stdio: 'ignore' });
  const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: work, stdio: 'ignore' });
  fs.mkdirSync(path.join(work, 'server')); fs.mkdirSync(path.join(work, 'docs'));
  fs.writeFileSync(path.join(work, 'server', 'a.js'), '1'); fs.writeFileSync(path.join(work, 'docs', 'STATUS.md'), '1');
  g('add', '-A'); g('commit', '-qm', 'start'); g('push', '-q', 'origin', 'HEAD:main');
  fs.writeFileSync(path.join(work, 'server', 'a.js'), '2'); g('commit', '-qam', 'код без STATUS'); // эта копия меняет код, STATUS — нет
  const night = String(Date.parse('2026-11-29T20:00:00Z')); // воскресенье, 02:00 в Бишкеке: урока нет
  const out = run('guard-push.mjs', { cwd: work, tool_input: { command: 'git push origin HEAD:main' } }, { GUARD_DEPLOY: '1', GUARD_NOW: night });
  assert.match(out, /STATUS\.md/, 'отказ: в коммитах этой копии код без STATUS.md');
  const viaCd = run('guard-push.mjs', { cwd: ROOT, tool_input: { command: `cd ${work} && git push origin HEAD:main` } }, { GUARD_DEPLOY: '1', GUARD_NOW: night });
  assert.match(viaCd, /STATUS\.md/, '«cd папка && git push» — проверяется та папка');
  // 28.12: Vercel сам не собирает, простой push в main сайт не обновит
  assert.match(run('guard-push.mjs', { cwd: work, tool_input: { command: 'git push origin HEAD:main' } }, { GUARD_DEPLOY: '', GUARD_NOW: night }), /deploy\.sh/, 'мимо скрипта выкладки — отказ');
  // 01.12: у выкладки кода должна быть запись в журнале работ (docs/journal/), иначе «логи всего, что делаем» держатся на памяти
  const push = () => run('guard-push.mjs', { cwd: work, tool_input: { command: 'git push origin HEAD:main' } }, { GUARD_DEPLOY: '1', GUARD_NOW: night });
  fs.writeFileSync(path.join(work, 'docs', 'STATUS.md'), '2'); g('commit', '-qam', 'STATUS без журнала');
  assert.match(push(), /журнале работ/, 'отказ: код и STATUS есть, записи в журнале нет');
  fs.mkdirSync(path.join(work, 'docs', 'journal')); fs.writeFileSync(path.join(work, 'docs', 'journal', 'README.md'), 'правила');
  g('add', '-A'); g('commit', '-qm', 'только правила журнала');
  assert.match(push(), /журнале работ/, 'правила журнала — не запись');
  fs.writeFileSync(path.join(work, 'docs', 'journal', '2026-12-01-proba.md'), '# проба'); g('add', '-A'); g('commit', '-qm', 'запись журнала');
  assert.equal(push(), '', 'код, STATUS и запись журнала — выкладка проходит');
  fs.rmSync(tmp, { recursive: true, force: true });
  void git;
});

test('во время урока: команда «git push … main» остановлена, а те же слова внутри текста (заметка, письмо) — нет', () => {
  const lesson = String(Date.parse('2026-11-28T13:30:00Z')); // суббота, 19:30 в Бишкеке: урок 14 и 15 групп
  const deny = (command) => run('guard-push.mjs', { cwd: ROOT, tool_input: { command } }, { GUARD_NOW: lesson });
  assert.match(deny('git push origin HEAD:main'), /Сейчас урок/);
  assert.match(deny('npm test && git push origin cleanup:main'), /Сейчас урок/);
  assert.equal(deny("cat > note.md <<'EOF'\nпроверено: отправка login-screen:main через git push прошла\nEOF"), '');
  assert.equal(deny('grep -n "git push origin main" docs/HANDBOOK.md'), '');
});

test('сводка в начале сессии: «Ждёт Кирилла» и «Известные проблемы» помещаются', () => {
  const out = JSON.parse(run('session-brief.mjs', {})).hookSpecificOutput.additionalContext;
  assert.ok(out.length <= 9500);
  for (const h of ['## Сейчас в работе', '## Ждёт Кирилла', '## Известные проблемы', '## Последние записи журнала работ']) assert.ok(out.includes(h), h);
  assert.match(out, /Ветка: /, 'ветка и несохранённое не обрезаны пределом');
});
