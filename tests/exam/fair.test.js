import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMS } from '../../engine/banks/index.js';
import { LESSON_TASKS } from '../../engine/banks/tasks.js';
import { runPractice } from '../../engine/practice.js';
import { decoratorsOf } from '../../engine/banks/b4/practice.js';
import { ANSWERS, STRICT, variants } from './fair.data.js';

const TASKS = Object.fromEntries([...EXAMS.flatMap((e) => e.practice), ...Object.values(LESSON_TASKS).flat()].map((t) => [t.id, t]));
const lost = (id, code) => runPractice(TASKS[id], code).results.filter((r) => !r.ok).map((r) => r.id);

// 27.12: верное решение, записанное иначе (другие имена, скобки, порядок), теряло баллы; неверное местами проходило
const all = [];
let kind = 'good';
variants({
  good: () => { kind = 'good'; }, bad: () => { kind = 'bad'; }, A: (id) => ANSWERS[id],
  v: (id, name, ...edits) => {
    if (STRICT.some((s) => name.includes(s))) return;
    let code = ANSWERS[id];
    if (typeof edits[0] === 'string') code = edits[0];
    else for (const [from, to, every] of edits) { assert.ok(code.includes(from), `${id} «${name}»: нет фрагмента ${from}`); code = every ? code.replaceAll(from, () => to) : code.replace(from, () => to); }
    all.push({ id, name, kind, code });
  },
});

test('итоговые задачи: исходные верные ответы набирают всё', () => {
  for (const [id, code] of Object.entries(ANSWERS)) assert.deepEqual(lost(id, code), [], id);
});
test('итоговые задачи: верное решение в другой записи не теряет баллы', () => {
  assert.ok(all.filter((x) => x.kind === 'good').length > 200);
  assert.deepEqual(all.filter((x) => x.kind === 'good').map((x) => ({ id: x.id, name: x.name, lost: lost(x.id, x.code) })).filter((x) => x.lost.length), []);
});
test('итоговые задачи: неверное решение теряет хотя бы один критерий', () => {
  assert.ok(all.filter((x) => x.kind === 'bad').length > 30);
  assert.deepEqual(all.filter((x) => x.kind === 'bad' && !lost(x.id, x.code).length).map((x) => x.id + ' ' + x.name), []);
});
test('декораторы поля: чужие не приписываются', () => {
  const code = 'class A {\n  @IsInt() id: number;\n  @IsString({ message: "a: b; c" })\n\n  name: string\n  age: number;\n}';
  assert.match(decoratorsOf(code, 'name'), /IsString/);
  assert.doesNotMatch(decoratorsOf(code, 'name'), /IsInt/);
  assert.doesNotMatch(decoratorsOf(code, 'age'), /IsString/);
});
