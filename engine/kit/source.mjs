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
    // урок нового стандарта на старой презентации: "deck": "html/01". Сцена { "tag": "тег" } без своего вида берёт вид, минуты и название
    // у слайда с этой меткой; "quiz": вопросы старого теста становятся упражнениями своих новых навыков; "practice": "legacy"
    for (const l of lessons.filter((x) => x.deck)) {
      const old = legacyLesson(root, l.deck, l.name).lesson;
      const byTag = new Map(old.scenes.map((sc) => [sc.id, sc]));
      // "topics": тема старого теста → навыки урока. Слайды старой презентации получают навыки своей темы: урок расписан по навыкам,
      // а презентация пока прежняя. Тему, которой нет в списке, движок назовёт (её слайды останутся без навыков)
      if (l.topics && !l.scenes) {
        const known = new Set(skills.map((s) => s.id));
        for (const [k, ids] of Object.entries(l.topics)) for (const id of ids) if (!known.has(id)) throw new Error(`${l.id}: topics.${k}: навыка «${id}» нет среди навыков курса`);
        // "optional": разделы старой презентации, слайды которых на этом уроке необязательные (например «Разминка»: повторение теперь ставит движок)
        const loose = new Set(l.optional || []);
        l.scenes = old.scenes.map((sc) => ({ ...sc, skills: [...new Set(sc.skills.flatMap((k) => l.topics[k.slice(l.deck.length + 1)] || []))], ...(loose.has(sc.section) ? { must: false } : {}) }));
      }
      l.scenes = (l.scenes || []).map((sc) => {
        if (!sc.tag || sc.type) return sc; // свой вид: слайд нового стандарта, метка у него просто подпись
        const from = byTag.get(sc.tag);
        if (!from) throw new Error(`${l.id}: в презентации ${l.deck} нет слайда с меткой «${sc.tag}»`);
        return { id: sc.tag, at: from.at, type: from.type, minutes: from.minutes, title: from.title, ...sc };
      });
      const mine = new Set(l.skills);
      l.items = [...old.items.filter((it) => mine.has(l.quiz?.[it.id])).map((it) => ({ ...it, skill: l.quiz[it.id] })), ...(l.items || [])];
      if (old.typing) l.typing = old.typing;
      if (l.practice === 'legacy') l.practice = old.practice;
      else if (Array.isArray(l.practice)) l.practice = l.practice.flatMap((t) => (t === 'legacy' ? old.practice : [t])); // свои задания рядом со старыми
    }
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
    pool = examPool(EXAMS, LEVELS, legacy.bankSkills ? json(path.resolve(dir, legacy.bankSkills)) : {});
  }
  return { course, skills, lessons, ...(pool ? { pool } : {}) };
}
