// «Дела» на «Сегодня»: всё, что преподавателю нужно сделать, — по всем группам одним списком, у каждого дела одна кнопка.
// Источники — те же, что на странице группы: «Нужно внимание», запись урока, расписание, место в программе.
// 28.11 (Кирилл: «теперь не надо никуда данные и прочее перекидывать и записывать и отправлять»; docs/UX.md §5з23): дел
// «Отправить саппорту», «Анкету не заполнили», «Имена латиницей», «Гости без привязки» нет — посещаемость CRM забирает сама
// (docs/CRM-API.md, раздел 2), люди и группы живут в CRM
import * as analytics from './analytics.js';
import * as recordings from './recordings.js';
import { lessonName, program as programOf } from './program.js';
import * as subsM from './substitutions.js';
import * as accounts from './accounts.js';
import * as crmEvents from './crm-events.js';
import * as history from './history.js';
import * as groups from './groups.js';
import * as contest from './contest.js';
import * as staff from './staff.js';
import { openDeletionRequests } from './push.js';
import * as work from './work.js';
import * as workQuestions from './work-questions.js';
import * as ready from './ready.js';

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);

export async function list(now = Date.now()) {
  const groups = await analytics.overview(now);
  const out = [];
  for (const g of groups) {
    const page = (tab, box) => '/teacher/groups/' + g.id + '?tab=' + tab + (box ? '&box=' + box : '');
    const add = (kind, text, label, href) => out.push({ kind, group: g.id, groupTitle: g.title, text, label, href });
    if (!g.set) { add('program', 'Не задано место в программе — уроки группе не вести', 'Указать', page('settings')); continue; }
    if (!(g.schedule || []).length) add('schedule', 'Нет расписания пар: без него «▶ Начать урок» не появится к началу пары', 'Задать расписание', page('settings'));
    // урок прошёл без записи (22.11, docs/TZ.md 3.5): дело держится, пока нет записи или «записи нет»
    for (const id of await recordings.missing(g.id, now)) add('record', `Добавьте запись урока: ${lessonName(id)}`, 'Добавить', '/teacher/l/' + id + '?g=' + g.id + '&tab=after');
    if (g.attention) add('care', `Нужно внимание: ${g.attention} ${plural(g.attention, 'ученик', 'ученика', 'учеников')}`, 'Написать', page('care', 'careCard'));
  }
  // 26.12: урок в ближайшие сутки, который не начнётся (ready.js) — первым
  for (const x of (await ready.check(now)).problems) out.push({ kind: 'ready', group: x.group, groupTitle: x.title, text: ready.text(x), label: 'Открыть группу', href: '/teacher/groups/' + x.group });
  // ученик в приложении попросил удалить свои данные: решает школа (сервер сам не удаляет)
  for (const r of await openDeletionRequests()) out.push({ kind: 'data', group: null, groupTitle: '', text: `${r.full_name} просит удалить свои данные`, label: 'Открыть', href: '/teacher/students/' + r.student_id });
  // вопросы учеников к заданиям (27.12) и работы, которые автопроверка не смогла оценить: одним делом на все группы
  const asks = (await workQuestions.open()).length;
  if (asks) out.push({ kind: 'work', group: null, groupTitle: '', text: `Вопросы учеников к заданиям: ${asks}`, label: 'Ответить', href: '/teacher/work' });
  for (const x of await contest.prizes(now)) out.push({ kind: 'prize', group: x.group, groupTitle: x.title, text: `Лучшая группа за ${x.month}. Приз: ${x.prize}`, label: 'Открыть группу', href: '/teacher/groups/' + x.group });
  const wait = (await work.queue()).length;
  if (wait) out.push({ kind: 'work', group: null, groupTitle: '', text: `Работы без оценки: ${wait}`, label: 'Проверить', href: '/teacher/work' });
  // сначала то, что срочнее: просьбы учеников → оценки работ → после урока → ученики → настройка
  const ORDER = ['ready', 'data', 'work', 'prize', 'record', 'care', 'schedule', 'program'];
  return out.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}

