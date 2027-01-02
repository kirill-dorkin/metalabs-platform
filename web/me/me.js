// Кабинет ученика (docs/TZ.md часть 2; docs/UX.md §5х, §5ч, §5щ, §5а2): по личной ссылке, без пароля; устройство запоминает ссылку — дальше просто /me/.
// Главная — одна картина: небо, цель словами ученика, её картинка (дом, машина или вершина: §5э) и дорожка от калитки вниз по странице.
// На дорожке — путь к цели: блоки курса (у каждого — кем можно работать после него), следующий урок, прошедшие уроки с тем, что в них осталось.
// Урок раскрывается на месте: шаги с действиями и материалы. Следующий шаг — одна яркая кнопка: на телефоне полосой у нижнего края окна,
// на компьютере — первой в правой панели. Дела, прогресс (только свой, без сравнения с другими: docs/TZ.md [24]) и профиль — на одном листе.
// Родитель ученика до 18 лет открывает ту же ссылку.
import { esc, codeInText, creditLine, themeTurn, waiting, cleanUrls, here, toApp, busy as waitOn, keepWork } from '/app/core.js';
import { LEAVE, LEAVE_SELF } from '/app/validate.js';
import { attCell, pollCell, selfCell, practiceCell, testCell, signalsCell, CSS } from '/app/summary.js';
import { GOALS, goalOf, pickHtml, PICK_CSS } from '/app/goals.js';
import { stop, leftOf, headHtml } from '/me/path.js';
import { SOLO, soloOf, nowOf, pastSteps, nextSteps, wordsOf, trackHtml } from '/me/track.js';
import * as learn from '/me/learn.js';
import * as typing from '/me/typing.js';
import * as rank from '/me/rating.js';
import { zipOfPicked, filesOfDrop, sendZip } from '/app/zip-make.js';
import { forgetStudent } from '/app/forget.js';

