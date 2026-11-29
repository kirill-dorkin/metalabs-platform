// Окно «Terminal» без единой команды (29.11, Кирилл по Git #4 «На что смотреть в ревью»: «Terminal тоже надо продумать и проработать»):
// терминал — только где есть «$ …»; чек-лист, «Что сделать», заметка и HTML — своим видом. Проверка на всех уроках Git.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const E = fs.readFileSync(new URL('../../course/engine/engine.js', import.meta.url), 'utf8');
const ctx = {};
vm.runInNewContext(E.slice(E.indexOf('function textKind('), E.indexOf('const TEXT_CAP')) + ';this.kind = textKind;', ctx);

test('вид окна по содержимому', () => {
  assert.equal(ctx.kind('$ git status\n# комментарий', 'sh'), '', 'команды — терминал');
  assert.equal(ctx.kind('□ ссылки открываются\n□ у картинок alt', 'sh'), 'check');
  assert.equal(ctx.kind('# ветка для подвала:\n#   имя feature/footer', 'sh'), 'steps');
  assert.equal(ctx.kind('0:00  сайт на проекторе\n0:40  телефон', 'sh'), 'time');
  assert.equal(ctx.kind('Source:  Deploy from a branch\nBranch:  main', 'sh'), 'note');
  assert.equal(ctx.kind('<img src="img/logo.svg" alt="Логотип">', 'sh'), 'html');
  assert.equal(ctx.kind('const a = 1;', 'js'), '', 'не терминал — не трогаем');
});

test('уроки Git: «Terminal» только там, где есть команды', () => {
  const bad = [];
  for (const n of ['01', '02', '03', '04']) {
    const c = { window: {} };
    vm.runInNewContext(fs.readFileSync(new URL(`../../course/git/${n}/lesson.js`, import.meta.url), 'utf8'), c);
    c.window.LESSON.slides.forEach((s, i) => {
      for (const code of Array.isArray(s.code) ? s.code.map((x) => x[1]) : [s.code]) {
        if (typeof code !== 'string' || (s.lang && s.lang !== 'sh')) continue;
        const kind = ctx.kind(code, 'sh');
        if (kind === '' && !/^\s*\$ /m.test(code) && !/\n?\s*[\wа-яё.-]+\/\s*\n/i.test(code + '\n')) bad.push(`git/${n} слайд ${i + 1}: ${code.split('\n')[0]}`);
      }
    });
  }
  assert.deepEqual(bad, []);
});
