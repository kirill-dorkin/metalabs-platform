import { deck } from './deck.js';
import { branches } from './roadmap.js';

// Дерево развития (docs/STANDARD.md, 2.8 и 2.9): раздел → урок → навык и связи навыков «стоит на» / «открывает».
// Чистые функции от пакета курса: их показывают страницы «Дерево навыков» и «Навыки урока» в кабинете преподавателя.

function maker(pack) {
  // уроки карты; уроки растяжки (второй месяц HTML&CSS) стоят сразу после своего урока after: их навыки тоже в дереве
  const lessonIds = pack.roadmap.filter((p) => p.kind === 'lesson').flatMap((p) => [p.lesson, ...branches(pack).filter((s) => s.after === p.lesson).flatMap((s) => s.lessons)]);
  const order = new Map(lessonIds.flatMap((l) => pack.lessons[l].skills).map((id, i) => [id, i]));
  const byOrder = (a, b) => order.get(a) - order.get(b);
  const opens = new Map();
  for (const id of order.keys()) for (const n of pack.skills[id].needs) opens.set(n, [...(opens.get(n) || []), id]);
  // всё, что нужно знать до навыка: его основы и основы основ
  const before = (id, got = new Set()) => { for (const n of pack.skills[id].needs) if (!got.has(n)) { got.add(n); before(n, got); } return got; };
  // ссылка на навык; урок называем, только когда он другой
  const ref = (from) => (id) => { const s = pack.skills[id]; return { id, title: s.title, ...(s.lesson === from ? {} : { lesson: pack.lessons[s.lesson].name }) }; };
  const items = {};
  for (const it of Object.values(pack.items)) { items[it.skill] ||= { pick: 0, build: 0, write: 0 }; items[it.skill][it.how] += 1; }

  const skill = (id) => {
    const s = pack.skills[id], to = ref(s.lesson), scenes = pack.lessons[s.lesson].scenes.filter((x) => x.skills.includes(id));
    return {
      id, title: s.title, ...(s.can ? { can: s.can } : {}), ...(s.trap ? { trap: s.trap } : {}), ...(s.extra ? { extra: true } : {}),
      linked: s.needs.length > 0 || opens.has(id),
      needs: s.needs.map(to), opens: (opens.get(id) || []).map(to), before: [...before(id)].sort(byOrder).map(to),
      tags: s.tags || [], terms: s.terms || [],
      items: items[id] || { pick: 0, build: 0, write: 0 },
      slides: scenes.length, // минут здесь нет: старый слайд относится сразу к нескольким навыкам, сумма по навыку была бы выдуманной
    };
  };
  // Порог входа на урок: всё, что нужно знать до его обязательных навыков и чему учат другие уроки. Это и получает в тренажёре
  // новичок, который пришёл в группу позже (docs/STANDARD.md, 2.9)
  const entry = (lessonId) => {
    const L = pack.lessons[lessonId], own = new Set(L.skills), got = new Set();
    for (const id of L.skills) if (!pack.skills[id].extra) before(id, got);
    return [...got].filter((id) => !own.has(id)).sort(byOrder);
  };
  // этап урока; first: урок открывает этап (здесь входит новичок и здесь удобно объединять группы)
  // номер этапа считается внутри блока программы (раздел с "tab" относится к блоку, в котором показан)
  const blockOf = (lessonId) => { const t = pack.tracks.find((x) => x.id === pack.lessons[lessonId].track); return t?.tab || t?.id; };
  const stage = (lessonId) => {
    const m = pack.modules?.[pack.lessons[lessonId].module];
    if (!m) return null;
    const mine = pack.modules.filter((x) => blockOf(x.lessons[0]) === blockOf(m.lessons[0]));
    return { n: mine.indexOf(m) + 1, of: mine.length, title: m.title, result: m.result, first: m.lessons[0] === lessonId };
  };
  return { lessonIds, skill, entry, ref, stage };
}

export function tree(pack) {
  const { lessonIds, skill, entry, stage } = maker(pack);
  const sections = pack.tracks.map((t) => {
    const lessons = lessonIds.filter((l) => pack.lessons[l].track === t.id).map((l) => {
      const L = pack.lessons[l], skills = L.skills.map(skill);
      return { id: l, name: L.name, title: L.title, ...(L.legacy ? { old: true } : {}), ...(L.intro ? { intro: true } : {}), ...(stage(l) ? { stage: stage(l) } : {}), extra: skills.filter((s) => s.extra).length, entry: entry(l).length, skills };
    });
    const all = lessons.flatMap((l) => l.skills);
    // сколько занятий занимает раздел: по одному на урок (27.11: второго занятия у урока нет)
    return { id: t.id, name: t.name, ...(t.goal ? { goal: t.goal } : {}), total: all.length, linked: all.filter((s) => s.linked).length, extra: all.filter((s) => s.extra).length,
      classes: { fast: lessons.length }, lessons };
  }).filter((s) => s.lessons.length);
  const all = sections.flatMap((s) => s.lessons).flatMap((l) => l.skills);
  return { total: all.length, linked: all.filter((s) => s.linked).length, roots: all.filter((s) => s.linked && !s.needs.length).length, sections };
}

