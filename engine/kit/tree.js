// Дерево развития (docs/STANDARD.md, 2.8 и 2.9): раздел → урок → навык и связи навыков «стоит на» / «открывает».
// Чистые функции от пакета курса: их показывают страницы «Дерево навыков» и «Навыки урока» в кабинете преподавателя.

function maker(pack) {
  const lessonIds = pack.roadmap.filter((p) => p.kind === 'lesson').map((p) => p.lesson);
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
  const stage = (lessonId) => { const i = pack.lessons[lessonId].module, m = pack.modules?.[i]; return m ? { n: i + 1, of: pack.modules.length, title: m.title, result: m.result, first: m.lessons[0] === lessonId } : null; };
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
    // сколько занятий занимает раздел: быстро это по одному на урок; подробно это ещё по занятию на урок, у которого есть дополнительные навыки
    return { id: t.id, name: t.name, ...(t.goal ? { goal: t.goal } : {}), total: all.length, linked: all.filter((s) => s.linked).length, extra: all.filter((s) => s.extra).length,
      classes: { fast: lessons.length, full: lessons.length + lessons.filter((l) => l.extra).length }, lessons };
  }).filter((s) => s.lessons.length);
  const all = sections.flatMap((s) => s.lessons).flatMap((l) => l.skills);
  return { total: all.length, linked: all.filter((s) => s.linked).length, roots: all.filter((s) => s.linked && !s.needs.length).length, sections };
}

// Навыки одного урока: обязательные, дополнительные и порог входа
export function lessonSkills(pack, lessonId) {
  const L = pack.lessons[lessonId];
  if (!L) return null;
  const { skill, entry, ref, stage } = maker(pack);
  const skills = L.skills.map(skill);
  return {
    id: L.id, name: L.name, title: L.title, ...(L.legacy ? { old: true } : {}), ...(L.draft ? { draft: true } : {}), ...(L.intro ? { intro: true } : {}), ...(stage(lessonId) ? { stage: stage(lessonId) } : {}),
    core: skills.filter((s) => !s.extra), extra: skills.filter((s) => s.extra),
    entry: entry(lessonId).map(ref(lessonId)),
  };
}
