// Работы ученика в LMS (22.12, SPEC.md §7.35; Кирилл: «тестирование обязательным и будет открывать доступ к дз… дз сразу прикреплялось
// архивом и можно было так же архивом на проверку закинуть или файлами… Самостоятельное делают в классе и должны сдать в lms»).
//   тест урока — обязательный: домашнее задание открывается, когда в тесте все ответы верные (пересдавать можно сколько угодно);
//   домашнее задание — архив со стартовыми файлами отдаёт только сервер и только после теста (в dist/ его нет, scripts/build-site.mjs);
//   сдача самостоятельного (part joint) и домашнего — архив .zip (файлы страница кабинета сама складывает в архив);
//   проверка — учитель или саппорт группы: оценка 2–5 и комментарий; самостоятельное с автопроверкой оценивается само по шагам.
// Каждая сдача — новая строка (work_submissions), действует последняя; оценка остаётся у той сдачи, которую проверили.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { readZip } from '../zip.js';
import { canon, idsOf, loadBank } from '../../engine/lessons.js';
import * as groups from './groups.js';
import * as practice from './practice.js';
import { TZ } from './attendance.js';
import { program, lessonName } from './program.js';

const COURSE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'course');
export const WORK_PARTS = ['joint', 'homework'];
export const PART_NAME = { joint: 'Самостоятельное задание', homework: 'Домашнее задание' };
export const MAX_BYTES = 3 * 1024 * 1024; // запрос на Vercel — до 4,5 МБ; работа ученика — код и пара картинок
export const GRADES = [2, 3, 4, 5];
const COMMENT_MAX = 1000;
const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
// с какого дня работы сдаются в LMS (выкладка 22.12): уроки раньше — без долга по самостоятельному и домашнему, иначе у всех сразу
// «не сдано ДЗ» за уроки, когда сдавать было некуда. Тесты меняют его на своё время (setWorkSince)
export let WORK_SINCE = Date.UTC(2026, 11, 22, 0, 0) - 6 * 3600_000; // 22.12.2026, полночь по Бишкеку
export const setWorkSince = (t) => { WORK_SINCE = t; };
const LESSON_RE = /^[a-z]+\/\d{2}$/;

// Что задано на уроке: course/<урок>/meta.js (window.LESSON = {…, materials: { joint, solo, homework }}). Урока без папки (собран движком) — пусто
const META = new Map();
export function partsOf(lessonId) {
  const id = canon(lessonId);
  if (!LESSON_RE.test(id)) return {};
  if (!META.has(id)) {
    let m = {};
    try { m = JSON.parse(fs.readFileSync(path.join(COURSE, id, 'meta.js'), 'utf8').replace(/^\s*window\.LESSON\s*=\s*/, '').replace(/;\s*$/, '')).materials || {}; } catch { m = {}; }
    // домашнее задание — только если архив на месте (его отдаёт сервер)
    if (m.homework && !fs.existsSync(path.join(COURSE, id, 'materials', 'homework.zip'))) delete m.homework;
    META.set(id, m);
  }
  return META.get(id);
}
export const hasTest = (lessonId) => !!loadBank().byId[canon(lessonId)];

// Файл домашнего задания: homework.zip или файл из папки materials/homework (для «Практики в браузере» и «ТЗ онлайн»). Чужие пути — нет
export function homeworkFile(lessonId, file) {
  const id = canon(lessonId);
  if (!LESSON_RE.test(id) || !partsOf(id).homework) throw new HttpError(404, 'У этого урока нет домашнего задания');
  const rel = String(file || '');
  const dir = path.join(COURSE, id, 'materials');
  const abs = rel === 'homework.zip' ? path.join(dir, 'homework.zip') : path.join(dir, 'homework', rel);
  if (rel !== 'homework.zip' && (!abs.startsWith(path.join(dir, 'homework') + path.sep) || rel.split('/').some((x) => !x || x === '..' || x.startsWith('.')))) throw new HttpError(404, 'Файл не найден');
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) throw new HttpError(404, 'Файл не найден');
  return abs;
}

