// Работы ученика в LMS (22.12, SPEC.md §7.35; Кирилл: «тестирование обязательным и будет открывать доступ к дз… дз сразу прикреплялось
// архивом и можно было так же архивом на проверку закинуть или файлами… Самостоятельное делают в классе и должны сдать в lms»).
//   тест урока — обязательный: домашнее задание открывается, когда в тесте все ответы верные (пересдавать можно сколько угодно);
//   домашнее задание — архив со стартовыми файлами отдаёт только сервер и только после теста (в dist/ его нет, scripts/build-site.mjs);
//   сдача самостоятельного (part joint) и домашнего — архив .zip (файлы страница кабинета сама складывает в архив);
// Автопроверка (27.12, Кирилл: «оценка и проверка будут автоматическими полностью»): каждая сдача хранит разбор по шагам (auto) и сразу
// получает оценку; ученик исправляет и сдаёт снова. Не получается — задаёт вопрос саппорту (work-questions.js), тот видит код (content).
// Человек ставит оценку, только если автопроверка не смогла (queue), и может исправить любую (grade).
// Домашнее сдают до следующего урока группы (27.12, deadlines.js); позже — late: 1 и оценка автопроверки на балл ниже.
// Каждая сдача — новая строка (work_submissions), действует последняя; оценка остаётся у той сдачи, которую проверили.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { readZip, IMAGE_EXT, TEXT_EXT } from '../zip.js';
import { canon, idsOf, loadBank } from '../../engine/lessons.js';
import * as groups from './groups.js';
import * as practice from './practice.js';
import { TZ } from './attendance.js';
import { program, lessonName } from './program.js';
import * as deadlines from './deadlines.js';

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
  if (!r) throw new HttpError(404, 'Вход на этом устройстве больше не действует: войдите номером телефона и паролем');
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
// чем оценка автопроверки отличается от сделанных шагов: −1 снята за срок, больше нуля осталась прежняя, полученная вовремя (02.01)
const shiftOf = (r, auto) => (r.graded_role === 'auto' && auto?.total ? Number(r.grade) - autoMark(auto.done, auto.total) : 0);
const view = (r) => (r ? {
  id: r.id, at: Number(r.created_at), files: JSON.parse(r.files || '[]').length, size: Number(r.size), status: r.status,
  grade: r.grade === null || r.grade === undefined ? null : Number(r.grade), comment: r.comment || '', by: r.graded_by || null, byRole: r.graded_role || null,
  gradedAt: r.graded_at ? Number(r.graded_at) : null, auto: r.auto ? JSON.parse(r.auto) : null,
  late: !!Number(r.late), shift: shiftOf(r, JSON.parse(r.auto || 'null')),
} : null);
const COLS = 'id, student_id, group_id, lesson_id, part, files, size, hash, auto, status, grade, comment, graded_by, graded_role, graded_at, created_at, late';

