// Поиск ученика по всем группам: часть ФИО (в любом порядке, «е» = «ё») или цифры номера — ученика или родителя.
// findStudents(группы, строка, { limit, left }) → [{ student, group }], сначала те, у кого фамилия начинается с запроса;
// left — вместе с ушедшими (менеджер). Поле и список под ним — student-find.js; фильтры общего списка — filterStudents ниже.
// и кыргызские буквы как русские: «Омурбеков» находит «Өмүрбеков» (27.12)
export const plain = (s) => String(s || '').toLowerCase().replace(/[ёөүң]/g, (c) => ({ ё: 'е', ө: 'о', ү: 'у', ң: 'н' }[c]));
const norm = (s) => plain(s).trim();

export function findStudents(groups, query, { limit = 8, left = false } = {}) {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  const digits = q.replace(/\D/g, '');
  const byPhone = digits.length >= 3 && digits.length === q.replace(/[\s+().-]/g, '').length;
  // 0555 12… — местная запись кыргызского номера, а в карточке он полный (996 555 12…)
  const local = digits[0] === '0' && digits.length >= 4 ? '996' + digits.slice(1) : digits[0] === '8' && digits.length >= 4 ? '7' + digits.slice(1) : ''; // 8 916… — российский +7 916…
  const out = [];
  for (const group of groups) {
    for (const student of group.students || []) {
      if (student.archived && !left) continue;
      const name = norm(student.fullName);
      const hit = byPhone
        ? [student.phone, student.parentPhone].some((p) => { const d = String(p || '').replace(/\D/g, ''); return d.includes(digits) || (local && d.includes(local)); })
        : words.every((w) => name.split(/\s+/).some((part) => part.startsWith(w)));
      if (hit) out.push({ student, group, first: name.startsWith(words[0]) ? 0 : 1 });
    }
  }
  return out.sort((a, b) => a.first - b.first || a.student.fullName.localeCompare(b.student.fullName, 'ru'))
    .slice(0, limit).map(({ student, group }) => ({ student, group }));
}

// Общий список учеников: группа, формат обучения (очно, онлайн, гибрид), оплата по CRM (paid, prepayment, blocked), кто ещё не входил
// (login: 'no') и порядок. rows — [{ student, group }] уже по алфавиту
// или по совпадению с поиском; sort: 'young' — сначала младшие, 'old' — сначала старшие. Без даты рождения — в конце.
export function filterStudents(rows, { group = '', mode = '', pay = '', login = '', sort = '' } = {}) {
  const out = rows.filter(({ student: s, group: g }) => (!group || g.id === group) && (!mode || s.mode === mode)
    && (!pay || (!!s.crm && (s.crm.blocked ? 'blocked' : s.crm.stage) === pay)) && (!login || (!!s.crm && !s.crm.login)));
  if (!sort) return out;
  const born = (x) => x.student.birthDate || '';
  return out.sort((a, b) => !born(a) - !born(b) || (sort === 'old' ? 1 : -1) * born(a).localeCompare(born(b)));
}
