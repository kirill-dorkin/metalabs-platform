// Тестирования курса (SPEC.md §7.25): семь тестирований по 80 минут. С 28.11 (Кирилл: «из тестов на каждом уроке и из задач
// собирался тест… только то, что проходили, и рандомным… 30 вопросов и 2 задания») каждое собирается из тестов уроков, которые
// группа прошла, и задач на код по их темам; у каждого ученика свой набор (engine/exam.js, sampleLayout). Для страницы теста это
// обычный банк (engine/exam.js): вход, таймер, проверка, итоги и PDF работают как раньше.
//   вопросы: упражнения тренажёра с выбором ответа по пройденным урокам (28.11 днём, Кирилл: «тест с тренажером и вопросами
//     с урока — единой системой»; SPEC.md §7.26): тесты уроков входят в них (657 из 665 вопросов), один вопрос — одна запись
//     (`урок#вопрос`) в тесте урока, тренажёре и тестировании; прежние «урок:вопрос» (утро 28.11) — запасные, для старых попыток;
//   задачи: задачи на код банков разделов (engine/banks), все уроки которых входят в тестирование или пройдены раньше;
//   прежний состав (до 28.11) остаётся в банке запасным: старые попытки проверяются как раньше.
import crypto from 'node:crypto';
import { EXAMS, EXAM_BY_ID } from '../../engine/banks/index.js';
import { defineExam } from '../../engine/exam.js';
import { loadBank } from '../../engine/lessons.js';
import { LESSON_TASKS } from '../../engine/banks/tasks.js';
import * as kit from '../../engine/kit/index.js';
import { pack } from './learn.js';

// правило по умолчанию; курс задаёт своё в паспорте (courses/<курс>/course.json, testing)
const TESTING = { questions: 30, questionMin: 2, tasks: 2, taskMin: 10 };

// «HTML&CSS 1–13»; у сборного: «Git 1–4 + повторение: HTML&CSS»
function scopeLabel(P, exam) {
  const name = (t) => { const x = P.tracks.find((y) => y.id === t); return x?.prefix || x?.name || t; };
  const by = new Map();
  for (const l of exam.lessons) { const L = P.lessons[l]; if (L && EXAM_TRACK(L.track)) by.set(L.track, [...(by.get(L.track) || []), L.n]); }
  const now = [...by].map(([t, ns]) => `${name(t)} ${Math.min(...ns)}–${Math.max(...ns)}`).join(', ');
  const old = [...new Set(exam.again.map((l) => P.lessons[l]?.track).filter(EXAM_TRACK))].map(name).join(', ');
  return now + (old ? ' + повторение: ' + old : '');
}
// направление, по которому есть вопросы в банках (у вводного урока их нет)
const EXAM_TRACK = (t) => !!t && EXAMS.some((b) => !b.kit && !b.legacy && b.tracks.includes(t));
// подсветка кода вопроса по направлению урока; в уроках HTML&CSS бывают и стили
const LANG = { git: 'bash', js: 'js', ts: 'ts', react: 'jsx', node: 'ts', nest: 'ts' };
const langOf = (track, code) => LANG[track] || (/^[^<]*\{[^}]*:[^}]*\}/s.test(code) ? 'css' : 'html');

// Прежний состав тестирования (до 28.11): вопросы и задачи банков разделов, выбранные движком. Нужен, чтобы попытки, начатые
// на нём, по-прежнему открывались и проверялись
function previous(P, id) {
  const plan = kit.examPlan(P, id);
  const chosen = new Set([...plan.parts[0].items, ...plan.parts[2].items]); // имена вида «html:t01-tag»
  const bases = [...new Set([...chosen].map((x) => x.split(':')[0]))].map((b) => EXAM_BY_ID[b]).filter(Boolean);
  const items = [];
  for (const b of bases) {
    for (const q of b.questions) items.push({ ...q, reserve: true, retired: true, ...(q.code && !q.codeLang ? { codeLang: b.codeLang || 'html' } : {}) });
    for (const p of b.practice) items.push({ ...p, retired: true });
  }
  return { items, bases, topics: bases.flatMap((b) => b.topics) };
}

