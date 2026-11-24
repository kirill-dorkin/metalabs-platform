// Итоговый тест JavaScript (после урока JavaScript #24). С 24.11 — отдельно от TypeScript (Кирилл: «тест по JS, все 24 урока,
// отдельно от TypeScript»). Вопросы, практика и навыки — те же, что в старом общем тесте b2 (те же id: аналитика общая), без тем TS;
// b2 оставлен для старых попыток.
import { defineExam } from '../../exam.js';
import { TOPICS } from '../b2/topics.js';
import { QUESTIONS } from '../b2/questions.js';
import { PRACTICE } from '../b2/practice.js';
import { SKILLS, QUESTION_SKILLS, CHECK_SKILLS } from '../b2/skills.js';
import { SOLUTIONS } from '../b2/solutions.js';

const JS = (topic) => /^j\d/.test(topic);

export default defineExam({
  id: 'js', block: 2, title: 'JavaScript', lessons: 'JS 1–24', about: 'JavaScript, DOM, асинхронность', tracks: ['js'],
  codeLang: 'js',
  // меняйте при правке банка: версия пишется в каждую попытку
  version: '2026.11-js',
  topics: TOPICS.filter((t) => JS(t.id)),
  questions: QUESTIONS.filter((q) => JS(q.topic)),
  practice: PRACTICE.filter((p) => JS(p.topic)),
  skills: Object.fromEntries(Object.entries(SKILLS).filter(([, s]) => JS(s.topic))),
  questionSkills: QUESTION_SKILLS, checkSkills: CHECK_SKILLS, solutions: SOLUTIONS,
});
