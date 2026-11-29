// Пропуск вместо имени тега (29.11, Кирилл по снимку «Заполните пропуски»: «почему у меня <___ и </___ белые… это всегда надо, чтобы
// таких проблем не было»): скобки <, </ и > — цветом тега, как у настоящего; сам пропуск — обычным цветом.
// Проверяются обе раскраски: презентации (course/engine/engine.js) и страниц платформы (web/app/core.js: тесты, тренажёр, задания).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { hlHtml } from '../../web/app/core.js';

const E = fs.readFileSync(new URL('../../course/engine/engine.js', import.meta.url), 'utf8');
const pick = (start) => { const a = E.indexOf(start); return E.slice(a, E.indexOf('\n}\n', a) + 3); };
const ctx = {};
vm.runInNewContext([E.slice(E.indexOf('function esc(s)'), E.indexOf('\n', E.indexOf('function esc(s)'))), E.slice(E.indexOf('const tok = '), E.indexOf('\n', E.indexOf('const tok = '))), pick('function hlHTML(line)')].join('\n') + ';this.hl = hlHTML;', ctx);
// что окрашено: текст внутри каждого <span class="… кл">
const colored = (html, cls) => [...html.matchAll(new RegExp(`<span class="[^"]*\\b${cls}\\b[^"]*">([^<]*)</span>`, 'g'))].map((m) => m[1]);

test('презентация: <___> и </___> — скобки цветом тега, пропуск обычным', () => {
  assert.deepEqual(colored(ctx.hl('<___>'), 'keyword'), ['&lt;', '&gt;']);
  assert.deepEqual(colored(ctx.hl('</___>'), 'keyword'), ['&lt;/', '&gt;']);
  assert.deepEqual(colored(ctx.hl('<___ id="wishes">'), 'keyword'), ['&lt;', '&gt;']);
  assert.ok(!colored(ctx.hl('<___>'), 'keyword').some((t) => t.includes('_')), 'пропуск не красится как тег');
  assert.deepEqual(colored(ctx.hl('<h3>Бакыт</h3>'), 'keyword'), ['&lt;h3', '&gt;', '&lt;/h3', '&gt;'], 'настоящие теги как были');
});

test('страницы платформы: то же', () => {
  assert.deepEqual(colored(hlHtml('<___>\n</___>'), 'tk-punc'), ['&lt;', '&gt;', '&lt;/', '&gt;']);
  assert.deepEqual(colored(hlHtml('<img ___="coffee.jpg">'), 'tk-tag'), ['img']);
});

// Весь курс: в HTML-коде слайдов (объяснения, «Напишите сами», вопросы) у каждой «<» есть цвет — тег, комментарий или пропуск-тег.
// Белая «<» значит, раскраска не узнала тег: новая запись вроде <___> — чинить раскраску, а не урок
test('весь курс: в HTML-коде нет белых «<»', () => {
  const root = new URL('../../course/', import.meta.url);
  const bad = [];
  for (const track of fs.readdirSync(root)) {
    if (!fs.statSync(new URL(track, root)).isDirectory()) continue;
    for (const n of fs.readdirSync(new URL(track + '/', root))) {
      const file = new URL(`${track}/${n}/lesson.js`, root);
      if (!fs.existsSync(file)) continue;
      const c = { window: {} };
      vm.runInNewContext(fs.readFileSync(file, 'utf8'), c);
      for (const [k, s] of c.window.LESSON.slides.entries()) {
        for (const field of ['code', 'how', 'answer']) {
          const list = Array.isArray(s[field]) ? s[field].map((x) => x[1]) : [s[field]];
          for (const code of list) {
            if (typeof code !== 'string' || !/^\s*</.test(code) || /^\s*<\?|=>|\bconst\b|\bfunction\b|\breturn\b/.test(code)) continue; // только HTML (без JSX и PHP)
            for (const line of code.split('\n').filter((l) => !/^\s*(<{7}|={7}|>{7})/.test(l))) { // маркеры конфликта Git (<<<<<<< HEAD) — не теги
              const out = ctx.hl(line).replace(/<span class="token [^"]*">[^<]*<\/span>/g, '');
              if (out.includes('&lt;')) bad.push(`${track}/${n} слайд ${k + 1} (${field}): ${line.trim().slice(0, 50)}`);
            }
          }
        }
      }
    }
  }
  assert.deepEqual(bad, []);
});