const app = document.getElementById('app');
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
let fromUrl = new URLSearchParams(location.search).get('k');
// просмотр преподавателем (24.11, Кирилл: «сделай, чтобы я мог показать кабинет»): ?look=1 из карточки ученика — этот телефон
// не запоминает ученика, стройка дома каждый раз с начала, нажатия ничего не сохраняют (цель, «Не смогу быть», ДЗ — дело ученика)
const LOOK = new URLSearchParams(location.search).get('look') === '1';
// «Выйти», потом «назад» в браузере: адрес с ключом из истории кабинет ушедшего не открывает (02.01)
try {
  if (fromUrl && !LOOK && performance.getEntriesByType('navigation')[0]?.type === 'back_forward' && localStorage.length && ls.get('mlp_me') !== fromUrl) { history.replaceState(null, '', '/me/'); fromUrl = ''; }
} catch { /* браузер без памяти: ключ только в адресе */ }
// ?staff=1 — вход сотрудника на общем экране (enter.js): кабинет ученика, запомненный на этом устройстве (компьютер класса), не рисуется
// поверх формы (27.11)
const key = new URLSearchParams(location.search).get('staff') === '1' || new URLSearchParams(location.search).has('reset') ? '' : fromUrl || ls.get('mlp_me') || '';
const api = '/api/me/' + encodeURIComponent(key);
// то же устройство, что запоминает страница урока (web/app/attend.js): «Не смогу быть» заодно узнаёт ученика на уроке
const device = () => { let d = ls.get('mlp_device'); if (!d) { d = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); ls.set('mlp_device', d); } return d; };
const st = document.createElement('style'); st.textContent = CSS + PICK_CSS; document.head.append(st);
const DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const cap = (s) => (/^[а-яё]/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s); // код в начале фразы (li, src/app.ts) остаётся как есть (02.01)
const day = (ms) => (ms ? new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }) : '');
// близкий день — словом: «сегодня в 19:00», «завтра в 19:00»; дальше — «чт, 26 ноября в 19:00»
const when = (ms) => {
  const d = new Date(ms), in_ = (k) => { const x = new Date(); x.setDate(x.getDate() + k); return x.toDateString() === d.toDateString(); };
  return (in_(0) ? 'сегодня' : in_(1) ? 'завтра' : DAYS[d.getDay()] + ', ' + d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })) + ' в\u00a0' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
};
// срок домашнего (27.12, server/services/deadlines.js): до начала следующего урока группы; позже сдать можно, оценка на балл ниже
// у теста срока нет: в его строке сказано, что срок и балл у домашнего (02.01)
const hwUntil = (t) => (t > Date.now() ? `домашнее сдайте до следующего урока: ${when(t)}` : 'срок домашнего прошёл: за него будет на балл ниже');
const FREE = 'по желанию: в первую неделю не обязательно', freeOf = (w) => !!(w?.test || w?.joint || w?.homework)?.free; // docs/STANDARD.md §2.10, server/services/program.js freeWeek
const untilText = (t) => (t > Date.now() ? `сдайте до следующего урока: ${when(t)}` : 'срок прошёл: сдать можно, оценка будет на балл ниже');
const absent = (a) => a && (a.status === 'absent' || a.status === 'excused');
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const lookOnly = async () => new Response(JSON.stringify({ error: 'Это просмотр кабинета: сохраняет только сам ученик' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
const post = (path, body) => (LOOK ? lookOnly() : fetch(api + path, { signal: AbortSignal.timeout?.(35_000), method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => { throw new Error('Нет связи: попробуйте ещё раз'); }));
// архив: видно, сколько ушло; всё ушло, значит сервер проверяет
const postZip = (path, zip, el, done) => (LOOK ? lookOnly() : sendZip(api + path, zip, (p) => { el.textContent = p < 100 ? `Отправляю… ${p}%` : done; }));
const AGAIN = '<button type="button" class="me-link" data-again-load>Обновить</button>'; // рядом с «Нет связи»: сама загрузка повторится и когда связь вернётся (retry)
const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const top = (who) => `<header class="me-top"><span class="me-brand" translate="no"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</span>${who ? `<span class="me-who" title="${esc(who)}">${esc(who)}</span>` : ''}</header>`;

async function get(path) {
  const r = await fetch(path, { cache: 'no-store', signal: AbortSignal.timeout?.(35_000) }).catch(() => { throw new Error('Нет связи: проверьте интернет'); }); // иначе ученик видел английское «Failed to fetch»
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || (r.status >= 500 ? 'Сервер не ответил: попробуйте ещё раз' : 'Ссылка не найдена')), { status: r.status });
  return d;
}

// картинка цели (docs/UX.md §5э): дом, машина или вершина — выбирает ученик; этап общий, меняются рисунок и слова
let kind = 'house';
const houseSvg = (n, o) => goalOf(kind).scene.svg(n, o);

// цель: записанную цель учатся достигать лучше (docs/UX.md §5ч). На главной у картинки подписей нет (§5д2): цель и картинку меняют
// нажатием на саму картинку или в «Профиле». Окно выбора: три картинки, слова подставляются сами (wish), свои слова — по желанию
const goalLabel = (k) => (goalOf(k).wish ? 'Своими словами, если хотите' : 'Напишите свою цель');
const goalDlg = (goal) => `<dialog class="me-dlg" id="goalDlg" aria-labelledby="goalDlgT"><form id="goalForm">
    <div class="me-line"><h2 id="goalDlgT">Ради чего вы учитесь?</h2><button type="button" class="me-link" data-goal-close>Закрыть</button></div>
    <div id="goalPick"></div>
    <label class="me-label" for="goal">${goalLabel(kind)}</label>
    <input class="input" id="goal" name="goal" maxlength="80" value="${esc(goal)}" placeholder="${esc(goalOf(kind).wish || 'Моя цель')}" autocomplete="off" enterkeyhint="done">
    <p class="me-hint" id="goalMsg" aria-live="polite">Цель видна только в этом кабинете.</p>
    <button class="action">Сохранить</button></form></dialog>`;

// Не зовём сдавать, одно правило для «Заданий», «Пути» и страницы урока (02.01). pausedText: заморозка, выпуск или не в группе, работы сервер
// не принимает. notMine: урок прошёл до прихода ученика или без него, и ученик за него сам не брался; такой урок не долг
const pausedText = (c) => (c.left ? `${noNext(c)}: сдавать сейчас ничего не нужно. Задания и оценки сохранены.` : '');
const infoOf = (c, id) => c.blocks.flatMap((b) => b.lessons).find((x) => x.id === id);
function notMine(c, l) {
  const x = infoOf(c, l.lessonId);
  return x?.before && !l.live && !l.testResult && !l.work?.joint?.sent && !l.work?.homework?.sent && !l.homework?.done ? foreignText(x) : '';
}
const foreignText = (x) => (x.away ? 'Без вас' : 'До вас');

// Несделанные шаги по урокам, свежие первыми: пропущенный урок (запись) → тест → домашнее задание. Каждый шаг достраивает дом.
function tasksOf(c) {
  const out = [];
  if (c.left) return out; // заморозка, выпуск или не в группе: работы сервер не принимает, не зовём (02.01)
  // уроки до прихода в группу (27.12): пришёл на 18-й урок и видел 30 с лишним чужих заданий. Они на «Пути» («До вас»); начал урок сам — его шаги здесь
  // пропущенные подряд уроки в порядке изучения: яркая кнопка вела начинать с последнего, а он опирается на прежние (02.01)
  const gap = (l) => !l.live && absent(l.att) && !l.testResult?.passed;
  const list = c.lessons.reduce((done, l) => { let k = done.length; if (gap(l)) while (k && gap(done[k - 1])) k--; done.splice(k, 0, l); return done; }, []);
  list.forEach((l) => {
    if (l.live) return; // урок ещё идёт — его шаги впереди
    if (notMine(c, l)) return;
    const passed = l.testResult?.passed, missed = absent(l.att) && !passed, see = l.recording[0] || l.repeat;
    const seen = ls.get(seenKeyOf(l.lessonId)); // запись уже открывал: дальше тест, иначе «Сегодня» звала бы смотреть её снова и снова (02.01)
    if (missed && see && !seen) out.push({ lesson: l.lessonId, step: 'lesson', seen: l.lessonId, title: 'Урок без вас: ' + l.name, sub: l.test ? 'Посмотрите и сдайте тест: урок засчитается' : 'Посмотрите, чтобы дальше всё было понятно', href: see, blank: !!l.recording[0], btn: l.recording[0] ? 'Смотреть запись' : 'Повторить урок' });
    // 22.12 (SPEC.md §7.35): тест урока обязателен и открывает домашнее задание, когда все ответы верные; работы сдаются в кабинете
    const w = l.work, locked = w?.homework?.locked, free = freeOf(w), last = free ? FREE : l === c.lessons[0] && c.next && !l.own ? 'до урока ' + when(c.next.at) : '', soon = last && ' · ' + last;
    if (l.test && (!passed || locked && !free)) out.push({ lesson: l.lessonId, step: 'test', free, again: !!l.testResult, title: 'Тест: ' + l.name, sub: locked ? (l.testResult ? `пока ${l.testResult.best}%: нужны все верные ответы` : w.homework.deadline ? hwUntil(w.homework.deadline) : last) : l.testResult ? `лучший результат ${l.testResult.best}%, нужно от ${c.progress.passPercent}%` : missed && (!see || seen) ? 'Вы пропустили урок: сдайте тест, и урок засчитается' : last, href: l.test, btn: l.testResult ? 'Пересдать тест' : 'Пройти тест' });
    if (w) {
      if (w.joint && !w.joint.sent) out.push({ lesson: l.lessonId, step: 'joint', free, title: 'Самостоятельное задание: ' + l.name, sub: free ? FREE : '', hw: l.lessonId, part: 'joint', btn: 'Сдать самостоятельное', short: 'Сдать' });
      if (w.homework && !locked && !w.homework.sent) out.push({ lesson: l.lessonId, step: 'homework', free, title: 'Домашнее задание: ' + l.name, sub: w.homework.deadline ? untilText(w.homework.deadline) : last, hw: l.lessonId, btn: 'Сдать домашнее задание', short: 'Сдать' });
      if (w.homework?.grade !== null && w.homework?.grade <= 3 && !w.homework.pending) out.push({ lesson: l.lessonId, step: 'homework', free, again: true, title: 'Исправить домашнее задание: ' + l.name, sub: `оценка ${w.homework.grade}: ${w.homework.comment ? 'прочитайте комментарий' : 'посмотрите, что исправить'}${w.homework.deadline ? ' · ' + untilText(w.homework.deadline) : ' и сдайте снова'}`, say: `Оценка ${w.homework.grade}: ${w.homework.comment ? 'прочитайте комментарий' : 'посмотрите, что исправить'} и сдайте снова.`, hw: l.lessonId, btn: 'Исправить', short: 'Исправить' });
    } else {
      const hw = l.homework; // уроки до сдачи в кабинете (до 22.12): шаги автопроверки, как раньше
      if (hw && hw.done < hw.total) out.push({ lesson: l.lessonId, step: 'homework', title: 'Домашнее задание: ' + l.name, sub: `сдано шагов ${hw.done} из ${hw.total}` + soon, hw: l.lessonId, btn: 'Сдать домашнее задание', short: 'Сдать' });
    }
  });
  // 29.11 (Кирилл: «после занятия ему автоматически, что он пропустил, давалось на изучение»): был перерыв на уроке — какие слайды
  // прошли без ученика; «Повторить» открывает урок с первого из них. Открыл — дело уходит (запомнено на этом устройстве)
  for (const m of c.missed || []) {
    if (ls.get('mlp_missed_' + m.meetingId)) continue;
    const name = c.lessons.find((l) => l.lessonId === m.lessonId)?.name || m.lessonId;
    const titles = [...new Set(m.slides.map((x) => x.title).filter(Boolean))];
    out.push({ lesson: m.lessonId, step: 'missed', title: 'Повторить, что прошло без вас: ' + name, sub: `перерыв ${m.minutes} мин · ${titles.slice(0, 3).join(', ')}${titles.length > 3 ? ` и ещё ${titles.length - 3}` : ''}`, href: m.path, btn: 'Повторить', missed: m.meetingId });
  }
  // later: подготовку нельзя «сделать», дело не ушло бы до самого тестирования, поэтому на «Сегодня» оно не главное (02.01)
  // ближайшее тестирование (SPEC.md §7.25, §7.26): вопросы в нём — тесты уроков и упражнения тренажёра; готовятся в режиме подготовки
  const x = c.testing;
  if (x) out.push({ later: true, title: x.title, sub: (x.left ? `тестирование через ${x.left} ${plural(x.left, 'урок', 'урока', 'уроков')}` : 'уроки пройдены: тестирование на любом занятии') + ' · вопросы из тренажёра', href: '#/train/testing', btn: 'Подготовиться' });
  return out;
}
// имя кнопки для диктора с работой и уроком: девять «Сдать» подряд не различить (02.01)
const act = (t, cls = '', text = t.btn) => (t.hw ? `<button type="button" class="action${cls}" aria-label="${esc(text + ': ' + t.title)}" data-hw="${esc(t.hw)}"${t.part ? ` data-part="${t.part}"` : ''}>${text}</button>`
  : `<a class="action${cls}" aria-label="${esc(text + ': ' + t.title)}" href="${esc(t.href)}"${t.blank ? ' target="_blank" rel="noopener"' : ''}${t.missed ? ` data-missed="${esc(t.missed)}"` : ''}${t.seen ? ` data-seen="${esc(t.seen)}"` : ''}>${text}</a>`);
// «Повторить, что прошло без вас» открыли — дело больше не показываем
document.addEventListener('click', (e) => { const a = e.target.closest('[data-missed]'); if (a && !LOOK) ls.set('mlp_missed_' + a.dataset.missed, '1'); });
// запись или повтор пропущенного урока открыли: когда ученик вернётся, делом станет тест (reseen)
let opened = false;
const seenKeyOf = (id) => `mlp_seen_${key.slice(0, 8)}_${id}`;
const markSeen = (id) => { if (id && !LOOK && !ls.get(seenKeyOf(id))) { ls.set(seenKeyOf(id), '1'); opened = true; } };
document.addEventListener('click', (e) => markSeen(e.target.closest('[data-seen]')?.dataset.seen));
function reseen() {
  if (!opened || busy(S.live)) return;
  opened = false; S.tasks = tasksOf(S.c);
  if (app.querySelector('.me-lp-now')) { bar(); showStep(lessonTrack(at.id).now); } else { keepPath(); render(); }
}
// строка задания: шаг и его кнопка; bright — яркая кнопка (одна на экран)
const taskLi = (t, bright) => `<li class="me-task"><div><b>${esc(t.title)}</b>${t.sub ? `<span>${esc(t.sub)}</span>` : ''}</div>${act(t, bright ? '' : ' secondary todo', t.short || t.btn)}</li>`;

// ───────── разделы кабинета (docs/UX.md §5б2): меню сверху, как в привычных учебных платформах. Адрес раздела — после «#/»: его можно открыть ссылкой и кнопкой «назад»
const NAV = [['', 'Сегодня'], ['path', 'Путь'], ['train', 'Тренажёр'], ['tasks', 'Задания'], ['rating', 'Рейтинг'], ['profile', 'Профиль']]; // разделы со своим адресом
// Меню (02.12, Кирилл: «слева, как в LMS для учителя, что бы было меню у ученика… добавить батлы и тренажер печати, витрина проектов»;
// docs/UX.md §5з46). На компьютере колонка слева с подписями групп. На телефоне панель снизу: в ней помещается не больше пяти
// пунктов, поэтому «Батлов» и «Печати кода» там нет, а пункт «Тренажёр» подписан «Практика»: он открывает тренажёр, вверху которого
// переключатель «Тренажёр · Батлы · Печать» (классы wide и narrow: что видно на компьютере и что на телефоне).
// [адрес, название, подпись группы перед пунктом]
const MENU = [['', 'Сегодня', 'Учёба'], ['path', 'Путь'], ['tasks', 'Задания'], ['rating', 'Рейтинг'], ['train', 'Тренажёр', 'Практика'], ['train/battles', 'Батлы'], ['train/typing', 'Печать кода']];
const section = (r) => (r === 'lesson' ? 'path' : r === 'skills' ? 'train' : r === 'train' && /^train\/battle/.test(hashPath()) ? 'train/battles' : r === 'train' && hashPath() === 'train/typing' ? 'train/typing' : r);
const hashPath = () => here(); // раздел в пути адреса: /me/train/typing (с 03.12, web/app/core.js cleanUrls)
// страница урока — #/lesson/js/14: раздел меню у неё «Путь»
// «Навыки» (#/skills) открываются из тренажёра: раздел меню у них «Тренажёр»
// «train/start/01»: режим урока в тренажёре (тест урока и практика урока, web/me/learn.js)
const route = () => { const r = hashPath(); return r.startsWith('lesson/') ? 'lesson' : /^train\/([a-z]+\/\d{2}|testing|battles|typing|battle\/[\w-]{6,40})$/.test(r) ? 'train' : r === 'skills' || NAV.some(([k]) => k === r) ? r : ''; };
const lessonId = () => decodeURIComponent(hashPath().slice(7));
// огонёк «дней подряд»: значок из двух языков пламени, без картинок
const FLAME = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 1c.4 2.4 3.6 3.9 3.6 7.6A3.9 3.9 0 0 1 8 15a3.9 3.9 0 0 1-3.6-6.4c.5 1 1.1 1.4 1.7 1.5C5.6 7.4 6.3 4 8 1z" fill="#ff8a3d"/><path d="M8 8.2c.2 1.2 1.5 1.7 1.5 3.3A1.5 1.5 0 0 1 8 13a1.5 1.5 0 0 1-1.5-1.5c0-1.2 1-1.8 1.5-3.3z" fill="#ffd84d"/></svg>';
const daysOf = (n) => `${n} ${plural(n, 'день', 'дня', 'дней')} подряд`; // число не отрывается от слова
// значки разделов: тонкая линия; подпись рядом всегда — значок без подписи понимают хуже [26]
const ICON = {
  '': '<path d="M3 9.5 10 3l7 6.5V17h-4.5v-4.5h-5V17H3z"/>',
  path: '<path d="M5 15V9.5a3 3 0 0 1 3-3h4a3 3 0 0 0 3-3V5"/><circle cx="5" cy="16.5" r="1.5"/><circle cx="15" cy="3.5" r="1.5"/>',
  tasks: '<rect x="3.5" y="3" width="13" height="14" rx="2.5"/><path d="m7 10.2 2 2 4-4.4"/>',
  rating: '<path d="M3.5 17v-5h4v5M8 17V4.5h4V17M12.500 17V9h4v8M2.500 17h15"/>'.replaceAll('.500', '.5'),
  train: '<path d="M11 2.5 4.5 11H9l-1 6.5L15.500 9H11z"/>'.replace('15.500', '15.5'),
  'train/battles': '<path d="M4 3.5 12.5 12M16 3.5 7.5 12M5.5 13.5l2 2M12.5 15.5l2-2M3.5 17 6 14.5M16.5 17 14 14.5"/>',
  'train/typing': '<rect x="2.5" y="5" width="15" height="10" rx="2.5"/><path d="M6 8.5h.01M10 8.5h.01M14 8.5h.01M7 12h6"/>',
  profile: '<circle cx="10" cy="7" r="3.2"/><path d="M3.6 17c.8-2.9 3.3-4.5 6.4-4.5s5.600 1.600 6.400 4.500"/>'.replace('5.600 1.600 6.400 4.500', '5.6 1.6 6.4 4.5'),
};
const icon = (k) => `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
// значки правой части полосы: колокольчик, солнце и луна (смена темы)
ICON.bell = '<path d="M5.2 13.5V9a4.8 4.8 0 0 1 9.6 0v4.5l1.4 1.7H3.8z"/><path d="M8.3 16.9a1.8 1.8 0 0 0 3.4 0"/>';
ICON.sun = '<circle cx="10" cy="10" r="3.3"/><path d="M10 2.6v1.8M10 15.6v1.8M2.6 10h1.8M15.6 10h1.8M4.8 4.8l1.3 1.3M13.9 13.9l1.3 1.3M4.8 15.2l1.3-1.3M13.9 6.1l1.3-1.3"/>';
ICON.moon = '<path d="M16.2 12.3A6.8 6.8 0 0 1 7.7 3.8a6.8 6.8 0 1 0 8.5 8.5z"/>';
const initials = (name) => String(name).split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
// отзывы (26.12, server/services/reviews.js): ответ менеджера, который ученик ещё не видел
const newReplies = (c) => (c.reviews || []).filter((x) => x.reply && !x.reply.seen);
// доп. занятия, отмены и переносы, которых на этом устройстве ещё не видели: точка на колокольчике, пока его не открыли (02.01)
const NEWS_KEY = 'mlp_news_' + key.slice(0, 8);
const seenNews = () => (ls.get(NEWS_KEY) || '').split(',');
const newsOf = (c) => [...(c.extra || []).map((x) => 'extra' + x.at + x.place + x.teacher), ...(c.changes || []).map((x) => (x.holiday ? `hol${x.holiday.from}_${x.holiday.to}` : x.slot + '>' + x.to)), ...undone(c).map((x) => x.key), rank.wonText(S?.rank)?.key].filter(Boolean);
// Прочитал «занятий нет», «не состоится» или «перенесено», а занятие в эти дни снова стоит в расписании: говорим об этом, иначе он не придёт (02.01).
// Что он прочитал, помнит это устройство; правду о занятиях говорит расписание (upcoming)
const isoDay = (ms) => new Date(ms + 6 * 36e5).toISOString().slice(0, 10); // день по Бишкеку, как в каникулах
const undone = (c) => seenNews().flatMap((k) => {
  const hol = /^(?:back)?hol([\d-]+)_([\d-]+)$/.exec(k), pair = /^(?:back)?(\d+)>/.exec(k);
  if (!hol && !pair || (c.changes || []).some((x) => (hol ? x.holiday && x.holiday.from <= hol[2] && x.holiday.to >= hol[1] : x.slot === Number(pair[1])))) return [];
  const on = (c.upcoming || []).find((x) => !x.moved && (hol ? isoDay(x.at) >= hol[1] && isoDay(x.at) <= hol[2] : x.at === Number(pair[1])));
  return on ? [{ key: k.startsWith('back') ? k : 'back' + k, text: hol ? `Занятия ${spanText({ from: hol[1], to: hol[2] })} снова есть: ближайшее ${when(on.at)}` : `Занятие ${when(on.at)} состоится: изменение отменили` }] : [];
});
const hasNews = (c) => { const was = seenNews(); return newsOf(c).some((x) => !was.includes(x)); };
const dateText = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const spanText = (h) => (h.from === h.to ? dateText(h.from) : `с ${dateText(h.from)} по ${dateText(h.to)}`);
const changeText = (x) => (x.holiday ? `${x.holiday.title || 'Каникулы'}: ${spanText(x.holiday)} занятий нет`
  : x.regular ? `Новое расписание: вместо ${when(x.slot)} занятие ${when(x.to)}` : `${x.extra ? 'Доп. занятие' : 'Занятие'} ${x.to ? `перенесено: ${when(x.slot)} → ${when(x.to)}` : `${when(x.slot)} ${x.extra ? 'отменено' : 'не состоится'}`}`);
// уведомления — из того, что кабинет уже знает: идёт ли урок, когда следующий, что не сдано. Своей ленты уведомлений на сервере нет
function notesOf(S) {
  const c = S.c, out = [];
  if (S.live) out.push({ text: 'Урок идёт: ' + c.next.name, href: c.next.path, go: 'Подключиться' });
  else if (c.next) out.push({ text: 'Следующий урок: ' + when(c.next.at), sub: c.next.name + (c.next.title ? '. ' + c.next.title : '') });
  else if (c.soonAt) out.push({ text: 'Следующий урок: ' + when(c.soonAt) });
  const won = rank.wonText(S.rank); // группа выиграла месяц (02.01)
  if (won) out.push({ ...won, href: '#/rating', go: 'Рейтинг' });
  (c.changes || []).forEach((x) => out.push({ text: changeText(x) }));
  undone(c).forEach((x) => out.push({ text: x.text }));
  (c.extra || []).forEach((x) => out.push({ text: extraText(x), sub: x.place === 'online' ? 'Ссылку спросите у менеджера' : '' }));
  (c.answers || []).forEach((x) => out.push({ text: 'Ответ на ваш вопрос: ' + x.name, sub: x.text.length > 90 ? x.text.slice(0, 90) + '…' : x.text, href: '#/lesson/' + x.lessonId, go: 'Читать', want: '.me-ask .is-new' })); // 27.12: вопрос к заданию
  const pay = payNext(c); // взнос (02.01): о просрочке ученик узнавал, только долистав «Профиль», а следом закрывали доступ
  if (pay) out.push({ text: 'Оплата: ' + som(pay), sub: payWhen(pay), href: '#/profile', go: 'Подробнее', want: '.me-pay' });
  newReplies(c).forEach((x) => out.push({ text: 'Менеджер ответил на ваш отзыв', sub: x.reply.text.length > 90 ? x.reply.text.slice(0, 90) + '…' : x.reply.text, href: '#/profile', go: 'Читать', want: '.me-rv .is-new' })); // 26.12: ответ на отзыв, пока не показался на экране
  learn.pending(S.duels).slice(0, 2).forEach((d) => out.push({ text: 'Вас вызвали на батл', sub: d.opponent.name + ': 5 вопросов по пройденному', href: '#/train/battle/' + d.id, go: 'Играть' })); // батлы (30.11)
  S.tasks.slice(0, 3).forEach((t) => out.push({ text: t.title, sub: t.sub, href: '#/tasks', go: 'К заданиям' })); // долги последними: ответ людей под ними терялся (02.01)
  return out;
}
// Переключатель «Тренажёр · Батлы» вверху страницы на телефоне: там оба раздела под одним пунктом «Практика» (docs/UX.md §5з46)
function segHtml(r) {
  const h = hashPath();
  if (r !== 'train' || !/^train(\/battles|\/typing)?$/.test(h)) return ''; // в игре батла и в режиме урока переключателя нет: там одно дело
  const n = learn.pending(S.duels).length;
  const tab = (k, t, extra = '') => `<a href="#/${k}"${h === k ? ' aria-current="page"' : ''}>${t}${extra}</a>`;
  return `<nav class="me-switch" aria-label="Практика">${tab('train', 'Тренажёр')}${tab('train/battles', 'Батлы', n ? `<span class="me-badge" aria-label="вызовов на батл: ${n}">${n}</span>` : '')}${tab('train/typing', 'Печать')}</nav>`;
}
// полоса меню (docs/UX.md §5д2): слева знак, по центру разделы (у «Заданий» — сколько их), справа в одном стиле — дни подряд, уведомления, смена темы, профиль
// Окно уведомлений. iOS 15 и 16 не знают popover: там окно стояло открытым поверх кабинета и не закрывалось, поэтому открываем и закрываем его сами (02.01)
const POP = 'popover' in HTMLElement.prototype;
const notesOn = () => { const n = document.getElementById('notes'); return !!n && (POP ? n.matches(':popover-open') : !n.hidden); };
function notesShow(on) {
  const n = document.getElementById('notes');
  if (!n || on === notesOn()) return;
  if (POP) return n[on ? 'showPopover' : 'hidePopover']();
  n.hidden = !on; document.getElementById('bellBtn').setAttribute('aria-expanded', on);
}
if (!POP) { // нажатие, а не «click»: на пустом месте страницы iPhone его не присылает
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#notes, #bellBtn')) notesShow(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && notesOn()) { notesShow(false); document.getElementById('bellBtn').focus(); } });
}
const isFresh = (S) => S.live || newReplies(S.c).length > 0 || S.c.answers?.length > 0 || learn.pending(S.duels).length > 0 || hasNews(S.c);
function barHtml(S) {
  const c = S.c, r = route(), sec = section(r), notes = notesOf(S), duels = learn.pending(S.duels).length, fresh = isFresh(S); // точка: есть новое. У долгов своё число в меню, с ними она горела всегда (02.01)
  const badge = (n, label, cls = '') => (n ? `<span class="me-badge${cls}" aria-label="${label}: ${n}">${n}</span>` : '');
  const days = c.streak ? `<span class="me-streak" title="Дни подряд, когда вы открывали кабинет. Один пропущенный день счёт не обнуляет">${FLAME}<b>${c.streak}</b><span class="me-streak-w">${plural(c.streak, 'день', 'дня', 'дней')} подряд</span></span>` : '';
  return `<div class="me-bar"><header class="me-top"><a class="me-brand" href="#/" translate="no"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</a>
      <span class="me-side">${days}
        <button type="button" class="me-tool" id="bellBtn" ${POP ? 'popovertarget="notes"' : 'aria-expanded="false"'} aria-label="Уведомления${fresh ? ': есть новые' : ''}">${icon('bell')}${fresh ? '<i class="me-dot"></i>' : ''}</button>
        <button type="button" class="me-tool" id="themeBtn" aria-label="Сменить тему: светлая или тёмная">${icon('sun')}${icon('moon')}</button>
        <a class="me-tool me-ava" href="#/profile" aria-label="Профиль: ${esc(c.student.name)}"${r === 'profile' ? ' aria-current="page"' : ''}>${esc(initials(c.student.name))}</a></span></header>
    <nav class="me-nav" aria-label="Разделы кабинета">${MENU.map(([k, t, g]) => `${g ? `<small class="me-nav-g">${g}</small>` : ''}<a href="#/${k}"${k.startsWith('train/') ? ' class="wide"' : ''}${k === sec ? ' aria-current="page"' : k === 'train' && sec.startsWith('train/') ? ' data-in' : ''}>${icon(k)}${k === 'train' ? `<span class="wide">${t}</span><span class="narrow">Практика</span>` : `<span>${t}</span>`}${k === 'tasks' ? badge(S.tasks.length, 'несделанных') : k === 'train/battles' ? badge(duels, 'вызовов на батл') : k === 'train' ? badge(duels, 'вызовов на батл', ' narrow') : ''}</a>`).join('')}</nav>
    <div class="me-notes" id="notes" ${POP ? 'popover' : 'hidden'}><h2>Уведомления</h2>${notes.length ? `<ul>${notes.map((n) => `<li><div><b>${esc(n.text)}</b>${n.sub ? `<span>${esc(n.sub)}</span>` : ''}</div>${n.href ? `<a class="me-link" href="${esc(n.href)}"${n.want ? ` data-want="${n.want}"` : ''}>${n.go}</a>` : ''}</li>`).join('')}</ul>` : '<p class="me-hint">Новых уведомлений нет.</p>'}</div></div>`;
}

// «Не смогу быть»: одна форма на «Сегодня» и на «Пути». Причина уже отправлена: это видно, и её можно заменить (02.01)
const exBtn = (c) => `<button type="button" class="me-link" data-excuse aria-expanded="false" aria-controls="exForm">${c.next.excuse ? 'Изменить причину' : 'Не смогу быть'}</button>`;
const exForm = (c) => `${c.next.excuse ? `<p class="me-hint">Вы предупредили, что вас не будет: ${esc(c.next.excuse)}</p>` : ''}<form class="me-ex" id="exForm" hidden><div class="me-row"><input class="input" name="reason" aria-label="Причина, почему не сможете быть" placeholder="Причина" maxlength="200" autocomplete="off" enterkeyhint="send" required><button class="action secondary">Отправить</button></div>
      <p class="me-hint" id="exMsg" aria-live="polite">Преподаватель увидит причину.</p></form>`;
// урока впереди нет: курс пройден, обучение заморожено, ученик не в группе или занятий нет в расписании (02.01)
const courseDone = (c) => (c.left ? c.left.why === 'done' : c.house.lessonsDone >= c.house.lessonsTotal);
const noNext = (c) => (courseDone(c) ? 'Курс пройден' : !c.left ? 'Уроков по расписанию пока нет' : c.left.why === 'freeze' ? 'Обучение заморожено' : 'Вы сейчас не в группе');
// текущий урок на «Пути» (docs/UX.md §5з86): сцена по центру, как глава блока. Открывается той же кнопкой, что остальные уроки;
// идёт трансляция: яркая кнопка ведёт на неё, «Открыть урок» рядом обычная. «Не смогу быть»: поле причины открывается здесь же
function nextInner(c) {
  const n = c.next, big = (t) => `<h3>${esc(t)}</h3>`;
  if (!n) return `<span class="me-cap">Следующий урок</span>${big(c.soonAt ? cap(when(c.soonAt)) : noNext(c))}`;
  return `<span class="me-cap">${n.live ? 'Урок идёт' : 'Следующий урок'} · ${esc(n.name)}</span>${big(n.title || n.name)}${n.live ? '' : `<b>${esc(cap(when(n.at)))}</b>`}
    <div class="me-now-acts">${n.live ? `<a class="action" href="${esc(n.path)}">Подключиться к уроку</a>${openBtn(n.lessonId, n.name)}` : `<a class="action" aria-label="Открыть урок ${esc(n.name)}" href="#/lesson/${esc(n.lessonId)}">Открыть урок</a>${exBtn(c)}`}</div>${n.live ? '' : exForm(c)}`;
}

// ───────── главная (docs/UX.md §5д2). Небо экрана входа — фон страницы на всю высоту окна. Слева урок (статус и «Подключиться к уроку»),
// справа картинка цели; внизу — уроки курса с дорожкой блоков. Задания живут в разделе «Задания» (число несделанных — у пункта меню)
const hello = () => { const h = new Date().getHours(); return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; };
const lessonsWord = (n) => plural(n, 'урок', 'урока', 'уроков');
// пройдено самим учеником: у новичка в идущей группе уроки до его прихода не в счёт (cabinet.js before, 22.12); старый сервер — счёт группы
const mineOf = (b) => b.mine ?? b.done;
// через сколько дней урок: по календарным дням
// «сегодня» и «завтра» уже есть в самой дате (when), их не повторяем
const inDays = (ms) => { const d = Math.round((new Date(ms).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return d > 1 ? ` · через ${d} ${plural(d, 'день', 'дня', 'дней')}` : ''; };
// небо живёт (docs/UX.md §5д2): облака плывут, ночью мерцают звёзды, днём пролетают птицы. Места звёзд постоянные: небо не меняется от входа к входу
const STARS = [[5, 16], [12, 44], [21, 9], [29, 30], [38, 14], [46, 38], [55, 8], [63, 26], [71, 12], [79, 40], [87, 20], [94, 10]];
const BIRD = '<svg class="bird" viewBox="0 0 16 8"><path d="M1 6Q4.5 0 8 5Q11.5 0 15 6"/></svg>';
const fxHtml = () => `<div class="me-fx" aria-hidden="true"><i class="cl"></i><i class="cl"></i><i class="cl"></i>${STARS.map(([x, y], i) => `<i class="st" style="left:${x}%;top:${y}%;--i:${i}"></i>`).join('')}${BIRD}${BIRD}</div>`;
// «Остановить движение»: постоянное движение на странице должно выключаться (WCAG 2.2.2); выбор запоминается на устройстве
const still = () => ls.get('mlp_motion') === 'off';
const motionBtn = () => `<button type="button" class="me-motion" id="motionBtn" aria-pressed="${still()}" aria-label="${still() ? 'Включить движение' : 'Остановить движение'}"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path class="pause" d="M7 5v10M13 5v10"/><path class="play" d="M7 4.5v11l9-5.5z"/></svg></button>`;
// урок — главное в сцене: статус, когда и какой, «Подключиться к уроку». Кнопка включается, когда урок начался: до этого подключаться некуда
// доп. занятия, назначенные менеджером (24.12): строкой под уроком, когда, где и с кем
const extraText = (x) => `Доп. занятие: ${cap(when(x.at))}, ${x.place === 'online' ? 'онлайн' : 'в аудитории'}, ведёт ${x.teacher}. ${x.topic}`;
const extraHtml = (c) => (c.extra || []).map((x) => `<p class="me-hint me-extra">${esc(extraText(x))}${x.place === 'online' ? `. Ссылку <a class="me-link" href="${waOf(c)}" target="_blank" rel="noopener">спросите у менеджера</a>` : ''}</p>`).join('');
function nextHtml(S) {
  const n = S.c.next;
  if (!n && S.c.soonAt) return `<section class="me-do"><span class="me-label">Приходите на урок${inDays(S.c.soonAt)}</span><h2>${esc(cap(when(S.c.soonAt)))}</h2><p class="me-hint">Когда урок начнётся, здесь появится кнопка «Подключиться к уроку».</p>${extraHtml(S.c)}</section>`; // урок группы в программе ещё не указан (25.12)
  if (!n) {
    const over = courseDone(S.c), k = S.tasks.length;
    const hint = over ? (k ? `Осталось сдать: <a class="me-link" href="#/tasks">${k} ${plural(k, 'задание', 'задания', 'заданий')}</a>` : `${S.c.left ? '' : 'Все работы сданы. '}Уроки и записи остаются здесь.`)
      : S.c.left ? `Ваш прогресс сохранён. Чтобы вернуться к учёбе, <a class="me-link" href="${waOf(S.c)}" target="_blank" rel="noopener">напишите менеджеру</a>.` : '';
    return `<section class="me-do">${over || S.c.left ? '' : '<span class="me-label">Следующий урок</span>'}<h2>${noNext(S.c)}</h2>${hint ? `<p class="me-hint">${hint}</p>` : ''}${extraHtml(S.c)}</section>`;
  }
  const name = n.name + (n.title ? '. ' + n.title : '');
  if (S.live) return `<section class="me-do live"><div class="me-do-head">${stop('next', { id: n.lessonId })}<div><span class="me-label">Урок идёт</span><h2>${esc(name)}</h2></div></div><a class="action" href="${esc(n.path)}">Подключиться к уроку</a></section>`;
  return `<section class="me-do"><div class="me-do-head">${stop('next', { id: n.lessonId })}<div><span class="me-label">Приходите на урок${inDays(n.at)}</span><h2>${esc(cap(when(n.at)))}</h2></div></div>
    <p class="me-do-sub"><a class="me-link" href="#/lesson/${esc(n.lessonId)}">${esc(name)}</a></p>
    <div class="me-join"><button type="button" class="action secondary" disabled><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7.2"/><path d="M10 6v4.2l2.8 1.8"/></svg>Подключиться к уроку</button>${exBtn(S.c)}</div>
    <p class="me-hint">Кнопка включится, когда урок начнётся.</p>
    ${extraHtml(S.c)}${exForm(S.c)}</section>`;
}
// Одно дело на «Сегодня» (02.01, docs/UX.md §5з79): что сделать, зачем и одна яркая кнопка; под ним дорожка урока, последняя остановка
// зовёт на следующий урок. Какое дело сейчас, решает track.js nowOf; дел нет — в сцене следующий урок (nextHtml)
const nowIn = (S) => nowOf({ tasks: S.tasks, lessons: S.c.lessons.filter((l) => !l.live && !notMine(S.c, l)), next: S.c.next, live: S.live, left: S.c.left || courseDone(S.c), day: S.rank?.day });
const soloTask = (l) => { const s = soloOf(l); return { title: 'Дополнительное задание: ' + l.name, hw: l.lessonId, part: 'solo', btn: 'Открыть задание',
  head: `Можно взять ещё ${s.got ? s.left : SOLO} ${plural(s.got ? s.left : SOLO, 'очко', 'очка', 'очков')}`, say: 'Дополнительное задание: по желанию, на оценку не влияет. Очки получите и вы, и группа.' }; };
function doHtml(S) {
  const at = nowIn(S), c = S.c, n = c.next, soon = n?.at || c.soonAt;
  if (at.kind === 'live' || at.kind === 'lesson') return { scene: nextHtml(S), track: n ? trackHtml(nextSteps(n, when)) : '' };
  if (at.kind === 'daily') { // всё сдано: практика на сегодня, чтобы заниматься каждый день, а не только перед уроком
    const steps = pastSteps(at.l, S.tasks, '', when);
    if (soon) steps.push({ k: 'next', name: 'Следующий урок', state: 'next', note: when(soon) });
    return { scene: `<section class="me-do task"><div class="me-do-head">${stop('lesson', { id: 'p/train', plain: true })}<div><span class="me-label">Всё сдано</span><h2>Практика на сегодня</h2></div></div>
      <p class="me-do-sub">${esc(rank.dayText(S.rank.day))}</p><div class="me-acts"><a class="action" href="#/train">Начать практику</a></div>${extraHtml(c)}</section>`, track: trackHtml(steps) };
  }
  const t = at.kind === 'solo' ? soloTask(at.l) : at.t, { head, go, say } = at.kind === 'solo' ? { head: t.head, go: t.btn, say: t.say } : wordsOf(t), l = at.l;
  const steps = l ? pastSteps(l, S.tasks, at.kind === 'solo' ? 'solo' : t.step, when) : [];
  if (soon) steps.push({ k: 'next', name: 'Следующий урок', state: 'next', note: when(soon) });
  return { scene: `<section class="me-do task"><div class="me-do-head">${stop('lesson', { id: l?.lessonId, plain: true })}<div><span class="me-label">${esc(l ? l.name + (l.title ? '. ' + l.title : '') : 'Подготовка')}</span><h2>${esc(head)}</h2></div></div>
    ${say ? `<p class="me-do-sub">${esc(say)}</p>` : ''}${act(t, '', go)}${extraHtml(c)}</section>`,
    track: steps.length ? trackHtml(steps, n ? `<a class="me-link" href="#/path">${n.excuse ? 'Вы предупредили, что вас не будет' : 'Не смогу быть'}</a>` : '') : '' };
}
// ── Страница урока (02.01, docs/UX.md §5з80; Кирилл: «на каждом этапе не было пересечения с другими этапами и не было тавтологии»):
// та же дорожка, остановки нажимаются, под ней открыт ровно один шаг, сначала текущий
let at = { id: '', k: '' };  // открытый шаг: какой урок и какая остановка
let have = {};               // { id: { joint, homework, solo } }: что у урока есть по ответу сервера; у урока до прихода ученика своих данных нет
function lessonTrack(id) {
  const c = S.c, l = c.lessons.find((x) => x.lessonId === id), h = have[id] || {};
  if (S.live && c.next.lessonId === id) return { steps: nextSteps(c.next, when), now: 'lesson' };
  if (l && !l.live && !c.left && !notMine(c, l)) {
    const t = S.tasks.find((x) => x.lesson === id && !x.later), now = t ? t.step : soloOf(l)?.left > 0 ? 'solo' : '';
    const full = l.work ? l : { ...l, work: { joint: h.joint && { sent: false }, homework: h.homework && { sent: false } } }; // работ в данных кабинета нет, а у урока они есть: шаг всё равно открывается
    return { steps: pastSteps(full, S.tasks, now, when), now: now === 'missed' ? 'lesson' : now, t: t || (now && soloTask(l)), mine: true };
  }
  // заморозка, чужой урок или урок впереди: никуда не зовём, но открыть можно любой шаг
  const w = l?.work || {}, best = l?.testResult?.best, step = (k, name, done, note = '') => ({ k, name, state: done ? 'done' : 'todo', note });
  const work = (k, name) => (h[k] || w[k]) && step(k, name, w[k]?.sent, w[k]?.grade ? 'оценка ' + w[k].grade : w[k]?.sent ? 'на проверке' : '');
  return { steps: [step('lesson', 'Урок', l || infoOf(c, id)?.done), !id.startsWith('start/') && step('test', 'Тест', l?.testResult?.passed, best === undefined ? '' : best + '%'),
    work('joint', 'Самостоятельное'), work('homework', 'Домашнее'), h.solo && step('solo', 'Дополнительное')].filter(Boolean), now: '' };
}
const testUrl = (id) => { const c = S.c, l = c.lessons.find((x) => x.lessonId === id); return c.next?.live && c.next.lessonId === id ? null : l?.test || infoOf(c, id)?.test || null; };
function testPanel(id, { t, now }) {
  const r = S.c.lessons.find((x) => x.lessonId === id)?.testResult, url = testUrl(id), say = now === 'test' ? wordsOf(t).say : r ? `${r.passed ? 'Тест сдан' : 'Пока'}: ${r.best}%.` : '';
  if (!url) return `<h2>Тест урока</h2><p class="me-job-text">Откроется после урока${S.live ? '' : ' в вашей группе'}.</p>`;
  return `<h2>Тест урока</h2>${say ? `<p class="me-job-text">${esc(say)}</p>` : ''}<div class="me-acts"><a class="action" ${now === 'test' ? 'data-main ' : ''}href="${esc(url)}">${r ? 'Пройти ещё раз' : 'Пройти тест'}</a></div>`;
}
// Открыть шаг k: остальные спрятаны. Яркая кнопка одна: в текущем шаге его главная (data-main), в любом другом переход к текущему
function showStep(k) {
  const page = app.querySelector('.me-lp');
  if (!page) return;
  const tr = lessonTrack(at.id), ks = tr.steps.map((s) => s.k);
  at.k = ks.includes(k) ? k : tr.now || 'lesson';
  page.querySelector('.me-lp-now').innerHTML = trackHtml(tr.steps, '', at.k);
  page.querySelector('#lpTest').innerHTML = testPanel(at.id, tr);
  page.querySelectorAll('[data-for]').forEach((x) => { x.hidden = !x.dataset.for.split(' ').includes(at.k); });
  page.querySelectorAll('[data-for] .action[data-main], #lpTest .action').forEach((x) => x.classList.toggle('secondary', !('main' in x.dataset) || at.k !== tr.now));
  const next = page.querySelector('#lpNext'), words = tr.t && (tr.t.head ? { head: tr.t.head } : wordsOf(tr.t));
  next.hidden = !tr.mine || at.k === tr.now;
  next.innerHTML = !tr.mine ? '' : tr.now ? `<p><b>${esc(words.head)}</b></p><button type="button" class="action" data-step="${tr.now}">Перейти</button>` : '<p><b>По этому уроку всё сделано</b></p>';
}
// уроки курса: крупное число и дорожка из отрезков по блокам (ширина отрезка — число уроков блока), под каждым — название и счёт; ниже — следующая ступень работы
function progHtml(c) {
  const h = c.house, cur = c.blocks.find((b) => b.done < b.total), next = c.income.rungs.find((r, i) => i > c.income.now && r.block);
  return `<section class="me-prog"><div class="me-prog-top"><p class="me-count"><b>${h.lessonsMine ?? h.lessonsDone}</b> из ${h.lessonsTotal} ${plural(h.lessonsTotal, 'урока', 'уроков', 'уроков')} пройдено</p><a class="me-open" href="#/path">Открыть путь</a></div>
    <ol class="me-segs">${c.blocks.map((b) => `<li style="--n:${b.total}"${b === cur ? ' class="cur"' : ''}><span class="me-seg-pic${b.done || b === cur ? '' : ' ahead'}">${houseSvg(b.stageEnd)}</span><i style="--p:${(mineOf(b) / b.total).toFixed(3)}"></i><span>${esc(b.title)}</span><small>${mineOf(b)} из ${b.total}</small></li>`).join('')}</ol>
    <p class="me-cap me-curblk">${cur ? `Блок ${cur.n} из ${c.blocks.length} · ${esc(cur.title)}` : 'Курс пройден'}</p>
    <p class="me-rise">${next && next.left ? `<span>Через ${next.left} ${lessonsWord(next.left)}: ${esc(next.title)}${next.pay ? ` · <span class="me-nb">${esc(next.pay)}</span>` : ''}</span>` : ''}</p></section>`;
}
function homeHtml(S) {
  const c = S.c, { scene, track } = doHtml(S);
  return `<div class="me-home">
      <h1 class="sr">${esc(c.student.goal || 'Ради чего вы учитесь?')}</h1>
      ${fxHtml()}
      <section class="me-sky">
        <div class="me-act"><p class="me-hi">${hello()}, ${esc(c.student.firstName || c.student.name)}.</p>${scene}</div>${track}
        <div class="me-goalside">
          <button type="button" class="me-pic" data-kind="${esc(kind)}" data-goal-edit title="${esc(c.student.goal ? 'Моя цель: ' + c.student.goal : 'Выбрать цель')}"><span class="me-scene" id="scene">${houseSvg(S.mine, { from: S.seen })}</span><span class="sr">Изменить цель и картинку</span></button>
          ${motionBtn()}
          ${c.student.goal ? '' : '<button type="button" class="me-pill" data-goal-edit>Выбрать цель</button>'}
        </div>
      </section>
      <div class="me-band"><div class="rt-two">${S.c.left ? '' : rank.dayTeaser(S.rank)}${rank.teaser(S.rank)}${rank.raceTeaser(S.rank)}</div>${progHtml(c)}</div>
      ${goalDlg(c.student.goal)}
    </div>`;
}

// ───────── «Путь»: вся программа курса по порядку, от первого урока к последнему; с целью ученика не связана (docs/UX.md §5б2)
// Строка пути — слева остановка на дорожке (web/me/path.js), справа подпись
// блок курса — большая остановка с табличкой в начале блока; под названием — кем можно работать после блока; у пройденного — «это вы уже умеете»
function blockHtml(b, rung) {
  const got = mineOf(b), done = got >= b.total;
  const count = done ? 'пройден' : got ? `пройдено ${got} из ${b.total} ${plural(b.total, 'урока', 'уроков', 'уроков')}` : `${b.total} ${plural(b.total, 'урок', 'урока', 'уроков')}`;
  const pay = rung ? (done ? `${rung.title} · это вы уже умеете` : `После блока: ${rung.title} · ${rung.pay || rung.note}`) : '';
  // блок — как глава: картинка цели ученика такой, какой она станет к концу блока (stageEnd с сервера), под ней номер и название. Без плашек и рамок (docs/UX.md §5е2)
  return `<div class="me-blk"><div class="me-blk-pic">${houseSvg(b.stageEnd)}</div><span class="me-cap">Блок\u00a0${b.n} · ${count}</span><h3>${esc(b.title)}</h3></div>${pay ? `<p class="me-rung">${esc(pay)}</p>` : ''}`;
}
// у каждого урока справа — явная кнопка «Открыть урок»: открыть можно любой урок программы (docs/UX.md §5ж2)
const openBtn = (id, name) => `<a class="me-open" aria-label="Открыть урок ${esc(name)}" href="#/lesson/${esc(id)}">Открыть урок</a>`;
// урок, пройденный группой до прихода ученика (before), — «До вас», во время заморозки (away) «Без вас»: не его, без зелёного знака
const plainRow = (l) => `<div class="me-st me-pl${l.done && !l.before ? '' : ' ahead'}">${stop(l.done && !l.before ? 'lesson' : 'soon', { id: l.id })}<span class="me-cap">${esc(l.name)}</span><h3>${esc(l.title)}</h3>${l.before ? `<span class="me-state">${foreignText(l)}</span>` : l.done ? '<span class="me-state fine">Пройден</span>' : ''}${openBtn(l.id, l.name)}</div>`;

// под путём — оговорка о заработке: откуда цифры и что это не обещание; ступени после курса (с опытом работы) — здесь же, одной строкой
function payNote(inc) {
  const far = inc.rungs.filter((r) => !r.block).map((r) => `${esc(r.when.replace(/^после курса,\s*/, ''))}, <span class="me-nb">${esc(r.pay || r.note)}</span>`); // сумма не рвётся между строк
  return `У блока написано, кем вы сможете работать после него.${far.length ? ' После курса, с опытом: ' + far.join('; ') + '.' : ''} Ориентир: ${esc(inc.source)}, ${esc(inc.asOf)}. Это не обещание: доход зависит от ваших работ и собеседований.`;
}

// Урок — остановка пути: название, дата и словами, что осталось. На остановке лежат кирпичи — несделанные шаги урока (урок, тест, домашнее
// задание): сделали шаг — кирпич ушёл в дом; всё сделано — зелёный знак. По нажатию — шаги с действиями, всегда в одном порядке, и материалы.
// calm — сдавать сейчас не зовём (pausedText): ни кирпичей, ни «осталось», ни «Сдать»
function lessonHtml(l, calm) {
  const hw = l.homework, s = l.steps, passed = l.testResult?.passed, hwLeft = hw && hw.done < hw.total;
  const left = s ? [l.test && !s.test ? 'тест' : '', s.joint === 0 ? 'самостоятельное' : '', s.hw !== null && s.hw < 1 ? 'домашнее задание' : ''].filter(Boolean) : [];
  const state = l.live ? 'идёт сейчас' : !s ? '' : [s.lesson ? '' : 'пропущен', left.length ? (calm ? '' : 'осталось: ' + left.join(', ')) : s.lesson ? 'всё сделано' : ''].filter(Boolean).join(' · ');
  const n = calm ? 0 : leftOf(l);
  const link = (href, text, cls = '', blank = true) => `<a class="action secondary${cls}" href="${esc(href)}"${blank ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
  const row = (k, v, acts) => `<dt>${k}</dt><dd>${v}${acts ? `<div class="me-acts">${acts}</div>` : ''}</dd>`;
  const hwState = !hw ? '' : !hwLeft ? '<span class="sm-pill good">сдано</span>' : hw.done ? `<span class="sm-pill mid">сдано шагов ${hw.done} из ${hw.total}</span>` : '<span class="muted">не сдавали</span>';
  const sig = (l.signals || []).filter((x) => x.text !== 'всё хорошо'); // вывод «всё хорошо» про сам урок спорил с «не сдано» строкой выше (02.01)
  const { homework: _, ...inClass } = l.practice || {}; // домашнее задание — своей строкой, в «Практике на уроке» его нет
  const materials = l.recording.map((u, i) => link(u, 'Запись урока' + (l.recording.length > 1 ? ', часть ' + (i + 1) : ''))).join('')
    + (l.repeat ? link(l.repeat, l.live ? 'Подключиться к уроку' : 'Повторить урок', '', false) : '') + (l.cheat ? link(l.cheat, 'Шпаргалка') : '');
  return `<details class="me-st me-l${l.live ? ' me-live' : ''}" data-lesson="${esc(l.lessonId)}" data-left="${n}"><summary>${stop(l.live ? 'next' : 'lesson', { left: n, plain: !s, id: l.lessonId })}<span class="me-cap">${esc(l.name)}${l.date ? ' · ' + esc(day(l.date)) : ''}</span>
      <h3>${esc(l.title || l.name)}</h3>${state ? `<span class="me-state ${l.live ? 'live' : n ? 'left' : calm && leftOf(l) ? '' : 'fine'}">${esc(cap(state))}</span>` : ''}${openBtn(l.lessonId, l.name)}</summary>
    <div class="me-l-body"><dl class="me-grid">
      ${row('Урок', attCell(l.att, l.live))}
      ${l.test ? row('Тест', testCell(l.testResult), link(l.test, passed ? 'Пройти ещё раз' : l.testResult ? 'Пересдать тест' : 'Пройти тест', passed || calm ? '' : ' todo', false)) : ''}
      ${l.work ? workRows(l, row, calm) : hw && !l.live /* урок идёт: домашнее ещё закрыто */ ? row('Домашнее задание', hwState, link(hw.task, 'Открыть задание') + (calm ? '' : `<button type="button" class="action secondary${hwLeft ? ' todo' : ''}" data-hw="${esc(l.lessonId)}">${hwLeft ? 'Сдать' : 'Сдать ещё раз'}</button>`)) : ''}
      ${row('Материалы', '', materials)}
      ${l.polls && (l.polls.scored || l.polls.none) ? row('Вопросы на уроке', pollCell(l.polls)) : ''}
      ${l.self?.count ? row('«Сам»', selfCell(l.self)) : ''}
      ${Object.keys(inClass).length ? row('Практика на уроке', practiceCell(inClass)) : ''}
    </dl>
    ${sig.length ? `<div class="me-sig">${signalsCell(sig)}</div>` : ''}
    </div>
  </details>`;
}

// работы урока в кабинете (22.12): самостоятельное, домашнее, оценка за урок — строками на остановке пути
const partWord = (p, locked) => (p.free && !p.sent ? `<span class="muted">${FREE}</span>` : locked ? '<span class="muted">откроется после теста на все верные ответы</span>' : !p.sent ? '<span class="muted">не сдано</span>'
  : p.pending ? `<span class="sm-pill mid">на проверке</span>${p.grade !== null ? ` <small>прежняя оценка ${p.grade}</small>` : ''}` : `<span class="sm-pill ${p.grade >= 4 ? 'good' : p.grade === 3 ? 'mid' : 'bad'}">оценка ${p.grade}</span>${p.late ? ' <small>сдано позже срока</small>' : ''}`);
function workRows(l, row, calm) {
  const w = l.work, go = (sent, part = '') => `<button type="button" class="action secondary${sent || calm ? '' : ' todo'}" data-hw="${esc(l.lessonId)}" data-part="${part}">${sent || calm ? 'Открыть' : 'Сдать'}</button>`;
  const g = w.grade;
  return (w.joint ? row('Самостоятельное', partWord(w.joint), go(w.joint.sent, 'joint')) : '')
    + (w.homework ? row('Домашнее задание', partWord(w.homework, w.homework.locked) + (!calm && !w.homework.sent && w.homework.deadline ? ` <small>${esc(untilText(w.homework.deadline))}</small>` : ''), go(w.homework.locked || w.homework.sent)) : '')
    + (g && (g.mark !== null || !calm) ? row('Оценка за урок', g.mark !== null ? `<b class="me-mark-n">${g.mark}</b>${g.state === 'debt' && !calm ? ' <small>несданное за неделю считается двойкой</small>' : ''}` : `<span class="muted">${g.state === 'wait' ? 'работы на проверке' : 'появится, когда всё будет сдано'}</span>`) : '');
}

const SOON = 3; // на виду: столько последних прошедших уроков и столько ближайших будущих; остальные — по нажатию
function pathHtml(S) {
  const c = S.c, mine = Object.fromEntries(c.lessons.map((l) => [l.lessonId, l]));
  const cur = c.blocks.find((b) => b.done < b.total);
  // «вы здесь»: следующий урок по расписанию; расписания нет — первый непройденный урок идущего блока
  const nowId = c.next ? c.next.lessonId : cur ? cur.lessons.find((l) => !l.done)?.id : null;
  const nowRow = `<div class="me-st me-now">${stop('next', { id: c.next?.lessonId })}${nextInner(c)}</div>`;
  const items = []; // по порядку программы: { block, type: 'past' | 'now' | 'soon', html, open }
  for (const b of c.blocks) for (const l of b.lessons) {
    if (l.id === nowId) items.push({ block: b, type: 'now', html: nowRow, open: true });
    if (S.live && l.id === nowId) continue; // урок идёт: он уже стоит сценой, второй раз строкой не нужен
    if (mine[l.id] && !notMine(c, mine[l.id])) items.push({ block: b, type: mine[l.id].live ? 'now' : 'past', open: true, html: lessonHtml(mine[l.id], !!c.left) });
    else if (l.id !== nowId || !c.next) items.push({ block: b, type: l.done ? 'past' : 'soon', html: plainRow(l) });
  }
  // остановки стоят волной, как тропа на карте: сдвиг вправо 0 · ½ · 1 · ½ (--dx), подпись идёт сразу за своей остановкой
  items.forEach((x, i) => { const k = [0, 23, 46, 23][i % 4]; if (k) x.html = x.html.replace('class="me-st', `style="--dx:calc(${k} * var(--u))" class="me-st`); });
  const at = items.findIndex((x) => x.type === 'now'), edge = at < 0 ? items.length : at;
  items.filter((x) => x.type === 'past').forEach((x) => { x.open = true; }); // пройденные уроки видны все: свёрнуты только уроки впереди
  items.slice(edge).filter((x) => x.type === 'soon').slice(0, SOON).forEach((x) => { x.open = true; });
  const fold = (rows, type, some) => `<details class="me-all"><summary class="me-more">${type === 'soon' ? 'Показать следующие уроки' : 'Показать пройденные уроки'}: ${some ? 'ещё ' : ''}${rows.length}</summary>${rows.join('')}</details>`;
  const html = c.blocks.map((b) => {
    const rows = items.filter((x) => x.block === b), some = rows.some((x) => x.open && x.type !== 'now');
    let out = '', run = [];
    const flush = () => { if (run.length) out += fold(run.map((x) => x.html), run[0].type, some); run = []; };
    for (const x of rows) { if (x.open) { flush(); out += x.html; } else { if (run.length && run[0].type !== x.type) flush(); run.push(x); } }
    flush();
    return `<section class="me-bsec${mineOf(b) >= b.total ? ' done' : b === cur ? ' cur' : b.done ? '' : ' ahead'}">${blockHtml(b, c.income.rungs.find((r) => r.block === b.id))}${out}</section>`;
  }).join('');
  // небо то же, что на главной; путь одной колонкой по центру
  return `<section class="me-way">${fxHtml()}
      <h1 class="sr">Путь курса</h1>
      <div class="me-pathcol"><h2 class="sr">Мои уроки</h2><div class="me-sc">${html}
        <div class="me-foot">${c.left ? '' : '<p class="me-hint">Пропустили урок: сдайте его тест, и урок засчитается.</p>'}
          <p class="me-hint">${payNote(c.income)}</p></div></div></div></section>`;
}

// ───────── страница урока (docs/UX.md §5ж2): запись в своём плеере, презентация, практика на автопроверку — совместная, самостоятельная, домашняя
const ytId = (u) => (String(u).match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/) || [])[1] || '';
const YT_ICON = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path class="play" d="M6 4v12l10-6z"/><path class="pause" d="M6 4h3v12H6zM11 4h3v12h-3z"/></svg>';
// тема задания лежит в шапке его главного файла (первая строка между линейками «═══»). Остальное в шапке про работу в редакторе
// («Код пишете сами, под каждым шагом», «npm install»): на странице урока оно ничего не объясняло (02.01)
const headFile = (hw) => (hw?.mode === 'git' ? 'TASK.md' : titleFile(hw?.files)); // у Git сервер списка файлов не даёт
const titleFile = (files = []) => files.find((f) => /TASK\.ts$/.test(f)) || files.find((f) => /(^|\/)(index\.html|script\.js|main\.[jt]s|App\.tsx|app\.ts)$/.test(f));
function headOf(text) {
  const lines = text.split('\n').slice(0, 40).map((x) => x.replace(/^\s*(\/\/|<!--|\/\*|\*)?\s?/, '').trim());
  const t = (lines[lines.findIndex((x) => /^[═=]{6,}/.test(x)) + 1] || '').split(' · ').pop().replace(/^ТЗ:\s*/, '');
  return lines.some((x) => /^[═=]{6,}/.test(x)) ? cap(t) : '';
}
// названия шагов в заданиях набраны заглавными («НАЗВАНИЕ КАФЕ»): русские буквы — строчными, латиница (HTML, DOM) как есть,
// кроме английских слов, которые в коде пишут строчными: «Ошибка в async-маршруте» (02.01)
const CODE_WORDS = /\b(ASYNC|RETURN|UNKNOWN|THUNK|MIDDLEWARE|GUARD|PIPE|INTERCEPTOR|EXCEPTION|FILTER|REQUEST|PULL|MAIN|SLUG|EMAIL|FLEX|IMPORTANT|CARD|VIEWPORT|HEAD|BODY|LI|LOG|SELECT)\b/g;
const soft = (t) => String(t).replace(CODE_WORDS, (w, _, i) => (i ? w.toLowerCase() : w)).replace(/[А-ЯЁ]/g, (ch, i, s) => (i && s[i - 1] !== '«' ? ch.toLowerCase() : ch));
// сколько сдано по практике: «Сделано шагов 2 из 6» или «Сдано»; ничего не сдано — видно на дорожке
function stateChip(a, total) {
  const done = Math.min(a?.done || 0, total);
  return !done ? '' : `<span class="me-state ${done >= total ? 'fine' : 'left'}">${done >= total ? 'Сдано' : `Сделано шагов ${done} из ${total}`}</span>`;
}
const zipName = (id, part) => `${id.replace('/', '-')}-${part}.zip`; // как у домашнего: через неделю по имени видно, от какого урока архив
// Как сделать и сдать (02.01, docs/UX.md §5з80; Кирилл: «сам через редактор мог сделать дз и сдать любым ему удобным способом»): два равных
// пути рядом. Из редактора принимаем что удобно: папку, файлы или архив, кнопкой или перетаскиванием. Git, React, Node и Nest в браузере
// не сделать: остаётся один путь. У Git проверяют скрытую папку .git, отдельными файлами её не отправить: только архив (02.01)
const inBrowser = (t) => !!t && ['markup', 'js'].includes(t.mode);
const isGit = (t) => t?.mode === 'git'; // t: задание с сервера (mode)
const way = (pic, title, text, acts, drop = '') => `<div class="me-way1"${drop}>${stop('lesson', { id: pic, plain: true })}<div><b>${title}</b><span>${text}</span></div><div class="me-acts">${acts}</div></div>`;
function waysHtml(id, part, t, files) {
  const web = inBrowser(t), git = isGit(t), pick = (text, attr) => `<label class="action secondary me-file">${text}<input type="file" class="sr" data-send="${part}" ${attr}></label>`;
  return `<div class="me-ways">${web ? way('start/01', 'В браузере', 'Код, страница и проверка на одном экране. Ставить ничего не нужно.', `<a class="action" data-main href="/practice/?l=${esc(id)}&p=${part}&me=1" target="_blank" rel="noopener">Делать в браузере</a>`) : ''}
    ${way('start/02', web ? 'В своём редакторе' : 'В редакторе на компьютере', git ? 'Скачайте файлы и сделайте шаги. Потом сожмите в архив .zip всю папку: вместе с ней уйдёт скрытая папка .git, по ней и проверяют.' : 'Скачайте файлы, сделайте шаги в VS Code или другом редакторе и верните работу сюда: папкой, файлами или архивом.',
    `<a class="action${web ? ' secondary' : ''}"${web ? '' : ' data-main'} href="${files}" download="${zipName(id, part)}">Скачать файлы</a>${git ? pick('Сдать архив .zip', 'accept=".zip,application/zip"') : pick('Сдать файлы', 'multiple') + pick('Сдать папку', 'webkitdirectory')}`, ' data-drop')}</div>
    <div class="me-hw-res" aria-live="polite"></div>`;
}
function lessonPageHtml(S) {
  const c = S.c, id = lessonId(), l = c.lessons.find((x) => x.lessonId === id), info = infoOf(c, id), foreign = (l ? notMine(c, l) : info?.before ? foreignText(info) : '').toLowerCase();
  const back = '<a class="me-link me-back" href="#/path">← Путь</a>';
  if (!info && !l) return `<section class="me-lp">${back}<h1 class="me-h1">Урок</h1><p class="me-hint">Такого урока в программе нет.</p></section>`;
  const vids = l ? l.recording.map(ytId).filter(Boolean) : [];
  // презентация и тест с кодом группы: у урока на платформе — из его данных, у пройденного до неё — из программы группы (cabinet.js)
  // урок идёт: та же кнопка, что на «Сегодня», а тест ещё впереди (02.01)
  const on = c.next?.live && c.next.lessonId === id, intro = id.startsWith('start/'), t = lessonTrack(id).t;
  const pres = on ? c.next.path : l?.repeat || info?.path || null;
  const mark = t?.step === 'missed' ? ` data-missed="${esc(t.missed)}"` : t?.seen ? ` data-seen="${esc(t.seen)}"` : ''; // открыл презентацию пропущенного урока: дальше тест
  // Есть запись: до нажатия — заставка, YouTube подключается, когда ученик начал смотреть; кнопки свои. Записи нет — одна строка, почему
  const player = vids.length ? `<div class="me-yt" id="yt" data-ids="${vids.join(',')}"><div class="me-yt-view"><button type="button" class="me-yt-poster" data-play style="background-image:url(https://i.ytimg.com/vi/${vids[0]}/hqdefault.jpg)" aria-label="Смотреть запись урока"><span class="me-yt-big">${YT_ICON}</span></button></div>
      <div class="me-yt-bar" hidden><button type="button" data-yt="toggle" aria-label="Пауза">${YT_ICON}</button><input type="range" data-yt="seek" min="0" max="1000" value="0" aria-label="Перемотка записи"><span class="me-yt-time">0:00 / 0:00</span>
        <button type="button" data-yt="rate" aria-label="Скорость">1×</button><button type="button" data-yt="full" aria-label="Во весь экран"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>
      ${vids.length > 1 ? `<div class="me-yt-parts">${vids.map((_, i) => `<button type="button" class="me-link" data-yt-part="${i}"${i ? '' : ' aria-current="true"'}>Часть ${i + 1}</button>`).join('')}</div>` : ''}`
    : `<p class="me-lp-novid">${on ? 'Запись появится здесь после урока.' : l?.date && !l.noRecording ? 'Записи урока пока нет: она появится здесь, когда преподаватель её добавит.' : l || info?.done ? 'У этого урока записи нет.' : 'Запись появится здесь после урока в вашей группе.'}</p>`;
  return `<section class="me-lp">${back}
    <header class="me-lp-head">${stop(l || info.done ? 'lesson' : 'soon', { id, plain: true })}<div><span class="me-cap">${esc((l || info).name)} · ${on ? 'урок идёт' : [l?.date ? esc(day(l.date)) : '', foreign].filter(Boolean).join(' · ') || (l || info.done ? 'пройден' : 'ещё впереди')}</span><h1 class="me-h1">${esc(l ? l.title || l.name : info.title)}</h1></div></header>
    <div class="me-lp-now"></div>
    ${gradeLine(c, l)}
    <section class="me-lp-step" data-for="lesson"><h2 class="sr">Урок</h2>${player}
      <div class="me-acts me-lp-acts">${pres ? `<a class="action${on || !vids.length ? '' : ' secondary'}"${on || !vids.length ? ' data-main' : ''}${mark} href="${esc(pres)}">${on ? 'Подключиться к уроку' : 'Открыть презентацию'}</a>` : '<p class="me-lp-soon">Презентация откроется после урока в вашей группе</p>'}${intro ? (on || l || info.done) && !c.left ? `<a class="action secondary" href="#/train/${esc(id)}">Тест и практика в тренажёре</a>` : '' /* у вводного занятия теста и шпаргалки на сайте нет (program.js isIntro): они в тренажёре */ : `<a class="action secondary" href="/view/?l=${esc(id)}&p=summary&me=1" target="_blank" rel="noopener">Шпаргалка</a>`}<span id="lpProject"></span></div></section>
    <section class="me-card me-job" id="lpTest" data-for="test"></section>
    <section class="me-card me-job" id="lpParts" data-for="joint solo" aria-label="Задания с урока">${waiting('Загружаю задание…', true)}</section>
    <section class="me-card me-job" id="lpHw" data-for="homework" aria-label="Домашнее задание">${waiting('Загружаю задание…', true)}</section>
    <div class="me-lp-do" id="lpNext" hidden></div></section>`;
}
// оценка за урок (server/services/grades.js): тест по первой попытке, самостоятельное и домашнее задание (вес 2)
function gradeLine(c, l) {
  const g = l?.work?.grade, calm = c.left || l && notMine(c, l);
  const text = !g ? '' : g.mark !== null ? `Оценка за урок: <b class="me-mark-n">${g.mark}</b>${g.state === 'debt' && !calm ? '. Несданное за неделю считается двойкой: сдайте, и оценка станет выше' : ''}${l.work.test?.best > l.work.test?.first ? '. Тест идёт в неё по первой попытке' : ''}`
    : !calm && g.state === 'wait' ? 'Оценка за урок появится, когда преподаватель проверит работы' : ''; // что ещё сдать, показывает дорожка
  const all = [text, pausedText(c)].filter(Boolean).join('. ');
  return `<p class="me-lp-grade"${all ? '' : ' hidden' /* место для оценки: появится после сдачи */}>${all}</p>`;
}
// интерфейс YouTube подключается один раз, по первому «смотреть»; не загрузился — у ролика остаются кнопки самого YouTube
let ytApi = null, ytTimer = 0;
const loadYt = () => ytApi || (ytApi = new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = no; document.head.append(s); setTimeout(no, 6000); }));
function bindLesson() {
  const id = lessonId(), hwBox = document.getElementById('lpHw'), partsBox = document.getElementById('lpParts');
  // что задано (архивы лежат рядом с уроком, шаги знает сервер, тему — шапка стартового файла) и что ученик уже сдал (02.12:
  // сдать можно любой урок, и пройденный до платформы). Каждая практика урока в одном месте: что сделать, как сдать, что сдано
  if (hwBox) { if (at.id !== id || from !== 'lesson') at = { id, k: wantStep() }; showStep(at.k); loadJobs(id, hwBox, partsBox); }
  const box = document.getElementById('yt');
  if (!box) return;
  const ids = box.dataset.ids.split(','), view = box.querySelector('.me-yt-view'), bar = box.querySelector('.me-yt-bar'), seek = bar.querySelector('[data-yt="seek"]'), toggle = bar.querySelector('[data-yt="toggle"]');
  let player = null, video = 0, rate = 1;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const src = (id, controls) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&controls=${controls}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  const tick = () => {
    if (!player?.getDuration) return;
    const d = player.getDuration() || 0, t = player.getCurrentTime() || 0, playing = player.getPlayerState() === 1;
    if (!seek.matches(':active')) seek.value = d ? Math.round(t / d * 1000) : 0;
    bar.querySelector('.me-yt-time').textContent = `${fmt(t)} / ${fmt(d)}`;
    toggle.classList.toggle('on', playing); toggle.setAttribute('aria-label', playing ? 'Пауза' : 'Смотреть');
  };
  const start = (i) => {
    video = i; clearInterval(ytTimer); player = null;
    const f = document.createElement('iframe');
    // YouTube не показывает ролик, если не знает, с какого сайта его открыли (ошибка 153). Странице кабинета запрещено сообщать свой адрес
    // (в нём бывает личный ключ), поэтому рамке плеера разрешено передать только сам сайт, без пути и ключа
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = src(ids[i], 0); f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = 'Запись урока';
    view.replaceChildren(f); bar.hidden = false;
    loadYt().then(() => { player = new window.YT.Player(f, { events: { onReady: () => { player.setPlaybackRate(rate); ytTimer = setInterval(tick, 500); } } }); })
      .catch(() => { f.src = src(ids[i], 1); bar.hidden = true; });
  };
  box.onclick = (e) => {
    if (e.target.closest('[data-play]')) { markSeen(lessonId()); start(video); return; }
    const b = e.target.closest('button[data-yt]');
    if (!b) return;
    if (b.dataset.yt === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen?.(); return; }
    if (!player?.getPlayerState) return;
    if (b.dataset.yt === 'toggle') { if (player.getPlayerState() === 1) player.pauseVideo(); else player.playVideo(); }
    if (b.dataset.yt === 'rate') { const r = [1, 1.25, 1.5, 2]; rate = r[(r.indexOf(rate) + 1) % r.length]; player.setPlaybackRate(rate); b.textContent = String(rate).replace('.', ',') + '×'; }
  };
  seek.oninput = () => { if (player?.getDuration) player.seekTo(player.getDuration() * seek.value / 1000, true); };
  app.querySelectorAll('[data-yt-part]').forEach((b) => { b.onclick = () => { app.querySelectorAll('[data-yt-part]').forEach((x) => x.removeAttribute('aria-current')); b.setAttribute('aria-current', 'true'); start(Number(b.dataset.ytPart)); }; });
}
// Ученик вернулся в окно: вчерашнее «Завтра в 19:00», сданное с ноутбука и ответ на вопрос стояли старыми до перезагрузки (02.01).
// Тот же вопрос при переходе между разделами: открытая с утра страница звала на отменённую пару. Страница урока остаётся на месте (запись, прокрутка, набранный вопрос), меняются только карточки заданий
// Раздел не загрузился: «Обновить», а вернулась связь или ученик, и сам (02.01)
function retry() {
  if (!S || !app.querySelector('[data-again-load]')) return;
  const hw = document.getElementById('lpHw');
  if (hw) { loadJobs(lessonId(), hw, document.getElementById('lpParts')); return; }
  learn.moved(); typing.moved(); from = null; render();
}
addEventListener('online', retry);
async function back() {
  if (!document.hidden) retry();
  const hw = document.getElementById('lpHw'), parts = document.getElementById('lpParts');
  if (document.hidden || !S) return;
  reseen();
  const old = Date.now() - loadedAt > 30_000;
  if (!hw) return old ? load(true) : undefined;
  // страница урока: карточки сверяем при каждом возвращении (сдал в практике, прошёл тест, ответили на вопрос), раньше только при первом (02.01).
  // Возврат приходит двумя событиями сразу; пока файл отправляется, карточки ждут его ответа
  const id = lessonId(), skip = Date.now() - jobsAt < 1000 || !!parts.parentNode.querySelector('.me-file input:disabled');
  if (!skip) jobsAt = Date.now();
  if (old) { await load('data'); if (hw.isConnected) askSeen(id); }
  if (skip || !hw.isConnected) return;
  if (await loadJobs(id, hw, parts, null, true) && !old) { await load('data'); if (lessonId() === id) askSeen(id); } // сданное в практике уходит из «Заданий» и «Пути» (27.12)
}
document.addEventListener('visibilitychange', back); addEventListener('focus', back);
// оценка работы и что с ней сейчас. Меток «Не сдано» и «Оценка 3» рядом с названием нет: первое видно на дорожке, второе ниже цифрой (§5з80)
const againHtml = (p) => (p.current ? '<p class="me-job-note">Исправили? Сдайте работу целиком ещё раз: новая сдача заменяет прежнюю.</p>' : '');
function markHtml(p) {
  const m = p?.mark;
  const wait = p?.current?.status === 'sent' ? `<p class="me-job-note">Отправлено ${esc(day(p.current.at))}. Оценка появится здесь.</p>` : '';
  if (!m) return wait;
  const who = m.byRole === 'auto' ? `Автопроверка: сделано шагов ${m.auto?.done ?? 0} из ${m.auto?.total ?? 0}` : `${esc(m.by || 'Преподаватель')}, ${esc(day(m.gradedAt))}`;
  const late = m.late ? ` · сдано позже срока${m.shift < 0 ? ', на балл ниже' : m.shift > 0 ? ', прежняя оценка осталась' : ''}` : ''; // shift: work.js
  const notes = notesOfAuto(m.auto);
  const note = m.comment ? esc(m.comment) : m.byRole === 'auto' ? (m.auto?.first ? `Следующий шаг: ${esc(soft(m.auto.first))}` : m.auto?.done < m.auto?.total ? 'Код не запускается: исправьте ошибку' : notes.length ? 'Все шаги сделаны, но в коде есть ошибка' : 'Все шаги выполнены') : 'Без комментария';
  return `<div class="me-mark" data-g="${m.grade}"><b>${m.grade}</b><div><p>${note}</p><span>${who}${late}</span></div></div>${p.current?.id === m.id && m.auto && (m.grade < 5 || notes.length) ? fixHtml(m.auto) : ''}${wait}`;
}
// ответ автопроверки (27.12, Кирилл: «оценка и проверка будут автоматическими полностью»): что исправить первым и что в этом шаге
// не совпало. Решения нет. Исправил — сдаёт снова, оценка обновляется сразу. Общая заметка про типы сюда не идёт: первой строкой должно стоять, что исправить
const notesOfAuto = (a) => (a?.notes || []).filter((n) => !n.startsWith('Типы здесь не проверяются'));
function fixHtml(a) {
  const f = a.fix, notes = notesOfAuto(a).map((n) => `<p>${esc(n)}</p>`).join('');
  if (!f && !notes) return '';
  const code = (list) => list.map((x) => `<code>${esc(x)}</code>`).join(' ');
  return `<div class="me-fix">${notes}${f ? `<p><b>Исправьте сначала шаг ${f.n}: ${esc(soft(f.title))}</b></p>${f.what ? `<p>${codeInText(cap(f.what))}</p>` : ''}
    ${f.labels.length ? `<p>Не совпало: ${esc(f.labels.join(', '))}</p>` : ''}${f.expected.length ? `<p>Должно быть: ${code(f.expected)}</p>` : ''}${f.mine.length ? `<p>У вас: ${code(f.mine)}</p>` : f.expected.length ? '<p>У вас: этого вывода нет</p>' : ''}` : ''}</div>`;
}
// Вопрос к заданию (27.12, Кирилл: «что бы предлагалось задать вопрос, который вместе с заданием пришел бы саппорту»; docs/UX.md §5з74).
// Черновик переживает перерисовку страницы
const askDraft = {};
// код в ответе цветной, ссылка нажимается (02.01)
const replyText = (t) => String(t).split(/(https?:\/\/[^\s<>«»"]*[^\s<>«»".,;:!?)])/).map((x, i) => (i % 2 ? `<a class="me-link" href="${esc(x)}" target="_blank" rel="noopener noreferrer">${esc(x)}</a>` : codeInText(x))).join('');
const askListHtml = (list) => (list.length ? `<ul class="me-rv-list">${list.map((x) => `<li><p>${esc(x.text)}</p>${x.reply ? `<div class="me-rv-reply${x.reply.seen ? '' : ' is-new'}"><span class="me-label">Ответ${x.reply.by ? ', ' + esc(x.reply.by) : ''}</span><p>${replyText(x.reply.text)}</p></div>` : '<p class="me-hint">Ответа пока нет. Он придёт сюда и в уведомления.</p>'}</li>`).join('')}</ul>` : '');
const askHtml = (id, part, p) => `<div class="me-ask">${askListHtml(p.questions || [])}${LOOK ? '' : `<details class="me-help"${askDraft[id + part] ? ' open' : ''}><summary>Не получается? Задайте вопрос</summary><form novalidate><label class="sr" for="ask-${part}">Ваш вопрос</label>
    <textarea class="input" id="ask-${part}" rows="2" maxlength="1000" placeholder="Что вы сделали и что не выходит">${esc(askDraft[id + part] || '')}</textarea>
    <p class="me-hint" aria-live="polite">${p.current ? 'Саппорт увидит вопрос вместе с вашей работой.' : 'Сначала сдайте работу, даже недоделанную: саппорт увидит ваш код.'}</p><button class="action secondary">Задать вопрос</button></form></details>`}</div>`;
