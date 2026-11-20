// Итоговый тест HTML&CSS (после урока HTML&CSS #13). С 20.11 — отдельно от Git (Кирилл: «отдельный тест»).
// Вопросы, практика и навыки — те же, что в старом общем тесте b1, без тем Git; b1 оставлен для старых попыток.
import { defineExam } from '../../exam.js';
import { TOPICS } from '../b1/topics.js';
import { QUESTIONS } from '../b1/questions.js';
import { PRACTICE } from '../b1/practice.js';
import { SKILLS, QUESTION_SKILLS, CHECK_SKILLS } from '../b1/skills.js';
import { SOLUTIONS } from '../b1/solutions.js';

const GIT = new Set(['t14', 't15', 't16']);
const topics = TOPICS.filter((t) => !GIT.has(t.id));

export default defineExam({
  id: 'html', block: 1, title: 'HTML&CSS', lessons: 'HTML&CSS 1–13', about: 'HTML и CSS', tracks: ['html'],
  // меняйте при правке банка: версия пишется в каждую попытку
  version: '2026.11-html',
  topics, questions: QUESTIONS.filter((q) => !GIT.has(q.topic)), practice: PRACTICE.filter((p) => !GIT.has(p.topic)),
  skills: Object.fromEntries(Object.entries(SKILLS).filter(([, s]) => !GIT.has(s.topic))),
  questionSkills: QUESTION_SKILLS, checkSkills: CHECK_SKILLS, solutions: SOLUTIONS,
});
