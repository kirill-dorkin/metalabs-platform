// Проверка уроков по правилам презентации (SPEC.md, модуль 6) — «храповиком»: урок не может стать хуже, чем записано
// в course/scripts/lesson-rules-baseline.json (известные ошибки старых уроков правятся постепенно; новые — без ошибок).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allLessons, check, baseline, goalProblems } from '../../course/scripts/lesson-rules.mjs';

test('уроки: ошибок по правилам презентации не больше известных', () => {
  const base = baseline();
  const worse = [];
  for (const id of allLessons()) {
    const r = check(id);
    if (r.errors > (base[id] || 0)) worse.push(`${id}: ошибок ${r.errors}, было ${base[id] || 0} — ${r.issues.filter((x) => x.level === 'error').map((x) => x.text).join('; ')}`);
  }
  assert.deepEqual(worse, [], 'урок стал хуже — исправьте или (если осознанно) node course/scripts/lesson-rules.mjs --update-baseline');
});

test('правила презентации: длинный урок, 4 объясняющих подряд и стена текста — ошибки', () => {
  const theory = (n) => Array.from({ length: n }, () => ({ type: 'theory', section: 'Тема', minutes: 5, title: 'T' }));
  const r = check('test/01', {
    slides: [
      { type: 'cover', section: 'Начало', minutes: 1 },
      { type: 'quiz', section: 'Разминка', minutes: 2 },
      ...theory(4),
      { type: 'quiz', section: 'Тема', minutes: 3, question: Array(80).fill('слово').join(' ') },
      { type: 'practice', practice: 'joint', section: 'Практика', minutes: 50 },
      { type: 'practice', practice: 'solo', section: 'Практика', minutes: 30 },
      { type: 'end', section: 'Итог', minutes: 5 }, { type: 'summary', section: 'Итог', minutes: 1 },
    ],
  });
  const rules = r.issues.filter((x) => x.level === 'error').map((x) => x.rule).sort();
  assert.deepEqual(rules, ['minutes', 'passive', 'words']);
});

// 26.11 (Кирилл по первому слайду TypeScript #1: «нужно говорить, что сможет, и не добавлять, как… это нужно взять за правило»):
// цели на обложке — каждая одно умение словами. Ни одного исключения во всём курсе: ни храповика, ни baseline
test('цели на обложке: у всех уроков одно умение глаголом, без пояснений, команд и знаков', () => {
  const bad = [];
  for (const id of allLessons()) for (const x of check(id).issues.filter((i) => i.rule === 'goal')) bad.push(`${id}: ${x.text}`);
  assert.deepEqual(bad, []);
});

test('правило цели ловит то, что было на обложке TypeScript #1, и пропускает исправленное', () => {
  const was = [
    ['Объяснить, зачем TypeScript: ошибка видна в редакторе, а не у пользователя', /двоеточие/],
    ['Подписать тип переменной и массива и понять, где TypeScript выведет его сам', /два умения/],
    ['Описать функцию: типы параметров и результата, `?` и значение по умолчанию', /знак или команда `\?`/],
    ['Запустить проект: `npm install`, `npm start`, `npm run check`', /команда `npm install`/],
    ['Типы в функциях', /не с действия/],
  ];
  for (const [g, why] of was) assert.ok(goalProblems(g).some((p) => why.test(p)), g);
  for (const g of ['Объяснить, зачем нужен TypeScript', 'Указать типы параметров и результата функции', 'Выбрать `unknown` вместо `any` для данных неизвестного типа'])
    assert.deepEqual(goalProblems(g), [], g);
});

// 26.11 (Кирилл: «вместо абстрактных записей „Подчеркнуть заранее“ надо писать конкретно… прямое, простое пояснение всегда»):
// заголовок слайда «без кода» называет предмет урока; образ без предмета — ошибка
test('«без кода»: заголовок называет предмет урока, а не образ', () => {
  const lesson = (title) => ({ title: 'Зачем TypeScript и первая настройка', methods: [': number'], slides: [{ type: 'scene', demo: 'main', title }],
    scene: { main: { steps: [{ art: 'phone', label: 'Телефон', say: 'Телефон подчёркивает слово с ошибкой.' }, { art: 'box', label: 'Коробка', say: 'На коробке написано, что внутри.' }], sum: 'Ошибка видна до запуска.' } } });
  const scene = (title) => check('x/01', lesson(title)).issues.filter((x) => x.rule === 'scene').map((x) => x.text);
  assert.match(scene('Подчеркнуть <em>заранее</em>').join(), /не называет предмет урока/);
  assert.deepEqual(scene('TypeScript находит <em>ошибку до запуска</em>'), []);
});

// 26.11: итог урока — главное по каждой теме (третье значение цели); есть у одной цели — нужно у всех, не длиннее 90 знаков
test('итог урока: главное по темам у всех целей, одно предложение, одной строкой', () => {
  const base = { slides: [], cover: {} };
  const rule = (goals) => check('x/01', { ...base, cover: { goals } }).issues.filter((x) => x.rule === 'summary').map((x) => x.level);
  assert.deepEqual(rule([['Указать тип переменной', 'a'], ['Объяснить, зачем нужен TypeScript', 'b']]), ['warn'], 'нет главного — учителю нечем обобщить');
  assert.deepEqual(rule([['Указать тип переменной', 'a', 'Тип пишут после двоеточия'], ['Объяснить, зачем нужен TypeScript', 'b']]), ['error'], 'главное не у всех целей');
  assert.deepEqual(rule([['Указать тип переменной', 'a', 'Тип пишут после двоеточия'], ['Объяснить, зачем нужен TypeScript', 'b', 'Ошибки видны до запуска']]), []);
  assert.deepEqual(rule([['Указать тип переменной', 'a', 'Тип пишут после двоеточия. Есть значение: тип выведется сам'], ['Объяснить, зачем нужен TypeScript', 'b', 'Ошибки видны до запуска']]), ['error'], 'два предложения — нельзя');
});