// ───────── ученик по ссылке кабинета
async function studentByToken(token) {
  if (!TOKEN_RE.test(String(token || ''))) throw new HttpError(404, 'Ссылка не найдена');
  const r = await (await getDb()).get('SELECT id, group_id, archived FROM students WHERE report_token = ?', [String(token)]);
  if (!r) throw new HttpError(404, 'Ссылка не найдена — попросите у преподавателя новую');
  const group = await groups.get(r.group_id, { withArchived: true });
  const st = [...group.students, ...(group.archivedStudents || [])].find((x) => x.id === r.id);
  return { st, group };
}

// Тесты уроков у ученика: первая и лучшая попытка, сколько раз, все ли ответы верные. Попытки — его (по ученику) или старые по фамилии
// и имени в его группе: так же, как в журнале (groups.matcher). lessonId — только этот урок; без него — все уроки → { урок: состояние }
export async function testsOf(st, group, lessonId = null) {
  const ids = lessonId ? idsOf(canon(lessonId)) : null;
  const rows = (await (await getDb()).all(`SELECT lesson_id, percent, created_at, group_id, name_key, student_id, result FROM quiz_attempts
    WHERE status = 'done' AND lesson_id NOT LIKE 'review/%'${ids ? ` AND lesson_id IN (${ids.map(() => '?').join(', ')})` : ''} AND (student_id = ? OR (student_id IS NULL AND name_key = ?)) ORDER BY created_at`,
  [...(ids || []), st.id, st.key])).filter((r) => r.student_id === st.id || groups.matcher(group)(r.group_id, r.name_key, null));
  const out = {};
  for (const r of rows) {
    const id = canon(r.lesson_id), p = Number(r.percent) || 0;
    const x = out[id] || (out[id] = { has: true, ok: false, best: 0, first: p, firstAt: Number(r.created_at), tries: 0, wrong: [] });
    x.best = Math.max(x.best, p); x.ok = x.best >= 100; x.tries++;
    // ошибки последней попытки — по навыкам (рекомендации: что повторить)
    try { x.wrong = JSON.parse(r.result || '{}').items.filter((i) => !i.correct).map((i) => i.skill).filter(Boolean); } catch { x.wrong = []; }
  }
  return out;
}
// Тест одного урока. Урок без теста ничего не закрывает
export async function testOf(st, group, lessonId) {
  const id = canon(lessonId);
  if (!hasTest(id)) return { has: false, ok: true, best: null, first: null, tries: 0, wrong: [] };
  return (await testsOf(st, group, id))[id] || { has: true, ok: false, best: null, first: null, tries: 0, wrong: [] };
}

// ───────── сдачи
const view = (r) => (r ? {
  id: r.id, at: Number(r.created_at), files: JSON.parse(r.files || '[]').length, size: Number(r.size), status: r.status,
  grade: r.grade === null || r.grade === undefined ? null : Number(r.grade), comment: r.comment || '', by: r.graded_by || null, byRole: r.graded_role || null,
  gradedAt: r.graded_at ? Number(r.graded_at) : null, auto: r.auto ? JSON.parse(r.auto) : null,
} : null);
const COLS = 'id, student_id, group_id, lesson_id, part, files, size, hash, auto, status, grade, comment, graded_by, graded_role, graded_at, created_at';

// все сдачи учеников (без самих архивов), по времени
async function rowsOf(studentIds, lessonId = null) {
  if (!studentIds.length) return [];
  const ids = lessonId ? idsOf(canon(lessonId)) : null;
  return (await getDb()).all(`SELECT ${COLS} FROM work_submissions WHERE student_id IN (${studentIds.map(() => '?').join(', ')})${ids ? ` AND lesson_id IN (${ids.map(() => '?').join(', ')})` : ''} ORDER BY created_at, id`,
    ids ? [...studentIds, ...ids] : studentIds);
}
// сдачи → { 'ученик|урок|часть': { current: последняя, mark: последняя проверенная, count } }
export function byKey(rows) {
  const out = {};
  for (const r of rows) {
    const k = r.student_id + '|' + canon(r.lesson_id) + '|' + r.part;
    const x = out[k] || (out[k] = { current: null, mark: null, count: 0 });
    x.current = r; x.count++;
    if (r.status === 'graded') x.mark = r;
  }
  return out;
}
// одна часть урока для ученика: что сдано сейчас, оценка (может быть у прошлой сдачи, пока новую не проверили)
export const partState = (x) => (x ? { current: view(x.current), mark: view(x.mark), count: x.count } : { current: null, mark: null, count: 0 });

