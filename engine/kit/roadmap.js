// Карта курса (docs/ENGINE-TZ.md, раздел 12): уроки, тестирования, уроки повторения и резерв одной линией.
// В паспорте курса карта записана коротко: "html/01..13", "exam t1", "review t1", "elective 10", "reserve 5".

// "html/01..13" → ['html/01', …, 'html/13']; "html/05" → ['html/05']; не ссылка на урок → null
export function expand(ref) {
  const m = /^([a-z][a-z0-9]*)\/(\d+)(?:\.\.(\d+))?$/.exec(String(ref).trim());
  if (!m) return null;
  const from = Number(m[2]), to = Number(m[3] || m[2]);
  if (to < from) return null;
  return Array.from({ length: to - from + 1 }, (_, i) => `${m[1]}/${String(from + i).padStart(2, '0')}`);
}
export const expandAll = (refs = []) => refs.flatMap((r) => expand(r) || []);

// Запись карты → пункты: { kind: 'lesson', lesson } | { kind: 'exam' | 'review', exam } | { kind: 'elective' | 'reserve' }
export function points(list = []) {
  const out = [], bad = [];
  for (const raw of list) {
    const s = String(raw).trim();
    const m = /^(exam|review|elective|reserve)\s+(\S+)$/.exec(s);
    const many = m && /^(elective|reserve)$/.test(m[1]); // урок по выбору группы (SPEC.md §7.43) и резерв записывают числом
    if (many && /^\d+$/.test(m[2])) for (let i = 0; i < Number(m[2]); i++) out.push({ kind: m[1] });
    else if (m && !many) out.push({ kind: m[1], exam: m[2] });
    else if (expand(s)) for (const lesson of expand(s)) out.push({ kind: 'lesson', lesson });
    else bad.push(s);
  }
  return { points: out, bad };
}

// Уроки вне карты, которые идут после своего урока только у части групп: растяжка (второй месяц) и темы по выбору группы
export const branches = (c) => [...(c.stretch || []), ...(c.electives?.topics || []).map((t) => ({ after: c.electives.after, lessons: t.lessons, topic: t.id }))];

// Дни занятий: start 'ГГГГ-ММ-ДД', days: дни недели (1 понедельник … 7 воскресенье), count: сколько занятий
export function classDays(start, days, count) {
  const out = [];
  const d = new Date(start + 'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || !days?.length) return out;
  while (out.length < count) {
    if (days.includes(d.getUTCDay() || 7)) out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

const titleOf = (pack, p) => {
  if (p.kind === 'lesson') { const l = pack.lessons[p.lesson]; return l ? `${l.name}. ${l.title}` : p.lesson; }
  if (p.kind === 'exam') return pack.exams[p.exam]?.title || p.exam;
  if (p.kind === 'review') return 'Повторение: ' + (pack.exams[p.exam]?.title || p.exam).replace(/^Тестирование\s+\d+\.\s*/, '');
  return p.kind === 'elective' ? 'Урок по выбору группы' : 'Резерв';
};

// Карта для показа: номер, название, неделя, дата (если известно расписание группы).
// used: резервные уроки, которые группа уже поставила: { after: номер пункта, title } (раздел 9)
export function roadmap(pack, { start, days, used = [] } = {}) {
  let list = pack.roadmap.map((p) => ({ ...p, title: titleOf(pack, p) }));
  for (const u of [...used].sort((a, b) => b.after - a.after)) {
    const i = list.findLastIndex((p) => p.kind === 'reserve');
    if (i < 0 || u.after > list.length) continue;
    list.splice(i, 1); // резерв не добавляет уроков: он переезжает из конца курса туда, где понадобился
    list.splice(Math.min(u.after, list.length), 0, { kind: 'reserve', title: u.title || 'Резерв', placed: true });
  }
  const dates = start ? classDays(start, days, list.length) : [];
  return list.map((p, i) => ({ n: i + 1, ...p, week: Math.floor(i / pack.week) + 1, ...(dates[i] ? { date: dates[i] } : {}) }));
}

// Длина курса в занятиях: карта (уроки, тестирования, повторения, резерв) и вторые занятия растяжек, которые группа взяла.
// stretched: список after растяжек группы ('html/13'). Обычный путь — карта; растянутая группа дольше на свои вторые занятия
export const courseLength = (pack, stretched = []) => pack.roadmap.length + (pack.stretch || []).filter((s) => stretched.includes(s.after)).reduce((a, s) => a + s.lessons.length, 0);
