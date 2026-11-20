// Блок 3 «React»: итоговый тест после React 1–18.
import { defineExam } from '../../exam.js';
import { TOPICS } from './topics.js';
import { QUESTIONS } from './questions.js';
import { PRACTICE } from './practice.js';
import { SKILLS, QUESTION_SKILLS, CHECK_SKILLS } from './skills.js';
import { SOLUTIONS } from './solutions.js';

export default defineExam({
  id: 'b3', block: 3, title: 'React', lessons: 'React 1–18', tracks: ['react'], about: 'компоненты, состояние, эффекты, роутинг, Redux, React Query',
  codeLang: 'jsx',
  // меняйте при правке банка: версия пишется в каждую попытку
  version: '2026.11-b3',
  topics: TOPICS, questions: QUESTIONS, practice: PRACTICE,
  skills: SKILLS, questionSkills: QUESTION_SKILLS, checkSkills: CHECK_SKILLS, solutions: SOLUTIONS,
});
