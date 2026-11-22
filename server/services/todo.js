// «Дела» на «Сегодня»: всё, что преподавателю нужно сделать, — по всем группам одним списком, у каждого дела одна кнопка.
// Источники — те же, что на странице группы: «Нужно внимание», гости без привязки, имена латиницей, анкета, расписание,
// место в программе, ссылка саппорту за последнее занятие (не старше 2 дней).
import * as analytics from './analytics.js';
import { groupGuests } from './attendance.js';
import * as latin from './latin.js';
import * as enroll from './enroll.js';
import * as recordings from './recordings.js';
import { lessonName } from './program.js';

const DAY = 86_400_000;
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);

export async function list(now = Date.now()) {
  const groups = await analytics.overview(now);
  const out = [];
  for (const g of groups) {
    const page = (tab, box) => '/teacher/#/groups/' + g.id + '?tab=' + tab + (box ? '&box=' + box : '');
    const add = (kind, text, label, href, extra = {}) => out.push({ kind, group: g.id, groupTitle: g.title, text, label, href, ...extra });
    if (!g.set) { add('program', 'Не задано место в программе — уроки группе не вести', 'Указать', page('settings')); continue; }
    if (!(g.schedule || []).length) add('schedule', 'Нет расписания пар — «▶ Начать урок» не появится вовремя', 'Задать расписание', page('settings'));
    const m = g.meeting;
    // короткая трансляция (проверка, не тот урок) — не урок: саппорту отправлять нечего (21.11)
    if (m && !m.live && !m.shared && (m.minutes ?? 99) >= 15 && now - m.endedAt < 2 * DAY) add('support', `Ссылка саппорту не отправлена: ${m.name}`, 'Отправить саппорту', null, { support: true });
    // урок прошёл без записи (22.11, docs/TZ.md 3.5): дело держится, пока нет записи или «записи нет»
    for (const id of await recordings.missing(g.id, now)) add('record', `Добавьте запись урока: ${lessonName(id)}`, 'Добавить', '/teacher/#/l/' + id + '?g=' + g.id + '&tab=after');
    if (g.attention) add('care', `Нужно внимание: ${g.attention} ${plural(g.attention, 'ученик', 'ученика', 'учеников')}`, 'Написать', page('care', 'careCard'));
    const [guests, lat, inv] = await Promise.all([groupGuests(g.id).catch(() => []), latin.list(g.id).catch(() => []), enroll.list(g.id).catch(() => [])]);
    const open = guests.filter((x) => !x.studentId).length;
    if (open) add('guests', `Гости без привязки: ${open} — может, это ученики без кода`, 'Разобрать', page('students', 'guestsBox'));
    if (lat.length) add('latin', `Имена латиницей: ${lat.length}`, 'Исправить', page('students', 'latinBox'));
    const waiting = inv.filter((i) => !i.student && !i.revoked).length;
    if (waiting) add('anketa', `Анкету не заполнили: ${waiting} из ${inv.length}`, 'Напомнить', page('students', 'anketaBox'));
  }
  // сначала то, что срочнее: после урока → ученики → настройка
  const ORDER = ['support', 'record', 'care', 'guests', 'anketa', 'latin', 'schedule', 'program'];
  return out.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}
