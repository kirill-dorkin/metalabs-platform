// Строки групп — одни и те же на «Сегодня» и в «Группах» (20.11, Кирилл: «почему так же не сделать»; NN/g «Карточки»:
// однотипные объекты сравнивают в списке — поля на одних местах, а не в карточках). Вся строка открывает группу;
// внутри — следующий урок с кнопкой и тест сегодня. Строки «Последнее занятие» с «Отправить саппорту» нет с 28.11
// (Кирилл: «не надо никуда данные … отправлять»; docs/UX.md §5з23): посещаемость CRM забирает сама, урок идёт — видно у урока.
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
export function groupRows(list, rooms, tests) {
  const used = new Set();
  const rows = list.map((g) => {
    const open = '<a class="grow-link" href="/teacher/#/groups/' + e(g.id) + '" aria-label="Открыть ' + e(g.title) + '"></a>';
    const block = (g.blocks || []).find((b) => !b.complete);
    const bar = '<span class="gbar">' + g.tracks.map((t) => '<i style="--w:' + t.total + ';--c:' + e(t.color) + ';--p:' + Math.round((t.done / t.total) * 100) + '%"><b></b></i>').join('') + '</span>';
    const facts = [g.count + ' ' + pl(g.count, 'ученик', 'ученика', 'учеников'), block ? 'блок ' + block.n + ': ' + block.done + ' из ' + block.total : '', g.presence !== null && g.presence !== undefined ? 'присутствие ' + g.presence + '%' : ''].filter(Boolean).join(' · ');
    const name = '<div class="gside"><div class="gname"><b>' + e(g.title) + '</b><span>' + e(facts) + '</span>' + bar + '</div>'
      + (g.attention ? '<a class="gcare" href="/teacher/#/groups/' + e(g.id) + '?tab=care&box=careCard">Нужно внимание: ' + g.attention + ' →</a>' : '') + '</div>';
    if (!g.set) return '<div class="grow">' + open + name + '<div class="gwarn">Место в программе не задано — уроки этой группе пока не вести. <a href="/teacher/#/groups/' + e(g.id) + '?tab=settings">Указать →</a></div></div>';
    const mine = tests.filter((x) => (g.last || []).includes(x.lessonId) && !used.has(x.lessonId));
    mine.forEach((x) => used.add(x.lessonId));
    // кнопка урока — по состоянию: урок идёт → «Вернуться к уроку», иначе «▶ Начать урок» (ссылка группы есть — сразу презентация, нет — страница урока, там её создать); переходы — ссылками «→» (docs/UX.md, К3)
    const lessons = (g.current || []).map((c) => {
      const r = (rooms[c.id] || []).find((x) => x.group === g.id), page = '/teacher/#/l/' + e(c.id) + '?g=' + e(g.id);
      const on = r && (r.mode === 'live' || r.mode === 'free'), url = r ? '/' + e(c.id) + '/?live=' + e(r.code) : '';
      const main = on ? '<a class="btn sm" href="' + url + '" target="_blank" rel="noopener">Вернуться к уроку</a>'
        : r ? '<a class="btn sm" href="' + url + '" target="_blank" rel="noopener">▶ Начать урок</a>'
        : '<a class="btn sm" href="' + page + '&tab=lesson">▶ Начать урок</a>'; // ссылки группы ещё нет — на странице урока её создать
      return '<div class="gl" style="--c:' + e(c.color) + '"><div class="gl-t"><small><i></i>Следующий · ' + e(c.name) + (on ? ' <span class="glive">● идёт урок</span>' : '') + '</small><h3 title="' + e(c.title) + '">' + e(c.title) + '</h3></div>'
        + '<div class="acts">' + main + '<a class="glink" href="' + page + '&tab=prep">Подготовка →</a></div></div>';
    }).join('') || '<div class="gwarn">Все уроки курса пройдены.</div>';
    return '<div class="grow">' + open + name + '<div class="glessons">' + lessons + (mine.length ? '<div class="gtest">Тест сегодня — ' + mine.map(testLine).join(' · ') + '</div>' : '') + '</div></div>';
  });
  return { html: rows.join(''), rest: tests.filter((x) => !used.has(x.lessonId)) };
}
