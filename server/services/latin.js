// Имена латиницей (16.11, Кирилл: «а те, что уже на английском написаны, можем исправить?»).
// С 16.11 фамилию и имя можно вписать только по-русски, а записанные раньше латиницей остались: в списке группы, у гостей урока,
// у вписавших имя сами (посещаемость, «отпросился», вопросы, тесты урока). Здесь — найти их по группе, предложить русское
// написание (преподаватель проверяет и правит) и исправить везде, где лежит это имя. Ничего не удаляется.
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import { nameKey, capitalize, nameProblem } from './lesson.js';
import { fixTwins } from '../../web/app/validate.js';

const LAT = /[A-Za-z]/;
const VOW = 'aeiouyüö';
const MULTI = [['shch', 'щ'], ['sch', 'щ'], ['zh', 'ж'], ['kh', 'х'], ['ch', 'ч'], ['sh', 'ш'], ['ts', 'ц'], ['yu', 'ю'], ['ju', 'ю'], ['ya', 'я'], ['ja', 'я'], ['yo', 'ё'], ['jo', 'ё'], ['ye', 'е'], ['gh', 'г'], ['ph', 'ф'], ['ck', 'к']];
const ONE = { a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'ы', z: 'з', 'ü': 'ү', 'ö': 'ө', 'ñ': 'ң' };
const SMALL = new Set(['уулу', 'кызы', 'улы']);

function word(w) {
  const s = w.toLowerCase();
  let out = '';
  for (let i = 0; i < s.length;) {
    const multi = MULTI.find(([k]) => s.startsWith(k, i));
    if (multi) { out += multi[1]; i += multi[0].length; continue; }
    const ch = s[i], prev = s[i - 1], next = s[i + 1];
    const vPrev = prev !== undefined && VOW.includes(prev), vNext = next !== undefined && VOW.includes(next);
    if (ch === 'y') out += i === 0 || vPrev ? 'й' : 'ы';                       // Yusup — й; Kydyr — ы; Nurbey — й
    else if (ch === 'i' && next === 'a' && i + 2 === s.length) { out += 'ия'; i += 2; continue; } // Maria → Мария
    else if (ch === 'i' && vPrev && !vNext) out += 'й';                         // Aibek → Айбек, Tsoi → Цой
    else if (ch === 'e' && i === 0) out += 'э';                                 // Erlan → Эрлан
    else out += ONE[ch] ?? ch;
    i++;
  }
  return out;
}

// Предложение русского написания: латинские двойники в русском слове — по раскладке, иначе — по звучанию
export function toRussian(name) {
  const fixed = fixTwins(String(name ?? '').replace(/\s+/g, ' ').trim());
  if (!LAT.test(fixed)) return capitalize(fixed).replace(/(^|\s)(Уулу|Кызы|Улы)(?=\s|$)/g, (m, sp, x) => sp + x.toLowerCase());
  return fixed.split(' ').map((w) => {
    const ru = w.split('-').map(word).join('-');
    return SMALL.has(ru) ? ru : ru.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('-');
  }).join(' ');
}

const hasLatin = (s) => LAT.test(String(s || ''));
const inList = (ids) => ids.map(() => '?').join(', ');

async function scope(db, groupId) {
  const g = await groups.get(groupId); // 404, если группы нет
  const meetings = (await db.all('SELECT id FROM class_meetings WHERE group_id = ?', [g.id])).map((x) => x.id);
  const rooms = (await db.all('SELECT code FROM live_rooms WHERE group_id = ?', [g.id])).map((x) => x.code);
  return { g, meetings, rooms };
}

