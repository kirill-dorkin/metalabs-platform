// Расклад урока и сборка презентации (docs/ENGINE-TZ.md, раздел 4).
// Формула урока: презентация → тест → перерыв → самостоятельная практика. Все минуты берутся из паспорта курса.
// testHome в паспорте (27.12, Кирилл: «тест по уроку был не в презентации, а только для открытия дз»): тест ученик проходит в кабинете
// перед домашним заданием, на уроке его нет; test тогда говорит только, на сколько минут собирать сам тест
import { EXPLAINS, OPTIONAL_ORDER, STEPS, sum, round1, rng, shuffle, strength } from './standard.js';

// Рамка урока: из чисел паспорта следует, сколько остаётся на презентацию (90 − 10 − 10 − 30 = 40).
// Тест в кабинете (testHome): презентация от этого не растёт, его минуты достаются практике
export function frame(lesson) {
  const { minutes, break: rest, practiceMin } = lesson, test = lesson.testHome ? 0 : lesson.test;
  return { minutes, test, break: rest, practiceMin, presentationMax: minutes - lesson.test - rest - practiceMin };
}

// Расклад урока при презентации длиной presentation минут: практике достаётся всё, что осталось
export function timeline(lesson, presentation) {
  const f = frame(lesson);
  const practice = round1(f.minutes - presentation - f.test - f.break);
  return {
    parts: [
      { kind: 'presentation', minutes: round1(presentation) },
      ...(f.test ? [{ kind: 'test', minutes: f.test }] : []),
      { kind: 'break', minutes: f.break },
      { kind: 'practice', minutes: Math.max(0, practice) },
    ],
    ok: practice >= f.practiceMin,
    short: Math.max(0, round1(f.practiceMin - practice)), // сколько минут не хватает практике до нормы
  };
}

// Время сцены для группы. Норма: план автора, а если сцену показывали 3 раза и больше, медиана факта
// («норму не меняем по одному наблюдению», SPEC.md, принцип 4). pace: темп группы к этой же норме.
export function sceneMinutes(scene, { pace = 1, facts = {} } = {}) {
  const fact = facts[scene.id];
  return round1((fact && fact.n >= 3 ? fact.median : scene.minutes) * pace);
}

// Собрать презентацию в бюджет минут.
//   обязательные сцены идут по порядку урока, пока помещаются; первая, что не поместилась, и всё после неё: «не успеть»
//   (урок объясняет навыки по порядку: пропустить середину и объяснить конец нельзя);
//   дополнительные добавляются по порядку ролей (сначала действия учеников), пока есть время.
//   сцены итога (role: sum: шпаргалка, словарь) сюда не входят: они идут после практики (lessonPlan: closing).
export function fit(all, { budget, pace = 1, facts = {} } = {}) {
  const scenes = all.filter((s) => s.role !== 'sum');
  const t = (s) => sceneMinutes(s, { pace, facts });
  const pos = new Map(scenes.map((s, i) => [s.id, i]));
  const taken = new Set(), cut = [], dropped = [];
  let minutes = 0, full = true;
  for (const s of scenes.filter((x) => x.must)) {
    if (full && minutes + t(s) <= budget) { taken.add(s.id); minutes += t(s); } else { full = false; cut.push(s); }
  }
  const optional = scenes.filter((s) => !s.must)
    .sort((a, b) => OPTIONAL_ORDER.indexOf(a.role) - OPTIONAL_ORDER.indexOf(b.role) || pos.get(a.id) - pos.get(b.id));
  for (const s of optional) {
    if (full && minutes + t(s) <= budget) { taken.add(s.id); minutes += t(s); } else dropped.push(s.id);
  }
  const list = scenes.filter((s) => taken.has(s.id)).map((s) => ({ ...s, minutes: t(s) }));
  const covered = new Set(list.filter((s) => s.must).flatMap((s) => s.skills || []));
  return {
    scenes: list,
    minutes: round1(minutes),
    over: Math.max(0, round1(sum(scenes.filter((s) => s.must).map(t)) - budget)), // на сколько минут перегружено обязательное
    cut: [...new Set(cut.flatMap((s) => s.skills || []))].filter((id) => !covered.has(id)), // навыки, которые не успеть
    cutScenes: cut.map((s) => s.id),
    dropped,
  };
}

// Объясняющие экраны подряд: больше двух нельзя, после двух нужно действие ученика
export function explainRuns(scenes) {
  const runs = [];
  let run = [];
  for (const s of [...scenes, { role: 'end' }]) {
    if (EXPLAINS.has(s.role)) run.push(s.id);
    else if (s.role !== 'sum') { if (run.length > 2) runs.push(run); run = []; }
  }
  return runs;
}

// На уроке: учитель листает в своём темпе, движок по часам пересобирает остаток.
//   shown: какие сцены уже показаны; elapsed: минут с начала презентации.
//   Сегодняшний темп: факт к норме по показанным сценам (с третьей сцены), иначе темп группы.
export function replan(scenes, { budget, shown = [], elapsed = 0, pace = 1, facts = {} } = {}) {
  const pos = new Map(scenes.map((s, i) => [s.id, i]));
  const done = shown.filter((id) => pos.has(id));
  const last = Math.max(-1, ...done.map((id) => pos.get(id)));
  const planned = sum(done.map((id) => sceneMinutes(scenes[pos.get(id)], { facts })));
  const today = done.length >= 3 && planned > 0 ? elapsed / planned : pace;
  const left = Math.max(0, round1(budget - elapsed));
  return { ...fit(scenes.slice(last + 1), { budget: left, pace: today, facts }), pace: Math.round(today * 100) / 100, left };
}

