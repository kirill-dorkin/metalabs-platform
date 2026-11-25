// Навык это атом курса (docs/ENGINE-TZ.md, раздел 4.5): в нём самом записано всё, что нужно, чтобы его объяснить и проверить.
// У навыка есть карточка объяснения: список ходов (explain), и свои упражнения (items).
// Урок это список навыков: сцены презентации и упражнения урока движок собирает из навыков сам, в порядке списка.
// Ход задаёт роль сцены и вид слайда движка презентаций (course/engine/engine.js). Вид у всех уроков один,
// меняется только содержимое. Ходы взяты из того, как объясняют хорошие учителя: сначала зачем, потом по шагам
// на примере, с пометками на самом коде, с правильным и ошибочным вариантом рядом, и после каждого навыка вопрос классу.
import { htmlBalanced, shape, depthsOf, indentOf, INDENT } from './items.js';
import { EXPLAINS } from './standard.js';

// ход → роль сцены, подпись над заголовком, как листается (steps: по шагам, tabs: переключатель, parts: по частям,
// side: два окна рядом, второе появляется вторым шагом) и что справа от кода
export const MOVES = {
  why: { role: 'hook', label: 'Зачем', mode: 'tabs', view: 'page' },
  show: { role: 'demo', label: 'По шагам', mode: 'steps', view: 'page' },
  parts: { role: 'model', label: 'Новое понятие', mode: 'parts', view: 'none' },
  versus: { role: 'model', label: 'Не путать', mode: 'tabs', view: 'none' },
  cards: { role: 'model', label: 'Главное' },
  ask: { role: 'check', label: 'Проверка' },
  indent: { role: 'check', label: 'Практика' },
};
const STAGE = new Set(['why', 'show', 'parts', 'versus']);
export const VIEWS = ['page', 'boxes', 'none'];

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// заголовок слайда: *слово* выделяется цветом (остальное обычный текст, без разметки HTML от автора)
const titleHtml = (t) => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const text = (v) => typeof v === 'string' && v.trim() !== '';
const num = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

// Учебная запись: теги русскими словами (<заголовок>). alias переводит их в настоящие теги, чтобы показать страницу и проверить вложенность.
export const real = (code, alias) => (alias ? String(code).replace(/<(\/?)([а-яА-ЯёЁ][\wа-яА-ЯёЁ-]*)/g, (m, sl, name) => '<' + sl + (alias[name.toLowerCase()] || 'span')) : String(code));

// код кадра: кадр без своего кода показывает код предыдущего
export const codeAt = (frames, k) => { for (let i = k; i >= 0; i--) if (typeof frames[i].code === 'string') return frames[i].code; return ''; };
// пометки кадра: ['<p>'] или [['<p>', 'открыли']]; каждая следующая ищется после предыдущей
export function marksAt(code, mark = []) {
  const out = [];
  let from = 0;
  for (const m of mark) {
    const [piece, label] = Array.isArray(m) ? m : [m];
    let at = code.indexOf(piece, from);
    if (at < 0) at = code.indexOf(piece);
    if (at < 0) return null;
    out.push([at, at + piece.length, label || '']);
    from = at + piece.length;
  }
  return out;
}

// Уровни вложенности по строкам кода (учебная запись сначала переводится в настоящие теги)
export const levelsOf = (code, alias) => depthsOf(real(code, alias));

// Опорный ход карточки: один слайд, на котором суть навыка. Его берут «мостик» в другом уроке и урок повторения.
// Автор может отметить его сам ("core": true); иначе это первый объясняющий ход с сутью навыка внизу, иначе первый объясняющий.
export function coreOf(skill) {
  const steps = Array.isArray(skill.explain) ? skill.explain : [];
  const explains = (st) => MOVES[st?.move] && ['model', 'demo'].includes(MOVES[st.move].role);
  const pick = [steps.findIndex((st) => st?.core === true), steps.findIndex((st) => explains(st) && st.sum === true), steps.findIndex(explains)].find((i) => i >= 0);
  return pick === undefined ? -1 : pick;
}

