// Проект урока целиком: загрузить файлы и собрать страницу после шага n. Нужен странице набора (project.js) и слайду урока
// (course/engine/engine.js: справа живой готовый проект)
import { pageDoc } from '/app/page-doc.js';
import { parse, assemble, shim } from '/project/parts.js';

export const baseOf = (lesson) => `/${lesson}/project/`;
const load = (url) => fetch(url, { signal: AbortSignal.timeout?.(35_000) }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });

// → { P: project.json, parsed: { файл: части }, run: собранные шаги TypeScript и React или null, rec: записанные ответы сервера и Git или null }
export async function loadProject(lesson) {
  const base = baseOf(lesson), P = JSON.parse(await load(base + 'project.json'));
  const parsed = Object.fromEntries(await Promise.all(P.files.map(async (f) => [f, parse(await load(base + f))])));
  const run = P.files.includes('index.html') && P.files.some((f) => /\.tsx?$/.test(f)) ? JSON.parse(await load(base + 'run.json')) : null; // их переводит сборка сайта
  const rec = P.files.includes('requests.http') || P.commands || P.shell ? JSON.parse(await load(base + 'answers.json')).steps : null; // сервер и Git: запись
  return { lesson, P, parsed, run, rec };
}

export async function pageAfter({ lesson, P, parsed, run, rec }, n = P.steps.length) {
  if (rec) return (await import('/project/recorded.js')).recordedPage(P.title, rec[n], rec[n - 1]);
  if (run) return (await import('/app/react-check.js')).livePage(run[n]);
  const files = assemble(parsed, n);
  return pageDoc({ files, name: 'index.html', base: location.origin + baseOf(lesson) }).replace(/<base [^>]*>/, (m) => m + shim(files));
}