// Работы ученика по уроку: тест, самостоятельное, домашнее (закрыто, пока тест не на все верно)
export async function lessonWork(token, lessonId) {
  const { st, group } = await studentByToken(token);
  const id = canon(lessonId);
  const parts = partsOf(id), test = await testOf(st, group, id);
  const got = byKey(await rowsOf([st.id], id));
  const one = (part) => (parts[part] ? { title: parts[part].title || PART_NAME[part], ...partState(got[`${st.id}|${id}|${part}`]) } : null);
  return {
    lessonId: id, name: lessonName(id), who: st.fullName, // who — «Это вы» на странице теста из кабинета (web/quiz/join.js)
    test: { has: test.has, ok: test.ok, best: test.best, first: test.first, tries: test.tries },
    joint: one('joint'),
    homework: parts.homework ? { ...one('homework'), locked: !test.ok } : null,
    // дополнительное задание (бывшее «сами») в презентации больше не показывается: оно здесь, по желанию, без оценки
    solo: parts.solo ? { title: parts.solo.title } : null,
  };
}

// «Отправить файлы»: браузер отдаёт имена без папок (src/main.ts → main.ts, img/latte.svg → latte.svg), и верная работа теряла шаги.
// Файлы без единой папки раскладываем для автопроверки: по списку файлов задания и по ссылкам в самом коде. Архив остаётся как прислан
export function placeFiles(files, want = []) {
  if (Object.keys(files).some((f) => f.includes('/'))) return files;
  const out = { ...files };
  const links = Object.values(files).flatMap((t) => [...String(t || '').matchAll(/["'(](?:\.{1,2}\/)*((?:[^"'()\s/:]+\/)+[^"'()\s/:]+)["')]/g)].map((m) => m[1]));
  for (const p of [...want, ...links]) {
    const name = p.split('/').pop();
    if (name && p.includes('/') && !(p in out) && name in files && !want.includes(name)) out[p] = files[name];
  }
  return out;
}

const sha = (buf) => crypto.createHash('sha1').update(buf).digest('hex');
// оценка самостоятельного по автопроверке: доля сделанных шагов → 2–5 (те же пороги, что у теста: server/services/grades.js markOf)
const autoMark = (done, total) => { const s = total ? done / total : 0; return s >= 0.9 ? 5 : s >= 0.75 ? 4 : s >= 0.5 ? 3 : 2; };

// Сдать работу: архив .zip (Buffer). Проверки: ученик в группе, урок из программы группы, часть есть у урока, для домашнего — тест
// на все верно; архив настоящий, не пустой, не больше MAX_BYTES (readZip ещё отсекает «zip-бомбы» и опасные пути)
export async function submit(token, lessonId, part, buf, now = Date.now()) {
  const { st, group } = await studentByToken(token);
  if (!WORK_PARTS.includes(part)) throw new HttpError(400, 'Сдать можно самостоятельное или домашнее задание');
  if (st.archived || group.archived) throw new HttpError(409, 'Вы больше не учитесь в этой группе: сдать работу нельзя. Напишите менеджеру.', { reason: 'left' });
  const id = canon(lessonId);
  const p = await program(group.id, now);
  if (!p.tracks.some((t) => t.lessons.some((l) => l.id === id))) throw new HttpError(404, 'Такого урока нет в программе группы');
  if (!partsOf(id)[part]) throw new HttpError(404, `У этого урока нет задания «${PART_NAME[part]}»`);
  if (part === 'homework' && !(await testOf(st, group, id)).ok) throw new HttpError(403, 'Домашнее задание откроется после теста урока: ответьте верно на все вопросы', { reason: 'test' });
  if (!Buffer.isBuffer(buf) || !buf.length) throw new HttpError(400, 'Пришлите архив .zip или файлы задания');
  if (buf.length > MAX_BYTES) throw new HttpError(413, 'Работа больше 3 МБ: уберите из папки большие картинки и видео и сдайте снова');
  if (buf.readUInt32LE(0) !== 0x04034b50 && buf.readUInt32LE(0) !== 0x06054b50) throw new HttpError(415, 'Это не архив .zip: сожмите папку задания в .zip или выберите файлы');
  const files = readZip(buf);
  const names = Object.keys(files).filter((f) => !/(^|\/)\.git\//.test(f));
  if (!names.length) throw new HttpError(400, 'Архив пустой: в нём нет файлов задания');
  const db = await getDb();
  const hash = sha(buf);
  const last = await db.get(`SELECT ${COLS} FROM work_submissions WHERE student_id = ? AND lesson_id = ? AND part = ? ORDER BY created_at DESC, id DESC LIMIT 1`, [st.id, id, part]);
  if (last && last.hash === hash) return { ...(await lessonWork(token, id)), same: true }; // та же работа второй раз — не новая сдача
  // автопроверка — помощь проверяющему (и оценка самостоятельного); не получилось проверить — работа всё равно сдана
  let auto = null;
  try {
    if (practice.available(id)[part]) {
      const placed = placeFiles(files, partsOf(id)[part].files);
      let r = await practice.grade(id, part, placed);
      if (r.crashed) r = await practice.grade(id, part, placed); // сбой проверки, а не ошибка ученика: ещё раз, не вышло — работу посмотрит человек
      if (!r.empty && !r.crashed && r.total) auto = { done: r.done, total: r.total, first: r.first ? r.first.title : null };
    }
  } catch { auto = null; }
  const self = part === 'joint' && auto;
  await db.run(`INSERT INTO work_submissions (id, student_id, group_id, lesson_id, part, files, size, hash, data, auto, status, grade, comment, graded_by, graded_role, graded_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [crypto.randomBytes(9).toString('base64url'), st.id, group.id, id, part, JSON.stringify(names.slice(0, 200)), buf.length, hash, buf.toString('base64'), auto ? JSON.stringify(auto) : null,
    self ? 'graded' : 'sent', self ? autoMark(auto.done, auto.total) : null, null, self ? 'Автопроверка' : null, self ? 'auto' : null, self ? now : null, now]);
  return lessonWork(token, id);
}

// ───────── проверка: учитель и саппорт (видят только свои группы: server/scope.js)
const nameOf = (s) => s.fullName;
// Очередь «На проверке»: последняя сдача каждого ученика по каждому заданию, ещё без оценки; старые сначала (дольше всех ждут).
// Ученики, убранные из группы, в очередь не попадают (их работы видны в карточке)
export async function queue() {
  const list = await groups.list();
  const people = new Map(list.flatMap((g) => g.students.map((s) => [s.id, { name: nameOf(s), group: g.title, groupId: g.id }])));
  const all = byKey(await rowsOf([...people.keys()]));
  return Object.values(all).filter((x) => x.current.status === 'sent').map((x) => ({
    ...view(x.current), studentId: x.current.student_id, name: people.get(x.current.student_id).name, group: people.get(x.current.student_id).group,
    groupId: people.get(x.current.student_id).groupId, lessonId: canon(x.current.lesson_id), lesson: lessonName(canon(x.current.lesson_id)), part: x.current.part,
    partName: PART_NAME[x.current.part], before: view(x.mark),
  })).sort((a, b) => a.at - b.at);
}

async function rowById(id) {
  const r = await (await getDb()).get(`SELECT ${COLS} FROM work_submissions WHERE id = ?`, [String(id || '')]);
  if (!r) throw new HttpError(404, 'Работа не найдена');
  return r;
}

// одна работа для проверяющего: файлы, автопроверка, все сдачи этого задания (что менялось)
export async function detail(id) {
  const r = await rowById(id);
  const hist = (await rowsOf([r.student_id], r.lesson_id)).filter((x) => x.part === r.part);
  const st = await (await getDb()).get('SELECT full_name, archived FROM students WHERE id = ?', [r.student_id]);
  return {
    ...view(r), fileNames: JSON.parse(r.files || '[]'), studentId: r.student_id, name: st?.full_name || '', left: !!Number(st?.archived),
    lessonId: canon(r.lesson_id), lesson: lessonName(canon(r.lesson_id)), part: r.part, partName: PART_NAME[r.part],
    latest: hist.at(-1)?.id === r.id, history: hist.map(view).reverse(),
  };
}

// архив работы, как его прислал ученик
export async function download(id) {
  const r = await (await getDb()).get('SELECT w.data, w.lesson_id, w.part, w.created_at, s.full_name FROM work_submissions w LEFT JOIN students s ON s.id = w.student_id WHERE w.id = ?', [String(id || '')]);
  if (!r) throw new HttpError(404, 'Работа не найдена');
  const day = new Date(Number(r.created_at)).toLocaleDateString('en-CA', { timeZone: TZ() }); // по Бишкеку, не по Лондону
  return { buf: Buffer.from(r.data, 'base64'), name: `${r.full_name || 'ученик'} ${canon(r.lesson_id).replace('/', '-')} ${r.part === 'homework' ? 'ДЗ' : 'самостоятельное'} ${day}.zip` };
}

// оценка 2–5 и комментарий. Проверить можно только последнюю сдачу задания: ученик прислал новую — проверяют её (иначе оценка
// встала бы к работе, которой уже нет). Повторная оценка той же сдачи — исправление (видно, кто и когда)
export async function grade(id, user, body = {}, now = Date.now()) {
  const r = await rowById(id);
  const g = Number(body.grade);
  if (!GRADES.includes(g)) throw new HttpError(400, 'Оценка — от 2 до 5', { field: 'grade' });
  const comment = String(body.comment ?? '').replace(/\r/g, '').trim();
  if (comment.length > COMMENT_MAX) throw new HttpError(400, `Комментарий — до ${COMMENT_MAX} знаков`, { field: 'comment' });
  if (g <= 3 && !comment) throw new HttpError(400, 'Напишите, что исправить: без этого ученик не поймёт оценку', { field: 'comment' });
  const db = await getDb();
  const last = await db.get('SELECT id FROM work_submissions WHERE student_id = ? AND lesson_id = ? AND part = ? ORDER BY created_at DESC, id DESC LIMIT 1', [r.student_id, r.lesson_id, r.part]);
  if (last.id !== r.id) throw new HttpError(409, 'Ученик сдал новую версию: проверьте её', { reason: 'newer', id: last.id });
  // пока форма была открыта, работу оценил другой: его оценку молча не стираем (27.12). seen — время оценки, которую видел проверяющий
  const seen = body.seen === undefined ? Number(r.graded_at) || 0 : Number(body.seen) || 0;
  const ch = await db.run("UPDATE work_submissions SET status = 'graded', grade = ?, comment = ?, graded_by = ?, graded_role = ?, graded_at = ? WHERE id = ? AND COALESCE(graded_at, 0) = ?",
    [g, comment || null, user?.name || 'Сотрудник', user?.role || null, now, r.id, seen]);
  if (!ch.changes) { const x = await rowById(r.id); if (Number(x.grade) === g && (x.comment || '') === comment && x.graded_by === (user?.name || 'Сотрудник')) return detail(r.id); throw new HttpError(409, `Работу уже оценил(а) ${x.graded_by || 'другой сотрудник'}: ${x.grade}. Откройте её заново, если оценку надо исправить`, { reason: 'graded' }); }
  return detail(r.id);
}

// каждая сдача ученика по времени: урок, часть, итог автопроверки (server/services/analytics.js)
export const submissionsOf = async (ids, lessonId = null) => (await rowsOf([].concat(ids), lessonId)).map((r) => ({ studentId: r.student_id, lessonId: canon(r.lesson_id), part: r.part, at: Number(r.created_at), auto: r.auto ? JSON.parse(r.auto) : null }));

// все работы учеников (для оценок: server/services/grades.js) → byKey
export async function stateOf(studentIds) { return byKey(await rowsOf(studentIds)); }
