// Мотивация (docs/ENGINE-TZ.md, раздел 11): ачивки за настоящие события учёбы и рейтинг недели по усилию.
// Ничего не хранится: всё считается из ответов. Ачивка не отбирается: условие проверяется по истории, а не «на сейчас».
import { strength } from './standard.js';
import { skillState } from './memory.js';

const DAY = 864e5;
const dayOf = (ms, tz = 6) => new Date(ms + tz * 3600e3).toISOString().slice(0, 10); // местный день (Бишкек: UTC+6)

// Самая длинная серия дней подряд и серия на сегодня. days: дни, когда ученик занимался ('ГГГГ-ММ-ДД')
export function streaks(days, today) {
  const set = [...new Set(days)].sort();
  let best = 0, run = 0, prev = null;
  for (const d of set) { run = prev && Date.parse(d) - Date.parse(prev) === DAY ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  // серия не сгорает до конца сегодняшнего дня: считается и «по вчера»
  let now = 0;
  for (let t = Date.parse(set.includes(today) ? today : new Date(Date.parse(today) - DAY).toISOString().slice(0, 10)); set.includes(new Date(t).toISOString().slice(0, 10)); t -= DAY) now++;
  return { best, now };
}

// Неделя занятий (30.11, SPEC.md §7.28): цель «4 дня из 7» вместо жёсткой серии. Один пропуск привычке не вредит (Lally 2010),
// а обрыв серии ведёт к уходу, если её нельзя спасти; цели с запасными днями держат лучше. Поэтому 3 дня в неделю можно
// пропустить без потерь, а «недель подряд» считает недели, где цель выполнена; текущая неделя не сгорает, пока не кончилась.
// День засчитывается за занятие: ответ в тренировке, батле, тесте или урок, на котором ученик был.
export const WEEK_GOAL = 4;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
export function weekGoal(days, today, goal = WEEK_GOAL) {
  const set = new Set(days), t = Date.parse(today);
  const monday = t - ((new Date(t).getUTCDay() || 7) - 1) * DAY;
  const count = (from) => { let n = 0; for (let i = 0; i < 7; i++) if (set.has(iso(from + i * DAY))) n++; return n; };
  const week = Array.from({ length: 7 }, (_, i) => set.has(iso(monday + i * DAY)));
  const done = week.filter(Boolean).length;
  let weeks = done >= goal ? 1 : 0;
  for (let w = monday - 7 * DAY; count(w) >= goal; w -= 7 * DAY) weeks++;
  return { goal, done, days: week, weeks };
}

// Каталог ачивок: за что, а не «за место среди других»
export const ACHIEVEMENTS = [
  ['first-step', 'Первый шаг', 'Первый верный ответ в тренировке или тесте'],
  ['own-code', 'Сам написал', 'Первый код, написанный самостоятельно и проверенный'],
  ['comeback', 'Исправил ошибку', 'Подтвердил навык после ошибки'],
  ['keeper', 'Ничего не просрочено', 'Неделя, за которую ни один навык не истёк и не потерялся'],
  ['exam-ready', 'Готов к тестированию', 'Все навыки тестирования подтверждены до его начала'],
  ['block', 'Блок подтверждён', 'Каждый обязательный навык блока подтверждён хотя бы раз'],
  ['stage', 'Этап пройден', 'Каждый обязательный навык этапа подтверждён хотя бы раз'],
  ['beyond', 'Сверх программы', 'Подтверждён первый дополнительный навык'],
  ['exam-fixed', 'Пробелы закрыты', 'Каждый навык, в котором была ошибка на тестировании, после него отвечен верно'],
  ['streak-7', 'Неделя подряд', 'Семь дней занятий подряд'],
  ['streak-30', 'Месяц подряд', 'Тридцать дней занятий подряд'],
  ['streak-100', 'Сто дней подряд', 'Сто дней занятий подряд'],
];

// answers: все ответы ученика по времени · days: дни занятий · exams: [{ id, at }] когда были или будут тестирования
export function achievements(pack, { answers = [], days = [], exams = [], now = Date.now(), tz = 6 } = {}) {
  const got = [];
  const add = (id, at, more = {}) => { const a = ACHIEVEMENTS.find((x) => x[0] === id); got.push({ id: more.key || id, title: more.title || a[1], text: a[2], at }); };
  const by = new Map();
  for (const a of answers) if (pack.skills[a.skill]) (by.get(a.skill) || by.set(a.skill, []).get(a.skill)).push(a);
  const state = (id, at) => skillState((by.get(id) || []).filter((e) => e.at <= at), pack.skills[id], pack.memory.days, at);
  const st = new Map([...by.keys()].map((id) => [id, state(id, now)]));
  const core = (id) => !pack.skills[id]?.extra;

  const firstOk = answers.find((a) => a.ok);
  if (firstOk) add('first-step', firstOk.at);
  const wrote = answers.find((a) => a.ok && !a.retry && strength(a.how) >= strength('write'));
  if (wrote) add('own-code', wrote.at);
  const back = [...st.values()].map((s) => s.comeback).filter(Boolean).sort((a, b) => a - b)[0];
  if (back) add('comeback', back);

  // неделя без просрочек: от первого подтверждения ищем окно в первый срок годности, которое не задел ни один провал
  const W = pack.memory.days[0] * DAY;
  const start = Math.min(...[...st.values()].map((s) => s.first).filter(Boolean));
  if (Number.isFinite(start)) {
    let cursor = start, at = null;
    for (const [from, to] of [...st.values()].flatMap((s) => s.lapses).sort((a, b) => a[0] - b[0])) {
      if (at === null && from - cursor >= W) at = cursor + W;
      cursor = Math.max(cursor, to ?? Infinity);
    }
    if (at === null && now - cursor >= W) at = cursor + W;
    if (at !== null) add('keeper', at);
  }

  // готов к тестированию: на момент его начала все его навыки подтверждены и не просрочены
  for (const e of exams) {
    const exam = pack.exams[e.id];
    if (!exam || e.at > now) continue;
    const skills = [...exam.lessons, ...exam.again].flatMap((l) => pack.lessons[l]?.skills || []).filter(core);
    if (skills.length && skills.every((id) => state(id, e.at).confirmed)) add('exam-ready', e.at, { key: 'exam-ready:' + e.id, title: 'Готов: ' + exam.title });
  }

  // блок и этап: каждый обязательный навык подтверждён хотя бы раз (потом сроки могут истечь, ачивка остаётся).
  // Дополнительные навыки не считаются: группа могла их не проходить (docs/STANDARD.md, 2.9)
  const whole = (lessons) => { const firsts = lessons.flatMap((l) => l.skills).filter(core).map((id) => st.get(id)?.first); return firsts.length && firsts.every(Boolean) ? Math.max(...firsts) : null; };
  for (const b of pack.blocks || []) {
    const at = whole(Object.values(pack.lessons).filter((l) => b.tracks.includes(l.track)));
    if (at) add('block', at, { key: 'block:' + b.n, title: 'Блок подтверждён: ' + b.title });
  }
  (pack.modules || []).forEach((m, i) => {
    const at = whole(m.lessons.map((l) => pack.lessons[l]).filter(Boolean));
    if (at) add('stage', at, { key: 'stage:' + (i + 1), title: 'Этап пройден: ' + m.title });
  });
  // сверх программы: первый подтверждённый дополнительный навык
  const beyond = [...st].filter(([id, s]) => pack.skills[id].extra && s.first).map(([, s]) => s.first).sort((a, b) => a - b)[0];
  if (beyond) add('beyond', beyond);
  // пробелы закрыты: в каждом навыке, где на тестировании была ошибка, после неё есть верный ответ (повтор в тот же день не считается).
  // Это круг «проверка, разбор, вторая попытка»: ачивка за исправленное, а не за балл
  const wrong = new Map(); // тестирование → навык → когда ошибся
  for (const a of answers) if (a.exam && !a.ok && pack.skills[a.skill]) { const m = wrong.get(a.exam) || wrong.set(a.exam, new Map()).get(a.exam); m.set(a.skill, Math.max(m.get(a.skill) || 0, a.at)); }
  for (const [exam, bad] of wrong) {
    const fixed = [...bad].map(([id, at]) => (by.get(id) || []).find((x) => x.at > at && x.ok && !x.retry)?.at);
    if (fixed.every(Boolean)) add('exam-fixed', Math.max(...fixed), { key: 'exam-fixed:' + exam, title: 'Пробелы закрыты' + (pack.exams[exam] ? ': ' + pack.exams[exam].title : '') });
  }

  const all = [...days, ...answers.map((a) => dayOf(a.at, tz))];
  const s = streaks(all, dayOf(now, tz));
  for (const n of [7, 30, 100]) if (s.best >= n) add('streak-' + n, now);
  return { earned: got.sort((a, b) => a.at - b.at), streak: s, week: weekGoal(all, dayOf(now, tz)), catalog: ACHIEVEMENTS.map(([id, title, text]) => ({ id, title, text })) };
}

// Начало недели (понедельник, местное время)
export function weekStart(now = Date.now(), tz = 6) {
  const d = new Date(now + tz * 3600e3);
  const back = (d.getUTCDay() || 7) - 1;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back) - tz * 3600e3;
}

