// Список уроков для сервера и страниц кабинета — из движка (27.11, Кирилл: «всё с базы данных в движок, с движка в LMS»).
// Источник один: данные курса courses/fullstack → пакет движка engine/kit/packs/fullstack.json. Отсюда:
//   engine/course.json — линия программы групп на сервере (server/services/program.js);
//   dist/course.js     — window.COURSE для страниц кабинета и программы без входа, window.COURSE_SECOND — уроки второго месяца и по выбору, window.COURSE_PLUS — темы по выбору (страница группы).
// Порядок уроков — по карте курса. Вводные «Старт» (раздел с "tab") входят в программу групп и в счёт курса (27.11);
// after: какие разделы пройти целиком, чтобы открылся этот (раньше это правило жило только на сервере).
//   node scripts/export-course.mjs [dist/course.js]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'engine', 'kit', 'packs', 'fullstack.json'), 'utf8'));
const tracks = P.tracks;
const lessonsOf = (id) => P.roadmap.filter((p) => p.kind === 'lesson' && P.lessons[p.lesson].track === id).map((p) => P.lessons[p.lesson]);
// у урока есть самостоятельный режим (?self): в слайдах урока есть тексты «для себя»
const hasSelf = (id) => { const f = path.join(ROOT, 'course', id, 'lesson.js'); return fs.existsSync(f) && /\bself:\s*['"`]/.test(fs.readFileSync(f, 'utf8')); };
const blocks = P.blocks.map((b) => ({ n: b.n, title: b.title, tracks: b.tracks }));

// второй месяц растянутой группы (docs/STANDARD.md §2.9; 27.11 Кирилл: «идея со вторым занятием фигня»): свои уроки HTML&CSS #14–26
// (htmlx/14…26) со своей презентацией и тестом. Свой id, а не html/14: html/14–17 заняты старыми результатами Git (engine/lessons.js, LEGACY)
const second = Object.fromEntries((P.stretch || []).flatMap((s) => s.lessons.map((id) => [id,
  { after: s.after, track: P.lessons[id].track, n: P.lessons[id].n, title: P.lessons[id].title, ...(P.lessons[id].draft ? { draft: true } : {}) }])));
// уроки по выбору группы (SPEC.md §7.43): темы и их уроки; группе их ставит учитель (server/services/program.js, PLUS)
const topics = (P.electives?.topics || []).map((t) => ({ id: t.id, title: t.title, about: t.about, lessons: t.lessons.map((id) => ({ id, n: P.lessons[id].no, name: P.lessons[id].name, title: P.lessons[id].title })) }));
const line = tracks.filter((t) => t.id !== 'plus'); // раздел «По выбору» в линию курса не входит
const server = {
  blocks,
  introWeek: P.intro?.lessons || [], // занятия ознакомительной недели (docs/STANDARD.md §2.10)
  tracks: line.map((t) => ({ id: t.id, name: t.name, short: t.short || t.name, prefix: t.prefix || t.name, color: t.color, after: t.after || [], ...(t.tab ? { intro: true } : {}), lessons: lessonsOf(t.id).map((l) => ({ n: l.n, title: l.title })) })),
  second,
  ...(P.electives ? { electives: { max: P.electives.max, ...(({ id, name, short, color, after }) => ({ track: { id, name, short, prefix: name, color, after } }))(tracks.find((t) => t.id === 'plus')), topics } } : {}),
};
const out = path.join(ROOT, 'engine', 'course.json');
const text = JSON.stringify(server, null, 1) + '\n';
if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== text) fs.writeFileSync(out, text);

// для страниц: тестирования курса стоят строкой после последнего урока перед ними (exam: страницы уроков их пропускают)
const exams = {};
let last = null;
for (const p of P.roadmap) {
  if (p.kind === 'lesson') last = P.lessons[p.lesson].track;
  else if (p.kind === 'exam' && last) (exams[last] = exams[last] || []).push({ title: P.exams[p.exam].title, exam: '/exam/' });
}
const web = {
  title: P.title,
  blocks: blocks.map((b) => ({ ...b, exam: '/exam/' })),
  tracks: line.map((t) => ({ id: t.id, name: t.name, ...(t.prefix ? { prefix: t.prefix } : {}), short: t.short, color: t.color, months: t.months, about: t.about,
    lessons: [...lessonsOf(t.id).map((l) => ({ n: l.n, title: l.title, ...(l.hw ? { hw: l.hw } : {}), ready: true, ...(hasSelf(l.id) ? { self: true } : {}) })), ...(exams[t.id] || [])] })),
};
const webOut = process.argv[2];
if (webOut) fs.writeFileSync(webOut, `/* Собрано из данных курса (scripts/export-course.mjs): не править руками */\nwindow.COURSE = ${JSON.stringify(web)};\nwindow.COURSE_SECOND = ${JSON.stringify(Object.fromEntries([...Object.entries(second).map(([id, s]) => [id, { track: s.track, n: s.n, title: s.title }]), ...topics.flatMap((t) => t.lessons.map((l) => [l.id, { track: 'plus', n: l.n, title: l.title, name: l.name }]))]))};\nwindow.COURSE_PLUS = ${JSON.stringify(topics)};\n`);
console.log('✓ engine/course.json: ' + server.tracks.map((t) => t.id + ' ' + t.lessons.length).join(', ') + (webOut ? ' · ' + path.relative(ROOT, webOut) : ''));
