// Проверка уроков по правилам презентации (SPEC.md, модуль 6) — «храповиком»: урок не может стать хуже, чем записано
// в course/scripts/lesson-rules-baseline.json (известные ошибки старых уроков правятся постепенно; новые — без ошибок).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allLessons, check, baseline } from '../../course/scripts/lesson-rules.mjs';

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
