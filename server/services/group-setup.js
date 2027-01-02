// Урок и расписание групп без ручной настройки (25.12, Кирилл: «У 14 тот же урок, что у 15», «Сам исправь без менеджера быстро»).
// CRM не присылает ни урок, ни расписание. Группы, которые учатся вместе, берут недостающее друг у друга. Запускается после сеанса CRM
// (crm-events.js sync). Заполняет только пустое; заданное человеком не меняет
import { getDb } from '../db.js';
import * as groups from './groups.js';
import * as program from './program.js';
import { pairRooms } from './live.js';

const real = async () => (await groups.list({ noTest: true })).filter((g) => !g.archived);

export async function fill(now = Date.now()) {
  const list = await real(), out = [];
  for (const g of list) {
    const p = g.jointWith && list.find((x) => x.id === g.jointWith);
    if (!p) continue;
    if (await pairRooms(g, null, now)) out.push(`${g.title}: ссылки`); // 26.12: одна ссылка урока на пару
    if (await program.unplaced(g.id) && await program.catchUp(g.id, p.id, now) === 'done') out.push(`${g.title}: урок`);
    if (!g.schedule?.length && p.schedule?.length) {
      try { await groups.setSchedule(g.id, p.schedule, p.room || undefined); out.push(`${g.title}: расписание`); } catch (e) { out.push(`${g.title}: ${e.message}`); } // мешает доп. занятие: остальное заполняем
    }
  }
  return [...out, ...await once(list, now), ...await eighteen(list, now)];
}

// Один раз, по словам Кирилла и docs/schedule.json (расписание CRM): 14 догоняет урок 15; 16 и 17 получают своё расписание, если его нет
const KEY = 'setup-2026-12-25';
const mwf = (t) => [1, 3, 5].map((d) => ({ d, t }));
const SCHEDULE = { 'Fullstack-16': mwf('19:00'), 'Fullstack-17': mwf('17:00') };
async function once(list, now) {
  const db = await getDb(), by = (t) => list.find((g) => g.title === t), g14 = by('Fullstack-14'), g15 = by('Fullstack-15');
  if (!g14 || !g15 || g14.jointWith !== g15.id || await db.get('SELECT 1 AS x FROM settings WHERE key = ?', [KEY])) return [];
  const out = [`Fullstack-14 за Fullstack-15: ${await program.catchUp(g14.id, g15.id, now)}`];
  for (const [title, s] of Object.entries(SCHEDULE)) {
    const g = by(title);
    if (!g || g.schedule?.length) continue;
    try { await groups.setSchedule(g.id, s); out.push(`${title}: расписание`); } catch (e) { out.push(`${title}: ${e.message}`); }
  }
  await db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING', [KEY, JSON.stringify({ at: now, out })]);
  return out;
}

// Один раз (25.12, Кирилл: «18 группа занимается вт-чт-сб 19:00»). Не встало (аудитории заняты) — попробует в следующий сеанс
async function eighteen(list, now) {
  const db = await getDb(), g = list.find((x) => x.title === 'Fullstack-18'), key = 'setup-18-2026-12-25';
  if (!g || await db.get('SELECT 1 AS x FROM settings WHERE key = ?', [key])) return [];
  try { await groups.setSchedule(g.id, [2, 4, 6].map((d) => ({ d, t: '19:00' }))); } catch (e) { console.error('Fullstack-18', e.message); return [`Fullstack-18: ${e.message}`]; }
  await db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING', [key, JSON.stringify({ at: now })]);
  return ['Fullstack-18: расписание'];
}

// Сверка учеников с составом групп CRM (25.12, Кирилл: «Проверь, все ли ученики из CRM правильно появились в lms»), /api/health?crm=1.
// Только числа: ни имён, ни кодов. Кто именно не на месте — у менеджера, «Ученики» → «Коды»
export async function studentsCheck() {
  const db = await getDb();
  const rows = await db.all(`SELECT m.code, c.code AS known, c.phone, g.id AS want, g.archived AS want_gone, s.id AS sid, s.group_id, s.archived AS gone
    FROM crm_members m LEFT JOIN crm_codes c ON c.code = m.code LEFT JOIN study_groups g ON g.crm_id = m.group_crm
    LEFT JOIN student_accounts a ON a.crm_code = m.code LEFT JOIN students s ON s.id = COALESCE(a.student_id, c.student_id)`);
  const out = { inCrmGroups: 0, ok: 0, notPlaced: 0, otherGroup: 0, removedInLms: 0, noCard: 0, archivedGroup: 0, sharedRecord: 0, noPhone: 0 };
  const seen = new Set();
  for (const r of rows) {
    if (!r.want || Number(r.want_gone)) { out.archivedGroup++; continue; }
    out.inCrmGroups++;
    if (!r.known) out.noCard++;
    else if (!r.sid) out.notPlaced++;
    else if (Number(r.gone)) out.removedInLms++;
    else if (r.group_id !== r.want) out.otherGroup++;
    else if (seen.has(r.sid)) out.sharedRecord++;
    else out.ok++;
    if (r.sid) seen.add(r.sid);
    if (r.known && !String(r.phone || '').replace(/\D/g, '')) out.noPhone++;
  }
  const n = async (sql) => Number((await db.get(sql)).n);
  // есть в группе LMS, а в CRM ни с кем не связан; код есть, а в группе CRM его нет
  out.lmsOnly = await n(`SELECT COUNT(*) AS n FROM students s JOIN study_groups g ON g.id = s.group_id WHERE s.archived = 0 AND g.archived = 0 AND g.crm_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM crm_codes c WHERE c.student_id = s.id) AND NOT EXISTS (SELECT 1 FROM student_accounts a WHERE a.student_id = s.id AND a.crm_code IS NOT NULL)`);
  out.codesNoCrmGroup = await n('SELECT COUNT(*) AS n FROM crm_codes c WHERE NOT EXISTS (SELECT 1 FROM crm_members m WHERE m.code = c.code)');
  return out;
}

// Для /api/health: сколько групп ещё без урока, без расписания и сколько совместных пар на разных уроках. Только числа
export async function gaps(now = Date.now()) {
  const list = await real(), out = { all: list.length, noLesson: 0, noSchedule: 0, plannedNoSchedule: 0, pairsApart: 0 };
  for (const g of list) {
    if (await program.unplaced(g.id)) out.noLesson++;
    if (!g.schedule?.length) out[g.startsAt > now ? 'plannedNoSchedule' : 'noSchedule']++;
    if (g.jointWith && g.id < g.jointWith && list.some((x) => x.id === g.jointWith)) {
      const next = async (id) => (await program.program(id, now)).current.map((l) => l.id).join();
      if (await next(g.id) !== await next(g.jointWith)) out.pairsApart++;
    }
  }
  return out;
}
