// Карточка практики на слайде (02.01): команда запуска та же, что в заготовке урока, а строка сверки названа, как в ТЗ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const E = fs.readFileSync(new URL('../../course/engine/engine.js', import.meta.url), 'utf8');
const C = new URL('../../course/', import.meta.url), src = E.slice(E.indexOf('const RUN = {'), E.indexOf('// Практика урока (joint)'));
const card = (LID) => vm.runInNewContext(src + ';({ run: RUN_OWN[LID] || RUN[L.track], see: SEE })', { LID, L: { track: LID.split('/')[0].replace('htmlx', 'html') } });

test('карточка практики: команда есть в заготовке, строка ТЗ названа верно', () => {
  let n = 0;
  for (const dir of fs.globSync('*/[0-9][0-9]/materials/joint', { cwd: C })) {
    const LID = dir.split('/').slice(0, 2).join('/'), at = new URL(dir + '/', C), { run, see } = card(LID);
    const pack = new URL('package.json', at);
    if (run && fs.existsSync(pack)) { n++; assert.ok(JSON.parse(fs.readFileSync(pack)).scripts[run.replace(/^npm (run )?/, '')], `${LID}: в заготовке нет «${run}»`); }
    const text = fs.globSync('**/*.{html,css,js,ts,tsx,md}', { cwd: at, exclude: (f) => f === 'node_modules' }).map((f) => fs.readFileSync(new URL(f, at), 'utf8')).join('\n');
    if (/^\W*(Проверка|Проверьте):/m.test(text)) assert.match(text, new RegExp(`^\\W*${see}:`, 'm'), `${LID}: в ТЗ нет строки «${see}»`);
  }
  assert.ok(n >= 30, 'уроков с командой: ' + n);
  for (const t of ['node/02', 'node/05']) assert.equal(card(t).run, 'npm run dev', 'та же команда, что в пояснении урока');
});
