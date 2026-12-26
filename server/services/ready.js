// «Готов ли урок» (26.12, Кирилл: «сделать, что бы такие проблемы больше никогда не возникали» — после урока, который не пошёл по
// ссылке): по каждой группе с занятием в ближайшие сутки проверяем на настоящих данных то, что нужно, чтобы урок начался.
// Тесты видят только придуманные группы; поломку в данных (две ссылки у пары, разные уроки) видно только здесь.
// Ссылки сначала готовятся и склеиваются сами (sessions.prepareRooms), в список попадает то, что само не починилось
import * as groups from './groups.js';
import * as live from './live.js';
import * as sessions from './sessions.js';
import { program, assertTeach, lessonName } from './program.js';
import { lessonSource } from '../slides/index.js';

const hm = (t) => new Date(t).toLocaleString('ru-RU', { timeZone: 'Asia/Bishkek', weekday: 'short', hour: '2-digit', minute: '2-digit' });
const canon = async (code) => (await live.view(code)).code; // куда ссылка ведёт на самом деле

// → { lessons: сколько занятий проверено, problems: [{ group, title, at, lesson, why }] }
export async function check(now = Date.now()) {
  const out = { lessons: 0, problems: [] };
  for (const g of await groups.list({ noTest: true })) {
    if (g.archived || g.planned) continue;
    let s = null, why = null;
    try {
      const p = await program(g.id, now);
      s = p.set ? (await sessions.plan(g, p, now, 1))[0] : null; // места в программе нет — об этом отдельное дело
      if (!s?.lessonId) continue;
      out.lessons++;
      why = await problem(g, p, s.lessonId, now);
    } catch (e) { why = e.message; }
    if (why) out.problems.push({ group: g.id, title: g.title, at: s?.at || null, lesson: s?.lessonId || null, why });
  }
  return out;
}

async function problem(g, p, id, now) {
  if (lessonSource(id, 'full') == null || lessonSource(id, 'live') == null) return 'нет презентации урока';
  const room = (await sessions.prepareRooms(g, p)).find((r) => r.lessonId === id);
  if (!room) return 'нет ссылки на урок';
  await assertTeach(g.id, id); // «Начать урок» не откажет
  await live.slidesAccess(id, room.code, false); // ученику по ссылке урок откроется
  const mate = g.jointWith ? await groups.find(g.jointWith) : null; // учителю, у которого нет второй группы, её не видно — её проверит менеджер
  if (!mate || mate.archived) return null;
  const mp = await program(mate.id, now), next = mp.current.map((l) => l.id);
  if (!next.includes(id)) return `учится вместе с «${mate.title}», а урок там другой: ${next.map(lessonName).join(', ') || 'не указан'}`;
  const other = (await sessions.prepareRooms(mate, mp)).find((r) => r.lessonId === id);
  if (!other || await canon(other.code) !== await canon(room.code)) return `у «${mate.title}» другая ссылка на этот же урок: её ученики не увидят слайды`;
  return null;
}

export const text = (x) => `Урок может не начаться${x.at ? ' (' + hm(x.at) + ')' : ''}: ${x.why}`;
