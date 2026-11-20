// «Сейчас» на главной: одно главное действие преподавателя — по расписанию групп и состоянию занятий.
// Порядок важности: урок идёт → урок скоро → саппорту не отправлено → кому написать → подготовиться к следующему → задать расписание.
// pickNow(группы из /api/teacher/groups-overview, ссылки групп { урок: [комнаты] }, сейчас) →
//   { kind, title, sub, label, href?, support? (id группы) }
const MIN = 60_000;
const DAYS = ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
// занятие состоялось: идёт или шло от 15 минут (короче — проверка или не тот урок; как LESSON_MIN на сервере). minutes нет — старые данные: считаем
const held = (m) => !!m && (m.live || m.minutes === undefined || m.minutes === null || m.minutes >= 15);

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
    .filter(({ g }) => !(held(g.meeting) && sameDay(g.meeting.startedAt, now)) && g.current?.length)
    .sort((a, b) => a.t - b.t)[0];
  if (soon) {
    const { g, t } = soon, c = g.current[0], r = roomOf(rooms, g, c.id);
    const late = now > t;
    return { kind: 'soon', title: c.name + '. ' + c.title, sub: g.title + ' · ' + (late ? 'пара началась в ' + hm(t) : 'пара в ' + hm(t) + ', через ' + Math.round((t - now) / MIN) + ' мин'),
      label: '▶ Начать урок', href: r ? '/' + c.id + '/?live=' + r.code : lessonPage(g, c.id), blank: !!r };
  }
  // 3. занятие сегодня закончилось, а ссылку саппорту ещё не создавали
  const unsent = gs.filter((g) => held(g.meeting) && !g.meeting.live && !g.meeting.shared && sameDay(g.meeting.startedAt, now))
    .sort((a, b) => b.meeting.endedAt - a.meeting.endedAt)[0];
  if (unsent) {
    const m = unsent.meeting;
    return { kind: 'support', title: m.name + ' · ' + unsent.title, sub: 'Урок закончился в ' + hm(m.endedAt) + ' — саппорту ещё не отправлено', label: 'Отправить саппорту', support: unsent.id };
  }
  // 4. кому написать: группа, где больше всего учеников с «Нужно внимание»
  const care = gs.filter((g) => g.attention > 0).sort((a, b) => b.attention - a.attention);
  if (care.length) {
    const n = care.reduce((s, g) => s + g.attention, 0);
    return { kind: 'care', title: 'Нужно внимание: ' + n + ' ' + plural(n, 'ученик', 'ученика', 'учеников'),
      sub: care.map((g) => g.title + ' — ' + g.attention).join(' · '), label: 'Написать ученикам', href: '/teacher/#/groups/' + care[0].id + '?tab=care' };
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

// «Расписание» (21.11): неделя по дням — пары каждой группы с состоянием, как в «Парах сегодня».
// rows: [{ g (из groups-overview), upcoming (уроки группы по порядку, со следующего), meetings (прошедшие занятия: lessonId, name,
// startedAt, here, expected) }] → 7 дней [{ date, today, past, items: [{ at, gid, group, lesson, state, href, here?, expected? }] }]
export function weekView(rows, weekStart, now = Date.now()) {
  const items = [];
  for (const { g, upcoming, meetings } of rows) {
    for (const x of weekOf(g.schedule, meetings, upcoming, weekStart, now)) {
      const base = { at: x.at, gid: g.id, group: g.title };
      if (x.meeting) { items.push({ ...base, state: 'done', lesson: x.meeting.name, href: lessonPage(g, x.meeting.lessonId, 'lesson'), here: x.meeting.here ?? null, expected: x.meeting.expected ?? null }); continue; }
      if (x.missed) { if (!(g.createdAt && x.at < g.createdAt)) items.push({ ...base, state: 'missed', lesson: '', href: '/teacher/#/groups/' + g.id }); continue; } // до появления группы в платформе — не «не было»
      // идущее занятие в прошедшие не входит — это пара сегодня, у которой трансляция идёт
      const live = !!(g.meeting && g.meeting.live && sameDay(x.at, now) && Math.abs(g.meeting.startedAt - x.at) <= 90 * MIN);
      const started = now >= x.at;
      items.push({ ...base, state: live ? 'live' : started ? 'due' : 'later', lesson: x.lesson.name + '. ' + x.lesson.title, href: lessonPage(g, x.lesson.id, live || started ? 'lesson' : 'prep') });
    }
  }
  items.sort((a, b) => a.at - b.at);
  // «следующая» — только на неделе, где сейчас (на других неделях первая пара — не обязательно ближайшая)
  if (now >= weekStart && now < weekStart + 7 * 24 * 3600_000) { const nx = items.find((p) => p.state === 'later'); if (nx) nx.state = 'next'; }
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, k) => { const d = new Date(weekStart); d.setDate(d.getDate() + k); return d.getTime(); })
    .map((date) => ({ date, today: sameDay(date, now), past: date < d0.getTime(), items: items.filter((i) => sameDay(i.at, date)) }));
}

