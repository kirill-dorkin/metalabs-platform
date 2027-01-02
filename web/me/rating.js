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
// «Группа месяца» на «Сегодня» (02.01.2027, SPEC.md §7.41): место группы и приз. Группа не в счёте: звать не на что
const PRIZE_PIC = stop('lesson', { id: 'p/prize', plain: true });
const cap = (t) => t[0].toUpperCase() + t.slice(1);
export const raceTeaser = (r) => { const x = r?.race; return !x?.on || !x.counted ? '' : line(x.place ? `Группа на ${x.place}-м месте` : 'Группа месяца', `Приз лучшей группе: ${x.prize}`, PRIZE_PIC); };
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const monthName = (m) => MONTHS[Number(m.slice(5)) - 1];
// группа выиграла прошлый месяц: первую неделю об этом говорит колокольчик (web/me/me.js notesOf)
export const wonText = (r) => (r?.race?.last?.won && new Date(Date.now() + 6 * 36e5).getUTCDate() <= 7 ? { key: 'race' + r.race.last.month, text: `Ваша группа лучшая за ${monthName(r.race.last.month)}`, sub: `Приз: ${r.race.prize}. Когда вручат, скажет учитель` } : null);

// за что очки: числа приходят с сервера (rules), слова и куда идти здесь. Нажимается вся строка
const WAYS = [
  ['homework', 'Домашнее задание', (R) => `до ${R.work} за шаги и ещё ${R.inTime}, если вовремя`, '#/tasks'],
  ['test', 'Тест урока', (R) => `до ${R.first} с первой попытки и ещё ${R.all}, когда всё верно`, '#/tasks'],
  ['solo', 'Дополнительное задание', (R) => `до ${R.max}`, '#/path'],
  ['joint', 'Самостоятельное с урока', (R) => `до ${R.max}`, '#/tasks'],
  ['train', 'Тренажёр', (R) => `${R.pick} за ответ, ${R.write} за код, до ${R.day} в день`, '#/train'],
  ['typing', 'Печать кода', (R) => `${R.each} за кусок кода, до ${R.day} в день`, '#/train/typing'],
  ['battle', 'Победа в батле', (R) => `${R.win}, до ${R.day} в день`, '#/train/battles'],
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
      : !x.place ? ['Ваша группа пока без очков', 'Первые очки любого из вас поставят группу на место.']
        : [`Ваша группа на ${x.place}-м месте`, x.place === 1 ? 'Удержите место до конца месяца.' : x.gap ? `До места выше ${num(x.gap)} в среднем на ученика.` : 'Столько же, сколько у группы выше: решает следующее очко.'];
  return `<section class="me-card rt-race"><div class="rt-prize">${PRIZE_PIC}<div><p class="me-cap">${cap(monthName(x.month))}, осталось ${x.days} ${plural(x.days, 'день', 'дня', 'дней')}</p><h2>Лучшей группе ${esc(x.prize)}</h2></div></div>
      <p class="rt-place">${esc(head[0])}</p><p class="me-hint">${esc(head[1])}</p>
      ${board(x.top, x.near)}
      <p class="me-hint">${x.mine && x.counted ? `Вы принесли группе ${pts(x.mine)}. ` : ''}Счёт группы: сколько очков в среднем набрал её ученик за месяц.</p>
      ${x.last ? `<p class="me-hint">За ${monthName(x.last.month)} победила ${x.last.winners.map((w) => `<b>${esc(w)}</b>`).join(' и ')}${x.last.won ? ': это ваша группа' : x.last.place ? `, ваша была на ${x.last.place}-м месте` : ''}.</p>` : ''}</section>`;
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
      <ul class="rt-ways">${WAYS.map(([k, name, how, href]) => `<li><a href="${href}"><b>${name}</b><span>${esc(how(R[k]))}</span><em${m.by[k] ? ' class="on"' : ''}>${m.by[k] ? `+${m.by[k]}<span class="sr"> за эту неделю</span>` : ''}</em></a></li>`).join('')}</ul></section>
  </div>`;
}

// страница открыта: свежие числа (пришёл из тренажёра — очки уже другие)
export async function open() {
  try { const r = await io.get('/rating'); fail = ''; if (JSON.stringify(r) !== JSON.stringify(io.data())) { io.set(r); io.render(); } } catch (e) { if (!io.data()) { fail = e.message || 'Нет связи'; io.render(); } }
}
let busy = false;
export function click(e) {
  const b = e.target.closest('[data-rate]');
  if (!b || busy) return !!b;
  busy = true; b.disabled = true;
  io.post('/learn/rating', { on: b.dataset.rate === 'on' }).then((x) => { if (!x.ok) throw 0; fail = ''; return open(); })
    .catch(() => { fail = 'Не получилось: попробуйте ещё раз'; io.render(); }).finally(() => { busy = false; b.disabled = false; });
  return true;
}
