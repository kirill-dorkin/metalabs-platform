// Урок и расписание групп без ручной настройки (25.12, Кирилл: «У 14 тот же урок, что у 15», «Сам исправь без менеджера быстро»).
// CRM не присылает ни урок, ни расписание. Группы, которые учатся вместе, берут недостающее друг у друга. Запускается после сеанса CRM
// (crm-events.js sync). Заполняет только пустое; заданное человеком не меняет
import { getDb } from '../db.js';
import * as groups from './groups.js';
import * as program from './program.js';

const real = async () => (await groups.list({ noTest: true })).filter((g) => !g.archived);

export async function fill(now = Date.now()) {
  const list = await real(), out = [];
  for (const g of list) {
    const p = g.jointWith && list.find((x) => x.id === g.jointWith);
    if (!p) continue;
    if (await program.unplaced(g.id) && await program.catchUp(g.id, p.id, now) === 'done') out.push(`${g.title}: урок`);
    if (!g.schedule?.length && p.schedule?.length) { await groups.setSchedule(g.id, p.schedule); out.push(`${g.title}: расписание`); }
  }
  return [...out, ...await once(list, now)];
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

// Для /api/health: сколько групп ещё без урока, без расписания и сколько совместных пар на разных уроках. Только числа
export async function gaps(now = Date.now()) {
  const list = await real(), out = { all: list.length, noLesson: 0, noSchedule: 0, pairsApart: 0 };
  for (const g of list) {
    if (await program.unplaced(g.id)) out.noLesson++;
    if (!g.schedule?.length) out.noSchedule++;
    if (g.jointWith && g.id < g.jointWith && list.some((x) => x.id === g.jointWith)) {
      const next = async (id) => (await program.program(id, now)).current.map((l) => l.id).join();
      if (await next(g.id) !== await next(g.jointWith)) out.pairsApart++;
    }
  }
  return out;
}
