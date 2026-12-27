// Автопроверка Node и Nest по коду (engine/code-check.js, server/services/static-check.js). Код ученика не выполняется.
// Цена ошибки: итог сразу становится оценкой, поэтому верная работа обязана пройти, как бы она ни была написана.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { exportStatic, forgotOk, readProject } from '../../scripts/export-static.mjs';
import { loadParser, runStatic } from '../../engine/code-check.js';
import * as practice from '../../server/services/practice.js';
import { restyle } from './restyle.mjs';

const { out, problems } = await exportStatic();
await loadParser();
const start = (id, part) => readProject(`course/${id}/materials/${part}`);
const solution = (id, part) => ({ ...start(id, part), ...readProject(`course/${id}/teacher/${part}-solution`) });
const parts = Object.entries(out).flatMap(([id, ps]) => Object.entries(ps).map(([part, t]) => [id, part, t]));
// шаги, где чего-то не хватает: { 3: ['маршрут …'] }; сломанная проверка (ok: null) тоже считается
const misses = (files, t) => Object.fromEntries([...runStatic(files, t.check).steps].map(([n, l]) => [n, l.filter((x) => x.ok !== true).map((x) => x.label)]).filter(([, l]) => l.length));

test('engine/static-checks.json свежий, у каждого шага ТЗ есть проверка или причина, почему её нет', () => {
  assert.deepEqual(problems, []);
  assert.equal(parts.length, 63);
  assert.deepEqual(JSON.parse(fs.readFileSync('engine/static-checks.json', 'utf8')), JSON.parse(JSON.stringify(out)), 'запустите: node scripts/export-static.mjs');
  assert.equal(forgotOk('need("x", () => c.route("GET", "/") && c.uses("a"))').length, 1);
});

test('решение учителя проходит все шаги, в пустой заготовке нет ни одного сделанного', () => {
  for (const [id, part, t] of parts) {
    assert.deepEqual(misses(solution(id, part), t), {}, id + ' ' + part);
    const empty = misses(start(id, part), t);
    assert.deepEqual(t.steps.filter((s) => s.checked && !empty[s.n]).map((s) => s.n), [], id + ' ' + part + ': шаг засчитан в пустой заготовке');
  }
});

test('то же решение с другими именами, порядком и записью функций проходит', () => {
  for (const [id, part, t] of parts) assert.deepEqual(misses(restyle(solution(id, part), Object.values(start(id, part)).join('\n')), t), {}, id + ' ' + part);
});

const OTHER = 'tests/lesson/static-other/';
test('десять работ, написанных иначе, чем решение учителя, проходят', () => {
  const list = fs.readdirSync(OTHER);
  assert.equal(list.length, 10);
  for (const dir of list) {
    const [track, n, part] = dir.split('-'), id = track + '/' + n;
    assert.deepEqual(misses({ ...start(id, part), ...readProject(OTHER + dir) }, out[id][part]), {}, dir);
  }
});

