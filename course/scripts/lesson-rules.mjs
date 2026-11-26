// Проверка уроков по правилам презентации (SPEC.md, модуль 6) — дополняет lint-slides.mjs.
//   node scripts/lesson-rules.mjs              — отчёт по всем урокам
//   node scripts/lesson-rules.mjs js/14        — один урок подробно
//   node scripts/lesson-rules.mjs --json       — для тестов и кабинета
//   node scripts/lesson-rules.mjs --update-baseline — записать текущие ошибки как «известные» (храповик)
//
// Строгость — «храповиком»: известные ошибки урока записаны в lesson-rules-baseline.json; тесты падают, если у урока
// ошибок стало больше, чем там (новые и правленые уроки не могут стать хуже, старые правятся постепенно).
//
// Правила (предупреждение / ошибка):
//   урок по минутам слайдов       > 90 (пара)        / > 103 (пара + 15%)
//   объясняющих слайдов подряд     3                  / 4+      (theory, cards; разминка и итог не в счёт)
//   доля слайдов с действием       < 40%              / < 30%   (всё, кроме theory, cards, cover, end, summary, glossary)
//   видимый текст слайда           > 38 слов          / > 70    (заголовок, подводка, пункты, вопрос, варианты, задание)
//   строки кода в окне             > 14               / > 24
//   пунктов в списке               > 5                / > 8
//   прогноз до новой темы          нет «Как думаете» или голосования до первой теории («сначала задача, потом термин»)
//   обязательные части урока       —                  / нет: разминка, практика «вместе», «сам», «Проверьте себя» (тест), шпаргалка
//   цели на обложке                —                  / не «что ученик сможет» одним умением (goalProblems ниже; docs/STANDARD.md, «Первый слайд»)
//   слайд «без кода» (scene)       свой вид (life)    / шагов не 2–4, нет рисунка из библиотеки движка, подписи, фразы или вывода (docs/STANDARD.md §2.6.2)
//   слайд «компилятор» (compile)   свой вид (tsc)     / у показанной ошибки нет объяснения по-русски (meaning), пример без подписи
// Исключение — в данных слайда: rules: { allow: ['words'], why: 'причина' }.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = path.join(ROOT, 'scripts', 'lesson-rules-baseline.json');
export const PAIR = 90;
const PASSIVE = new Set(['theory', 'cards']);
const NOT_ACTION = new Set(['theory', 'cards', 'cover', 'end', 'summary', 'glossary']);

const words = (t) => (/^#[0-9a-f]{3,8}$/i.test(String(t).trim()) ? 0 : 1) && String(t || '').replace(/<[^>]*>/g, ' ').replace(/`[^`]*`/g, ' x ').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
const flat = (v) => (Array.isArray(v) ? v.flatMap(flat) : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : typeof v === 'string' ? [v] : []);
const codeWindows = (s) => [s.code, s.how, s.answer].flatMap((c) => (Array.isArray(c) ? c.map((x) => (Array.isArray(x) ? x[1] : x)) : c ? [c] : [])).filter((c) => typeof c === 'string');

export function loadLesson(id) {
  const file = path.join(ROOT, id, 'lesson.js');
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx, { timeout: 2000 });
  return ctx.window.LESSON;
}
export const allLessons = () => fs.readdirSync(ROOT).filter((t) => /^[a-z]+$/.test(t) && fs.statSync(path.join(ROOT, t)).isDirectory())
  .flatMap((t) => fs.readdirSync(path.join(ROOT, t)).filter((n) => /^\d{2}$/.test(n) && fs.existsSync(path.join(ROOT, t, n, 'lesson.js'))).map((n) => t + '/' + n))
  .sort();

// Цель на обложке (26.11, Кирилл: «нужно говорить, что сможет, и не добавлять, как… это нужно взять за правило»; docs/STANDARD.md,
// «Первый слайд»). Цель — одно умение глаголом: «Описать функцию с типами параметров». Без пояснения через двоеточие или тире
// («…: ошибка видна в редакторе»), без «как» (команды, знаки): ученик не знает, как называется «?», а команды — это способ, а не умение.
// Возвращает список нарушений словами; пустой список — цель годится. Тот же список правил — для движка и для ИИ, который пишет тексты
const NOUN_TH = new Set(['сеть', 'путь', 'суть', 'ртуть', 'муть', 'жуть', 'мать', 'рать']);
const verbs = (t) => (String(t).toLowerCase().match(/[а-яё]+/g) || []).filter((w) => w.length > 3 && /(ть|ться|чь)$/.test(w) && !/сть$/.test(w) && !NOUN_TH.has(w)
  || /^(найти|пройти|перейти|войти|выйти|прийти|уйти|вести|нести)$/.test(w));
