// Дерево развития (docs/STANDARD.md, 2.8): раздел → урок → навык и связи навыков «стоит на» / «открывает».
// Чистая функция от пакета курса: её показывает страница «Дерево навыков» в кабинете преподавателя.

export function tree(pack) {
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
      id, title: s.title, ...(s.can ? { can: s.can } : {}), ...(s.trap ? { trap: s.trap } : {}),
      linked: s.needs.length > 0 || opens.has(id),
      needs: s.needs.map(to), opens: (opens.get(id) || []).map(to), before: [...before(id)].sort(byOrder).map(to),
      tags: s.tags || [], terms: s.terms || [],
      items: items[id] || { pick: 0, build: 0, write: 0 },
      slides: scenes.length, // минут здесь нет: старый слайд относится сразу к нескольким навыкам, сумма по навыку была бы выдуманной
    };
  };
  const sections = pack.tracks.map((t) => {
    const lessons = lessonIds.filter((l) => pack.lessons[l].track === t.id).map((l) => {
      const L = pack.lessons[l];
      return { id: l, name: L.name, title: L.title, ...(L.legacy ? { old: true } : {}), skills: L.skills.map(skill) };
    });
    const all = lessons.flatMap((l) => l.skills);
    return { id: t.id, name: t.name, total: all.length, linked: all.filter((s) => s.linked).length, lessons };
  }).filter((s) => s.lessons.length);
  const all = sections.flatMap((s) => s.lessons).flatMap((l) => l.skills);
  return { total: all.length, linked: all.filter((s) => s.linked).length, roots: all.filter((s) => s.linked && !s.needs.length).length, sections };
}
