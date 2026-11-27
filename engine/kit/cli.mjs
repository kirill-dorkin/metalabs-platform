// Команды методиста (docs/ENGINE-TZ.md, разделы 3 и 14):
//   npm run kit -- check courses/fullstack          проверить пакет: список ошибок простыми словами
//   npm run kit -- build courses/fullstack          проверить и собрать engine/kit/packs/<курс>.json (его читает сервер)
//   npm run kit -- report courses/fullstack [урок]  что мешает стандарту: по каждому уроку минуты, навыки, упражнения
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSource } from './source.mjs';
import { compile } from './pack.js';
import { withScenes } from './explain.js';
import { errorsOf } from './check.js';
import { frame, fit } from './plan.js';
import { sum, round1 } from './standard.js';
import { runSandbox } from '../sandbox/index.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const packFile = (id) => path.join(HERE, 'packs', id + '.json');
// «Что покажет код»: запуск в песочнице (отдельный процесс без файлов и сети), как код учеников
export const run = (code) => { const r = runSandbox({ code, lang: 'js', checks: [] }); return r.error ? ['Ошибка: ' + r.error] : r.logs; };

export async function build(dir) {
  const src = withScenes(await readSource(dir)); // урок из списка навыков: сцены из карточек объяснения
  return { src, ...compile(src, { run }) };
}

// Отчёт по урокам: сколько минут обязательного объяснения, на сколько перегружен, сколько навыков и упражнений
export function report(src) {
  const max = frame(src.course.lesson).presentationMax;
  return src.lessons.map((l0) => {
    const l = { ...l0, scenes: l0.scenes || [] }; // урок-проект второго месяца может быть ещё без слайдов
    const must = round1(sum(l.scenes.filter((s) => s.must).map((s) => s.minutes)));
    const per = l.skills.map((id) => l.items.filter((it) => it.skill === id).length);
    return {
      id: l.id, legacy: !!l.legacy, must, all: round1(sum(l.scenes.map((s) => s.minutes))), over: fit(l.scenes, { budget: max }).over,
      skills: l.skills.length, items: l.items.length, thin: per.filter((n) => n < 2).length, unlinked: l.scenes.filter((s) => s.must && !s.skills.length && s.role !== 'recall').length,
    };
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [cmd, dir, only] = process.argv.slice(2);
  if (!['check', 'build', 'report'].includes(cmd) || !dir) { console.log('npm run kit -- check | build | report <папка курса> [урок]'); process.exit(2); }
  const { src, pack, issues } = await build(dir);
  const errors = errorsOf(issues), warns = issues.filter((i) => i.level === 'warn');
  if (cmd === 'report') {
    const rows = report(src).filter((r) => !only || r.id === only);
    console.log('урок      обязат. всего  лишние навыков упражн. мало-упр. сцен-без-навыка');
    for (const r of rows) console.log(r.id.padEnd(9), String(r.must).padStart(6), String(r.all).padStart(6), String(r.over || '').padStart(7), String(r.skills).padStart(7), String(r.items).padStart(7), String(r.thin || '').padStart(9), String(r.unlinked || '').padStart(8), r.legacy ? '' : ' новый стандарт');
    console.log(`\nуроков: ${rows.length} · перегружены: ${rows.filter((r) => r.over).length} · в новом стандарте: ${rows.filter((r) => !r.legacy).length}`);
    if (only) for (const i of issues.filter((x) => x.where.startsWith(only))) console.log(`  ${i.level === 'error' ? '✖' : '·'} ${i.where}: ${i.text}`);
    process.exit(0);
  }
  for (const i of errors) console.log(`✖ ${i.where}: ${i.text}`);
  if (cmd === 'check') for (const i of warns) console.log(`· ${i.where}: ${i.text}`);
  console.log(`${errors.length ? '✖' : '✓'} ${src.course.title}: уроков ${src.lessons.length}, навыков ${src.skills.length}, упражнений ${sum(src.lessons.map((l) => l.items.length))} · ошибок ${errors.length}, замечаний ${warns.length}`);
  if (errors.length) process.exit(1);
  if (cmd === 'build') {
    fs.mkdirSync(path.dirname(packFile(pack.id)), { recursive: true });
    fs.writeFileSync(packFile(pack.id), JSON.stringify(pack) + '\n');
    fs.writeFileSync(packFile(pack.id + '.report'), JSON.stringify({ lessons: report(src), issues, max: frame(src.course.lesson).presentationMax }) + '\n');
    console.log(`собран ${path.relative(process.cwd(), packFile(pack.id))} (${Math.round(fs.statSync(packFile(pack.id)).size / 1024)} КБ): пунктов карты ${pack.roadmap.length}`);
  }
}
