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

// Окно «Уведомления» (02.01): на iOS 15 и 16 нет popover, и оно стояло открытым поверх кабинета. Новое в браузере берём вместе с запасным путём.
// Чего ждут от хозяев файлов; новое сюда не добавлять
const OWED = new Set(['web/app/core.js checkVisibility', 'web/app/app.css --lime-line', 'web/app/app.css --lime-bg', 'web/app/theme.css --lime-line', ...['brand', 'ok', 'warn', 'bad'].map((k) => `web/app/theme.css --t-${k}-line`),
  ...['accent-mark', 'accent-soft', 'dk-bg', 'pl-line', 'pl-line-2', 'pl-fill', 'pl-fill-2', 'pl-glass'].map((k) => 'course/engine/engine.css --' + k), 'course/engine/engine.css cq']);
const sheets = [...fs.readdirSync('web', { recursive: true }).map((f) => 'web/' + f), 'course/engine/engine.css'].filter((f) => /\.css$/.test(f) && !/_astro|vendor|node_modules/.test(f));
const bad = (list) => list.filter((x) => !OWED.has(x));

test('popover, inert и checkVisibility: только с запасным путём для iOS 15 и 16', () => {
  const out = [];
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    if (/popover/i.test(s) && !s.includes("'popover' in HTMLElement.prototype")) out.push(f + ' popover');
    if (/querySelector(All)?\([^)\n]*:popover-open/.test(s)) out.push(f + ' :popover-open в querySelector: старый браузер бросает ошибку');
    if (/\.inert\b|<\w+[^>\n]* inert[ >]/.test(s)) out.push(f + ' inert');
    if (/\.checkVisibility\(/.test(s)) out.push(f + ' checkVisibility');
  }
  assert.deepEqual(bad(out), []);
});

test('стили: у цвета из color-mix и у размера в cqw есть запасное значение', () => {
  const out = [];
  assert.ok(sheets.length > 8);
  for (const f of sheets) {
    const s = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const old = s.split(/@supports not \(color: ?color-mix/).slice(1).join('');
    for (const [, name] of s.matchAll(/(--[\w-]+):\s*color-mix\(/g)) if (!new RegExp(name + ':').test(old)) out.push(`${f} ${name}`);
    for (const [rule] of s.replace(/@supports \(width: ?1cqw\)\s*\{[^{}]*\{[^{}]*\}\s*\}/g, '').matchAll(/\{[^{}]*\dcq[wihb][^{}]*\}/g)) {
      const prop = rule.match(/([\w-]+):[^;]*\dcq/)[1];
      if (!new RegExp(`(^|[{;\\s])${prop === 'font-size' ? 'font(-size)?' : prop}:(?![^;]*\\dcq)`).test(rule)) out.push(f + ' cq');
    }
  }
  assert.deepEqual(bad([...new Set(out)]), []);
});
