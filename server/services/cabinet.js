// Кабинет ученика (23.11, docs/TZ.md часть 2): по личной ссылке — следующий урок, мои уроки (повторить, запись, тест, ДЗ), прогресс, профиль.
// Только свой путь, без сравнения с другими [TZ 24]; у каждого урока — действие, а не только цифра [TZ 25].
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as live from './live.js';
import * as sessions from './sessions.js';
import * as practice from './practice.js';
import * as recordings from './recordings.js';
import { program, passedLinks, passedBefore, beforeJoin, onPlatform, lessonName, lessonTitle, heldLessons, isIntro } from './program.js';

// тема урока без «JavaScript #14.» (название показывается отдельно)
const topic = (id) => lessonTitle(id).replace(/^.*?#\d+\.\s*/, ''); // по «#N.», а не по первой точке: у «Node.js #1. …» точка есть в самом названии
import { personalReport } from './summary.js';
import { excuse as excuseFor } from './attendance.js';
import { checkLeave } from '../../web/app/validate.js';
import { houseOf, incomeOf, KINDS } from './house.js';
import * as grades from './grades.js';
import { partsOf } from './work.js';
import * as deadlines from './deadlines.js';
import { dayOf as schoolDay } from './settings.js';

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
// следующий урок ищем и за длинными каникулами, и у группы со стартом через месяц: за 14 дней кабинет писал «уроков нет», а срок
// домашнего называл дату этого же урока (02.01)
const AHEAD = 120;

export async function studentOf(token) {
  if (!TOKEN_RE.test(String(token || ''))) throw new HttpError(404, 'Ссылка не найдена');
  const r = await (await getDb()).get('SELECT id, group_id, first_name, pin, goal, goal_kind, house_stage, visit_day, visit_streak, joined_at, created_at, archived, left_reason, exit_at, left_at FROM students WHERE report_token = ?', [String(token)]);
  if (!r) throw new HttpError(404, 'Вход на этом устройстве больше не действует: войдите номером телефона и паролем');
  return r;
}

// Любая презентация программы группы (21.12, Кирилл: «чтобы у учеников все презентации и материалы были открыты»).
// Пройденный урок — ссылка группы «сам», как раньше; ещё не пройденный — общая ссылка урока без группы в режиме «сам»:
// не трансляция и не занятие, поэтому ни посещаемость, ни ссылка, по которой учитель ведёт урок, не затрагиваются
export async function selfLink(token, lessonId, now = Date.now()) {
  const st = await studentOf(token);
  const p = await program(st.group_id, now);
  if (!p.tracks.some((t) => t.lessons.some((l) => l.id === lessonId))) throw new HttpError(404, 'Такого урока нет в программе группы');
  const done = (await passedLinks(st.group_id, now)).find((x) => x.lesson === lessonId);
  if (done) return done.path;
  const db = await getDb();
  const had = await db.get("SELECT code FROM live_rooms WHERE group_id IS NULL AND alias_of IS NULL AND lesson_id = ? AND status = 'closed' ORDER BY created_at LIMIT 1", [lessonId]);
  const code = had?.code || (await live.create(lessonId, undefined, 'closed', null)).code;
  return `/${lessonId}/?live=${code}`;
}

// ссылка урока группы (создаётся, если её ещё нет: ученик может открыть кабинет раньше, чем учитель — «Сегодня»)
async function roomOf(groupId, lessonId) {
  const r = (await live.rooms(lessonId)).find((x) => x.group === groupId);
  return r || live.create(lessonId, undefined, 'ready', groupId).then((x) => ({ code: x.code, mode: x.mode }));
}

// Дни подряд (docs/UX.md §5а2): день считается по времени Бишкека (UTC+6). Зашёл сегодня повторно — число то же; зашёл на следующий
// день — плюс один. Один пропущенный день счёт не обнуляет (SLACK): уроки идут через день, и без этого запаса счёт наказывал бы
// за расписание, а не за пропуски (исследования: [74], [75]). Пропустил два дня подряд — счёт начинается заново.
// Просмотр преподавателем (visit: false) ничего не записывает: показывает счёт, пока он жив.
export const dayOf = (now) => Math.floor((now + 6 * 3600_000) / 864e5);
export const SLACK = 1;
async function streakOf(st, now, visit) {
  const today = dayOf(now), last = Number(st.visit_day) || 0, was = Number(st.visit_streak) || 0;
  if (last === today) return was;
  const alive = last && today - last <= 1 + SLACK;
  if (!visit) return alive ? was : 0;
  const days = alive ? was + 1 : 1;
  await (await getDb()).run('UPDATE students SET visit_day = ?, visit_streak = ? WHERE id = ?', [today, days, st.id]);
  return days;
}

export async function cabinet(token, now = Date.now(), { visit = true, money = visit } = {}) {
  const st = await studentOf(token);
  const own = await passedBefore(st.id, now); // пройденное в прежних группах (02.01)
  const rep = await personalReport(token, own);
  const group = await groups.get(st.group_id);
  const p = await program(group.id, now);
  // убран из группы или на заморозке: уроки группы не его, звать на них некуда (02.01)
  const gone = Number(st.archived) > 0;
  const plan = gone ? [] : await sessions.planNow(group, p, now, AHEAD);
  let next = null;
  if (plan[0] && plan[0].lessonId) {
    const room = await roomOf(group.id, plan[0].lessonId);
    next = { at: plan[0].at, lessonId: plan[0].lessonId, name: lessonName(plan[0].lessonId), title: topic(plan[0].lessonId), path: `/${plan[0].lessonId}/?live=${room.code}`, live: room.mode === 'live' || room.mode === 'free' };
  }
  // 25.12: идёт эфир группы — кабинет зовёт на него, какой бы урок это ни был (live.liveOf); место группы в программе ещё не указано —
  // ученик видит хотя бы время занятия (soonAt), а не «Уроков по расписанию пока нет»
  const on = gone ? null : await live.liveOf([group.id, group.jointWith].filter(Boolean), now);
  if (on) next = { at: next && next.lessonId === on.lessonId ? next.at : now, lessonId: on.lessonId, name: lessonName(on.lessonId), title: topic(on.lessonId), path: `/${on.lessonId}/?live=${on.code}`, live: true };
  // причина, уже отправленная на это занятие: раньше кабинет забывал её при первом же переходе, и ученик не знал, дошла ли (02.01)
  // причина относится к дню занятия (attendance.js meetingsView): паре сменили время в тот же день, и она остаётся
  const ex = next && (await (await getDb()).all('SELECT reason, for_at FROM attendance_excuses WHERE student_id = ? AND for_at > ? AND for_at < ? ORDER BY created_at DESC', [st.id, next.at - 864e5, next.at + 864e5])).find((x) => schoolDay(Number(x.for_at)) === schoolDay(next.at));
  if (ex) next.excuse = ex.reason;
  // что у этого урока есть: «Сегодня» до урока показывает, что будет после него (web/me/track.js, 02.01)
  if (next) { const a = practice.available(next.lessonId); next.has = { test: !isIntro(next.lessonId), homework: !!partsOf(next.lessonId).homework, solo: !!a.solo }; }
  // программа пройдена: пары в расписании ещё стоят, а урока на них не будет (02.01)
  const soonAt = !next && plan[0] && !(p.set && p.done >= p.total) ? plan[0].at : null;
  const changed = gone ? [] : await sessions.newsOf(group, now, Number(st.joined_at) || Number(st.created_at) || 0);
  const passed = Object.fromEntries((await passedLinks(group.id, now)).map((x) => [x.lesson, x]));
  // оценки и работы (22.12, SPEC.md §7.35): тест урока обязателен и открывает ДЗ; оценки уроков и модулей; что подтянуть
  const full = await groups.get(group.id, { withArchived: true });
  const me = [...full.students, ...(full.archivedStudents || [])].find((x) => x.id === st.id);
  const joined = me.joinedAt || me.createdAt || 0, before0 = beforeJoin(p, full.createdAt, joined);
  // программа глазами ученика: пройденное в прежней группе остаётся пройденным и с той же датой (02.01: после перевода и объединения было
  // «0 из 88»). again: новая группа провела тот же урок уже при нём; долг и срок считаются от этого дня, как и раньше (grades.js)
  const mineP = { ...p, tracks: p.tracks.map((t) => ({ ...t, lessons: t.lessons.map((l) => { const o = own.get(l.id), his = l.done && !before0(l) && !groups.isAway(me, l.date); return o && !(his && groups.isAway(me, o.date)) ? { ...l, done: true, date: o.date, source: o.source, own: true, ...(his ? { again: l.date } : {}) } : l; }) })) };
  const gr = await grades.forStudent(me, full, now, { p: mineP, till: await deadlines.ofGroup(full, p, now) });
  const grOf = Object.fromEntries(gr.lessons.map((x) => [x.lessonId, x]));
  const testOk = new Set(rep.lessons.filter((x) => x.test?.passed).map((x) => x.lessonId));
  // урок прошёл, пока ученик был на заморозке или не в группе: не его, пока не сдан тест. Тоже «до вас», away: чтобы назвать причину
  const away = (l) => onPlatform(l) && !testOk.has(l.id) && me.away.some(([a, b]) => l.date > a && l.date < b);
  const before = (l) => (!l.own && before0(l)) || away(l);
  // дом (docs/UX.md §5ч): этап — по шагам ученика; не уменьшается, даже если расчёт стал меньше (поменяли место группы, добавили проверки ДЗ)
  const house = houseOf(mineP, rep.lessons);
  // пройден самим учеником: пропущенный урок в счёт не идёт, пока не сдан его тест, как и обещают «Задания» (02.01)
  const mine = (l) => l.done && !before(l) && house.steps[l.id].lesson > 0;
  const lessonsMine = mineP.tracks.reduce((s, t) => s + t.lessons.filter(mine).length, 0);
  const stage = Math.max(house.stage, Number(st.house_stage) || 0);
  if (stage > (Number(st.house_stage) || 0)) await (await getDb()).run('UPDATE students SET house_stage = ? WHERE id = ?', [stage, st.id]);
  // уроки кабинета — только те, что группа проходила и что есть на её карте курса (22.12): тест или практика впрок не долг и не задание
  const held = await heldLessons(group.id, now), rec = await recordings.byGroup(group.id);
  // и те, по которым ученик сдал работу (перевели в группу, которая до урока ещё не дошла: оценку и «исправьте» он обязан увидеть), и уроки
  // без единой записи об ученике (проведён без трансляции): иначе «Заданий» нет, а через неделю двойка (27.12)
  const sent = (x) => ['joint', 'homework'].some((k) => x?.parts[k] && !x.parts[k].missing);
  const seen = new Set(rep.lessons.map((l) => l.lessonId));
  const ownAt = new Map(mineP.tracks.flatMap((t) => t.lessons).filter((l) => l.own && !l.again && l.date).map((l) => [l.id, l.date])); // урок прежней группы: день, когда его вела она
  const rows = [...rep.lessons.map((l) => ({ ...l, date: ownAt.get(l.lessonId) || l.date })), ...await Promise.all(gr.lessons.filter((x) => !seen.has(x.lessonId)).map(async (x) => ({ lessonId: x.lessonId, name: x.name, date: x.date || 0, att: null, test: null, polls: null, self: null, practice: null, live: false, signals: [],
    recording: await recordings.ofStudent(group.id, own.get(x.lessonId)?.groupId, x.lessonId) })))].sort((a, b) => b.date - a.date);
  const openPath = (id) => `/api/me/${encodeURIComponent(token)}/open/${id}`; // презентация «сам», без ссылки группы
  const lessons = await Promise.all(rows.filter((l) => l.lessonId && (held.has(l.lessonId) || own.has(l.lessonId) || sent(grOf[l.lessonId]))).map(async (l) => {
    // пройденный — ссылка «сам»; только что прошедший (программа ещё считает «можно продолжить») — ссылка урока группы
    const link = passed[l.lessonId] || await roomOf(group.id, l.lessonId).then((r) => ({ code: r.code, path: `/${l.lessonId}/?live=${r.code}` })).catch(() => null);
    // практика урока: совместная, самостоятельная, домашняя — что есть у урока и сколько шагов ученик уже сдал (страница урока: сдача на автопроверку)
    const avail = practice.available(l.lessonId), hw = avail.homework;
    const all = Object.keys(avail).length ? await practice.studentAttempts(st.id, l.lessonId) : [];
    const best = (part) => all.filter((x) => x.part === part).reduce((m, x) => Math.max(m, x.done), 0);
    const tries = all.filter((x) => x.part === 'homework');
    const work = workOf(grOf[l.lessonId]);
    return {
      ...(own.has(l.lessonId) && !held.has(l.lessonId) ? { own: true } : {}), // из прежней группы: к следующему уроку этой группы не относится
      lessonId: l.lessonId, name: l.name, title: topic(l.lessonId), date: l.date, live: l.live, att: l.att, test: link && !isIntro(l.lessonId) ? `/quiz/?lesson=${l.lessonId}&g=${link.code}&me=1` : null,
      // работы урока: тест (ok — все ответы верные, открыто ДЗ), самостоятельное и домашнее (сдано, оценка), оценка за урок
      work,
      testResult: l.test, repeat: own.has(l.lessonId) && !held.has(l.lessonId) ? openPath(l.lessonId) : link ? link.path : null, recording: l.recording || [], ...(rec[l.lessonId] === 'none' && !l.recording?.length ? { noRecording: true } : {}),
      homework: hw ? { total: Math.min(practice.checkedOf(hw), l.practice?.homework?.total || Infinity), done: // прежнее домашнее могло быть короче: сдано всё значит всё
        Math.max(best('homework'), l.practice?.homework?.best || 0), // и сданное архивом
        task: `/view/?l=${l.lessonId}&p=homework&me=1` } : null,
      parts: practice.PARTS.filter((part) => avail[part]).map((part) => ({ part, total: practice.checkedOf(avail[part]), done: best(part), task: `/view/?l=${l.lessonId}&p=${part}` })),
      cheat: isIntro(l.lessonId) ? null : `/view/?l=${l.lessonId}&p=summary&me=1`, steps: stepsLeft(house.steps[l.lessonId], work),
      // «как прошёл урок» — здесь же: кабинету хватает одного запроса вместо двух (раньше второй раз считался тот же отчёт)
      polls: l.polls, self: l.self, practice: l.practice, signals: l.signals,
    };
  }));
  // «тестов с результатом от 70%: 2 из 5» — те же тесты, что в «Заданиях»: раньше урок шёл в счёт, только когда его тест сдал кто-то из группы,
  // и «из 4» само становилось «из 5» (02.01)
  const early = new Set(mineP.tracks.flatMap((t) => t.lessons).filter(before).map((l) => l.id));
  const tests = lessons.filter((l) => l.test && !l.live && (l.testResult || !early.has(l.lessonId)));
  return {
    // убран из группы (29.11): кабинет сначала спрашивает, почему ушёл; ответил — обычный кабинет. Закончил курс или на заморозке (02.01):
    // спрашивать не о чем, why говорит кабинету, что показать вместо следующего урока
    left: !gone ? null : ['done', 'freeze'].includes(st.left_reason) ? { answered: true, why: st.left_reason } : { answered: exitDone(st) },
    student: { who: groups.draftKey(st.id), name: rep.name, firstName: groups.callName(rep.name) || st.first_name, group: rep.group, mode: rep.mode, schedule: group.schedule, goal: st.goal || '', goalKind: kindOf(st) },
    house: { stage, of: house.of, lessonsDone: p.done, lessonsTotal: p.total, lessonsMine }, income: incomeOf(p), streak: await streakOf(st, now, visit),
    // блоки курса — остановки на пути к цели (docs/UX.md §5а2): по tracks кабинет раскладывает уроки по блокам, ступень заработка блока — income.rungs[].block
    // lessons — вся программа блока по порядку (страница «Путь»): done — группа урок прошла (в том числе до платформы), before — до прихода ученика;
    // mine у блока и lessonsMine у дома — пройденные без «до вас» (счёт ученика)
    // stageEnd — этап картинки цели, когда сделаны все шаги по конец блока: «Путь» показывает у главы, что будет построено к её концу
    blocks: p.blocks.map((b) => { const ls = b.tracks.flatMap((id) => mineP.tracks.find((t) => t.id === id).lessons);
      return { id: b.id, n: b.n, title: b.title, tracks: b.tracks, total: b.total, done: b.done, mine: ls.filter(mine).length, stageEnd: house.ends[ls.at(-1)?.id] ?? stage,
        // пройденный урок открывается со страницы урока с кодом группы, даже если прошёл до платформы (02.12, Кирилл: «чтобы автоматически
        // код группы, всё как надо было»): та же ссылка «сам», что у преподавателя в «Ссылках на пройденные уроки»
        lessons: ls.map((l) => ({ id: l.id, name: lessonName(l.id), title: topic(l.id), done: !!l.done, ...(before(l) ? { before: true, ...(away(l) ? { away: true } : {}) } : {}),
          ...(passed[l.id] ? { path: passed[l.id].path, ...(isIntro(l.id) ? {} : { test: `/quiz/?lesson=${l.id}&g=${passed[l.id].code}&me=1` }) } : { path: openPath(l.id) }) })) }; }),
    // ближайшие занятия по расписанию группы (с отменами и переносами): «Расписание» на главной
    extra: await import('./extra.js').then((m) => m.upcomingOfStudent(st.id, now)), // доп. занятия, назначенные менеджером (24.12)
    // отмены, переносы и каникулы ближайших пар и доп. занятий: «Уведомления» говорят, что было и что стало (02.01)
    changes: [...changed, ...await import('./extra.js').then((m) => m.goneOfStudent(st.id, now))].sort((a, b) => a.slot - b.slot),
    reviews: await import('./reviews.js').then((m) => m.ofStudent(st.id)), // свои отзывы и ответы менеджера (26.12): «Профиль», колокольчик
    answers: await import('./work-questions.js').then((m) => m.answersOf(st.id)), // ответы на вопросы к заданиям, ещё не прочитанные (27.12)
    upcoming: plan.filter((x) => x.lessonId).slice(0, 4).map((x) => ({ at: x.at, moved: !!x.moved, lessonId: x.lessonId, name: lessonName(x.lessonId), title: topic(x.lessonId) })),
    // оценки модулей (блоков) и рекомендации: что сдать и что повторить (rep.repeat — слабые навыки по всем ответам)
    grades: { modules: gr.modules, recommend: gone && st.left_reason !== 'done' ? [] : grades.recommend(gr, rep.repeat || [], rep.lessons) },
    next, soonAt, lessons, progress: { attendance: rep.kpi.attendance, passed: tests.filter((l) => l.testResult?.passed).length, lessons: tests.length, passPercent: rep.kpi.passPercent, repeat: rep.repeat },
    // ближайшее тестирование группы (SPEC.md §7.25): на главной одно дело «Подготовиться»; learn.js подключён по месту — он сам берёт studentOf отсюда
    testing: gone ? null : await import('./learn.js').then((m) => m.testingSoon(token, now)).catch(() => null),
    // 29.11: что прошло без ученика, пока у него был перерыв — дело «Повторить, что прошло без вас» (web/me/me.js tasksOf)
    missed: await import('./pace.js').then(async (m) => m.missedWhileAway(await getDb(), st.id)).catch(() => []),
    gitsim: await import('./gitsim.js').then(async (m) => m.ofStudent(await getDb(), st.id)).catch(() => []), // тренажёр Git: «Профиль»
    // «Печатаем код» (29.11): скорость печати по урокам — «Профиль» → «Мой прогресс»
    typing: await import('./typing.js').then(async (m) => m.history(await getDb(), st.id)).catch(() => []),
    // оплата (25.12, Кирилл: «студент видит, когда платить и сколько осталось»): «Профиль» → «Оплата»; при просмотре сотрудником (money: false) не отдаётся
    payment: money ? await import('./crm-events.js').then((m) => m.paymentOf(st.id, now)) : null,
  };
}

// ответил ли про этот уход: ушёл, вернулся и ушёл снова — спрашиваем заново (27.12)
const exitDone = (st) => Number(st.exit_at) > 0 && Number(st.exit_at) >= Number(st.left_at || 0);

// Ушедший ученик: почему ушёл, своими словами (29.11, Кирилл: «отзывы LMS надо, чтобы собирала»). Ответить можно один раз
export async function exitReason(token, body = {}, now = Date.now()) {
  const st = await studentOf(token);
  if (!Number(st.archived)) throw new HttpError(409, 'Вы учитесь в группе: этот вопрос для тех, кто ушёл');
  if (exitDone(st)) return { ok: true };
  const L = checkLeave(body, { self: true });
  if (L.error) throw new HttpError(400, L.error, { field: 'reason' });
  await (await getDb()).run('UPDATE students SET exit_reason = ?, exit_note = ?, exit_at = ? WHERE id = ?', [L.reason, L.note || null, now, st.id]);
  return { ok: true };
}

// «Не смогу быть» на следующий урок группы — та же отметка, что со страницы урока (учитель видит причину).
// at — время урока, которое ученик видит на экране: занятие отменили или перенесли, и причина молча уходила на другой день (02.01)
export async function excuse(token, reason, ip, device, at, now = Date.now()) {
  const st = await studentOf(token);
  if (Number(st.archived)) throw new HttpError(409, 'Вы сейчас не в группе: напишите менеджеру');
  const group = await groups.get(st.group_id);
  const [s] = await sessions.planNow(group, await program(group.id, now), now, AHEAD);
  if (!s || !s.lessonId) throw new HttpError(409, 'Ближайшего урока по расписанию нет', { reason: 'moved' });
  if (at && Number(at) !== s.at) throw new HttpError(409, 'Расписание изменилось: проверьте день урока и отправьте ещё раз', { reason: 'moved' });
  const room = await roomOf(group.id, s.lessonId);
  // устройство — то же, что запоминает страница урока (mlp_device): заодно ученик на нём узнаётся на уроке
  return excuseFor(room.code, { pin: st.pin, device, reason }, ip, now, s.at);
}

// работы урока для кабинета: только то, что нужно странице (без попыток и архивов)
const freeOf = (x) => (x.free ? { free: true } : {}); // ознакомительная неделя: по желанию (program.js freeWeek)
const partOut = (x) => (x ? (x.missing ? { sent: false, ...freeOf(x) } : { sent: true, pending: !!x.pending, grade: x.grade ?? null, comment: x.comment || '', ...(x.late ? { late: true } : {}), ...freeOf(x) }) : null);
function workOf(x) {
  if (!x) return null;
  const t = x.parts.test;
  return {
    test: t ? (t.missing ? { taken: false, ok: false, ...freeOf(t) } : { taken: true, ok: !!t.ok, best: t.best, first: t.first, mark: t.mark, ...freeOf(t) }) : null,
    joint: partOut(x.parts.joint), homework: x.parts.homework ? { ...partOut(x.parts.homework), locked: !!t && !t.ok, deadline: x.deadline ?? null } : null,
    grade: x.grade, due: x.due,
  };
}

// шаги урока на «Пути»: то же, что в «Заданиях» (web/me/me.js tasksOf). Домашнее закрыто, когда сдано и не оценено на 3 или 2: раньше
// считались шаги автопроверки, учитель поставил 5, а «Путь» писал «осталось: домашнее задание» (27.12). Тест остаётся, пока он не открыл
// домашнее (по желанию, free: не шаг); самостоятельное тоже шаг: без него «Путь» писал «Всё сделано», а в «Заданиях» оно висело (02.01)
const stepsLeft = (s, w) => (s && w ? { ...s, ...(w.homework ? { hw: w.homework.free && !w.homework.sent ? null : w.homework.sent && (w.homework.pending || w.homework.grade > 3) ? 1 : 0 } : {}),
  ...(w.homework?.locked ? { test: 0 } : {}), ...(w.joint ? { joint: w.joint.sent ? 1 : w.joint.free ? null : 0 } : {}) } : s || null);

// картинка цели ученика: пока не выбирал (или в базе что-то незнакомое) — дом
const kindOf = (st) => (KINDS.includes(st.goal_kind) ? st.goal_kind : KINDS[0]);

// «Моя цель» — своими словами, до 80 знаков; пустая строка стирает. kind — картинка цели (KINDS).
// Что не прислали, то не меняется: картинку выбирают отдельным нажатием, цель при этом остаётся
export async function setGoal(token, goal, kind) {
  const st = await studentOf(token);
  if (kind !== undefined && !KINDS.includes(kind)) throw new HttpError(400, 'Такой картинки цели нет');
  const text = goal === undefined ? st.goal || '' : String(goal ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  await (await getDb()).run('UPDATE students SET goal = ?, goal_kind = ? WHERE id = ?', [text || null, kind ?? st.goal_kind ?? null, st.id]);
  return { goal: text, kind: kind ?? kindOf(st) };
}

// сдать ДЗ или практику из кабинета: та же автопроверка, ученик — по ссылке
// Что ученик уже сдал по практике урока (страница урока): лучшая попытка каждой части и номера сделанных в ней шагов.
// По любому уроку, не только прошедшему на платформе: сдать можно и урок, пройденный до неё
export async function practiceOf(token, lessonId) {
  const st = await studentOf(token), parts = {};
  for (const a of await practice.studentAttempts(st.id, lessonId)) {
    if (!parts[a.part] || a.done >= parts[a.part].done) parts[a.part] = { done: a.done, total: a.total, okSteps: a.okSteps, at: a.at };
  }
  return { parts };
}

export async function check(token, lessonId, part, files, ip, now = Date.now()) {
  const st = await studentOf(token);
  // домашнее задание — после теста урока на все верные ответы (22.12, SPEC.md §7.35): и автопроверка тоже
  if (part === 'homework' && (await (await import('./work.js')).lessonWork(token, lessonId)).homework?.locked) throw new HttpError(403, 'Домашнее задание откроется после теста урока: ответьте верно на все вопросы', { reason: 'test' });
  return practice.check({ lessonId, part, files, student: { id: st.id, groupId: st.group_id }, ip }, now);
}
