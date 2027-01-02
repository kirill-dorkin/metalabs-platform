// «Рейтинг» в кабинете ученика (27.12, Кирилл: «Рейтинг группы ученику сделать, что бы он видел, на каком он месте… что бы мотивировать
// учеников»; SPEC.md §7.39, §7.41, docs/UX.md §5з82). Место на этой неделе, первые трое и соседи, сколько очков до места выше,
// место группы среди групп и приз месяца, за что я получил очки и где взять ещё. Считает всё сервер (server/services/points.js); весь список группы не показывается.
import { esc, waiting } from '/app/core.js';
import { stop, headHtml } from '/me/path.js';

let io = null;   // { get, post, look, render, data, set }: кабинет (web/me/me.js); data() — рейтинг, загруженный вместе с кабинетом
let fail = '';
export const init = (x) => { io = x; };

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
export const pts = (n) => `${n} ${plural(n, 'очко', 'очка', 'очков')}`;
const place = (n) => `${n}-е место`;
const cap = (t) => t[0].toUpperCase() + t.slice(1);

// картинка места: пьедестал и я на своей ступени
const placePic = (r) => stop('lesson', { id: 'p/place' + (r.out || r.gone ? '' : r.on && r.place ? Math.min(4, r.place) : 4), plain: true });
// строка для «Сегодня», «Тренажёра» и «Батлов»: место одной строкой, по нажатию страница рейтинга
const line = (head, sub, pic = '') => `<a class="rt-tease${pic ? ' pic' : ''}" href="#/rating">${pic}<b>${esc(head)}</b><span>${esc(sub)}</span><i aria-hidden="true">›</i></a>`;
export function teaser(r) {
  if (!r || (!r.on && !r.few && !r.out)) return '';
  const score = r.score || 0;
  const [head, sub] = r.out ? ['Рейтинг группы', 'Вы не участвуете']
    : r.on && r.place ? [`${place(r.place)} в группе`, `${pts(score)} за неделю${r.gap ? ` · до ${r.place - 1}-го места ${r.gap}` : r.place === 1 ? ' · выше вас никого' : ''}`]
      : ['Рейтинг группы', score ? `${pts(score)} на этой неделе` : 'На этой неделе очков пока нет'];
  return line(head, sub, placePic(r));
}
// «Практика дня» на «Сегодня» (02.01, docs/UX.md §5з85): неделя семью точками и сколько дней до бонуса
const TRAIN_PIC = stop('lesson', { id: 'p/train', plain: true });
const nextBonus = (d) => (d.next ? `ещё ${d.next.left} ${plural(d.next.left, 'день', 'дня', 'дней')} до +${d.next.bonus}` : d.days.every(Boolean) ? 'вся неделя засчитана' : 'новая неделя с понедельника');
export const dayText = (d) => `Наберите ${pts(d.need - d.got)}, и сегодняшний день засчитан.`;
const dots = (d) => `<span class="rt-dots" aria-hidden="true">${d.days.map((on, i) => `<i class="${on ? 'on' : ''}${i === d.today ? ' cur-day' : ''}"></i>`).join('')}</span>`;
export function dayTeaser(r) {
  const d = r?.day;
  if (!d) return '';
  const n = d.days.filter(Boolean).length, ok = d.got >= d.need;
  return `<a class="rt-tease pic" href="#/train">${TRAIN_PIC}<b>${ok ? 'Сегодня засчитано' : `Практика дня: ${d.got} из ${d.need}`}</b><span>${dots(d)}<span class="sr">Дней на этой неделе: ${n}. </span>${esc(nextBonus(d))}</span><i aria-hidden="true">›</i></a>`;
}
// «Группа месяца» на «Сегодня» (02.01.2027, SPEC.md §7.41): место группы и приз. Группа не в счёте: звать не на что
const PRIZE_PIC = stop('lesson', { id: 'p/prize', plain: true });
export const raceTeaser = (r) => { const x = r?.race; return !x?.on || !x.counted ? '' : line(x.place ? `Группа на ${x.place}-м месте` : 'Группа месяца', `Приз лучшей группе: ${x.prize}`, PRIZE_PIC); };
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const monthName = (m) => MONTHS[Number(m.slice(5)) - 1];
// группа выиграла прошлый месяц: первую неделю об этом говорит колокольчик (web/me/me.js notesOf)
export const wonText = (r) => (r?.race?.last?.won && new Date(Date.now() + 6 * 36e5).getUTCDate() <= 7 ? { key: 'race' + r.race.last.month, text: `Ваша группа лучшая за ${monthName(r.race.last.month)}`, sub: `Приз: ${r.race.prize}. Когда вручат, скажет учитель` } : null);

