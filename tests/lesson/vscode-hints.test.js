// Расширение VS Code (18.11, Кирилл: «чтобы подсказывало: тут пробел не нужен, зачем пустую строку добавил, почему нет =»):
// на типичных ошибках учеников подсказка есть, на правильном коде курса (решения и заготовки) — ни ошибок, ни предупреждений.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const { hintsFor, parseKey } = createRequire(import.meta.url)(path.join(ROOT, 'vscode/hints.js'));
const has = (file, code, re, level) => {
  const h = hintsFor(file, code);
  assert.ok(h.some((x) => re.test(x.msg) && (!level || x.level === level)), `${file}: нет подсказки ${re} в\n${code}\nесть: ${h.map((x) => x.msg).join(' | ')}`);
};

test('подсказки JavaScript', () => {
  has('a.js', 'const name "Айдай";', /Пропущен =/, 'error');
  has('a.js', 'let total 0;', /Пропущен =/, 'error');
  has('a.js', 'if (age = 18) {\n  console.log("да");\n}', /одно = — это присваивание/, 'error');
  has('a.js', 'var x = 1;', /var в курсе не используем/);
  has('a.js', 'consol.log(1);', /Опечатка/, 'error');
  has('a.js', 'console.log (1);', /пробел не нужен/);
  has('a.js', 'const coffee = { name = "Латте" };', /двоеточие, не =/, 'error');
  has('a.js', 'const x = 1;   \n', /пробел в конце строки/);
  has('a.js', 'const a = 1;\n\n\nconst b = 2;', /Две пустые строки/);
  has('a.js', 'console.log("a"', /Не закрыта скобка|оборвался/, 'error');
  has('a.js', 'const a = 1;\nconst a = 2;', /уже объявлена/, 'error');
  has('a.js', 'const name;', /const без значения|У const сразу нужно значение/, 'error');
  has('a.js', 'const a=1;', /Вокруг = ставят по пробелу/);
});

test('подсказки HTML', () => {
  has('i.html', '<div class = "card"></div>', /пробелы не нужны/);
  has('i.html', '<div class=card></div>', /в кавычки/);
  has('i.html', '<lable for="a">Имя</lable><input id="a" name="a">', /наверное, <label>/, 'error');
  has('i.html', '<main><div>текст</main>', /<div> не закрыт/, 'error');
  has('i.html', '<form><input type="text"></form>', /нет name/);
  has('i.html', '<label for="phone">Телефон</label><input name="phone">', /не нашла поле с id="phone"/);
  has('i.html', '<input name="a"></input>', /одиночный/, 'error');
  has('i.html', '<img src="a.png">', /нет alt/);
  // ТЗ в комментариях не проверяется
  assert.deepEqual(hintsFor('i.html', '<!-- Как: <div class=card> -->\n<p>ок</p>').filter((x) => x.level !== 'info'), []);
});

test('подсказки CSS', () => {
  has('s.css', '.a {\n  color: red\n  margin: 0;\n}', /Нет ; в конце/, 'error');
  has('s.css', '.a {\n  font-size: 16 px;\n}', /слитно: 16px/, 'error');
  has('s.css', '.a {\n  color = red;\n}', /двоеточие, а не =/, 'error');
  has('s.css', '.a {\n  colour: red;\n}', /наверное, color/, 'error');
  has('s.css', '.a {\n  color: red;\n', /Не закрыта \{/, 'error');
  has('s.css', '.a {\n  color:red;\n}', /После двоеточия ставят пробел/);
});

test('правильный код курса — без ошибок и предупреждений', () => {
  const files = [];
  const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(js|html|css)$/.test(f) && /(teacher|materials)/.test(p) && !/lesson\.js|check\.js/.test(p)) files.push(p); } };
  for (const t of ['html', 'js']) walk(path.join(ROOT, 'course', t));
  assert.ok(files.length > 300, 'нашли файлы курса');
  const bad = files.flatMap((f) => hintsFor(f, fs.readFileSync(f, 'utf8')).filter((x) => x.level !== 'info').map((x) => path.relative(ROOT, f) + ':' + (x.line + 1) + ' ' + x.msg));
  // HTML #5, дополнительное, шаг 5: ошибки стоят нарочно, ученик их ищет, и расширение показывает пропущенную «;»
  const onPurpose = bad.filter((x) => x.startsWith('course/html/05/materials/solo/style.css:'));
  assert.ok(onPurpose.length === 1 && /Нет ; в конце/.test(onPurpose[0]), JSON.stringify(onPurpose));
  assert.deepEqual(bad.filter((x) => !onPurpose.includes(x)), []);
});

test('ключ со слайда', () => {
  assert.deepEqual(parseKey('html13 вместе'), { track: 'html', n: 13, part: 'joint' });
  assert.deepEqual(parseKey('JS 11'), { track: 'js', n: 11, part: null });
  assert.deepEqual(parseKey('js/11 дз'), { track: 'js', n: 11, part: 'homework' });
  assert.deepEqual(parseKey('css 12 сами'), { track: 'html', n: 12, part: 'solo' });
  assert.equal(parseKey('привет'), null);
  // 18.11: код одним словом — 1 вместе, 2 сами, 3 домашка
  assert.deepEqual(parseKey('html13-1'), { track: 'html', n: 13, part: 'joint' });
  assert.deepEqual(parseKey('JS11-2'), { track: 'js', n: 11, part: 'solo' });
  assert.deepEqual(parseKey(' js11-3 '), { track: 'js', n: 11, part: 'homework' });
  assert.deepEqual(parseKey('html12'), { track: 'html', n: 12, part: null });
  // 02.01: второй месяц HTML&CSS открывал задание Git; «Начать заново» спрашивает по имени папки курса
  assert.deepEqual(parseKey('html14-1'), { track: 'htmlx', n: 14, part: 'joint' });
  assert.deepEqual(parseKey('htmlx20'), { track: 'htmlx', n: 20, part: null });
});

// файл для скачивания собран из текущих исходников (иначе ученики скачают старое расширение)
test('web/vscode/metalabs.vsix — из текущих файлов vscode/', async () => {
  const { execFileSync } = await import('node:child_process');
  for (const f of ['package.json', 'extension.js', 'hints.js', 'zip.js', 'README.md', 'LICENSE.md']) {
    const inZip = execFileSync('unzip', ['-p', path.join(ROOT, 'web/vscode/metalabs.vsix'), 'extension/' + f]).toString('utf8');
    assert.equal(inZip, fs.readFileSync(path.join(ROOT, 'vscode', f), 'utf8'), f + ' в .vsix устарел — запустите node scripts/build-vscode.mjs');
  }
});