// Усилие за неделю: сколько разных навыков ученик подтвердил ответом нужного вида и сколько шагов практики сдал.
// Не способности и не весь курс: каждую неделю все начинают с нуля.
export function weekScore(pack, answers, { now = Date.now(), tz = 6 } = {}) {
  const from = weekStart(now, tz);
  const skills = new Set();
  let steps = 0, at = null;
  for (const a of answers) {
    if (a.at < from || a.at > now || !a.ok || a.retry || !pack.skills[a.skill]) continue;
    if (a.how === 'make') { steps++; at = a.at; continue; }
    if (strength(a.how) >= strength(pack.skills[a.skill].proof) && !skills.has(a.skill)) { skills.add(a.skill); at = a.at; }
  }
  return { score: skills.size + steps, skills: skills.size, steps, at };
}

// Рейтинг недели внутри группы. rows: [{ id, name, score, at, out: отказался участвовать }].
// Ученик видит первых трёх и своё место с соседями, а не весь список. Меньше 4 участников: рейтинга нет
// (small: в группе меньше четырёх неотказавшихся, рейтинг не появится и при баллах у всех).
export function rating(rows, me, { enabled = true } = {}) {
  const mine = rows.find((r) => r.id === me);
  if (!enabled || mine?.out) return { on: false, out: !!mine?.out };
  const list = rows.filter((r) => !r.out && r.score > 0).sort((a, b) => b.score - a.score || (a.at ?? Infinity) - (b.at ?? Infinity));
  if (list.length < 4) return { on: false, few: true, small: rows.filter((r) => !r.out).length < 4 };
  const row = (r, i) => ({ place: i + 1, name: r.name, score: r.score, me: r.id === me });
  const i = list.findIndex((r) => r.id === me);
  const near = i < 0 ? [] : list.map(row).slice(Math.max(3, i - 1), i + 2).filter((r) => r.place > 3);
  return { on: true, total: list.length, place: i < 0 ? null : i + 1, top: list.slice(0, 3).map(row), near };
}
