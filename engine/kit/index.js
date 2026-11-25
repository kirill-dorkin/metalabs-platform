// Движок-конструктор курсов: всё, что нужно серверу, LMS и приложению (docs/ENGINE-TZ.md).
// Чистые функции «данные на входе, данные на выходе»: здесь нет ни базы, ни сети, ни файлов.
// Чтение пакета с диска и сборка: source.mjs и cli.mjs (только при сборке).
export * from './standard.js';
export { frame, timeline, fit, replan, lessonTest, lessonPlan, explainRuns, sceneMinutes, practicePlan } from './plan.js';
export { expand, expandAll, points, classDays, roadmap } from './roadmap.js';
export { deck } from './deck.js';
export { tree, lessonSkills, program } from './tree.js';
export { view, grade, shape, prove, normCode, normOut } from './items.js';
export { check, errorsOf } from './check.js';
export { withScenes, sceneOf, MOVES } from './explain.js';
export { compile, itemId } from './pack.js';
export { skillState, states, calibrate, memoryChecks, gentle, LEVELS, NEW, EARLY, TARGET } from './memory.js';
export { today, summary, pickItem, lessonPractice, PER_DAY } from './queue.js';
export { examFrame, examPlan, examNeeds, poolOf, speedCheck, itemStats, flaggedOf } from './exam.js';
export { reviewPlan, reviewDeck, askMinutes } from './review.js';
export { bridges, groupPace, startStep } from './adapt.js';
export { achievements, streaks, weekStart, weekScore, rating, ACHIEVEMENTS } from './game.js';
