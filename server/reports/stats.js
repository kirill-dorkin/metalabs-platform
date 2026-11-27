import { gradeFor, masteryLabel, GRADES, bankStats } from '../../engine/exam.js';
import { examBank, DEFAULT_EXAM } from '../../engine/banks/index.js';
import { parseJson as parse } from '../http.js';

const median = (arr) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
const r1 = (x) => Math.round(x * 10) / 10;

export const REASONS = {
  student: 'завершил сам',
  timeout: 'закончилось время',
  teacher: 'завершил преподаватель',
  not_started: 'вошёл, но не начал',
};

// Признаки, на которые стоит обратить внимание (не доказательство списывания).
export function integrityFlags(a) {
  const flags = [];
  if (a.blur_count >= 5) flags.push(`уходил со вкладки ${a.blur_count} раз`);
  if (a.blur_ms >= 3 * 60_000) flags.push(`вне вкладки ${Math.round(a.blur_ms / 60000)} мин`);
  if (a.paste_count >= 3) flags.push(`вставок текста: ${a.paste_count}`);
  return flags;
}

export function buildStats(session, attempts) {
  const bank = examBank(session.block || DEFAULT_EXAM);
  const { topics: TOPICS, topicById: TOPIC_BY_ID, levels: LEVELS, itemById: ITEM_BY_ID, skills: SKILLS } = bank;
  const roster = parse(session.roster, []);
  const finished = attempts.filter((a) => a.status === 'submitted' && a.finish_reason !== 'not_started');
  const notStarted = attempts.filter((a) => a.finish_reason === 'not_started' || a.status === 'ready');
  const inProgress = attempts.filter((a) => a.status === 'in_progress');

  const students = finished.map((a) => {
    const res = parse(a.result, null);
    const percent = res ? res.percent : 0;
    const topics = TOPICS.map((t) => ({ id: t.id, lesson: t.lesson, title: t.title, percent: res?.byTopic?.[t.id]?.percent ?? 0, earned: res?.byTopic?.[t.id]?.earned ?? 0, max: res?.byTopic?.[t.id]?.max ?? 0 }));
    const weak = topics.filter((t) => t.max > 0 && t.percent < 60).sort((x, y) => x.percent - y.percent);
    const failedChecks = [];
    for (const [id, it] of Object.entries(res?.items || {})) {
      const item = ITEM_BY_ID[id];
      if (item?.type === 'code') {
        const missed = (it.checks || []).filter((c) => !c.ok);
        if (missed.length) failedChecks.push({ id, title: item.title, missed: missed.map((c) => c.label), points: it.points, max: it.max, empty: it.status === 'empty' });
      }
    }
    const skills = Object.entries(res?.bySkill || {}).filter(([k]) => SKILLS[k]).map(([k, v]) => ({
      id: k, title: SKILLS[k].title, advice: SKILLS[k].advice, topic: SKILLS[k].topic, lesson: TOPIC_BY_ID[SKILLS[k].topic]?.lesson,
      percent: v.percent ?? 0, theory: v.theory, practice: v.practice, lost: Math.round((v.max - v.earned) * 10) / 10, max: v.max,
    }));
    // Сначала то, что сильнее всего снижает результат (больше потерянных баллов)
    const weakSkills = skills.filter((x) => x.percent < 60).sort((x, y) => y.lost - x.lost || x.percent - y.percent);
    const strongSkills = skills.filter((x) => x.percent >= 85).sort((x, y) => y.percent - x.percent);
    // «Знает, но не применяет»: теория ≥ 70%, а в коде < 50%
    const gapSkills = skills.filter((x) => x.theory !== null && x.practice !== null && x.theory >= 70 && x.practice < 50);
    return {
      id: a.id, fullName: a.full_name, rosterName: a.roster_name, inRoster: !!a.roster_name || !roster.length,
      skills, weakSkills, strongSkills, gapSkills,
      percent, points: res?.total ?? 0, maxPoints: res?.max ?? 0, grade: gradeFor(percent),
      answered: res?.answered ?? 0, total: res?.count ?? 0,
      minutes: a.started_at ? Math.max(0, Math.round(((a.finished_at || a.started_at) - a.started_at) / 60000)) : 0,
      startedAt: a.started_at, finishedAt: a.finished_at, reason: a.finish_reason,
      byLevel: res?.byLevel || {}, topics, weak, failedChecks,
      blurCount: a.blur_count, blurMs: a.blur_ms, pasteCount: a.paste_count, flags: integrityFlags(a),
      overrides: Object.keys(parse(a.overrides, {})).length,
    };
  }).sort((x, y) => y.percent - x.percent || x.fullName.localeCompare(y.fullName, 'ru'));

  // Список группы: кто сдавал, а кто нет
  const byRoster = new Map();
  for (const a of attempts) if (a.roster_name) byRoster.set(a.roster_name, a);
  const rosterRows = roster.map((name) => {
    const a = byRoster.get(name);
    const st = a ? students.find((s) => s.id === a.id) : null;
    let status = 'absent';
    if (st) status = 'finished';
    else if (a && a.status === 'in_progress') status = 'in_progress';
    else if (a) status = 'not_started';
    return { name, status, student: st || null, attemptId: a?.id || null };
  });
  const absent = rosterRows.filter((r) => r.status === 'absent' || r.status === 'not_started');
  const unmatched = roster.length ? attempts.filter((a) => !a.roster_name) : [];

  const percents = students.map((s) => s.percent);
  const finishedInRoster = rosterRows.filter((r) => r.status === 'finished').length;
  const outsideRoster = roster.length ? students.filter((s) => !s.rosterName).length : 0;
  const counted = roster.length ? rosterRows.length : students.length;
  const withAbsentZero = roster.length ? [...rosterRows.map((r) => (r.student ? r.student.percent : 0))] : percents;

  const topicStats = TOPICS.map((t) => {
    const vals = students.map((s) => s.topics.find((x) => x.id === t.id)).filter((x) => x && x.max > 0);
    const p = avg(vals.map((v) => v.percent));
    return {
      id: t.id, lesson: t.lesson, title: t.title, hint: t.hint, percent: Math.round(p),
      mastery: masteryLabel(p), weakCount: vals.filter((v) => v.percent < 60).length, n: vals.length,
    };
  });
  const levelStats = Object.entries(LEVELS).map(([lvl, info]) => ({
    level: Number(lvl), title: info.title, short: info.short,
    percent: Math.round(avg(students.map((s) => s.byLevel?.[lvl]?.percent ?? 0))),
  }));

  // Навыки группы: что именно проседает
  const skillStats = Object.entries(SKILLS).map(([id, sk]) => {
    const rows = students.map((st) => ({ st, v: st.skills.find((x) => x.id === id) })).filter((x) => x.v);
    if (!rows.length) return null;
    const th = rows.map((x) => x.v.theory).filter((x) => x !== null && x !== undefined);
    const pr = rows.map((x) => x.v.practice).filter((x) => x !== null && x !== undefined);
    const weakStudents = rows.filter((x) => x.v.percent < 60).sort((a, b) => a.v.percent - b.v.percent).map((x) => ({ id: x.st.id, name: x.st.fullName, percent: x.v.percent }));
    return {
      id, title: sk.title, advice: sk.advice, topic: sk.topic, lesson: TOPIC_BY_ID[sk.topic]?.lesson, topicTitle: TOPIC_BY_ID[sk.topic]?.title,
      percent: Math.round(avg(rows.map((x) => x.v.percent))),
      theory: th.length ? Math.round(avg(th)) : null, practice: pr.length ? Math.round(avg(pr)) : null,
      n: rows.length, weakCount: weakStudents.length, weakShare: Math.round((weakStudents.length / rows.length) * 100), weakStudents,
    };
  }).filter(Boolean).sort((a, b) => a.percent - b.percent || b.weakCount - a.weakCount);
  const problemSkills = skillStats.filter((x) => x.percent < 60 || x.weakShare >= 40);

  // Сложность вопросов
  const questionStats = [];
  const allIds = new Set(finished.flatMap((a) => Object.keys(parse(a.result, { items: {} }).items || {})));
  for (const id of allIds) {
    const item = ITEM_BY_ID[id];
    if (!item) continue;
    const rows = finished.map((a) => parse(a.result, { items: {} }).items[id]).filter(Boolean);
    if (!rows.length) continue;
    const rate = avg(rows.map((r) => (r.max ? r.points / r.max : 0))) * 100;
    const wrong = {};
    for (const r of rows) if (r.status === 'wrong' || r.status === 'partial') { const k = r.given || '—'; wrong[k] = (wrong[k] || 0) + 1; }
    const commonWrong = Object.entries(wrong).sort((a, b) => b[1] - a[1])[0];
    questionStats.push({
      id, type: item.type, level: item.level, topic: item.topic, topicTitle: TOPIC_BY_ID[item.topic]?.title, lesson: TOPIC_BY_ID[item.topic]?.lesson,
      text: item.type === 'code' ? item.title : item.text, rate: Math.round(rate), n: rows.length,
      empty: rows.filter((r) => r.status === 'empty').length,
      expected: item.type === 'code' ? null : rows[0].expected,
      commonWrong: item.type === 'code' ? null : commonWrong ? { answer: commonWrong[0], count: commonWrong[1] } : null,
      checks: item.type === 'code' ? item.checks.map((c) => ({ label: c.label, rate: Math.round(avg(rows.map((r) => (r.checks?.find((x) => x.id === c.id)?.ok ? 100 : 0)))) })) : null,
      // Сколько учеников выбрало каждый вариант (в исходном порядке, правильные отмечены)
      options: item.options ? item.options.map((o, i) => ({
        text: o, correct: Array.isArray(item.correct) ? item.correct.includes(i) : item.correct === i,
        count: rows.filter((r) => (r.picked || []).includes(i)).length,
      })) : null,
      wrongAnswers: !item.options && item.type !== 'code' ? Object.entries(wrong).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([answer, count]) => ({ answer, count })) : null,
      skills: [].concat(rows[0].skills || []).map((k) => SKILLS[k]?.title).filter(Boolean),
    });
  }
  questionStats.sort((a, b) => a.rate - b.rate);

  const distribution = GRADES.map((g) => ({ ...g, count: students.filter((s) => s.grade === g).length }));
  const passed = students.filter((s) => s.percent >= 50).length;

  const weakest = [...topicStats].filter((t) => t.n).sort((a, b) => a.percent - b.percent);
  const conclusions = [];
  if (students.length) {
    conclusions.push(roster.length
      ? `Тест прошли ${finishedInRoster} из ${roster.length} учеников по списку группы${outsideRoster ? ` (ещё ${outsideRoster} — с ФИО не из списка)` : ''}. Средний результат — ${r1(avg(percents))}%, медиана — ${r1(median(percents))}%.`
      : `Тест прошли ${students.length} учеников. Средний результат — ${r1(avg(percents))}%, медиана — ${r1(median(percents))}%.`);
    if (roster.length && absent.length) conclusions.push(`Не сдавали тестирование: ${absent.length} (засчитано как «не сдавал»). С учётом их результата 0% средний по группе — ${r1(avg(withAbsentZero))}%.`);
    const low = weakest.filter((t) => t.percent < 60).slice(0, 3);
    if (low.length) conclusions.push(`Слабее всего усвоены: ${low.map((t) => `урок ${t.lesson} «${t.title}» (${t.percent}%)`).join(', ')}.`);
    const strong = [...weakest].reverse().filter((t) => t.percent >= 75).slice(0, 2);
    if (strong.length) conclusions.push(`Лучше всего усвоены: ${strong.map((t) => `урок ${t.lesson} «${t.title}» (${t.percent}%)`).join(', ')}.`);
    if (problemSkills.length) conclusions.push(`Конкретно проседают навыки: ${problemSkills.slice(0, 5).map((x) => `«${x.title}» (${x.percent}%, слабо у ${x.weakCount} из ${x.n})`).join('; ')}.`);
    const gaps = skillStats.filter((x) => x.theory !== null && x.practice !== null && x.theory - x.practice >= 25);
    if (gaps.length) conclusions.push(`Знают в теории, но не применяют в коде: ${gaps.slice(0, 4).map((x) => `«${x.title}» (теория ${x.theory}%, код ${x.practice}%)`).join('; ')}.`);
    const base = levelStats.find((l) => l.level === 1)?.percent ?? 0;
    const practice = levelStats.find((l) => l.level === 4)?.percent ?? 0;
    if (base - practice >= 15) conclusions.push(`Теорию знают лучше, чем применяют: база — ${base}%, практика (код с нуля) — ${practice}%. Нужно больше самостоятельного написания кода.`);
    const risk = students.filter((s) => s.percent < 50);
    if (risk.length) conclusions.push(`В зоне риска (менее 50%): ${risk.length} — ${risk.slice(0, 6).map((s) => s.fullName).join(', ')}${risk.length > 6 ? ' и др.' : ''}.`);
    const flagged = students.filter((s) => s.flags.length);
    if (flagged.length) conclusions.push(`У ${flagged.length} учеников зафиксированы частые уходы со вкладки или вставки текста — их результаты стоит перепроверить устно.`);
  }

  return {
    session: { id: session.id, block: bank.id, variants: !!session.variants, title: session.title, code: session.code, status: session.status, durationMin: session.duration_min, createdAt: session.created_at, closedAt: session.closed_at },
    // тестирование из тестов уроков (SPEC.md §7.25): у каждого ученика свои вопросы и задачи из запаса — отчёт говорит правило, а не размер запаса
    bank: { ...bankStats(bank), ...(bank.sample ? { sample: { questions: bank.sample.questions, tasks: bank.sample.tasks, points: bank.sample.questions + bank.sample.tasks * (bank.sample.taskMin / bank.sample.questionMin), taskPoints: bank.sample.taskMin / bank.sample.questionMin } } : {}) },
    exam: { id: bank.id, block: bank.block, title: bank.title, lessons: bank.lessons, about: bank.about || '', topics: TOPICS.length, skills: Object.keys(SKILLS).length },
    rosterCount: roster.length, counted, finishedCount: students.length, finishedInRoster, outsideRoster, absentCount: absent.length, inProgressCount: inProgress.length, notStartedCount: notStarted.length,
    average: r1(avg(percents)), median: r1(median(percents)), averageWithAbsent: r1(avg(withAbsentZero)),
    best: percents.length ? Math.max(...percents) : 0, worst: percents.length ? Math.min(...percents) : 0,
    passed, passRate: students.length ? Math.round((passed / students.length) * 100) : 0,
    avgMinutes: Math.round(avg(students.map((s) => s.minutes))),
    timeouts: students.filter((s) => s.reason === 'timeout').length,
    distribution, topicStats, levelStats, skillStats, problemSkills, questionStats, students, rosterRows, absent,
    unmatched: unmatched.map((a) => ({ id: a.id, fullName: a.full_name, status: a.status })),
    conclusions, overridesTotal: students.reduce((n, s) => n + s.overrides, 0),
  };
}
