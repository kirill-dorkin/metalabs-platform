// Итоговый тест TypeScript (после урока TypeScript #6). С 24.11 — отдельно от JavaScript (Кирилл: «тест по JS отдельно от TypeScript»).
// Вопросы, практика и навыки тем TS из старого общего теста b2 (те же id); b2 оставлен для старых попыток.
import { defineExam } from '../../exam.js';
import { TOPICS } from '../b2/topics.js';
import { QUESTIONS } from '../b2/questions.js';
import { PRACTICE } from '../b2/practice.js';
import { SKILLS, QUESTION_SKILLS, CHECK_SKILLS } from '../b2/skills.js';
import { SOLUTIONS } from '../b2/solutions.js';

const TS = (topic) => /^ts\d/.test(topic);

export default defineExam({
  id: 'ts', block: 2, title: 'TypeScript', lessons: 'TS 1–6', about: 'типы, union и дженерики, классы', tracks: ['ts'],
  codeLang: 'js', // подсветка как в общем тесте b2
  // тест короче блочных: 6 уроков
  timeRange: [20, 60],
  // меняйте при правке банка: версия пишется в каждую попытку
  version: '2026.11-ts',
  topics: TOPICS.filter((t) => TS(t.id)),
  questions: QUESTIONS.filter((q) => TS(q.topic)),
  practice: PRACTICE.filter((p) => TS(p.topic)),
  skills: Object.fromEntries(Object.entries(SKILLS).filter(([, s]) => TS(s.topic))),
  questionSkills: QUESTION_SKILLS, checkSkills: CHECK_SKILLS, solutions: SOLUTIONS,
});
