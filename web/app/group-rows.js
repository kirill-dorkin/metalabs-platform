// Строки групп — одни и те же на «Сегодня» и в «Группах» (20.11, Кирилл: «почему так же не сделать»; NN/g «Карточки»:
// однотипные объекты сравнивают в списке — поля на одних местах, а не в карточках). Вся строка открывает группу;
// внутри — следующий урок с кнопкой и тест сегодня. Строки «Последнее занятие» с «Отправить саппорту» нет с 28.11
// (Кирилл: «не надо никуда данные … отправлять»; docs/UX.md §5з23): посещаемость CRM забирает сама, урок идёт — видно у урока.
import { todayPairs } from '/app/today.js';

const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pl = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
const short = (x) => x.title.replace(/\..*$/, '');
export const testLine = (x) => '<a href="/teacher/#/l/' + e(x.lessonId) + '">' + e(short(x)) + '</a>: прошли <b>' + x.students + '</b>' + (x.avgBest !== null ? ', в среднем <b>' + x.avgBest + '%</b>' : '') + (x.active ? ' · проходят сейчас: ' + x.active : '');
const get = (url) => fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);

// группы, сегодняшние тесты и ссылки групп на их следующие уроки (идёт ли урок, есть ли ссылка)
export async function loadGroups() {
  const since = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  // 22.11 скорость: один запрос (было 2, потом по одному на урок) — server/api.js /groups-board
  const b = await get('/api/teacher/groups-board?since=' + since);
  return Array.isArray(b) ? { list: [], tests: [], rooms: {} } : b; // ошибка — пусто, как раньше
}

// → { html: строки, rest: тесты сегодня, не привязанные к группе }
// 02.12 (Кирилл по снимку «Групп» на экране 2000: «Группы неудобно и некрасиво стоят»; docs/UX.md §5з40): было название слева,
// кнопки в правом углу и 800 точек пустоты между ними; сведения под названием переносились с точкой в конце; полоска из точек
// ничего не объясняла. Теперь у каждого сведения своя колонка с подписью сверху, как в «Учениках»: группа, следующий урок,
// присутствие, «нужно внимание», кнопки урока у правого края (так попросил Кирилл по снимку новой страницы). Колонки общие на все
// строки (subgrid), свободное место делится между ними поровну.
// Яркая кнопка только у группы, у которой пара сегодня идёт, началась или ближайшая (today.js todayPairs): сигнал, когда пора действовать
export function groupRows(list, rooms, tests) {
  const used = new Set();
  const pairs = todayPairs(list);
  const hot = new Set(pairs.filter((p) => p.state === 'live' || p.state === 'due' || p.state === 'next').map((p) => p.gid));
  // 02.12 (Кирилл по снимку: «Почему „Начать урок“ одна кнопка фиолетовая?»): яркая кнопка у ближайшей пары дня, но этого нигде
  // не было сказано. У каждой группы с парой сегодня теперь подпись со временем: видно, почему кнопка яркая и когда очередь остальных
  const when = new Map([...pairs].reverse().filter((p) => p.state === 'next' || p.state === 'later' || p.state === 'due').map((p) => [p.gid, p]));
  const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const rows = list.map((g) => {
    const open = '<a class="grow-link" href="/teacher/#/groups/' + e(g.id) + '" aria-label="Открыть ' + e(g.title) + '"></a>';
    const block = (g.blocks || []).find((b) => !b.complete);
    const has = g.presence !== null && g.presence !== undefined;
    // сведения под названием — кусками без переноса внутри куска; присутствие стоит здесь, пока у него нет своей колонки (обычное окно, телефон)
    const facts = [g.count + ' ' + pl(g.count, 'ученик', 'ученика', 'учеников'), block ? 'блок ' + block.n + ': ' + block.done + ' из ' + block.total : ''].filter(Boolean).map((t) => '<i>' + e(t) + '</i>').join('')
      + (has ? '<i class="k">присутствие ' + g.presence + '%</i>' : '');
    const name = '<div class="g-name"><b>' + e(g.title) + '</b><span>' + facts + '</span></div>';
    // «Нужно внимание:» словами видно там, где нет шапки колонок
    const stats = '<div class="g-stats"><span class="g-pres' + (has ? '' : ' none') + '">' + (has ? g.presence + '%' : '—') + '</span>'
      + (g.attention ? '<a class="gcare" href="/teacher/#/groups/' + e(g.id) + '?tab=care&box=careCard"><i class="k">Нужно внимание: </i>' + g.attention + ' →</a>' : '<span class="g-care none">—</span>') + '</div>';
    if (!g.set) return '<div class="grow">' + open + name + '<div class="gwarn">Место в программе не задано — уроки этой группе пока не вести. <a href="/teacher/#/groups/' + e(g.id) + '?tab=settings">Указать →</a></div>' + stats + '</div>';
    // тест урока стоит у той группы, чьи ученики его сегодня проходили (числа по группам считает сервер: lesson.overview)
    const mine = tests.filter((x) => x.groups && x.groups[g.id]).map((x) => ({ ...x, ...x.groups[g.id] }));
    mine.forEach((x) => used.add(x.lessonId));
    const cls = 'btn sm' + (hot.has(g.id) ? ' main' : '');
    // кнопка урока — по состоянию: урок идёт → «Вернуться к уроку», иначе «▶ Начать урок» (ссылка группы есть — сразу презентация, нет — страница урока, там её создать); переходы — ссылками «→» (docs/UX.md, К3)
    const lessons = (g.current || []).map((c, k) => {
      const r = (rooms[c.id] || []).find((x) => x.group === g.id), page = '/teacher/#/l/' + e(c.id) + '?g=' + e(g.id);
      const on = r && (r.mode === 'live' || r.mode === 'free'), url = r ? '/' + e(c.id) + '/?live=' + e(r.code) : '';
      const main = on ? '<a class="' + cls + '" href="' + url + '" target="_blank" rel="noopener">Вернуться к уроку</a>'
        : r ? '<a class="' + cls + '" href="' + url + '" target="_blank" rel="noopener">▶ Начать урок</a>'
        : '<a class="' + cls + '" href="' + page + '&tab=lesson">▶ Начать урок</a>'; // ссылки группы ещё нет — на странице урока её создать
      const at = k === 0 && !on ? when.get(g.id) : null;
      return '<div class="gl-t" style="--c:' + e(c.color) + ';grid-row:' + (k + 1) + '"><small><i></i>' + e(c.name) + (on ? ' <span class="glive">● идёт урок</span>' : '') + (at ? ' <span class="gat">' + (at.state === 'due' ? 'пара началась в ' : 'сегодня в ') + hm(at.at) + '</span>' : '') + '</small><h3 title="' + e(c.title) + '">' + e(c.title) + '</h3></div>'
        + '<div class="acts" style="grid-row:' + (k + 1) + '">' + main + '<a class="glink" href="' + page + '&tab=prep">Подготовка →</a></div>';
    }).join('') || '<div class="gwarn">Все уроки курса пройдены.</div>';
    const n = Math.max(1, (g.current || []).length);
    return '<div class="grow" style="--n:' + n + '">' + open + name + lessons + stats + (mine.length ? '<div class="gtest">Сегодня проходили тест урока · ' + mine.map(testLine).join(' · ') + '</div>' : '') + '</div>';
  });
  const head = '<div class="ghead" aria-hidden="true"><span>Группа</span><span>Следующий урок</span><span>Присутствие</span><span>Нужно внимание</span><span></span></div>';
  return { html: head + rows.join(''), rest: tests.filter((x) => !used.has(x.lessonId)) };
}