// все сдачи учеников (без самих архивов), по времени
async function rowsOf(studentIds, lessonId = null, cols = COLS) {
  if (!studentIds.length) return [];
  const ids = lessonId ? idsOf(canon(lessonId)) : null;
  return (await getDb()).all(`SELECT ${cols} FROM work_submissions WHERE student_id IN (${studentIds.map(() => '?').join(', ')})${ids ? ` AND lesson_id IN (${ids.map(() => '?').join(', ')})` : ''} ORDER BY created_at, id`,
    ids ? [...studentIds, ...ids] : studentIds);
}
// Ученики, у которых есть сдача без оценки. Их единицы (оценивает автопроверка), а сдач у всех групп за курс десятки мегабайт (27.12)
const unmarked = async (ids) => {
  if (!ids.length) return [];
  const have = new Set((await (await getDb()).all("SELECT DISTINCT student_id FROM work_submissions WHERE status = 'sent'")).map((x) => x.student_id));
  return ids.filter((id) => have.has(id));
};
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
export async function lessonWork(token, lessonId, now = Date.now()) {
  const { st, group } = await studentByToken(token);
  const id = canon(lessonId);
  await settle([st.id], id);
  const deadline = partsOf(id).homework ? await deadlines.ofLesson(st, group, await program(group.id, now), id, now) : null;
  const parts = partsOf(id), test = await testOf(st, group, id);
  const asked = await import('./work-questions.js').then((m) => m.ofStudent(st.id, id));
  const got = byKey(await rowsOf([st.id], id));
  const one = (part) => (parts[part] ? { title: parts[part].title || PART_NAME[part], ...partState(got[`${st.id}|${id}|${part}`]), questions: asked.filter((x) => x.part === part) } : null);
  return {
    lessonId: id, name: lessonName(id), who: st.fullName, // who — «Это вы» на странице теста из кабинета (web/quiz/join.js)
    test: { has: test.has, ok: test.ok, best: test.best, first: test.first, tries: test.tries },
    joint: one('joint'),
    homework: parts.homework ? { ...one('homework'), locked: !test.ok, deadline } : null,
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
    if (!name || !p.includes('/') || want.includes(name)) continue;
    if (!(p in out) && name in files) out[p] = files[name];
    // рядом со старым product.js ученик создал product.ts: оба лежат в одной папке, как у него (02.01)
    const stem = name.replace(/\.[jt]sx?$/, '');
    if (stem !== name) for (const f of Object.keys(files)) if (f !== name && f.replace(/\.[jt]sx?$/, '') === stem && !want.includes(f)) out[p.slice(0, -name.length) + f] ??= files[f];
  }
  // 02.01: страницы React в своих файлах: import пишут без расширения («./Layout»), а папку видно только от файла, который уже на месте
  const dir = path.posix, queue = Object.keys(out).filter((f) => f.includes('/'));
  while (queue.length) {
    const from = queue.shift();
    for (const [, to] of String(out[from] || '').matchAll(/(?:from|import|import\()\s*["'](\.{1,2}\/[^"']+)["']/g)) {
      const p = dir.join(dir.dirname(from), to), ext = ['', '.tsx', '.ts', '.jsx', '.js', '.css'].map((e) => p.replace(/\.js$/, (x) => (e ? '' : x)) + e);
      if (p.startsWith('..') || ext.some((x) => x in out && x.includes('/'))) continue;
      const have = ext.find((x) => x.includes('/') && dir.basename(x) in files);
      if (have) { out[have] = files[dir.basename(have)]; queue.push(have); }
    }
  }
  return out;
}

// Архив не от этого задания (02.01: урок 11 вместо 12 принимался, ставилась двойка, и прежняя пятёрка пропадала). Узнаём по шапке, которая
// стоит в заготовках: «JavaScript #12 · Домашнее задание · …». Шапку стёрли или её нет — проверяем как обычно. → что прислали или null
const SHEET = /(HTML&CSS|Git|JavaScript|TypeScript|React|Node\.js|NestJS) #(\d+)\s*·\s*(Домашнее задание|Практика|Самостоятельно|Дополнительно)?/g;
export function otherTask(files, id, part) {
  const seen = Object.entries(practice.onlyPart(files, part)).filter(([f, x]) => typeof x === 'string' && !/SUMMARY\.md$/i.test(f)).flatMap(([, x]) => [...x.matchAll(SHEET)])
    .map(([, track, n, kind]) => ({ name: `${track} #${n}`, kind, mine: `${track} #${n}` === lessonName(id) && (!kind || (kind === 'Домашнее задание' ? part === 'homework' : part === 'joint' && kind === 'Практика')) }));
  return seen.length && !seen.some((x) => x.mine) ? `${seen[0].name}${seen[0].kind ? ', ' + seen[0].kind.toLowerCase() : ''}` : null;
}

// Разбор работы автопроверкой: шаги, что исправить первым (без решения), заметки об ошибках кода. Нет файлов задания — { empty: что прислать }.
// Не получилось проверить — null. wait — шаг не проверен, потому что не сделан более ранний (React)
// Дольше checkMs не ждём (27.12): класс сдаёт разом, сервер занят — функция Vercel оборвётся на 30-й секунде, и работа пропала бы
// вместе с ответом. Без ответа работа сохраняется, оценку поставит settle
let checkMs = 12_000;
export const setCheckMs = (ms) => { checkMs = ms; }; // для тестов
async function autoCheck(id, part, files) {
  let timer;
  const late = new Promise((r) => { timer = setTimeout(r, checkMs, null); });
  try { return await Promise.race([checkNow(id, part, files), late]); } finally { clearTimeout(timer); }
}
async function checkNow(id, part, files) {
  try {
    if (!practice.available(id)[part]) return null;
    const other = otherTask(files, id, part);
    if (other) return { empty: `Это другое задание: ${other}. Здесь сдаётся ${lessonName(id)}, ${PART_NAME[part].toLowerCase()}` };
    const placed = placeFiles(files, partsOf(id)[part].files);
    let r = await practice.grade(id, part, placed);
    if (r.crashed) r = await practice.grade(id, part, placed); // сбой проверки, а не ошибка ученика: ещё раз
    const box = r.empty && Object.keys(files).find((f) => /\.(rar|7z|zip)$/i.test(f));
    if (box) return { empty: `${box} внутри не читается: нужен один архив .zip или сами файлы задания. Распакуйте ${box} и отправьте то, что внутри` };
    if (r.empty) return { empty: r.notes?.[0] || 'В архиве нет файлов этого задания: пришлите папку задания целиком' };
    if (r.crashed || !r.total) return null;
    const cut = (list, max = 200) => (list || []).slice(0, 7).map((x) => (String(x).length > max ? String(x).slice(0, max) + '…' : String(x))), f = r.first;
    return { done: r.done, total: r.total, first: f ? f.title : null, steps: r.steps.map(({ n, title, state, after }) => ({ n, title, state: after ? 'wait' : state })),
      fix: f ? { n: f.n, title: f.title, what: String(f.what || '').slice(0, 600), file: f.file || null, labels: cut(f.labels), expected: cut(f.expected), mine: cut(f.mine) } : null, notes: cut(r.notes, 600) };
  } catch { return null; }
}

// Оценка по автопроверке с учётом срока: сдано позже — на балл ниже (не ниже 2). Но исправление после срока не опускает оценку, которую
// ученик уже получил вовремя: иначе исправлять ошибки было бы невыгодно
async function autoGrade(db, { student, lesson, part, late }, auto) {
  // оценку, которую поставил человек, автопроверка не опускает (02.01): ученик дописал строку и сдал снова, а пятёрка становилась двойкой
  const own = await db.get("SELECT grade FROM work_submissions WHERE student_id = ? AND lesson_id = ? AND part = ? AND status = 'graded' AND COALESCE(graded_role, '') <> 'auto' ORDER BY created_at DESC, id DESC LIMIT 1", [student, lesson, part]);
  const g = Math.max(autoMark(auto.done, auto.total), Number(own?.grade) || 0);
  if (!late) return g;
  const was = await db.get("SELECT grade FROM work_submissions WHERE student_id = ? AND lesson_id = ? AND part = ? AND status = 'graded' AND COALESCE(late, 0) = 0 ORDER BY created_at DESC, id DESC LIMIT 1", [student, lesson, part]);
  return Math.max(2, g - 1, Number(was?.grade) || 0, Number(own?.grade) || 0);
}
// Оценка автопроверки: только там, где оценки нет или её поставила сама автопроверка
const putAuto = async (db, r, auto, now) => db.run("UPDATE work_submissions SET auto = ?, status = 'graded', grade = ?, graded_by = 'Автопроверка', graded_role = 'auto', graded_at = ? WHERE id = ? AND (status = 'sent' OR graded_role = 'auto')",
  [JSON.stringify(auto), await autoGrade(db, { student: r.student_id, lesson: r.lesson_id, part: r.part, late: !!Number(r.late) }, auto), now, r.id]);
// Сдано, а оценки нет (сдано до 27.12, у задания не было автопроверки, проверка не ответила): проверить сейчас. Без учеников — свои группы.
// Проверка одной работы до нескольких секунд, поэтому не дольше budget за раз; что не проверилось, пробует снова через пять минут
const tried = new Map(), AGAIN = 5 * 60_000;
export async function settle(ids = null, lessonId = null, now = Date.now(), budget = 6000) {
  const who = ids || (await groups.list()).flatMap((g) => g.students.map((s) => s.id)), db = await getDb();
  for (const { current: r } of Object.values(byKey(await rowsOf(await unmarked(who), lessonId)))) {
    const id = canon(r.lesson_id);
    if (r.status !== 'sent' || now - (tried.get(r.id) || 0) < AGAIN || !practice.available(id)[r.part]) continue;
    if (Date.now() - now > budget) break;
    let auto = JSON.parse(r.auto || 'null');
    if (!auto?.steps) {
      const { data } = await db.get('SELECT data FROM work_submissions WHERE id = ?', [r.id]);
      try { auto = await autoCheck(id, r.part, readZip(Buffer.from(data, 'base64'))); } catch { auto = null; }
    }
    if (auto?.total) await putAuto(db, r, auto, Date.now()); else tried.set(r.id, now);
  }
}

const sha = (buf) => crypto.createHash('sha1').update(buf).digest('hex');
// оценка по автопроверке: доля сделанных шагов → 2–5 (те же пороги, что у теста: server/services/grades.js markOf)
const autoMark = (done, total) => { const s = total ? done / total : 0; return s >= 0.9 ? 5 : s >= 0.75 ? 4 : s >= 0.5 ? 3 : 2; };

// Сдать работу: архив .zip (Buffer). Проверки: ученик в группе, урок из программы группы, часть есть у урока, для домашнего — тест
// на все верно; архив настоящий, не пустой, не больше MAX_BYTES (readZip ещё отсекает «zip-бомбы» и опасные пути)
export async function submit(token, lessonId, part, buf, now = Date.now()) {
  const { st, group } = await studentByToken(token);
  if (!WORK_PARTS.includes(part)) throw new HttpError(400, 'Сдать можно самостоятельное или домашнее задание');
  if (st.archived && st.leftReason === 'freeze') throw new HttpError(409, 'Обучение заморожено: сдать работу можно после разморозки. Напишите менеджеру.', { reason: 'left' });
  if (st.archived || group.archived) throw new HttpError(409, 'Вы больше не учитесь в этой группе: сдать работу нельзя. Напишите менеджеру.', { reason: 'left' });
  const id = canon(lessonId);
  const p = await program(group.id, now);
  if (!p.tracks.some((t) => t.lessons.some((l) => l.id === id))) throw new HttpError(404, 'Такого урока нет в программе группы');
  if (!partsOf(id)[part]) throw new HttpError(404, `У этого урока нет задания «${PART_NAME[part]}»`);
  if (part === 'homework' && !(await testOf(st, group, id)).ok) throw new HttpError(403, 'Домашнее задание откроется после теста урока: ответьте верно на все вопросы', { reason: 'test' });
  if (!Buffer.isBuffer(buf) || !buf.length) throw new HttpError(400, 'Пришлите архив .zip или файлы задания');
  if (buf.length > MAX_BYTES) throw new HttpError(413, 'Работа больше 3 МБ: уберите из папки большие картинки и видео и сдайте снова');
  if (buf.length < 4 || (buf.readUInt32LE(0) !== 0x04034b50 && buf.readUInt32LE(0) !== 0x06054b50)) throw new HttpError(415, 'Это не архив .zip: сожмите папку задания в .zip или выберите файлы');
  const files = readZip(buf);
  const names = Object.keys(files).filter((f) => !/(^|\/)\.git\//.test(f));
  if (!names.length) throw new HttpError(400, 'Архив пустой: в нём нет файлов задания');
  const db = await getDb();
  const hash = sha(buf);
  const last = await db.get(`SELECT ${COLS} FROM work_submissions WHERE student_id = ? AND lesson_id = ? AND part = ? ORDER BY created_at DESC, id DESC LIMIT 1`, [st.id, id, part]);
  if (last && last.hash === hash) { // та же работа второй раз — не новая сдача. Но автопроверку с тех пор могли исправить: стало лучше — засчитываем
    const was = JSON.parse(last.auto || 'null');
    if (last.graded_role === 'auto' || last.status === 'sent') {
      const now2 = !was || was.done < was.total ? await autoCheck(id, part, files) : null;
      if (now2?.total && (!was || now2.done > was.done)) await putAuto(db, last, now2, now);
    }
    return { ...(await lessonWork(token, id, now)), same: true };
  }
  // оценку ставит автопроверка. В архиве нет файлов задания — сказать сразу, а не двойкой. Проверка не ответила — работа всё равно сдана
  const auto = await autoCheck(id, part, files);
  if (auto?.empty) throw new HttpError(400, auto.empty, { reason: 'files' });
  // номер из самой работы и прошлой сдачи: та же работа, ушедшая дважды разом (обновил страницу посреди отправки), встаёт одной строкой (27.12)
  const deadline = part === 'homework' ? await deadlines.ofLesson(st, group, p, id, now) : null, late = !!deadline && now > deadline;
  const rowId = crypto.createHash('sha256').update([st.id, id, part, hash, last?.id || ''].join('|')).digest('base64url').slice(0, 12);
  await db.run(`INSERT INTO work_submissions (id, student_id, group_id, lesson_id, part, files, size, hash, data, auto, status, grade, comment, graded_by, graded_role, graded_at, created_at, late)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
  [rowId, st.id, group.id, id, part, JSON.stringify(names.slice(0, 200)), buf.length, hash, buf.toString('base64'), auto ? JSON.stringify(auto) : null,
    auto ? 'graded' : 'sent', auto ? await autoGrade(db, { student: st.id, lesson: id, part, late }, auto) : null, null, auto ? 'Автопроверка' : null, auto ? 'auto' : null, auto ? now : null, now, late ? 1 : 0]);
  if (!auto) tried.set(rowId, now); // только что пробовали дважды
  return lessonWork(token, id, now);
}

// ───────── проверка: учитель и саппорт (видят только свои группы: server/scope.js)
const nameOf = (s) => s.fullName;
// Работы без оценки: последняя сдача каждого ученика по каждому заданию, которую автопроверка не смогла оценить; старые сначала (дольше всех ждут).
// Ученики, убранные из группы, в очередь не попадают (их работы видны в карточке)
export async function queue() {
  const list = await groups.list();
  const people = new Map(list.flatMap((g) => g.students.map((s) => [s.id, { name: nameOf(s), group: g.title, groupId: g.id }])));
  const all = byKey(await rowsOf(await unmarked([...people.keys()])));
  return Object.values(all).filter((x) => x.current.status === 'sent').map((x) => ({
    ...view(x.current), studentId: x.current.student_id, name: people.get(x.current.student_id).name, group: people.get(x.current.student_id).group,
    groupId: people.get(x.current.student_id).groupId, lessonId: canon(x.current.lesson_id), lesson: lessonName(canon(x.current.lesson_id)), part: x.current.part,
    partName: PART_NAME[x.current.part], before: view(x.mark),
  })).sort((a, b) => a.at - b.at);
}
// Для экрана проверки: одинаковые задания подряд (условие одно, глаз не перестраивается), задания — по самой давней работе
export function byTask(list) {
  const first = new Map();
  for (const w of list) { const k = w.lessonId + '|' + w.part; if (!first.has(k)) first.set(k, first.size); }
  return [...list].sort((a, b) => first.get(a.lessonId + '|' + a.part) - first.get(b.lessonId + '|' + b.part) || a.at - b.at);
}

// последняя сдача задания (вопрос к заданию показывают рядом с ней)
export const latestId = async (studentId, lessonId, part) => (await rowsOf([studentId], lessonId)).filter((r) => r.part === part).at(-1)?.id || null;

async function rowById(id) {
  const r = await (await getDb()).get(`SELECT ${COLS} FROM work_submissions WHERE id = ?`, [String(id || '')]);
  if (!r) throw new HttpError(404, 'Работа не найдена');
  return r;
}

// одна работа для проверяющего: файлы, автопроверка, все сдачи этого задания (что менялось)
export async function detail(id) {
  const r = await rowById(id);
  // сдана до разбора по шагам (27.12): разобрать сейчас, чтобы сотрудник видел шаги. Оценку это не меняет
  if (!JSON.parse(r.auto || '{}').steps && practice.available(canon(r.lesson_id))[r.part]) {
    const db = await getDb(), { data } = await db.get('SELECT data FROM work_submissions WHERE id = ?', [r.id]);
    let auto = null;
    try { auto = await autoCheck(canon(r.lesson_id), r.part, readZip(Buffer.from(data, 'base64'))); } catch { /* архив не читается: покажет content */ }
    if (auto?.total) { r.auto = JSON.stringify(auto); await db.run('UPDATE work_submissions SET auto = ? WHERE id = ?', [r.auto, r.id]); }
  }
  const hist = (await rowsOf([r.student_id], r.lesson_id)).filter((x) => x.part === r.part);
  const st = await (await getDb()).get('SELECT full_name, archived FROM students WHERE id = ?', [r.student_id]);
  return {
    ...view(r), fileNames: JSON.parse(r.files || '[]'), studentId: r.student_id, name: st?.full_name || '', left: !!Number(st?.archived),
    lessonId: canon(r.lesson_id), lesson: lessonName(canon(r.lesson_id)), part: r.part, partName: PART_NAME[r.part],
    latest: hist.at(-1)?.id === r.id, history: hist.map(view).reverse(),
  };
}

// Код работы для просмотра в браузере: файлы ученика и рядом исходная заготовка задания (видно, что он дописал), картинки,
// а чего ученик не прислал (страница, стили), берётся из заготовки, чтобы страницу можно было показать. Ничего не запускается
const SKIP = /(^|\/)(node_modules|dist|\.git|\.vscode|\.idea|__MACOSX)\/|(^|\/)(package-lock\.json|SUMMARY\.md|\.DS_Store|\._[^/]*)$/;
const VIEW_FILE = 200 * 1024, VIEW_IMAGES = 1.5 * 1024 * 1024;
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', svg: 'image/svg+xml' };
const mimeOf = (f) => MIME[f.split('.').pop().toLowerCase()];
function starterOf(id, part) {
  const dir = path.join(COURSE, id, 'materials', part), out = {};
  try {
    for (const e of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
      if (!e.isFile()) continue;
      const abs = path.join(e.parentPath, e.name), rel = path.relative(dir, abs).split(path.sep).join('/');
      if (SKIP.test(rel)) continue;
      if (TEXT_EXT.test(rel)) out[rel] = fs.readFileSync(abs, 'utf8'); else if (IMAGE_EXT.test(rel)) out[rel] = fs.readFileSync(abs);
    }
  } catch { /* заготовки нет: весь код считается кодом ученика */ }
  return out;
}
export async function content(id) {
  const r = await (await getDb()).get('SELECT data, lesson_id, part FROM work_submissions WHERE id = ?', [String(id || '')]);
  if (!r) throw new HttpError(404, 'Работа не найдена');
  const lesson = canon(r.lesson_id), start = starterOf(lesson, r.part);
  let files = practice.onlyPart(readZip(Buffer.from(r.data, 'base64'), { images: true }), r.part);
  files = Object.fromEntries(Object.entries(files).filter(([f]) => !SKIP.test(f)));
  // «homework/src/App.tsx» → «src/App.tsx»: общая папка архива не нужна, если без неё путь совпадает с заготовкой
  for (let names = Object.keys(files); names.length; names = Object.keys(files)) {
    const top = names[0].split('/')[0] + '/';
    if (!names.every((f) => f.startsWith(top)) || names.some((f) => f in start)) break;
    files = Object.fromEntries(names.map((f) => [f.slice(top.length), files[f]]));
  }
  files = placeFiles(files, Object.keys(start));
  const list = [], page = {}, images = {};
  let left = VIEW_IMAGES;
  for (const [f, x] of [...Object.entries(files), ...Object.entries(start).filter(([f]) => !(f in files))]) {
    if (Buffer.isBuffer(x)) { if (mimeOf(f) && x.length <= left) { left -= x.length; images[f] = `data:${mimeOf(f)};base64,${x.toString('base64')}`; } continue; }
    if (!TEXT_EXT.test(f)) continue;
    const text = String(x).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').slice(0, VIEW_FILE);
    page[f] = text;
    if (f in files && !/\.svg$/i.test(f)) list.push({ name: f, text, start: typeof start[f] === 'string' ? start[f].replace(/\r\n/g, '\n') : null });
  }
  return { lessonId: lesson, part: r.part, files: list, page, images };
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
export async function stateOf(studentIds) { return byKey(await rowsOf(studentIds, null, COLS.replace(' auto,', ''))); } // без разбора по шагам: он тяжёлый, оценкам не нужен
