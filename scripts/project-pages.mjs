// Страницы проекта урока после каждого шага (SPEC.md §7.40). HTML и JavaScript собирает сама страница /project/ из файлов; TypeScript и React
// браузер не понимает, их переводит сборка сайта: dist/<урок>/project/run.json (по записи на каждый шаг, от «ничего» до «всё»).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, assemble, shim } from '../web/project/parts.js';
import { pageDoc } from '../web/app/page-doc.js';
import { livePage } from '../web/app/react-check.js';
import { compile } from '../server/services/react-check.js';
import { recordedPage } from '../web/project/recorded.js';
import { recorded } from './record-project.mjs';

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web');
const read = (dir) => {
  const P = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8'));
  return { P, parsed: Object.fromEntries(P.files.map((f) => [f, parse(fs.readFileSync(path.join(dir, f), 'utf8'))])) };
};
const steps = (P) => [...P.steps.keys(), P.steps.length];

// null — проект собирает сама страница
export async function runOf(dir) {
  const { P, parsed } = read(dir), entry = ['src/main.tsx', 'src/main.ts'].find((f) => parsed[f]);
  if (!entry || recorded(P)) return null;
  const html = assemble(parsed, 99)['index.html'];
  const page = { entry, title: P.title, body: html.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1].replace(/<script[\s\S]*?<\/script>/gi, '').trim() };
  return Promise.all(steps(P).map(async (k) => {
    const files = await compile(assemble(parsed, k), entry);
    if (files.errors.length) throw new Error(`${dir}, после шага ${k}: ${files.errors[0].file}:${files.errors[0].line} ${files.errors[0].text}`);
    return { ...page, files };
  }));
}

// страницы целиком — для проверки (scripts/check-project.mjs)
export async function pagesOf(dir) {
  const run = await runOf(dir);
  if (run) return Promise.all(run.map((x) => livePage(x, async (url) => fs.readFileSync(path.join(WEB, url), 'utf8'))));
  const { P, parsed } = read(dir);
  if (recorded(P)) { const rec = JSON.parse(fs.readFileSync(path.join(dir, 'answers.json'), 'utf8')).steps; return rec.map((x, k) => recordedPage(P.title, x, rec[k - 1])); }
  return steps(P).map((k) => { const files = assemble(parsed, k); return pageDoc({ files, name: 'index.html', base: '' }).replace('<base href="">', shim(files)); });
}
