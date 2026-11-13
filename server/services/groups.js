// Группы: название и список учеников. К группе привязаны ссылка урока (live_rooms.group_id),
// попытки тестов уроков, пришедшие по этой ссылке (quiz_attempts.group_id), и итоговые тестирования (exam_sessions.group_id).
// Удаления нет — только архив: результаты учеников не теряются.
// Старые попытки (до групп, без group_id) относятся к группе по совпадению фамилии и имени со списком.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { capitalize, nameKey } from './lesson.js';

const MAX_STUDENTS = 80;

// «иванова айпери бакытовна» → «Иванова Айпери Бакытовна»; без повторов (сравнение по фамилии и имени)
export function parseRoster(input) {
  const lines = Array.isArray(input) ? input : String(input || '').split(/\r?\n/);
  const out = [], seen = new Set(), bad = [];
  for (const raw of lines) {
    const name = capitalize(raw);
    if (!name) continue;
    if (name.split(' ').length < 2) { bad.push(name); continue; }
    const k = nameKey(name);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(name);
  }
  if (bad.length) throw new HttpError(400, `Нужны фамилия и имя: ${bad.slice(0, 3).join(', ')}`, { field: 'roster' });
  if (out.length > MAX_STUDENTS) throw new HttpError(400, `В группе не больше ${MAX_STUDENTS} учеников`, { field: 'roster' });
  return out;
}

const cleanTitle = (t) => {
  const s = String(t ?? '').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 60) throw new HttpError(400, 'Название группы — от 2 до 60 символов', { field: 'title' });
  return s;
};

const view = (r) => {
  const roster = JSON.parse(r.roster);
  return { id: r.id, title: r.title, roster, count: roster.length, createdAt: Number(r.created_at), archived: !!Number(r.archived) };
};

export async function list({ archived = false } = {}) {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM study_groups ORDER BY title');
  return rows.map(view).filter((g) => archived || !g.archived).sort((a, b) => a.title.localeCompare(b.title, 'ru', { numeric: true }));
}

export async function find(id) {
  if (!id) return null;
  const db = await getDb();
  const r = await db.get('SELECT * FROM study_groups WHERE id = ?', [String(id)]);
  return r ? view(r) : null;
}

export async function get(id) {
  const g = await find(id);
  if (!g) throw new HttpError(404, 'Группа не найдена');
  return g;
}

export async function create({ title, roster }) {
  const db = await getDb();
  const t = cleanTitle(title);
  const list = parseRoster(roster);
  if (await db.get('SELECT id FROM study_groups WHERE LOWER(title) = LOWER(?) AND archived = 0', [t])) throw new HttpError(409, 'Группа с таким названием уже есть', { field: 'title' });
  const row = { id: crypto.randomBytes(6).toString('base64url'), title: t, roster: JSON.stringify(list), created_at: Date.now(), archived: 0 };
  await db.run('INSERT INTO study_groups (id, title, roster, created_at, archived) VALUES (?, ?, ?, ?, ?)', [row.id, row.title, row.roster, row.created_at, 0]);
  return view(row);
}

export async function update(id, { title, roster, archived }) {
  const g = await get(id);
  const db = await getDb();
  const t = title === undefined ? g.title : cleanTitle(title);
  const r = roster === undefined ? g.roster : parseRoster(roster);
  const a = archived === undefined ? g.archived : !!archived;
  await db.run('UPDATE study_groups SET title = ?, roster = ?, archived = ? WHERE id = ?', [t, JSON.stringify(r), a ? 1 : 0, g.id]);
  return get(g.id);
}

// Принадлежит ли попытка группе: помечена этой группой — или без группы (старая), но фамилия и имя есть в списке
export function matcher(group) {
  if (!group) return () => true;
  const keys = new Set(group.roster.map(nameKey));
  return (groupId, key) => groupId === group.id || (!groupId && keys.has(nameKey(key)));
}

// Список для ученика (выбрать себя): фамилия и имя без отчества
export const shortNames = (group) => group.roster.map((n) => n.split(' ').slice(0, 2).join(' '));