// урок, часть, что испортить в решении, какие шаги обязаны не пройти (остальные проходят)
const BREAKS = [
  ['node/01', 'solo', /process\.exitCode = 1/g, '', [5]],
  ['node/02', 'solo', /Нет заметки/g, 'Нет', [4]],
  ['node/03', 'solo', /\.patch\(/g, '.head(', [4]],
  ['node/04', 'joint', /"x-api-key"/g, '"x-key"', [7]],
  ['node/05', 'solo', /app\.use\(helmet\(\)\);?/g, '', [8]],
  ['nest/01', 'solo', /@HttpCode\(204\)/g, '', [6]],
  ['nest/02', 'solo', /@Put\(":id"\)/g, '@Get("x")', [6]],
  ['nest/03', 'solo', /@Global\(\)/g, '', [2]],
  ['nest/04', 'solo', /forbidNonWhitelisted: true,?/g, '', [1]],
  ['nest/05', 'solo', /"Чужая заметка"/g, '"Нельзя"', [3]],
  ['nest/06', 'solo', /attachment;/g, 'inline;', [2]],
  ['nest/07', 'homework', /PartialType\(CreateMovieDto\)/g, 'CreateMovieDto', [1]],
  ['nest/08', 'solo', /"P2003"/g, '"P1"', [3, 5]],
  ['nest/09', 'joint', /skipDuplicates|createMany/g, 'create', [7]],
  ['nest/10', 'solo', /@@unique\(\[eventId, user\]\)/g, '', [1]],
  ['nest/11', 'solo', /select: PUBLIC, orderBy/g, 'orderBy', [3]],
  ['nest/12', 'solo', /_count: \{ select: \{ entries: true \} \}/g, '', [3]],
  ['nest/13', 'solo', /@Roles\("admin"\)/g, '', [3]],
  ['nest/14', 'joint', /"PATCH"/g, '"POST"', [4]],
  ['nest/15', 'joint', /new Event\("auth:expired"\)/g, 'new Event("x")', [4]],
  ['nest/16', 'homework', /Фильм не найден/g, 'Ой', [6]],
];
test('испорчен один шаг: не проходит он, остальные засчитаны', () => {
  assert.deepEqual([...new Set(BREAKS.map((b) => b[0]))], Object.keys(out).sort((a, b) => b.split('/')[0].localeCompare(a.split('/')[0]) || a.localeCompare(b)), 'нужен пример на каждый урок');
  for (const [id, part, from, to, want] of BREAKS) {
    const ok = solution(id, part), bad = Object.fromEntries(Object.entries(ok).map(([f, x]) => [f, /check\.ts$|TASK\.ts$/.test(f) ? x : x.replace(from, to)]));
    assert.notDeepEqual(bad, ok, id + ': замена ничего не изменила');
    assert.deepEqual(Object.keys(misses(bad, out[id][part])).map(Number), want, id + ' ' + part);
  }
});

// 27.12: одинаковую проверку ученик выносит в помощник, и текст ошибки стоит в месте вызова
test('текст ошибки передан в помощник, проверка маршрута вынесена в константу: засчитано; другой текст: нет', () => {
  const F = 'src/admin/admin.module.ts', ok = solution('nest/13', 'homework'), t = out['nest/13'].homework;
  const helper = (text) => ({ ...ok, [F]: ok[F].replace('throw new BadRequestException("Нельзя менять свою роль")', `this.no("${text}")`).replace('  async setRole(', '  private no(message: string): never { throw new BadRequestException(message); }\n\n  async setRole(') });
  assert.notEqual(helper('x')[F], ok[F]);
  assert.deepEqual(misses(helper('Нельзя менять свою роль'), t), {});
  assert.equal(Object.keys(misses(helper('Ой'), t)).length, 1);
  const was = solution('node/04', 'joint'), now = Object.fromEntries(Object.entries(was).map(([f, x]) => [f, x.replace(/^(.*\.post\("\/",) requireKey,/m, 'const guards = [requireKey];\n$1 guards,')]));
  assert.notDeepEqual(now, was);
  assert.deepEqual(misses(now, out['node/04'].joint), {});
});

// ── через общую проверку практик: то, что придёт с сайта ──
const grade = (id, part, files) => practice.grade(id, part, practice.fromList(files));

test('общая проверка: части видны, решение получает все шаги, заготовка получает подсказку', async () => {
  assert.deepEqual(Object.keys(practice.available('nest/08')).sort(), ['homework', 'joint', 'solo']);
  const all = await grade('nest/08', 'homework', solution('nest/08', 'homework'));
  assert.equal(all.done, all.total);
  assert.ok(all.total >= 5);
  assert.equal(all.first, null);
  assert.deepEqual(all.notes, []);
  const none = await grade('nest/08', 'homework', start('nest/08', 'homework'));
  assert.ok(none.done < none.total && none.first.labels.length > 0);
});

test('ошибка в записи кода: файл и строка в замечании, остальные файлы проверены', async () => {
  const files = solution('node/04', 'joint');
  const name = Object.keys(files).find((f) => /menu\.repository\.ts$/.test(f));
  const r = await grade('node/04', 'joint', { ...files, [name]: files[name] + '\nconst x = {{;\n' });
  const line = files[name].split('\n').length + 1;
  assert.ok(r.notes.some((x) => x.includes('menu.repository.ts') && x.includes(String(line))), JSON.stringify(r.notes));
  assert.equal(r.steps.find((s) => s.n === 1).state, 'ok', 'шаг из другого файла засчитан');
});

test('нет кода, нет schema.prisma, файлы без папок: понятное замечание, лишнего «не сделано» нет', async () => {
  const none = await practice.grade('nest/08', 'solo', { 'README.md': 'привет' });
  assert.equal(none.empty, true);
  assert.equal(none.done, 0);
  const files = solution('nest/08', 'joint');
  const noSchema = await practice.grade('nest/08', 'joint', Object.fromEntries(Object.entries(files).filter(([f]) => !/prisma\/schema/.test(f))));
  assert.ok(noSchema.notes.some((x) => x.includes('schema.prisma')));
  const flat = await practice.grade('nest/08', 'joint', Object.fromEntries(Object.entries(files).map(([f, x]) => [f.split('/').pop(), x])));
  assert.equal(flat.done, flat.total, JSON.stringify(flat.first));
});

test('код ученика не выполняется', async () => {
  const files = solution('node/03', 'solo');
  globalThis.__ran = false;
  const r = await grade('node/03', 'solo', { ...files, 'src/evil.ts': 'globalThis.__ran = true; process.exit(1);' });
  assert.equal(globalThis.__ran, false);
  assert.equal(r.done, r.total);
});

test('Git #4: страницы проверяются, публикация и README нет', async () => {
  for (const part of ['solo', 'homework']) {
    const dir = 'course/git/04/', mat = readProject(dir + 'materials/' + part);
    const sol = await practice.grade('git/04', part, { ...mat, ...readProject(dir + 'teacher/' + part + '-solution') });
    assert.equal(sol.done, sol.total, part + ' ' + JSON.stringify(sol.first));
    assert.ok(sol.total >= 5);
    const empty = await practice.grade('git/04', part, mat);
    assert.ok(empty.done < empty.total);
  }
});
