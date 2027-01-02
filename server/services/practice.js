// Автопроверка практики по архиву (SPEC.md, модуль 12). Четыре режима: вёрстка (проверка урока teacher/<part>-check.js
// на файлах ученика, код ученика не выполняется), JavaScript (код ученика выполняется в песочнице, gradeJs), Git (gradeGit)
// и React (страница ученика в песочнице, react-check.js).
// Везде — сравнение с эталоном по шагам ТЗ. Подробно: docs/code/07b-proverki-i-pesochnica.md, раздел 7б.7.
// Ученику: шаги ✓ / ✗ / «сверка в браузере», у первого несделанного — что проверить (без готового решения);
//   после трёх попыток подряд на одном шаге — подсказка подробнее (Как / Подсказка / Проверьте из ТЗ). Решение — никогда.
// Против подбора наугад: не чаще раза в 30 секунд с устройства; попытки видны преподавателю.
// По ссылке группы попытка сохраняется за учеником (устройство → ученик), иначе — проверка без сохранения.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { runMarkup, compareSteps } from '../../engine/markup-check.js';
import { runJs, alignSteps, extraLines } from '../../engine/js-check.js';
import { gitFacts, hasFact, inside } from '../../engine/git-facts.js';
import { canon, idsOf } from '../../engine/lessons.js';
import { projectRoot, TEXT_EXT, safePath, LIMITS } from '../zip.js';
import { staticChecks, gradeStatic } from './static-check.js';
import * as groups from './groups.js';
import { meetingOf } from './attendance.js';
import { reactChecks, gradeReact } from './react-check.js';

export const PARTS = ['joint', 'solo', 'homework'];
export const EVERY_MS = 30_000;
export const DETAIL_AFTER = 3;

const BEFORE = 'homework:before';
let CHECKS = null;
function checks() {
  if (!CHECKS) {
    try { CHECKS = JSON.parse(fs.readFileSync(new URL('../../engine/practice-checks.json', import.meta.url), 'utf8')); } catch { CHECKS = {}; }
    // практики Git — отдельным файлом (собирается вручную: нужны bash и git) — scripts/export-git.mjs
    try { for (const [id, parts] of Object.entries(JSON.parse(fs.readFileSync(new URL('../../engine/git-checks.json', import.meta.url), 'utf8')))) CHECKS[id] = { ...(CHECKS[id] || {}), ...parts }; } catch { /* нет файла */ }
    // прежние версии домашних (01.01, scripts/freeze-homework.mjs): отдельной частью «homework:before», наружу их не показываем
    let before = {};
    try { before = JSON.parse(fs.readFileSync(new URL('../../engine/homework-before.json', import.meta.url), 'utf8')); } catch { /* ничего не меняли */ }
    for (const [store, to] of [['practice', CHECKS], ['git', CHECKS], ['react', reactChecks()], ['static', staticChecks()]]) for (const [id, t] of Object.entries(before[store] || {})) if (to[id]) to[id] = { ...to[id], [BEFORE]: t };
    // практики React — scripts/export-react.mjs
    for (const [id, parts] of Object.entries(reactChecks())) CHECKS[id] = { ...(CHECKS[id] || {}), ...Object.fromEntries(Object.entries(parts).map(([part, t]) => [part, { ...t, mode: 'react' }])) };
    // Node и Nest: проверка по коду, код не выполняется (scripts/export-static.mjs, server/services/static-check.js)
    for (const [id, parts] of Object.entries(staticChecks())) CHECKS[id] = { ...(CHECKS[id] || {}), ...parts };
  }
  return CHECKS;
}

function taskOf(lessonId, part) {
  const t = checks()[canon(lessonId)]?.[part];
  if (!t) throw new HttpError(404, 'Для этой практики автопроверки пока нет');
  return t;
}

