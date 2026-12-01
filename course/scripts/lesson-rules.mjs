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
//   обязательные части урока       —                  / нет: разминка, практика «вместе», «сам», «Проверьте себя» (тест), шпаргалка
//   цели на обложке                —                  / не «что ученик сможет» одним умением (goalProblems ниже; docs/STANDARD.md, «Первый слайд»)
//   слайд «без кода» (scene)       свой вид (life)    / шагов не 2–4, нет рисунка из библиотеки движка, подписи, фразы или вывода (docs/STANDARD.md §2.6.2)
//   слайд «компилятор» (compile)   свой вид (tsc)     / у показанной ошибки нет объяснения по-русски (meaning), пример без подписи
//   порядок слайдов (order)        тема без вопроса   / нет 3–5 целей, двух разминок, «без кода», слайда темы у цели, действия после темы (docs/STANDARD.md §2.6.0)
//                                                     / раздел темы назван как общий («Проверка», «Ошибки», «Закрепление»…): движок
//                                                       сделает её вопросы и упражнения необязательными, и они выпадут из презентации
//   уровень TypeScript #1 (level)  —                  / нет standard: 2; у слайда нет notes (учителю) или self (ученику сам);
//                                                       код темы без шагов focus; пункт «как читать» без термина (docs/STANDARD.md §2.6.5)
//   план движка (fit)              —                  / движок не успевает показать слайд урока за 40 минут объяснения;
//                                                       у урока нет своей презентации (кроме «Старт»: их собирает движок). checkAll
// Исключение — в данных слайда: rules: { allow: ['words'], why: 'причина' }.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { COMMON, AFTER } from '../../engine/kit/legacy.mjs';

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
const goalText = (g) => (Array.isArray(g) ? g[0] : g);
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
  // «Печатаем код» (type) — первые минуты практики, а не сверх неё: в длину урока не добавляется
  const minutes = slides.reduce((a, s) => a + (s.type === 'type' ? 0 : Number(s.minutes) || 0), 0);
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
    if (['summary', 'glossary', 'practice', 'end', 'cover', 'type'].includes(s.type)) return; // справочные и служебные экраны; type — набор кода тем урока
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
        // у окна кода свои номера строк (27.11, Кирилл про Git #3: «цифры повторяются»): шаги не нумеруем вручную
        if (c.split('\n').filter((l) => /^\d+[.)]\s/.test(l)).length >= 2) add('error', 'code', `слайд ${i + 1}: строки кода пронумерованы вручную («1. …») — у окна свои номера строк; команды терминала пишут с «$», шаги вне терминала комментарием «#»`, i);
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
        // 01.12 (Кирилл: в коробке «S M L» книги и кастрюля, «хотя про одежду речь»): без inside открытая коробка рисует книги
        if (x.art === 'box' && !x.sealed && !x.inside && !/^КНИГ/.test(x.tag || 'КНИГИ'))
          add('error', 'scene', `слайд ${i + 1}, шаг ${k + 1}: на коробке «${x.tag}», а внутри нарисованы книги — укажите inside (что внутри)`, i);
        // рисунок «редактор» (27.11, Кирилл: подсказка «видно на странице» вылезала за окно): строки и плашка-подсказка
        // помещаются в окно при 4 строках до 28 знаков и подсказке до 30 знаков; подчёркнутое — внутри своей строки
        if (x.art === 'editor') {
          // без lines и bad движок рисует свой пример (ART.editor в engine.js): те же значения по умолчанию
          const ln = x.lines || ['let price: number = 250;', 'price = "дорого";'], [row, from, to] = x.bad || [2, 8, 16], line = ln[(row || 0) - 1];
          if (ln.length < 1 || ln.length > 4) add('error', 'scene', `слайд ${i + 1}, шаг ${k + 1}: в рисунке «редактор» ${ln.length} строк — нужно 1–4, иначе подсказка не помещается в окно`, i);
          ln.forEach((t, j) => { if (t.length > 28) add('error', 'scene', `слайд ${i + 1}, шаг ${k + 1}: строка ${j + 1} «редактора» длиннее 28 знаков — уходит за край окна`, i); });
          if (String(x.tip || '').length > 30) add('error', 'scene', `слайд ${i + 1}, шаг ${k + 1}: подсказка «редактора» длиннее 30 знаков — не помещается в окно`, i);
          if (line === undefined || !(from >= 0 && to > from && to <= line.length)) add('error', 'scene', `слайд ${i + 1}, шаг ${k + 1}: подчёркивание bad [строка, с, по] не внутри строки «редактора»`, i);
        }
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

  // порядок слайдов (26.11, Кирилл: «чтобы было прям конкретно расписано всё… чтобы методисту было конкретно ясно, что нужно
  // прописывать»; docs/STANDARD.md §2.6.0): обложка с целями → две разминки → «без кода» → темы по порядку целей, у каждой
  // вопрос до и действие после → практика. Текст ошибки говорит методисту, что дописать
  const G = L.cover?.goals || [], ids = new Map(slides.map((s, i) => [s.id, i]));
  const QUESTION = new Set(['guess', 'quiz', 'scene', 'life', 'compile', 'tsc']), ACTION = new Set(['guess', 'quiz', 'try', 'game', 'compile', 'tsc', 'bugs']);
  const warm = (s) => s?.section === 'Разминка';
  if (!G.length) add('error', 'order', 'слайд 1: нет списка «После урока вы сможете» (cover.goals, 3–5 умений)', 0);
  else if (G.length < 3 || G.length > 5) add('error', 'order', `слайд 1: целей ${G.length}, нужно 3–5`, 0);
  if (!warm(slides[1]) || !warm(slides[2])) add('error', 'order', 'слайды 2 и 3: две разминки по прошлым урокам (вопрос с голосованием, section: «Разминка»)', 1);
  const at = G.map((g) => (Array.isArray(g) && ids.has(g[1]) ? ids.get(g[1]) : -1));
  G.forEach((g, k) => { if (at[k] < 0) add('error', 'order', `цель ${k + 1} «${goalText(g)}»: не указан слайд её темы (второе значение цели)`, 0); });
  const firstTheme = Math.min(...at.filter((i) => i >= 0));
  if (Number.isFinite(firstTheme) && !slides.slice(3, firstTheme).some((s) => s.type === 'scene' || s.type === 'life')) add('error', 'order', 'нет слайда «без кода» перед первой темой (шаблон scene)', firstTheme);
  if (at.some((i, k) => k && i >= 0 && at[k - 1] >= 0 && i < at[k - 1])) add('error', 'order', 'темы идут не в порядке целей на обложке', 0);
  const practice = slides.findIndex((s) => s.type === 'practice');
  at.forEach((i, k) => {
    if (i < 0) return;
    const next = Math.min(...[...at.filter((j) => j > i), practice >= 0 ? practice : slides.length]);
    const beforePractice = next === practice && slides.slice(i + 1, next).every((s) => !ACTION.has(s.type));
    // «Как думаете» прямо перед следующей темой относится к ней, а не к этой
    const end = at.includes(next) && slides[next - 1]?.type === 'guess' ? next - 1 : next;
    // необязательный слайд (optional: true) движок показывает, только если осталось время: вопросом и действием темы он не считается
    if (!(QUESTION.has(slides[i - 1]?.type) && !slides[i - 1].optional) && !beforePractice) add('warn', 'order', `тема ${k + 1} (слайд ${i + 1}) начинается без вопроса классу: перед ней «Как думаете» или голосование`, i);
    if (!beforePractice && !slides.slice(i + 1, end).some((s) => ACTION.has(s.type) && !s.optional)) add('error', 'order', `после темы ${k + 1} (слайд ${i + 1}) нет действия класса: «Заполните пропуски» или голосование`, i);
    // 27.11: движок (engine/kit/legacy.mjs) считает такие разделы закреплением и в нехватку времени убирает из презентации их вопросы
    const sec = String(slides[i].section || '');
    if (slides[i].type !== 'bugs' && (COMMON.test(sec) || AFTER.test(sec))) add('error', 'order', `тема ${k + 1} (слайд ${i + 1}): раздел «${sec}» движок считает общим для урока — вопросы и упражнения темы станут необязательными и могут выпасть из презентации. Назовите раздел по теме`, i);
  });

  // обязательные части урока
  // (вопрос классу перед темой проверяет правило order: у каждой темы, а не только у первой)
  const has = (f) => slides.some(f);
  const parts = [
    ['разминка', has((s) => s.section === 'Разминка')],
    ['практика «вместе»', has((s) => s.type === 'practice' && s.practice === 'joint')],
    ['практика «сам»', has((s) => s.type === 'practice' && s.practice === 'solo')],
    ['«Проверьте себя» и тест урока', has((s) => s.type === 'end')],
    ['шпаргалка', has((s) => s.type === 'summary')],
  ];
  for (const [name, ok] of parts) if (!ok) add('error', 'parts', `нет обязательной части: ${name}`);

  // уровень TypeScript #1 (28.11, Кирилл: «Все презентации до уровня ts 1 урока надо довести. Каждую»; docs/STANDARD.md §2.6.5).
  // Чем эталон лучше остальных и что видно по данным: по каждому слайду учитель знает, что сказать (notes), ученик, который
  // проходит урок сам, читает то же объяснение (self); код темы показывают по строкам (focus), у пункта «как читать» есть термин
  if (L.standard !== 2) add('error', 'level', 'урок не по образцу TypeScript #1: нет отметки standard: 2 (цели, разминки, «без кода», темы с вопросом до и действием после)', 0);
  slides.forEach((s, i) => {
    if (!String(s.self || '').trim()) add('error', 'level', `слайд ${i + 1}: нет текста для ученика, который проходит урок сам (self)`, i);
    if (!String(s.notes || '').trim()) add('error', 'level', `слайд ${i + 1}: нет заметок учителю (notes): что спросить у класса, где ошибаются`, i);
    if (s.type !== 'theory') return;
    if (typeof s.code === 'string' && s.code.split('\n').length > 2 && !(Array.isArray(s.focus) && s.focus.length >= 2)) add('error', 'level', `слайд ${i + 1}: код темы без шагов подсветки (focus): учитель ведёт класс по строкам, в фокусе одна часть`, i);
    if ((s.items || []).some((it) => !Array.isArray(it) || !it[2])) add('error', 'level', `слайд ${i + 1}: у пункта «как читать» нет термина (третье значение пункта)`, i);
  });
  return { id, minutes, share: Math.round(share * 100), issues: out, errors: out.filter((x) => x.level === 'error').length, warnings: out.filter((x) => x.level === 'warn').length };
}

