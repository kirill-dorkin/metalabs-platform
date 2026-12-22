// «Дела» на «Сегодня»: всё, что преподавателю нужно сделать, — по всем группам одним списком, у каждого дела одна кнопка.
// Источники — те же, что на странице группы: «Нужно внимание», запись урока, расписание, место в программе.
// 28.11 (Кирилл: «теперь не надо никуда данные и прочее перекидывать и записывать и отправлять»; docs/UX.md §5з23): дел
// «Отправить саппорту», «Анкету не заполнили», «Имена латиницей», «Гости без привязки» нет — посещаемость CRM забирает сама
// (docs/CRM-API.md, раздел 2), люди и группы живут в CRM
import * as analytics from './analytics.js';
import * as recordings from './recordings.js';
import { lessonName } from './program.js';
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
