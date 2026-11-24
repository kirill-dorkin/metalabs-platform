// Чтение пакета курса с диска: courses/<курс>/course.json, skills/*.json, lessons/*.json.
// Уроки, у которых ещё нет своего файла, берутся из старого вида через мост (legacy.mjs). Работает только при сборке.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { points } from './roadmap.js';
import { legacyLesson, examPool } from './legacy.mjs';

const json = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`${file}: файл не читается как JSON (${e.message})`); } };
const files = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(dir, f)) : []);

export async function readSource(dir) {
  const course = json(path.join(dir, 'course.json'));
  const skills = files(path.join(dir, 'skills')).flatMap((f) => json(f));
  const lessons = files(path.join(dir, 'lessons')).map((f) => json(f));
  const have = new Set(lessons.map((l) => l.id));
  const nameOf = (id) => { const [t, n] = id.split('/'); const tr = (course.tracks || []).find((x) => x.id === t); return `${tr?.prefix || tr?.name || t} #${Number(n)}`; };
  for (const l of lessons) l.name ||= nameOf(l.id);

  const legacy = course.legacy || {};
  if (legacy.lessons) {
    const root = path.resolve(dir, legacy.lessons);
    for (const p of points(course.roadmap).points) {
      if (p.kind !== 'lesson' || have.has(p.lesson) || !fs.existsSync(path.join(root, p.lesson, 'lesson.js'))) continue;
      const old = legacyLesson(root, p.lesson, nameOf(p.lesson));
      lessons.push(old.lesson);
      skills.push(...old.skills);
      have.add(p.lesson);
    }
  }
  let pool;
  if (legacy.banks) {
    const here = path.dirname(path.resolve(dir, legacy.banks));
    const [{ EXAMS }, { LEVELS }] = await Promise.all([import(pathToFileURL(path.resolve(dir, legacy.banks))), import(pathToFileURL(path.join(here, '..', 'exam.js')))]);
    pool = examPool(EXAMS, LEVELS);
  }
  return { course, skills, lessons, ...(pool ? { pool } : {}) };
}
