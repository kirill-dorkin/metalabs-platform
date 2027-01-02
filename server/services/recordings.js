// Запись урока группы (22.11, docs/TZ.md 3.5): единственное, что преподаватель вводит после урока, — ссылка YouTube.
// Части (запись оборвалась — «+ Продолжение»), «записи нет» (part = 0), запись этого же урока у другой группы — копией
// (у той заменят — у нас остаётся выбранная). Видео в платформу не загружаем — только id YouTube (доступ по ссылке).
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { canon } from '../../engine/lessons.js';
import { followAlias } from './live.js';
import { IDLE_MS } from './attendance.js';
import * as groups from './groups.js';

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);
const bad = () => new HttpError(400, 'Нужна ссылка на видео YouTube, например youtube.com/watch?v=…', { field: 'url' });
const urlOf = (id) => 'https://www.youtube.com/watch?v=' + id;

// ссылка от преподавателя — граница доверия: только видео YouTube, храним 11 символов id
export function videoId(raw) {
  let s = String(raw || '').trim();
  if (!s) throw bad();
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let u;
  try { u = new URL(s); } catch { throw bad(); }
  if (!HOSTS.has(u.hostname.toLowerCase())) throw bad();
  const path = u.pathname.split('/').filter(Boolean);
  const id = u.hostname === 'youtu.be' ? path[0] : path[0] === 'watch' ? u.searchParams.get('v') : path[0] === 'live' ? path[1] : null;
  if (!id || !ID_RE.test(id)) throw bad();
  return id;
}

const rowsOf = async (db, groupId, lessonId) => db.all('SELECT part, kind, video_id, from_group FROM lesson_recordings WHERE group_id = ? AND lesson_id = ? ORDER BY part', [groupId, lessonId]);

// → { kind: 'video' | 'none' | null, parts: [{ part, videoId, url, fromGroup }] }
export async function list(groupId, lessonId) {
  const rows = await rowsOf(await getDb(), String(groupId), canon(lessonId));
  const parts = rows.filter((r) => r.kind === 'video').map((r) => ({ part: Number(r.part), videoId: r.video_id, url: urlOf(r.video_id), fromGroup: r.from_group || null }));
  return { kind: parts.length ? 'video' : rows.some((r) => r.kind === 'none') ? 'none' : null, parts };
}

// запись для показа (27.12): своей нет, а группа учится вместе с другой — запись общего урока добавлена у той
export async function shown(groupId, lessonId) {
  const r = await list(groupId, lessonId);
  const mate = r.kind === 'video' ? null : (await groups.find(groupId, { cached: true }).catch(() => null))?.jointWith;
  const m = mate ? await list(mate, lessonId) : null;
  return m?.kind ? m : r; // «записи нет» у одной не прячет видео, добавленное у другой (27.12)
}

// ссылки частей для ученика: у нынешней группы записи нет, а урок он прошёл в прежней (was) — её запись (02.01: после перевода пропадали)
export async function ofStudent(groupId, was, lessonId) {
  const r = await shown(groupId, lessonId);
  return (r.kind === 'video' || !was ? r : await shown(was, lessonId)).parts.map((p) => p.url);
}

async function put(db, groupId, lessonId, part, kind, vid, from) {
  await db.run(`INSERT INTO lesson_recordings (id, group_id, lesson_id, part, kind, video_id, from_group, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (group_id, lesson_id, part) DO UPDATE SET kind = EXCLUDED.kind, video_id = EXCLUDED.video_id, from_group = EXCLUDED.from_group, created_at = EXCLUDED.created_at`,
  [crypto.randomBytes(9).toString('base64url'), groupId, lessonId, part, kind, vid, from, Date.now()]);
}
// «записи нет» снимается, когда запись всё же появилась (служебная отметка, не данные учеников)
const clearNone = (db, groupId, lessonId) => db.run('DELETE FROM lesson_recordings WHERE group_id = ? AND lesson_id = ? AND part = 0', [groupId, lessonId]);

export async function setPart(groupId, lessonId, part, url) {
  const g = await groups.get(groupId), id = canon(lessonId), n = Number(part), vid = videoId(url);
  const db = await getDb();
  const max = (await rowsOf(db, g.id, id)).filter((r) => r.kind === 'video').reduce((m, r) => Math.max(m, Number(r.part)), 0);
  if (!Number.isInteger(n) || n < 1 || n > max + 1) throw new HttpError(400, 'Часть записи — следующая по порядку', { field: 'part' });
  await clearNone(db, g.id, id);
  await put(db, g.id, id, n, 'video', vid, null);
  return list(g.id, id);
}

