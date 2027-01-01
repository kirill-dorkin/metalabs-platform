import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCss, sameValue } from '../../engine/graders/css.js';
import { runMarkup, compareSteps } from '../../engine/markup-check.js';
import { alignSteps } from '../../engine/js-check.js';
import { runSandbox } from '../../engine/sandbox/index.js';
import { readZip } from '../../server/zip.js';
import zlib from 'node:zlib';

function makeZip(entries) {
  const locals = [], central = [];
  let off = 0;
  for (const [name, content, opts = {}] of entries) {
    const data = Buffer.isBuffer(content) ? content : Buffer.from(String(content));
    const comp = zlib.deflateRawSync(data);
    const nb = Buffer.from(name, 'utf8');
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x800, 6); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(zlib.crc32(data), 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(opts.size ?? data.length, 22); lh.writeUInt16LE(nb.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x800, 8); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(zlib.crc32(data), 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(opts.size ?? data.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(off, 42);
    locals.push(lh, nb, comp); central.push(ch, nb);
    off += 30 + nb.length + comp.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
}

// 27.12, рецензия дневных правок: проверка одной работы останавливала сервер для всех
// время процессора, а не часы: рядом с тестами идёт сборка (scripts/deploy.sh), и по часам тот же код впятеро дольше (01.01)
const ms = (f) => { const t = process.cpuUsage(); f(); const u = process.cpuUsage(t); return (u.user + u.system) / 1000; };

test('CSS: @import без точки с запятой и много скобок разбирается сразу', () => {
  const css = "@import url('https://x/css2?family=Inter:wght@400;700')\n" + '.a { background: rgb(1, 2, 3) }\n'.repeat(400);
  assert.ok(ms(() => parseCss(css)) < 1000);
  assert.equal(parseCss("@import url('https://x/css2?wght@400;700');\n.a { color: red; }").rules.length, 1);
});
test('JavaScript: console.log в цикле и вывод на тысячи строк сверяется быстро', () => {
  const want = Array.from({ length: 40 }, (_, i) => ({ step: 1 + (i >> 2), text: 'строка ' + i }));
  const lines = Array.from({ length: 10_000 }, (_, i) => 'Айжан ' + i);
  assert.ok(ms(() => alignSteps(want, [lines.join('\n')])) < 1500);
  assert.ok(alignSteps(want, want.map((w) => w.text)).every((s) => s.ok));
});
test('JavaScript: цикл, который съел всю память, это ошибка кода с объяснением, а не сбой сервера', () => {
  const out = runSandbox({ key: 'oom', lang: 'js', code: 'const a = []; while (true) a.push({ a });', checks: [] });
  assert.ok(!out.crashed);
  // на занятом ноутбуке предел в секунду срабатывает раньше памяти (28.12); по-русски это скажет practice.js
  assert.match(out.error, /память|долго|timed out/);
});
test('архив: фото больше 2 МБ не мешает показать код', () => {
  const zip = makeZip([['joint/index.html', Buffer.from('<h1>Кофе</h1>')], ['joint/img/photo.jpg', Buffer.alloc(3 << 20)]]);
  const files = readZip(zip, { images: true });
  assert.match(String(files['joint/index.html']), /Кофе/);
  assert.equal(files['joint/img/photo.jpg'], '');
});
test('HTML: картинка, вставленная в src текстом, сверяется сразу', () => {
  const files = { 'index.html': '<img src="data:image/png;base64,' + 'QUJD'.repeat(100_000) + '">' };
  const { lines } = runMarkup(files, "log('картинка: ' + attr('img', 'src'))");
  assert.ok(ms(() => assert.equal(compareSteps([{ step: 0, text: 'картинка: img/a.png' }], lines)[0].ok, false)) < 500);
  assert.equal(sameValue('цвет: #fff'), sameValue('цвет: white'));
});