export const baseline = () => (fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {});

// Что учитель покажет на самом деле (28.11, уровень TypeScript #1): презентацию урока собирает движок (engine/kit/deck.js) в рамку
// 40 минут объяснения. Слайд, который не поместился, уходит в «продолжим на следующем уроке», и обложка обещает тему, которой
// на уроке не будет. Урок без своей презентации движок собирает из карточек навыков: без разминок, «без кода» и практики.
// Ознакомительные занятия «Старт» так и задуманы (docs/STANDARD.md §2.10): их не проверяем.
// Сборка курса один раз на запуск (~5 с): Map урок → ошибки
let PLANS = null;
export async function planIssues() {
  if (PLANS) return PLANS;
  const [{ build }, { deck }, { bridges }] = await Promise.all([import('../../engine/kit/cli.mjs'), import('../../engine/kit/deck.js'), import('../../engine/kit/adapt.js')]);
  const { pack } = await build(path.join(ROOT, '..', 'courses', 'fullstack'));
  PLANS = new Map();
  const add = (id, text) => (PLANS.get(id) || PLANS.set(id, []).get(id)).push({ level: 'error', rule: 'fit', text, slide: null });
  for (const [id, l] of Object.entries(pack.lessons)) {
    if (!l.deck && !l.legacy) { if (!(l.intro && l.built)) add(id, 'у урока нет своей презентации (course/<направление>/<NN>/lesson.js и "deck" в courses/fullstack/lessons): движок собирает слайды из карточек навыков, без разминок, «без кода», тем с вопросом до и действием после и практики'); continue; }
    const p = deck(pack, id, { before: bridges(pack, id, {}).before }).plan.presentation;
    if (p.cutScenes.length) {
      const title = (sid) => `«${l.scenes.find((s) => s.id === sid)?.title || sid}»`;
      add(id, `движок не успевает за ${pack.lesson.minutes - pack.lesson.test - pack.lesson.break - pack.lesson.practiceMin} минут объяснения (лишние ${p.over} мин): не покажет ${p.cutScenes.map(title).join(', ')}. Это уйдёт в «продолжим на следующем уроке», обложка обещает тему без слайда. Второе действие темы сделайте необязательным (optional: true) или сократите минуты`);
    }
  }
  return PLANS;
}

// Все уроки: правила слайдов и план движка вместе (для отчёта, храповика и тестов)
export async function checkAll(only) {
  const plans = await planIssues();
  const ids = only ? [only] : [...new Set([...allLessons(), ...plans.keys()])].sort();
  return ids.map((id) => {
    const r = fs.existsSync(path.join(ROOT, id, 'lesson.js')) ? check(id) : { id, minutes: 0, share: 0, issues: [] };
    const issues = [...r.issues, ...(plans.get(id) || [])];
    return { ...r, issues, errors: issues.filter((x) => x.level === 'error').length, warnings: issues.filter((x) => x.level === 'warn').length };
  });
}

// ───────── запуск из командной строки
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const only = args.find((a) => !a.startsWith('--'));
  const results = await checkAll(only);
  if (args.includes('--update-baseline')) {
    // с именем урока меняется только его строка: остальные известные ошибки остаются (27.11: раньше файл переписывался целиком)
    const b = only ? baseline() : {};
    for (const r of results) { if (r.errors) b[r.id] = r.errors; else delete b[r.id]; }
    fs.writeFileSync(BASELINE, JSON.stringify(Object.fromEntries(Object.entries(b).sort(([x], [y]) => (x < y ? -1 : 1))), null, 1) + '\n');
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