function bindAsk(box, id, part) {
  const f = box.querySelector('.me-ask form');
  if (!f) return;
  const t = f.querySelector('textarea'), msg = f.querySelector('.me-hint'), b = f.querySelector('button');
  t.oninput = () => { askDraft[id + part] = t.value; };
  f.onsubmit = async (e) => {
    e.preventDefault(); e.stopPropagation(); // общий обработчик форм кабинета (отзыв, причина пропуска) не для этой
    if (!t.value.trim()) { msg.textContent = 'Напишите, что не получается'; t.focus(); return; }
    const back = waitOn(b, 'Отправляю…');
    try {
      const r = await post(`/ask/${id}/${part}`, { text: t.value }), x = await r.json().catch(() => ({}));
      if (!r.ok) { msg.textContent = x.error || 'Не получилось отправить: попробуйте ещё раз'; return; }
      delete askDraft[id + part]; t.value = '';
      box.querySelector('.me-ask .me-rv-list')?.remove();
      f.parentNode.insertAdjacentHTML('beforebegin', askListHtml(x.questions));
      msg.textContent = 'Вопрос отправлен.';
    } catch { msg.textContent = 'Нет связи: попробуйте ещё раз'; } finally { back(); }
  };
}
const MAX_SEND = 3 * 1024 * 1024, TOO_BIG = 'Файлы больше 3 МБ: уберите лишнее (видео, большие картинки) и отправьте снова';
// Ученик выбрал файлы или папку или бросил их на «В своём редакторе»: собираем архив и отдаём его send. Пока работа идёт на сервер, вторую не выбрать
function bindPick(box, git, send) {
  const res = box.querySelector('.me-hw-res'), inputs = box.querySelectorAll('input[data-send]'), drop = box.querySelector('[data-drop]');
  const lock = (on) => inputs.forEach((x) => { x.disabled = on; });
  const go = async (get) => {
    if (inputs[0].disabled) return;
    lock(true); res.textContent = 'Отправляю…';
    try {
      const zip = await zipOfPicked(await get(), { git });
      if (!zip) { res.textContent = 'Здесь нет файлов задания: выберите папку, в которой вы делали шаги.'; return; }
      if (zip.size > MAX_SEND) { res.textContent = TOO_BIG; return; }
      await send(zip, res);
    } catch { res.textContent = 'Нет связи: попробуйте ещё раз'; } finally { inputs.forEach((x) => { x.value = ''; }); lock(false); } // тот же исправленный архив можно выбрать снова
  };
  inputs.forEach((x) => { x.onchange = () => { if (x.files.length) go(() => [...x.files]); }; });
  if (!drop || !inputs.length) return;
  const over = (on) => drop.classList.toggle('over', on);
  drop.ondragover = (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); over(true); } };
  drop.ondragleave = (e) => { if (!drop.contains(e.relatedTarget)) over(false); };
  drop.ondrop = (e) => { e.preventDefault(); over(false); const files = filesOfDrop(e.dataTransfer, { git }); go(() => files); };
}
let flash = null; // сообщение после отправки: страница перерисовывается, а слова остаются у своей карточки
function bindSend(box, id, part, t) {
  const was = box.querySelector('.me-hw-res');
  if (!was) return;
  if (flash?.part === part && flash.id === id) { was.textContent = flash.text; flash = null; (box.querySelector('.me-mark') || was).scrollIntoView({ block: 'start', behavior: smooth() }); }
  bindPick(box, isGit(t), async (zip, res) => {
    const r = await postZip(`/work/${id}/${part}`, zip, res, 'Проверяю…');
    const x = await r.json().catch(() => ({}));
    if (!r.ok) { res.textContent = x.error || 'Не получилось отправить: попробуйте ещё раз'; return; }
    // пока работа шла, ученик открыл другой урок: его карточки не трогаем, обновляем только данные (02.01)
    if (!res.isConnected && lessonId() !== id) { load(route() === 'lesson' ? 'data' : true); return; }
    const cur = x[part]?.current;
    flash = { id, part, text: x.same ? 'Эта же работа уже отправлена.' : cur?.status === 'graded' ? `Принято. Автопроверка: сделано шагов ${cur.auto?.done ?? 0} из ${cur.auto?.total ?? 0}, оценка ${cur.grade}.` : 'Работа отправлена. Оценка появится здесь.' };
    // меняются карточки заданий, а страница стоит: раньше она рисовалась заново, прыгала в самый верх, и ни «Принято», ни оценки,
    // ни что исправить ученик не видел, а запись урока начиналась сначала (02.01)
    load('data');
    await loadJobs(id, document.getElementById('lpHw'), document.getElementById('lpParts'), x).catch(() => { /* ниже: слова на месте */ });
    if (flash) { res.textContent = flash.text; flash = null; } // карточки не обновились, а работа уже принята
  });
}
// чего автопроверка не видит и чем это проверить у себя: у Node и Nest своя команда запускает сервер (check.ts есть в задании), «npm run check» смотрит только типы (02.01)
const typesNote = (id, t) => (t?.mode === 'static' ? `<p class="me-job-note">Автопроверка читает код, но не запускает его: перед сдачей запустите у себя «npm run check${t.files?.some((f) => /(^|\/)check\.ts$/.test(f)) ? ':api' : ''}».</p>`
  : t && id.startsWith('ts/') ? '<p class="me-job-note">Типы автопроверка не смотрит: на компьютере запустите «npm run check», должно быть 0 ошибок.</p>' : '');
