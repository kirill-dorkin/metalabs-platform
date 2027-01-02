// Проект урока целиком: загрузить файлы и собрать страницу после шага n. Нужен странице набора (project.js) и слайду урока
// (course/engine/engine.js: справа живой готовый проект)
import { pageDoc } from '/app/page-doc.js';
import { highlight, codeInText, fileLang } from '/app/core.js';
import { makeZip } from '/app/zip-make.js'; // сразу, а не по нажатию: «Скачать проект» работает и без сети
import { parse, assemble, shim, nameSet, markNames, urlOf } from '/project/parts.js';
import { folderOf } from '/project/start.js';

export const baseOf = (lesson) => `/${lesson}/project/`;
const load = (url) => fetch(url, { signal: AbortSignal.timeout?.(35_000) }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });

// → { P: project.json, parsed: { файл: части }, run: собранные шаги TypeScript и React или null, rec: записанные ответы сервера и Git или null }
export async function loadProject(lesson) {
  const base = baseOf(lesson), P = JSON.parse(await load(base + 'project.json'));
  const parsed = Object.fromEntries(await Promise.all(P.files.map(async (f) => [f, parse(await load(base + urlOf(f)))])));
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

// код и имена из файлов проекта внутри пояснения: цветные, как в файле → (фраза, файл) → HTML
const paintName = (w) => { const h = highlight(w, 'js'); return `<code class="pj-name">${h.includes('<span') ? h : `<span class="tk-sel">${h}</span>`}</code>`; };
export function painter(parsed) {
  const names = nameSet(Object.entries(parsed).filter(([f]) => !/\.md$/.test(f)).flatMap(([, parts]) => parts.map((p) => p.text)));
  return (t, file) => markNames(codeInText(t, !file || /^(html|css)$/.test(fileLang(file)) ? undefined : fileLang(file)), names, paintName);
}

// собранный проект архивом; папка в нём называется так же, как в команде mkdir на уроке
export function saveZip(P, parsed) {
  const a = document.createElement('a'), dir = folderOf(P.title);
  a.href = URL.createObjectURL(makeZip(Object.fromEntries(Object.entries(assemble(parsed, P.steps.length)).map(([f, t]) => [`${dir}/${f}`, t]))));
  a.download = dir + '.zip';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