export function goalProblems(goal) {
  const raw = String(goal || ''), text = raw.replace(/`/g, '').replace(/\s+/g, ' ').trim(), out = [];
  if (!/^[А-ЯЁ][а-яё]+(ть|ться|ти|чь)(?![а-яё])/.test(text)) out.push('начинается не с действия: первым словом нужен глагол («Описать», «Найти»), что ученик сделает сам');
  if (/[:—–(]/.test(text)) out.push('есть пояснение через двоеточие, тире или скобки: цель называет умение, а зачем и как, учитель скажет на слайде темы');
  for (const c of raw.match(/`[^`]*`/g) || []) if (!/^`[A-Za-z][\w.]*`$/.test(c)) out.push(`знак или команда ${c}: ученик ещё не знает, как это называется, нужно назвать словами`);
  if (verbs(text).length > 1) out.push(`два умения в одной цели (${verbs(text).join(', ')}): одна цель, одно умение`);
  if (text.length > 70) out.push(`${text.length} знаков: нужно не длиннее 70, чтобы цель читалась одной строкой`);
  return out;
}

// Рисунки шаблона «без кода» — названия из библиотеки ART движка презентаций (course/engine/engine.js)
const ENGINE = path.join(ROOT, 'engine', 'engine.js');
export const artNames = () => { const t = fs.readFileSync(ENGINE, 'utf8'), a = t.indexOf('const ART = {'), b = t.indexOf('\n};', a); return a < 0 ? [] : [...t.slice(a, b).matchAll(/^  (\w+): \(o\) =>/gm)].map((m) => m[1]); };
// Предмет урока — слова, которыми он называет то, что изучают: латинские названия из темы урока (TypeScript, Git), термины
// словаря урока (первый столбец) и разбираемые конструкции. По ним видно, что заголовок говорит о деле, а не образом
export const subjectWords = (L) => [...new Set([
  ...(String(L.title || '').match(/[A-Za-z][A-Za-z.+#-]+/g) || []),
  ...(L.glossary || []).map((g) => String(g[0] || '')).filter((w) => w.length >= 4),
  ...(L.methods || []).map((m) => String(m).replace(/[^A-Za-zА-Яа-яЁё]/g, '')).filter((w) => w.length >= 3),
].map((w) => w.toLowerCase()))];
const wordsIn = (t) => String(t || '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;

export function check(id, L = loadLesson(id)) {
  const out = [];
  const add = (level, rule, text, slide = null) => out.push({ level, rule, text, slide });
  const allowed = (s, rule) => Array.isArray(s.rules?.allow) && s.rules.allow.includes(rule);
  const slides = L.slides || [];

  // длительность
  const minutes = slides.reduce((a, s) => a + (Number(s.minutes) || 0), 0);
  if (minutes > PAIR * 1.15) add('error', 'minutes', `урок ${minutes} мин — больше пары (${PAIR}) на ${Math.round((minutes / PAIR - 1) * 100)}%: сократить или разделить на два урока`);
  else if (minutes > PAIR) add('warn', 'minutes', `урок ${minutes} мин — чуть больше пары (${PAIR})`);

  // объясняющие подряд (разминка и итог не в счёт)
  let run = [];
  const flush = () => {
    if (run.length >= 4) add('error', 'passive', `${run.length} объясняющих слайда подряд (${run.map((i) => i + 1).join(', ')}) — после двух нужно действие: «Как думаете», голосование, «Заполните пропуски»`, run[0]);
    else if (run.length === 3) add('warn', 'passive', `3 объясняющих слайда подряд (${run.map((i) => i + 1).join(', ')})`, run[0]);
    run = [];
  };
  slides.forEach((s, i) => { if (PASSIVE.has(s.type) && !allowed(s, 'passive')) run.push(i); else if (!['summary', 'glossary', 'end'].includes(s.type)) flush(); });
  flush();

  // доля слайдов с действием
  const body = slides.filter((s) => !['cover', 'end', 'summary', 'glossary'].includes(s.type));
  const share = body.length ? body.filter((s) => !NOT_ACTION.has(s.type)).length / body.length : 1;
  if (share < 0.3) add('error', 'action', `слайдов с действием ученика ${Math.round(share * 100)}% — нужно не меньше 40%`);
  else if (share < 0.4) add('warn', 'action', `слайдов с действием ученика ${Math.round(share * 100)}% (лучше 40% и больше)`);

  // на слайде: текст, код, список
  slides.forEach((s, i) => {
    if (['summary', 'glossary', 'practice', 'end', 'cover'].includes(s.type)) return; // справочные и служебные экраны
    const visible = [s.title, s.lead, s.question, s.task, s.problem, s.ask, ...flat(s.items), ...flat(s.choices), ...flat(s.cards)].filter(Boolean);
    const w = visible.reduce((a, t) => a + words(t), 0);
    if (!allowed(s, 'words')) {
      if (w > 70) add('error', 'words', `слайд ${i + 1}: ${w} слов на экране — разделить или перенести объяснение в заметки`, i);
      else if (w > 38) add('warn', 'words', `слайд ${i + 1}: ${w} слов на экране`, i);
    }
    if (!allowed(s, 'code')) {
      for (const c of codeWindows(s)) {
        const n = c.split('\n').length;
        if (n > 24) add('error', 'code', `слайд ${i + 1}: ${n} строк кода в окне — показать важный фрагмент или разделить`, i);
        else if (n > 14) add('warn', 'code', `слайд ${i + 1}: ${n} строк кода в окне`, i);
      }
    }
    if (Array.isArray(s.items) && !allowed(s, 'list')) {
      if (s.items.length > 8) add('error', 'list', `слайд ${i + 1}: ${s.items.length} пунктов`, i);
      else if (s.items.length > 5) add('warn', 'list', `слайд ${i + 1}: ${s.items.length} пунктов`, i);
    }
  });

  // шаблоны «без кода» и «компилятор» (26.11, Кирилл: «одно ясное действие… визуалом, а не текстом»; «если показываешь ошибку,
  // объяснялось её значение»): данные проверяются здесь, вид и порядок шагов делает движок
  const arts = new Set(artNames());
  slides.forEach((s, i) => {
    if (s.type === 'life') add('warn', 'scene', `слайд ${i + 1}: «без кода» своим видом — перевести на шаблон движка scene (шаги с рисунками)`, i);
    if (s.type === 'tsc') add('warn', 'compile', `слайд ${i + 1}: «компилятор» своим видом — перевести на шаблон движка compile`, i);
    if (s.type === 'scene') {
      const D = L.scene?.[s.demo || 'main'];
      if (!D) { add('error', 'scene', `слайд ${i + 1}: нет данных scene.${s.demo || 'main'}`, i); return; }
      if (D.steps.length < 2 || D.steps.length > 4) add('error', 'scene', `слайд ${i + 1}: шагов ${D.steps.length} — нужно 2–4: одна мысль на шаг, вывод отдельно`, i);
      D.steps.forEach((x, k) => {
        if (!arts.has(x.art)) add('error', 'scene', `слайд ${i + 1}, шаг ${k + 1}: рисунка «${x.art}» нет в библиотеке движка (ART в course/engine/engine.js)`, i);
        if (!x.label || wordsIn(x.label) > 3) add('error', 'scene', `слайд ${i + 1}, шаг ${k + 1}: подпись рисунка — до трёх слов`, i);
        if (!x.say || wordsIn(x.say) > 25) add('error', 'scene', `слайд ${i + 1}, шаг ${k + 1}: фраза шага — одна мысль, до 25 слов`, i);
      });
      if (!D.sum || wordsIn(D.sum) > 15) add('error', 'scene', `слайд ${i + 1}: вывод — одной строкой, до 15 слов`, i);
      // говорить прямо (26.11, Кирилл: «нужны не аллегории красивые, а прямое, простое пояснение… говорить прямо как есть»):
      // заголовок называет предмет урока (TypeScript, модуль, массив), а не образ вроде «Подчеркнуть заранее»
      const subj = subjectWords(L), head = String(s.title || '').replace(/<[^>]+>/g, ' ').toLowerCase();
      if (subj.length && !subj.some((w) => head.includes(w))) add('error', 'scene', `слайд ${i + 1}: заголовок «${String(s.title || '').replace(/<[^>]+>/g, '')}» не называет предмет урока (${subj.slice(0, 4).join(', ')}…): сказать прямо, что происходит`, i);
    }
    if (s.type === 'compile') {
      const D = L.compile?.[s.demo || 'main'];
      if (!D) { add('error', 'compile', `слайд ${i + 1}: нет данных compile.${s.demo || 'main'}`, i); return; }
      D.cases.forEach((x, k) => {
        if (!x.label) add('error', 'compile', `слайд ${i + 1}, пример ${k + 1}: нет подписи`, i);
        if (!x.meaning) add('error', 'compile', `слайд ${i + 1}, пример ${k + 1}: нет объяснения, что значит ${x.err ? 'ошибка' : 'результат'} (meaning)`, i);
        if (x.err && !x.line) add('error', 'compile', `слайд ${i + 1}, пример ${k + 1}: у ошибки не указана строка`, i);
      });
    }
  });

  // итог урока (26.11, Кирилл: «нужно, чтобы я в конце обобщил всё, что прошли за урок»): у каждой цели обложки главное по теме
  // одной строкой (третье значение); по нему учитель проходит итог. Нет у всех — учителю нечем обобщить
  const goals = (L.cover?.goals || []).filter(Array.isArray);
  if (goals.length) {
    const gists = goals.filter((g) => g[2]);
    if (!gists.length) add('warn', 'summary', 'итог урока без главного по темам: у целей обложки нет третьего значения, учителю нечем обобщить', 0);
    else if (gists.length < goals.length) add('error', 'summary', `главное есть не у всех целей (${gists.length} из ${goals.length}): итог откроется с пустыми строками`, 0);
    // одна строка на экране (26.11, Кирилл: «читать неудобно, текст слипшийся»): до 70 знаков и одно предложение
    for (const g of gists) {
      const t = String(g[2]).replace(/`/g, '');
      if (t.length > 70) add('error', 'summary', `главное «${t}» — ${t.length} знаков: нужно не длиннее 70, одной строкой`, 0);
      if (/[.!?]\s+[А-ЯЁA-Z]/.test(t)) add('error', 'summary', `главное «${t}» — два предложения: одна мысль одной строкой`, 0);
    }
  }

  // цели на обложке: каждая — одно умение словами (без исключений: правило для всех уроков)
  (L.cover?.goals || []).forEach((g, k) => goalProblems(Array.isArray(g) ? g[0] : g).forEach((p) => add('error', 'goal', `цель ${k + 1} «${Array.isArray(g) ? g[0] : g}»: ${p}`, 0)));

  // обязательные части урока
  const has = (f) => slides.some(f);
  const firstTheory = slides.findIndex((s) => s.type === 'theory');
  const parts = [
    ['разминка', has((s) => s.section === 'Разминка')],
    ['прогноз до новой темы («Как думаете» или голосование до первой теории)', firstTheory < 0 || slides.slice(0, firstTheory).some((s) => s.type === 'guess' || (s.type === 'quiz' && s.section !== 'Разминка')), 'warn'],
    ['практика «вместе»', has((s) => s.type === 'practice' && s.practice === 'joint')],
    ['практика «сам»', has((s) => s.type === 'practice' && s.practice === 'solo')],
    ['«Проверьте себя» и тест урока', has((s) => s.type === 'end')],
    ['шпаргалка', has((s) => s.type === 'summary')],
  ];
  // «сначала задача, потом термин» — по возможности (предупреждение); остальные части — обязательны
  for (const [name, ok, level = 'error'] of parts) if (!ok) add(level, 'parts', level === 'error' ? `нет обязательной части: ${name}` : 'нет вопроса классу перед новой темой («Как думаете» или голосование) — тема начинается сразу с объяснения');
  return { id, minutes, share: Math.round(share * 100), issues: out, errors: out.filter((x) => x.level === 'error').length, warnings: out.filter((x) => x.level === 'warn').length };
}

export const baseline = () => (fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {});

// ───────── запуск из командной строки
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const only = args.find((a) => !a.startsWith('--'));
  const results = (only ? [only] : allLessons()).map((id) => check(id));
  if (args.includes('--update-baseline')) {
    const b = Object.fromEntries(results.filter((r) => r.errors).map((r) => [r.id, r.errors]));
    fs.writeFileSync(BASELINE, JSON.stringify(b, null, 1) + '\n');
    console.log(`Записано: ${Object.keys(b).length} уроков с известными ошибками`);
  } else if (args.includes('--json')) {
    console.log(JSON.stringify(results));
  } else if (only) {
    const r = results[0];
    console.log(`${r.id}: ${r.minutes} мин, действие ${r.share}% · ошибок ${r.errors}, предупреждений ${r.warnings}`);
    for (const x of r.issues) console.log(`  ${x.level === 'error' ? '✖' : '·'} ${x.text}`);
  } else {
    const by = {};
    for (const r of results) for (const x of r.issues) { const k = x.level + ' ' + x.rule; by[k] = (by[k] || 0) + 1; }
    console.log(`Уроков: ${results.length} · с ошибками: ${results.filter((r) => r.errors).length} · только с предупреждениями: ${results.filter((r) => !r.errors && r.warnings).length} · чистых: ${results.filter((r) => !r.issues.length).length}`);
    console.log(Object.entries(by).sort().map(([k, v]) => `  ${k}: ${v}`).join('\n'));
    console.log('\nБольше всего ошибок:');
    for (const r of [...results].sort((a, b) => b.errors - a.errors || b.warnings - a.warnings).slice(0, 15)) console.log(`  ${r.id.padEnd(9)} ошибок ${r.errors}, предупр. ${r.warnings} · ${r.minutes} мин · действие ${r.share}%`);
  }
}
