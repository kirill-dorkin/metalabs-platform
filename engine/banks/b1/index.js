// Блок 1 «Вёрстка и Git»: итоговый тест (урок 18 трека HTML&CSS).
import { defineExam } from '../../exam.js';
import { TOPICS } from './topics.js';
import { QUESTIONS } from './questions.js';
import { PRACTICE } from './practice.js';
import { SKILLS, QUESTION_SKILLS, CHECK_SKILLS } from './skills.js';
import { SOLUTIONS } from './solutions.js';

export default defineExam({
  id: 'b1', block: 1, title: 'Вёрстка и Git', lessons: 'уроки 1–16', about: 'HTML, CSS, Git', tracks: ['html', 'git'],
  // с 20.11 вместо него — отдельные тесты html и git; этот — только чтобы открывались старые попытки
  legacy: true,
  // меняйте при правке банка: версия пишется в каждую попытку
  version: '2026.10-l18',
  topics: TOPICS, questions: QUESTIONS, practice: PRACTICE,
  skills: SKILLS, questionSkills: QUESTION_SKILLS, checkSkills: CHECK_SKILLS, solutions: SOLUTIONS,
});
