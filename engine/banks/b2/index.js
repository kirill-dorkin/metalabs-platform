// Блок 2 «JavaScript и TypeScript»: итоговый тест после JS 1–24 и TS 1–6.
import { defineExam } from '../../exam.js';
import { TOPICS } from './topics.js';
import { QUESTIONS } from './questions.js';
import { PRACTICE } from './practice.js';
import { SKILLS, QUESTION_SKILLS, CHECK_SKILLS } from './skills.js';
import { SOLUTIONS } from './solutions.js';

export default defineExam({
  id: 'b2', block: 2, title: 'JavaScript и TypeScript', lessons: 'JS 1–24, TS 1–6', tracks: ['js', 'ts'], about: 'JavaScript, DOM, асинхронность, TypeScript',
  codeLang: 'js',
  // меняйте при правке банка: версия пишется в каждую попытку
  version: '2026.11-b2',
  topics: TOPICS, questions: QUESTIONS, practice: PRACTICE,
  skills: SKILLS, questionSkills: QUESTION_SKILLS, checkSkills: CHECK_SKILLS, solutions: SOLUTIONS,
});
