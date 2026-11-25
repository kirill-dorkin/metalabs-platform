// Тестирование (docs/ENGINE-TZ.md, раздел 8): помещается в урок, проверяет то, чему учили, и само проверяет свои вопросы.
// Ритм как у урока: вопросы → перерыв → задачи на код. Движок собирает состав; проводит тестирование сервер (engine/exam.js).
import { MASTERY, SPARE, strength, rng, shuffle, sum, round1 } from './standard.js';

// Окна тестирования из правил урока: на код practiceMin, перерыв, на вопросы остальное. norm: расчётное время с запасом.
export function examFrame(lesson) {
  const code = lesson.practiceMin, questions = lesson.minutes - lesson.break - lesson.practiceMin;
  return { questions, break: lesson.break, code, norm: { questions: questions / SPARE, code: code / SPARE } };
}

// Запас заданий: банк курса (pack.pool) или, если банка нет, упражнения уроков (узнал 1, собрал 2, написал 3)
export function poolOf(pack) {
  if (pack.pool) return pack.pool;
  return Object.values(pack.items).map((it) => ({ id: it.id, skills: [it.skill], topic: it.lesson, topicTitle: pack.lessons[it.lesson].title, lessons: [it.lesson], kind: 'question', level: Math.min(3, strength(it.how) + 1), minutes: it.minutes }));
}

// Сколько уроков каждого направления группа должна пройти до тестирования: { js: 12 } (и уроки, которые оно повторяет)
export function examNeeds(pack, examId) {
  const out = {};
  for (const id of [...(pack.exams[examId]?.lessons || []), ...(pack.exams[examId]?.again || [])]) {
    const l = pack.lessons[id];
    if (l) out[l.track] = Math.max(out[l.track] || 0, l.n);
  }
  return out;
}