// Тест урока: сначала по одному упражнению на каждый навык, потом по второму, пока есть время. Только быстрые виды
// (выбрал, собрал). later: навыки, которым места не хватило, они первыми попадут в тренировку ученика.
//   skip: навыки, которые сегодня не объяснили (объяснение сократили, они ушли в «продолжим на следующем уроке»): в тест не входят
export function lessonTest(pack, lesson, { minutes, seed = lesson.id, skip = [] } = {}) {
  const rand = rng('test:' + seed);
  const fast = (it) => it && strength(it.how) <= strength('build');
  // тест идёт до практики: навык, которому учит только задание с подсказками, в тест не входит
  const shown = new Set(lesson.scenes.flatMap((s) => s.skills || []));
  const later0 = new Set([...skip, ...(lesson.practice || []).filter((t) => t.step === 'guided').flatMap((t) => t.skills || []).filter((id) => !shown.has(id))]);
  const bySkill = lesson.skills.filter((id) => !later0.has(id)).map((id) => ({ id, items: shuffle(lesson.items.map((i) => pack.items[i]).filter((it) => fast(it) && it.skill === id), rand) }));
  const items = [], later = [];
  let used = 0;
  for (let round = 0, any = true; any; round++) {
    any = false;
    for (const s of bySkill) {
      const it = s.items[round];
      if (!it) continue;
      if (used + it.minutes > minutes) { if (!round) later.push(s.id); continue; }
      items.push(it.id); used += it.minutes; any = true;
    }
  }
  for (const s of bySkill) if (!s.items.length) later.push(s.id);
  return { minutes: round1(used), items, later };
}

// Практика: лестница заданий урока по ступеням (с подсказками → сам → домашнее)
export function practicePlan(lesson, minutes) {
  const tasks = lesson.practice || [];
  return { minutes, steps: STEPS.map((step) => ({ step, tasks: tasks.filter((t) => t.step === step) })).filter((s) => s.tasks.length) };
}

// План урока для группы: расклад 90 минут, презентация, тест, практика и причины решений.
//   budget: учитель может сам сократить презентацию (больше практики); выше нормы нельзя: практика не меньше practiceMin
//   before: сцены, которые движок ставит в начало (вспомнить, «мостик»), см. adapt.js
export function lessonPlan(pack, lessonId, { budget, pace = 1, facts = {}, before = [], seed } = {}) {
  const lesson = pack.lessons[lessonId];
  if (!lesson) return null;
  const f = frame(pack.lesson);
  const B = Math.min(budget ?? f.presentationMax, f.presentationMax);
  // ознакомительное занятие (docs/STANDARD.md, 2.10): только главное объяснение. Дополнительные слайды время не добирают: оно уходит практике
  const lean = lesson.intro;
  const extra = lean ? lesson.scenes.filter((s) => !s.must && s.role !== 'sum').length : 0;
  const presentation = fit([...before, ...lesson.scenes.filter((s) => s.must || s.role === 'sum' || !lean)], { budget: B, pace, facts });
  const tl = timeline(pack.lesson, presentation.minutes);
  const title = (id) => pack.skills[id]?.title || id;
  const why = [];
  if (pace !== 1) why.push(`Время сцен посчитано по темпу группы: ${pace > 1 ? 'медленнее' : 'быстрее'} плана в ${Math.round(pace * 100) / 100} раза.`);
  if (presentation.over) why.push(`Объяснение не помещается в ${B} мин: лишние ${presentation.over} мин. Не успеть: ${presentation.cut.map(title).join('; ') || 'конец урока'}. Это уйдёт в «продолжим на следующем уроке» и в тренировку учеников.`);
  else if (extra) why.push(`Ознакомительное занятие: показано только главное объяснение. Дополнительных слайдов ${extra}: время отдано практике.`);
  else if (presentation.dropped.length) why.push(`Дополнительных сцен убрано: ${presentation.dropped.length}. Иначе практике осталось бы меньше ${f.practiceMin} мин.`);
  const runs = explainRuns(presentation.scenes);
  if (runs.length) why.push(`Объясняющих экранов подряд больше двух: ${runs.map((r) => r.length).join(', ')}. После двух нужно действие учеников.`);
  return {
    lesson: { id: lesson.id, name: lesson.name, title: lesson.title, legacy: !!lesson.legacy },
    budget: B, pace, timeline: tl, presentation,
    test: lessonTest(pack, lesson, { minutes: pack.lesson.test, seed: seed || lesson.id, skip: presentation.cut }),
    practice: practicePlan(lesson, tl.parts.at(-1).minutes),
    closing: lesson.scenes.filter((s) => s.role === 'sum'), // итог: показывается в конце практики
    why,
  };
}