// given: работы урока, пришедшие ответом на сдачу. quiet: ученик вернулся на страницу; карточки рисуются, только если что-то поменялось. Вернёт true, если нарисовал
let jobsN = 0, jobsAt = 0; // номер последнего запроса (ответ старого не нужен) и когда ученик вернулся в последний раз
function loadJobs(id, hwBox, partsBox, given, quiet) {
  const n = ++jobsN;
  return Promise.all([fetch('/api/practice/' + id, { signal: AbortSignal.timeout?.(35_000) }).then((r) => r.json()), get(api + '/practice/' + id).catch(() => ({ parts: {} })), given || get(api + '/work/' + id).catch(() => null),
    fetch(`/${id}/project/project.json`, { signal: AbortSignal.timeout?.(8_000) /* проект не главное: завис он, а ждали все задания (02.01) */ }).then((r) => (r.ok ? r.json() : null)).catch(() => null)]).then(async ([{ parts = {} }, mine, w, project]) => {
    if (!hwBox.isConnected || n !== jobsN) return; // ученик уже ушёл со страницы или спросил снова
    const now = JSON.stringify([w, mine, project, !!S.c.left]);
    if (quiet && hwBox.drawn && (!w || hwBox.drawn === now)) return;
    const put = quiet ? keepWork(hwBox.parentNode) : null;
    hwBox.drawn = w ? now : '';
    const got = mine.parts || {}, hw = parts.homework, test = hwBox.dataset.test;
    have[id] = { joint: !!w?.joint, homework: !!(w?.homework || hw), solo: !!parts.solo };
    const fail = '<p class="me-job-text">Не получилось загрузить задание. ' + AGAIN + '</p>';
    // самостоятельное (с урока, в классе) и дополнительное (по желанию): каждое в своём шаге дорожки (docs/UX.md §5з80)
    const joint = w?.joint, solo = parts.solo, left = !!S.c.left, file = (part) => `/${esc(id)}/materials/${part}.zip`;
    const jointHtml = joint ? `<div class="me-part" data-part="joint" data-for="joint"><h2>Самостоятельное задание</h2>
        ${!left && !joint.current && freeOf(S.c.lessons.find((x) => x.lessonId === id)?.work) ? '<p class="me-job-text">В первую неделю по желанию: можно не сдавать.</p>' : ''}${left ? '' : typesNote(id, parts.joint)}${markHtml(joint)}
        ${left ? `<div class="me-acts"><a class="action secondary" href="${file('joint')}" download="${zipName(id, 'joint')}">Скачать файлы</a></div>` + askListHtml(joint.questions || []) : againHtml(joint) + waysHtml(id, 'joint', parts.joint, file('joint')) + askHtml(id, 'joint', joint)}</div>` : '';
    const soloHtml = solo ? `<div class="me-part" data-part="solo" data-for="solo"><div class="me-part-head"><h2>Дополнительное задание</h2>${stateChip(got.solo, solo.steps.filter((s) => s.checked).length)}</div><p class="me-job-text">По желанию: на оценку не влияет, очки идут в рейтинг.</p>${left ? `<div class="me-acts"><a class="action secondary" href="${file('solo')}" download="${zipName(id, 'solo')}">Скачать файлы</a></div>` : waysHtml(id, 'solo', solo, file('solo'))}</div>` : '';
    partsBox.innerHTML = jointHtml + soloHtml || fail;
    const j = partsBox.querySelector('[data-part="joint"]'), so = partsBox.querySelector('[data-part="solo"]');
    if (j) { bindSend(j, id, 'joint', parts.joint); bindAsk(j, id, 'joint'); }
    if (so && !left) bindSolo(so, id, solo);
    // проект урока (01.01, SPEC.md §7.40): не успел собрать в классе или хочет скачать ещё раз. Он часть урока, поэтому стоит рядом с презентацией
    const pr = document.getElementById('lpProject');
    if (pr) pr.innerHTML = project ? `<a class="action secondary" href="/project/?l=${esc(id)}" target="_blank" rel="noopener" title="Напечатайте по шагам и скачайте себе">Проект урока: ${esc(project.title)}</a>` : '';
    // срок (27.12) стоит на дорожке под «Домашним», здесь только чем грозит опоздание; сдано и исправлять нечего — не напоминаем
    const due = w?.homework?.deadline, free = S.c.lessons.find((x) => x.lessonId === id)?.work?.homework?.free; // ознакомительная неделя
    const dueHtml = free && !w?.homework?.current && !left ? '<p class="me-due">Домашнее задание первой недели по желанию: можно не сдавать.</p>' : !due || left || (w.homework.current && (w.homework.current.status === 'sent' || w.homework.mark.grade > 3)) ? '' : `<p class="me-due${due > Date.now() ? '' : ' past'}">${due > Date.now() ? 'Сдадите позже срока: оценка на балл ниже.' : 'Срок прошёл, но сдать можно: оценка будет на балл ниже.'}</p>`;
    if (!w) hwBox.innerHTML = '<h2>Домашнее задание</h2>' + fail;
    else if (!w.homework) hwBox.innerHTML = '<h2>Домашнее задание</h2><p class="me-job-text">У этого урока нет домашнего задания.</p>';
    else if (w.homework.locked && left) hwBox.innerHTML = `<h2>Домашнее задание</h2><p class="me-job-text">${pausedText(S.c)}</p>`;
    // 22.12 (Кирилл: «Пока ученик не ответит на всё правильно, что бы не мог дойти до дз»): задание закрыто и на сервере
    else if (w.homework.locked) hwBox.innerHTML = `<h2>Домашнее задание</h2><p class="me-job-text">${testUrl(id) ? 'Откроется, когда ответите верно на все вопросы теста.' : 'Откроется после урока в вашей группе.'}</p>${free ? dueHtml : ''}`;
    else {
      const url = (f) => `${api}/homework/${id}/${f.split('/').map(encodeURIComponent).join('/')}`;
      let title = '';
      try { if (headFile(hw)) title = headOf(await (await fetch(url(headFile(hw)), { signal: AbortSignal.timeout?.(8_000) })).text()); } catch { /* без шапки останутся шаги */ }
      if (!hwBox.isConnected) return;
      // сделанные шаги: по сданной работе; ещё не сдавал — по проверке в браузере
      const sent = w.homework.current?.auto?.steps;
      const ok = new Set(sent ? sent.filter((x) => x.state === 'ok').map((x) => x.n) : got.homework?.okSteps || []);
      hwBox.innerHTML = `<div class="me-job-head"><h2>Домашнее задание${title ? `: <span class="me-job-title">${esc(title[0].toLowerCase() + title.slice(1))}</span>` : ''}</h2></div>${markHtml(w.homework)}
        ${hw ? `<ol class="me-job-steps">${hw.steps.map((x, i) => `<li${ok.has(x.n ?? i + 1) ? ' class="ok"' : ''}>${esc(soft(x.title))}${ok.has(x.n ?? i + 1) ? '<span class="sr"> (сделано)</span>' : sent?.some((s) => s.n === x.n && s.state === 'skip') ? ' <span class="me-job-note">(сверьте сами)</span>' : ''}</li>`).join('')}</ol>` : ''}
        ${left ? `<div class="me-acts"><a class="action secondary" href="${url('homework.zip')}" download>Скачать файлы</a></div>` + askListHtml(w.homework.questions || []) : typesNote(id, hw) + againHtml(w.homework) + waysHtml(id, 'homework', hw, url('homework.zip')) + dueHtml + askHtml(id, 'homework', w.homework)}`;
      bindSend(hwBox, id, 'homework', hw); bindAsk(hwBox, id, 'homework');
    }
    showStep(at.k);
    put?.();
    askSeen(id);
    toWant(); // пришли из «Заданий» по «Сдать» или из уведомления по «Читать»
    return true;
  }).catch((e) => { if (given) throw e; if (hwBox.isConnected && n === jobsN && !(quiet && hwBox.drawn)) hwBox.innerHTML = partsBox.innerHTML = '<p class="me-job-text">Не получилось загрузить задание. ' + AGAIN + '</p>'; });
}

