// Срок домашнего задания (27.12, Кирилл: «на дз давалось время до след урока только, а дальше фиксировалось как сданное позже и от этого
// на балл меньше»). Срок — начало следующего занятия группы после урока. Не хранится: каждый раз из занятий, расписания, отмен,
// переносов и каникул (урок перенесли — и срок сдвинулся). У сданной работы запомнено, сдана ли она позже срока (work_submissions.late):
// расписание потом меняют, а уже поставленная оценка от этого не меняется.
// Без срока: ознакомительная неделя (program.js freeWeek), группа без расписания (пока не провела следующий урок), уроки до ввода правила, урок до прихода ученика в группу.
import { getDb } from '../db.js';
import { canon } from '../../engine/lessons.js';
import { scheduledSlots } from './attendance.js';
import { changes } from './sessions.js';
import * as settings from './settings.js';
import * as groups from './groups.js';
import { onPlatform, freeWeek } from './program.js';

const HOUR = 3600_000, DAY = 24 * HOUR;
const NEAR = 3 * HOUR;   // занятие началось не минута в минуту: трансляция рядом с парой — это она и есть
const GAP = 20 * HOUR;   // следующий урок не в тот же день: трансляцию перезапустили, урок отметили вечером или перед следующей парой
const AHEAD = 60 * DAY;  // насколько вперёд ищем занятие (каникулы, отмены)
const REAL = 10 * 60_000; // трансляция короче — проба, а не занятие
// с какого урока действует срок: уроки, проведённые раньше, сдаются как раньше (об этом сроке ученикам никто не говорил)
export let DEADLINE_SINCE = Date.UTC(2026, 11, 28) - 6 * HOUR; // 28.12.2026, полночь по Бишкеку
export const setDeadlineSince = (t) => { DEADLINE_SINCE = t; }; // для тестов


// Сроки по урокам группы: Map урок → когда начнётся (началось) следующее занятие. p — программа группы (program.js)
export async function ofGroup(group, p, now = Date.now()) {
  const lessons = p.tracks.flatMap((t) => t.lessons).filter((l) => onPlatform(l) && l.date >= DEADLINE_SINCE), out = new Map();
  if (!lessons.length) return out;
  const from = Math.min(...lessons.map((l) => l.date));
  const [ch, hol, rows] = await Promise.all([changes(group), settings.holidays(),
    (await getDb()).all('SELECT lesson_id, started_at, ended_at FROM class_meetings WHERE (group_id = ? OR joint_group = ?) AND started_at >= ? ORDER BY started_at', [group.id, group.id, from])]);
  const meets = rows.map((m) => ({ id: canon(m.lesson_id), at: Number(m.started_at), end: Number(m.ended_at) || null })).filter((m) => !m.end || m.end - m.at >= REAL);
  // пара прошла, а следа занятия нет (отменить забыли, преподаватель не смог): уроком не считаем, срок уходит на следующую
  // программа пройдена: следующего урока не будет, и срок по нему не ставим (02.01)
  const over = p.set && p.done >= p.total;
  const held = (t) => (!over && t > now - NEAR) || meets.some((m) => Math.abs(m.at - t) <= NEAR) || lessons.some((l) => l.date >= t - NEAR && l.date <= t + DAY / 2);
  const off = new Set(ch.map((c) => c.slot));
  const slots = [...scheduledSlots(group.schedule || [], from, now + AHEAD).filter((t) => !off.has(t) && !settings.isOff(hol, t)), ...ch.filter((c) => c.kind === 'move' && c.to >= from).map((c) => c.to)].filter(held);
  const times = [...slots, ...meets.filter((m) => !slots.some((t) => Math.abs(m.at - t) <= NEAR)).map((m) => m.at)].sort((a, b) => a - b);
  for (const l of lessons) {
    if (freeWeek(l.id)) continue; // ознакомительная неделя: домашнее по желанию
    // тот же урок продолжили на следующей паре — домашнее к паре после неё
    const same = (t) => meets.some((m) => m.id === canon(l.id) && Math.abs(m.at - t) <= NEAR);
    const t = times.find((x) => x > l.date + GAP && !same(x));
    if (t) out.set(canon(l.id), t);
  }
  return out;
}

// Срок одного урока у одного ученика: null — срока нет. Урок до прихода ученика (или пока он был на перерыве) срока не имеет
export async function ofLesson(st, group, p, lessonId, now = Date.now()) {
  const id = canon(lessonId), l = p.tracks.flatMap((t) => t.lessons).find((x) => canon(x.id) === id);
  if (!l || !onPlatform(l) || !groups.wasIn(st, l.date)) return null;
  const t = (await ofGroup(group, p, now)).get(id) ?? null;
  return groups.isAway(st, t) ? null : t; // срок пришёлся на заморозку (02.01)
}
