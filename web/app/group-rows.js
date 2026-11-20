// Строки групп — одни и те же на «Сегодня» и в «Группах» (20.11, Кирилл: «почему так же не сделать»; NN/g «Карточки»:
// однотипные объекты сравнивают в списке — поля на одних местах, а не в карточках). Вся строка открывает группу;
// внутри — следующий урок с кнопкой, тест сегодня, последнее занятие («Ссылка саппорту», «Посещаемость»).
const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pl = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
const short = (x) => x.title.replace(/\..*$/, '');
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const day = (ms) => (new Date().toDateString() === new Date(ms).toDateString() ? 'сегодня' : new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }));
const when = (m) => (m.live ? 'с ' + hm(m.startedAt) : day(m.startedAt) + ', ' + hm(m.startedAt) + '–' + hm(m.endedAt));
export const testLine = (x) => '<a href="/teacher/#/l/' + e(x.lessonId) + '">' + e(short(x)) + '</a>: прошли <b>' + x.students + '</b>' + (x.avgBest !== null ? ', в среднем <b>' + x.avgBest + '%</b>' : '') + (x.active ? ' · проходят сейчас: ' + x.active : '');
const get = (url) => fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);

// группы, сегодняшние тесты и ссылки групп на их следующие уроки (идёт ли урок, есть ли ссылка)
export async function loadGroups() {
  const since = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  const [list, tests] = await Promise.all([get('/api/teacher/groups-overview'), get('/api/teacher/lessons/overview?since=' + since)]);
  const rooms = {};
  await Promise.all([...new Set(list.flatMap((g) => (g.current || []).map((c) => c.id)))].map(async (id) => { rooms[id] = await get('/api/live/rooms?lesson=' + encodeURIComponent(id)); }));
  return { list, tests, rooms };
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
      + (g.attention ? '<a class="gcare" href="/teacher/#/groups/' + e(g.id) + '?tab=progress&box=careCard">Нужно внимание: ' + g.attention + ' →</a>' : '') + '</div>';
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
    // последнее занятие — «Ссылка саппорту» и «Посещаемость» в один клик
    const m = g.meeting;
    const meet = m ? '<div class="gmeet"><span><b>' + (m.live ? '● Идёт занятие' : 'Последнее занятие') + '</b> · ' + e(m.name) + ', ' + e(when(m)) + '</span><span class="acts"><button type="button" class="btn sm" data-support="' + e(g.id) + '">Отправить саппорту</button><a class="glink" href="/teacher/#/l/' + e(m.lessonId) + '?g=' + e(g.id) + '&tab=lesson">Посещаемость →</a></span></div>'
      : '<div class="gmeet gmeet-none">Занятий на платформе ещё не было — посещаемость и ссылка саппорту появятся после «Начать трансляцию» в презентации урока.</div>';
    return '<div class="grow">' + open + name + '<div class="glessons">' + lessons + (mine.length ? '<div class="gtest">Тест сегодня — ' + mine.map(testLine).join(' · ') + '</div>' : '') + meet + '</div></div>';
  });
  return { html: rows.join(''), rest: tests.filter((x) => !used.has(x.lessonId)) };
}

// «Ссылка саппорту» и «Отправить» (data-support) — WhatsApp саппорта со ссылкой на последнее занятие группы
export function bindSupport(root, list) {
  const sup = import('/app/support.js'); // заранее: окно WhatsApp должно открыться сразу по нажатию
  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-support]');
    if (!b) return;
    const g = list.find((x) => x.id === b.dataset.support);
    const old = b.parentNode.querySelector('.gerr'); if (old) old.remove();
    try {
      const { sendToSupport } = await sup;
      await sendToSupport(g.meeting, { group: g.title, lesson: g.meeting.title });
      b.textContent = 'Открыт WhatsApp ✓';
    } catch (err) { b.insertAdjacentHTML('afterend', '<small class="gerr">' + e(err.message) + '</small>'); }
  });
}