// Состав тестирования.
//   results: итоги группы по темам прошлого тестирования { тема: доля верных 0..1 }: из старого материала берутся только
//            неосвоенные темы (меньше 80%); нет итогов: старое берётся всё, но после нового
//   flagged: вопросы, которые разбор пометил «проверить» (itemStats): в новые варианты не идут
//   norm: расчётное время, если прошлое тестирование не уложилось (speedCheck)
export function examPlan(pack, examId, { results = null, flagged = [], seed = examId, norm = null } = {}) {
  const exam = pack.exams[examId];
  if (!exam) return null;
  const f = examFrame(pack.lesson), N = norm || f.norm;
  const order = new Map(pack.roadmap.filter((p) => p.kind === 'lesson').map((p, i) => [p.lesson, i]));
  // вопрос попадает в тестирование, когда пройдены все уроки его темы: тему относим по её последнему уроку
  const lastOf = (e) => e.lessons.reduce((a, b) => (order.get(b) > order.get(a) ? b : a));
  const fresh = new Set(exam.lessons), old = new Set(exam.again), skip = new Set(flagged);
  const topics = new Map();
  // Тестирование спрашивает то, чему учили. Вопрос или задача на дополнительный навык (группа могла его не проходить)
  // или на навык из урока после тестирования в состав не идёт: остаётся в запасе банка (docs/STANDARD.md, 2.12)
  const limit = Math.max(...[...exam.lessons, ...exam.again].map((l) => order.get(l) ?? -1));
  const untaught = (e) => (e.skills || []).filter((id) => pack.skills[id] && (pack.skills[id].extra || (order.get(pack.skills[id].lesson) ?? Infinity) > limit));
  const left = [];
  for (const e of poolOf(pack)) {
    if (skip.has(e.id) || e.reserve) continue;
    const last = lastOf(e), kind = fresh.has(last) ? 'new' : old.has(last) ? 'again' : null;
    if (!kind) continue;
    if (untaught(e).length) { left.push(e); continue; }
    const t = topics.get(e.topic) || topics.set(e.topic, { id: e.topic, title: e.topicTitle, again: kind === 'again', at: order.get(last), questions: [], tasks: [] }).get(e.topic);
    (e.kind === 'task' ? t.tasks : t.questions).push(e);
  }
  const share = (t) => (results && t.id in results ? results[t.id] : null);
  const all = [...topics.values()];
  const known = all.filter((t) => t.again && share(t) !== null && share(t) >= MASTERY);
  const fresh1 = all.filter((t) => !t.again).sort((a, b) => a.at - b.at);
  // старое: от самой слабой темы; тема без итогов идёт после тем с известным провалом
  const weak = all.filter((t) => t.again && !known.includes(t)).sort((a, b) => (share(a) ?? MASTERY) - (share(b) ?? MASTERY) || a.at - b.at);

  // вопросы берутся по кругу из каждой темы; внутри темы части идут в той же пропорции, что в банке (от простого к сложному)
  const rand = rng('exam|' + seed);
  for (const t of all) { t.byLevel = {}; t.took = {}; for (const q of shuffle(t.questions, rand)) (t.byLevel[q.level] ||= []).push(q); }
  const nextOf = (t) => {
    let best = null;
    for (const [level, qs] of Object.entries(t.byLevel)) {
      const k = t.took[level] || 0;
      if (k < qs.length && (!best || k / qs.length < best.ratio)) best = { level, ratio: k / qs.length, q: qs[k] };
    }
    return best;
  };
  const questions = [];
  let used = 0;
  const round = (list) => {
    let any = false;
    for (const t of list) {
      const n = nextOf(t);
      if (!n || used + n.q.minutes > N.questions) continue;
      t.took[n.level] = (t.took[n.level] || 0) + 1;
      questions.push(n.q); used += n.q.minutes; any = true;
    }
    return any;
  };
  // 1) по одному вопросу на каждую неосвоенную старую тему; 2) новое целиком; 3) оставшееся время снова старому
  round(weak);
  while (round(fresh1));
  while (round(weak));
  questions.sort((a, b) => a.level - b.level || topics.get(a.topic).at - topics.get(b.topic).at);

  // задачи на код: сначала из нового материала, потом из неосвоенного старого; из разных тем, пока помещаются
  const tasks = [];
  let code = 0;
  for (const pile of [shuffle(fresh1.flatMap((t) => t.tasks), rand), weak.flatMap((t) => shuffle(t.tasks, rand))]) {
    for (const pass of [0, 1]) for (const t of pile) {
      if (tasks.includes(t) || code + t.minutes > N.code || (!pass && tasks.some((x) => x.topic === t.topic))) continue;
      tasks.push(t); code += t.minutes;
    }
  }
  const list = [...fresh1, ...weak];

  const why = [`Вопросов ${questions.length} на ${round1(used)} мин расчётных в окне ${f.questions} мин, задач на код ${tasks.length} на ${round1(code)} мин в окне ${f.code} мин: запас времени в ${SPARE} раза.`];
  const back = weak.filter((t) => questions.some((q) => q.topic === t.id));
  if (results && exam.again.length) why.push(`Из прошлого материала взяты темы, где группа набрала меньше ${MASTERY * 100}%: ${back.map((t) => t.title).join('; ') || 'таких нет'}. Освоенные не повторяем: ${known.map((t) => t.title).join('; ') || 'нет'}.`);
  if (left.length) {
    const names = (e) => untaught(e).map((id) => pack.skills[id].title).join(', ');
    const tasks = left.filter((e) => e.kind === 'task');
    why.push(`В тестирование идут только обязательные навыки пройденных уроков. В запасе остались вопросы (${left.length - tasks.length}) и задачи (${tasks.length}) на дополнительные навыки и на навыки следующих уроков${tasks.length ? ': ' + tasks.map((t) => `«${t.title || t.id}» (${names(t)})`).join('; ') : ''}.`);
  }
  // задача, один из критериев которой относится к уроку после тестирования: решать методисту (заменить задачу или критерий)
  for (const t of tasks) {
    const late = (t.needs || []).filter((l) => (order.get(l) ?? Infinity) > limit);
    if (late.length) why.push(`В задаче «${t.title || t.id}» есть критерий из уроков, которые идут после этого тестирования: ${late.map((l) => pack.lessons[l]?.name || l).join(', ')}.`);
  }
  if (code < N.code / 2) why.push(`Задач на код по этим урокам в банке мало: поместилось бы ещё на ${round1(N.code - code)} мин.`);
  if (skip.size) why.push(`Вопросов на проверке у методиста: ${skip.size}, в состав они не вошли.`);
  return {
    exam: { id: exam.id, title: exam.title },
    frame: { questions: f.questions, break: f.break, code: f.code },
    parts: [
      { kind: 'questions', window: f.questions, minutes: round1(used), items: questions.map((q) => q.id) },
      { kind: 'break', minutes: f.break },
      { kind: 'code', window: f.code, minutes: round1(code), items: tasks.map((t) => t.id) },
    ],
    left: left.map((e) => ({ id: e.id, kind: e.kind, skills: untaught(e) })),
    blueprint: list.map((t) => ({ topic: t.id, title: t.title, again: t.again, levels: { ...t.took }, tasks: tasks.filter((x) => x.topic === t.id).length })).filter((b) => sum(Object.values(b.levels)) || b.tasks),
    why,
  };
}