// за что очки: числа приходят с сервера (rules), слова и куда идти здесь. Нажимается вся строка
const WAYS = [
  ['homework', 'Домашнее задание', (R) => `${R.work} за сделанные шаги и ещё ${R.inTime}, если вовремя`, '#/tasks'],
  ['test', 'Тест урока', (R) => `до ${R.first} с первой попытки и ещё ${R.all}, когда всё верно`, '#/tasks'],
  ['solo', 'Дополнительное задание', (R) => `до ${R.max}`, '#/path'],
  ['joint', 'Самостоятельное с урока', (R) => `до ${R.max}`, '#/tasks'],
  ['train', 'Тренажёр', (R) => `${R.pick} за ответ, ${R.write} за код`, '#/train'],
  ['typing', 'Печать кода', (R) => `${R.each} за кусок кода`, '#/train/typing'],
  ['battle', 'Победа в батле', (R) => `${R.win} за каждую`, '#/train/battles'],
  ['rhythm', 'Ритм недели', (R) => R.steps.map(([d, n], i) => `${d} ${plural(d, 'день', 'дня', 'дней')} ${i ? 'ещё ' : ''}+${n}`).join(', '), '#/train'],
];

const num = (n) => String(n).replace('.', ',');
const row = (x) => `<li${x.me ? ' class="mine"' : ''}><i>${x.place}</i><span>${esc(x.title || x.name)}${x.me && x.name ? ' (вы)' : ''}</span><b>${num(x.score)}</b></li>`;
// пьедестал: первые трое, высота ступени по месту. В списке порядок по местам (его читает и экранный диктор), на экране первый в середине
const podium = (top) => `<ol class="rt-pod">${top.map((x) => `<li class="p${Math.min(3, x.place)}${x.me ? ' mine' : ''}"><span>${esc(x.title || x.name)}${x.me && x.name ? ' (вы)' : ''}</span><b>${num(x.score)}</b><i>${x.place}</i></li>`).join('')}</ol>`;
const board = (top, near) => (top.length ? podium(top) + (near.length ? `<ol class="rt-list" start="${near[0].place}">${near.map(row).join('')}</ol>` : '') : '');

// соревнование групп за месяц: приз, пьедестал, сколько не хватает, сколько принёс я
function raceHtml(x) {
  if (!x) return '';
  const head = !x.on ? ['Группа месяца', 'Соревнование начнётся, когда наберутся хотя бы две группы.']
    : !x.counted ? ['Ваша группа вступит с нового месяца', 'В счёте группы, где хотя бы трое учатся с начала месяца.']
      : !x.place ? ['Ваша группа пока без места', 'Место появится, когда пройдёт срок первого домашнего в этом месяце.']
        : [`Ваша группа на ${x.place}-м месте`, x.place === 1 ? 'Удержите место до конца месяца.' : x.gap ? `До места выше ${num(x.gap)}.` : 'Столько же, сколько у группы выше.'];
  return `<section class="me-card rt-race"><div class="rt-prize">${PRIZE_PIC}<div><p class="me-cap">${cap(monthName(x.month))}, осталось ${x.days} ${plural(x.days, 'день', 'дня', 'дней')}</p><h2>Лучшей группе ${esc(x.prize)}</h2></div></div>
      <p class="rt-place">${esc(head[0])}</p><p class="me-hint">${esc(head[1])}</p>
      ${board(x.top, x.near)}
      ${x.mine ? `<p class="me-hint">Ваш результат за месяц: <b>${num(x.mine.result)} из 100</b>.</p>` : ''}
      <p class="me-hint"><button type="button" class="me-link" data-how="group">Как считается счёт группы</button></p>
      ${x.last ? `<p class="me-hint">За ${monthName(x.last.month)} победила ${x.last.winners.map((w) => `<b>${esc(w)}</b>`).join(' и ')}${x.last.won ? ': это ваша группа' : x.last.place ? `, ваша была на ${x.last.place}-м месте` : ''}.</p>` : ''}</section>`;
}

