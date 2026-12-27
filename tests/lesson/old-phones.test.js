// Старые телефоны (27.12): iPhone 6s, 7 и первый SE остались на iOS 15. Запись (?<= …) и (?<! …) в регулярных выражениях там ошибка:
// файл не запускается целиком. Так не открывался кабинет ученика, а в презентации ломался слайд «Преобразование типов»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as acorn from 'acorn';

const files = [...fs.readdirSync('web', { recursive: true }).map((f) => 'web/' + f), 'course/engine/engine.js']
  .filter((f) => /\.m?js$/.test(f) && !/_astro|vendor|node_modules/.test(f));

test('страницы сайта открываются на iOS 15: нет записи, которой там не знают', () => {
  assert.ok(files.length > 30, 'файлы найдены: ' + files.length);
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(s, /\(\?<[=!]/, f + ': (?<= и (?<! появились в iOS 16.4');
    for (const sourceType of ['module', 'script']) {
      try { acorn.parse(s, { ecmaVersion: 2022, sourceType, allowHashBang: true }); break; } catch (e) { if (sourceType === 'script') assert.fail(`${f}: ${e.message}`); }
    }
    assert.doesNotMatch(s, /\.(toSorted|toReversed|toSpliced|findLast|findLastIndex)\(|Object\.groupBy|Promise\.withResolvers|AbortSignal\.any\(|AbortSignal\.timeout\(/, f + ': появилось позже iOS 15.4');
  }
});

test('запасные цвета для телефонов без color-mix те же, что посчитал бы браузер', () => {
  const [main, old] = fs.readFileSync('web/app/colors.css', 'utf8').split('@supports not');
  const vars = (s) => Object.fromEntries([...s.matchAll(/^\s*(--ml-[\w-]+):\s*([^;]+);/gm)].map((m) => [m[1], m[2]]));
  const v = vars(main), back = vars(old);
  const rgb = (x) => {
    const ref = x.match(/^var\((--[\w-]+)\)$/); if (ref) return rgb(v[ref[1]]);
    const mix = x.match(/^color-mix\(in srgb, (.+?) (\d+)%, (.+)\)$/);
    if (mix) { const a = rgb(mix[1]), b = rgb(mix[3]), k = mix[2] / 100; return a.map((c, i) => c * k + b[i] * (1 - k)); }
    return [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  };
  const want = Object.fromEntries(Object.entries(v).filter(([, x]) => x.includes('color-mix')).map(([k, x]) => [k, '#' + rgb(x).map((c) => Math.floor(c + 0.5).toString(16).padStart(2, '0')).join('')]));
  assert.deepEqual(back, want);
});
