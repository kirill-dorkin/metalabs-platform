// «Сейчас» на главной: одно главное действие преподавателя — по расписанию групп и состоянию занятий.
// Порядок важности: урок идёт → урок скоро → саппорту не отправлено → кому написать → подготовиться к следующему → задать расписание.
// pickNow(группы из /api/teacher/groups-overview, ссылки групп { урок: [комнаты] }, сейчас) →
//   { kind, title, sub, label, href?, support? (id группы) }
const MIN = 60_000;
const DAYS = ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

// ближайшие пары группы: начало каждой пары на этой и следующей неделе (время — по часам этого компьютера)
// shortcut: расписание задано по времени Бишкека, а считается по часам ноутбука; если ноутбук в другом поясе — сдвиг
export function slots(schedule, now) {
  const out = [];
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
  for (let k = -1; k < 8; k++) {
    const day = new Date(d0); day.setDate(d0.getDate() + k);
    const wd = day.getDay() || 7;
    for (const x of schedule || []) {
      if (x.d !== wd) continue;
      const [h, m] = x.t.split(':').map(Number);
      const at = new Date(day); at.setHours(h, m, 0, 0);
      out.push(at.getTime());
    }
  }
  return out.sort((a, b) => a - b);
}

// Неделя одной группы для «Расписания»: прошедшие занятия (трансляции) + будущие пары с уроком по порядку программы.
// meetings — [{ lessonId, startedAt, ... }]; upcoming — уроки группы по порядку, начиная со следующего.
// → [{ at, past: true, meeting } | { at, past: true, missed: true } | { at, past: false, lesson }]
export function weekOf(schedule, meetings, upcoming, weekStart, now = Date.now()) {
  const end = weekStart + 7 * 24 * 3600_000;
  const out = meetings.filter((m) => m.startedAt >= weekStart && m.startedAt < end).map((m) => ({ at: m.startedAt, past: true, meeting: m }));
  const heldOn = new Set(meetings.map((m) => new Date(m.startedAt).toDateString()));
  // будущие пары: от сейчас до конца недели; k-я будущая пара — k-й урок по программе
  let k = 0;
  for (let day = new Date(Math.min(weekStart, now)); day.getTime() < end; day.setDate(day.getDate() + 1)) {
    day.setHours(0, 0, 0, 0);
    const wd = day.getDay() || 7;
    for (const x of (schedule || []).filter((y) => y.d === wd).sort((a, b) => a.t.localeCompare(b.t))) {
      const [h, m] = x.t.split(':').map(Number);
      const at = new Date(day).setHours(h, m, 0, 0);
      const held = heldOn.has(new Date(at).toDateString());
      if (at + 90 * 60_000 > now && !held) { // пара ещё не закончилась и занятия в этот день не было
        if (at >= weekStart && upcoming[k]) out.push({ at, past: false, lesson: upcoming[k] });
        k++;
      } else if (!held && at >= weekStart) out.push({ at, past: true, missed: true });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

const lessonPage = (g, id, tab) => '/teacher/#/l/' + id + '?g=' + g.id + (tab ? '&tab=' + tab : '');
const roomOf = (rooms, g, id) => (rooms[id] || []).find((r) => r.group === g.id);

export function pickNow(groups, rooms = {}, now = Date.now()) {
  const gs = groups.filter((g) => g.set);
  // 1. урок идёт
  for (const g of gs) {
    const m = g.meeting;
    if (!m || !m.live) continue;
    const r = roomOf(rooms, g, m.lessonId);
    return { kind: 'live', title: m.name + ' · ' + g.title, sub: 'Урок идёт с ' + hm(m.startedAt) + ' — ' + Math.max(1, Math.round((now - m.startedAt) / MIN)) + ' мин',
      label: 'Вернуться к уроку', href: r ? '/' + m.lessonId + '/?live=' + r.code : lessonPage(g, m.lessonId, 'lesson'), blank: !!r };
  }
  // 2. урок скоро: пара начинается в ближайший час (или началась до 30 минут назад), а занятия сегодня ещё не было
  const soon = gs.flatMap((g) => slots(g.schedule, now).filter((t) => t - now <= 60 * MIN && now - t <= 30 * MIN).map((t) => ({ g, t })))
    .filter(({ g }) => !(g.meeting && sameDay(g.meeting.startedAt, now)) && g.current?.length)
    .sort((a, b) => a.t - b.t)[0];
  if (soon) {
    const { g, t } = soon, c = g.current[0], r = roomOf(rooms, g, c.id);
    const late = now > t;
    return { kind: 'soon', title: c.name + '. ' + c.title, sub: g.title + ' · ' + (late ? 'пара началась в ' + hm(t) : 'пара в ' + hm(t) + ', через ' + Math.round((t - now) / MIN) + ' мин'),
      label: '▶ Начать урок', href: r ? '/' + c.id + '/?live=' + r.code : lessonPage(g, c.id), blank: !!r };
  }
  // 3. занятие сегодня закончилось, а ссылку саппорту ещё не создавали
  const unsent = gs.filter((g) => g.meeting && !g.meeting.live && !g.meeting.shared && sameDay(g.meeting.startedAt, now))
    .sort((a, b) => b.meeting.endedAt - a.meeting.endedAt)[0];
  if (unsent) {
    const m = unsent.meeting;
    return { kind: 'support', title: m.name + ' · ' + unsent.title, sub: 'Урок закончился в ' + hm(m.endedAt) + ' — саппорту ещё не отправлено', label: 'Отправить ссылку саппорту', support: unsent.id };
  }
  // 4. кому написать: группа, где больше всего учеников с «Нужно внимание»
  const care = gs.filter((g) => g.attention > 0).sort((a, b) => b.attention - a.attention);
  if (care.length) {
    const n = care.reduce((s, g) => s + g.attention, 0);
    return { kind: 'care', title: 'Нужно внимание: ' + n + ' ' + plural(n, 'ученик', 'ученика', 'учеников'),
      sub: care.map((g) => g.title + ' — ' + g.attention).join(' · '), label: 'Написать ученикам', href: '/teacher/#/groups/' + care[0].id + '?tab=progress' };
  }
  // 5. следующий урок по расписанию — подготовиться
  const next = gs.flatMap((g) => slots(g.schedule, now).filter((t) => t > now).map((t) => ({ g, t }))).filter(({ g }) => g.current?.length).sort((a, b) => a.t - b.t)[0];
  if (next) {
    const { g, t } = next, c = g.current[0], wd = new Date(t).getDay() || 7;
    return { kind: 'prep', title: c.name + '. ' + c.title, sub: 'Следующий урок: ' + g.title + ', ' + (sameDay(t, now) ? 'сегодня' : DAYS[wd]) + ' в ' + hm(t), label: 'Подготовиться к уроку', href: lessonPage(g, c.id, 'prep') };
  }
  // 6. без расписания кабинет не знает, когда урок
  const noSched = gs.find((g) => !(g.schedule || []).length) || groups.find((g) => !g.set);
  if (noSched) return { kind: 'setup', title: 'Укажите расписание группы «' + noSched.title + '»', sub: 'Тогда здесь в нужный момент появится «▶ Начать урок»', label: 'Задать расписание', href: '/teacher/#/groups/' + noSched.id + '?tab=settings' };
  return { kind: 'none', title: 'Всё сделано', sub: 'Групп с уроками впереди нет', label: '' };
}

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
