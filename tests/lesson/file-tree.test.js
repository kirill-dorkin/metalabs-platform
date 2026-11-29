// Дерево папок и файлов (29.11, Кирилл по «Какой путь от корня?»: «чтобы не вводить в заблуждение, что это код, а это не код, а дерево
// файлов»): такое окно презентации рисуется папкой (значки, отступы), без номеров строк и раскраски кода. Код деревом не становится.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { detectLang } from '../../web/app/core.js';

const E = fs.readFileSync(new URL('../../course/engine/engine.js', import.meta.url), 'utf8');
const ctx = {};
vm.runInNewContext(E.slice(E.indexOf('const TREE_NOTE'), E.indexOf('const FT_DIR')) + ';this.tree = treeLines;', ctx);
const rows = (code) => JSON.parse(JSON.stringify(ctx.tree(code)?.map((r) => (r.text ? 'текст' : r.blank ? '' : `${r.depth}:${r.name}${r.note ? ' | ' + r.note : ''}`)) ?? null));

test('деревья из уроков узнаются: уровни, пути, пояснения', () => {
  assert.deepEqual(rows('bereg/\n  img/logo.svg\n  booking/index.html   ← мы здесь'), ['0:bereg/', '1:img/logo.svg', '1:booking/index.html | ← мы здесь']);
  assert.deepEqual(rows('coffee-site/\n  .git/         # вся история\n  index.html'), ['0:coffee-site/', '1:.git/ | # вся история', '1:index.html']);
  assert.deepEqual(rows('coffee/\n  index.html  ✓ главная\n  Меню сайта.html  ✗ кириллица и пробел\n\nVS Code: ! и Tab → готовый скелет'),
    ['0:coffee/', '1:index.html | ✓ главная', '1:Меню сайта.html | ✗ кириллица и пробел', '', 'текст']);
  assert.deepEqual(rows('bereg/\n  ___.html     ← лендинг\n  ___/\n    lake.jpg'), ['0:bereg/', '1:___.html | ← лендинг', '1:___/', '2:lake.jpg'], 'пропуски в дереве');
});

test('список файлов без папки — тоже папка (Git #1 «моя папка»), только со знакомыми расширениями', () => {
  assert.deepEqual(rows('сайт.html\nсайт_новый.html\nсайт_финал.html'), ['0:сайт.html', '0:сайт_новый.html', '0:сайт_финал.html']);
  assert.deepEqual(rows('index.html\nstyle.css'), ['0:index.html', '0:style.css']);
});

test('код и команды деревом не становятся', () => {
  for (const code of ['const a = 1;\nlet b = 2;', 'git status\ngit add .', '<p>a</p>\n<p>b</p>', '.card {\n  color: red;\n}', 'p.price\n.card .price', 'a/\n\nconst x = 1;', 'npm install\nnpm run dev'])
    assert.equal(ctx.tree(code), null, code);
});

test('страницы платформы: дерево отступами — тоже «папка», а не код', () => {
  assert.equal(detectLang('bereg/\n  img/logo.svg\n  booking/index.html   ← мы здесь'), 'tree');
  assert.equal(detectLang('const a = 1;\nlet b = 2;'), 'js');
});
