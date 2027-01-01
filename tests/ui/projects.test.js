// Каждый проект урока в настоящем браузере: после каждого шага нет ошибок, обещанное в «try» работает, а до шага ещё не работает
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { check, CHROME } from '../../scripts/check-project.mjs';

const C = new URL('../../course/', import.meta.url);
const ids = fs.readdirSync(C).flatMap((t) => (fs.statSync(new URL(t, C)).isDirectory() ? fs.readdirSync(new URL(t + '/', C)) : []).map((n) => `${t}/${n}`)).filter((id) => fs.existsSync(new URL(id + '/project/project.json', C)));
test('проекты уроков работают после каждого шага', { concurrency: 3, skip: !CHROME && 'нет Chrome (CHROME_PATH)' }, async (t) => {
  await Promise.all(ids.map((id) => t.test(id, async () => assert.deepEqual((await check(id)).bad, []))));
});
