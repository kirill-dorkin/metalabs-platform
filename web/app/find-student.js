// Поиск ученика по всем группам: часть ФИО (в любом порядке, «е» = «ё») или цифры номера — ученика или родителя.
// findStudents(группы из /api/teacher/groups, строка) → [{ student, group }], сначала те, у кого фамилия начинается с запроса.
const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();

export function findStudents(groups, query, limit = 8) {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  const digits = q.replace(/\D/g, '');
  const byPhone = digits.length >= 3 && digits.length === q.replace(/[\s+()-]/g, '').length;
  const out = [];
  for (const group of groups) {
    for (const student of group.students || []) {
      if (student.archived) continue;
      const name = norm(student.fullName);
      const hit = byPhone
        ? [student.phone, student.parentPhone].some((p) => String(p || '').includes(digits))
        : words.every((w) => name.split(/\s+/).some((part) => part.startsWith(w)));
      if (hit) out.push({ student, group, first: name.startsWith(words[0]) ? 0 : 1 });
    }
  }
  return out.sort((a, b) => a.first - b.first || a.student.fullName.localeCompare(b.student.fullName, 'ru'))
    .slice(0, limit).map(({ student, group }) => ({ student, group }));
}