// 02.01 (docs/UX.md §5з79): «Сейчас» одно дело с яркой кнопкой, остальное под «Потом», по порядку
const tasksList = ([first, ...rest]) => (rest.length ? `<h2 class="me-h3">Сейчас</h2><ul class="me-tasks">${taskLi(first, true)}</ul><h2 class="me-h3">Потом</h2><ul class="me-tasks">${rest.map((t) => taskLi(t)).join('')}</ul>` : `<ul class="me-tasks">${taskLi(first, true)}</ul>`);
// ───────── «Задания»: все несделанные шаги по всем урокам, свежие первыми; первый — следующий шаг, его кнопка яркая
function tasksHtml(S) {
  return `${headHtml('p/tasks', 'Задания')}<section class="me-card me-todo">${S.c.left ? `<p class="me-hint">${pausedText(S.c)}</p>` : S.tasks.length
    ? `<p class="me-hint">${S.c.lessons.some((l) => freeOf(l.work)) && S.c.lessons.every((l) => !l.work || freeOf(l.work)) ? 'В первую неделю они по желанию, двойки за них нет.' : 'Несданное за неделю считается двойкой: сдайте, и оценка станет выше.'}${S.mine < S.c.house.of ? ' Каждый шаг достраивает картинку вашей цели.' : ''}</p>${tasksList(S.tasks)}`
    : S.c.lessons.some((l) => l.live && (l.test || l.work || l.homework)) ? '<p class="me-hint">Идёт урок: тест и домашнее задание откроются после него.</p>'
    : S.c.lessons.some((l) => l.test || l.work || l.homework) ? '<p class="me-done">Все шаги сделаны</p><p class="me-hint">Новые появятся после следующего урока.</p>'
      : '<p class="me-hint">Заданий пока нет. Они появятся после первого урока, у которого есть тест и домашнее задание.</p>'}</section>`;
}

