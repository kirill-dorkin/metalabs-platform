// Слайды по правилу «ничего необъявленного и непройденного» (course/scripts/lint-slides.mjs).
// Проверяются уроки, переделанные под это правило: в lesson.js стоит standard: 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { lintLesson } from '../../course/scripts/lint-slides.mjs';

const COURSE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../course');

test('переделанные уроки JS: слайды без ошибок', () => {
  const ids = fs.readdirSync(path.join(COURSE, 'js')).filter((d) => /^\d\d$/.test(d)).map((d) => 'js/' + d)
    .filter((id) => /\bstandard:\s*2\b/.test(fs.readFileSync(path.join(COURSE, id, 'lesson.js'), 'utf8')));
  assert.ok(ids.length > 0, 'есть хотя бы один переделанный урок');
  for (const id of ids) assert.deepEqual(lintLesson(id).errors, [], id);
});

// 16.11: в подписи слайда (lead) и заголовке `код` не оформляется — на экране видны обратные кавычки (js/10, js/22).
test('переделанные уроки: в подписи и заголовке слайда нет `обратных кавычек`', () => {
  const bad = [];
  for (const t of fs.readdirSync(COURSE).filter((d) => /^[a-z]+$/.test(d) && fs.statSync(path.join(COURSE, d)).isDirectory())) {
    for (const n of fs.readdirSync(path.join(COURSE, t)).filter((d) => /^\d\d$/.test(d))) {
      const f = path.join(COURSE, t, n, 'lesson.js');
      if (!fs.existsSync(f) || !/\bstandard:\s*2\b/.test(fs.readFileSync(f, 'utf8'))) continue;
      const ctx = { window: {} };
      vm.runInNewContext(fs.readFileSync(f, 'utf8'), ctx);
      ctx.window.LESSON.slides.forEach((s, i) => ['lead', 'title'].forEach((k) => { if (/`(?![^`]*\$\{)[^`]+`/.test(s[k] || '')) bad.push(`${t}/${n} слайд ${i + 1} ${k}: ${s[k]}`); }));
    }
  }
  assert.deepEqual(bad, []);
});

// 17.11: в карточке «Как думаете» код длиннее 4 строк не влезал — движок уменьшал шрифт до 16 px, код всё равно
// вылезал за верх карточки и наползал на вопрос, а шрифт всех карточек становился мелким (js/22 «Кто ждёт?», 7–8 строк).
test('переделанные уроки: код в карточке «Как думаете» — не длиннее 4 строк', () => {
  const bad = [];
  for (const t of fs.readdirSync(COURSE).filter((d) => /^[a-z]+$/.test(d) && fs.statSync(path.join(COURSE, d)).isDirectory())) {
    for (const n of fs.readdirSync(path.join(COURSE, t)).filter((d) => /^\d\d$/.test(d))) {
      const f = path.join(COURSE, t, n, 'lesson.js');
      if (!fs.existsSync(f) || !/\bstandard:\s*2\b/.test(fs.readFileSync(f, 'utf8'))) continue;
      const ctx = { window: {} };
      vm.runInNewContext(fs.readFileSync(f, 'utf8'), ctx);
      for (const [k, g] of Object.entries(ctx.window.LESSON.guess || {})) g.items.forEach((it, i) => {
        const lines = String(it[0]).split('\n').length;
        if (lines > 4) bad.push(`${t}/${n} ${k} карточка ${i + 1}: ${lines} строк`);
      });
    }
  }
  assert.deepEqual(bad, []);
});

// 17.11 (Кирилл: «чтобы я без проблем читал, без тавтологии»): надпись над заголовком, заголовок и подпись слайда
// читаются подряд — одно слово не должно звучать дважды («КАК ДУМАЕТЕ» → «Как думаете: …» → «Как думаете, …»).
// Сравниваются слова от 5 букв по первым 5 буквам. Уроки, вычитанные так, — в списке.
test('вычитанные уроки: надпись, заголовок и подпись слайда не повторяют одно и то же', () => {
  const stems = (t) => new Set((String(t || '').replace(/<[^>]+>/g, ' ').toLowerCase().match(/[a-zа-яё]{5,}/g) || []).map((w) => w.slice(0, 5)));
  const bad = [];
  for (const id of ['js/22', 'html/13', 'js/11', 'js/23', 'js/12', 'js/13', 'js/14', 'js/15', 'js/16', 'js/17', 'js/18', 'js/19', 'js/24', 'js/01', 'js/02', 'js/03', 'js/04', 'js/05', 'js/06', 'js/07', 'js/08', 'js/09', 'js/20', 'js/21', 'js/10', 'git/01', 'git/02', 'ts/01']) {
    const ctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(COURSE, id, 'lesson.js'), 'utf8'), ctx);
    ctx.window.LESSON.slides.forEach((s, i) => {
      const parts = [['надпись', s.tag], ['заголовок', s.title], ['подпись', s.lead]];
      for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
        const B = stems(parts[b][1]), same = [...stems(parts[a][1])].filter((x) => B.has(x));
        if (same.length) bad.push(`${id} слайд ${i + 1}: ${parts[a][0]} и ${parts[b][0]} — «${same.join(', ')}…»`);
      }
    });
  }
  assert.deepEqual(bad, []);
});

// 02.01: номер варианта виден в исходнике страницы ученика, а верный стоял первым в файле урока у 517 вопросов из 617
test('слайды-вопросы: верный вариант в файле урока стоит на разных местах', () => {
  const at = [];
  for (const f of fs.globSync('*/*/lesson.js', { cwd: COURSE })) {
    const ctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(COURSE, f), 'utf8'), ctx);
    for (const s of ctx.window.LESSON.slides) if (s.type === 'quiz' && Number.isInteger(s.correct)) at.push(s.correct);
  }
  for (const k of [0, 1, 2]) assert.ok(at.filter((x) => x === k).length < at.length * 0.4, `на месте ${k}: ${at.filter((x) => x === k).length} из ${at.length}`);
});