// дело из «Дел» уже показано в «Сейчас»? (21.11: «Нужно внимание» повторялось) «Нужно внимание» в «Сейчас» — сводка по всем
// группам, значит, все такие дела; «Отправить саппорту» и «Задать расписание» — дело той же группы
export const inNow = (n, x) => (n.kind === 'care' && x.kind === 'care') || (n.kind === 'support' && x.kind === 'support' && x.group === n.support)
  || (n.kind === 'setup' && x.kind === 'schedule' && (n.href || '').includes('/groups/' + x.group + '?'));

// «Пары сегодня» (21.11): пары по расписанию на сегодня + занятие сегодня не по расписанию — по времени.
// У каждой — что с ней и куда ведёт строка:
//   live — урок идёт → в трансляцию (страница урока, вкладка «Урок»);  done — прошла → посещаемость этого урока;
//   missed — пара прошла, трансляции не было → уроки группы;  due — пара началась, трансляции нет → урок (начать);
//   next — ближайшая → подготовка;  later — дальше сегодня → подготовка.
// → [{ at, gid, group, lesson, state, href, here?, expected? }]
export function todayPairs(groups, now = Date.now()) {
  const out = [];
  for (const g of groups.filter((x) => x.set)) {
    const m = held(g.meeting) && sameDay(g.meeting.startedAt, now) ? g.meeting : null;
    const c = (g.current || [])[0];
    let used = false;
    for (const t of slots(g.schedule, now).filter((x) => sameDay(x, now))) {
      // занятие — этой пары, если началось не раньше чем за час до неё и до её конца (пара — 90 минут)
      if (m && !used && m.startedAt >= t - 60 * MIN && m.startedAt <= t + 90 * MIN) { used = true; out.push(pairOf(g, t, m)); continue; }
      if (t + 90 * MIN <= now) out.push({ at: t, gid: g.id, group: g.title, lesson: '', state: 'missed', href: '/teacher/#/groups/' + g.id });
      else out.push({ at: t, gid: g.id, group: g.title, lesson: c ? c.name + '. ' + c.title : '', state: now >= t ? 'due' : 'later',
        href: c ? lessonPage(g, c.id, now >= t ? 'lesson' : 'prep') : '/teacher/#/groups/' + g.id + '?tab=settings' });
    }
    if (m && !used) out.push(pairOf(g, m.startedAt, m));
  }
  out.sort((a, b) => a.at - b.at);
  const nx = out.find((p) => p.state === 'later');
  if (nx) nx.state = 'next';
  return out;
}
const pairOf = (g, at, m) => ({ at, gid: g.id, group: g.title, lesson: m.name + (m.title ? '. ' + m.title.replace(/^[^.]*\.\s*/, '') : ''), state: m.live ? 'live' : 'done',
  href: lessonPage(g, m.lessonId, 'lesson'), here: m.here ?? null, expected: m.expected ?? null });

// следующая пара после сегодняшнего дня (для «Сегодня пар нет — следующая …»); нет расписания ни у одной группы — null
export function nextPair(groups, now = Date.now()) {
  const end = new Date(now); end.setHours(23, 59, 59, 999);
  const n = groups.filter((g) => g.set).flatMap((g) => slots(g.schedule, now).filter((t) => t > end.getTime()).map((t) => ({ at: t, gid: g.id, group: g.title }))).sort((a, b) => a.at - b.at)[0];
  return n ? { ...n, day: DAYS[new Date(n.at).getDay() || 7], time: hm(n.at) } : null;
}

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