// Уроки тестирования: свои (с уроками второго месяца растянутой группы после них) и уроки повторения прошлого раздела
function lessonsOf(P, exam) {
  const fresh = [];
  for (const l of exam.lessons) { fresh.push(l); for (const s of P.stretch || []) if (s.after === l) fresh.push(...s.lessons); }
  return { fresh: fresh.filter((l) => P.lessons[l]), again: exam.again.filter((l) => P.lessons[l]) };
}

// Запас вопросов тестирования — упражнения тренажёра с выбором ответа по урокам тестирования (их же даёт режим подготовки в
// тренажёре, server/services/learn.js). Дополнительные навыки не входят: их проходят не все группы
const BY_LESSON = new WeakMap();
const itemsOf = (P, lessonId) => {
  if (!BY_LESSON.has(P)) { const m = new Map(); for (const it of Object.values(P.items)) m.set(it.lesson, [...(m.get(it.lesson) || []), it]); BY_LESSON.set(P, m); }
  return BY_LESSON.get(P).get(lessonId) || [];
};
const picks = (it) => (it.type === 'choice' && Number.isInteger(it.correct)) || (it.type === 'multi' && Array.isArray(it.correct) && it.correct.length > 0);
export function poolItems(P, examId) {
  const exam = P.exams?.[examId];
  if (!exam) return [];
  const { fresh, again } = lessonsOf(P, exam);
  return [...fresh, ...again].flatMap((l) => itemsOf(P, l)).filter((it) => picks(it) && P.skills[it.skill] && !P.skills[it.skill].extra);
}
// Упражнение тренажёра в виде вопроса тестирования: { id: «урок#вопрос», topic: урок, 1 балл, 2 минуты }
const asQuestion = (P, it, rule) => ({
  level: 1, points: 1, minutes: rule.questionMin, topic: it.lesson, id: it.id, type: it.type === 'choice' ? 'single' : 'multi', text: it.text,
  options: it.options, correct: it.correct, explain: it.explain || '', ...(it.code ? { code: it.code, codeLang: langOf(P.lessons[it.lesson].track, it.code) } : {}), skill: it.skill,
});
// Прежний запас (утро 28.11): вопросы тестов уроков под именами «урок:вопрос» — только чтобы открывались попытки, начатые на нём
function morningQuestions(P, lessons, rule) {
  return lessons.flatMap((l) => (loadBank().byId[l]?.questions || []).filter((q) => q.type === 'single' || q.type === 'multi').map((q) => ({
    level: 1, points: 1, minutes: rule.questionMin, topic: l, id: `${l}:${q.id}`, type: q.type, text: q.text, options: q.options, correct: q.correct,
    explain: q.explain || '', ...(q.code ? { code: q.code, codeLang: langOf(P.lessons[l].track, q.code) } : {}), skill: P.lessons[l].quiz?.[q.id] || null, reserve: true, retired: true,
  })));
}

