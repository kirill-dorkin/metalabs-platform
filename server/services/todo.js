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
import { openDeletionRequests } from './push.js';
import * as work from './work.js';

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
  // ученик в приложении попросил удалить свои данные: решает школа (сервер сам не удаляет)
  for (const r of await openDeletionRequests()) out.push({ kind: 'data', group: null, groupTitle: '', text: `${r.full_name} просит удалить свои данные`, label: 'Открыть', href: '/teacher/students/' + r.student_id });
  // работы учеников ждут оценки (22.12, SPEC.md §7.35): одним делом на все группы, ведёт в «Работы»
  const wait = (await work.queue()).length;
  if (wait) out.push({ kind: 'work', group: null, groupTitle: '', text: `Работы на проверке: ${wait}`, label: 'Проверить', href: '/teacher/work' });
  // сначала то, что срочнее: просьбы учеников → оценки работ → после урока → ученики → настройка
  const ORDER = ['data', 'work', 'record', 'care', 'schedule', 'program'];
  return out.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}

// ───────── «Сегодня» менеджера (26.12, Кирилл: «Надо Сегодня, что бы у всех ролей было. Это всё, что нужно сделать сегодня»).
// Те же дела, что уже есть в его разделах, одним списком: новых данных нет. Каждое дело ведёт в раздел, где его делают.
// Сигналы «надо связаться» остаются в колокольчике (это уведомления), а не здесь.
const MGR = '/manager/';
export async function manager(now = Date.now()) {
  const out = [], add = (kind, groupTitle, text, label, href) => out.push({ kind, group: null, groupTitle, text, label, href });
  // подмена: занятие сегодня или завтра, а учителя нет (не назначен или отказался); «ждём ответа» и «ведёт» — не дело
  const until = subsM.dayEnd(now) + 86_400_000;
  const hm = (t) => new Date(t).toLocaleString('ru-RU', { timeZone: 'Asia/Bishkek', weekday: 'short', hour: '2-digit', minute: '2-digit' });
  for (const s of (await subsM.board(now)).sessions) {
    if (s.at >= until) break; // board отсортирован по времени
    const st = s.sub && s.sub.status !== 'cancelled' ? s.sub.status : null;
    if (st === 'declined') add('sub', s.group, `${hm(s.at)}: ${s.sub.askedToName || 'учитель'} не может, нужна замена`, 'Найти замену', MGR + 'subs');
    else if (!s.teacher && !st) add('sub', s.group, `${hm(s.at)}: у занятия нет учителя`, 'Нужна подмена', MGR + 'subs');
  }
  const pays = (await crmEvents.reminders({ now })).filter((x) => x.overdue);
  if (pays.length) add('pay', '', `Просрочена оплата: ${pays.length} ${plural(pays.length, 'ученик', 'ученика', 'учеников')}`, 'Открыть', MGR + 'students');
  // ждут группу: активировали аккаунт без группы и те, кого CRM поставила в группу, а в LMS их там ещё нет
  const wait = new Set((await accounts.waiting()).map((x) => x.code));
  for (const x of (await accounts.codes()).crm) if (x.want) wait.add(x.code);
  if (wait.size) add('wait', '', `Ждут группу: ${wait.size}`, 'Поставить в группу', MGR + 'students');
  const frozen = (await history.overdue(now)).length;
  if (frozen) add('frozen', '', `Срок заморозки вышел: ${frozen}`, 'Связаться', MGR + 'students');
  // группа без урока или расписания: у её учеников «занятие не запланировано» (запланированная до старта — тоже настроить заранее)
  for (const g of await groups.list({ noTest: true })) {
    if (!(await programOf(g.id, now)).set) add('setup', g.title, 'Не указан урок, на котором группа', 'Указать', MGR + 'groups/' + g.id);
    else if (!(g.schedule || []).length) add('setup', g.title, 'Нет расписания', 'Задать', MGR + 'groups/' + g.id);
  }
  return out; // уже по срочности: подмены → оплата → ждут группу → заморозка → настройка групп
}