// Какие практики урока проверяются (без эталона) — для кнопки «Проверить работу»
export function available(lessonId) {
  const l = checks()[canon(lessonId)] || {};
  // что сделать, как и что проверить: те же строки, что в ТЗ заготовки (она открыта всем), для страницы «Практика в браузере».
  // У JavaScript и TypeScript «проверить» это вывод консоли: строка под строкой, как в самой консоли (02.01)
  const seen = (t, s) => (t.mode === 'js' && t.want.filter((w) => w.step === s.n).map((w) => w.text).join('\n')) || s.see;
  // Письменные вопросы лежат в конце файла: в браузере ученик видит шаги, а до конца кода может не долистать (02.01)
  const what = (t, s) => (t.ask && s === t.steps.at(-1) ? `${s.what || ''} Потом ответьте на вопросы: они в конце файла ${t.ask}, в комментарии.`.trim() : s.what);
  return Object.fromEntries(Object.entries(l).filter(([part]) => part !== BEFORE).map(([part, t]) => [part, { mode: t.mode || 'markup', steps: t.steps.map((s) => ({ ...s, what: what(t, s), see: seen(t, s) })).map(({ n, title, checked, what, how, hint, see, file }) => ({ n, title, checked, ...(file ? { file } : {}), ...(what ? { what } : {}), ...(how ? { how } : {}), ...(hint ? { hint } : {}), ...(see ? { see } : {}) })), files: t.files }]));
}

// сколько шагов проверяются сами: «сдано полностью» считают по ним, остальные ученик сверяет сам (27.12)
export const checkedOf = (t) => (t?.steps || []).filter((s) => s.checked).length;

// Файлы из формы (не архив): { 'index.html': '…', 'img/a.svg': '' } — те же правила путей и объёмов, что у архива
export function fromList(list) {
  if (!list || typeof list !== 'object' || Array.isArray(list)) throw new HttpError(400, 'Нет файлов');
  const out = {};
  let total = 0, n = 0;
  for (const [k, v] of Object.entries(list)) {
    const name = safePath(k);
    if (!name) continue;
    if (++n > LIMITS.files) throw new HttpError(413, 'Больше 200 файлов — отправьте только папку практики');
    const text = TEXT_EXT.test(name) ? String(v ?? '') : '';
    total += text.length;
    if (total > LIMITS.total) throw new HttpError(413, 'Файлы слишком большие');
    out[name] = text;
  }
  return out;
}