// Ход карточки → сцена урока с данными слайда
export function sceneOf(skill, step, k, { head = skill, lesson = {}, alias = lesson.alias, core = coreOf(skill) } = {}) {
  const M = MOVES[step.move];
  const lang = step.lang || lesson.lang || 'html';
  const sum = step.sum === true ? { sum: skill.gist, term: skill.title } : step.sum ? { sum: step.sum } : {};
  const base = {
    id: `${skill.id}:${k + 1}`, skills: [skill.id], role: M.role, must: step.must !== false, minutes: step.min,
    tag: step.tag || M.label, section: head.title, title: titleHtml(step.title),
    ...(step.lead ? { lead: step.lead } : {}), ...(step.notes ? { notes: step.notes } : {}), ...(k === core ? { core: true } : {}),
  };
  if (step.move === 'ask') return { ...base, type: 'quiz', question: step.question, choices: step.choices, correct: step.correct, explain: step.explain, ...(step.code ? { code: step.code, lang, file: step.file || 'учебная запись' } : {}) };
  if (step.move === 'cards') return { ...base, type: 'points', cards: step.cards, steps: step.cards.length, ...(step.plus ? { plus: true } : {}), ...(step.cols ? { cols: step.cols } : {}), ...sum }; // steps: карточки открываются по одной
  if (step.move === 'indent') return { ...base, type: 'indent', lang, code: step.code, file: step.file || 'учебная запись', ...(alias ? { alias } : {}), ...sum };
  const frames = step.frames;
  return {
    ...base, type: 'stage', lang, file: step.file || 'учебная запись', mode: step.mode || M.mode, view: step.view || M.view,
    steps: frames.length, frames,
    ...(step.note ? { note: step.note } : {}), ...(step.guides ? { guides: true } : {}), ...(step.roles ? { roles: step.roles } : {}),
    ...(step.css ? { css: step.css } : {}), ...(alias ? { alias } : {}), ...sum,
  };
}

// Сборка уроков из навыков. Урок получает упражнения своих навыков, а урок без своих сцен ещё и сцены из их карточек объяснения.
// Словарь учебной записи (alias) общий для курса: карточка навыка одинаково работает в любом уроке.
export function withScenes(src) {
  if (src.assembled) return src;
  const byId = new Map((src.skills || []).map((s) => [s.id, s]));
  const alias = src.course?.alias;
  return {
    ...src,
    assembled: true,
    lessons: (src.lessons || []).map((l) => {
      const mine = (l.skills || []).map((id) => byId.get(id)).filter(Boolean);
      const own = mine.flatMap((s) => (Array.isArray(s.items) ? s.items : []).map((it) => ({ ...it, skill: s.id })));
      // задание по шагам: навыки задания это навыки его шагов (у шага назван навык, на который он опирается)
      const stepped = (t) => (Array.isArray(t.steps) && t.steps.some((st) => st && typeof st === 'object') ? { ...t, skills: [...new Set([...(t.skills || []), ...t.steps.map((st) => st?.skill).filter(Boolean)])] } : t);
      const practice = Array.isArray(l.practice) ? { practice: l.practice.map(stepped) } : {};
      const lesson = { ...l, ...practice, ...(own.length ? { items: [...(l.items || []), ...own] } : {}) };
      const cards = (list) => list.flatMap((s) => {
        const core = coreOf(s);
        return Array.isArray(s.explain) ? s.explain.map((st, k) => (MOVES[st?.move] && (!STAGE.has(st.move) || Array.isArray(st.frames)) ? sceneOf(s, st, k, { head: byId.get(s.of) || s, lesson: l, alias: l.alias || alias, core }) : null)).filter(Boolean) : [];
      });
      if (l.legacy) return lesson;
      if ((l.scenes || []).length) {
        // урок на прежней презентации: навык, который в ней не объясняют, показывается слайдами своей карточки объяснения.
        // Так у дополнительного навыка появляется, что поставить в занятие; идут они после слайдов прежней презентации
        const shown = new Set(l.scenes.filter((sc) => sc.must && EXPLAINS.has(sc.role)).flatMap((sc) => sc.skills || []));
        const more = l.draft ? cards(mine.filter((s) => !shown.has(s.id))) : [];
        return more.length ? { ...lesson, scenes: [...l.scenes, ...more] } : lesson;
      }
      const scenes = cards(mine);
      return scenes.length ? { ...lesson, scenes, built: true } : lesson;
    }),
  };
}