function build(P, id) {
  const exam = P.exams[id], rule = { ...TESTING, ...(P.testing || {}) };
  const { fresh, again } = lessonsOf(P, exam);
  const scope = new Set([...fresh, ...again]);
  const questions = poolItems(P, id).map((it) => asQuestion(P, it, rule));
  // задачи на код: все их уроки (и уроки критериев) пройдены к тестированию — входят в него или идут раньше по карте курса
  const order = new Map(P.roadmap.filter((p) => p.kind === 'lesson').map((p, i) => [p.lesson, i]));
  for (const s of P.stretch || []) s.lessons.forEach((l, i) => order.set(l, (order.get(s.after) ?? 0) + (i + 1) / 100));
  const limit = Math.max(...[...scope].map((l) => order.get(l) ?? -1));
  const practice = [], checkSkills = {};
  for (const e of (P.pool || []).filter((x) => x.kind === 'task' && !x.reserve)) {
    const all = [...e.lessons, ...(e.needs || [])];
    if (!all.some((l) => scope.has(l)) || all.some((l) => (order.get(l) ?? Infinity) > limit)) continue;
    const src = EXAM_BY_ID[e.bank]?.practice.find((p) => `${e.bank}:${p.id}` === e.id);
    if (!src) continue;
    // темы задачи и её критериев: урок, к которому она относится (в отчёте тестирования темы — уроки)
    const home = e.lessons.filter((l) => scope.has(l)).at(-1) || e.lessons.at(-1);
    practice.push({ ...src, level: 4, points: rule.taskMin / rule.questionMin, minutes: rule.taskMin, topic: home, lessons: e.lessons, needs: e.needs || [],
      checks: src.checks.map((c) => ({ ...c, topic: home })), codeLang: EXAM_BY_ID[e.bank].codeLang });
    for (const [c, skill] of Object.entries(e.checks || {})) checkSkills[`${src.id}:${c}`] = skill;
  }
  // задачи только для тестирований (engine/banks/tasks.js): уроки и навыки у них записаны прямо
  const solutions = {};
  for (const t of LESSON_TASKS) {
    if (!t.lessons.some((l) => scope.has(l)) || t.lessons.some((l) => (order.get(l) ?? Infinity) > limit)) continue;
    const home = t.lessons.filter((l) => scope.has(l)).at(-1);
    const { solution, ...task } = t;
    practice.push({ ...task, level: 4, points: rule.taskMin / rule.questionMin, minutes: rule.taskMin, topic: home, needs: [], codeLang: 'js',
      checks: t.checks.map(({ skill, ...c }) => ({ ...c, topic: home })) });
    for (const c of t.checks) if (c.skill) checkSkills[`${t.id}:${c.id}`] = c.skill;
    solutions[t.id] = solution;
  }
  if (!questions.length) return null; // у тестирования нет вопросов: проводить не из чего
  const old = previous(P, id), morning = morningQuestions(P, [...fresh, ...again], rule);
  const skillIds = new Set([...questions.map((q) => q.skill), ...Object.values(checkSkills)].filter(Boolean));
  const topics = [...scope].map((l) => ({ id: l, title: P.lessons[l].title, lesson: P.lessons[l].name }));
  const version = 'lessons-' + crypto.createHash('sha1').update([...questions.map((q) => q.id), ...practice.map((t) => t.id)].join('|')).digest('hex').slice(0, 8);
  const bank = defineExam({
    id, kit: true, block: old.bases[0]?.block || 1, title: exam.title, lessons: scopeLabel(P, exam),
    about: 'вопросы тренажёра и тестов пройденных уроков и задачи на код по их темам', tracks: [...new Set([...scope].map((l) => P.lessons[l].track))],
    codeLang: old.bases[0]?.codeLang || 'html', version, needs: kit.examNeeds(P, id),
    duration: rule.questions * rule.questionMin + rule.tasks * rule.taskMin,
    sample: { questions: rule.questions, tasks: rule.tasks, questionMin: rule.questionMin, taskMin: rule.taskMin, fresh, again },
    topics, questions: [...questions, ...morning, ...old.items.filter((x) => x.type !== 'code')], practice,
    skills: { ...Object.assign({}, ...old.bases.map((b) => b.skills)), ...Object.fromEntries([...skillIds].filter((s) => P.skills[s]).map((s) => [s, { title: P.skills[s].title, topic: P.skills[s].lesson }])) },
    questionSkills: { ...Object.assign({}, ...old.bases.map((b) => b.questionSkills)), ...Object.fromEntries([...questions, ...morning].filter((q) => q.skill).map((q) => [q.id, q.skill])) },
    checkSkills: { ...Object.assign({}, ...old.bases.map((b) => b.checkSkills)), ...checkSkills },
    solutions: { ...Object.assign({}, ...old.bases.map((b) => b.solutions)), ...solutions },
  });
  // задача повторения бывает с урока вне тестирования («Чек в кафе», JavaScript #7): иначе в разборе «урок undefined» (02.01)
  for (const { topic: l } of practice) bank.topicById[l] ??= { id: l, title: P.lessons[l].title, lesson: P.lessons[l].name };
  // прежний состав: задачи и темы старых попыток остаются проверяемыми и подписанными
  for (const p of old.items.filter((x) => x.type === 'code')) bank.itemById[p.id] ??= p;
  for (const t of old.topics) bank.topicById[t.id] ??= t;
  return bank;
}

// Один раз на процесс: до первого запроса к серверу. Повторный вызов ничего не делает.
let ready = null;
export const kitExamsReady = () => (ready ||= (async () => {
  const P = await pack();
  for (const id of Object.keys(P.exams || {})) {
    if (EXAM_BY_ID[id]) continue;
    const bank = build(P, id);
    if (bank) { EXAMS.push(bank); EXAM_BY_ID[id] = bank; }
  }
})());