// ───── «Как считаются места» (02.01, Кирилл: «на странице рейтинга формулы с пояснениями были, что бы любой ученик мог посмотреть»;
// SPEC.md §7.42, docs/UX.md §5з84): формула, под ней она же с числами этого ученика и его группы. Числа правил приходят с сервера
const frac = (a, b) => `<span class="rt-fr"><span>${a}</span><span class="sr"> разделить на </span><span>${b}</span></span>`;
const formula = (name, rule, mine = '') => `<div class="rt-f"><p><b>${name}</b> = ${rule}</p>${mine ? `<p class="mine">${mine}</p>` : ''}</div>`;
const why = (list) => `<dl class="rt-why">${list.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl>`;
const fold = (key, title, sub, body) => `<details class="rt-fx" data-fx="${key}"><summary><b>${title}</b><span>${sub}</span></summary><div>${body}</div></details>`;

function howMine(r) {
  const R = r.rules, L = r.limits, m = r.mine, practice = m.by.train + m.by.typing + m.by.battle, H = R.homework, T = R.test;
  return fold('mine', 'Место в группе', 'очки за неделю', `
    ${formula('Очки недели', 'уроки + практика + ритм', `У вас: ${m.score - practice - m.by.rhythm} + ${practice} + ${m.by.rhythm} = <b>${m.score}</b>`)}
    ${formula('Домашнее', `${H.work} × сделанная часть + ${H.inTime} × часть, сданная в срок`, `Пример: 8 шагов из 10 в срок: ${H.work} × 0,8 + ${H.inTime} × 0,8 = <b>${num((H.work + H.inTime) * 8 / 10)}</b>`)}
    ${formula('Тест', `${T.first} × верная часть с первой попытки + ${T.all}, когда всё верно`, `Пример: сначала 70%, потом всё верно: ${T.first} × 0,7 + ${T.all} = <b>${num(T.first * 7 / 10 + T.all)}</b>`)}
    ${formula('Самостоятельное', `${R.joint.max} × сделанная часть`)}
    ${formula('Дополнительное', `${R.solo.max} × сделанная часть`)}
    ${formula('Практика', `тренажёр + печать + батлы, вместе до ${L.practice} в день`)}
    ${formula('Ритм недели', R.rhythm.steps.map(([d, n]) => `${n} за ${d}-й день`).join(' + '), `День засчитан, если набрано хотя бы ${pts(R.rhythm.need)} за любую учёбу`)}
    ${why([
      ['Пересдал лучше или хуже', 'Лучше: добавится разница. Хуже: очки не пропадут.'],
      ['Почему у практики предел', 'Иначе первое место занимал бы тот, кто больше нажимает, а не тот, кто делает уроки.'],
      ['Почему дни, а не серия', 'Дни не обязаны идти подряд: пропустили один, неделя не сгорела. По 10 минут каждый день запоминается лучше, чем два часа раз в неделю.'],
      ['Накопились старые уроки', `Сдавать их стоит всегда. Но уроки старше недели вместе дают не больше ${L.old} очков в неделю, чтобы тот, кто занимается каждый урок, не проигрывал тому, кто сдал всё разом.`],
      ['Много тестов подряд', `За день очки дают первые ${T.day} новых теста.`],
      ['Очков поровну', 'Выше тот, кто набрал их раньше.'],
      ['Что с оценками', 'Рейтинг на оценки не влияет. В понедельник все начинают с нуля.'],
    ])}`);
}
function howGroup(r) {
  const x = r.race, L = r.limits, h = x?.how, m = x?.mine;
  if (!h) return '';
  const own = h.people && h.mean, rows = [...x.top, ...x.near];
  return fold('group', 'Место группы', 'счёт за месяц, от 0 до 100', `
    <h3>Шаг 1. Результат каждого ученика</h3>
    ${formula('Результат', `${frac('очки за уроки + практика', 'сколько можно было набрать')} × 100`, m ? `У вас: ${frac(`${m.work} + ${m.practice}`, `${m.workMax} + ${m.practiceMax}`)} × 100 = <b>${num(m.result)}</b>` : 'Ваш результат появится, когда пройдёт срок первого домашнего в этом месяце.')}
    <p class="me-hint">Считаются уроки, у которых в этом месяце прошёл срок домашнего. Возможное за урок: тест ${r.rules.test.max}, домашнее ${r.rules.homework.max}, самостоятельное ${r.rules.joint.max}, дополнительное ${r.rules.solo.max}. За практику: ${L.practice} за каждый прошедший день месяца. Ритм недели сюда не входит.</p>
    <h3>Шаг 2. Среднее группы</h3>
    ${formula('Среднее', frac('сумма результатов', 'число учеников'), own ? `Ваша группа: учеников ${h.people}, среднее <b>${num(h.avg)}</b>` : '')}
    <h3>Шаг 3. Поправка на размер</h3>
    ${formula('Счёт', frac(`ученики × среднее + ${h.extra} × среднее всех групп`, `ученики + ${h.extra}`), own ? `Ваша группа: ${frac(`${h.people} × ${num(h.avg)} + ${h.extra} × ${num(h.mean)}`, `${h.people} + ${h.extra}`)} = <b>${num(x.score)}</b>` : '')}
    ${rows.length ? `<table class="rt-tab"><caption>Проверьте сами: среднее всех групп ${num(h.mean)}</caption><thead><tr><th scope="col">Группа</th><th scope="col">Учеников</th><th scope="col">Среднее</th><th scope="col">Счёт</th></tr></thead>
      <tbody>${rows.map((g) => `<tr${g.me ? ' class="mine"' : ''}><th scope="row">${esc(g.title)}</th><td>${g.people}</td><td>${num(g.avg)}</td><td><b>${num(g.score)}</b></td></tr>`).join('')}</tbody></table>` : ''}
    ${why([
      ['Зачем поправка', `В группе из пяти двое сильных сразу поднимают среднее, в группе из пятнадцати это почти незаметно. Поэтому к каждой группе добавляем ${h.extra} условных учеников со средним результатом. Так у маленьких и больших групп почти равные шансы.`],
      ['Почему не сумма очков', 'Сумма всегда больше там, где больше людей.'],
      ['У групп разное число уроков', 'Поэтому считаем долю от возможного, а не сами очки. Отмена урока или каникулы группе не вредят.'],
      ['Можно ли договориться и накрутить', `Больше ${L.practice} очков практики в день группе не засчитают, сколько ни играй. Бо́льшую часть счёта дают тесты и задания, а их каждый делает сам.`],
      ['Новичок или заморозка', 'Кто пришёл посреди месяца, вступит в счёт со следующего. Уроки во время заморозки не считаются.'],
      ['Когда обновляется', 'Примерно раз в полчаса. Первого числа итог замирает, дальше новый месяц с нуля.'],
    ])}`);
}