// «Оценки» (22.12, SPEC.md §7.35; Кирилл: «если всё сдал, то молодец и оценка за модуль. Что бы рекомендации были»): оценка блока
// курса по урокам и что сделать дальше, по порядку: сдать долги, исправить слабые работы, повторить темы с ошибками
function gradesHtml(c) {
  const g = c.grades;
  if (!g || (!g.modules.length && !g.recommend.length)) return '';
  const mod = (m) => `<li class="me-mod"><div><b>${esc(m.title)}</b><span>${m.allDone ? 'Всё сдано. Молодец!' : m.due ? `сдано уроков ${m.done} из ${m.due}` : 'оценка по сданным урокам'}</span></div>${m.mark !== null ? `<b class="me-mark-n" data-g="${m.mark}">${m.mark}</b>` : '<span class="muted">пока нет</span>'}</li>`;
  const rec = (r) => `<li>${r.lessonId ? `<a href="#/lesson/${esc(r.lessonId)}">${esc(r.text)}</a>` : esc(r.text)}</li>`;
  return `<section class="me-card me-grades"><h2>Оценки</h2>
    ${g.modules.length ? `<ul class="me-mods">${g.modules.map(mod).join('')}</ul><p class="me-hint">Оценка урока: тест (по первой попытке), самостоятельное и домашнее задание, у домашнего вес двойной. Несданное за неделю считается двойкой. Оценка блока: средняя по урокам.</p>` : ''}
    ${g.recommend.length ? `<h3 class="me-h3">Что сделать дальше</h3><ol class="me-recs">${g.recommend.map(rec).join('')}</ol>` : ''}</section>`;
}

