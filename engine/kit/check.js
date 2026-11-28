// Проверка пакета курса (docs/ENGINE-TZ.md, раздел 14): каждый навык, сцена, упражнение и карта проверяются машиной.
// check(source) → [{ level: 'error' | 'warn', where, text }]. Ошибка останавливает сборку. Текст по-русски и с адресом.
// Старые уроки (legacy: из lesson.js и quiz.json) проверяются мягче: вместо ошибок предупреждения «что мешает стандарту».
import { HOW, KINDS, ROLES, EXPLAINS, STEPS, ITEMS, proofOf, strength, sum, round1 } from './standard.js';
import { frame, fit, explainRuns } from './plan.js';
import { points, expand, expandAll } from './roadmap.js';
import { shape, prove, lengthCue } from './items.js';
import { withScenes, explainIssues } from './explain.js';

const num = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const low = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\d]+/gu, ' ').trim();
const dupes = (list) => [...new Set(list.filter((v, i) => list.indexOf(v) !== i))];

// Пределы одного экрана: те же, что у старых уроков (course/scripts/lesson-rules.mjs): слов 38 и 70, строк кода 14 и 24, пунктов 5 и 8
const words = (t) => (/^#[0-9a-f]{3,8}$/i.test(String(t).trim()) ? 0 : 1) && String(t || '').replace(/<[^>]*>/g, ' ').replace(/`[^`]*`/g, ' x ').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
const flat = (v) => (Array.isArray(v) ? v.flatMap(flat) : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : typeof v === 'string' ? [v] : []);
export function sceneLimits(s) {
  const out = [];
  // слайд по шагам (frames): подписи кадров видны все, а фраза учителя на экране одна: считается самая длинная
  const F = Array.isArray(s.frames) ? s.frames : [];
  const framed = sum(F.flatMap((f) => [f.label, f.name]).filter(Boolean).map(words)) + Math.max(0, ...F.map((f) => words(f.say || '')));
  const w = sum([s.title, s.lead, s.question, s.task, s.note, s.sum, ...flat(s.items), ...flat(s.choices), ...flat(s.cards)].filter(Boolean).map(words)) + framed;
  if (w > 70) out.push(['error', `${w} слов на экране (предел 70): разделить на два экрана`]); else if (w > 38) out.push(['warn', `${w} слов на экране (лучше до 38)`]);
  const lines = Math.max(typeof s.code === 'string' ? s.code.split('\n').length : 0, ...F.map((f) => (typeof f.code === 'string' ? f.code.split('\n').length : 0)));
  if (lines > 24) out.push(['error', `${lines} строк кода в окне (предел 24)`]); else if (lines > 14) out.push(['warn', `${lines} строк кода в окне (лучше до 14)`]);
  const n = Array.isArray(s.items) ? s.items.length : 0;
  if (n > 8) out.push(['error', `${n} пунктов в списке (предел 8)`]); else if (n > 5) out.push(['warn', `${n} пунктов в списке (лучше до 5)`]);
  return out;
}

// Теги в тексте: «<h1>», «</заголовок>», «<meta charset>». Комментарий «<!--» тегом не считается
const TAG = /<\/?([a-zа-яё][a-zа-яё0-9-]*)/gi;
export const tagsIn = (v) => new Set(flat(v).flatMap((s) => [...s.matchAll(TAG)].map((m) => m[1].toLowerCase())));
const ITEM_SERVICE = new Set(['id', 'skill', 'type', 'lang', 'scene', 'how', 'reject']); // служебные поля упражнения: кода ученику в них нет
const SCENE_HIDDEN = new Set(['id', 'skills', 'notes', 'alias', 'css', 'tag', 'section', 'file']); // на слайде не показаны или не код
const textOf = (o, skip) => Object.entries(o || {}).filter(([k]) => !skip.has(k)).map(([, v]) => v);
// кадр слайда: страница в окне браузера (page) это настоящий HTML для показа результата, кодом на слайде он не стоит
// выделение слова в заголовке (<em>) это оформление, а не код
const shownOf = (scene) => textOf({ ...scene, title: String(scene.title || '').replace(/<\/?em>/g, '') }, SCENE_HIDDEN).map((v) => (Array.isArray(v) ? v.map((f) => (f && typeof f === 'object' && !Array.isArray(f) ? textOf(f, new Set(['page', 'files', 'file'])) : f)) : v)); // file: подпись окна редактора, как и у слайда целиком

export function check(source, { run } = {}) {
  const out = [];
  const err = (where, text) => out.push({ level: 'error', where, text });
  const warn = (where, text) => out.push({ level: 'warn', where, text });
  const { course = {}, skills = [], lessons = [] } = withScenes(source); // урок без своих сцен: сцены из карточек объяснения навыков

  // ───────── паспорт
  const L = course.lesson || {};
  for (const k of ['minutes', 'test', 'break', 'practiceMin']) if (!num(L[k])) err('course.json', `lesson.${k}: нужно число минут больше нуля`);
  const f = frame(L);
  if (!(f.presentationMax > 0)) err('course.json', `на презентацию не остаётся времени: ${L.minutes} − ${L.test} − ${L.break} − ${L.practiceMin} = ${f.presentationMax}`);
  if (!Number.isInteger(course.week) || course.week < 1) err('course.json', 'week: сколько уроков в неделю (целое число)');
  if (!Number.isInteger(course.total) || course.total < 1) err('course.json', 'total: сколько всего уроков в курсе (целое число)');
  const days = course.memory?.days;
  if (!Array.isArray(days) || !days.length || !days.every(num) || days.some((d, i) => i && d <= days[i - 1])) err('course.json', 'memory.days: сроки годности в днях по возрастанию, например [7, 21, 63, 189]');
  if (!num(course.daily?.minutes)) err('course.json', 'daily.minutes: сколько минут тренировки в день предлагать ученику');
  const I = course.intro;
  if (I !== undefined && !(Number.isInteger(I?.lessons) && I.lessons >= 1 && Number.isInteger(I.heads) && I.heads >= 1)) err('course.json', 'intro: ознакомительная неделя: { "lessons": сколько первых занятий, "heads": сколько главных понятий на занятии самое большее }');
  for (const id of dupes((course.tracks || []).map((t) => t.id))) err('course.json', `направление «${id}» записано дважды`);

  // ───────── уроки и навыки: кто где
  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  for (const id of dupes(lessons.map((l) => l.id))) err(id, 'урок записан дважды');
  const skillById = new Map(skills.map((s) => [s.id, s]));
  for (const id of dupes(skills.map((s) => s.id))) err(`навык ${id}`, 'имя навыка занято: имена не повторяются');
  const home = new Map(); // навык → [урок, место в уроке]
  for (const l of lessons) (l.skills || []).forEach((id, i) => {
    if (home.has(id)) err(l.id, `навык ${id} уже изучается в уроке ${home.get(id)[0]}: у навыка один урок`);
    else home.set(id, [l.id, i]);
  });

  // ───────── карта
  const { points: pts, bad } = points(course.roadmap);
  for (const b of bad) err('course.json', `карта: не понял запись «${b}» (примеры: "html/01..13", "exam t1", "review t1", "reserve 5")`);
  const order = new Map(); // урок → место в карте
  pts.forEach((p, i) => {
    if (p.kind !== 'lesson') return;
    if (!lessonById.has(p.lesson)) err('course.json', `карта: урока ${p.lesson} нет в пакете`);
    if (order.has(p.lesson)) err('course.json', `карта: урок ${p.lesson} стоит дважды`); else order.set(p.lesson, i);
  });
  // уроки растяжки (второй месяц HTML&CSS, 27.11) в карте не стоят, но идут сразу после своего урока after: для проверок
  // «что уже пройдено» у них своё место. inMap: уроки самой карты
  const inMap = new Set(order.keys()), stretchOf = new Map();
  for (const s of course.stretch || []) if (order.has(s.after)) expandAll(s.lessons).forEach((id, k) => { if (!order.has(id)) { order.set(id, order.get(s.after) + (k + 1) / 1000); stretchOf.set(id, s.after); } });
  for (const l of lessons) if (!order.has(l.id)) err(l.id, 'урока нет в карте курса (roadmap)');
  // этапы раздела (docs/STANDARD.md, 2.11): несколько уроков подряд с результатом в конце. Начало этапа это точка входа для новичка
  if (course.modules !== undefined) {
    const lineOf = pts.filter((p) => p.kind === 'lesson').map((p) => p.lesson);
    let at = 0;
    for (const [i, m] of (Array.isArray(course.modules) ? course.modules : []).entries()) {
      const w = `этап ${i + 1}`;
      if (!String(m?.title || '').trim() || !String(m?.result || '').trim()) err(w, 'у этапа нужны название (title) и результат (result): что готово у ученика к его концу');
      const ids = (m?.lessons || []).flatMap((r) => expand(r) || []);
      if (!ids.length) err(w, 'не сказано, какие уроки входят в этап (lessons)');
      for (const id of ids) { if (lineOf[at] !== id) { err(w, `уроки этапов идут подряд и в порядке карты курса: здесь ждал ${lineOf[at] || 'конец карты'}, а записан ${id}`); break; } at++; }
    }
    if (!Array.isArray(course.modules)) err('course.json', 'modules: этапы списком: [{ "title", "lessons", "result" }]');
  }
  const exams = course.exams || {};
  for (const [id, e] of Object.entries(exams)) {
    const at = pts.findIndex((p) => p.kind === 'exam' && p.exam === id);
    if (!e.title) err(`тестирование ${id}`, 'нет названия (title)');
    if (at < 0) { err(`тестирование ${id}`, 'нет в карте курса: добавьте "exam ' + id + '"'); continue; }
    if (pts.filter((p) => p.kind === 'exam' && p.exam === id).length > 1) err(`тестирование ${id}`, 'стоит в карте дважды');
    if (pts[at + 1]?.kind !== 'review' || pts[at + 1].exam !== id) err(`тестирование ${id}`, `сразу после него в карте нужен урок повторения: "review ${id}"`);
    if (pts.filter((p) => p.kind === 'review' && p.exam === id).length > 2) err(`тестирование ${id}`, 'уроков повторения после тестирования не больше двух: движок делит слабые навыки на два урока');
    for (const key of ['lessons', 'again']) for (const ref of e[key] || []) {
      const ids = expand(ref);
      if (!ids) { err(`тестирование ${id}`, `${key}: не понял «${ref}» (пример: "html/01..13")`); continue; }
      for (const lid of ids) {
        if (!order.has(lid)) err(`тестирование ${id}`, `проверяет урок ${lid}, которого нет в карте`);
        else if (order.get(lid) > at) err(`тестирование ${id}`, `проверяет урок ${lid}, а он идёт после тестирования`);
      }
    }
    if (!(e.lessons || []).length) err(`тестирование ${id}`, 'не сказано, какие уроки проверяет (lessons)');
  }
  for (const p of pts) if ((p.kind === 'exam' || p.kind === 'review') && !exams[p.exam]) err('course.json', `карта: тестирования «${p.exam}» нет в exams`);
  // вопросы и задачи тестирований привязаны к навыкам курса: по ним итог тестирования идёт в навыки (docs/STANDARD.md, 2.12)
  for (const e of source.pool || []) {
    if (!e.skills) { warn(`тестирование · ${e.id}`, 'вопрос не привязан к навыку: его итог в навыки не попадёт (exam-skills.json)'); continue; }
    for (const id of e.skills) if (!skillById.has(id)) err(`тестирование · ${e.id}`, `привязан к навыку «${id}», которого нет в курсе`);
  }
  // растяжка: после урока карты свои уроки (второй месяц HTML&CSS, 27.11): у каждого урока свой файл, в карте его нет,
  // и навык урока растяжки стоит только на навыках карты до after или на навыках уроков растяжки раньше него
  for (const s of course.stretch || []) {
    const w = `course.json · stretch после ${s.after}`;
    if (!order.has(s.after)) { err(w, `урока ${s.after} нет в карте`); continue; }
    const list = expandAll(s.lessons), place = new Map(list.map((id, i) => [id, i]));
    for (const id of list) {
      const l = lessonById.get(id);
      if (!l) { err(w, `урока ${id} нет среди уроков курса`); continue; }
      if (inMap.has(id)) err(w, `урок ${id} уже стоит в карте: урок растяжки идёт только у растянутой группы`);
      for (const k of l.skills || []) for (const n of skillById.get(k)?.needs || []) {
        const from = home.get(n)?.[0];
        if (place.has(from) ? place.get(from) > place.get(id) : inMap.has(from) && order.get(from) > order.get(s.after)) err(w, `навык «${k}» урока ${id} стоит на «${n}», который проходят позже`);
      }
    }
  }
  if (Number.isInteger(course.total) && pts.length !== course.total) err('course.json', `в карте ${pts.length} пунктов, а в курсе должно быть ${course.total} уроков (total): ${pts.length < course.total ? 'не хватает ' + (course.total - pts.length) : 'лишних ' + (pts.length - course.total)}`);

  // ───────── навыки
  const seenCan = new Map(), seenTitle = new Map();
  for (const s of skills) {
    const w = `навык ${s.id}`;
    if (!/^[a-z0-9][a-z0-9./:_-]*$/.test(String(s.id))) err(w, 'имя навыка: латинские буквы, цифры, точка, дефис');
    if (!String(s.title || '').trim()) err(w, 'нет названия (title)');
    if (!home.has(s.id)) err(w, 'навык не изучается ни в одном уроке');
    if (s.proof && !HOW.includes(s.proof)) err(w, `proof: чем подтверждается навык (${HOW.join(', ')})`);
    for (const n of s.needs || []) {
      if (n === s.id) err(w, 'навык записан предпосылкой самому себе');
      else if (!skillById.has(n)) err(w, `предпосылки «${n}» нет среди навыков`);
      else if (home.has(n) && home.has(s.id)) {
        const [la, ia] = home.get(n), [lb, ib] = home.get(s.id);
        const before = la === lb ? ia < ib : order.has(la) && order.has(lb) && order.get(la) < order.get(lb);
        if (!before) err(w, `предпосылка «${n}» изучается позже (${la}), чем сам навык (${lb})`);
      }
    }
    // два слоя программы (docs/STANDARD.md, 2.9): дополнительный навык можно пропустить, поэтому обязательный на нём не стоит
    if (s.extra !== undefined && typeof s.extra !== 'boolean') err(w, 'extra: дополнительный навык отмечают так: "extra": true');
    // второе занятие урока самодостаточно: дополнительный навык стоит на обязательных или на дополнительных своего же урока
    for (const n of (s.needs || []).filter((x) => skillById.get(x)?.extra)) {
      if (!s.extra) err(w, `обязательный навык стоит на дополнительном «${n}»: группа, которая идёт быстро, дополнительные не проходит. Уберите зависимость или отметьте этот навык дополнительным`);
      else if (home.get(n)?.[0] !== home.get(s.id)?.[0]) err(w, `дополнительный навык стоит на дополнительном «${n}» из другого урока (${home.get(n)?.[0]}): группа могла его не проходить`);
    }
    if (s.legacy) continue;
    // часть главного навыка (в списке урока стоит под ним): оба в одном уроке, у части своих частей нет
    if (s.of !== undefined) {
      const host = skillById.get(s.of);
      if (!host || !home.has(s.id) || home.get(s.of)?.[0] !== home.get(s.id)[0]) err(w, `of: главного навыка «${s.of}» нет в этом уроке`);
      else if (host.of !== undefined) err(w, `of: «${s.of}» сам записан частью другого навыка`);
      else if (host.extra && !s.extra) err(w, `of: обязательный навык записан частью дополнительного «${s.of}»`);
    }
    if (s.explain !== undefined) for (const [level, where, text] of explainIssues(s, { alias: lessonById.get(home.get(s.id)?.[0])?.alias || course.alias })) (level === 'error' ? err : warn)(where, text);
    if (s.items !== undefined && !Array.isArray(s.items)) err(w, 'items: упражнения навыка это список');
    if (!KINDS[s.kind]) err(w, `kind: вид навыка (${Object.keys(KINDS).join(', ')})`);
    if (!String(s.can || '').trim()) err(w, 'нет описания «что умеет ученик» (can)');
    else if (low(s.can) === low(s.title)) err(w, 'can повторяет title: напишите, что ученик делает, одним предложением с глаголом');
    // одинаковые тексты у разных навыков: признак шаблона (за это 13.11 отвергли каталог из 1131 навыка)
    for (const [map, key, name] of [[seenCan, low(s.can), 'описание (can)'], [seenTitle, low(s.title), 'название (title)']]) {
      if (!key) continue;
      if (map.has(key)) err(w, `${name} слово в слово как у навыка ${map.get(key)}`); else map.set(key, s.id);
    }
  }
  // круговые зависимости
  const state = new Map();
  const walk = (id, path) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) { err(`навык ${id}`, `круговая зависимость: ${[...path.slice(path.indexOf(id)), id].join(' → ')}`); return; }
    state.set(id, 1);
    for (const n of skillById.get(id)?.needs || []) if (skillById.has(n) && n !== id) walk(n, [...path, id]);
    state.set(id, 2);
  };
  for (const s of skills) walk(s.id, []);
  // дерево развития: корень дерева это навык, на котором стоят другие; без этого навык висит отдельно
  const opens = new Set(skills.flatMap((s) => s.needs || []));
  for (const s of skills) if (!s.legacy && !(s.needs || []).length && !opens.has(s.id)) warn(`навык ${s.id}`, 'навык вне дерева: ни на чём не стоит и ничего не открывает. Запишите, на каких навыках он стоит (needs)');

  // ───────── всё по навыкам (25.11): что выучено к уроку, какие теги уже ввели, чем делают задания
  const before = new Map(); // урок → навыки уроков, которые стоят в карте раньше
  {
    const seen = new Set();
    // урок растяжки знает всё до своего after и уроки растяжки перед ним; урокам карты после after его навыки не достаются
    const extra = new Map(); // after → навыки уроков растяжки, пройденных к этому месту
    for (const l of lessons.filter((x) => order.has(x.id)).sort((a, b) => order.get(a.id) - order.get(b.id))) {
      const after = stretchOf.get(l.id);
      if (after) { const got = extra.get(after) || new Set(); before.set(l.id, new Set([...seen, ...got])); for (const id of l.skills || []) got.add(id); extra.set(after, got); continue; }
      before.set(l.id, new Set(seen)); for (const id of l.skills || []) seen.add(id);
    }
  }
  const tagsOf = (ids) => [...ids].flatMap((id) => skillById.get(id)?.tags || []).map((t) => String(t).toLowerCase());
  const courseTags = new Set(tagsOf(skillById.keys())); // все теги, которые вводит курс: чего здесь нет, того нет и в уроках (выдуманный неверный вариант)
  const closure = (id, got = new Set()) => { if (got.has(id)) return got; got.add(id); for (const n of skillById.get(id)?.needs || []) closure(n, got); return got; };
  const named = (id) => `«${skillById.get(id)?.title || id}»`;
  // Термины-слова (docs/STANDARD.md, 2.3): слово записано у навыка, который его вводит. Ищется с начала слова, без учёта регистра:
  // «каркас» найдёт и «каркаса». Слово, которое термином не записано, движок не видит (у тегов иначе: проверяется весь код)
  const termHome = new Map(); // слово → навык, который его вводит
  for (const s of skills) for (const t of Array.isArray(s.terms) ? s.terms : []) if (String(t).trim().length > 1 && !termHome.has(String(t).toLowerCase())) termHome.set(String(t).toLowerCase(), s.id);
  const termRe = new Map([...termHome.keys()].map((t) => [t, new RegExp('(?<![\\p{L}\\d])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu')]));
  // слова из текста, которые ещё не ввели: навыка-хозяина нет среди уже выученных
  const early = (v, learnt) => { const text = flat(v).join('\n'); return [...termHome].filter(([t, id]) => !learnt.has(id) && termRe.get(t).test(text)).map(([t, id]) => [skills.find((s) => s.id === id).terms.find((x) => String(x).toLowerCase() === t), id]); };
  const whose = (id) => `его вводит навык ${named(id)}${home.has(id) ? ` (${home.get(id)[0]})` : ''}`;
  for (const s of skills) if (s.terms !== undefined && (!Array.isArray(s.terms) || s.terms.some((t) => String(t).trim().length < 2))) err(`навык ${s.id}`, 'terms: слова, которые вводит навык, списком: ["каркас", "Ctrl+S"]');
  const tools = course.tools || null; // чем ученик делает задания: { тренажёр: {}, редактор: { skill: навык «установить» } }
  for (const [k, t] of Object.entries(tools || {})) {
    if (!String(t?.title || '').trim()) err('course.json', `tools.${k}: нет названия инструмента (title)`);
    if (t?.skill && !skillById.has(t.skill)) err('course.json', `tools.${k}: навыка «${t.skill}» нет среди навыков`);
  }
  for (const s of skills) if (s.tags !== undefined && (!Array.isArray(s.tags) || s.tags.some((t) => !/^[a-z][a-z0-9-]*$/.test(String(t))))) err(`навык ${s.id}`, 'tags: настоящие теги, которые вводит навык, списком: ["h1", "p"]');

  // ───────── уроки
  for (const l of lessons) {
    // старый урок и урок, расписанный по навыкам на старых материалах ("draft": true), сборку не останавливают: что не дописано, идёт замечаниями
    const soft = l.legacy || l.draft ? warn : err;
    if (!expand(l.id) || expand(l.id).length !== 1) err(l.id, 'имя урока: направление и номер, например html/01');
    if (!String(l.title || '').trim()) err(l.id, 'нет названия урока (title)');
    if (!(l.skills || []).length) soft(l.id, 'у урока нет навыков');
    for (const id of l.skills || []) if (!skillById.has(id)) err(l.id, `навыка «${id}» нет среди навыков`);
    const mine = new Set(l.skills || []);
    // сначала обязательные навыки, потом дополнительные: первое занятие урока это обязательные, второе начинается с первого дополнительного
    const firstExtra = (l.skills || []).findIndex((id) => skillById.get(id)?.extra);
    if (firstExtra === 0) err(l.id, 'у урока нет обязательных навыков: урок из одних дополнительных быстрой группе нечем пройти');
    else if (firstExtra > 0 && l.skills.slice(firstExtra).some((id) => skillById.has(id) && !skillById.get(id).extra)) err(l.id, 'в списке навыков урока сначала обязательные, потом дополнительные: второе занятие начинается с первого дополнительного');

    // сцены
    const scenes = l.scenes || [];
    // ознакомительное занятие: мало нового. Главное понятие это обязательный навык, который объясняют слайдами и который не записан частью другого;
    // навык, которому учит задание по шагам (установить редактор), в счёт не идёт: его делают руками
    if (I && pts.filter((p) => p.kind === 'lesson').slice(0, I.lessons).some((p) => p.lesson === l.id)) {
      const heads = (l.skills || []).filter((id) => { const s = skillById.get(id); return s && !s.extra && s.of === undefined && scenes.some((sc) => sc.must && EXPLAINS.has(sc.role) && (sc.skills || []).includes(id)); });
      if (heads.length > I.heads) soft(l.id, `ознакомительное занятие: главных понятий ${heads.length}, а в первую неделю не больше ${I.heads} (${heads.map((id) => skillById.get(id).title).join('; ')}). Перенесите часть на следующее занятие`);
    }
    for (const id of dupes(scenes.map((s) => s.id))) err(l.id, `сцена «${id}» записана дважды`);
    for (const s of scenes) {
      const w = `${l.id} · сцена ${s.id}`;
      if (!ROLES.includes(s.role)) err(w, `role: роль сцены (${ROLES.join(', ')})`);
      if (!num(s.minutes)) soft(w, 'minutes: сколько минут занимает сцена');
      for (const id of s.skills || []) if (!skillById.has(id)) err(w, `навыка «${id}» нет среди навыков`);
      if (!l.legacy) for (const [level, text] of sceneLimits(s)) (level === 'error' ? err : warn)(w, text);
    }
    if (scenes.every((s) => num(s.minutes)) && f.presentationMax > 0) {
      // нагрузка первого занятия: слайды, которые относятся только к дополнительным навыкам, идут во второе занятие (docs/STANDARD.md, 2.9)
      const first = scenes.filter((s) => !((s.skills || []).length && s.skills.every((id) => skillById.get(id)?.extra)));
      const p = fit(first, { budget: f.presentationMax });
      if (p.over) soft(l.id, `обязательные сцены занимают ${round1(sum(first.filter((s) => s.must).map((s) => s.minutes)))} мин при норме ${f.presentationMax}: урок перегружен на ${p.over} мин`);
      const runs = explainRuns(p.scenes);
      if (runs.length && !l.legacy) soft(l.id, `объясняющих экранов подряд больше двух (${runs.map((r) => r.join(', ')).join(' | ')}): после двух нужно действие учеников`);
    }
    // навыку «делать руками» может учить и практика: задание с подсказками по шагам, где он назван
    const guided = new Set((l.practice || []).filter((t) => t.step === 'guided' && (t.steps || []).length).flatMap((t) => t.skills || []));
    // что ученик знает к началу практики: навыки прошлых уроков и то, что объяснила презентация этого урока
    const have = new Set([...(before.get(l.id) || []), ...(l.legacy ? mine : scenes.filter((s) => s.must && EXPLAINS.has(s.role)).flatMap((s) => s.skills || []).filter((id) => mine.has(id)))]);
    const trackLang = (course.tracks || []).find((t) => t.id === String(l.id).split('/')[0])?.lang;
    const aliasWords = Object.keys(l.alias || course.alias || {}).map((w) => w.toLowerCase());
    const known = new Set([...aliasWords, ...tagsOf(before.get(l.id) || []), ...tagsOf(mine)]); // теги, которые к концу объяснения введены
    const unknown = (v, allow = known) => [...tagsIn(v)].filter((t) => !allow.has(t));
    const learnt = new Set([...(before.get(l.id) || []), ...mine]); // навыки, которые к практике этой темы уже ввели
    const NOT_YET = 'ещё не введён ни одним навыком этого и прошлых уроков';
    // слайд из карточки навыка показывает только теги, которые к нему уже ввели: навыки прошлых уроков и те, что уже начаты в этом
    if (l.built) {
      const started = new Set(before.get(l.id) || []);
      for (const s of scenes) {
        for (const id of s.skills || []) started.add(id);
        for (const tag of unknown(shownOf(s), new Set([...aliasWords, ...tagsOf(started)]))) err(`${l.id} · сцена ${s.id}`, `на слайде тег <${tag}>, а его ещё не ввели: навык с этим тегом объясняется позже`);
        for (const [word, id] of early(shownOf(s), started)) err(`${l.id} · сцена ${s.id}`, `на слайде слово «${word}…», а его ещё не ввели: ${whose(id)}`);
      }
    }
    const todo = new Map(); // черновик: чего не хватает навыку, одной строкой на навык
    const lack = (id, text) => (todo.get(id) || todo.set(id, []).get(id)).push(text);
    if (!l.legacy) for (const id of mine) {
      if (guided.has(id) || scenes.some((s) => s.must && EXPLAINS.has(s.role) && (s.skills || []).includes(id))) continue;
      if (l.draft) lack(id, 'нет слайдов объяснения');
      else err(`${l.id} · навык ${id}`, 'нет обязательной сцены с объяснением (карточка explain у навыка или сцена урока с role: model или demo, must: true) и нет задания с подсказками по шагам, где он назван');
    }

    // упражнения
    const items = l.items || [];
    for (const id of dupes(items.map((i) => i.id))) err(l.id, `упражнение «${id}» записано дважды`);
    const bySkill = new Map();
    for (const it of items) {
      const w = `${l.id} · упражнение ${it.id}`;
      if (!mine.has(it.skill)) { err(w, `навык «${it.skill}» не из этого урока`); continue; }
      const problems = shape(it);
      for (const t of problems) err(w, t);
      if (!problems.length) for (const t of prove(it, { run, alias: l.alias || course.alias })) err(w, t);
      if (!problems.length && lengthCue(it)) warn(w, 'верный ответ заметно длиннее остальных вариантов: его можно угадать по длине, не зная темы');
      // всё по навыкам: в коде упражнения только введённые теги; написать сам ученик может то, что показано в задании или вводит навык упражнения
      // язык упражнения без своего "lang" это язык блока (tracks[].lang): в блоке TypeScript запись <Product> это тип, а не тег
      if (!l.legacy && !skillById.get(it.skill)?.legacy && (it.lang || trackLang || 'html') === 'html') {
        // нарочно неверный вариант (лишнее в пропуске, неверный ответ выбора) может быть выдуманным тегом (<phone> вместо tel:):
        // его нет ни в одном навыке курса — не ругаемся; настоящий, но ещё не пройденный тег в неверном варианте — по-прежнему замечание
        const right = new Set([].concat(it.correct ?? []));
        const isDecoy = (i) => it.type === 'choice' && Array.isArray(it.options) && !right.has(i);
        const shown = textOf({ ...it, extra: undefined, options: (it.options || []).filter((_, i) => !isDecoy(i)) }, ITEM_SERVICE);
        const decoys = [it.extra, (it.options || []).filter((_, i) => isDecoy(i))];
        for (const tag of new Set([...unknown(shown), ...unknown(decoys).filter((t) => courseTags.has(t))])) soft(w, `тег <${tag}> ${NOT_YET}`);
        for (const [word, id] of early(textOf(it, ITEM_SERVICE), learnt)) soft(w, `слово «${word}…» ещё не ввели: ${whose(id)}`);
        if (it.type === 'write') {
          const own = new Set([...aliasWords, ...tagsOf(closure(it.skill)), ...tagsIn([it.text, it.code, it.before, it.after, it.given])]);
          for (const tag of unknown(it.accept, own).filter((t) => known.has(t))) err(w, `ученик должен написать тег <${tag}>, а он не показан в задании и не относится к навыку ${named(it.skill)}: назовите тег в тексте задания`);
        }
      }
      (bySkill.get(it.skill) || bySkill.set(it.skill, []).get(it.skill)).push(it);
    }
    for (const id of mine) {
      const list = bySkill.get(id) || [], s = skillById.get(id);
      if (!s) continue;
      const w = `${l.id} · навык ${id}`;
      // запас разных упражнений: повтор того же вопроса проверяет память на ответ, а не навык (SPEC.md, модуль 1)
      const made = (l.practice || []).some((t) => (t.skills || []).includes(id));
      const proven = made || list.some((it) => strength(ITEMS[it.type]) >= strength(proofOf(s)));
      if (l.draft) {
        if (list.length < 2) lack(id, `упражнений ${list.length} из 2`);
        if (!proven) lack(id, `нет упражнения вида «${proofOf(s)}», которым навык подтверждается`);
        if (todo.has(id)) warn(w, `${s.extra ? 'дополнительный навык, ' : ''}материалы не дописаны: ${todo.get(id).join('; ')}`);
        continue;
      }
      if (list.length < 2) soft(w, `упражнений ${list.length}, нужно не меньше 2`);
      if (!l.legacy && !proven) err(w, `навык подтверждается видом «${proofOf(s)}», а такого упражнения нет: выбором варианта этот навык подтвердить нельзя`);
    }

    // практика
    for (const t of l.practice || []) {
      const w = `${l.id} · задание ${t.id}`;
      if (!STEPS.includes(t.step)) err(w, `step: ступень практики (${STEPS.join(', ')})`);
      if (t.part !== undefined && t.part !== 'extra') err(w, 'part: задание «своя страница» (дома, растёт от урока к уроку) отмечают так: "part": "extra"');
      if (t.max !== undefined && !['build', 'write'].includes(t.max)) err(w, 'max: до какой ступени упражнения в этом задании: "build" (только собрать) или "write"');
      for (const id of t.skills || []) if (!skillById.has(id)) err(w, `навыка «${id}» нет среди навыков`);
      // всё по навыкам: чем делают задание и на что опирается каждый шаг. Старое задание (из старого урока) проверяется только на инструмент
      const old = l.legacy || t.legacy, T = tools?.[t.tool], steps = Array.isArray(t.steps) ? t.steps : [];
      if (tools && !T && !old) err(w, `tool: чем ученик делает задание (${Object.keys(tools).join(', ')})`);
      const need = T?.skill; // навык, без которого инструментом не воспользоваться
      const blocked = (id) => need && id !== need && !have.has(need);
      if (!tools || old || !steps.length) {
        if (blocked()) err(w, `задание делают в «${T.title}», а навык ${named(need)} ещё не выучен: сначала шаг, который ему учит`);
        if (tools && !old) for (const id of (t.skills || []).filter((x) => skillById.has(x) && !have.has(x))) err(w, `навык ${named(id)} к этому заданию ещё не выучен`);
        continue;
      }
      steps.forEach((st, k) => {
        const ws = `${w} · шаг ${k + 1}`;
        if (!st || typeof st !== 'object') { err(ws, 'у шага не назван навык: { "do": "что сделать", "skill": "навык" }'); return; }
        if (!String(st.do || '').trim()) err(ws, 'do: что сделать ученику');
        // ссылка шага: подпись и адрес (сайт с https:// или файл этого сайта с /)
        if (st.link !== undefined && !(Array.isArray(st.link) && st.link.length === 2 && String(st.link[0] || '').trim() && /^(https:\/\/|\/)\S+$/.test(String(st.link[1])))) err(ws, 'link: ссылка шага это подпись и адрес: ["Скачать VS Code", "https://code.visualstudio.com/"]');
        const id = st.skill;
        if (!skillById.has(id)) { err(ws, id ? `навыка «${id}» нет среди навыков` : 'skill: на какой навык опирается шаг'); return; }
        if (blocked(id)) err(ws, `шаг делают в «${T.title}», а навык ${named(need)} ещё не выучен: сначала шаг, который ему учит`);
        if (!have.has(id)) {
          const at = home.get(id)?.[0];
          if (at !== l.id) err(ws, `опирается на навык ${named(id)}, а он изучается позже (${at})`);
          else if (t.step !== 'guided') err(ws, `навыку ${named(id)} ещё не учили: слайдов объяснения у него нет, а учить новому может только задание с подсказками`);
          else {
            const miss = (skillById.get(id).needs || []).filter((n) => !have.has(n));
            if (miss.length) err(ws, `учит навыку ${named(id)}, а он стоит на ${miss.map(named).join(', ')}: этому ещё не учили`);
            have.add(id);
          }
        }
        for (const tag of unknown(st.do)) err(ws, `тег <${tag}> ${NOT_YET}`);
        for (const [word, id] of early(st.do, learnt)) err(ws, `слово «${word}…» ещё не ввели: ${whose(id)}`);
      });
    }
    const inClass = sum((l.practice || []).filter((t) => t.step !== 'home').map((t) => t.minutes || 0));
    if (!(l.practice || []).some((t) => t.step === 'solo')) soft(l.id, 'нет задания ступени «сам» (solo)');
    else if (inClass < L.practiceMin) warn(l.id, `заданий на уроке на ${inClass} мин, а практика не меньше ${L.practiceMin}: ученикам будет нечего делать ${L.practiceMin - inClass} мин`);

    // ответы старого теста урока → новые навыки (чтобы прежние результаты учеников не пропали)
    for (const [q, id] of Object.entries(l.quiz || {})) {
      const at = home.get(id)?.[0];
      if (!at) err(l.id, `quiz: вопрос «${q}» привязан к навыку «${id}», которого нет ни в одном уроке`);
      else if (at !== l.id && !(order.get(at) < order.get(l.id))) err(l.id, `quiz: вопрос «${q}» привязан к навыку «${id}» из более позднего урока ${at}`);
    }
  }
  return out;
}

export const errorsOf = (issues) => issues.filter((x) => x.level === 'error');
