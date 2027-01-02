// «Рейтинг» в кабинете ученика (27.12, Кирилл: «Рейтинг группы ученику сделать, что бы он видел, на каком он месте… что бы мотивировать
// учеников»; SPEC.md §7.39, docs/UX.md §5з75). Место на этой неделе, первые трое и соседи, сколько очков до места выше,
// за что я получил очки и где взять ещё. Считает всё сервер (server/services/points.js); весь список группы не показывается.
import { esc, waiting } from '/app/core.js';

let io = null;   // { get, post, look, render, data, set }: кабинет (web/me/me.js); data() — рейтинг, загруженный вместе с кабинетом
let fail = '';
export const init = (x) => { io = x; };

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
export const pts = (n) => `${n} ${plural(n, 'очко', 'очка', 'очков')}`;
const place = (n) => `${n}-е место`;

// строка для «Сегодня», «Тренажёра» и «Батлов»: место одной строкой, по нажатию страница рейтинга
export function teaser(r) {
  if (!r || (!r.on && !r.few && !r.out)) return '';
  const score = r.score || 0;
  const [head, sub] = r.out ? ['Рейтинг группы', 'Вы не участвуете']
    : r.on && r.place ? [`${place(r.place)} в группе`, `${pts(score)} на этой неделе${r.gap ? ` · до ${r.place - 1}-го места ${r.gap}` : r.place === 1 ? ' · выше вас никого' : ''}`]
      : ['Рейтинг группы', score ? `${pts(score)} на этой неделе` : 'На этой неделе очков пока нет'];
  return `<a class="rt-tease" href="#/rating"><b>${esc(head)}</b><span>${esc(sub)}</span><i aria-hidden="true">›</i></a>`;
}

// за что очки: числа приходят с сервера (rules), слова и куда идти здесь
const WAYS = [
  ['test', 'Тест урока', (R) => `до ${R.first} с первой попытки и ещё ${R.all}, когда все ответы верные; не больше ${R.day} новых тестов в день`, '#/tasks', 'К заданиям'],
  ['homework', 'Домашнее задание', (R) => `до ${R.work} за сделанные шаги и ещё ${R.inTime}, если сдать до следующего урока`, '#/tasks', 'К заданиям'],
  ['joint', 'Самостоятельное с урока', (R) => `до ${R.max} за сделанные шаги`, '#/tasks', 'К заданиям'],
  ['solo', 'Дополнительное задание', (R) => `до ${R.max}, по желанию: на странице урока`, '#/path', 'К урокам'],
  ['train', 'Тренажёр', (R) => `верный ответ ${R.pick}, собрать или написать код ${R.write}; до ${R.day} в день, повтор в тот же день без очков`, '#/train', 'Тренироваться'],
  ['typing', 'Печать кода', (R) => `${R.each} за каждый набранный кусок; до ${R.day} в день`, '#/train/typing', 'Печатать'],
  ['battle', 'Победа в батле', (R) => `${R.win} за победу; до ${R.day} в день`, '#/train/battles', 'К батлам'],
];

const row = (x) => `<li${x.me ? ' class="mine"' : ''}><i>${x.place}</i><span>${esc(x.name)}${x.me ? ' (вы)' : ''}</span><b>${x.score}</b></li>`;

export function html() {
  const r = io.data();
  if (!r) return `<h1 class="me-h1">Рейтинг группы</h1>${fail ? `<p class="me-hint">${esc(fail)}${io.again(fail)}</p>` : waiting('Считаю очки…')}`;
  if (!r.mine) return '<section class="me-card"><h1 class="me-h1">Рейтинг группы</h1><p class="me-hint">Рейтинга пока нет.</p></section>';
  const m = r.mine, R = r.rules;
  const head = r.gone ? ['Сейчас без места', 'В списке только те, кто учится в группе. Ваши очки сохранены.'] : r.out ? ['Вы не участвуете', 'Очки видите только вы. Одноклассники вас в списке не видят.']
    : r.on && r.place ? [place(r.place), r.place === 1 ? 'Выше вас никого. Счёт до воскресенья, в понедельник все начнут с нуля.' : r.gap ? `До ${r.place - 1}-го места ${pts(r.gap)}.` : `Столько же очков, как у ${r.place - 1}-го места: наберите ещё одно.`]
      : m.score ? ['Место появится скоро', r.small ? 'Рейтинг бывает, когда в нём участвуют хотя бы трое из группы.' : 'Когда очки наберут хотя бы трое из группы.']
        : ['Пока без места', r.small ? 'Рейтинг бывает, когда в нём участвуют хотя бы трое из группы.' : 'Наберите первые очки на этой неделе, и вы появитесь в списке.'];
  const list = r.on ? `<ol class="rt-list">${r.top.map(row).join('')}${r.near.length ? `${r.near[0].place > 4 ? '<li class="gap" aria-hidden="true">…</li>' : ''}${r.near.map(row).join('')}` : ''}</ol>` : '';
  return `<div class="rt">
    <section class="me-card rt-top"><h1 class="me-cap">Рейтинг группы · эта неделя</h1>
      <div class="rt-hero"><div><p class="rt-place">${esc(head[0])}</p><p class="me-hint">${esc(head[1])}</p></div>
        <p class="rt-score"><b>${m.score}</b><span>${plural(m.score, 'очко', 'очка', 'очков')} за неделю</span></p></div>
      ${list}
      ${r.on && r.top.length + r.near.length < r.total ? `<p class="me-hint">Видны первые трое и ваши соседи. Весь список не видит никто из учеников.</p>` : ''}</section>
    <section class="me-card"><h2>Как получить очки</h2>
      <ul class="rt-ways">${WAYS.map(([k, name, how, href, go]) => `<li><div><b>${name}</b><span>${esc(how(R[k]))}</span></div><em${m.by[k] ? ' class="on"' : ''}>${m.by[k] ? '+' + m.by[k] : '0'}</em><a class="me-link" href="${href}">${go}</a></li>`).join('')}</ul>
      <p class="me-hint">Неделя с понедельника: каждую все начинают с нуля. Домашнее сдали лучше, добавится разница. За весь курс у вас ${pts(m.total)}.</p></section>
    ${r.last ? `<section class="me-card"><h2>Прошлая неделя</h2>${r.last.place ? `<p class="me-hint">Вы были на ${r.last.place}-м месте из ${r.last.total}.</p>` : ''}<ol class="rt-list">${r.last.top.map(row).join('')}</ol></section>` : ''}
    ${io.look ? '' : `<p class="rt-out">${r.out ? '<button type="button" class="me-link" data-rate="on">Участвовать в рейтинге</button>' : '<button type="button" class="me-link" data-rate="off">Не участвовать в рейтинге</button>'}${fail ? `<span class="me-hint" role="alert">${esc(fail)}</span>` : ''}</p>`}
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