// Менеджер MetaLabs для учеников (21.12, Кирилл: «если какие проблемы, чтобы менеджеру писали, а не учителю»; номер — его слова)
const MANAGER_WA = '996990311113';
const waOf = (c) => `https://wa.me/${MANAGER_WA}?text=${encodeURIComponent(`Здравствуйте! Я ${c.student.name}, группа ${c.student.group}. `)}`;
// «Оплата» в «Профиле» (25.12, Кирилл: «студент видит, когда платить и сколько осталось»): взносы из напоминаний CRM, сумма крупно,
// под ней срок и сколько дней осталось. Сведений нет (CRM не прислала) — карточки нет; блокировку показывает вход (enter.js)
const daysTo = (due, now = Date.now()) => Math.round((Date.parse(due + 'T00:00:00+06:00') - Date.parse(new Date(now + 6 * 3_600_000).toISOString().slice(0, 10) + 'T00:00:00+06:00')) / 86_400_000);
const som = (r) => Number(r.amount).toLocaleString('ru-RU') + ' сом';
const payWhen = (r) => { const d = daysTo(r.due), on = new Date(r.due + 'T12:00:00+06:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  return d < 0 ? `срок был ${on}: прошло ${-d} ${plural(-d, 'день', 'дня', 'дней')}` : d === 0 ? `до ${on}: сегодня последний день` : `до ${on}: осталось ${d} ${plural(d, 'день', 'дня', 'дней')}`; };
const payNext = (c) => [...(c.payment?.reminders || [])].sort((a, b) => (a.due < b.due ? -1 : 1))[0];
function payHtml(c) {
  const rs = c.payment?.reminders || [];
  if (!rs.length) return '';
  return `<section class="me-card"><h2>Оплата</h2><div class="me-kpis me-pay">${rs.map((r) => `<div class="me-kpi"><b>${som(r)}</b><span>${esc(r.title)}, ${payWhen(r)}</span></div>`).join('')}</div>
    <p class="me-hint">Уже оплатили: это напоминание можно не учитывать, оно пришло раньше. Нужна отсрочка или что-то не так: <a class="me-link" href="${waOf(c)}" target="_blank" rel="noopener">напишите менеджеру</a>.</p></section>`;
}

// Отзыв о курсе (26.12, Кирилл: «что бы ученики оставлять могли… и им в платформе приходил ответ»; docs/UX.md §5з73):
// оценка звёздами и текст; ниже свои отзывы, под каждым ответ менеджера. Отзыв видит менеджер школы, учитель его не правит
const starLine = (n) => `<span class="me-stars-v" role="img" aria-label="оценка ${n} из 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
let rvDraft = { rating: 0, text: '' }; // набранный отзыв переживает переход в другой раздел, как вопрос к заданию (askDraft)
function reviewsHtml(c) {
  const mine = c.reviews || [];
  return `<section class="me-card me-rv"><h2>Отзыв о курсе</h2>
    <form id="rvForm" class="me-ex" novalidate><fieldset class="me-stars"><legend class="me-label">Оценка</legend>${[1, 2, 3, 4, 5].map((n) => `<input type="radio" name="rating" value="${n}" id="rv${n}" class="sr"${n === rvDraft.rating ? ' checked' : ''}><label for="rv${n}" title="${n} из 5"><span aria-hidden="true">★</span><span class="sr">${n} из 5</span></label>`).join('')}</fieldset>
      <label class="me-label" for="rvText">Что нравится, что мешает учиться</label><textarea class="input" id="rvText" name="text" rows="3" maxlength="1000">${esc(rvDraft.text)}</textarea>
      <p class="me-hint" aria-live="polite">Отзыв прочитает менеджер школы. Ответ придёт сюда и в уведомления.</p><button class="action secondary">Отправить отзыв</button></form>
    ${mine.length ? `<ul class="me-rv-list">${mine.map((x) => `<li><div class="me-line">${starLine(x.rating)}<span class="me-hint">${esc(day(x.at))}</span></div><p>${esc(x.text)}</p>${x.reply ? `<div class="me-rv-reply${x.reply.seen ? '' : ' is-new'}"><span class="me-label">Ответ школы${x.reply.by ? ', ' + esc(x.reply.by) : ''}</span><p>${esc(x.reply.text)}</p></div>` : '<p class="me-hint">Ответа пока нет.</p>'}</li>`).join('')}</ul>` : ''}</section>`;
}

// ───────── «Профиль»: кто, где учится и как идут дела (только свои, без сравнения с другими)
function profileHtml(S) {
  const c = S.c, p = c.progress;
  const sched = (c.student.schedule || []).map((x) => ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'][x.d] + ' ' + x.t).join(', ');
  const repeatOf = (x) => c.lessons.find((l) => l.name === x.lesson)?.repeat; // «Что повторить» ведёт на урок, а не просто сообщает
  return `${headHtml('p/profile', esc(c.student.name), esc(c.student.group))}<section class="me-card me-prof"><div><span>Моя цель</span><b>${esc(c.student.goal || 'не выбрана')} <button type="button" class="me-link" data-goal-edit>Изменить</button></b></div><div><span>Формат</span><b>${{ online: 'онлайн', hybrid: 'гибрид: то в классе, то онлайн' }[c.student.mode] || 'очно'}</b></div>${sched ? `<div><span>Расписание</span><b>${esc(sched)}</b></div>` : ''}</section>
    <section class="me-card"><h2>Мой прогресс</h2>
      <div class="me-kpis">
        <div class="me-kpi"><b>${p.attendance !== null ? p.attendance + '%' : '—'}</b><span>посещаемость</span></div>
        <div class="me-kpi"><b>${p.lessons ? `${p.passed} из ${p.lessons}` : '—'}</b><span>тестов с результатом от ${p.passPercent}%</span></div>
        ${c.gitsim && c.gitsim.length ? `<div class="me-kpi"><b>${c.gitsim.filter((x) => x.completed).length} из 4</b><span>заданий тренажёра Git: ${c.gitsim.map((x) => 'Git #' + Number(x.mission.slice(-2)) + ' ' + x.done + '/' + x.total).join(', ')}</span></div>` : ''}
        ${c.typing && c.typing.length ? `<div class="me-kpi"><b>${c.typing.at(-1).cpm}</b><span>знаков в минуту: скорость печати${c.typing.length > 1 ? `, на первом уроке ${c.typing[0].cpm}` : ''}</span></div>` : ''}
      </div>
      <p class="me-hint">Группа прошла ${c.house.lessonsDone} из ${c.house.lessonsTotal} ${plural(c.house.lessonsTotal, 'урока', 'уроков', 'уроков')} курса.${c.streak > 1 ? ` Вы заходите в кабинет ${daysOf(c.streak)}. Один пропущенный день счёт не обнуляет.` : ''}</p>
      ${c.grades?.recommend?.length ? '' : p.repeat.length ? `<div><p class="me-hint" style="margin-bottom:6px">Что повторить</p><div class="me-rep">${p.repeat.map((x) => (repeatOf(x) ? `<a href="${esc(repeatOf(x))}">${esc(x.title)} · ${esc(x.lesson)}</a>` : `<span>${esc(x.title)} · ${esc(x.lesson)}</span>`)).join('')}</div></div>` : ''}
    </section>
    ${gradesHtml(c)}
    ${payHtml(c)}
    ${reviewsHtml(c)}
    <section class="me-card"><h2>Если что-то мешает учиться</h2><p class="me-hint">Вопрос по оплате, расписанию или учёбе: пишите менеджеру, он ответит и, если нужно, передаст преподавателю.</p><p><a class="me-link" href="${waOf(c)}" target="_blank" rel="noopener">Написать менеджеру в WhatsApp</a></p></section>
    <section class="me-card">${ls.get('mlp_acc') /* с аккаунтом вход по логину и паролю: про пересылку ссылки ученику говорить нечего (22.12) */ ? '' : '<p class="me-note">Вы вошли по личной ссылке: по ней видно ваши уроки и результаты. Не пересылайте её другим.</p>'}<div id="meOutSlot"></div></section>
    <p class="me-by">${creditLine()}</p>
    ${goalDlg(c.student.goal)}`;
}


const io = { get: (path) => get(api + path), post, look: LOOK, again: (text) => (/^(Нет связи|Сервер)/.test(text) ? ' ' + AGAIN : ''), render: () => { if (S) render(); } };
// ответ сервера пришёл, когда ученик уже в другом разделе: чужую страницу он не перерисовывает (25.12: поздний ответ тренажёра стирал набор в «Печати кода»)
const only = (mine) => ({ ...io, render: () => { if (S && mine(hashPath())) render(); } });
// вводные занятия, пока после них не было обычного урока: их тест и практика в тренажёре, начатое можно продолжить оттуда (02.01)
const intros = () => { const c = S?.c, all = c && !c.left ? c.blocks.flatMap((b) => b.lessons).filter((x) => x.done || c.next?.live && c.next.lessonId === x.id).map((x) => x.id) : []; return all.every((id) => id.startsWith('start/')) ? all : []; };
learn.init({ ...only((h) => /^(train|skills)/.test(h) && h !== 'train/typing'), intros }); typing.init(only((h) => h === 'train/typing'));
rank.init({ ...only((h) => h === 'rating'), data: () => S?.rank, set: (r) => { if (S) S.rank = r; } });
let tick = 0;     // таймер: с начала урока проверять, идёт ли он
let S = null;       // данные кабинета и то, что из них посчитано один раз
let want = location.hash === '#homework' ? '#lpHw' : ''; // (из теста и практики: /me/lesson/js/14#homework) место на следующей странице, к которому её прокрутить: карточка задания («Сдать» в «Заданиях»), ответ («Читать» в уведомлениях)
const wantStep = () => (/data-part="(\w+)"/.exec(want) || [])[1] || (want === '#lpHw' ? 'homework' : ''); // шаг страницы урока, за которым пришли
function toWant() {
  const el = want && document.querySelector(want);
  if (!el) return;
  const box = el.closest('[data-for]');
  if (box?.hidden || el.closest('[hidden]')) showStep((el.closest('.me-part') || box).dataset.for.split(' ')[0]); // ответ на вопрос лежит в закрытом шаге
  const step = want === '#lpHw' || want.startsWith('#lpParts'); want = '';
  if (!step) el.scrollIntoView({ block: 'start', behavior: smooth() }); // шаг и так первый под дорожкой: страница не прыгает
}
// прочитано, когда ответ показался на экране, а не когда открылась страница: он бывает на два экрана ниже (02.01)
function whenSeen(sel, done) {
  const el = document.querySelector(sel);
  if (el) new IntersectionObserver((list, o) => { if (list.some((x) => x.isIntersecting)) { o.disconnect(); done(); } }).observe(el);
}
// ответ на вопрос показался на экране: в колокольчике их больше нет (отметка «новый» видна, пока он на странице)
function askSeen(id) { if (!LOOK && S?.c.answers?.some((x) => x.lessonId === id)) whenSeen('.me-ask .is-new', () => post('/ask-seen/' + id, {}).then((x) => { if (x.ok) { S.c.answers = S.c.answers.filter((a) => a.lessonId !== id); bar(); } }, () => {})); }
const warn = (el, text) => { el.dataset.was ??= el.textContent; el.textContent = text; el.classList.add('bad'); };
// меню и колокольчик без перерисовки страницы: после сдачи число у «Заданий» оставалось прежним (02.01)
const bar = () => { if (!notesOn()) app.querySelector('.me-bar').outerHTML = barHtml(S); };
// место на «Пути»: что раскрыто и где стояла страница. Вернулся из урока или теста: то же место, а не снова «вы здесь» (02.01)
const PATH_KEY = 'mlp_path';
let pathAt = null;
try { if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') pathAt = JSON.parse(sessionStorage.getItem(PATH_KEY)); } catch { /* приватный режим: откроется на «вы здесь» */ }
const folds = () => [...app.querySelectorAll('.me-way details')].map((d, i) => [d.dataset.lesson || 'all' + i, d]);
function keepPath() {
  if (app.dataset.view !== 'path') return;
  pathAt = { y: scrollY, open: folds().filter(([, d]) => d.open).map(([k]) => k) };
  try { sessionStorage.setItem(PATH_KEY, JSON.stringify(pathAt)); } catch { /* приватный режим */ }
}
addEventListener('pagehide', keepPath);
const outBox = () => document.getElementById('meOut');

// «Выйти на этом устройстве» (enter.js) живёт в «Профиле»: перед перерисовкой возвращаем его на место, чтобы он не пропал вместе со страницей
const parkOut = () => { if (outBox() && app.contains(outBox())) app.after(outBox()); };
// Перерисовка сотрёт то, что ученик делает: открыто окно цели или уведомления, пишет причину, идёт отправка файлов, тренажёр или печать
function busy(live) {
  const why = document.querySelector('#exForm [name="reason"]');
  if ([...document.querySelectorAll('#rvText, .me-ask textarea')].some((x) => x.value.trim())) return true; // пишет отзыв или вопрос
  return notesOn() || !!document.querySelector('dialog[open], .me-file input:disabled') || route() === 'train'
    || !!why && (why === document.activeElement || !live && !!why.value.trim()); // урок начался: кнопка «Подключиться» важнее брошенной причины
}
let kept = false; // кабинет запомнен на этом устройстве (браузер без памяти: ключ только в адресе)
let asked = 0, loadedAt = 0, drawn = ''; // номер последнего запроса кабинета (ответ старого не нужен); данные, по которым нарисована страница
// quiet: опрос раз в полминуты; 'data' — только обновить данные, открытую страницу не перерисовывать (прокрутка и видео на месте). Вернёт false, если сервер не ответил, а открытый кабинет остался как был
async function load(quiet = false) {
  const n = ++asked, from = hashPath();
  loadedAt = Date.now();
  if (!key) { app.innerHTML = top() + '<section class="me-card"><h1 class="me-h1">Мой кабинет</h1><p>Откройте личную ссылку из WhatsApp: её присылает школа. Дальше кабинет будет открываться на этом устройстве сам.</p></section>'; return; }
  let c;
  try { c = await get(api + '/cabinet' + (LOOK ? '?look=1' : '')); } catch (e) {
    if (n !== asked) return;
    if (S && (!e.status || e.status >= 500)) return false; // пропала связь: открытый кабинет не заменяем ошибкой
    parkOut(); app.classList.remove('me-in'); app.innerHTML = top() + `<div class="callout red" role="alert">${esc(e.message)}</div>${!e.status || e.status >= 500 ? '<button type="button" class="action secondary" onclick="location.reload()">Обновить</button>' : ''}`; return;
  }
  if (n !== asked) return;
  // Личная ссылка другого ученика: прежний забыт целиком, иначе урок и тест считали этот компьютер его (02.01). Только после ответа:
  // ссылка, которая больше не действует, никого не меняет (enter.js, dead)
  if (fromUrl && !S && !LOOK && ls.get('mlp_me') !== key) { forgetStudent(); ls.set('mlp_me', key); }
  kept = !LOOK && ls.get('mlp_me') === key;
  if (kept && !S) post('/device', { device: device() }).catch(() => { /* тогда урок спросит номер и пароль, как раньше */ });
  const raw = JSON.stringify(c);
  document.title = c.student.name + ' · MetaLabs';
  if (!LOOK) ls.set('mlp_who', c.student.who || ''); // имя черновиков практики (web/practice/practice.js)
  if (!LOOK) toApp({ type: 'me', k: key }); // приложение заводит по этому ключу свой вход: уведомления и напоминания
  if (c.left && !c.left.answered && !later) { parkOut(); return exitPage(c); }
  kind = c.student.goalKind || 'house';
  const mine = c.house.stage;
  // стройка проигрывается с этапа, который ученик видел в прошлый раз (в первый раз — с пустого участка)
  const seenKey = 'mlp_house_' + key.slice(0, 8), seen = LOOK ? 0 : Math.min(mine, Number(ls.get(seenKey)) || 0);
  if (!LOOK) ls.set(seenKey, mine);
  // один следующий шаг: урок идёт → войти; иначе первое несделанное. Остальное — «Что ещё сделать» и раздел «Задания»
  const live = c.next?.live;
  if (live) c.lessons.forEach((l) => { if (l.lessonId === c.next.lessonId) { l.live = true; l.repeat = c.next.path; } }); // урок идёт — его тест и домашнее задание ещё впереди
  const tasks = tasksOf(c);
  const [duels, rating] = await Promise.all([LOOK ? [] : get(api + '/battles/incoming').catch(() => []), get(api + '/rating').catch(() => null)]); // вызовы на батл — в колокольчик; рейтинг группы — на «Сегодня»
  if (n !== asked) return;
  const now = raw + JSON.stringify(duels) + JSON.stringify(rating) + new Date().toDateString(), away = !!S && from !== hashPath();
  if (quiet && now === drawn) return; // нового нет: страница, фокус и набранное остаются
  S = { c, live, tasks, mine, seen, duels, rank: rating || S?.rank };
  if (quiet === 'data') { bar(); const g = app.querySelector('.me-lp-grade'); if (g) { g.outerHTML = gradeLine(c, c.lessons.find((l) => l.lessonId === lessonId())); showStep(at.k); } return; }
  if ((quiet || away) && busy(live)) return; // свежие данные покажет следующий опрос или переход
  drawn = now;
  keepPath(); render();
}

// Ученик ушёл из группы (29.11): кабинет сначала спрашивает, почему. Ответ видит преподаватель в карточке ученика.
// «Не сейчас» — обычный кабинет до перезагрузки страницы: вопрос не держит ученика взаперти
let later = false;
function exitPage(c) {
  app.classList.remove('me-in');
  app.innerHTML = top(c.student.name) + `<form class="me-card me-exit" id="exitForm" novalidate>
    <h1 class="me-h1">Почему вы перестали учиться?</h1>
    <p>Вы больше не в группе ${esc(c.student.group)}. Расскажите честно, что помешало: это прочитает школа и поможет нам стать лучше.</p>
    <div class="lv-list">${LEAVE_SELF.map((k) => `<label class="check-row"><input type="radio" name="reason" value="${k}"><span>${esc(k === 'hard' ? 'Сложно, не успевал(а)' : k === 'quality' ? 'Не устроило обучение' : LEAVE[k])}</span></label>`).join('')}</div>
    <label class="field" style="margin-top:14px"><span>Что нам стоило сделать иначе?</span><textarea class="input" name="note" rows="3" maxlength="500"></textarea></label>
    <p class="me-exit-msg" aria-live="polite"></p>
    <button class="action">Отправить</button> <button type="button" class="me-link" id="exitLater">Не сейчас</button>
  </form>`;
  const f = document.getElementById('exitForm'), msg = f.querySelector('[aria-live]');
  document.getElementById('exitLater').onclick = () => { later = true; load(); };
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!f.reason.value) { msg.textContent = 'Выберите причину'; return; }
    if (f.reason.value === 'other' && !f.note.value.trim()) { msg.textContent = 'Напишите причину в поле ниже'; f.note.focus(); return; }
    const back = waitOn(f.querySelector('button:not([type])'), 'Секунду…');
    const res = await post('/exit', { reason: f.reason.value, note: f.note.value }).catch(() => null);
    const x = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) { back(); msg.textContent = x.error || 'Нет связи: попробуйте ещё раз'; return; }
    f.innerHTML = '<h1 class="me-h1">Спасибо!</h1><p>Ответ получен. Если захотите вернуться, напишите в школу.</p><button type="button" class="action secondary" id="exitOpen">Открыть кабинет</button>';
    document.getElementById('exitOpen').onclick = () => { later = true; load(); };
  };
}

let tapAt = 0;   // когда нажали кнопку, которая открывает: двойное касание не закрывает открытое
let from = null; // раздел, который был на экране до перерисовки
// раздел рисуется из уже полученных данных: переход по меню не ходит на сервер
function render() {
  const c = S.c, r = route(), out = outBox();
  if (out && app.contains(out)) app.after(out);
  app.classList.add('me-in');
  app.dataset.view = r || 'home';
  app.innerHTML = `${LOOK ? `<div class="me-look" role="status"><b>Просмотр кабинета ученика</b><span>${esc(c.student.name)} видит у себя то же самое. Нажатия здесь не сохраняются, и этот телефон ученика не запоминает.</span></div>` : ''}
    ${barHtml(S)}<div class="me-page">${r && r !== 'path' ? fxHtml() : ''}${segHtml(r)}${r === 'path' ? pathHtml(S) : r === 'lesson' ? lessonPageHtml(S) : r === 'train' ? (hashPath() === 'train/typing' ? typing.html() : learn.trainHtml(S.duels)) : r === 'skills' ? learn.skillsHtml() : r === 'rating' ? rank.html() : r === 'tasks' ? tasksHtml(S) : r === 'profile' ? profileHtml(S) : homeHtml(S)}</div>`;
  const slot = document.getElementById('meOutSlot');
  if (out && slot) slot.append(out);
  clearInterval(ytTimer);
  if (r === 'lesson') bindLesson();
  if (r === 'train' && hashPath() === 'train/typing') typing.bind(app); // «Печать кода» (web/me/typing.js)
  else if (r === 'train' || r === 'skills') learn.bind(app, r); // тренажёр и навыки: данные движка-конструктора (web/me/learn.js)
  if (r === 'rating' && from !== 'rating') rank.open(); // свежие очки: ученик мог прийти из тренажёра
  from = r;
  if (r === '') S.seen = S.mine; // вернулись на главную из другого раздела — стройка заново не проигрывается
  if (r === 'path') { // «Путь» открывается на «вы здесь» (идёт урок: на нём), при возврате из урока там, где ученик был
    if (pathAt) { folds().forEach(([k, d]) => { d.open = pathAt.open.includes(k); }); scrollTo(0, pathAt.y); } else app.querySelector('.me-now, .me-live')?.scrollIntoView({ block: 'center' });
  } else if (r !== 'lesson') pathAt = null;
  // ответ на отзыв показался на экране — прочитан: в колокольчике их больше нет (отметка «новый» у ответа видна, пока он на странице)
  if (r === 'profile' && !LOOK && newReplies(c).length) whenSeen('.me-rv .is-new', () => post('/reviews/seen', {}).then((x) => { if (x.ok) { S.c.reviews.forEach((v) => { if (v.reply) v.reply.seen = true; }); bar(); } }, () => {}));
  app.classList.toggle('me-still', still());
  // скоро урок (за 15 минут: преподаватель начинает и раньше времени) — раз в полминуты спрашиваем сервер, не начался ли он: «Подключиться к уроку» включится сама, без обновления страницы
  clearTimeout(tick); clearInterval(tick);
  if (r === '' && (c.next || c.soonAt) && !S.live) tick = setTimeout(() => { tick = setInterval(() => { if (!document.hidden) load(true); }, 30000); }, Math.max(0, (c.next?.at || c.soonAt) - 15 * 60_000 - Date.now()));
  // в окне цели: слова меняются вместе с картинкой
  app.onchange = (e) => {
    if (e.target.name !== 'kind') return;
    document.querySelector('#goalDlg [for="goal"]').textContent = goalLabel(e.target.value);
    const field = document.getElementById('goal');
    if (Object.values(GOALS).some((g) => g.wish === field.value.trim())) field.value = ''; // слова прежней картинки не остаются при новой: «Купить машину» под вершиной
    field.placeholder = goalOf(e.target.value).wish || 'Моя цель';
  };
  app.oninput = (e) => {
    const f = e.target.form, bad = f?.querySelector('.bad');
    if (bad) { bad.classList.remove('bad'); bad.textContent = bad.dataset.was; } // исправляет: просьба уходит, на её месте прежняя подсказка
    if (f?.id === 'rvForm') rvDraft = { rating: Number(f.rating.value), text: f.text.value };
  };
  app.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, send = f.querySelector('button:not([type="button"])'), msg = f.querySelector('[aria-live]');
    if (send.disabled) return;
    if (f.id === 'rvForm') return sendReview(f, send, msg);
    const back = waitOn(send, f.id === 'goalForm' ? 'Сохраняю…' : 'Секунду…'); // второй раз не нажмётся, пока идёт запрос
    try {
      // цель: слова ученика или, если поле пустое, слова выбранной картинки; у «Другой цели» своих слов нет — их надо написать
      const goal = f.id === 'goalForm' && (f.goal.value.trim() || goalOf(f.kind.value).wish);
      if (f.id === 'goalForm' && !goal) { warn(msg, 'Напишите цель своими словами'); f.goal.focus(); return; }
      const res = await (f.id === 'goalForm' ? post('/goal', { goal, kind: f.kind.value }) : post('/excuse', { reason: f.reason.value, device: device(), at: S.c.next.at }));
      const x = await res.json().catch(() => ({}));
      if (x.reason === 'moved') { // урок на экране отменили или перенесли: показать новый день, набранная причина остаётся
        const text = f.reason.value;
        await load();
        const g = document.getElementById('exForm');
        if (g) { tapAt = 0; document.querySelector('[data-excuse]').click(); g.reason.value = text; warn(g.querySelector('[aria-live]'), x.error); }
        return;
      }
      if (!res.ok) warn(msg, x.error || 'Не получилось: попробуйте ещё раз');
      else if (f.id === 'goalForm') { if (x.kind !== kind) S.seen = 0; S.c.student.goal = x.goal; S.c.student.goalKind = kind = x.kind; render(); return; } // картинку сменили — она собирается заново до своего этапа
      else { // отправлено — поле больше не нужно: остаётся подтверждение на его месте
        S.c.next.excuse = f.reason.value.trim();
        f.querySelector('.me-row').remove(); msg.textContent = 'Отправлено. Преподаватель увидит причину.';
        document.querySelector('[data-excuse]').hidden = true;
      }
    } catch { msg.textContent = 'Нет связи: попробуйте ещё раз'; } finally { back(); }
  };
  app.onclick = (e) => {
    if (e.target.closest('[data-again-load]')) return retry();
    if (r === 'train' && hashPath() === 'train/typing') { if (typing.click(e)) return; } else if ((r === 'train' || r === 'skills') && learn.click(e)) return;
    if (r === 'rating' && rank.click(e)) return;
    if (e.target.closest('[data-goal-edit]')) { tapAt = Date.now(); document.getElementById('goalDlg').outerHTML = goalDlg(S.c.student.goal); /* отменённое в прошлый раз не остаётся */ document.getElementById('goalPick').innerHTML = pickHtml(kind); document.getElementById('goalDlg').showModal(); return; } // три готовые картинки рисуются, только когда окно открывают
    // смена темы: как в кабинете преподавателя (web/app/shell.js), выбор запоминается на устройстве
    if (e.target.closest('#themeBtn')) { if (!themeTurn()) return; /* пауза между сменами темы (web/app/core.js) */ const h = document.documentElement, next = h.classList.contains('dark') ? 'light' : 'dark'; h.classList.remove('dark', 'light'); h.classList.add(next); ls.set('ml_theme', next); return; }
    const bell = e.target.closest('#bellBtn');
    if (bell && !POP) notesShow(!notesOn());
    if (bell && !LOOK) { ls.set(NEWS_KEY, newsOf(S.c).join(',')); if (!isFresh(S)) { bell.querySelector('.me-dot')?.remove(); bell.setAttribute('aria-label', 'Уведомления'); } }
    const stepBtn = e.target.closest('.me-lp [data-step]');
    if (stepBtn) { const k = stepBtn.dataset.step, far = stepBtn.closest('#lpNext'); showStep(k); const b = app.querySelector(`.me-track [data-step="${k}"]`); b?.focus({ preventScroll: !far }); if (far) app.querySelector('.me-lp-now').scrollIntoView({ block: 'nearest', behavior: smooth() }); return; }
    const note = e.target.closest('.me-notes a');
    if (note) { notesShow(false); want = note.dataset.want || ''; }
    if (e.target.closest('.me-nav a')) pathAt = null; // «Путь» из меню открывается на «вы здесь»
    const mb = e.target.closest('#motionBtn');
    if (mb) { const off = !still(); ls.set('mlp_motion', off ? 'off' : 'on'); app.classList.toggle('me-still', off); mb.setAttribute('aria-pressed', off); mb.setAttribute('aria-label', off ? 'Включить движение' : 'Остановить движение'); return; }
    if (e.target.id === 'goalDlg' && Date.now() - tapAt < 600) return; // второе касание двойного нажатия, а не нажатие мимо окна (02.01)
    if (e.target.closest('[data-goal-close]') || e.target.id === 'goalDlg') { document.getElementById('goalDlg').close(); return; } // «Закрыть» или нажатие мимо окна
    const ex = e.target.closest('[data-excuse]');
    if (ex) { if (Date.now() - tapAt < 600) return; tapAt = Date.now(); const f = document.getElementById('exForm'); f.hidden = !f.hidden; ex.setAttribute('aria-expanded', !f.hidden); if (!f.hidden) f.reason.focus(); return; }
    const b = e.target.closest('[data-hw]');
    if (b) openHw(b.dataset.hw, b.dataset.part);
  };
}

// отзыв: оценка обязательна, текст тоже; сервер проверяет то же самое. Отправлен — список своих отзывов обновился, форма пустая
async function sendReview(f, send, msg) {
  const rating = Number(f.rating.value), text = f.text.value.trim();
  if (!rating) { warn(msg, 'Поставьте оценку от 1 до 5'); f.querySelector('input[name=rating]').focus(); return; }
  if (!text) { warn(msg, 'Напишите пару слов: что нравится или что мешает'); f.text.focus(); return; }
  const back = waitOn(send, 'Отправляю…');
  try {
    const res = await post('/reviews', { rating, text }), x = await res.json().catch(() => ({}));
    if (!res.ok) { msg.textContent = x.error || 'Не получилось: попробуйте ещё раз'; return; }
    S.c.reviews = x.reviews; rvDraft = { rating: 0, text: '' }; render();
    const m = document.querySelector('#rvForm [aria-live]'); if (m) m.textContent = 'Спасибо! Отзыв отправлен менеджеру школы.';
  } catch { msg.textContent = 'Нет связи: попробуйте ещё раз'; } finally { back(); }
}

// ?k= (ключ у браузера без памяти) и ?look=1 остаются в адресе при переходах
cleanUrls(() => { if (S) { learn.moved(); typing.moved(); keepPath(); if (route() === 'path' && app.dataset.view === 'path') pathAt = null; render(); if (route() !== 'path') scrollTo(0, 0); if (route() !== 'lesson') toWant(); back(); } }, { keep: true });

// «Сдать домашнее задание»: архив → автопроверка → шаги ✓ / ○, у первого несделанного — что проверить (решения нет, docs/TZ.md 3.5а)
function openHw(lessonId, part) {
  want = part === 'joint' || part === 'solo' ? `#lpParts [data-part="${part}"]` : '#lpHw'; // страница урока прокрутится к этой карточке, когда она загрузится (loadJobs)
  if (hashPath() === 'lesson/' + lessonId) { want = ''; return showStep(part || 'homework'); } // уже на этой странице
  location.hash = '#/lesson/' + lessonId;
}
// дополнительное задание: автопроверка → шаги ✓ / ○, у первого несделанного — что проверить (решения нет, docs/TZ.md 3.5а)
function bindSolo(box, lessonId, t) {
  bindPick(box, isGit(t), async (zip, res) => {
    const r = await postZip(`/practice/${lessonId}/solo`, zip, res, 'Проверяю…');
    const x = await r.json().catch(() => ({}));
    if (!r.ok) { res.textContent = x.error || 'Не получилось проверить'; return; }
    // отзыв по делу: что получилось (шаги ✓), один следующий шаг и что в нём проверить; без похвалы «ты молодец» (docs/TZ.md 3.5а)
    const steps = (x.steps || []).filter((s) => s.state !== 'skip' || s.after); // after — шаг ждёт более раннего (React)
    res.innerHTML = `${(x.notes || []).map((n) => `<p class="me-next">${esc(n)}</p>`).join('')}<p><b>Сделано шагов: ${x.done} из ${x.total}</b></p><ul class="me-steps">${steps.map((s) => `<li class="${s.state === 'ok' ? 'ok' : 'no'}">${s.state === 'ok' ? '✓' : '○'} ${esc(s.title || '')}</li>`).join('')}</ul>${x.first ? `<p class="me-next">Следующий шаг: <b>${esc(x.first.title || '')}</b>${x.first.what ? '. Проверьте: ' + esc(x.first.what) : ''}${x.first.labels?.length ? '. Не совпало: ' + esc(x.first.labels.join(', ')) : ''}${x.first.more?.hint ? '. Подсказка: ' + esc(x.first.more.hint) : ''}</p>` : x.total && x.done >= x.total ? `<p class="me-next">Все шаги выполнены и проверены. <button type="button" class="me-link" data-reload>${esc(goalOf(kind).look)}</button></p>` : ''}`;
    if (x.done) { box.querySelector('.me-part-head .me-state')?.remove(); box.querySelector('.me-part-head').insertAdjacentHTML('beforeend', stateChip(x, x.total)); }
    load('data'); // дорожка и «Сегодня» сразу знают о новых очках (02.01)
    res.querySelector('[data-reload]')?.addEventListener('click', () => { location.hash = '#/'; load(); }); // на главную: картинка цели достраивается на глазах
  });
}
const CSS_ESC = (s) => String(s).replace(/["\\]/g, '\\$&');

// вернулся со страницы теста кнопкой «назад» — показать свежие данные: дом достраивается на глазах
addEventListener('pageshow', (e) => { if (!e.persisted) return; if (!S) return location.reload(); if (kept && ls.get('mlp_me') !== key) return location.replace('/me/'); load(); }); // здесь уже вышли или вошёл другой: страница из памяти браузера прежнего кабинета не показывает (02.01)
load();
