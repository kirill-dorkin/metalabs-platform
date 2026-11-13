// Группы и ученики. Ученик — запись: фамилия, имя, отчество, формат обучения (очно / онлайн), группа.
// К ученику привязаны его попытки тестов уроков (quiz_attempts.student_id), итоговых (exam_attempts.student_id)
// и посещаемость (attendance.student_id). К группе — ссылки уроков, занятия и итоговые тестирования.
// Удаления нет — только архив: результаты учеников не теряются.
// Старые записи без student_id относятся к ученику по совпадению фамилии и имени.
// study_groups.roster — ФИО действующих учеников (для итоговых тестов и совместимости), пишется отсюда же.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { capitalize, nameKey } from './lesson.js';

const MAX_STUDENTS = 80;
export const MODES = { class: 'очно', online: 'онлайн' };
const uid = () => crypto.randomBytes(6).toString('base64url');

// «иванова айпери бакытовна» → { lastName: 'Иванова', firstName: 'Айпери', middleName: 'Бакытовна' }
export function parseName(raw) {
  const words = capitalize(raw).split(' ').filter(Boolean);
  if (words.length < 2) return null;
  const [lastName, firstName, ...rest] = words;
  return { lastName, firstName, middleName: rest.join(' ') || '' };
}
const fullOf = (p) => [p.lastName, p.firstName, p.middleName].filter(Boolean).join(' ');

// Строки списка → ученики; ошибки — с номерами строк
export function parseList(input) {
  const lines = Array.isArray(input) ? input : String(input || '').split(/\r?\n/);
  const out = [], seen = new Set(), bad = [];
  lines.forEach((raw, i) => {
    if (!String(raw).trim()) return;
    const p = parseName(raw);
    if (!p) { bad.push(`строка ${i + 1}: «${String(raw).trim()}» — нужны фамилия и имя`); return; }
    const k = nameKey(fullOf(p));
    if (seen.has(k)) return;
    seen.add(k);
    out.push(p);
  });
  if (bad.length) throw new HttpError(400, 'Проверьте список: ' + bad.slice(0, 3).join('; '), { field: 'students' });
  return out;
}
// для совместимости (итоговые тесты, старые вызовы): список ФИО строками
export const parseRoster = (input) => parseList(input).map(fullOf);

const cleanTitle = (t) => {
  const s = String(t ?? '').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 60) throw new HttpError(400, 'Название группы — от 2 до 60 символов', { field: 'title' });
  return s;
};

const studentView = (r) => ({
  id: r.id, groupId: r.group_id, lastName: r.last_name, firstName: r.first_name, middleName: r.middle_name || '',
  fullName: r.full_name, key: r.name_key, mode: r.study_mode === 'online' ? 'online' : 'class', archived: !!Number(r.archived),
});
const byName = (a, b) => a.fullName.localeCompare(b.fullName, 'ru');

// Группа, созданная до учеников-записей: её список строками становится учениками (один раз)
async function ensureStudents(db, row) {
  const roster = JSON.parse(row.roster || '[]');
  if (!roster.length) return;
  const any = await db.get('SELECT id FROM students WHERE group_id = ?', [row.id]);
  if (any) return;
  for (const name of roster) { const p = parseName(name); if (p) await insertStudent(db, row.id, p, 'class'); }
}

async function insertStudent(db, groupId, p, mode) {
  const full = fullOf(p);
  await db.run(`INSERT INTO students (id, group_id, last_name, first_name, middle_name, full_name, name_key, study_mode, archived, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`, [uid(), groupId, p.lastName, p.firstName, p.middleName || null, full, nameKey(full), mode === 'online' ? 'online' : 'class', Date.now()]);
}

// ФИО действующих учеников — в study_groups.roster (итоговые тесты сверяют по нему «кто не сдавал»)
async function syncRosterColumn(db, groupId) {
  const rows = await db.all('SELECT full_name FROM students WHERE group_id = ? AND archived = 0 ORDER BY full_name', [groupId]);
  await db.run('UPDATE study_groups SET roster = ? WHERE id = ?', [JSON.stringify(rows.map((r) => r.full_name)), groupId]);
}

async function view(db, row, { withArchived = false } = {}) {
  await ensureStudents(db, row);
  const all = (await db.all('SELECT * FROM students WHERE group_id = ?', [row.id])).map(studentView).sort(byName);
  const students = all.filter((s) => !s.archived);
  return {
    id: row.id, title: row.title, createdAt: Number(row.created_at), archived: !!Number(row.archived),
    students, count: students.length, roster: students.map((s) => s.fullName),
    ...(withArchived ? { archivedStudents: all.filter((s) => s.archived) } : {}),
  };
}

export async function list({ archived = false } = {}) {
  const db = await getDb();
  const rows = (await db.all('SELECT * FROM study_groups')).filter((r) => archived || !Number(r.archived));
  const out = [];
  for (const r of rows) out.push(await view(db, r));
  return out.sort((a, b) => a.title.localeCompare(b.title, 'ru', { numeric: true }));
}

export async function find(id, opts) {
  if (!id) return null;
  const db = await getDb();
  const r = await db.get('SELECT * FROM study_groups WHERE id = ?', [String(id)]);
  return r ? view(db, r, opts) : null;
}

export async function get(id, opts) {
  const g = await find(id, opts);
  if (!g) throw new HttpError(404, 'Группа не найдена');
  return g;
}

