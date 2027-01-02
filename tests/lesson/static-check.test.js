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
  assert.equal(parts.length, 102);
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
  ['plus/01', 'homework', /Скидка дня/g, 'Сегодня', [4]],
  ['plus/02', 'homework', /Мурлыка/g, 'Кот', [4]],
  ['plus/03', 'homework', /service_healthy/g, 'service_started', [4]],
  ['plus/04', 'homework', /443/g, '444', [3]],
  ['plus/05', 'homework', /toHaveBeenCalledWith/g, 'toHaveBeenSeen', [3]],
  ['plus/06', 'homework', /@Min\(1\)/g, '@Min(0)', [4]],
  ['plus/07', 'homework', /grid-cols-2/g, '', [4]],
  ['plus/08', 'homework', /md:grid-cols-2/g, '', [3]],
  ['plus/09', 'homework', /Пицца как дома/g, 'Ой', [2]],
  ['plus/10', 'homework', /Ищем самокаты/g, 'Ой', [2]],
  ['plus/11', 'homework', /Ремонт телефонов/g, 'Ой', [3]],
  ['plus/12', 'homework', /Ставка должна быть больше/g, 'Ой', [2]],
  ['plus/13', 'homework', /Нет такой комнаты/g, 'Ой', [2]],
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

// ── находки 02.01: работа верная, а не засчитана; работа неверная, а засчитана ──
const edit = (files, f, ...pairs) => pairs.reduce((all, [a, b]) => { assert.ok(all[f].includes(a), f + ': нет ' + a); return { ...all, [f]: all[f].replace(a, b) }; }, files);
const bad = (r) => r.steps.filter((s) => s.state === 'bad').map((s) => s.n);

test('порядок подключения: notFound до маршрутов, json после POST и createApp без return не засчитаны; GET до json можно', async () => {
  const ok = solution('node/04', 'homework'), F = 'src/app.ts', cut = '  app.use(notFound);\n  app.use(errorHandler);\n', json = '  app.use(express.json());\n';
  for (const files of [
    edit(ok, F, [cut, ''], [json, json + cut]),
    edit(ok, F, [json, ''], [cut, json + cut]),
    edit(ok, F, ['  return app;\n', '']),
  ]) assert.deepEqual(bad(await grade('node/04', 'homework', files)), [1]);
  // у /crash и товаров (без бонусного POST) тела нет
  const P = 'src/products/products.routes.ts', get = { ...ok, [P]: ok[P].slice(0, ok[P].indexOf('// БОНУС')) };
  assert.notEqual(get[P], ok[P]);
  const late = await grade('node/04', 'homework', edit(get, F, [json, ''], ['  app.use("/orders"', json + '  app.use("/orders"']));
  assert.equal(late.done, late.total, JSON.stringify(late.first));
  const app = solution('node/03', 'solo'), last = app[F].match(/\n  app\.use\(\(req, res\)[\s\S]*?\n  \}\);/)?.[0] || app[F].match(/\napp\.use\(\(req, res\)[\s\S]*?\n\}\);/)?.[0];
  assert.ok(last, 'последний app.use');
  const early = await grade('node/03', 'solo', edit(app, F, [last, ''], ['app.use(express.json());', 'app.use(express.json());' + last]));
  assert.ok(early.done < early.total);
});

test('прислали только свои файлы: готовые берём из заготовки; нет файла, который пишет ученик: просим его, а не ставим оценку', async () => {
  const all = solution('node/04', 'homework'), own = out['node/04'].homework.own;
  const mine = Object.fromEntries(own.map((f) => [f, all[f]]));
  const r = await grade('node/04', 'homework', mine);
  assert.equal(r.done, r.total, JSON.stringify(r.first));
  const less = Object.fromEntries(Object.entries(mine).filter(([f]) => !/orders\.routes/.test(f)));
  const no = await grade('node/04', 'homework', less);
  assert.equal(no.empty, true);
  assert.match(no.notes[0], /Не хватает файла src\/orders\/orders\.routes\.ts/);
  // nest/05: только свои классы, без app.module.ts. Раньше работу проверяли по прежнему домашнему
  const nest = solution('nest/05', 'homework'), part = Object.fromEntries(Object.entries(nest).filter(([f]) => /src\/common\//.test(f)));
  const n = await grade('nest/05', 'homework', part);
  assert.equal(n.empty, true);
  assert.match(n.notes[0], /app\.module\.ts/);
  // пустая заготовка без готовых файлов шагов не получает
  const start0 = start('node/04', 'homework'), none = await grade('node/04', 'homework', Object.fromEntries(own.map((f) => [f, start0[f]])));
  assert.equal(none.done, 0);
});

test('HttpException с тем же кодом и текстом засчитан, с другим кодом нет', async () => {
  const ok = solution('nest/05', 'homework'), F = Object.keys(ok).find((f) => ok[f].includes('new ForbiddenException('));
  const http = (code) => ({ ...ok, [F]: ok[F].replace(/new ForbiddenException\(([^()]*)\)/g, `new HttpException($1, ${code})`) });
  assert.notEqual(http('403')[F], ok[F]);
  for (const code of ['403', 'HttpStatus.FORBIDDEN']) { const r = await grade('nest/05', 'homework', http(code)); assert.equal(r.done, r.total, code + JSON.stringify(r.first)); }
  const r = await grade('nest/05', 'homework', http('400'));
  assert.ok(r.done < r.total);
});
