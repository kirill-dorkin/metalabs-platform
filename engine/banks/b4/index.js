// Блок 4 «Node.js и NestJS»: итоговый тест после Node 1–5 и Nest 1–16. Практика — «найдите и исправьте» (без запуска серверов).
import { defineExam } from '../../exam.js';
import { TOPICS } from './topics.js';
import { QUESTIONS } from './questions.js';
import { PRACTICE } from './practice.js';
import { SKILLS, QUESTION_SKILLS, CHECK_SKILLS } from './skills.js';
import { SOLUTIONS } from './solutions.js';

export default defineExam({
  id: 'b4', block: 4, title: 'Node.js и NestJS', lessons: 'Node 1–5, Nest 1–16', tracks: ['node', 'nest'], about: 'Express, NestJS, Prisma, аутентификация и права',
  codeLang: 'ts',
  // меняйте при правке банка: версия пишется в каждую попытку
  version: '2026.11-b4',
  topics: TOPICS, questions: QUESTIONS, practice: PRACTICE,
  skills: SKILLS, questionSkills: QUESTION_SKILLS, checkSkills: CHECK_SKILLS, solutions: SOLUTIONS,
});