// students (или roster — по-старому) — список строками «Фамилия Имя Отчество»; mode — формат для всех добавленных
export async function create({ title, students, roster, mode = 'class' }) {
  const db = await getDb();
  const t = cleanTitle(title);
  const list = parseList(students ?? roster);
  if (await db.get('SELECT id FROM study_groups WHERE LOWER(title) = LOWER(?) AND archived = 0', [t])) throw new HttpError(409, 'Группа с таким названием уже есть', { field: 'title' });
  const id = uid();
  await db.run('INSERT INTO study_groups (id, title, roster, created_at, archived) VALUES (?, ?, ?, ?, 0)', [id, t, '[]', Date.now()]);
  for (const p of list) await insertStudent(db, id, p, mode);
  await syncRosterColumn(db, id);
  return get(id);
}

// title, archived — группа; roster — весь список строками (кого нет в нём — в архив, новых — добавить, формат сохраняется)
export async function update(id, { title, roster, archived }) {
  const g = await get(id);
  const db = await getDb();
  const t = title === undefined ? g.title : cleanTitle(title);
  const a = archived === undefined ? g.archived : !!archived;
  const list = roster === undefined ? null : parseList(roster);
  if (list && list.length > MAX_STUDENTS) throw new HttpError(400, `В группе не больше ${MAX_STUDENTS} учеников`, { field: 'students' });
  await db.run('UPDATE study_groups SET title = ?, archived = ? WHERE id = ?', [t, a ? 1 : 0, g.id]);
  if (list) {
    const keep = new Set(list.map((p) => nameKey(fullOf(p))));
    const all = await db.all('SELECT * FROM students WHERE group_id = ?', [g.id]);
    for (const s of all) await db.run('UPDATE students SET archived = ? WHERE id = ?', [keep.has(s.name_key) ? 0 : 1, s.id]);
    const have = new Set(all.map((s) => s.name_key));
    for (const p of list) if (!have.has(nameKey(fullOf(p)))) await insertStudent(db, g.id, p, 'class');
    await syncRosterColumn(db, g.id);
  }
  return get(g.id);
}

// Добавить учеников (вставкой списка); уже есть в группе (в т. ч. в архиве) — вернуть из архива
export async function addStudents(groupId, { students, mode = 'class' }) {
  const g = await get(groupId);
  const db = await getDb();
  const list = parseList(students);
  if (!list.length) throw new HttpError(400, 'Впишите хотя бы одного ученика: Фамилия Имя Отчество', { field: 'students' });
  if (g.count + list.length > MAX_STUDENTS) throw new HttpError(400, `В группе не больше ${MAX_STUDENTS} учеников`, { field: 'students' });
  for (const p of list) {
    const had = await db.get('SELECT id FROM students WHERE group_id = ? AND name_key = ?', [g.id, nameKey(fullOf(p))]);
    if (had) await db.run('UPDATE students SET archived = 0 WHERE id = ?', [had.id]);
    else await insertStudent(db, g.id, p, mode);
  }
  await syncRosterColumn(db, g.id);
  return get(g.id);
}

// Ученик: ФИО, формат обучения, архив (убрать из группы — результаты остаются)
export async function updateStudent(studentId, { lastName, firstName, middleName, mode, archived }) {
  const db = await getDb();
  const r = await db.get('SELECT * FROM students WHERE id = ?', [String(studentId)]);
  if (!r) throw new HttpError(404, 'Ученик не найден');
  const p = {
    lastName: lastName === undefined ? r.last_name : capitalize(lastName),
    firstName: firstName === undefined ? r.first_name : capitalize(firstName),
    middleName: middleName === undefined ? r.middle_name || '' : capitalize(middleName),
  };
  if (!p.lastName || !p.firstName) throw new HttpError(400, 'Нужны фамилия и имя', { field: !p.lastName ? 'lastName' : 'firstName' });
  const full = fullOf(p);
  const clash = await db.get('SELECT id FROM students WHERE group_id = ? AND name_key = ? AND id <> ?', [r.group_id, nameKey(full), r.id]);
  if (clash) throw new HttpError(409, 'В группе уже есть ученик с такими фамилией и именем', { field: 'lastName' });
  const m = mode === undefined ? r.study_mode : mode === 'online' ? 'online' : 'class';
  const a = archived === undefined ? Number(r.archived) : archived ? 1 : 0;
  await db.run('UPDATE students SET last_name = ?, first_name = ?, middle_name = ?, full_name = ?, name_key = ?, study_mode = ?, archived = ? WHERE id = ?',
    [p.lastName, p.firstName, p.middleName || null, full, nameKey(full), m, a, r.id]);
  await syncRosterColumn(db, r.group_id);
  return studentView(await db.get('SELECT * FROM students WHERE id = ?', [r.id]));
}

// Ученик группы по id (из выбора «кто вы?») или по фамилии и имени (старые записи)
export function studentFor(group, studentId, key) {
  if (!group) return null;
  if (studentId) { const s = group.students.find((x) => x.id === studentId); if (s) return s; }
  if (key) { const k = nameKey(key); return group.students.find((x) => x.key === k) || null; }
  return null;
}

// Относится ли запись (попытка, отметка) к группе: ученик группы, помечена группой, или старая — по фамилии и имени
export function matcher(group) {
  if (!group) return () => true;
  const ids = new Set(group.students.map((s) => s.id));
  const keys = new Set(group.students.map((s) => s.key));
  return (groupId, key, studentId) => (studentId && ids.has(studentId)) || groupId === group.id || (!groupId && keys.has(nameKey(key)));
}

// Для ученика (выбрать себя): ФИО полностью
export const pickList = (group) => group.students.map((s) => ({ id: s.id, name: s.fullName }));
