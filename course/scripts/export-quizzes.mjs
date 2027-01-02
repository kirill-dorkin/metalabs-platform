// Собирает тесты уроков (track/NN/quiz.json) в один банк. Платформа вызывает его при сборке (scripts/build-site.mjs)
// со своим путём: engine/banks/lessons.json. Путь по умолчанию остался от старого сайта ml-quiz.
//   node scripts/export-quizzes.mjs [путь к банку]
// Слайд в вопросе — номер, id, метка (s.tag) или раздел слайда: id надёжнее всего, если слайды переставят.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// ml-quiz лежит внутри папки курса (с 30.10.2026); старое место — рядом с ней
const OUT = process.argv[2] || [path.join(ROOT, 'ml-quiz'), path.join(ROOT, '..', 'ml-quiz')].map((d) => path.join(d, 'bank', 'quizzes.json')).find((f) => fs.existsSync(path.dirname(f))) || path.join(ROOT, 'ml-quiz', 'bank', 'quizzes.json');
// htmlx: уроки второго месяца HTML&CSS (#14–26), адрес htmlx/14 (27.11)
const TRACKS = { html: 'HTML&CSS', htmlx: 'HTML&CSS', git: 'Git', js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS', plus: 'По выбору' };


const lessons = [];
const problems = [];
for (const track of Object.keys(TRACKS)) {
  const dir = path.join(ROOT, track);
  if (!fs.existsSync(dir)) continue;
  for (const nn of fs.readdirSync(dir).sort()) {
    const qfile = path.join(dir, nn, 'quiz.json');
    if (!fs.existsSync(qfile)) continue;
    const id = track + '/' + nn;
    const lctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(dir, nn, 'lesson.js'), 'utf8'), lctx);
    const L = lctx.window.LESSON;
    const quiz = JSON.parse(fs.readFileSync(qfile, 'utf8'));
    const slideOf = (ref) => {
      if (ref === undefined || ref === null) return null;
      if (typeof ref === 'number') return ref;
      // как в презентации (engine.js fromHash): id слайда → метка → раздел
      const k = String(ref).trim().toLowerCase();
      let i = -1;
      for (const f of ['id', 'tag', 'section']) { i = L.slides.findIndex((s) => String(s[f] || '').toLowerCase() === k); if (i >= 0) break; }
      if (i === -1) problems.push(id + ': нет слайда с id, меткой или разделом «' + ref + '»');
      return i === -1 ? null : i + 1;
    };
    const seen = new Set();
    const questions = quiz.questions.map((q) => {
      const where = id + ' · ' + q.id;
      if (seen.has(q.id)) problems.push(where + ': повтор id');
      seen.add(q.id);
      if (!quiz.skills[q.skill]) problems.push(where + ': нет навыка «' + q.skill + '» в skills');
      if (!['single', 'multi'].includes(q.type)) problems.push(where + ': тип ' + q.type);
      const correct = [].concat(q.correct);
      if (!correct.length || correct.some((c) => !Number.isInteger(c) || c < 0 || c >= q.options.length)) problems.push(where + ': correct вне вариантов');
      if (q.type === 'single' && correct.length !== 1) problems.push(where + ': у single один ответ');
      if (!q.explain) problems.push(where + ': нет объяснения');
      if (new Set(q.options).size !== q.options.length) problems.push(where + ': одинаковые варианты');
      return { ...q, slide: slideOf(q.slide) };
    });
    lessons.push({ id, track, n: L.n, title: (L.tech || TRACKS[track]) + ' #' + (L.no || L.n) + '. ' + L.title, skills: quiz.skills, questions });
  }
}

if (problems.length) {
  console.error('✗ Ошибки в тестах:\n  ' + problems.join('\n  '));
  process.exit(1);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ slidesUrl: process.env.SLIDES_BASE ?? '', lessons }, null, 1));
console.log('✓ Тестов: ' + lessons.length + ', вопросов: ' + lessons.reduce((n, l) => n + l.questions.length, 0) + ' → ' + OUT);