export function html() {
  const r = io.data(), top = headHtml('p/rating', 'Рейтинг');
  if (!r) return `${top}${fail ? `<p class="me-hint">${esc(fail)}${io.again(fail)}</p>` : waiting('Считаю очки…')}`;
  if (!r.mine) return `${top}<section class="me-card"><p class="me-hint">Рейтинга пока нет.</p></section>`;
  const m = r.mine, R = r.rules;
  const head = r.gone ? ['Сейчас без места', 'В списке только те, кто учится в группе. Ваши очки сохранены.'] : r.out ? ['Вы не участвуете', 'Очки видите только вы. Одноклассники вас в списке не видят.']
    : r.on && r.place ? [`Вы на ${r.place}-м месте`, r.place === 1 ? 'Выше вас никого. В понедельник все начнут с нуля.' : r.gap ? `До ${r.place - 1}-го места ${pts(r.gap)}.` : `Столько же очков, как у ${r.place - 1}-го места: наберите ещё одно.`]
      : m.score ? ['Место появится скоро', r.small ? 'Рейтинг бывает, когда в нём участвуют хотя бы трое из группы.' : 'Когда очки наберут хотя бы трое из группы.']
        : ['Пока без места', r.small ? 'Рейтинг бывает, когда в нём участвуют хотя бы трое из группы.' : 'Наберите первые очки на этой неделе, и вы появитесь в списке.'];
  return `${top}<div class="rt">
    <section class="me-card rt-top"><div class="rt-prize">${placePic(r)}<div><p class="me-cap">В группе, эта неделя</p><p class="rt-place">${esc(head[0])}</p></div></div>
      <p class="me-hint">${esc(head[1])}</p>
      ${r.on ? board(r.top, r.near) : ''}
      <p class="me-hint">${r.on && r.place ? '' : `У вас ${pts(m.score)} за неделю. `}За весь курс ${pts(m.total)}.</p>
      ${r.last?.place ? `<p class="me-hint">На прошлой неделе вы были на ${r.last.place}-м месте из ${r.last.total}.</p>` : ''}
      ${io.look ? '' : `<p class="rt-out">${r.out ? '<button type="button" class="me-link" data-rate="on">Участвовать в рейтинге</button>' : '<button type="button" class="me-link" data-rate="off">Не участвовать в рейтинге</button>'}${fail ? `<span class="me-hint" role="alert">${esc(fail)}</span>` : ''}</p>`}</section>
    ${raceHtml(r.race)}
    <section class="me-card rt-how"><h2>Как получить очки</h2>
      <ul class="rt-ways">${WAYS.map(([k, name, how, href]) => `<li><a href="${href}"><b>${name}</b><span>${esc(how(R[k]))}</span><em${m.by[k] ? ' class="on"' : ''}>${m.by[k] ? `+${m.by[k]}<span class="sr"> за эту неделю</span>` : ''}</em></a></li>`).join('')}</ul>
      <p class="me-hint">Тренажёр, печать и батлы вместе: до ${r.limits.practice} очков в день.</p></section>
    <section class="me-card rt-calc"><h2>Как считаются места</h2>${howMine(r)}${howGroup(r)}</section>
  </div>`;
}

// страница открыта: свежие числа (пришёл из тренажёра — очки уже другие)
export async function open() {
  try { const r = await io.get('/rating'); fail = ''; if (JSON.stringify(r) !== JSON.stringify(io.data())) { io.set(r); io.render(); } } catch (e) { if (!io.data()) { fail = e.message || 'Нет связи'; io.render(); } }
}
let busy = false;
export function click(e) {
  const how = e.target.closest('[data-how]');
  if (how) { const d = document.querySelector(`.rt-fx[data-fx="${how.dataset.how}"]`); if (d) { d.open = true; d.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); d.querySelector('summary').focus({ preventScroll: true }); } return true; }
  const b = e.target.closest('[data-rate]');
  if (!b || busy) return !!b;
  busy = true; b.disabled = true;
  io.post('/learn/rating', { on: b.dataset.rate === 'on' }).then((x) => { if (!x.ok) throw 0; fail = ''; return open(); })
    .catch(() => { fail = 'Не получилось: попробуйте ещё раз'; io.render(); }).finally(() => { busy = false; b.disabled = false; });
  return true;
}