// Хватило ли времени. Правило Swineford для тестов «без гонки»: до последнего вопроса дошли не меньше 80% учеников.
//   reached: доля дошедших до последнего вопроса; answered: какую долю вопросов успел средний ученик (медиана)
// Не уложились: следующее тестирование короче во столько раз, сколько успел средний ученик.
export function speedCheck({ reached, answered }, norm) {
  if (reached >= 0.8) return { ok: true, norm };
  return { ok: false, norm: { ...norm, questions: round1(norm.questions * Math.min(1, answered)) }, why: `До последнего вопроса дошли ${Math.round(reached * 100)}% учеников (нужно не меньше 80%): следующее тестирование собирается короче.` };
}

// Разбор вопросов по ответам учеников. rows: [{ student, item, ok }].
//   p: доля верных; d: различение (доля верных у сильной четверти минус у слабой: берём по 27% сверху и снизу по общему итогу)
//   flag: 'hard' доля верных ниже 30%; 'broken' слабые отвечают лучше сильных. Только при min ответах на вопрос.
// Пороги: обычные правила разбора тестов (University of Washington, UF); 30 ответов: договорённость о малой выборке.
export function itemStats(rows, { min = 30 } = {}) {
  const total = new Map();
  for (const r of rows) { const t = total.get(r.student) || total.set(r.student, { n: 0, ok: 0 }).get(r.student); t.n++; if (r.ok) t.ok++; }
  const ranked = [...total].map(([id, t]) => [id, t.ok / t.n]).sort((a, b) => b[1] - a[1]);
  const k = Math.max(1, Math.round(ranked.length * 0.27));
  const top = new Set(ranked.slice(0, k).map((x) => x[0])), bottom = new Set(ranked.slice(-k).map((x) => x[0]));
  const by = new Map();
  for (const r of rows) (by.get(r.item) || by.set(r.item, []).get(r.item)).push(r);
  const rate = (list) => (list.length ? list.filter((r) => r.ok).length / list.length : null);
  const out = {};
  for (const [item, list] of by) {
    const p = rate(list), hi = rate(list.filter((r) => top.has(r.student))), lo = rate(list.filter((r) => bottom.has(r.student)));
    const d = hi === null || lo === null ? null : hi - lo;
    out[item] = { n: list.length, p: Math.round(p * 100) / 100, d: d === null ? null : Math.round(d * 100) / 100, flag: list.length < min ? null : d !== null && d < 0 ? 'broken' : p < 0.3 ? 'hard' : null };
  }
  return out;
}
export const flaggedOf = (stats) => Object.entries(stats).filter(([, s]) => s.flag).map(([id]) => id);