// ───────── «Сегодня» менеджера (26.12, Кирилл: «Надо Сегодня, что бы у всех ролей было. Это всё, что нужно сделать сегодня»; затем: «это то,
// что первое видит менеджер. Надо, что бы всё было понятно и красиво и что бы не было ничего лишнего»; docs/UX.md §5з66).
// Только дела из его разделов, новых данных нет. Дело: title — что сделать, text — подробность (кто, когда), одна кнопка туда, где это делают,
// сразу к нужным людям. Сигналы «надо связаться» — в колокольчике (это уведомления), удержание — отчёт в «Удержании», не дело дня.
const MGR = '/manager/';
// имена полностью: в CRM имя то первым, то вторым
const names = (list) => { const n = list.map((x) => String(x || '').trim()).filter(Boolean); return n.length > 3 ? n.slice(0, 3).join(', ') + ' и ещё ' + (n.length - 3) : n.join(', '); };
export async function manager(now = Date.now()) {
  const out = [], add = (kind, title, text, label, href, groupTitle = '') => out.push({ kind, title, text, label, href, groupTitle });
  for (const x of (await ready.check(now)).problems) add('ready', `${x.title}: урок может не начаться`, x.why, 'Открыть группу', MGR + 'groups/' + x.group, x.title);
  // подмена: занятие сегодня или завтра, а учителя нет (не назначен или отказался); «ждём ответа» и «ведёт» — не дело: своё он сделал
  const until = subsM.dayEnd(now) + 86_400_000, today = subsM.dayEnd(now);
  const hm = (t) => (t < today ? 'Сегодня' : 'Завтра') + ', ' + new Date(t).toLocaleTimeString('ru-RU', { timeZone: 'Asia/Bishkek', hour: '2-digit', minute: '2-digit' });
  for (const s of (await subsM.board(now)).sessions) {
    if (s.at >= until) break; // board отсортирован по времени
    const st = s.sub && s.sub.status !== 'cancelled' ? s.sub.status : null, about = [hm(s.at), s.group, s.room ? 'ауд. ' + s.room : '', String(s.lesson || '').split('.')[0]].filter(Boolean).join(' · '); // урок коротко: «HTML&CSS #3»
    if (st === 'declined') add('sub', `${s.sub.askedToName || 'Учитель'} не может подменить`, about, 'Попросить другого', MGR + 'subs', s.group);
    else if (!s.teacher && !st) add('sub', 'Занятие без учителя', about, 'Нужна подмена', MGR + 'subs', s.group);
  }
  const pays = (await crmEvents.reminders({ now })).filter((x) => x.overdue && !x.gone); // ушедший — уже не дело дня (27.12)
  if (pays.length) add('pay', `Просрочена оплата: ${pays.length}`, names(pays.map((x) => x.name)), 'Открыть', MGR + 'students?to=pay'); // сразу к напоминаниям, а не на верх общего списка
  // без группы: есть в CRM (оплатили), а записи в группе нет; доступ закрыт — не в счёте (там вопрос оплаты, а не группы)
  const none = (await accounts.codes()).crm.filter((x) => !x.studentId && !x.blocked);
  if (none.length) add('group', `Без группы: ${none.length}`, names(none.map((x) => x.name)), 'Поставить в группу', MGR + 'students?group=none');
  const frozen = await history.overdue(now);
  if (frozen.length) add('frozen', `Срок заморозки вышел: ${frozen.length}`, names(frozen.map((x) => x.fullName)), 'Связаться', MGR + 'students');
  // 26.12, Кирилл: «если вдруг разные саппорты что бы менеджер решал какой должен быть саппорт»: группы учатся вместе (одно занятие),
  // а учитель или саппорт у них разный (было до общей смены, groups.setBoth, или тот же человек там на другом месте) — решает менеджер
  const all = await groups.list({ noTest: true }), byId = Object.fromEntries(all.map((g) => [g.id, g]));
  const who = Object.fromEntries((await staff.list()).map((x) => [x.id, x.name])), nm = (id) => (id ? who[id] || 'сотрудник' : 'нет');
  for (const g of all) {
    const p = g.jointWith && byId[g.jointWith];
    if (!p || g.title.localeCompare(p.title, 'ru') > 0) continue; // пара — одно дело
    for (const [k, word] of [['teacherId', 'учителя'], ['supportId', 'саппорты']]) {
      if ((g[k] || null) !== (p[k] || null)) add('setup', `${g.title} и ${p.title}: разные ${word}`, `${g.title}: ${nm(g[k])}, ${p.title}: ${nm(p[k])}. Занятие одно: выберите одного`, 'Выбрать', MGR + 'groups/' + g.id, g.title);
    }
  }
  // группа без урока или расписания: у её учеников «занятие не запланировано». Несколько групп с одной бедой — одна строка, а не одна фраза N раз
  const noLesson = [], noTime = [], noRoom = [];
  const progs = await Promise.all(all.map((g) => programOf(g.id, now)));
  for (const [gi, g] of all.entries()) {
    if (!progs[gi].set) noLesson.push(g); else if (!(g.schedule || []).length) noTime.push(g); else if (!g.room) noRoom.push(g); // 26.12: аудитория указана явно
  }
  for (const [list, what, why, label] of [[noLesson, 'не указан урок', 'без него у учеников «0 уроков пройдено»', 'Указать'], [noTime, 'нет расписания', 'без него у учеников «занятие не запланировано»', 'Задать'], [noRoom, 'не указана аудитория', 'выберите её рядом с расписанием', 'Указать']]) {
    if (list.length === 1) add('setup', `${list[0].title}: ${what}`, why, label, MGR + 'groups/' + list[0].id, list[0].title);
    else if (list.length) add('setup', `${what[0].toUpperCase() + what.slice(1)}: ${list.length} ${list.length < 5 ? 'группы' : 'групп'}`, names(list.map((g) => g.title)), 'Открыть группы', MGR + 'groups');
  }
  for (const x of await contest.prizes(now)) add('prize', `${x.title}: лучшая группа за ${x.month}`, `Приз: ${x.prize}. Договоритесь с учителем, на каком занятии вручить`, 'Открыть группу', MGR + 'groups/' + x.group, x.title);
  return out; // по срочности: подмены → оплата → без группы → заморозка → настройка групп
}
