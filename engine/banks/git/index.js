// Итоговый тест Git & GitHub (после урока Git #4). С 20.11 — отдельно от HTML&CSS (Кирилл: «отдельный тест»).
// Вопросы уроков Git из старого общего теста b1 (те же id — навыки и аналитика общие) + новые, практика «конфликт слияния».
import { defineExam } from '../../exam.js';
import { QUESTIONS as B1 } from '../b1/questions.js';
import { PRACTICE as B1_PRACTICE } from '../b1/practice.js';
import { SKILLS as B1_SKILLS, QUESTION_SKILLS as B1_QS, CHECK_SKILLS } from '../b1/skills.js';
import { SOLUTIONS } from '../b1/solutions.js';
import { QUESTIONS, SKILLS, QUESTION_SKILLS } from './questions.js';

const GIT = new Set(['t14', 't15', 't16']);

export const TOPICS = [
  { id: 't14', lesson: 1, title: 'Локальный репозиторий', hint: 'init, status, add, commit, log, restore, .gitignore' },
  { id: 't15', lesson: 2, title: 'GitHub и Pages', hint: 'remote, push, pull, clone, README, GitHub Pages' },
  { id: 't16', lesson: 3, title: 'Работа в команде', hint: 'ветки, switch, merge, конфликт, Pull Request' },
  { id: 't17', lesson: 4, title: 'Проект в паре', hint: 'деление файлов, Collaborators, свежий main, ревью, Pages из main' },
];

export default defineExam({
  id: 'git', block: 1, title: 'Git & GitHub', lessons: 'Git 1–4', about: 'Git и GitHub', tracks: ['git'],
  // тест короче блочных: 4 урока
  timeRange: [20, 60],
  // меняйте при правке банка: версия пишется в каждую попытку
  version: '2026.11-git',
  topics: TOPICS,
  questions: [...B1.filter((q) => GIT.has(q.topic)), ...QUESTIONS],
  practice: B1_PRACTICE.filter((p) => GIT.has(p.topic)).map((p) => ({ ...p, checks: p.checks.filter((c) => GIT.has(c.topic)) })),
  skills: { ...Object.fromEntries(Object.entries(B1_SKILLS).filter(([, s]) => GIT.has(s.topic))), ...SKILLS },
  questionSkills: { ...B1_QS, ...QUESTION_SKILLS }, checkSkills: CHECK_SKILLS, solutions: SOLUTIONS,
});