// Программа курса для преподавателя: блоки (разделы) с уроками, тестированиями и уроками повторения в порядке карты курса.
// Раздел с "tab" показывается внутри другого блока (вводные занятия идут в блоке HTML&CSS)
export function program(pack) {
  const { entry, stage } = maker(pack);
  const tabOf = (trackId) => pack.tracks.find((t) => t.id === trackId)?.tab || trackId;
  // цвет технологии и разделы блока (в HTML&CSS это «Старт» и «HTML&CSS»): страница программы красит вкладку и номера уроков
  const blocks = pack.tracks.filter((t) => !t.tab).map((t) => ({ id: t.id, name: t.name, color: t.color, ...(t.goal ? { goal: t.goal } : {}), lessons: 0, points: [],
    tracks: pack.tracks.filter((x) => x.id === t.id || x.tab === t.id).map((x) => ({ id: x.id, name: x.name, color: x.color })) }));
  let cur = null, reserve = 0;
  const seen = {};
  for (const p of pack.roadmap) {
    if (p.kind === 'lesson') {
      const L = pack.lessons[p.lesson], extra = L.skills.filter((id) => pack.skills[id].extra).length;
      cur = blocks.find((b) => b.id === tabOf(L.track));
      cur.lessons++;
      cur.points.push({ kind: 'lesson', id: L.id, name: L.name, title: L.title, ...(L.legacy ? { old: true } : {}), ...(L.intro ? { intro: true } : {}), ...(stage(L.id) ? { stage: stage(L.id) } : {}), core: L.skills.length - extra, extra, entry: entry(L.id).length });
      // растяжка (pack.stretch): у растянутой группы после этого урока уроки второго месяца (HTML&CSS #14…26), свои уроки
      for (const s of (pack.stretch || []).filter((x) => x.after === L.id)) s.lessons.forEach((id) => {
        const S = pack.lessons[id];
        cur.lessons++;
        cur.points.push({ kind: 'second', id, n: S.n, name: S.name, title: S.title, ...(S.draft ? { draft: true } : {}) });
      });
    } else if (p.kind === 'reserve') reserve++;
    else if (p.kind === 'elective') cur = null; // темы по выбору стоят своим блоком, ниже
    else if (cur) { seen[p.kind + p.exam] = (seen[p.kind + p.exam] || 0) + 1; cur.points.push({ kind: p.kind, exam: p.exam, title: pack.exams[p.exam]?.title || p.exam, ...(p.kind === 'review' ? { n: seen[p.kind + p.exam] } : {}) }); }
  }
  // уроки по выбору группы (SPEC.md §7.43): темы, из которых учитель выбирает на странице группы
  const plus = blocks.find((b) => b.id === 'plus');
  for (const t of (plus && pack.electives?.topics) || []) for (const id of t.lessons) {
    const L = pack.lessons[id];
    plus.lessons++;
    plus.points.push({ kind: 'lesson', id, n: L.no || L.n, name: L.name, title: L.title, topic: t.title, core: L.skills.length, extra: 0, entry: entry(id).length });
  }
  return { blocks: blocks.filter((b) => b.points.length), reserve, ...(pack.electives ? { electives: pack.electives.max } : {}) };
}

// Навыки одного урока: обязательные, дополнительные и порог входа.
//   extras: дополнительные навыки, которые учитель ставит в занятие. plan: расклад занятия с ними (его считает движок):
//   минуты объяснения и практики, что добавилось само (навык стоит на другом дополнительном), что не поместилось и почему
export function lessonSkills(pack, lessonId, { extras = [] } = {}) {
  const L = pack.lessons[lessonId];
  if (!L) return null;
  const { skill, entry, ref, stage } = maker(pack);
  const skills = L.skills.map(skill);
  return {
    id: L.id, name: L.name, title: L.title, ...(L.legacy ? { old: true } : {}), ...(L.draft ? { draft: true } : {}), ...(L.intro ? { intro: true } : {}), ...(stage(lessonId) ? { stage: stage(lessonId) } : {}),
    core: skills.filter((s) => !s.extra), extra: skills.filter((s) => s.extra),
    entry: entry(lessonId).map(ref(lessonId)),
    plan: (({ parts, why, picked = [], rest }) => ({ parts, why, picked, ...(rest ? { rest } : {}) }))(deck(pack, lessonId, { extras }).meta.plan),
  };
}