// Кто в группе записан латиницей: kind — student (список группы), guest (гость урока), name (вписал фамилию и имя сам)
export async function list(groupId) {
  const db = await getDb();
  const { g, meetings } = await scope(db, groupId);
  const out = [];
  for (const s of g.students) if (hasLatin(s.fullName)) out.push({ kind: 'student', id: s.id, name: s.fullName, suggest: toRussian(s.fullName), where: 'список группы' });
  for (const x of await db.all('SELECT id, name FROM lesson_guests WHERE group_id = ? AND student_id IS NULL', [g.id]))
    if (hasLatin(x.name)) out.push({ kind: 'guest', id: x.id, name: x.name, suggest: toRussian(x.name), where: 'гость урока' });
  // вписавшие сами: посещаемость занятий группы и тесты урока по ссылке группы (не ученики из списка и не гости)
  const free = new Map();
  if (meetings.length) for (const r of await db.all(`SELECT name_key, full_name FROM attendance WHERE meeting_id IN (${inList(meetings)}) AND student_id IS NULL AND guest_id IS NULL`, meetings))
    if (hasLatin(r.full_name)) { const f = free.get(r.name_key) || { name: r.full_name, where: new Set() }; f.where.add('посещаемость'); free.set(r.name_key, f); }
  for (const r of await db.all('SELECT name_key, full_name FROM quiz_attempts WHERE group_id = ? AND student_id IS NULL', [g.id]))
    if (hasLatin(r.full_name)) { const f = free.get(r.name_key) || { name: r.full_name, where: new Set() }; f.where.add('тесты урока'); free.set(r.name_key, f); }
  for (const [key, f] of free) out.push({ kind: 'name', id: key, name: f.name, suggest: toRussian(f.name), where: [...f.where].join(', ') });
  return out;
}

// Исправить одно имя на русское — везде, где оно лежит у этой группы
export async function fix(groupId, { kind, id, name } = {}) {
  const problem = nameProblem(name);
  if (problem) throw new HttpError(400, problem, { field: 'name' });
  const n = capitalize(name).replace(/(\s)(Уулу|Кызы|Улы)(?=\s|$)/g, (m, sp, x) => sp + x.toLowerCase());
  const db = await getDb();
  const { g, meetings, rooms } = await scope(db, groupId);
  if (kind === 'student') {
    if (!g.students.some((s) => s.id === id)) throw new HttpError(404, 'Ученика нет в группе');
    const [lastName, firstName, ...rest] = n.split(' ');
    await groups.updateStudent(id, { lastName, firstName, middleName: rest.join(' ') });
  } else if (kind === 'guest') {
    const x = await db.get('SELECT id FROM lesson_guests WHERE id = ? AND group_id = ?', [String(id || ''), g.id]);
    if (!x) throw new HttpError(404, 'Гость не найден');
    await db.run('UPDATE lesson_guests SET name = ? WHERE id = ?', [n, x.id]);
    await db.run('UPDATE attendance SET full_name = ? WHERE guest_id = ?', [n, x.id]);
  } else if (kind === 'name') {
    const old = String(id || ''), key = nameKey(n);
    if (!old) throw new HttpError(400, 'Не указано, какое имя исправить');
    // строка занятия с тем же новым именем уже есть (человек писал то так, то так) — ключ не меняем, только написание
    const swap = (table, col, ids, extra = '') => (ids.length ? db.run(`UPDATE ${table} SET full_name = ?, name_key = ? WHERE ${col} IN (${inList(ids)}) AND name_key = ? ${extra}
      AND NOT EXISTS (SELECT 1 FROM ${table} b WHERE b.${col} = ${table}.${col} AND b.name_key = ?)`, [n, key, ...ids, old, key]) : null);
    await swap('attendance', 'meeting_id', meetings, 'AND student_id IS NULL AND guest_id IS NULL');
    if (meetings.length) await db.run(`UPDATE attendance SET full_name = ? WHERE meeting_id IN (${inList(meetings)}) AND name_key = ? AND student_id IS NULL AND guest_id IS NULL`, [n, ...meetings, old]);
    await swap('attendance_excuses', 'room_code', rooms, 'AND student_id IS NULL');
    if (meetings.length) await db.run(`UPDATE lesson_questions SET full_name = ?, name_key = ? WHERE meeting_id IN (${inList(meetings)}) AND name_key = ? AND student_id IS NULL`, [n, key, ...meetings, old]);
    await db.run('UPDATE quiz_attempts SET full_name = ?, name_key = ? WHERE group_id = ? AND name_key = ? AND student_id IS NULL', [n, key, g.id, old]);
  } else throw new HttpError(400, 'Неизвестно, что исправлять');
  groups.forgetGroup(g.id);
  return { ok: true, name: n };
}