// JavaScript: script.js ученика → песочница → вывод консоли против «Проверки» ТЗ (её строки ученик и так видит в ТЗ)
async function gradeJs(t, rawFiles) {
  const names = Object.keys(rawFiles).filter((f) => /\.(m?js|ts)$/i.test(f) && !/\.d\.ts$/i.test(f));
  const want = t.entry || 'script.js';
  const re = new RegExp('(^|/)' + want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i');
  const main = names.filter((f) => re.test(f)).sort((a, b) => a.split('/').length - b.split('/').length)[0] || (!t.entry && names.length === 1 ? names[0] : null);
  const skipAll = () => t.steps.map((s) => ({ n: s.n, title: s.title, state: s.checked ? 'bad' : 'skip' }));
  if (!main || !String(rawFiles[main]).trim()) {
    return { steps: skipAll(), done: 0, total: t.steps.filter((s) => s.checked).length, first: null, notes: [`Не нашли ${want}: выберите ${want} из папки задания или сожмите всю папку в .zip`], empty: true };
  }
  // модули: все .js из папки главного файла, пути — от неё
  let code = rawFiles[main];
  if (t.entry) {
    const root = main.slice(0, main.length - want.length);
    code = Object.fromEntries(names.filter((f) => f.startsWith(root)).map((f) => [f.slice(root.length), rawFiles[f]]));
    code[want] = rawFiles[main];
  }
  const run = await runJs(t, code);
  // прислали не все файлы задания (02.01: один main.ts без types.ts стирал прежнюю пятёрку двойкой): это не оценка
  const gone = /Не найден файл (\S+)/.exec(run.error || ''), lack = gone && t.files.find((f) => f === gone[1] || f.replace(/\.\w+$/, '') === gone[1]);
  if (lack) return { steps: skipAll(), done: 0, total: t.steps.filter((s) => s.checked).length, first: null, notes: [`Не хватает файла ${lack}. Пришлите все файлы задания сразу (${t.files.join(', ')}) или сожмите папку задания в .zip`], empty: true };
  const al = Object.fromEntries(alignSteps(t.want, run.logs).map((x) => [x.n, x]));
  const extra = extraLines(t.want, run, t.steps);
  for (const [n, x] of extra) if (al[n]?.ok) { const list = t.want.filter((w) => w.step === n).map((w) => w.text); al[n] = { ok: false, missing: list, got: [...list, ...x.lines] }; } else extra.delete(n);
  const steps = t.steps.map((s) => (!s.checked || !al[s.n] ? { n: s.n, title: s.title, state: 'skip' } : { n: s.n, title: s.title, state: al[s.n].ok ? 'ok' : 'bad' }));
  const total = steps.filter((s) => s.state !== 'skip').length, done = steps.filter((s) => s.state === 'ok').length;
  // код не запустился совсем: исправить надо ошибку (она в notes), а не шаг 1, который, может быть, написан верно (02.01)
  const fb = run.error && !run.logs.length ? null : steps.find((s) => s.state === 'bad');
  const few = (list) => (list.length > 6 ? [...list.slice(0, 6), '…'] : list);
  let first = null;
  if (fb) {
    const st = t.steps.find((s) => s.n === fb.n), a = al[fb.n];
    first = { n: st.n, title: st.title, what: st.what, file: main, labels: [], expected: few(a.missing), mine: few(a.got), more: { how: st.how, hint: st.hint, see: '' } };
  }
  const err = run.error && /timed out|слишком долго/i.test(run.error) ? 'Код выполнялся слишком долго — похоже на бесконечный цикл (проверьте условие while / for).' : run.error;
  const notes = err ? [/бесконечный/.test(err) ? err : explainError(err, run.late, run.at)] : [];
  for (const [n, x] of extra) notes.push(`Шаг ${n}: в консоли есть лишняя строка «${x.lines[0]}», ${x.why}.`);
  if (run.reloaded) notes.push('Форма отправилась без event.preventDefault(): в браузере страница перезагрузится, и всё пропадёт.');
  if (/^ts\//.test(t.id)) notes.push('Типы здесь не проверяются — только вывод. Запустите у себя «npm run check»: должно быть 0 ошибок.');
  // вывод консоли ученика (его же программы): у TypeScript в браузере его больше негде увидеть (страница «Практика в браузере»)
  return { steps, done, total, first, notes, ...(run.crashed ? { crashed: true } : {}), logs: (run.logs || []).slice(0, 60).map((x) => String(x).slice(0, 300)) };
}

// Git: история из папки .git ученика → факты (коммиты, файлы в последнем коммите, .gitignore, ветки, GitHub) против эталона
function gradeGit(t, rawFiles) {
  const head = Object.keys(rawFiles).filter((f) => /(^|\/)\.git\/HEAD$/.test(f)).sort((a, b) => a.length - b.length)[0];
  const skipAll = () => t.steps.map((s) => ({ n: s.n, title: s.title, state: s.checked ? 'bad' : 'skip' }));
  const total0 = t.steps.filter((s) => s.checked).length;
  if (!head) return { steps: skipAll(), done: 0, total: total0, first: null, notes: ['В архиве нет скрытой папки .git: сожмите папку задания целиком (Git хранит историю в .git; на Mac — «Сжать», на Windows — «Отправить → Сжатая ZIP-папка»)'], empty: true };
  const root = head.slice(0, head.length - 'HEAD'.length);
  const git = {};
  for (const [k, v] of Object.entries(rawFiles)) if (k.startsWith(root) && Buffer.isBuffer(v)) git[k.slice(root.length)] = v;
  let facts, push, read, ahead;
  const NOT = 'в файле из последнего коммита этого нет: исправьте файл и сделайте коммит';
  try { ({ facts, push, read, ahead } = gitFacts(git, { absent: t.absent || [] })); }
  catch (e) { return { steps: skipAll(), done: 0, total: total0, first: null, notes: ['Не получилось прочитать историю Git: ' + String(e.message || e) + '. Сожмите папку заново, без пароля.'] }; }
  const miss = new Map();
  const add = (n, text) => (miss.get(n) || miss.set(n, []).get(n)).push(text);
  const has = (w, x) => (w.re ? inside(w, x.read) : hasFact(w.text, x.facts)), lost = t.want.filter((w) => !has(w, { facts, read }));
  // сделано, но не забрано: забыт git pull (02.01). Такие шаги верны, кроме последнего из них: у него один совет, а не «исправьте файл»
  const from = ahead.find((x) => lost.some((w) => has(w, x))), wait = from ? lost.filter((w) => has(w, from)) : [], pull = wait.length ? Math.max(...wait.map((w) => w.step)) : 0;
  if (pull) add(pull, 'pull');
  for (const w of lost) {
    if (wait.includes(w) || (pull && push && !push.ahead.length && /^отправлено на GitHub/.test(w.text))) continue;
    // репозиторий на GitHub уже есть, не отправлено последнее (02.01): это шаг последнего коммита, а не «создайте репозиторий»
    const last = push && /^отправлено на GitHub/.test(w.text) && (t.want.find((x) => push.ahead.some((c) => hasFact(x.text, ['коммит: ' + c]))) || t.want.filter((x) => x.text.startsWith('коммит: ')).sort((a, b) => b.step - a.step)[0]);
    add(last ? last.step : w.step, last ? 'отправлено на GitHub: последний коммит' : w.text);
  }
  const steps = t.steps.map((s) => (!s.checked ? { n: s.n, title: s.title, state: 'skip' } : { n: s.n, title: s.title, state: miss.has(s.n) ? 'bad' : 'ok' }));
  const total = steps.filter((s) => s.state !== 'skip').length, done = steps.filter((s) => s.state === 'ok').length;
  const fb = steps.find((s) => s.state === 'bad' && (!pull || s.n === pull));
  const sent = push && [push.ahead.length ? `не отправлен коммит «${push.ahead[0]}»` : '', push.behind ? 'на GitHub есть коммит, которого нет у вас: сначала git pull' : '', push.ahead.length ? 'сделайте git push' : ''].filter(Boolean).join(', ');
  const mine = (kinds) => facts.filter((f) => kinds.has(f.slice(0, f.indexOf(':')))).map((f) => (sent && f.startsWith('отправлено на GitHub') ? sent : f));
  const text = (n) => (miss.get(n).some((x) => t.want.some((w) => w.re && w.text === x)) ? [NOT] : []);
  let first = null;
  if (pull) {
    const st = t.steps.find((s) => s.n === pull), here = facts[0].replace('сейчас на ветке: ', '');
    const what = (/^(main|master)$/.test(from.name) ? `Вся работа в ветке ${from.name}, а открыта ветка ${here}: перейдите командой git switch ${from.name}` : from.name ? `Ваши коммиты есть в ветке ${from.name}, а в ${here} их нет. Влейте Pull Request на GitHub, если он ещё открыт, потом в ветке ${here} сделайте git pull` : `На GitHub есть коммит, которого нет у вас в ветке ${here}: сделайте git pull${push?.ahead.length ? ', потом git push' : ''}`) + ' и сожмите папку ещё раз';
    first = { n: st.n, title: st.title, what, file: 'TASK.md', labels: [], expected: [], mine: [], more: { how: '', hint: '', see: '' } };
  } else if (fb) {
    const st = t.steps.find((s) => s.n === fb.n);
    // что ждали — из задания (сообщение коммита, файл, ветка — они названы в TASK.md), что есть у ученика — того же вида
    const kinds = new Set(miss.get(fb.n).map((x) => x.slice(0, x.indexOf(':'))));
    first = { n: st.n, title: st.title, what: st.what, file: 'TASK.md', labels: [], expected: miss.get(fb.n).slice(0, 4), mine: [...text(fb.n), ...mine(kinds)].slice(0, 4), more: { how: st.how, hint: st.hint, see: st.see } };
  }
  return { steps, done, total, first, notes: [] };
}

// Ошибка из песочницы → что это значит и что проверить (по-русски); исходный текст браузера — в скобках, как в консоли
export function explainError(err, late = false, at = null) {
  const end = late ? '. Остальной код выполнился.' : /^SyntaxError|: SyntaxError/.test(String(err)) ? '. Поэтому код не запустился.' : '. Дальше этого места код не выполнился.';
  const e = String(err || ''), where = at ? `${at.file}, строка ${at.line}: ` : '';
  const msg = e.replace(/^(Error|TypeError|ReferenceError|SyntaxError|RangeError):\s*/, '');
  let m, why = null;
  if (/нет export|Не найден файл|^Путь в import/.test(msg)) return 'Ошибка в коде: ' + where + msg.replace(/^[\w.\/-]+:\s*SyntaxError:\s*/, '') + (/^Не найден файл/.test(msg) && !/полное имя/.test(msg) ? ': проверьте имя и папку или пришлите и этот файл' : '') + end;
  else if ((m = msg.match(/^(\S+) is not defined/))) why = `«${m[1]}» не объявлено: проверьте имя (большие и маленькие буквы) и import`;
  else if ((m = msg.match(/Cannot read propert(?:y|ies) of (undefined|null)(?: \(reading '(.+?)'\))?/))) why = `Код берёт ${m[2] ? '«.' + m[2] + '»' : 'свойство'} у ${m[1]}: значение не задано — проверьте, что переменная объявлена, получила значение${m[1] === 'null' ? ' и элемент нашёлся на странице (селектор)' : ' (и пришла через import)'}`;
  else if ((m = msg.match(/^(\S+) is not a function/))) why = `«${m[1]}» — не функция: проверьте имя, что функция объявлена и импортирована`;
  else if ((m = msg.match(/Cannot access '(.+?)' before initialization/))) why = `«${m[1]}» используется раньше, чем объявлено: перенесите объявление (class, const или let) выше`;
  else if (/Assignment to constant variable/.test(msg)) why = 'Значение const нельзя заменить — объявите через let';
  else if ((m = msg.match(/Identifier '(.+?)' has already been declared/))) why = `«${m[1]}» объявлено дважды — оставьте одно объявление`;
  else if (/SyntaxError|Unexpected token|Unexpected end of input|missing \) after/.test(e)) why = 'Синтаксическая ошибка: пропущена или лишняя скобка, кавычка или запятая (бывает и строкой выше)' + (at ? '' : ((m = msg.match(/^([\w.\/-]+\.(?:m?js|ts)):/)) ? ` — в файле ${m[1]}` : ''));
  return 'Ошибка в коде: ' + where + (why ? why + ' (браузер: ' + msg.replace(/^[\w.\/-]+:\s*/, '') + ')' : e) + end;
}

// Прислали весь урок (папки joint, solo, homework) — проверяем ту практику, которую сдают, а не первую по алфавиту (27.12)
export function onlyPart(files, part) {
  const inside = (p) => Object.keys(files).filter((f) => new RegExp('(^|/)' + p + '/').test(f));
  if (!inside(part).length || !PARTS.some((p) => p !== part && inside(p).length)) return files;
  return Object.fromEntries(inside(part).map((f) => [f, files[f]]));
}

// Какое домашнее прислали: новое или скачанное до переделки. Узнаём по названиям шагов, они стоят в файле ученика.
// Не понять (комментарии стёрты, прислана часть файлов): 'both' — проверим по обоим. Прежняя версия, только если по ней сделано всё:
// иначе ученик увидит шаги, которых нет в его задании (02.01)
export function versionOf(now, before, files) {
  const text = Object.values(files).filter((x) => typeof x === 'string').join('\n');
  const hits = (t) => t.steps.filter((s) => text.includes(`ШАГ ${s.n} · ${s.title}`)).length / t.steps.length;
  const a = hits(now), b = hits(before);
  return a === b ? 'both' : a > b ? 'now' : 'before';
}

// Проверка без сохранения → { steps, done, total, first, notes }
export async function grade(lessonId, part, rawFiles) {
  const before = part === 'homework' && checks()[canon(lessonId)]?.[BEFORE];
  if (!before) return gradeAs(lessonId, part, rawFiles);
  const v = versionOf(taskOf(lessonId, part), before, onlyPart(rawFiles, part));
  if (v !== 'both') return gradeAs(lessonId, v === 'now' ? part : BEFORE, rawFiles);
  const [a, b] = [await gradeAs(lessonId, part, rawFiles), await gradeAs(lessonId, BEFORE, rawFiles)];
  return b.total && b.done === b.total && a.done < a.total ? b : a;
}
async function gradeAs(lessonId, part, rawFiles) {
  const t = taskOf(lessonId, part);
  // «Блокнот» Windows ставит в начало файла невидимый знак \uFEFF: в браузере он не мешает, не должен и здесь
  rawFiles = Object.fromEntries(Object.entries(onlyPart(rawFiles, part.split(':')[0])).map(([f, x]) => [f, typeof x === 'string' && x[0] === '\uFEFF' ? x.slice(1) : x]));
  if (t.mode === 'js') return gradeJs(t, rawFiles);
  if (t.mode === 'git') return gradeGit(t, rawFiles);
  if (t.mode === 'react') return gradeReact(lessonId, part, rawFiles);
  if (t.mode === 'static') return gradeStatic(canon(lessonId), part, rawFiles);
  const { files } = projectRoot(rawFiles);
  const lack = (note) => ({ steps: t.steps.map((s) => ({ n: s.n, title: s.title, state: s.checked ? 'bad' : 'skip' })), done: 0, total: t.steps.filter((s) => s.checked).length, first: null, notes: [note], empty: true });
  const send = `Пришлите все файлы задания сразу (${t.files.join(', ')}) или сожмите папку задания в .zip`;
  if (files['index.html'] === undefined) return lack(`Не хватает файла index.html. ${send}`);
  if (!files['index.html'].trim()) return lack('Файл index.html пустой');
  let got;
  // картинки и страницы заготовки школа раздала сама: ссылка на них верная, даже если файл не прислали (practice-checks.json, given)
  try { got = runMarkup(files, t.check, { timeout: 2000, given: t.given || taskOf(lessonId, part.split(':')[0]).given }); } catch (e) { throw new HttpError(422, String(e.message || e)); }
  if (got.missing.length) return lack(`Не хватает файла ${[...new Set(got.missing)].join(', ')}. ${send}`); // прислали не всё (02.01): верную ссылку называли ошибкой и ставили 2–3
  // шаги размечены при сборке (не в проверке) — строка ученика относится к тому же шагу, что строка эталона на её месте
  const lines = /\bstep\(\d+\)/.test(t.check) ? got.lines : got.lines.map((l, i) => ({ ...l, step: (t.want[i] || t.want[t.want.length - 1] || { step: 0 }).step }));
  const cmp = Object.fromEntries(compareSteps(t.want, lines).map((x) => [x.n, x]));
  const steps = t.steps.map((s) => {
    if (!s.checked || !cmp[s.n]) return { n: s.n, title: s.title, state: 'skip' };
    return { n: s.n, title: s.title, state: cmp[s.n].ok ? 'ok' : 'bad', bad: cmp[s.n].ok ? undefined : cmp[s.n].bad };
  });
  const total = steps.filter((s) => s.state !== 'skip').length;
  const done = steps.filter((s) => s.state === 'ok').length;
  const firstBad = steps.find((s) => s.state === 'bad');
  let first = null;
  if (firstBad) {
    const st = t.steps.find((s) => s.n === firstBad.n);
    // что не совпало — названием проверки и тем, что у ученика сейчас (ожидаемое значение не показываем)
    const mine = firstBad.bad.map((b) => (b.got === null ? (b.label ? b.label + ': нет' : null) : b.got)).filter(Boolean);
    first = { n: st.n, title: st.title, what: st.what, file: st.file, labels: [...new Set(firstBad.bad.map((b) => b.label).filter(Boolean))], mine: [...new Set(mine)].slice(0, 4), more: { how: st.how, hint: st.hint, see: st.see } };
  }
  return { steps: steps.map(({ bad, ...s }) => s), done, total, first, notes: got.notes.slice(0, 6) };
}

const hashOf = (files) => crypto.createHash('sha1').update(JSON.stringify(Object.entries(files).sort())).digest('hex').slice(0, 16);

// Ученик: проверить (и сохранить попытку, если это ссылка группы)
export async function check({ lessonId, part, files, code, device, ip, student = null }, now = Date.now()) {
  if (!PARTS.includes(part)) throw new HttpError(400, 'Неизвестная практика');
  const id = canon(lessonId);
  taskOf(id, part);
  const db = await getDb();
  let room = null, meeting = null, st = null, group = null, named = null;
  // из кабинета ученика (23.11): ученик известен по личной ссылке (server/services/cabinet.js)
  if (student) { group = await groups.find(student.groupId, { cached: true }); st = group?.students.find((x) => x.id === student.id) || null; }
  if (code && !st) {
    try { ({ room, meeting } = await meetingOf(code, now)); } catch { room = null; }
    if (room && room.group_id && canon(room.lesson_id) === id) {
      group = await groups.find(room.group_id, { cached: true });
      try { st = group && device ? await groups.identify(group, { device }, null) : null; } catch { st = null; }
      // 15.11: группа без списка — ученик, который вписал фамилию и имя на этом занятии (по устройству); раньше попытка ни за кем не записывалась
      if (!st && groups.namesAllowed(group) && meeting && device) {
        const r = await db.get('SELECT name_key, full_name FROM attendance WHERE meeting_id = ? AND device = ? AND student_id IS NULL AND guest_id IS NULL ORDER BY last_seen DESC LIMIT 1', [meeting.id, String(device).slice(0, 80)]);
        if (r) named = { key: r.name_key, name: r.full_name };
      }
    }
  }
  // не чаще раза в 30 секунд: ученик — по себе, иначе — по устройству и адресу
  const who = st ? 's:' + st.id : named ? 'n:' + named.key : 'd:' + String(device || '').slice(0, 80) + ':' + (ip || '');
  const last = await db.get('SELECT at FROM practice_attempts WHERE who = ? ORDER BY at DESC LIMIT 1', [who]);
  if (last && now - Number(last.at) < EVERY_MS) {
    const wait = Math.ceil((EVERY_MS - (now - Number(last.at))) / 1000);
    throw new HttpError(429, `Следующая проверка — через ${wait} с. Пока сверьте шаг со строкой «Проверка» в ТЗ.`, { reason: 'wait', wait });
  }
  const r = await grade(id, part, files);
  // не тот архив (нет index.html / script.js) — не попытка: не записываем и не заставляем ждать 30 секунд
  // сбой самой проверки (crashed) — тоже: ученик не виноват, ноль ему не пишем
  if (r.empty || r.crashed) return { ...r, attempt: 0, saved: false, student: st ? groups.callName(st.fullName) || st.firstName || null : named ? named.name.split(' ')[1] || named.name : null, next: now };
  // подсказка подробнее — после трёх попыток подряд, застрявших на том же шаге
  let streak = 0;
  if (r.first) {
    const prev = await db.all('SELECT first_bad FROM practice_attempts WHERE who = ? AND lesson_id = ? AND part = ? ORDER BY at DESC LIMIT 10', [who, id, part]);
    for (const p of prev) { if (Number(p.first_bad) === r.first.n) streak++; else break; }
    if (streak + 1 < DETAIL_AFTER) delete r.first.more;
    else r.first.more = Object.fromEntries(Object.entries(r.first.more).filter(([, v]) => v));
  }
  await db.run(`INSERT INTO practice_attempts (id, who, group_id, meeting_id, student_id, lesson_id, part, done, total, ok_steps, first_bad, notes, files_hash, at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [crypto.randomBytes(8).toString('base64url'), who, group ? group.id : null, meeting ? meeting.id : null, st ? st.id : null, id, part, r.done, r.total,
    JSON.stringify(r.steps.filter((s) => s.state === 'ok').map((s) => s.n)), r.first ? r.first.n : null, r.notes.length, hashOf(files), now]);
  return { ...r, attempt: streak + 1, saved: !!(st || named), student: st ? groups.callName(st.fullName) || st.firstName || st.name || null : named ? named.name.split(' ')[1] || named.name : null, next: now + EVERY_MS };
}

// Преподаватель: практика группы по уроку — у каждого ученика последняя попытка по каждой части, число попыток,
// и где застряли («шаг 3 не сдали 6 из 9»). meetingId — только попытки этого занятия (живая таблица во время практики).
export async function groupView(groupId, lessonId, { meetingId = null, since = 0 } = {}) {
  const db = await getDb();
  const g = await groups.withMate(await groups.find(groupId)); // совместные группы (25.12): сводка по ученикам обеих
  if (!g) throw new HttpError(404, 'Группа не найдена');
  const id = canon(lessonId);
  const avail = available(id);
  const sids = g.students.map((s) => s.id);
  let rows, people;
  if (sids.length) {
    rows = await db.all(`SELECT student_id, part, done, total, ok_steps, first_bad, at FROM practice_attempts
      WHERE student_id IN (${sids.map(() => '?').join(', ')}) AND lesson_id = ? ${meetingId ? 'AND meeting_id = ?' : ''} AND at >= ? ORDER BY at`,
    meetingId ? [...sids, id, meetingId, since] : [...sids, id, since]); // по ученикам: после объединения групп попытки влитых — на прежней группе
    // сданное из кабинета архивом или файлами — та же автопроверка (27.12: учитель видел «—» у тех, кто сдал). На занятии — с его начала
    const from = meetingId ? Number((await db.get('SELECT started_at FROM class_meetings WHERE id = ?', [meetingId]))?.started_at) || 0 : since;
    const sent = await db.all(`SELECT student_id, part, auto, created_at FROM work_submissions
      WHERE student_id IN (${sids.map(() => '?').join(', ')}) AND lesson_id = ? AND auto IS NOT NULL AND created_at >= ?`, [...sids, id, from]);
    rows = [...rows, ...sent.map((r) => {
      const a = JSON.parse(r.auto), ok = (a.steps || []).filter((s) => s.state === 'ok').map((s) => s.n);
      return { student_id: r.student_id, part: r.part, done: a.done, total: a.total, ok_steps: JSON.stringify(ok), first_bad: a.fix?.n ?? null, at: r.created_at };
    })].sort((a, b) => Number(a.at) - Number(b.at));
    people = g.students.map((s) => ({ id: s.id, name: [s.lastName, s.firstName].filter(Boolean).join(' ') || s.name }));
  } else {
    // группа без списка: ученики — кто вписал фамилию и имя на занятиях этого урока; попытки — по ним («n:фамилия имя»)
    const ids = idsOf(id);
    const att = await db.all(`SELECT a.name_key, a.full_name FROM attendance a JOIN class_meetings m ON m.id = a.meeting_id
      WHERE m.group_id = ? AND m.lesson_id IN (${ids.map(() => '?').join(', ')}) ${meetingId ? 'AND m.id = ?' : ''} AND a.student_id IS NULL AND a.guest_id IS NULL`, meetingId ? [g.id, ...ids, meetingId] : [g.id, ...ids]);
    const names = new Map(att.map((r) => ['n:' + r.name_key, r.full_name]));
    rows = (await db.all(`SELECT who AS student_id, part, done, total, ok_steps, first_bad, at FROM practice_attempts
      WHERE group_id = ? AND who LIKE 'n:%' AND lesson_id = ? ${meetingId ? 'AND meeting_id = ?' : ''} AND at >= ? ORDER BY at`, meetingId ? [g.id, id, meetingId, since] : [g.id, id, since]));
    people = [...names].map(([k, name]) => ({ id: k, name })).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }
  const parts = {};
  for (const part of Object.keys(avail)) {
    const by = {};
    for (const r of rows.filter((x) => x.part === part)) {
      const cur = by[r.student_id] || { tries: 0, best: 0 };
      Object.assign(cur, { tries: cur.tries + 1, done: Number(r.done), total: Number(r.total), firstBad: r.first_bad === null ? null : Number(r.first_bad), at: Number(r.at), okSteps: JSON.parse(r.ok_steps || '[]'), best: Math.max(cur.best, Number(r.done)) });
      by[r.student_id] = cur;
    }
    const students = people.map((s) => ({ id: s.id, name: s.name, ...(by[s.id] || { tries: 0 }) }));
    const tried = students.filter((s) => s.tries);
    const stuck = {};
    for (const s of tried) if (s.firstBad !== null && s.firstBad !== undefined) stuck[s.firstBad] = (stuck[s.firstBad] || 0) + 1;
    const top = Object.entries(stuck).sort((a, b) => b[1] - a[1])[0];
    parts[part] = {
      steps: avail[part].steps, students,
      tried: tried.length, complete: tried.filter((s) => s.total && s.done === s.total).length,
      stuck: top ? { n: Number(top[0]), count: top[1], of: tried.length, title: (avail[part].steps.find((x) => x.n === Number(top[0])) || {}).title || '' } : null,
    };
  }
  return { lesson: id, parts };
}

// Преподаватель: все попытки ученика по уроку (что менялось между ними)
export async function studentAttempts(studentId, lessonId) {
  const db = await getDb();
  const rows = await db.all('SELECT part, done, total, ok_steps, first_bad, notes, files_hash, at, meeting_id FROM practice_attempts WHERE student_id = ? AND lesson_id = ? ORDER BY at', [studentId, canon(lessonId)]);
  return rows.map((r) => ({ part: r.part, done: Number(r.done), total: Number(r.total), okSteps: JSON.parse(r.ok_steps || '[]'), firstBad: r.first_bad === null ? null : Number(r.first_bad), notes: Number(r.notes), same: false, hash: r.files_hash, at: Number(r.at), meeting: r.meeting_id }))
    .map((r, i, a) => ({ ...r, same: i > 0 && a[i - 1].hash === r.hash && a[i - 1].part === r.part }));
}