// Проверка карточки объяснения: [уровень, где, что не так]. Примеры кода проверяет машина: автор мог ошибиться в теге.
export function explainIssues(skill, { alias } = {}) {
  const out = [];
  const w = `навык ${skill.id}`;
  if (!Array.isArray(skill.explain) || !skill.explain.length) return [['error', w, 'explain: карточка объяснения это список ходов, в ней нет ни одного']];
  if (!text(skill.gist)) out.push(['error', w, 'нет сути навыка одним предложением (gist): она стоит в итоге урока и под объяснением']);
  if (!skill.explain.some((s) => s.move === 'ask' || s.move === 'indent')) out.push(['warn', w, 'в объяснении нет действия учеников: добавьте вопрос классу (ход ask)']);
  skill.explain.forEach((step, k) => {
    const at = `${w} · ход ${k + 1}`;
    const bad = (t) => out.push(['error', at, t]);
    const M = MOVES[step?.move];
    if (!M) { bad(`move: неизвестный ход «${step?.move}» (есть: ${Object.keys(MOVES).join(', ')})`); return; }
    if (!num(step.min)) bad('min: сколько минут занимает ход');
    if (!text(step.title)) bad('нет заголовка (title)');
    if (step.move === 'ask') {
      for (const t of shape({ type: 'choice', text: step.question, options: step.choices, correct: step.correct, explain: step.explain })) bad(t.replace('задания (text)', 'вопроса (question)'));
      return;
    }
    if (step.move === 'cards') {
      if (!Array.isArray(step.cards) || step.cards.length < 2 || !step.cards.every((c) => Array.isArray(c) && text(c[0]))) bad('cards: нужно не меньше двух карточек [название, пояснение]');
      else if (step.plus && step.cards.length !== 3) bad('plus: сложение показывается тремя карточками: первое + второе = третье');
      return;
    }
    if (step.move === 'indent') {
      const lines = String(step.code || '').split('\n');
      if (lines.length < 3) { bad('code: нужен код не короче трёх строк с верными отступами'); return; }
      if (!htmlBalanced(real(step.code, alias))) bad('в коде не закрыт тег или теги закрыты не по порядку');
      else if (lines.some((l) => l.match(/^ */)[0].length % INDENT)) bad(`отступ в коде должен быть кратен ${INDENT} пробелам`);
      else if (lines.map(indentOf).join() !== levelsOf(step.code, alias).join()) bad(`отступы в коде не совпадают с вложенностью: должны быть уровни ${levelsOf(step.code, alias).join(', ')}`);
      else if (!lines.some((l) => indentOf(l) > 0)) bad('в коде нет ни одной вложенной строки: сдвигать нечего');
      return;
    }
    const frames = step.frames, mode = step.mode || M.mode, view = step.view || M.view;
    if (!Array.isArray(frames) || !frames.length) { bad('frames: нет ни одного кадра'); return; }
    if (!VIEWS.includes(view)) bad(`view: что показывать рядом с кодом (${VIEWS.join(', ')})`);
    if (!['steps', 'tabs', 'parts', 'side'].includes(mode)) bad('mode: как листается ход (steps, tabs, parts, side)');
    if (mode === 'side' && (frames.length !== 2 || !frames.every((f) => text(f.label)) || !frames.some((f) => text(f.code)))) bad('рядом: ровно два окна, у каждого подпись (label), код хотя бы у первого');
    if (mode === 'tabs' && (frames.length < 2 || !frames.every((f) => text(f.label)))) bad('переключатель: нужно не меньше двух кадров, у каждого подпись (label)');
    if (mode === 'steps' && (frames.length < 2 || !frames.every((f) => text(f.say)))) bad('по шагам: нужно не меньше двух кадров, у каждого фраза учителя (say)');
    if (mode === 'parts' && (frames.length < 3 || !frames.slice(1).every((f) => text(f.name) && text(f.say) && (f.mark || f.sel)))) bad('по частям: первый кадр без выбора, дальше не меньше двух частей, у каждой название (name), пояснение (say) и что выделить (mark или sel)');
    if (!frames.some((f) => text(f.code) || text(f.page))) bad('ни в одном кадре нет ни кода (code), ни страницы (page)');
    frames.forEach((f, i) => {
      const code = codeAt(frames, i), where = `кадр ${i + 1}`;
      if (f.mark && !marksAt(code, f.mark)) bad(`${where}: пометка (mark) не найдена в коде`);
      if (lang(step) !== 'html' || !/<[a-zA-Zа-яА-ЯёЁ/]/.test(code)) return;
      const ok = htmlBalanced(real(code, alias));
      if (!f.bad && !ok) bad(`${where}: в коде не закрыт тег или теги закрыты не по порядку (кадр с ошибкой помечается "bad": true)`);
      if (f.bad === true && ok) bad(`${where}: кадр помечен как ошибка, а теги в нём закрыты верно (если ошибка в смысле, а не в тегах: "bad": "meaning")`);
    });
  });
  return out;
}
const lang = (step) => step.lang || 'html';