export async function markNone(groupId, lessonId) {
  const g = await groups.get(groupId), id = canon(lessonId), db = await getDb();
  if ((await list(g.id, id)).kind === 'video') throw new HttpError(409, 'У урока уже есть запись');
  await put(db, g.id, id, 0, 'none', null, null);
  return list(g.id, id);
}

// запись этого же урока у другой группы — копией частей
export async function borrow(groupId, lessonId, fromGroupId) {
  const g = await groups.get(groupId), id = canon(lessonId);
  if (String(fromGroupId) === g.id) throw new HttpError(400, 'Выберите другую группу', { field: 'from' });
  const src = await list((await groups.get(fromGroupId)).id, id);
  if (!src.parts.length) throw new HttpError(404, 'У этой группы нет записи урока');
  if ((await list(g.id, id)).kind === 'video') throw new HttpError(409, 'У урока уже есть запись');
  const db = await getDb();
  await clearNone(db, g.id, id);
  for (const p of src.parts) await put(db, g.id, id, p.part, 'video', p.videoId, String(fromGroupId));
  return list(g.id, id);
}

// у каких других групп есть запись этого урока (для «Взять запись 16 группы»)
export async function others(lessonId, exceptGroupId) {
  const id = canon(lessonId);
  const rows = await (await getDb()).all("SELECT DISTINCT group_id FROM lesson_recordings WHERE lesson_id = ? AND kind = 'video' AND group_id <> ?", [id, String(exceptGroupId)]);
  const out = [];
  for (const r of rows) {
    try { const g = await groups.get(r.group_id); out.push({ groupId: g.id, title: g.title, parts: (await list(g.id, id)).parts.length }); } catch { /* группы нет — пропускаем */ }
  }
  return out;
}

// уроки, проведённые за 2 дня (занятие от 15 минут), без записи и без «записи нет» — для дела «Добавьте запись урока»
export async function missing(groupId, now = Date.now()) {
  const db = await getDb();
  const ms = await db.all('SELECT lesson_id, started_at, ended_at, last_teacher_at FROM class_meetings WHERE (group_id = ? OR joint_group = ?) AND started_at >= ?', [String(groupId), String(groupId), now - 2 * 86_400_000]);
  // занятие закончилось: «Завершить» нажали или пульт молчит дольше IDLE_MS; идущий урок — ещё рано просить запись
  const over = (m) => m.ended_at || now - Number(m.last_teacher_at) > IDLE_MS;
  const held = [...new Set(ms.filter((m) => over(m) && Number(m.ended_at || m.last_teacher_at) - Number(m.started_at) >= 15 * 60_000).map((m) => canon(m.lesson_id)))];
  const out = [];
  for (const id of held) if ((await shown(groupId, id)).kind === null) out.push(id);
  return out;
}

// ученику по ссылке урока группы: запись этого урока (ссылка влитой группы — запись продолжающей)
export async function forRoom(code) {
  const db = await getDb();
  let row = await db.get('SELECT code, lesson_id, group_id, alias_of FROM live_rooms WHERE code = ?', [String(code || '')]);
  if (!row) throw new HttpError(404, 'Ссылка не найдена');
  row = await followAlias(db, row, 'code, lesson_id, group_id, alias_of');
  if (!row.group_id) return { kind: null, parts: [] };
  const r = await shown(row.group_id, row.lesson_id);
  return { kind: r.kind, parts: r.parts.map(({ part, url, videoId }) => ({ part, url, videoId })) };
}

// записи всех уроков группы одним запросом: { урок: 'video' | 'none' } — для «Уроков» группы
export async function byGroup(groupId) {
  const mate = (await groups.find(String(groupId), { cached: true }).catch(() => null))?.jointWith || '';
  const rows = await (await getDb()).all('SELECT lesson_id, kind FROM lesson_recordings WHERE group_id IN (?, ?)', [String(groupId), mate]);
  const out = {};
  for (const r of rows) if (r.kind === 'video' || !out[r.lesson_id]) out[r.lesson_id] = r.kind;
  return out;
}
