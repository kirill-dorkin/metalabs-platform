"use strict";
/* MetaLabs · движок презентаций курса.
   Урок описывается данными в window.LESSON (файл lesson.js рядом с index.html).
   Холст 1920×1080 масштабируется под экран. Светлая тема по умолчанию.

   Типы слайдов:
   cover · end · quiz · theory · cards · run · memory · tree · dom · page · guess · lab · bugs · practice · glossary · summary
   Свой тип: LESSON.views[имя] = (slide, state) => html */

// Доступ к уроку (сервер дописывает window.LESSON_ACCESS к файлу урока): кто открыл и в каком состоянии ссылка группы.
//   { role: 'teacher' | 'student', code, mode: 'ready' | 'live' | 'free' | 'closed' } · { denied: true } — нет доступа.
// Локальный просмотр (python -m http.server) — без него: как раньше.
const ACCESS = window.LESSON_ACCESS || null;
// ученик уже открывал этот урок по ссылке группы — ссылки без кода (например, «Открыть слайд» из теста) ведут туда же
const LINK_KEY = 'ml-link:' + location.pathname.replace(/^\/|\/$/g, '');
if (!window.LESSON || (ACCESS && ACCESS.denied)) {
  let saved = '';
  try { saved = localStorage.getItem(LINK_KEY) || ''; } catch (e) { /* без памяти */ }
  const lost = !window.LESSON && !ACCESS; // файл урока не дошёл (обрыв): ссылка ни при чём
  const down = !!(ACCESS && ACCESS.down); // база сервера не отвечает (23.12): ссылка верная, просто сейчас её не проверить
  if (!down && !lost && /^[a-z0-9]{4,12}$/.test(saved) && new URLSearchParams(location.search).get('live') !== saved) { location.replace(location.pathname + '?live=' + saved + location.hash); throw new Error('Переход по ссылке группы'); }
  if (lost) addEventListener('online', () => location.reload()); // связь вернулась: открываем сами
  const own = location.pathname.match(/^\/[a-z]+\/\d+/);
  const act = (href, text) => '<p style="margin:0 0 22px"><a href="' + href + '" style="display:inline-block;padding:12px 20px;border-radius:12px;background:var(--ml-brand,#101114);color:var(--ml-on-brand,#fff);font-weight:700;text-decoration:none">' + text + '</a></p>', again = act('', 'Обновить страницу');
  document.body.innerHTML = '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;font:500 18px/1.5 Inter,system-ui,sans-serif;text-align:center;background:#f6f6f1;color:#101114">'
    + (down ? '<div><h1 style="font-size:30px;margin:0 0 10px">Сервер временно недоступен</h1><p style="margin:0 0 18px;color:#6b6f7b">Ссылка правильная. Обновите страницу через минуту.</p>' + again
      : lost ? '<div><h1 style="font-size:30px;margin:0 0 10px">Урок не загрузился</h1><p style="margin:0 0 18px;color:#6b6f7b">Ссылка правильная. Проверьте интернет и обновите страницу.</p>' + again
      : '<div><h1 style="font-size:30px;margin:0 0 10px">Урок открывается по ссылке от преподавателя</h1><p style="margin:0 0 18px;color:#6b6f7b">Ссылку на урок присылает преподаватель — обычно она есть в материалах урока. Презентации своих уроков открываются и из кабинета.</p>' + act('/me/' + (own ? 'lesson' + own[0] : ''), 'Открыть в кабинете'))
    + '<a href="https://www.instagram.com/microstudio_official/" target="_blank" rel="noopener" style="color:#6b6f7b;font-size:13px;text-decoration:none">Разработано <b>MicroStudio</b></a></div></main>';
  throw new Error('Нет доступа к уроку');
}
const L = window.LESSON;
const TRACKS = {
  start: { name: 'Старт', short: 'СТАРТ', brand: 'start lab', file: 'index.html', lang: 'html' },
  html: { name: 'HTML&CSS', short: 'HTML', brand: 'html lab', file: 'index.html', lang: 'html' },
  git: { name: 'Git', short: 'GIT', brand: 'git lab', file: 'index.html', lang: 'html' },
  js: { name: 'JavaScript', brand: 'js lab', file: 'script.js', lang: 'js' },
  ts: { name: 'TypeScript', brand: 'ts lab', file: 'main.ts', lang: 'js' },
  react: { name: 'React', brand: 'react lab', file: 'App.tsx', lang: 'js' },
  node: { name: 'Node.js', brand: 'node lab', file: 'server.ts', lang: 'js' },
  nest: { name: 'NestJS', brand: 'nest lab', file: 'app.module.ts', lang: 'js' },
  plus: { name: 'По выбору', brand: 'plus lab', file: 'main.ts', lang: 'js' }, // уроки по выбору группы: имя темы в LESSON.tech
};
const TR = { ...(TRACKS[L.track] || TRACKS.js), ...(L.tech ? { name: L.tech, brand: L.tech.toLowerCase() + ' lab' } : {}) };
// NO — номер урока у группы для показа: у второго занятия растянутой группы свой (14), материалы и адреса — урока L.n (27.11)
const NO = L.no || L.n;
const FULL = TR.name + ' #' + NO + '. ' + L.title;
// дополнительное задание (бывшее «сами», practice: 'solo') в презентации не показывается (22.12, SPEC.md §7.35: «в презентации только
// самостоятельное задание»): оно в кабинете ученика, по желанию. Убираются только слайды solo после итогового (так у уроков курса):
// номера остальных слайдов не меняются, ссылки «слайд N» из разбора теста и трансляция не сдвигаются. В презентациях движка-конструктора
// (/kit/) дополнительное стоит внутри урока с пометкой «по желанию» и остаётся
const END_AT = L.slides.findIndex((s) => s.type === 'end');
const slides = L.slides.filter((s, i) => !(s.practice === 'solo' && END_AT >= 0 && i > END_AT));

// ───────── Рамка презентации
// Меню презентации (15.11): пункт — карточка целиком кнопка: значок, название, пояснение, клавиша.
// Название — в .mi-t (его меняет код: «Эфир · код», «Поля · 10%»), кнопка спрятана (hidden) — пункта нет.
const SV = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const ICON = {
  menu: SV('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  live: SV('<circle cx="12" cy="12" r="2"/><path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>'),
  qr: SV('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2"/>'),
  proj: SV('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M10 9l2-2 2 2M12 7v6"/>'),
  pres: SV('<rect x="2" y="5" width="13" height="10" rx="2"/><rect x="11" y="10" width="11" height="9" rx="2"/>'),
  safe: SV('<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="7" y="8" width="10" height="8" rx="1" stroke-dasharray="2 2"/>'),
  full: SV('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  grid: SV('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  notes: SV('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>'),
  theme: SV('<path d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/>'),
  cup: SV('<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M11 3v3M14 3v3"/>'),
  bolt: SV('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
};
function menuRow(id, icon, title, about, key, hidden) {
  return '<button class="hud-btn mi" id="' + id + '" type="button"' + (hidden ? ' hidden' : '') + '><span class="mi-ic">' + ICON[icon] + '</span>'
    + '<span class="mi-tx"><b class="mi-t">' + title + '</b><small>' + about + '</small></span>' + (key ? '<kbd>' + key + '</kbd>' : '') + '</button>';
}
// Подпись разработчика (01.12, Кирилл: «в меню»): одна на все места презентации — меню, под слайдом на телефоне, режим «сам».
// Значок Instagram контуром, цветом текста. Движок не подключает /app/core.js, поэтому адрес записан здесь; его сверяет tests/platform.test.js
const msCredit = (cls) => '<a class="ms-credit' + (cls ? ' ' + cls : '') + '" href="https://www.instagram.com/microstudio_official/" target="_blank" rel="noopener" title="MicroStudio в Instagram">'
  + SV('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>') + 'Разработано <b>MicroStudio</b></a>';
document.title = FULL + ' · MetaLabs';
// Верхняя панель (15.11, просьба преподавателя): урок · состояние трансляции · ученик, тема, меню — в стиле платформы.
// Не лежит на слайде: слайд уменьшается под неё (.viewport ниже панели). Во весь экран (проектор) — панели нет.
// 15.11, выбор преподавателя — «чистый слайд»: слайд на весь экран, полос нет. Управление — одна «таблетка» снизу по центру:
// появляется при движении мыши, прячется через 2 с (пока урок группы не начат — видна всегда: там «▶ Начать трансляцию»).
// Прогресс — тонкая линия по нижнему краю. Ученик — маленькая плашка в правом нижнем углу.
document.body.innerHTML = '<div class="dock" id="topbar" role="toolbar" aria-label="Управление презентацией"><div class="dk-nav" id="dkNav"></div>'
  + '<div class="dk-mid" id="tbMid"></div><div class="dk-act" id="tbRight"></div></div>'
  + '<div class="prog" id="progBar"></div><div class="me-corner" id="tbMe"></div>'
  + '<div class="viewport"><div class="deck" id="deck"><main class="stage" id="stage" aria-label="Слайды урока" aria-live="polite"></main>'
  // низ (15.11, редизайн): только навигация — ← →, номер и раздел, прогресс по всей ширине; урок и действия — в верхней панели
  + '<footer class="bar nb"><div class="nb-nav"><button class="nav-btn" id="prevBtn" type="button" aria-label="Предыдущий слайд" data-tip="Назад · ←">' + SV('<path d="M15 18l-6-6 6-6"/>') + '</button><button class="nav-btn" id="nextBtn" type="button" aria-label="Следующий слайд" data-tip="Дальше · →">' + SV('<path d="M9 18l6-6-6-6"/>') + '</button>'
  + '<span class="bar-count" id="slideCounter"></span><span class="bar-section" id="sectionTitle"></span></div>'
  + '<nav class="segments" id="segments" aria-label="Слайды урока"></nav>'
  + '<div class="nb-end"><span class="live-chip" id="liveChip" hidden></span><a class="ms-credit" href="https://www.instagram.com/microstudio_official/" target="_blank" rel="noopener">MicroStudio</a><button class="nb-break" id="breakBtn" type="button" data-tip="Перерыв · B">Перерыв</button><button class="theme-toggle" id="themeToggle" type="button" aria-label="Сменить тему"></button></div></footer>'
  // вверху — одна кнопка «Меню» (появляется при движении мыши); все действия — в меню справа, с пояснениями (15.11, просьба преподавателя:
  // ряд из 9 кнопок закрывала плашка «Начать трансляцию», и было непонятно, что делает каждая)
  + '<nav class="hud" id="hud" aria-label="Меню презентации"><button class="hud-btn hud-menu" id="menuBtn" type="button" aria-haspopup="dialog" aria-controls="menuOverlay" data-tip="Меню · M" aria-label="Меню">' + ICON.menu + '</button></nav></div></div>'
  + '<div class="overlay" id="menuOverlay" hidden><div class="overlay-shade" data-close></div><aside class="side-panel menu-panel" role="dialog" aria-modal="true" aria-label="Меню презентации">'
  + '<div class="mn-head"><div><small>Меню · ' + esc(TR.name) + ' #' + NO + '</small><h2 id="currentTitle"></h2></div><button class="close-btn" data-close type="button" aria-label="Закрыть">✕</button></div>'
  + '<div class="mn-live" id="menuLive" hidden></div>'
  + '<section class="menu-sec"><h3>Группа</h3>'
  + menuRow('liveBtn', 'live', 'Урок группы', 'Начать и закончить урок, отпустить на практику, ссылка для учеников', '', !!ACCESS && ACCESS.role === 'student')
  + menuRow('qrBtn', 'qr', 'QR для отметки в классе', 'Если Wi-Fi класса не работает. Видно только вам — не показывайте в Meet', 'Q', true)
  + menuRow('battleBtn', 'bolt', 'Батл группы', '5 вопросов по пройденному: вопрос на проекторе, ответы с телефонов, итог группы без имён', '', true)
  + menuRow('guestQrBtn', 'qr', 'QR для гостей', 'Пришли посмотреть или на пробный: подключаются с телефона, менеджер видит, кто пришёл', '', true)
  + '</section><section class="menu-sec"><h3>Проектор и экраны</h3>'
  + menuRow('projBtn', 'proj', 'На проектор', 'Слайды — на проектор во весь экран, у вас — второй экран', '', true)
  + menuRow('presBtn', 'pres', 'Второй экран', 'Только для вас: заметки, кто на уроке, ответы, вопросы', '', true)
  + menuRow('safeBtn', 'safe', 'Поля для проектора', 'Проектор обрезает края — уменьшите слайд', 'P')
  + menuRow('fullscreenBtn', 'full', 'Во весь экран', 'Без вкладок и адресной строки', 'F')
  + '</section><section class="menu-sec"><h3>Слайды</h3>'
  + menuRow('outlineBtn', 'grid', 'Все слайды', 'Перейти к любому слайду урока', 'G')
  + menuRow('notesBtn', 'notes', 'Заметки к слайду', 'Что сказать и что спросить у класса', 'N')
  + menuRow('themeBtn', 'theme', 'Светлая / тёмная тема', 'Светлая лучше видна в светлом классе', 'T')
  + '</section>'
  + '<p class="mn-foot"><kbd>M</kbd> — меню · <kbd>Esc</kbd> — закрыть · <kbd>←</kbd> <kbd>→</kbd> — слайды</p>' + msCredit('mn-credit') + '</aside></div>'
  // перерыв в любой момент урока, сколько решит учитель (26.11, Кирилл: «чтобы учитель сам мог выбирать и ставить по своему
  // усмотрению, а не через фиксированный слайд»): на весь экран большой таймер и время, когда продолжаем; урок остаётся на своём слайде
  + '<div class="break-ov" id="breakOverlay" hidden><div class="break-box" role="dialog" aria-modal="true" aria-label="Перерыв"><div class="caps">Перерыв</div>'
  + '<div class="minutes break-time" id="breakTime" role="timer">10:00</div><p class="break-back" id="breakBack"></p>'
  + '<div class="break-pick" role="group" aria-label="Сколько минут">' + [5, 10, 15].map((m) => '<button type="button" class="secondary" data-break="' + m + '">' + m + ' мин</button>').join('') + '</div>'
  + '<div class="buttons"><button type="button" class="secondary" id="breakPause">Пауза</button><button type="button" class="primary" id="breakEnd">Продолжить урок</button></div></div></div>'
  // батл группы (30.11, SPEC.md §7.28): одно окно на весь экран — у преподавателя вопрос для проектора и кнопки, у ученика варианты и свои очки
  + '<div class="cb-ov" id="cbOverlay" hidden><div class="cb-box" role="dialog" aria-modal="true" aria-label="Батл группы"><div class="cb-head"><span class="caps" id="cbCount"></span><span class="cb-info" id="cbInfo" aria-live="polite"></span></div>'
  + '<h2 class="cb-text" id="cbText"></h2><pre class="cb-code" id="cbCode" hidden></pre><div class="cb-opts" id="cbOpts"></div><p class="cb-note" id="cbNote" aria-live="polite"></p><div class="buttons" id="cbActs"></div></div></div>'
  + '<div class="overlay" id="outlineOverlay" hidden><div class="overlay-shade" data-close></div><aside class="side-panel" role="dialog" aria-modal="true" aria-label="Содержание"><div class="side-head"><div><small>' + esc(FULL) + '</small><h2>Все слайды</h2></div><button class="close-btn" data-close type="button" aria-label="Закрыть">✕</button></div><div class="outline-list" id="outlineList"></div></aside></div>'
  + '<div class="overlay" id="notesOverlay" hidden><div class="overlay-shade" data-close></div><aside class="side-panel" role="dialog" aria-modal="true" aria-label="Заметки преподавателя"><div class="side-head"><div><small>ТОЛЬКО ДЛЯ ПРЕПОДАВАТЕЛЯ</small><h2>Подсказки к слайду</h2></div><button class="close-btn" data-close type="button" aria-label="Закрыть">✕</button></div><div class="notes-content" id="notesContent"></div><div class="teacher-shortcuts"><b>Клавиши</b><p>← → — слайды · Пробел / ↓ — шаг демо · G — оглавление · N — заметки · T — тема · F — экран · Esc — закрыть</p></div></aside></div>'
  + '<div class="overlay" id="liveOverlay" hidden><div class="overlay-shade" data-close></div><aside class="side-panel" role="dialog" aria-modal="true" aria-label="Урок группы"><div class="side-head"><div><small>УРОК ГРУППЫ</small><h2>Ученики и ссылка</h2></div><button class="close-btn" data-close type="button" aria-label="Закрыть">✕</button></div><div class="live-content" id="liveContent"></div></aside></div>'
  + '<div class="toast" id="toast" role="status" aria-live="polite"></div>';

document.body.classList.add('track-' + L.track);
if (L.look) document.body.classList.add('look-' + L.look); // 17.11: стиль урока целиком (look: 'pill' — в духе «таблетки»: стекло, тонкие линии, Inter), engine.css «look-pill»
document.body.classList.add('clean');
(() => {
  const $ = (id) => document.getElementById(id);
  $('dkNav').append($('prevBtn'), $('slideCounter'), $('nextBtn'), $('sectionTitle'));
  // перерыв по желанию учителя — кнопкой в «таблетке» (27.11, Кирилл: «добавить кнопку для перерыва»); ученику её нет
  $('breakBtn').innerHTML = ICON.cup + '<span>Перерыв</span>';
  $('tbRight').append($('breakBtn'), $('themeToggle'), $('hud'));
  // на телефоне «таблетки» нет: тему ученик меняет круглой кнопкой в углу (27.11, Кирилл: «чтобы ученики, когда смотрят
  // трансляцию, могли тему сами менять»); тема своя у каждого и не приходит от преподавателя
  const tf = document.createElement('button'); tf.type = 'button'; tf.id = 'themeFloat'; tf.className = 'theme-float'; document.body.append(tf);
  $('progBar').append($('segments'));
  // подсказка отрезка прогресса: под «таблеткой» (и она видна) — над ней, иначе — как обычно, прямо над отрезком
  $('progBar').addEventListener('mouseover', (e) => {
    const seg = e.target.closest('.seg'); if (!seg) return;
    const a = seg.getBoundingClientRect(), d = $('topbar'), b = d.getBoundingClientRect();
    const visible = getComputedStyle(d).opacity > 0.1 && getComputedStyle(d).display !== 'none';
    $('progBar').classList.toggle('tip-high', visible && a.right > b.left - 40 && a.left < b.right + 40);
  });
  // таблетка: видна при движении мыши / клавишах, прячется через 2 с; не прячется, пока на ней курсор или урок не начат
  const dock = $('topbar');
  let t = 0;
  const show = () => { dock.classList.add('show'); clearTimeout(t); t = setTimeout(() => { if (!dock.matches(':hover')) dock.classList.remove('show'); }, 2000); };
  window.__dockShow = show;
  window.addEventListener('mousemove', show, { passive: true });
  window.addEventListener('touchstart', show, { passive: true });
  dock.addEventListener('mouseleave', show);
  document.addEventListener('fullscreenchange', () => document.body.classList.toggle('is-full', !!document.fullscreenElement && !pjFull()));
  show();
})();
// подпись разработчика в мобильной версии (там нижней панели нет)
document.querySelector('.viewport').insertAdjacentHTML('beforeend', '<div class="m-credit">' + msCredit() + '</div>');
// ───────── Режим «Пройти урок самому» (?self): пояснение к каждому слайду рядом со слайдом
let SELF = false;
const NO_HW = L.track === 'start'; // у вводных уроков домашнего задания нет
// урок для трансляции и ссылок: у второго занятия растянутой группы свой (htmlx/02), у остальных — трек и номер
const LID = L.lid || L.track + '/' + String(L.n).padStart(2, '0');
const KIT_PAGE = location.pathname.startsWith('/kit'); // страница собранной движком презентации учителя: /kit/?l=…
const MAT = '/' + LID + '/materials/'; // файлы урока: шпаргалка, практика, домашнее задание
// Домашнее задание и сдача работ — в кабинете ученика (22.12, SPEC.md §7.35; Кирилл: «чтобы не в презентациях это было, а с lms полностью
// связано»): ДЗ открывается там после теста урока на все верные ответы; самостоятельное с урока сдаётся там же архивом или файлами.
// Самого теста в презентации нет (27.12, Кирилл: «тест по уроку был не в презентации, а только для открытия дз»)
const CABINET = '/me/lesson/' + LID;
const cabinetBtn = (text, cls) => '<a class="' + (cls || 'secondary') + '" href="' + CABINET + '" target="_blank" rel="noopener">' + text + '</a>';
// включается по ?self или у ученика на трансляции, когда преподаватель отпустил на практику (без перезагрузки)
function selfOn() {
  SELF = true;
  if (!document.getElementById('selfPanel')) {
    document.body.insertAdjacentHTML('beforeend', '<aside class="self-panel" id="selfPanel" aria-live="polite"><div class="self-scroll" id="selfText"></div>'
      + '<div class="self-tools"><button type="button" id="selfOutline">Все слайды</button><button type="button" id="selfFull">Во весь экран</button></div>'
      + '<div class="self-nav"><button type="button" class="self-btn" id="selfPrev">← Назад</button><button type="button" class="self-btn main" id="selfNext">Дальше →</button></div>' + msCredit('self-credit') + '</aside>');
    // верхней панели у ученика нет — её кнопки здесь
    document.getElementById('selfOutline').addEventListener('click', (e) => { e.currentTarget.blur(); toggleOverlay('outlineOverlay'); });
    document.getElementById('selfFull').addEventListener('click', (e) => { e.currentTarget.blur(); document.getElementById('fullscreenBtn').click(); });
    document.getElementById('selfText').addEventListener('click', (e) => { const b = e.target.closest('.self-help'); if (b) { b.blur(); selfTour(true); } }); // «?» — подсказки снова
    // «Дальше» сначала проходит шаги слайда (части теории, шаги демо), потом — следующий слайд
    document.getElementById('selfPrev').addEventListener('click', (e) => { e.currentTarget.blur(); if ((state().step || 0) > 0) stepBy(-1); else go(current - 1); });
    document.getElementById('selfNext').addEventListener('click', (e) => { e.currentTarget.blur(); if ((state().step || 0) < maxStep(slides[current])) stepBy(1); else go(current + 1); });
  }
  document.body.classList.add('self-mode');
}
// подсказки ученику в режиме «сам» (16.11): один раз — не поверх окна входа; «?» под пояснением — снова
function selfTour(now) {
  import('/app/tours.js').then((m) => {
    m.tourFor('student-self', { delay: 1200, ready: () => !document.querySelector('.att-ov, .overlay.open') });
    if (now) window.mlTour.show();
  }).catch(() => { /* локально без /app */ });
}
function selfOff() { SELF = false; document.body.classList.remove('self-mode'); }
// ───────── Мобильная версия: узкий вертикальный экран — слайд в столбик во всю ширину, листается пальцем
const M_WIDTH = 760; // логическая ширина слайда на телефоне (масштаб — через zoom)
let MOBILE = false;
// телефон боком, ученик листает сам (02.01): тот же столбик, иначе панель закрывает низ слайда. На уроке боком слайд целиком
const isMobileScreen = () => (innerHeight > innerWidth ? innerWidth < 700 : SELF && innerHeight < 500 && innerWidth < 1000);
// ───────── Трансляция урока: преподаватель ведёт (кнопка «Трансляция»), у учеников по ссылке ?live=<код>
// слайды и всё, что открыто на слайде (ответы, шаги, исправления), повторяют экран преподавателя.
const LIVE = ACCESS ? ACCESS.code || '' : new URLSearchParams(location.search).get('live') || '';
const STUDENT_LINK = ACCESS ? ACCESS.role === 'student' && !!ACCESS.code : /^\d{4}$/.test(LIVE);
// ученик следует за преподавателем, пока урок не начался или идёт объяснение; после — урок «сам»
const FOLLOW = STUDENT_LINK && (!ACCESS || ACCESS.mode === 'ready' || ACCESS.mode === 'live');
// тест урока: пришли по ссылке группы — код группы идёт дальше (ученик выбирает себя из списка группы)
// на время объяснения сервер отдал урок без ответов — ответы приходят с нажатиями преподавателя, полный урок — на практике и после
let STRIPPED = !!(ACCESS && ACCESS.role === 'student' && FOLLOW);
if (ACCESS && ACCESS.role === 'student' && ACCESS.code) { try { localStorage.setItem(LINK_KEY, ACCESS.code); } catch (e) { /* */ } }
// ошибки этой страницы в браузере — в журнал сайта (26.12, web/app/oops.js)
{ const sc = document.createElement('script'); sc.src = '/app/oops.js'; document.head.append(sc); }
// посещаемость: ученик по ссылке группы — «кто вы?» один раз, дальше «я здесь» раз в 30 с (web/app/attend.js)
if (ACCESS && ACCESS.role === 'student' && ACCESS.code) { const sc = document.createElement('script'); sc.src = '/app/attend.js'; sc.dataset.code = ACCESS.code; sc.dataset.mode = ACCESS.mode || ''; document.head.append(sc); }
const LIVE_KEY = 'ml-live:' + LID;
let liveRoom = null, liveMode = 'live', livePushTimer = null, liveLast = null, liveSeq = 0, following = FOLLOW, lastNag = 0;
let ablyCh = null, ablyTried = false, noAbly = false; // канал Ably: мгновенная доставка, если на сервере настроен ключ
if (STUDENT_LINK) {
  if (FOLLOW) document.body.classList.add('live-follow');
  (document.getElementById('tbMid') || document.body).insertAdjacentHTML('beforeend', '<div class="live-badge ' + (FOLLOW ? 'wait' : 'off') + '" id="liveBadge" role="status"><i></i><span>' + (FOLLOW ? 'Подключаемся к трансляции…' : 'Урок — листайте сами') + '</span></div>'
    + '<div class="live-rotate"><b>↻</b><p>Поверните телефон горизонтально — слайд станет крупнее.</p></div>');
}
// ───────── Роли. Без входа преподавателя ссылка на урок открывает только режим «сам» (для учеников).
// Полная презентация — заметки, проектор, трансляция — после входа в кабинет на этом устройстве.
// Локально (python -m http.server, без /api) — преподаватель: так работают сканер и снимки.
const WANT_SELF = new URLSearchParams(location.search).has('self');
const LOCAL_DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let TEACHER = false;
if (!FOLLOW) selfOn();
const POS_KEY = 'ml-pos:' + LID; // где ученик остановился в режиме «сам»
// Что сделать на слайде — по типу слайда (текст урока — в поле self у слайда)
const SELF_DO = {
  quiz: 'Выберите ответ сами — кликните по варианту. Пояснение появится сразу.',
  lab: 'Нажимайте варианты сверху и смотрите, как меняется каждая строка.',
  memory: 'Нажимайте <b>Пробел</b> или кнопку шага: код выполняется по строке, справа — что в памяти.',
  run: 'Нажимайте <b>Пробел</b> или кнопку шага: код выполняется по строке.',
  trace: 'Нажимайте <b>Пробел</b> или кнопку шага и следите за таблицей.',
  guess: 'Нажмите на карточку и напишите свой вариант: после него откроется ответ.',
  bugs: 'Задачи — кнопками сверху. Прочитайте проблему и вопрос, ответьте сами, потом нажмите «Показать исправление».',
  glossary: 'Прочитайте русский термин и вспомните английский — так говорят в документации и в команде.',
  chars: 'Выбирайте выражения — подсветятся символы, которые каждое берёт.',
  shelf: 'Нажимайте методы — смотрите, куда встаёт элемент и что метод возвращает.',
  grid: 'Нажимайте <b>Пробел</b> или кнопку шага — сетка меняется, номера линий видны сверху.',
  page: 'Нажимайте варианты — смотрите, как меняется страница.',
  layers: 'Нажимайте <b>Пробел</b> или кнопку шага и до нажатия угадывайте, где окажется элемент.',
  widths: 'Нажимайте <b>Пробел</b> или кнопку шага — меняется ширина экрана. Угадывайте, какие правила @media сработают.',
  belt: 'Нажимайте <b>Пробел</b> или кнопку шага — элементы по одному заходят в функцию. Угадывайте результат до нажатия.',
  try: 'Нажмите «Показать решение» и впишите свой вариант: решение откроется после него. Можно сначала попробовать в VS Code.',
  unpack: 'Выбирайте шаблоны — до нажатия угадывайте, что попадёт в каждую переменную.',
  send: 'Нажимайте <b>Пробел</b> или кнопку шага и до нажатия угадывайте, что уйдёт на сервер.',
  play: 'Нажимайте кнопки и смотрите, что появляется в консоли.',
  dom: 'Нажимайте <b>Пробел</b> или кнопку шага и следите за страницей и консолью.',
  tree: 'Нажимайте <b>Пробел</b> или кнопку шага и следите за деревом.',
};
function selfPanel(s) {
  const el = document.getElementById('selfText');
  if (!el) return;
  const part = s.practice, links = [];
  if (s.type === 'practice' && liveOk(part)) links.push(['Делать в браузере', practiceUrl(part)]); // ZIP и ТЗ рядом, в карточке задания
  else if (s.type === 'practice') links.push(['↓ Скачать ZIP', '/' + LID + '/materials/' + part + '.zip'], ['Открыть ТЗ', '/view/?l=' + LID + '&p=' + part]);
  if (s.type === 'practice' && part === 'joint') links.push(['Сдать в кабинете', CABINET]);
  if (s.type === 'end' || current === slides.length - 1) links.push([NO_HW ? 'В кабинет' : 'Домашнее задание в кабинете', CABINET]); // последний слайд бывает и шпаргалкой
  const text = (s.type === 'type' ? typeSelf(s) : s.type === 'quiz' && !Number.isInteger(state().answer) ? '' : s.self) // вопрос: пояснение называет ответ, поэтому после него (02.01)
    || (s.type === 'cover' ? 'Это урок для самостоятельного прохождения. Рядом со слайдом его пояснение. Листайте кнопкой «Дальше» или стрелкой →.' : '');
  // у слайда нет своего пояснения — подсказка, что делать (панель не остаётся пустой)
  const steps = maxStep(s), step = state().step || 0;
  const hint = (s.type === 'practice' && liveOk(part) ? text.replace('\n\nСкачайте ZIP,', '\n\nНажмите «Делать в браузере»: задание, код и результат на одной странице. Удобнее в VS Code: скачайте ZIP,') : text) || (['practice', 'task', 'indent'].includes(s.type) ? 'Выполните задание на слайде, потом нажмите «Дальше».' : steps > 0
    ? 'Этот слайд показывается по шагам: «Дальше» открывает следующий. До нажатия попробуйте угадать, что будет.'
    : current === slides.length - 1 ? 'Это последний слайд, урок пройден.' + (NO_HW ? ' Домашнего задания у него нет.' : '')
    : s.type === 'quiz' ? '' : 'Рассмотрите слайд и нажмите «Дальше».');
  el.innerHTML = '<button type="button" class="self-help" aria-label="Подсказки: что здесь и зачем">?</button><small class="self-kicker">Слайд ' + (current + 1) + ' из ' + slides.length + (s.section ? ' · ' + esc(s.section) : '') + (steps > 0 ? ' · шаг ' + (step + 1) + ' из ' + (steps + 1) : '') + '</small>'
    + (hint ? '<div class="self-text">' + oneColumn(hint).split('\n\n').map((x) => '<p>' + rich(x) + '</p>').join('') + '</div>' : '')
    + (s.type === 'theory' && s.focus ? '<p class="self-do"><b>Что сделать:</b> слайд разбирается по частям — нажимайте «Дальше»: подсвечивается часть кода и её пояснение.</p>' : SELF_DO[s.type] ? '<p class="self-do"><b>Что сделать:</b> ' + SELF_DO[s.type] + '</p>' : '')
    + (links.length ? '<div class="self-links">' + links.map(([t, h]) => '<a href="' + h + '" target="_blank" rel="noopener">' + t + '</a>').join('') + '</div>' : '');
  el.scrollTop = 0;
  document.getElementById('selfPrev').disabled = current === 0;
  document.getElementById('selfNext').disabled = current === slides.length - 1;
}
const stage = document.getElementById('stage');
const store = Object.create(null);
let current = 0, toastTimeout;
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const state = () => store[current] || (store[current] = { step: 0 });
const removeTags = (s) => String(s).replace(/<[^>]*>/g, '');
const tok = (t, cls) => (t ? '<span class="token ' + cls + '">' + esc(t) + '</span>' : '');
const pad = (n) => String(n).padStart(2, '0');
const labelOf = (s, i) => {
  const t = s.tag || s.section || '';
  // стиль «таблетка» (look: 'pill'): «5 · Как думаете» — номер отдельно, текст обычными буквами
  if (L.look === 'pill') return '<b>' + (i + 1) + '</b>' + esc(t.charAt(0).toUpperCase() + t.slice(1));
  return pad(i + 1) + ' / ' + t.toUpperCase();
};

// ───────── Подсветка JavaScript / TypeScript
const KW = 'const|let|var|function|return|if|else|true|false|null|undefined|typeof|new|for|of|in|while|do|break|continue|switch|case|default|class|this|async|await|import|export|from|try|catch|finally|throw|instanceof|type|interface|extends|implements|readonly|private|public|protected|enum|as|keyof|satisfies|unknown|any|never|void|string|number|boolean|abstract|static|get|set';
const MT = ['console', 'log', 'warn', 'error', 'dir', 'table', 'Number', 'String', 'Boolean', 'NaN', 'Infinity', 'Math', 'round', 'floor', 'ceil', 'max', 'min', 'random', 'abs', 'pow', 'sqrt', 'trunc', 'parseInt', 'parseFloat', 'toFixed', 'isNaN', 'Array', 'Object', 'JSON',
  'document', 'window', 'querySelector', 'querySelectorAll', 'getElementById', 'textContent', 'innerHTML', 'classList', 'add', 'remove', 'toggle', 'contains', 'addEventListener', 'dataset', 'style', 'length', 'push', 'pop', 'map', 'filter', 'forEach', 'find', 'some', 'every', 'reduce', 'includes', 'from', 'closest', 'children', 'parentElement', 'tagName', 'id', 'className', 'value'].concat((L.methods || []).filter((m) => /^[A-Za-z_$][\w$]*$/.test(m))).join('|');
const JSX_TAG = L.track === 'react' ? '<\\/?[A-Za-z][\\w.]*|<\\/?(?=_{2,})|\\/>|' : ''; // <___> — пропуск вместо компонента: скобки цветом тега
const JS_RE = new RegExp('(' + JSX_TAG + '\\b(?:https?|wss?|file|postgres(?:ql)?):\\/\\/[^\\s"\'`)]*|\\/\\/.*$|"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'|`[^`]*`|\\b(?:' + KW + ')\\b|\\b(?:' + MT + ')\\b|\\b\\d+(?:\\.\\d+)?\\b|===|!==|\\*\\*=?|\\+\\+|--|[+\\-*/%]=|=>|>=|<=|&&|\\|\\||\\?\\?|[+\\-*/%=<>!?])', 'g');
const KW_RE = new RegExp('^(' + KW + ')$'), MT_RE = new RegExp('^(' + MT + ')$');
function hlJS(line) {
  // многострочный текст красим построчно — иначе комментарий // в первой строке не распознаётся
  if (String(line).includes('\n')) return String(line).split('\n').map(hlJS).join('\n');
  return String(line).split(JS_RE).map((t) => {
    if (!t) return '';
    if (/^\/\//.test(t)) return tok(t, 'comment');
    if (JSX_TAG && /^(<\/?([A-Za-z]|$)|\/>$)/.test(t)) return tok(t, 'jsxtag');
    if (/^["'`]|^[a-z]+:\/\//.test(t)) return tok(t, 'string');
    if (KW_RE.test(t)) return tok(t, 'keyword');
    if (MT_RE.test(t)) return tok(t, 'method');
    if (/^\d/.test(t)) return tok(t, 'number');
    if (/^[+\-*/%=<>!?&|]+$/.test(t)) return tok(t, 'operator');
    return esc(t);
  }).join('');
}
function hlHTML(line) {
  // имя тега: латиница, а в учебной записи первого урока русские слова (<заголовок>)
  // пропуск вместо имени тега (<___>, </___> — «Заполните пропуски»): скобки — цветом тега, как у настоящего (29.11, Кирилл: «почему
  // у меня <___ и </___ белые»); сам пропуск остаётся обычным цветом — его и надо вписать. Пропуск вместо атрибута (___="…") — тоже
  return String(line).split(/(<!--.*?-->|<!--.*$|<\/?(?=_{2,})|<\/?[A-Za-zА-Яа-яЁё!][A-Za-zА-Яа-яЁё0-9]*|\/?>|[a-z-]+(?==)|_{2,}(?==)|"[^"]*"|=)/).map((t) => {
    if (!t) return '';
    if (/^<!--/.test(t)) return tok(t, 'comment');
    if (/^<\/?([A-Za-zА-Яа-яЁё!]|$)/.test(t) || /^\/?>$/.test(t)) return tok(t, 'keyword');
    if (/^"/.test(t)) return tok(t, 'string');
    if (t === '=') return tok(t, 'operator');
    if (/^_+$/.test(t)) return esc(t);
    if (/^[a-z-]+$/.test(t)) return tok(t, 'method');
    return esc(t);
  }).join('');
}
function hlCSS(line) {
  const ci = line.indexOf('/*');
  let rest = ci >= 0 ? line.slice(0, ci) : line;
  const comment = ci >= 0 ? line.slice(ci) : '';
  let html = '';
  const bi = rest.indexOf('{');
  // строка-правило без скобок: @import "tailwindcss"; @custom-variant dark (…); (02.01, Tailwind)
  const at = bi < 0 && rest.match(/^(\s*)(@[\w-]+)(.*)$/);
  if (at) return at[1] + tok(at[2], 'keyword') + at[3].split(/("[^"]*")/).map((x, i) => (i % 2 ? tok(x, 'string') : esc(x))).join('') + tok(comment, 'comment');
  if (bi >= 0) { html += tok(rest.slice(0, bi), 'keyword') + tok('{', 'operator'); rest = rest.slice(bi + 1); }
  const re = /([a-z-]+)(\s*:\s*)([^;}]*)(;?)|(\})/g;
  let last = 0, m;
  while ((m = re.exec(rest))) {
    html += esc(rest.slice(last, m.index));
    html += m[5] ? tok('}', 'operator') : tok(m[1], 'method') + tok(m[2], 'operator') + tok(m[3], 'string') + tok(m[4], 'operator');
    last = re.lastIndex;
  }
  return html + esc(rest.slice(last)) + tok(comment, 'comment');
}
// страница в окне прокручивается на глазах: сначала верх, потом плавно вниз — видно, что уезжает, а что остаётся
// по кругу: верх (пауза) → плавно вниз (пауза) → плавно вверх
// «Наведение само» (CSS-уроки, 16.11): правила :hover страницы копируются в класс .ml-hover, и он включается и выключается
// на элементах sel — на проекторе видно, что делает :hover и как работает transition, без мыши
const hoverDemo = (sel) => '<script>(()=>{const sel=' + JSON.stringify(String(sel)) + ';addEventListener("load",()=>{for(const sh of document.styleSheets){const add=[];for(const r of sh.cssRules){if(r.selectorText&&r.selectorText.includes(":hover"))add.push(r.cssText.replace(/:hover/g,".ml-hover"))}add.forEach((t)=>sh.insertRule(t,sh.cssRules.length))}let on=false;const tick=()=>{on=!on;document.querySelectorAll(sel).forEach((e)=>e.classList.toggle("ml-hover",on));setTimeout(tick,on?1700:1300)};setTimeout(tick,700)})})()<\/script>';
const scrollDemo = (y) => '<script>(()=>{const y=' + Number(y) + ',go=(t)=>scrollTo({top:t,behavior:"smooth"});let d=0;const tick=()=>{d=!d;go(d?y:0);setTimeout(tick,d?3200:1800)};addEventListener("load",()=>setTimeout(tick,900))})()<\/script>';
// Dockerfile и compose.yaml (02.01, уроки по выбору; то же в web/app/core.js hlConf)
function hlConf(line) {
  let out = '', last = 0;
  for (const m of String(line).matchAll(/^(\s*)([A-Z]{2,})(?=\s)|^(\s*(?:- )?)([\w.-]+)(:)(?=\s|$)|(\s#.*$|^\s*#.*$)|("[^"]*"|'[^']*')|(\s--?[\w-]+)|(\$\{[^}]*\})|([\w.-]*[A-Za-z_-][\w.-]*)|(\d+(?:[.:]\d+)*)(?![\w-])/g)) {
    out += esc(line.slice(last, m.index)); last = m.index + m[0].length;
    if (m[2]) out += m[1] + tok(m[2], 'keyword');
    else if (m[4]) out += esc(m[3]) + tok(m[4], 'method') + tok(m[5], 'operator');
    else if (m[10]) out += esc(m[10]); // слово с цифрой внутри (node24): цифру не красим
    else out += m[6] ? tok(m[6], 'comment') : m[7] ? tok(m[7], 'string') : m[8] ? m[8][0] + tok(m[8].slice(1), 'number') : tok(m[0], m[9] ? 'method' : 'number');
  }
  return out + esc(String(line).slice(last));
}
// Терминал (уроки Git, 23.11): «$» — приглашение, первое слово — команда, у git второе — что сделать, -флаги, "строки",
// «# …» — комментарий; строка без «$» — вывод команды, как есть
function hlSH(line) {
  if (String(line).includes('\n')) return String(line).split('\n').map(hlSH).join('\n');
  const s = String(line), m = /(^|\s)#/.exec(s);
  const head = m ? s.slice(0, m.index + m[1].length) : s, note = m ? tok(s.slice(m.index + m[1].length), 'comment') : '';
  if (!/^\$\s/.test(head)) return esc(head) + note;
  let n = 0, first = '';
  return tok('$', 'operator') + head.slice(1).split(/("[^"]*"|\s+)/).map((t) => {
    if (!t || /^\s+$/.test(t)) return t || '';
    if (/^"/.test(t)) return tok(t, 'string');
    if (/^-/.test(t)) return tok(t, 'number');
    n++;
    if (n === 1) { first = t; return tok(t, 'keyword'); }
    return n === 2 && first === 'git' ? tok(t, 'method') : esc(t);
  }).join('') + note;
}
const hl = (line, lang) => (lang === 'sh' ? hlSH(line) : lang === 'conf' ? hlConf(line) : lang === 'html' ? hlHTML(line) : lang === 'css' ? hlCSS(line) : hlJS(line));
// команда терминала в тексте («git add», «cd ..») — как в окне терминала, без «$»
const SH_RE = /^(git|cd|pwd|ls|echo|mkdir|grep|docker|curl)( |$)/;
function inlineCode(t) { t = String(t); return '<code class="ic">' + (/^…?<[a-zA-Zа-яА-ЯёЁ/!]/.test(t) ? hlHTML(t) : SH_RE.test(t) ? hlSH('$ ' + t).replace(/^<span class="token operator">\$<\/span> /, '') : hlJS(t)) + '</code>'; }
// вариант ответа и пояснение батла (02.01, правило «код везде цветной»): обычная фраза, код в ней без кавычек. Меняется только цвет:
// латиница со знаком кода, со строчной буквы или числом с единицей («px») это код; «React», «VS Code», «2 раза» нет
const CODE_RUN = /[^а-яёА-ЯЁ«»—–…]*[A-Za-z<>{}()[\]=;"`$#@][^а-яёА-ЯЁ«»—–…]*/g, CODE_BIT = /[{}()[\]<>=;"`$#@_]|[a-z][A-Z]|\w[./]\w|^[.:/]?[a-z]|^-?[\d.]+(px|rem|em|fr|vh|vw|ms|deg)\b/;
const BRANDS = /GitHub|GitLab|JavaScript|TypeScript|NestJS|MetaLabs|PostgreSQL|MongoDB|(Node|Next|Vue)\.js/g;
function phrase(text, lang) {
  const t = String(text ?? '');
  if (t.includes('`')) return rich(t);
  const paint = (c) => { const as = lang || (/<[a-z/!]/i.test(c) ? 'html' : SH_RE.test(c) ? 'sh' : /^html/.test(L.track) && /^(@|[.#]?[\w-]+ ?[:{]|--)/.test(c) ? 'css' : 'js');
    const h = as === 'sh' ? hlSH('$ ' + c).replace(/^<span class="token operator">\$<\/span> /, '') : hl(c, as);
    return h.includes('<span') || /\s/.test(c) ? h : tok(c, 'method'); };
  if (!/[а-яё]/i.test(t)) return /[a-z\d<{[("]/i.test(t) ? paint(t) : esc(t);
  let out = '', last = 0;
  for (const m of t.matchAll(CODE_RUN)) {
    const [, a, c, b] = m[0].match(/^([\s,:.!?)]*(?=[\s]|[^.:])|)([\s\S]*?)([\s,.:!?(]*)$/);
    if (!CODE_BIT.test(c.replace(BRANDS, ''))) continue;
    out += esc(t.slice(last, m.index) + a) + paint(c) + esc(b); last = m.index + m[0].length;
  }
  return out + esc(t.slice(last));
}
// текст с `кодом` в обратных кавычках
function rich(text) {
  const parts = String(text).split('`');
  let out = '';
  parts.forEach((part, i) => {
    if (i % 2) {
      const next = parts[i + 1] || '';
      const glue = (next.match(/^[.,:;!?)»]+/) || [''])[0];
      parts[i + 1] = next.slice(glue.length);
      out += '<span class="nw">' + inlineCode(part) + esc(glue) + '</span>';
    } else out += esc(part);
  });
  return out;
}
const term = (t) => (t ? '<span class="term"><b>термин</b>' + esc(t) + '</span>' : '');
// Дерево папок и файлов (29.11, Кирилл по «Какой путь от корня?»: «чтобы не вводить в заблуждение, что это код, а это не код,
// а дерево файлов»): строки — только имена и пути (bereg/, img/logo.svg), хотя бы одна папка «…/», пояснение после «←», «✓», «✗»
// или двух пробелов. Такое окно рисуется как папка в проводнике: значки папки и файла, отступы, без номеров строк и раскраски кода
const TREE_NOTE = /\s+(←|✓|✗|#\s|\/\/)|\s{2,}/;
function treeLines(code) {
  const raw = String(code ?? '').replace(/\r/g, '').split('\n');
  const lines = raw.filter((l) => l.trim());
  if (lines.length < 2) return null;
  let dirs = 0, gap = false, names = 0;
  const rows = raw.map((l) => {
    if (!l.trim()) { if (names) gap = true; return { blank: true }; }
    const ind = l.match(/^\s*/)[0].length, t = l.trim(), m = TREE_NOTE.exec(t);
    const name = m ? t.slice(0, m.index) : t, note = m ? t.slice(m.index).trim() : '';
    if (!name || /[<>(){};=:"'`$*!→]/.test(name) || (/\s/.test(name) && !m) || !/^[\wа-яё.\-/ ]+$/i.test(name)) {
      // после пустой строки под деревом может идти подсказка словами («VS Code: ! и Tab → готовый скелет») — строка текста, не имя
      return gap && names >= 2 ? { text: t } : null;
    }
    if (name.endsWith('/')) dirs++;
    names++;
    return { ind, name, note };
  });
  // без папки — только если это список файлов со знакомыми расширениями («моя папка»: сайт.html, сайт_новый.html…), а не селекторы p.price
  const FILE = /^[\wа-яё][\wа-яё .\-]*\.(html?|css|js|mjs|ts|tsx|jsx|json|md|txt|png|jpe?g|svg|gif|webp|ico|pdf|zip|sql|toml|ya?ml|env|lock)$/i;
  if (rows.includes(null) || (!dirs && !rows.filter((r) => r.name).every((r) => FILE.test(r.name)))) return null;
  const levels = [...new Set(rows.filter((r) => r.name).map((r) => r.ind))].sort((a, b) => a - b);
  return rows.map((r) => (r.name ? { ...r, depth: levels.indexOf(r.ind) } : r));
}
const FT_DIR = '<svg class="ft-ico dir" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.3l2 2.2h8.7A1.5 1.5 0 0 1 21 8.7v8.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/></svg>';
const FT_FILE = '<svg class="ft-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3h7.5l4.5 4.5V21h-12z"/><path d="M14 3v4.5h4.5"/></svg>';
function treeRow(r) {
  if (r.blank) return ' ';
  if (r.text) return '<span class="ft-text">' + esc(r.text) + '</span>';
  const dir = r.name.endsWith('/'), parts = r.name.replace(/\/$/, '').split('/'), last = parts.pop() + (dir ? '/' : '');
  // «← мы здесь» — метка (где открыта страница); другие пояснения — тихим текстом рядом
  const note = !r.note ? '' : /^←\s*(мы|вы)?\s*здесь/i.test(r.note) ? '<span class="ft-here">' + esc(r.note.replace(/^←\s*/, '')) + '</span>'
    : /^✓/.test(r.note) ? '<span class="ft-ok">' + esc(r.note) + '</span>' : /^✗/.test(r.note) ? '<span class="ft-bad">' + esc(r.note) + '</span>'
      : '<span class="ft-note">' + esc(r.note.replace(/^(←|#|\/\/)\s*/, '')) + '</span>';
  return '<span class="ft-ind" style="width:' + (r.depth * 1.6) + 'em"></span>' + (dir ? FT_DIR : FT_FILE)
    + '<span class="ft-name' + (dir ? ' dir' : '') + '">' + (parts.length ? '<span class="ft-path">' + esc(parts.join('/') + '/') + '</span>' : '') + esc(last) + '</span>' + note;
}
// Окно «Terminal» без единой команды (29.11, Кирилл по Git #4 «На что смотреть в ревью»: «Terminal тоже надо продумать»): в уроках Git
// окна по умолчанию — терминал, но в них бывают чек-лист ревью, план защиты, шаги на сайте GitHub, текст. Терминал — только там, где есть
// команда «$ …»; иначе вид по содержимому: html — код страницы; check — строки с □ ☐ ☑ ✓; steps — только строки «# …» (что нажать, что
// сделать); note — остальной текст. Без номеров строк, обычным шрифтом, флажки — значками
function textKind(code, lang) {
  if (lang !== 'sh') return '';
  const lines = String(code ?? '').split('\n').filter((l) => l.trim());
  if (!lines.length || lines.some((l) => /^\s*\$ /.test(l))) return '';
  if (/^\s*</.test(lines[0]) && lines.every((l) => /^\s*</.test(l))) return 'html';
  if (lines.every((l) => /^\s*(□|☐|☑|✓|✗|- \[[ x]\])/.test(l))) return 'check';
  if (lines.every((l) => /^\s*#/.test(l))) return 'steps';
  if (lines.every((l) => /^\s*\d{1,2}:\d\d\s/.test(l))) return 'time'; // план по минутам («0:00  сайт на проекторе»)
  return 'note';
}
const TEXT_CAP = { check: 'Чек-лист', steps: 'Что сделать', note: 'Заметка', time: 'По минутам' };
const TEXT_HEAD = { check: 'ЧЕК-ЛИСТ', steps: 'ЧТО СДЕЛАТЬ', note: 'ЗАМЕТКА', time: 'ПО МИНУТАМ' };
const BOX = (on) => '<span class="tx-box' + (on ? ' on' : '') + '" aria-hidden="true"></span>';
function textWindow(code, opts, kind, active = []) {
  const cap = opts.caption && opts.caption !== 'Terminal' ? opts.caption : TEXT_CAP[kind];
  const row = (line) => {
    if (!line.trim()) return ' ';
    // отступ подпункта: пробелы в начале строки, а у «#   имя…» — пробелы после «#» (первый пробел — разделитель)
    const ind = line.match(/^\s*/)[0].length + Math.max(0, (line.trim().match(/^#(\s*)/)?.[1].length || 1) - 1), t = line.trim(), pad = '<span class="tx-ind" style="width:' + ind * 0.5 + 'em"></span>';
    if (kind === 'check') { const on = /^(☑|✓|- \[x\])/.test(t); return pad + BOX(on) + '<span>' + rich(t.replace(/^(□|☐|☑|✓|✗|- \[[ x]\])\s*/, '')) + '</span>'; }
    const h = /^#\s*/.test(t), body = t.replace(/^#\s*/, ''), time = (kind === 'note' || kind === 'time') && /^(\d{1,2}:\d\d)\s+(.+)$/.exec(body);
    if (time) return pad + '<span class="tx-time">' + time[1] + '</span><span>' + rich(time[2]) + '</span>'; // план по минутам: время меткой
    return pad + '<span class="' + (h && kind === 'note' ? 'tx-h' : '') + '">' + rich(body) + '</span>';
  };
  return '<div class="code-window is-text tx-' + kind + '"><div class="code-head"><span><span class="dots"><i></i><i></i><i></i></span></span><span>' + esc(cap) + '</span></div><pre class="code-pre">'
    + String(code).split('\n').map((line, i) => '<span class="code-line tx-row' + (active.includes(i + 1) ? ' active-line' : '') + (opts.focus && (i + 1 < opts.focus[0] || i + 1 > opts.focus[1]) ? ' dim' : '') + '">' + row(line) + '</span>').join('') + '</pre></div>';
}
// Пара к подсвеченному (29.11, Кирилл по «article и aside»: «почему только открывающий выделился, а закрывающий нет»): шаг подсвечивает
// строки [от, до]; если в них открывающий тег или скобка, а пара за пределами — строка пары тоже не гаснет (и наоборот).
// Между ними строки остаются приглушёнными: видно, где элемент начинается и где кончается, а не всё, что внутри
const FOCUS_PAIRS = new Map();
function focusPairs(lines, focus, lang) {
  const key = lang + '\u0000' + focus[0] + ':' + focus[1] + '\u0000' + lines.join('\n');
  if (FOCUS_PAIRS.has(key)) return FOCUS_PAIRS.get(key);
  const pairs = [], tags = [], brackets = [];
  const VOID = /^(br|hr|img|input|meta|link|source|area|col|embed|wbr|base|track|param)$/i;
  lines.forEach((raw, i) => {
    const n = i + 1;
    // строки и комментарии — не код: скобки и теги внутри них не считаем
    const line = raw.replace(/<!--.*?-->/g, '').replace(/(["'`])(?:\\.|(?!\1).)*\1/g, (m) => (lang === 'html' ? m : '""')).replace(lang === 'html' ? /^$/ : /\/\/.*$/, '');
    if (lang === 'html' || /<\/?[A-Za-z][\w-]*[^>]*>/.test(line)) {
      for (const m of line.matchAll(/<(\/?)([A-Za-z][\w-]*)[^>]*?(\/?)>/g)) {
        if (m[3] || VOID.test(m[2])) continue;
        if (!m[1]) { tags.push([m[2].toLowerCase(), n]); continue; }
        const k = tags.map((t) => t[0]).lastIndexOf(m[2].toLowerCase());
        if (k >= 0) { pairs.push([tags[k][1], n]); tags.splice(k); }
      }
    }
    if (lang !== 'html') {
      const bare = line.replace(/<[^>]*>/g, '');
      for (const c of bare) {
        if ('{(['.includes(c)) brackets.push(n);
        else if ('})]'.includes(c) && brackets.length) pairs.push([brackets.pop(), n]);
      }
    }
  });
  const inF = (x) => x >= focus[0] && x <= focus[1], out = new Set();
  for (const [a, b] of pairs) if (a !== b) { if (inF(a) && !inF(b)) out.add(b); if (inF(b) && !inF(a)) out.add(a); }
  FOCUS_PAIRS.set(key, out);
  return out;
}
function codeWindow(code, opts = {}) {
  const lang = opts.lang || 'js', active = opts.active || [];
  let inComment = false;
  const paint = (line) => {
    if (lang === 'html') {
      if (inComment) { const e = line.indexOf('-->'); if (e < 0) return tok(line, 'comment'); inComment = false; return tok(line.slice(0, e + 3), 'comment') + hlHTML(line.slice(e + 3)); }
      const o = line.lastIndexOf('<!--');
      if (o >= 0 && line.indexOf('-->', o) < 0) { inComment = true; return hlHTML(line.slice(0, o)) + tok(line.slice(o), 'comment'); }
      return hlHTML(line);
    }
    if (inComment) { const e = line.indexOf('*/'); if (e < 0) return tok(line, 'comment'); inComment = false; return tok(line.slice(0, e + 2), 'comment') + hl(line.slice(e + 2), lang); }
    const o = line.indexOf('/*'); // многострочный комментарий — и в JS, и в CSS
    if (o >= 0 && line.indexOf('*/', o) < 0) { inComment = true; return hl(line.slice(0, o), lang) + tok(line.slice(o), 'comment'); }
    return hl(line, lang);
  };
  // терминал и простой текст (sh) — без номеров строк, как в настоящем терминале: команды узнаются по «$» (27.11, Кирилл про
  // Git #3: номера окна повторяли ручные «1. 2. 3.», «надо, чтобы понимали, что это команды в терминале»)
  const tree = treeLines(code); // и в уроках Git: команды терминала всегда с пробелами, под дерево не подходят
  const kind = !tree && textKind(code, opts.lang || (L.track === 'git' ? 'sh' : lang)); // в уроках Git окно без языка — терминал
  if (kind === 'html') return codeWindow(code, { ...opts, lang: 'html', caption: opts.caption && opts.caption !== 'Terminal' ? opts.caption : 'index.html' });
  if (kind) return textWindow(code, opts, kind, active);
  if (tree) return '<div class="code-window is-tree"><div class="code-head"><span><span class="dots"><i></i><i></i><i></i></span></span><span>' + esc(opts.caption || 'Папка проекта') + '</span></div><pre class="code-pre">'
    + tree.map((r, i) => '<span class="code-line ft-row' + (active.includes(i + 1) ? ' active-line' : '') + (opts.focus && (i + 1 < opts.focus[0] || i + 1 > opts.focus[1]) ? ' dim' : '') + '">' + treeRow(r) + '</span>').join('') + '</pre></div>';
  return '<div class="code-window' + (lang === 'sh' ? ' is-term' : '') + '"><div class="code-head"><span><span class="dots"><i></i><i></i><i></i></span></span><span>' + esc(opts.caption || (lang === 'html' ? 'index.html' : lang === 'css' ? 'style.css' : lang === 'sh' ? 'Terminal' : TR.file)) + '</span></div><pre class="code-pre">'
    + String(code).split('\n').map((line, i, all) => '<span class="code-line ' + (active.includes(i + 1) ? 'active-line' : '') + (opts.focus && (i + 1 < opts.focus[0] || i + 1 > opts.focus[1]) && !focusPairs(all, opts.focus, lang).has(i + 1) ? ' dim' : '') + '"><span class="line-no">' + (i + 1) + '</span><span>' + (line ? paint(line) : ' ') + '</span></span>').join('') + '</pre></div>';
}
const stepButtons = (idx, total, hint = true) => '<div class="buttons"><button class="secondary" data-action="prev-step" ' + (idx === 0 ? 'disabled' : '') + '>← Шаг назад</button><button class="primary" data-action="next-step" ' + (idx === total - 1 ? 'disabled' : '') + '>Следующий шаг →</button><button class="secondary" data-action="reset-step" title="Сначала">↺</button>' + (hint ? '<span class="key-hint">Пробел — шаг</span>' : '') + '</div>';
const badge = (type, text) => '<span class="ty ty-' + String(type).replace(/[^a-z]/gi, '').toLowerCase() + '">' + esc(text || type) + '</span>';
// В режиме «сам» подзаголовки «для группы» говорят с учеником напрямую
const SELF_LEAD = [[/Ученик отвечает,? — кликните|Ученик отвечает, кликните/, 'Ответьте сами — потом кликните'], [/Сначала группа объясняет причину\. Потом (?:откройте|открываем) исправление\./, 'Сначала найдите причину сами. Потом откройте исправление.'], [/Сначала ответ вслух/g, 'Сначала ответьте сами'], [/Ученик пишет команду/, 'Напишите команду']];
// у ученика на трансляции — открывает преподаватель
const FOLLOW_LEAD = [[/Ученик отвечает,? — кликните по карточке(, чтобы проверить)?\.|Ученик отвечает, кликните по карточке\./, 'Ответьте про себя — карточку откроет преподаватель.'], [/Сначала группа объясняет причину\. Потом (?:откройте|открываем) исправление\./, 'Подумайте, в чём причина. Исправление откроет преподаватель.']];
// на телефоне окна стоят друг под другом: «Слева код, справа консоль» там неправда (02.01)
const oneColumn = (t) => (MOBILE && t ? String(t).replace(/Слева (?=код|HTML|начало HTML|то, что вы)([^.]*?[,.]) (С|с)права/g, (m, a, c) => 'Сверху ' + a + (c === 'С' ? ' Ниже' : ' ниже')) : t);
const leadOf = (s) => oneColumn(leadText(s));
const leadText = (s) => (!s.lead ? s.lead : following ? FOLLOW_LEAD.reduce((t, [re, to]) => t.replace(re, to), s.lead) : SELF ? SELF_LEAD.reduce((t, [re, to]) => t.replace(re, to), s.lead) : s.lead);
function head(s) { const lead = leadOf(s); return '<div class="intro"><span class="tag">' + labelOf(s, current) + '</span><h2>' + s.title + '</h2>' + (lead ? '<p>' + lead + '</p>' : '') + '</div>'; }
// 26.11 (Кирилл: «зачем вопрос „Зачем нужен редактор кода?“, если вопрос „Что умеет редактор кода и не умеет Блокнот?“»):
// на слайде-вопросе один вопрос. Заголовка нет, вопрос сам стоит заголовком; подпись слайда и пояснение остаются
function quizHead(s) { const lead = leadOf(s); return '<div class="intro quiz-intro"><span class="tag">' + labelOf(s, current) + '</span>' + (lead ? '<p>' + lead + '</p>' : '') + '</div>'; }

// ───────── Обложка и финал
// Обложка-эталон (cover.goals): тема урока прямо, «После урока вы сможете» и одна кнопка — без лишнего
const goalText = (g) => (Array.isArray(g) ? g[0] : g);
// Заголовок обложки — всегда тема урока из его названия, а не лозунг из cover.h1 (26.11, Кирилл: «на первом слайде всегда
// писалась тема урока, а не её описание»; docs/STANDARD.md, «Первый слайд»). После двоеточия — вторая строка цветом
const topicTitle = () => { const t = String(L.title || ''), k = t.indexOf(': '); return k > 0 ? esc(t.slice(0, k + 1)) + '<br><span>' + esc(t.slice(k + 2)) + '</span>' : esc(t); };
function cover() {
  const c = L.cover;
  // Слайд 1 у всех уроков один (docs/STANDARD.md §2.6.0; 26.11, Кирилл: «Раздел и номер урока в этом разделе. Тема урока. Список
  // того, что они смогут делать после урока»). У урока, собранного движком из навыков, рядом с «Начать урок» кнопка «Состав урока»
  const cs = coverStart(), start = '<button class="primary cover-start" data-action="' + cs.action + '">' + cs.label + '</button>';
  if (c.goals) return '<div class="cover-plain"><div class="overline"><i></i> ' + (L.look === 'pill' ? esc(TR.name) + ' <b></b> урок ' + NO : esc(TR.name.toUpperCase()) + ' <b></b> УРОК ' + NO) + '</div><h1>' + topicTitle() + '</h1>'
    + '<div class="cover-goals"><div class="caps">После урока вы сможете</div><ol>' + c.goals.map((g) => '<li><span>' + rich(goalText(g)) + '</span></li>').join('') + '</ol></div>'
    + (c.kit ? '<div class="kx-go">' + start + '<button class="secondary cover-start" data-action="outline">Состав урока</button></div>' : start) + '</div>';
  // презентация повторения после тестирования (engine/kit/review.js): не урок, а разбор слабых навыков группы.
  // На обложке навыки и процент верных у группы: что повторяем и почему
  if (c.kit) return '<div class="cover-plain kx-cover"><div class="overline"><i></i> ' + esc((c.over || TR.name).toUpperCase()) + ' <b></b> УРОК ' + NO + '</div><h1>' + topicTitle() + '</h1>'
    + '<div class="kx-goals"><div class="caps">Сегодня разберём</div><div class="kx-goal-grid m-keep" style="grid-template-columns:repeat(' + (c.skills.length > 4 ? 3 : Math.max(1, c.skills.length)) + ',minmax(0,1fr))">' + c.skills.map(([t, about], i) => '<div class="kx-goal"><i>' + (i + 1) + '</i><b>' + esc(t) + '</b>' + (about ? '<span>' + esc(about) + '</span>' : '') + '</div>').join('') + '</div></div>'
    + '<div class="kx-start">' + (c.aim ? '<p class="kx-aim">' + kxText(c.aim) + '</p>' : '') + '<div class="kx-go">' + start + '<button class="secondary cover-start" data-action="outline">Состав урока</button></div></div></div>';
  let art = '';
  if (c.console) {
    art = '<div class="cover-console">' + c.console.map(([e, r, t]) => '<div class="cc-row"><code>' + hlJS(e) + '</code><span>→</span><b class="log-' + t + '">' + esc(r) + '</b>' + badge(t, t) + '</div>').join('') + '</div>' + (c.input ? '<div class="art-input">' + hlJS(c.input) + '</div>' : '');
  } else if (c.html) art = c.html;
  // строки названия не переносятся: длинная («безопасный FullStack», NestJS #16) выталкивала картинку обложки за край слайда
  // (27.11, обход презентаций 16:9). Размер заголовка по самой длинной строке, короткие названия остаются 150px
  const longest = Math.max(...String(L.title || '').split(': ').map((x) => x.length + 1)), h1 = Math.min(150, Math.floor(1800 / longest));
  return '<div class="cover-grid"><div class="cover-copy"><div class="overline"><i></i> ' + esc(TR.name.toUpperCase()) + ' <b></b> УРОК ' + NO + '</div><h1' + (h1 < 150 ? ' style="font-size:' + h1 + 'px"' : '') + '>' + topicTitle() + '</h1>' + (c.sub ? '<p>' + esc(c.sub) + '</p>' : '') + '<div class="pills">' + c.pills.map((p) => '<span>' + esc(p) + '</span>').join('') + '</div><button class="primary" data-action="next-slide">Начать урок →</button></div>'
    + '<div class="cover-art"><div class="art-glow"></div><div class="art-stage"><div class="art-card"><div class="art-heading"><span>' + esc(TR.short || TR.name.toUpperCase()) + ' / ' + pad(NO) + '</span><span>' + esc(c.caption || 'console') + '</span></div>' + art + '</div></div></div></div>';
}
function finish() {
  const e = L.end;
  // Итог урока из навыков: те же главные навыки, что на обложке, теперь с ответом одной строкой
  // Учитель проходит итог по пунктам: у каждого понятия сначала виден вопрос с обложки, по пробелу на его месте появляется ответ.
  // Вопрос и ответ стоят в одной клетке: место занято сразу, при открытии ничего не сдвигается. Кто читает урок сам, видит ответы сразу
  if (e.kit) {
    const n = e.items.length, k = SELF ? n : Math.max(0, Math.min(state().step || 0, n));
    return '<div class="closing check kx-end' + (n > 4 ? ' two' : '') + '"><span class="tag">' + esc(TR.name.toUpperCase()) + ' #' + NO + ' / ИТОГ</span><h1>' + (e.h1 ? kxTitle(e.h1) : 'Проверьте себя') + '</h1><p>' + kxText(e.p || 'Можете объяснить каждый пункт своими словами: цель урока достигнута.') + '</p>'
      + '<ol class="check-list kx-sums m-keep" data-fix="пункты" style="--rows:' + (n > 4 ? Math.ceil(n / 2) : n) + '">' + e.items.map(([t, g, q], i) => '<li class="' + (i < k ? 'open' : 'wait') + (i === k - 1 ? ' now' : '') + '"><button type="button" data-action="set-step" data-value="' + (i + 1) + '"' + (SELF ? ' disabled' : '') + '><span>' + (i + 1) + '</span><div><b>' + esc(t) + '</b><span class="kx-ask">' + kxText(q || 'Объясните своими словами') + '</span><span class="kx-gist">' + kxText(g) + '</span></div></button></li>').join('') + '</ol>'
      + '<div class="kx-endbar" data-fix="низ">' + (e.next ? '<p class="lesson-note">Следующий урок: ' + esc(e.next) + '</p>' : '<span></span>') + (SELF ? '' : '<span class="key-hint' + (k < n ? '' : ' off') + '">Пробел: показать ответ</span>') + '</div></div>';
  }
  // Итог урока, по которому учитель обобщает пройденное (26.11, Кирилл: «нужно, чтобы я в конце обобщил всё, что прошли за урок»;
  // docs/STANDARD.md §2.6.3). У каждой цели обложки третье значение — главное по этой теме одной строкой. Учитель открывает строки
  // по одной (пробел): в фокусе одна, место под главное занято сразу. Кто проходит урок сам, видит всё открытым
  if (L.cover.goals && L.cover.goals.some((g) => Array.isArray(g) && g[2])) {
    const G = L.cover.goals, n = G.length, k = SELF ? n : Math.max(0, Math.min(state().step || 0, n)), at = (id) => slides.findIndex((x) => x.id === id);
    const seen = new Set(); // две цели одного слайда (Git #1: «вернуть файл» и «.gitignore»): у второй строки название из цели, а не повтор
    // слева короткое название темы — заголовок её слайда («Типы в функциях»), справа главное одной строкой (26.11, Кирилл:
    // «читать неудобно и некрасиво, текст слипшийся»): длинное умение с обложки здесь не повторяем, «К слайду» — только ученику
    const names = G.map((g) => { const go = at(g[1]), own = go >= 0 && slides[go].title ? removeTags(slides[go].title) : '', name = own && !seen.has(own) ? own : goalText(g).replace(/`/g, ''); seen.add(own); return name; });
    // колонка названий по самому длинному из них (27.11, Кирилл про JavaScript #15: названия переносились в колонке 330px,
    // справа пустовало, а кнопки внизу обрезались): не шире 46% строки; при пяти пунктах и больше или длинном заголовке строки плотнее
    const nameW = Math.min(640, Math.max(220, Math.max(...names.map((t) => t.length)) * 17 + 8));
    return '<div class="closing check fin-end' + (n >= 5 || String(e.h1 || '').length > 24 ? ' many' : '') + '"><span class="tag">' + esc(TR.name.toUpperCase()) + ' #' + NO + ' / ИТОГ</span><h1>' + (e.h1 || 'Что мы прошли') + '</h1>'
      + '<ol class="fin-list" data-fix="пункты" style="--fin-name:' + nameW + 'px">' + G.map((g, i) => { const go = at(g[1]), name = names[i];
        return '<li class="' + (i < k ? 'open' : 'wait') + (i === k - 1 ? ' now' : '') + '"><button type="button" class="fin-open" data-action="set-step" data-value="' + (i + 1) + '"' + (SELF ? ' disabled' : '') + '><span class="fin-n">' + (i + 1) + '</span><span class="fin-text"><b>' + esc(name) + '</b><span class="fin-gist">' + rich(g[2] || '') + '</span></span></button>'
          + (SELF && go >= 0 ? '<button class="secondary fin-go" data-action="goto" data-value="' + go + '">К слайду ' + (go + 1) + '</button>' : '') + '</li>'; }).join('') + '</ol>'
      + '<div class="fin-bar" data-fix="низ">' + (SELF ? '' : '<span class="key-hint' + (k < n ? '' : ' off') + '">Пробел: открыть следующий пункт</span>')
      + (e.links === false ? '' : '<div class="buttons">' + cabinetBtn('Домашнее задание в кабинете ↗', 'primary') + '</div>')
      + (e.next ? '<p class="lesson-note">Дальше: ' + esc(e.next) + '</p>' : '') + '</div></div>';
  }
  // Финал-эталон: те же цели, что на обложке, — «Проверьте себя». Не уверены — кнопка ведёт к слайду темы (goal[1] = id слайда).
  if (L.cover.goals) {
    const at = (id) => slides.findIndex((x) => x.id === id);
    return '<div class="closing check"><span class="tag">' + (L.look === 'pill' ? esc(TR.name) + ' #' + NO + ' · итог' : esc(TR.name.toUpperCase()) + ' #' + NO + ' / ИТОГ') + '</span><h1>' + (e.h1 || 'Проверьте себя') + '</h1><p>' + rich(e.p || 'Прочитайте каждый пункт и ответьте себе честно: получится сделать это без подсказки? Не уверены — вернитесь к слайду.') + '</p>'
      + '<ol class="check-list">' + L.cover.goals.map((g, i) => { const k = Array.isArray(g) ? at(g[1]) : -1; return '<li><span>' + (i + 1) + '</span><div>' + rich(goalText(g)) + '</div>' + (k >= 0 ? '<button class="secondary" data-action="goto" data-value="' + k + '">К слайду ' + (k + 1) + '</button>' : '') + '</li>'; }).join('') + '</ol>'
      + (e.links === false ? '' : '<div class="buttons" style="justify-content:center">' + cabinetBtn('Домашнее задание в кабинете ↗', 'primary') + '<a class="secondary" href="' + viewUrl('summary') + '" target="_blank" rel="noopener">Шпаргалка</a></div>')
      + (e.next ? '<p class="lesson-note">Дальше: ' + esc(e.next) + '</p>' : '') + '</div>';
  }
  return '<div class="closing"><div class="closing-mark">{ }</div><span class="tag">' + esc(TR.name.toUpperCase()) + ' #' + NO + ' / ГОТОВО</span><h1>' + e.h1 + '</h1><p>' + esc(e.p) + '</p><div class="end-tags">' + e.tags.map((t) => '<span>' + esc(t) + '</span>').join('') + '</div>'
    + (e.links === false ? '' : '<div class="buttons" style="justify-content:center">' + cabinetBtn('Домашнее задание в кабинете ↗', 'primary') + '<a class="secondary" href="' + viewUrl('summary') + '" target="_blank" rel="noopener">Шпаргалка</a></div>')
    + (e.next ? '<p class="lesson-note">Дальше: ' + esc(e.next) + '</p>' : '') + '</div>';
}
const viewUrl = (p) => '/view/?l=' + LID + '&p=' + p;

// ───────── Квиз и теория
// Порядок вариантов перемешивается заново при каждом открытии презентации,
// чтобы верный ответ не стоял всегда на одном месте. Пока страница открыта — порядок не меняется.
const QUIZ_ORDER = new WeakMap();
function quizOrder(s) {
  if (!QUIZ_ORDER.has(s)) {
    const order = s.choices.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    QUIZ_ORDER.set(s, order);
  }
  return QUIZ_ORDER.get(s);
}
const optLetter = (s, i) => String.fromCharCode(65 + quizOrder(s).indexOf(i));
window.mlLetter = (slide, i) => (slides[slide]?.choices ? optLetter(slides[slide], i) : String.fromCharCode(65 + i)); // «Мои ответы» (web/app/attend.js): буквы те же, что на слайде
function quiz(s, st) {
  const answered = Number.isInteger(st.answer);
  const again = st.poll ? '' : '<button class="small-btn" data-action="reset-answer">Ответить ещё раз ↺</button>';
  const hint = following ? 'Ответ покажет преподаватель.' : 'Выберите вариант: появится разбор.';
  // без кода разбор стоит под вариантами в своей рамке: до ответа в ней подсказка, после ответа разбор. Рамка и кнопка «ещё раз»
  // занимают одно и то же место в обоих состояниях
  // вопрос с кодом стоит по центру слайда (26.11, Кирилл: «снизу пустого пространства много… центрировать по вертикали»):
  // место под разбор занято сразу его же текстом (невидимым), поэтому при ответе ничего не сдвигается
  // 01.12 (Кирилл: подсказка «Выберите вариант» и разбор разной высоты, ответы прыгают): так же и у вопроса без кода
  const idle = '<div class="feedback pending' + (s.code ? '' : ' idle') + '"><span class="fb-hint">' + hint + '</span><span class="fb-text">Не совсем. ' + rich(s.explain) + '</span></div>' + again.replace('class="small-btn"', 'class="small-btn off" disabled tabindex="-1"');
  // у вопроса с кодом поле разбора одной высоты до ответа и после, при верном и неверном ответе: высоту держит невидимый
  // самый длинный вариант текста в той же клетке (иначе блок по центру слайда сдвигается на строку)
  const ghost = '<span class="fb-ghost" aria-hidden="true">Не совсем. ' + rich(s.explain) + '</span>';
  const my = pollMine(st);
  // после голосования st.answer у всех — верный вариант: ученику оценку даём по его ответу, не отвечал — только разбор
  const ok = TEACHER || !st.poll ? st.answer === s.correct : my === null ? null : my === s.correct;
  const after = '<div class="quiz-after" data-fix="разбор">' + (answered ? '<div class="feedback ' + (ok === false ? 'warn' : '') + ' held">' + '<span class="fb-text">' + (ok === null ? '' : ok ? '✓ Верно. ' : 'Не совсем. ') + rich(s.explain) + '</span>' + ghost + '</div>' + again : idle) + '</div>';
  const bar = pollBar(s, st);
  const n = s.choices.length, cols = n === 3 ? 3 : 2; // варианты без кода стоят плитками во всю ширину слайда: четыре это два ряда по два
  const options = '<div class="quiz-options" data-fix="варианты"' + (s.code ? '' : ' style="--cols:' + cols + ';--rows:' + Math.ceil(n / cols) + '"') + '>' + quizOrder(s).map((i, pos) => '<button class="answer-option ' + (answered ? (i === s.correct ? 'correct' : i === st.answer ? 'wrong' : '') : '') + (my !== null && my === i ? ' mine' : '') + (st.poll && st.poll.closed && st.poll.dist ? ' has-dist' : '')
    + '" data-action="answer" data-value="' + i + '"><b>' + String.fromCharCode(65 + pos) + '</b><span class="opt-t">' + phrase(s.choices[i], s.lang) + '</span>' + pollDist(st, i) + '</button>').join('') + '</div>';
  const question = '<h2 class="quiz-question">' + rich(s.question) + '</h2>'; // вопрос разминки приходит с `кодом`
  // Вопрос без кода: одна колонка. Справа показывать нечего, поэтому второй колонки нет: варианты во всю ширину,
  // разбор под ними на своём месте (место занято сразу: при ответе ничего не сдвигается)
  if (!s.code) return '<div class="quiz-grid plain">' + question + (bar || '') + options + after + '</div>';
  return '<div class="quiz-grid"><div class="quiz-left">' + question + (bar || '') + options + '</div>'
    + '<div class="quiz-right">' + codeBlock(s.code, { lang: s.lang, caption: s.file }) + after + '</div></div>';
}
// Теория по частям (s.focus): шаг k подсвечивает пункт k справа и его строки кода [от, до] слева, остальное приглушено.
// focus: [[1, 6], [8, 13], null] — null значит «весь код». Листается Пробелом / ↓, как шаги демо.
function theoryView(s, st = {}) {
  const F = s.focus, k = F ? Math.min(st.step || 0, F.length - 1) : -1, range = F ? F[k] : null;
  const links = s.links ? '<div class="buttons site-links">' + s.links.map((l, i) => '<a class="' + (i ? 'secondary' : 'primary') + '" href="' + l[1] + '" target="_blank" rel="noopener">' + esc(l[0]) + '</a>').join('') + '</div>' : '';
  const hint = F ? '<div class="focus-hint"><b>' + (k + 1) + ' / ' + F.length + '</b> ' + (following ? '' : k < F.length - 1 ? 'Пробел — следующая часть' : 'все части разобраны') + '</div>' : '';
  return '<div class="pair' + (F ? ' focusing' : '') + '"><div class="pane left"><div class="pane-heading">' + (s.codeTitle || (typeof s.code === 'string' && treeLines(s.code) ? 'ПАПКА' : TEXT_HEAD[textKind(s.code, s.lang || (L.track === 'git' ? 'sh' : ''))] || 'КОД')) + '</div>' + codeBlock(s.code, { lang: s.lang, caption: s.file, focus: range }) + links + hint + '</div><div class="pane right theory-pane"><div class="pane-heading">Главное</div>'
    + s.items.map((x, i) => '<div class="concept' + (F ? (i === k ? ' focus' : ' dim') : '') + '"><span>' + pad(i + 1) + '</span><div><h3>' + esc(x[0]) + '</h3><p>' + rich(x[1]) + '</p>' + term(x[2]) + '</div></div>').join('') + '</div></div>';
}
// «23 минуты», «21 минута», «25 минут» (27.11: движок сжимает практику под 90 минут, и на слайде было «24 минут»)
function minutesWord(n) { const a = Math.abs(Math.round(n)) % 100, b = a % 10; return a > 10 && a < 20 ? 'минут' : b === 1 ? 'минута' : b > 1 && b < 5 ? 'минуты' : 'минут'; }
// «Попробуйте сами» (try): короткое задание на 2–3 минуты сразу после объяснения.
// code — данные (перепишите), task — что сделать, how — заготовка с ___, expect — строки консоли, answer — решение (открывает преподаватель).
// Несколько файлов — несколько окон: code = [['utils.js', '…'], ['greet.js', '…']].
// focus [от, до] считается по строкам всех файлов подряд; файл вне диапазона приглушается целиком.
function codeBlock(code, opts = {}) {
  if (!Array.isArray(code)) return codeWindow(code, opts);
  let off = 0;
  return '<div class="code-stack">' + code.map(([cap, c]) => {
    const n = String(c).split('\n').length;
    let f = opts.focus;
    if (f) { f = [f[0] - off, f[1] - off]; if (f[1] < 1 || f[0] > n) f = [0, -1]; }
    off += n;
    // окна сжимаются вместе со стопкой — fitCode уменьшает шрифт, код не вылезает за слайд
    const lang = /\.html$/.test(cap) ? 'html' : /\.css$/.test(cap) ? 'css' : /\.(js|ts|jsx|tsx)$/.test(cap) ? undefined : opts.lang;
    return codeWindow(c, { ...opts, caption: cap, focus: f, lang });
  }).join('') + '</div>';
}
function tryView(s, st) {
  // file — файл, в котором пишем ответ (подпись окна «Как» и «Решение»); данные могут быть в нескольких файлах.
  // page + base (CSS-уроки): живая мини-страница — до ответа без него, после «Показать решение» — с ним; see — что проверить глазами.
  const lang = s.lang, cap = lang === 'sh' ? 'Terminal' : TR.file, file = s.file || cap; // sh — команды и ответ терминала (Git)
  const btn = st.open ? '<button class="secondary try-btn" data-action="try-close">Скрыть решение</button>' : '<button class="primary try-btn" data-action="try-open">Показать решение</button>';
  const dark = !document.body.classList.contains('light');
  // widths (адаптив, 16.11): одна страница в окнах разной ширины рядом — [[ширина, подпись, масштаб]]; @media срабатывают по-настоящему
  // act (события, 19.11): после решения страницу можно нажимать — обработчики из решения работают; тот же список act «нажимает» тест dom-tries
  // pageOpen (HTML-уроки, 18.11): решение — разметка, поэтому после «Показать решение» страница заменяется целиком
  const docOf = (zoom) => '<!doctype html><html><head><meta charset="utf-8"><style>' + (zoom ? 'html{zoom:' + zoom + '}' : '') + (s.base || '') + (dark ? s.baseDark || '' : '') + (st.open && !s.pageOpen ? s.answer : '') + '</style></head><body>' + (st.open && s.pageOpen ? s.pageOpen : s.page) + (s.scroll ? scrollDemo(s.scroll) : '') + (s.hover ? hoverDemo(s.hover) : '') + '</body></html>';
  const doc = s.page ? docOf(s.widths ? 0 : s.zoom || 1.5) : '';
  const fh = s.frameH || 300;
  const devs = s.widths ? '<div class="try-devs">' + s.widths.map(([w, label, z]) => '<div class="try-dev"><div class="try-dev-cap"><b>' + esc(label) + '</b><span>' + w + ' px</span></div><div class="browser" style="width:' + Math.round(w * z) + 'px;height:' + fh + 'px"><iframe class="pv" tabindex="-1" title="' + esc(label) + '" style="width:' + w + 'px;height:' + Math.round(fh / z) + 'px;zoom:' + z + ';flex:none" srcdoc="' + esc(doc) + '"></iframe></div></div>').join('') + '</div>' : '';
  const preview = s.page && s.widths ? '<div class="try-page"><div class="pane-heading"><span>СТРАНИЦА — ' + (st.open ? 'С РЕШЕНИЕМ' : 'СЕЙЧАС') + '</span><span>' + (s.hover ? 'наведение — само' : 'одна страница, разная ширина') + '</span></div>' + devs + '</div>'
    : s.page ? '<div class="try-page"><div class="pane-heading"><span>СТРАНИЦА — ' + (st.open ? 'С РЕШЕНИЕМ' : 'СЕЙЧАС') + '</span>' + (s.scroll ? '<span>прокручивается ↕</span>' : s.hover ? '<span>наведение — само</span>' : s.act ? '<span>' + (st.open ? 'нажимайте — страница живая' : 'нажимать — после решения') + '</span>' : '') + '</div><div class="browser' + (s.act && st.open ? ' live' : '') + '"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">index.html</span></div><iframe class="pv" tabindex="-1" title="Страница" srcdoc="' + esc(doc) + '"></iframe></div></div>' : '';
  // что делает каждая строка решения: lines = [[кусок кода, объяснение]]
  // где тесно (страница или несколько файлов слева) — объясняем комментариями в самом решении: answerNotes
  const linesRight = !!s.page || (Array.isArray(s.code) && s.code.length > 1);
  const linesBox = s.lines ? '<div class="try-say try-lines"><b>Что делает каждая строка</b><ul>' + s.lines.map(([c, t]) => '<li><code>' + hl(c, lang) + '</code><span>' + rich(t) + '</span></li>').join('') + '</ul></div>' : '';
  const check = s.expect && s.expect.length ? '<div class="try-check"><div class="caps">Проверка — в ' + (lang === 'sh' ? 'терминале' : 'консоли') + ' должно быть</div>' + s.expect.map((l) => '<code>' + esc(l) + '</code>').join('') + '</div>'
    : ''; // для страниц проверка видна глазами в окне «Страница» — отдельный блок не нужен
  return '<div class="pair try' + (s.page ? ' with-page' : '') + '"><div class="pane left"><div class="pane-heading">' + (s.codeTitle || (SELF && !Array.isArray(s.code) && !s.page ? 'Данные — перепишите в ' + esc(cap) : 'Данные')) + '</div>' + codeBlock(s.code, { caption: cap, lang })
    + preview + check + (st.open && s.lines && !linesRight ? linesBox : '') + '</div>'
    + '<div class="pane right"><div class="pane-heading">' + (SELF ? 'Задание' : 'Что вписать вместо ___ — отвечаем вслух') + '</div><div class="try-what"><b>Что</b><p>' + rich(s.task) + '</p></div>'
    + '<div class="try-how' + (st.open ? ' try-answer' : '') + '"><div class="try-head"><b>' + (st.open ? '✓ Решение' : s.how ? 'Как — вместо ___ своё' : 'Решение') + '</b>' + (following ? '' : btn) + '</div>'
    + (st.open && st.mine !== undefined ? '<div class="try-mine"><b>Ваш вариант</b><pre>' + String(st.mine).split('\n').map((l) => hl(l, lang)).join('\n') + '</pre></div>' : '')
    + (st.open ? codeWindow(s.answerNotes || s.answer, { caption: file, lang }) : s.how ? codeWindow(s.how, { caption: file, lang }) : '<div class="try-wait">' + (following ? 'Решение покажет преподаватель.' : SELF ? 'Сначала напишите сами в VS Code.' : 'Сначала ответы вслух.') + '</div>') + '</div>'
    // что сейчас на странице и почему — одна фраза под заготовкой (до / после решения)
    // после решения — что делает каждая строка (lines); у слайдов со страницей — справа, у остальных — слева, где есть место
    + (s.say ? '<p class="try-say"><b>' + (st.open ? 'Почему так' : 'Сейчас') + '</b>' + rich(s.say[st.open ? 1 : 0]) + '</p>' : '')
    + '</div></div>';
}
// Карточки-обзор: [заголовок, подпись, примеры через ·, описание, низ карточки, цвет]
function cardsView(s) {
  return '<div class="types-grid" style="grid-template-columns:repeat(' + (s.cols || s.cards.length) + ',minmax(0,1fr))">' + s.cards.map(([t, ru, ex, desc, foot, color]) => '<div class="type-card gen-card" style="--card:' + (color || 'var(--accent)') + '">'
    + '<div class="type-top"><b>' + esc(t) + '</b><span>' + esc(ru) + '</span></div><div class="type-ex">' + ex.split(' · ').map((x) => inlineCode(x)).join('') + '</div><p>' + rich(desc) + '</p>' + (foot ? '<div class="type-of">' + rich(foot) + '</div>' : '') + '</div>').join('') + '</div>';
}

// ───────── Пошаговое выполнение: переменные с типами + консоль
function runView(s, st) {
  const d = L.run[s.demo], total = d.steps.length;
  const idx = Math.max(0, Math.min(st.step || 0, total - 1)), t = d.steps[idx];
  const vars = t.vars.length ? t.vars.map(([name, val, type, mark]) => '<div class="vt-row ' + (mark || '') + '"><code class="vt-name">' + esc(name) + '</code><span class="vt-val">' + hlJS(val) + '</span>' + badge(type, type) + '</div>').join('') : '<div class="vt-empty">Переменных пока нет</div>';
  const prev = d.steps[idx - 1];
  const logs = t.logs.length ? t.logs.map(([text, type], i) => '<div class="log ' + (i === t.logs.length - 1 && prev && prev.logs.length < t.logs.length ? 'new' : '') + '"><span class="log-' + type + '">' + esc(text) + '</span>' + (type ? badge(type, type) : '') + '</div>').join('') : '<div class="log-empty">Пока пусто</div>';
  return '<div class="pair run-pair"><div class="pane left"><div class="pane-heading"><span>' + esc(d.file || TR.file) + '</span><span>Шаг ' + (idx + 1) + ' / ' + total + '</span></div>' + codeWindow(d.code, { active: [].concat(t.line) }) + stepButtons(idx, total) + '</div>'
    + '<div class="pane right"><div class="pane-heading"><span>ПАМЯТЬ И КОНСОЛЬ</span><span>что происходит</span></div><div class="mem-step">' + rich(t.label) + term(t.term) + '</div>'
    + '<div class="vt"><div class="caps">Переменные</div><div class="vt-grid' + (Math.max(...d.steps.map((x) => x.vars.length)) > 3 ? ' two' : '') + '">' + vars + '</div></div>'
    + '<div class="console-box"><div class="console-head"><span>Console</span><i>F12</i></div>' + logs + '</div></div></div>';
}

// ───────── Память: переменные (ярлыки) и объекты со ссылками
const REF_COLORS = ['#7956f7', '#1f9fd0', '#2caf8b', '#e0892c', '#d0569a', '#4f6bed'];
const refColor = (id) => REF_COLORS[(Number(id) - 1) % REF_COLORS.length] || REF_COLORS[0];
function memVal(v) {
  if (v && typeof v === 'object' && v.ref) return '<span class="m-ref" style="--c:' + refColor(v.ref) + '">→ #' + esc(v.ref) + '</span>';
  return '<span class="m-prim">' + hlJS(v) + '</span>';
}
function memoryView(s, st) {
  const d = L.memory[s.demo], total = d.steps.length;
  const idx = Math.max(0, Math.min(st.step || 0, total - 1)), t = d.steps[idx];
  const vars = t.vars.map(([name, val, mark]) => '<div class="m-var ' + (mark || '') + '"><code>' + esc(name) + '</code>' + memVal(val) + '</div>').join('') || '<div class="vt-empty">Пока пусто</div>';
  const heap = (t.heap || []).map((o) => '<div class="m-obj ' + (o.fresh ? 'fresh' : '') + '" style="--c:' + refColor(o.id) + '"><div class="m-obj-head"><b>#' + esc(o.id) + '</b><span>' + (o.kind === 'array' ? 'массив [ ]' : o.kind && o.kind !== 'object' ? esc(o.kind) : 'объект { }') + '</span></div>'
    + (o.props.length ? o.props.map(([k, v, mark]) => '<div class="m-prop ' + (mark || '') + '"><span class="k">' + esc(k) + '</span>' + memVal(v) + '</div>').join('') : '<div class="m-prop empty">пусто</div>') + '</div>').join('') || '<div class="m-heap-empty">Объектов пока нет</div>';
  const logs = t.logs && t.logs.length ? t.logs.map((l) => '<div class="log"><span class="log-string">' + esc(l) + '</span></div>').join('') : '<div class="log-empty">Пока пусто</div>';
  return '<div class="pair run-pair"><div class="pane left"><div class="pane-heading"><span>' + esc(d.file || TR.file) + '</span><span>Шаг ' + (idx + 1) + ' / ' + total + '</span></div>' + codeWindow(d.code, { active: [].concat(t.line) }) + stepButtons(idx, total) + '</div>'
    + '<div class="pane right"><div class="pane-heading"><span>ПАМЯТЬ</span><span>ярлыки → объекты</span></div><div class="mem-step">' + rich(t.label) + term(t.term) + '</div>'
    + '<div class="m-grid"><div class="m-col"><div class="caps">Переменные</div>' + vars + '</div><div class="m-col"><div class="caps">Объекты в памяти</div><div class="m-heap">' + heap + '</div></div></div>'
    + '<div class="console-box small"><div class="console-head"><span>Console</span><i>F12</i></div>' + logs + '</div></div></div>';
}

// ───────── DOM: дерево из HTML и подсветка найденного
function domTree(html, sel, all) {
  const doc = new DOMParser().parseFromString('<!doctype html><html><head></head><body>' + html + '</body></html>', 'text/html');
  let hits = [];
  try { hits = sel ? [...doc.querySelectorAll(sel)] : []; } catch (e) { hits = []; }
  if (!all) hits = hits.slice(0, 1);
  const label = (el) => {
    const id = el.id ? '<i class="t-id">#' + esc(el.id) + '</i>' : '';
    const cls = el.classList.length ? '<i class="t-cls">.' + esc([...el.classList].join('.')) + '</i>' : '';
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    const txt = own ? '<em>«' + esc(own.length > 22 ? own.slice(0, 21) + '…' : own) + '»</em>' : '';
    return '<span class="t-tag">' + el.tagName.toLowerCase() + '</span>' + id + cls + txt;
  };
  const walk = (el, depth) => '<div class="t-node ' + (hits.includes(el) ? 'hit' : '') + '" style="--d:' + depth + '"><span class="t-box">' + label(el) + (hits.includes(el) && all ? '<b class="t-n">' + (hits.indexOf(el)) + '</b>' : '') + '</span></div>' + [...el.children].map((c) => walk(c, depth + 1)).join('');
  return { html: '<div class="t-node root" style="--d:0"><span class="t-box"><span class="t-tag">document</span></span></div>' + walk(doc.body, 1), count: hits.length };
}
function treeView(s, st) {
  const d = L.tree[s.demo], total = d.steps.length;
  const idx = Math.max(0, Math.min(st.step || 0, total - 1)), t = d.steps[idx];
  const tree = domTree(d.html, t.sel, t.all);
  return '<div class="pair tree-pair"><div class="pane left"><div class="pane-heading"><span>index.html</span><span>ШАГ ' + (idx + 1) + ' / ' + total + '</span></div>' + codeWindow(d.html, { lang: 'html', active: [].concat(t.line || []) }) + stepButtons(idx, total) + '</div>'
    + '<div class="pane right"><div class="pane-heading"><span>DOM-ДЕРЕВО</span><span>' + (t.sel ? inlineCode(t.sel) + ' → найдено: ' + tree.count : 'так видит JavaScript') + '</span></div><div class="mem-step">' + rich(t.label) + term(t.term) + '</div><div class="t-tree">' + tree.html + '</div></div></div>';
}
// Живая страница в iframe: подсвечиваем найденное, выполняем действие шага
function pageDoc(html, css, step) {
  const mark = step.sel ? 'try{var L=document.querySelectorAll(' + JSON.stringify(step.sel) + ');var A=' + (step.all ? 'L.length' : 'Math.min(1,L.length)') + ';for(var i=0;i<A;i++){L[i].classList.add("__hl");' + (step.all ? 'L[i].setAttribute("data-n",i);' : '') + '}'
    // окошко страницы бывает низким, и найденное оставалось ниже края (02.01): подводим, только если его почти не видно
    + 'if(A){var a=L[0].getBoundingClientRect(),H=document.documentElement.clientHeight;if(H-a.top<Math.min(a.height,60))scrollTo(0,a.height+24>H?a.top-12:a.top-(H-a.height)/2);}}catch(e){}' : '';
  const run = step.apply ? 'try{' + step.apply + '}catch(e){}' : '';
  // страница-пример живёт в своём окне и переменных слайда не видит: цвет компании передаём ей готовым значением
  const tone = getComputedStyle(document.body), hl = tone.getPropertyValue('--accent').trim() || '#000', onHl = tone.getPropertyValue('--on-accent').trim() || '#fff';
  return '<!doctype html><html><head><meta charset="utf-8"><style>html{zoom:' + (step.zoom || 1.2) + '}body{margin:0;padding:22px;font:16px/1.5 Inter,system-ui,sans-serif;color:#1d1f24;background:#fff}'
    + '.__hl{box-shadow:0 0 0 3px ' + hl + ',0 0 0 8px color-mix(in srgb,' + hl + ' 40%,transparent)!important;border-radius:6px;position:relative;animation:__p 1.2s ease}.__hl[data-n]::after{content:attr(data-n);position:absolute;top:-10px;right:-10px;background:' + hl + ';color:' + onHl + ';font:700 11px/18px monospace;min-width:18px;text-align:center;border-radius:9px}@keyframes __p{0%{box-shadow:0 0 0 3px ' + hl + ',0 0 0 18px transparent}}'
    + (css || '') + '</style></head><body>' + html + '<script>' + run + mark + '<\/script></body></html>';
}
function domView(s, st) {
  const d = L.dom[s.demo], total = d.steps.length;
  const idx = Math.max(0, Math.min(st.step || 0, total - 1)), t = d.steps[idx];
  const applied = d.steps.slice(0, idx + 1).map((x) => x.apply || '').filter(Boolean).join(';');
  const prev = d.steps[idx - 1];
  const logs = t.logs && t.logs.length ? t.logs.map(([text, type], i) => '<div class="log ' + (i === t.logs.length - 1 && prev && (prev.logs || []).length < t.logs.length ? 'new' : '') + '"><span class="log-' + (type || 'string') + '">' + esc(text) + '</span>' + (type ? badge(type, type) : '') + '</div>').join('') : '<div class="log-empty">Пока пусто</div>';
  return '<div class="pair dom-pair"><div class="pane left"><div class="pane-heading"><span>' + esc(d.file || (TR.lang === 'js' ? TR.file : 'script.js')) + '</span><span>Шаг ' + (idx + 1) + ' / ' + total + '</span></div>' + codeWindow(d.code, { active: [].concat(t.line || []) }) + stepButtons(idx, total) + '</div>'
    + '<div class="pane right"><div class="pane-heading"><span>СТРАНИЦА И КОНСОЛЬ</span><span>' + esc(d.page || 'index.html') + '</span></div><div class="mem-step">' + rich(t.label) + term(t.term) + '</div>'
    + '<div class="browser"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">' + esc(d.page || 'index.html') + '</span></div><iframe class="pv" tabindex="-1" title="Страница" srcdoc="' + esc(pageDoc(d.html, d.css, Object.assign({}, t, { apply: applied }))) + '"></iframe></div>'
    + '<div class="console-box small"><div class="console-head"><span>Console</span><i>F12</i></div>' + logs + '</div></div></div>';
}

// Код → страница по шагам (HTML&CSS). Шаг: code, lang, html, css, tab наследуются от прошлых шагов;
// line, sel, all, label, term — только свои. html по умолчанию = code (если lang html).
function pageView(s, st) {
  const d = L.page[s.demo], total = d.steps.length;
  const idx = Math.max(0, Math.min(st.step || 0, total - 1)), t = d.steps[idx];
  const cur = Object.assign({ lang: 'html' }, d, ...d.steps.slice(0, idx + 1).map((x) => ({ code: x.code, lang: x.lang, html: x.html, css: x.css, tab: x.tab, file: x.file })).map((x) => Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined))));
  const html = cur.html ?? (cur.lang === 'html' ? cur.code : '');
  // подпись шага — под кодом или (sayRight: длинный код, короткая страница) справа над браузером
  const say = '<div class="mem-step">' + rich(t.label) + term(t.term) + '</div>';
  return '<div class="pair page-pair"><div class="pane left"><div class="pane-heading"><span>' + esc(cur.file || (cur.lang === 'css' ? 'style.css' : 'index.html')) + '</span><span>Шаг ' + (idx + 1) + ' / ' + total + '</span></div>' + codeWindow(cur.code, { lang: cur.lang, caption: cur.file, active: [].concat(t.line || []) }) + (d.sayRight ? '' : say) + stepButtons(idx, total) + '</div>'
    + '<div class="pane right"><div class="pane-heading"><span>' + esc(d.heading || 'ЧТО ПОКАЖЕТ БРАУЗЕР') + '</span><span>' + esc(cur.addr || 'index.html') + '</span></div>' + (d.sayRight ? say : '')
    + '<div class="browser"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">' + esc(cur.tab || cur.addr || 'index.html') + '</span></div><iframe class="pv" tabindex="-1" title="Страница" srcdoc="' + esc(pageDoc(html, cur.css, { sel: t.sel, all: t.all, zoom: d.zoom || 1.3 })) + '"></iframe></div></div></div>';
}

// ───────── Живая страница: настоящий код работает в iframe, клики и ввод — по-настоящему
function playDoc(d) {
  const bridge = 'var __send=function(t,k){parent.postMessage({__ml:1,text:t,kind:k},"*")};'
    + 'var __fmt=function(x){if(x===null)return"null";if(x===undefined)return"undefined";if(x&&x.nodeType===1)return"<"+x.tagName.toLowerCase()+">";if(Array.isArray(x))return"["+x.join(", ")+"]";return String(x)};'
    + 'console.log=function(){var a=[].slice.call(arguments);__send(a.map(__fmt).join(" "),typeof a[0]==="number"?"number":typeof a[0]==="boolean"?"boolean":(a[0]&&a[0].nodeType===1)?"element":"string")};'
    + 'window.onerror=function(m){__send(String(m),"error")};'
    + 'document.addEventListener("keydown",function(e){var t=e.target;if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"))return;if(/^(ArrowLeft|ArrowRight|PageUp|PageDown)$/.test(e.key)){e.preventDefault();parent.postMessage({__ml:1,key:e.key},"*")}});';
  return '<!doctype html><html><head><meta charset="utf-8"><style>html{zoom:' + (d.zoom || 1.25) + '}body{margin:0;padding:22px;font:16px/1.5 Inter,system-ui,sans-serif;color:#1d1f24;background:#fff}' + (d.css || '') + '</style></head><body>' + d.html
    + '<script>' + bridge + '<\/script><script>' + (d.realCode || d.code) + '<\/script></body></html>';
}
function playConsole(st, d) {
  const logs = st.logs.length ? st.logs.slice(-6).map(([t, k]) => '<div class="log"><span class="log-' + k + '">' + esc(t) + '</span>' + (k && k !== 'string' ? badge(k, k) : '') + '</div>').join('') : '<div class="log-empty">' + esc(d.hint || 'Кликните на странице') + '</div>';
  return '<div class="console-box small" id="playConsole"><div class="console-head"><span>Console</span><i>' + st.logs.length + '</i></div>' + logs + '</div>';
}
function playView(s, st) {
  const d = L.play[s.demo];
  st.logs = st.logs || [];
  return '<div class="pair play-pair"><div class="pane left"><div class="pane-heading"><span>' + esc(d.file || (TR.lang === 'js' ? TR.file : 'script.js')) + '</span><span>работает по-настоящему</span></div>' + codeWindow(d.code, { active: [] }) + '</div>'
    + '<div class="pane right"><div class="pane-heading"><span>СТРАНИЦА — МОЖНО КЛИКАТЬ</span><button class="small-btn" data-action="play-reset">↺ Сначала</button></div>'
    + (s.say ? '<div class="mem-step">' + rich(s.say) + term(s.term) + '</div>' : '')
    + '<div class="browser play-browser"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">' + esc(d.page || 'index.html') + '</span></div><iframe class="pv play-frame" title="Живая страница" srcdoc="' + esc(playDoc(d)) + '"></iframe></div>'
    + playConsole(st, d) + '</div></div>';
}
window.addEventListener('message', (e) => {
  const m = e.data;
  if (!m || !m.__ml || e.origin !== location.origin) return; // чужая страница, открывшая урок, прислала бы сюда свой HTML
  if (m.key) { if (m.key === 'ArrowRight' || m.key === 'PageDown') go(current + 1); else go(current - 1); return; }
  const s = slides[current];
  if (s.type !== 'play') return;
  const st = state();
  st.logs = st.logs || [];
  st.logs.push([m.text, m.kind]);
  const d = L.play[s.demo];
  const box = document.getElementById('playConsole');
  if (box) box.outerHTML = playConsole(st, d);
  if (d.flash) {
    const lines = stage.querySelectorAll('.code-line');
    let range = Array.isArray(d.flash) ? d.flash : null;
    if (!range) { const key = Object.keys(d.flash).find((k) => m.text.startsWith(k)); range = key ? d.flash[key] : null; }
    const list = range ? Array.from({ length: range[range.length - 1] - range[0] + 1 }, (_, i) => range[0] + i) : [];
    list.forEach((n) => { const el = lines[n - 1]; if (el) { el.classList.remove('flash-line'); void el.offsetWidth; el.classList.add('flash-line'); } });
  }
});

// ───────── Функция-машинка: аргументы → параметры → тело → return
// s.fn = { name, params, body (строки тела), calls: [[арг…]], run: (…арг) => [результат как в коде, тип] }
function machineView(s, st) {
  const f = s.fn, i = st.pick ?? 0, args = f.calls[i];
  const [res, type] = f.run(...args);
  const decl = 'function ' + f.name + '(' + f.params.join(', ') + ') {\n' + f.body.map((l) => '  ' + l).join('\n') + '\n}';
  const call = f.name + '(' + args.map((a) => (typeof a === 'string' ? '"' + a + '"' : String(a))).join(', ') + ')';
  return '<div class="mc-wrap"><div class="mc-left"><div class="pane-heading"><span>ОБЪЯВЛЕНИЕ</span><span>один раз</span></div>' + codeWindow(decl) + '<div class="pane-heading"><span>ВЫЗОВЫ</span><span>сколько угодно</span></div><div class="conv-picks">'
    + f.calls.map((c, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + hlJS(f.name + '(' + c.map((a) => (typeof a === 'string' ? '"' + a + '"' : String(a))).join(', ') + ')') + '</button>').join('') + '</div></div>'
    + '<div class="mc-right"><div class="mc-in">' + f.params.map((p, k) => '<div class="mc-slot"><span class="mc-arg">' + hlJS(args[k] === undefined ? 'undefined' : typeof args[k] === 'string' ? '"' + args[k] + '"' : String(args[k])) + '</span><b>→</b><code>' + esc(p) + '</code></div>').join('') + '</div>'
    + '<div class="mc-box"><div class="mc-name">' + esc(f.name) + '</div><pre>' + f.body.map((l) => hlJS(l)).join('\n') + '</pre></div>'
    + '<div class="mc-out"><span class="caps">return</span><code>' + hlJS(res) + '</code>' + badge(type, type) + '</div>'
    + '<div class="mc-call">' + inlineCode('const result = ' + call + ';') + '</div></div></div>';
}

// ───────── Трассировка цикла: каждый проход — строка таблицы
// s.trace = { code, cols: [...], rows: [{ line, cells: [...], ok: true|false, log, note }] }
function traceView(s, st) {
  const t = s.trace, total = t.rows.length;
  const idx = Math.max(0, Math.min(st.step || 0, total - 1)), row = t.rows[idx];
  const rows = t.rows.slice(0, idx + 1).map((r, k) => '<tr class="' + (k === idx ? 'now' : '') + (r.ok === false ? ' stop' : '') + '">' + r.cells.map((c) => '<td>' + hlJS(String(c)) + '</td>').join('') + '</tr>').join('');
  const logs = t.rows.slice(0, idx + 1).filter((r) => r.log !== undefined).map((r) => '<div class="log"><span class="log-' + (r.logType || 'string') + '">' + esc(r.log) + '</span></div>').join('') || '<div class="log-empty">Пока пусто</div>';
  return '<div class="pair tr-pair"><div class="pane left"><div class="pane-heading"><span>' + esc(t.file || TR.file) + '</span><span>Шаг ' + (idx + 1) + ' / ' + total + '</span></div>' + codeWindow(t.code, { active: [].concat(row.line) }) + stepButtons(idx, total) + '</div>'
    + '<div class="pane right"><div class="pane-heading"><span>ТРАССИРОВКА</span><span>каждый проход — строка</span></div><div class="mem-step">' + rich(row.note) + term(row.term) + '</div>'
    + '<div class="tr-table"><table><tr>' + t.cols.map((c) => '<th>' + hlJS(c) + '</th>').join('') + '</tr>' + rows + '</table></div>'
    + '<div class="console-box small"><div class="console-head"><span>Console</span><i>F12</i></div>' + logs + '</div></div></div>';
}

// ───────── Конвейер методов массива: элемент за элементом через функцию
// L.belt[demo] = { code, method, items: [...], rets: [...], result, init?, lines: { start, cb, end }, labels?, logs? }
// method: forEach | map | filter | reduce | find | findIndex | some | every. rets — что вернула функция для каждого элемента
// (для reduce — новый acc). Остановка find/some/every — сама, по первому подходящему.
const BELT_STOP = { find: (r) => r === 'true', findIndex: (r) => r === 'true', some: (r) => r === 'true', every: (r) => r === 'false' };
function beltRun(b) {
  const stop = BELT_STOP[b.method];
  let last = b.items.length - 1;
  if (stop) { const k = b.rets.findIndex(stop); if (k >= 0) last = k; }
  return last;
}
function beltView(s, st) {
  const b = L.belt[s.demo], m = b.method, last = beltRun(b), total = last + 3;
  const idx = Math.max(0, Math.min(st.step || 0, total - 1));
  const cur = idx - 1, final = idx === total - 1;
  const L2 = b.lines || {};
  const line = idx === 0 ? L2.start : final ? L2.end : L2.cb;
  const ret = (k) => b.rets[k];
  const kept = (k) => (m === 'filter' ? ret(k) === 'true' : true);
  const chips = b.items.map((x, k) => {
    let cls = 'wait';
    if (k <= Math.min(cur, last) || (final && k <= last)) cls = 'done';
    if (k === cur && !final) cls = 'now';
    if (k > last && (final || cur >= last)) cls = 'skip';
    if (m === 'filter' && (cls === 'done' || cls === 'now') && ret(k) === 'false') cls += ' drop';
    if (BELT_STOP[m] && k === last && (cls === 'done' || cls === 'now') && BELT_STOP[m](ret(k))) cls += ' hit';
    return '<div class="bl-chip ' + cls + '"><code>' + hlJS(x) + '</code><i>' + k + '</i></div>';
  }).join('');
  const seen = final ? last : Math.min(cur, last);
  let out = '';
  if (m === 'map') out = b.rets.slice(0, seen + 1).map((r) => '<div class="bl-chip done new"><code>' + hlJS(r) + '</code></div>').join('');
  else if (m === 'filter') out = b.items.slice(0, seen + 1).filter((_, k) => kept(k)).map((x) => '<div class="bl-chip done new"><code>' + hlJS(x) + '</code></div>').join('');
  else if (m === 'reduce') out = '<div class="bl-acc"><span class="caps">' + (b.acc || 'acc') + '</span><code>' + hlJS(seen < 0 ? b.init : b.rets[seen]) + '</code></div>';
  else if (m === 'forEach') out = '<div class="bl-note">forEach ничего не собирает — только делает действие</div>';
  else if (final) out = '<div class="bl-acc"><span class="caps">вернул</span><code>' + hlJS(b.result) + '</code></div>';
  else out = '<div class="bl-note">' + (seen < 0 ? 'ищем…' : 'проверено: ' + (seen + 1) + ' из ' + b.items.length) + '</div>';
  if (!out) out = '<div class="bl-note">пока пусто</div>';
  const now = !final && cur >= 0 && cur <= last;
  const arg = now ? b.items[cur] : '…';
  const r = now ? ret(cur) : '…';
  const accIn = m === 'reduce' && now ? (cur === 0 ? b.init : b.rets[cur - 1]) : null;
  const fn = '<div class="bl-fn"><div class="bl-fn-code">' + hlJS(b.fn) + '</div><div class="bl-fn-io">'
    + (accIn !== null ? '<span class="bl-in">' + (b.acc || 'acc') + ' = ' + hlJS(accIn) + '</span>' : '')
    + '<span class="bl-in">' + hlJS(b.param || 'item') + ' = ' + hlJS(arg) + '</span><b>→</b><span class="bl-ret ' + (r === 'true' ? 'yes' : r === 'false' ? 'no' : '') + '">' + hlJS(r) + '</span></div></div>';
  const what = { forEach: 'выполнить для каждого', map: 'новый массив из ответов', filter: 'только где true', reduce: 'свернуть в одно значение', find: 'первый, где true', findIndex: 'индекс первого true', some: 'хоть один true?', every: 'все true?' }[m];
  let label = b.labels && b.labels[idx];
  if (!label) {
    if (idx === 0) label = '`' + m + '` сам переберёт массив и вызовет функцию для каждого элемента. Цикл писать не нужно.';
    else if (final) label = m === 'forEach' ? '`forEach` вернёт `undefined` — он для действий, не для результата.' : 'Готово: `' + b.result + '`. Исходный массив не изменился.';
    else {
      const x = '`' + b.items[cur] + '`', y = '`' + ret(cur) + '`';
      label = { forEach: 'Элемент ' + x + ' — функция выполнила действие.', map: 'Элемент ' + x + ' → функция вернула ' + y + ' → кладём в новый массив.', filter: 'Для ' + x + ' функция вернула ' + y + (ret(cur) === 'true' ? ' — оставляем.' : ' — выбрасываем.'), reduce: (b.acc || 'acc') + ' = `' + accIn + '`, элемент ' + x + ' → новое ' + (b.acc || 'acc') + ' = ' + y + '.', find: ret(cur) === 'true' ? 'Нашли ' + x + '! Дальше не ищем.' : x + ' — не подходит, идём дальше.', findIndex: ret(cur) === 'true' ? 'Нашли на индексе ' + cur + '. Стоп.' : x + ' — не подходит.', some: ret(cur) === 'true' ? 'Есть ' + y + ' — одного хватит. Стоп, ответ `true`.' : x + ' → `false`, проверяем дальше.', every: ret(cur) === 'false' ? 'Один `false` — всё, ответ `false`. Стоп.' : x + ' → `true`, проверяем дальше.' }[m];
    }
  }
  const logs = (b.logs || []).filter((l) => l[0] <= idx).map((l) => '<div class="log"><span class="log-' + (l[2] || 'string') + '">' + esc(l[1]) + '</span></div>').join('');
  return '<div class="pair bl-pair"><div class="pane left"><div class="pane-heading"><span>' + esc(b.file || TR.file) + '</span><span>Шаг ' + (idx + 1) + ' / ' + total + '</span></div>' + codeWindow(b.code, { active: [].concat(line || []) }) + stepButtons(idx, total) + '</div>'
    + '<div class="pane right"><div class="pane-heading"><span>' + esc(m.toUpperCase()) + '</span><span>' + esc(what) + '</span></div><div class="mem-step">' + rich(label) + '</div>'
    + '<div class="bl-stage"><div class="bl-caps caps">массив</div><div class="bl-row">' + chips + '</div>' + fn
    + '<div class="bl-caps caps">' + (m === 'reduce' ? 'накопитель' : m === 'map' || m === 'filter' ? 'новый массив' : 'результат') + (final ? ' · <b>' + esc(b.result) + '</b>' : '') + '</div><div class="bl-row out">' + out + '</div></div>'
    + (b.logs ? '<div class="console-box small"><div class="console-head"><span>Console</span><i>F12</i></div>' + (logs || '<div class="log-empty">Пока пусто</div>') + '</div>' : '') + '</div></div>';
}

// ───────── Угадайка и лаборатория
// ───────── «Печатаем код» (29.11, Кирилл: «новый вид слайда к каждому навыку с кодом: напечатайте код за столько-то времени, и чтобы
// всё фиксировалось. Тогда потребность учиться быстрее писать появится у всех»). Один слайд в начале практики: коды тем урока по очереди
// (из объяснений — слайдов theory, без комментариев и выравнивания), у каждого свой таймер. Ученик набирает в поле под кодом: совпавшее
// зелёное, ошибка красная. Время вышло или набрал — результат уходит на сервер (знаков в минуту, ошибки), ученик видит свой прошлый.
// На трансляции «Старт» и «Дальше» жмёт преподаватель, у учеников таймер идёт с момента, как пришёл «Старт»; в практике и «сам» — каждый сам.
// <type-snippet> — от этой метки до парной сервер берёт текст и выполняет у себя (server/services/speed.js): «Печать кода» в кабинете
// режет код теми же правилами, что слайд «Печатаем код». Внутри только чистые функции без обращений к странице; метки не убирать
function typeCut(line, mark) { // комментарий с mark вне кавычек
  let q = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (line.startsWith(mark, i) && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}
function typeSnippet(code, sh) {
  const src = String(code || '').replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  let lines = src.split('\n').map((l) => typeCut(typeCut(l, '//'), '# ').replace(/\s+$/, '')).filter((l) => l.trim() && !/[←→…✓✗]/.test(l)); // стрелки, «…», галочки — пояснения на слайде, не код
  // терминал: только команды после «$» (и продолжения строки «\»), без вывода
  if (lines.some((l) => /^\s*\$ /.test(l))) lines = lines.filter((l, i) => /^\s*\$ /.test(l) || (i && /\\$/.test(lines[i - 1]))).map((l) => l.replace(/^\s*\$ /, ''));
  else if (sh) return '';
  if (!lines.length) return '';
  const ind = Math.min(...lines.map((l) => l.match(/^\s*/)[0].length));
  lines = lines.map((l) => l.slice(ind).replace(/^(\s*)(.*)$/, (m, a, b) => a + b.replace(/ {2,}/g, ' ')));
  // самый длинный кусок с начала, где закрыты скобки и теги: до 5 строк и 200 знаков — недописанный блок печатать незачем
  const VOID = /^(br|hr|img|input|meta|link|source|area|col|embed|wbr)$/i;
  const closed = (t) => {
    let n = 0; const bare = t.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');
    for (const c of bare) { if ('({['.includes(c)) n++; else if (')}]'.includes(c)) n--; }
    let tags = 0; for (const m of t.matchAll(/<(\/?)([a-zA-Z][\w-]*)[^>]*?(\/?)>/g)) if (!m[3] && !VOID.test(m[2])) tags += m[1] ? -1 : 1;
    return n === 0 && tags === 0;
  };
  let best = '';
  for (let k = 1; k <= Math.min(5, lines.length); k++) { const t = lines.slice(0, k).join('\n'); if (t.length > 200) break; if (closed(t)) best = t; }
  return best.length >= 12 ? best : '';
}
// сравнение без отступов в начале строк: Tab, два или четыре пробела — не ошибка
const typeNorm = (t) => String(t).replace(/\r/g, '').split('\n').map((l) => l.replace(/^\s+/, '')).join('\n');
// </type-snippet>
let TYPE_ITEMS = null;
function typeItems() {
  if (slides[current].project) return PJ.d ? PJ.d.items : [];
  if (TYPE_ITEMS) return TYPE_ITEMS;
  const seen = new Set();
  TYPE_ITEMS = slides.filter((x) => x.type === 'theory' && x.code).map((x) => ({ code: typeSnippet(x.code, L.track === 'git'), section: x.section || '', lang: L.track === 'git' ? 'sh' : x.lang || 'js', file: typeof x.code === 'string' ? x.file : '', tag: x.tag || x.section || '', title: x.title || '' }))
    .filter((x) => x.code && !treeLines(x.code) && !seen.has(x.code) && seen.add(x.code)).slice(0, 5) // дерево папок — не код, его не печатают
    .map((x) => ({ ...x, sec: Math.min(150, Math.max(30, Math.ceil(typeNorm(x.code).length / 1.4 / 5) * 5)) })); // ~85 знаков в минуту: темп новичка
  return TYPE_ITEMS;
}
// 30.11 (Кирилл по снимку TypeScript #3: «учителю не нужно печатать… подсветка красивая у учеников… прогресс учеников на этом слайде…
// время, чтобы учитель задавал сам»): у преподавателя поля нет — время на код (− / +), «Старт» и «Закончить», кто из присутствующих
// сколько набрал (по алфавиту, без мест: соревнование только с собой). С 02.12 нет и кода: только ход учеников (typeLeadView).
// Ученик печатает сам: ещё не набранное — цвета кода приглушённо, набранное верно — в полную силу, ошибка — красным, мигает курсор.
// Время у учеников — из выбора преподавателя (st.tySec), запуск — st.tyRun (у каждого «Старта» свой номер: «Ещё раз» начинает заново).
const TYPE = { i: -1, run: '', text: '', at: 0, errors: 0, res: {}, focus: false, tick: 0, sentAt: 0, sendT: 0, board: null, bw: 0 };
const typeSec = (st, i) => (st.tySec && st.tySec[i]) || typeItems()[i].sec;
const typeLead = () => TEACHER && !SELF; // преподаватель ведёт слайд: сам не печатает
// 01.12 (Кирилл: «как на слайдах „ТЕМА 5 ИЗ 5“: затемнённый код, и ученики печатали поверх… не могли вставить или обмануть…
// элемент привычный для учеников редактора»): шапка — тема, откуда код; код — в окне редактора, как на слайде темы; ученик печатает
// прямо поверх бледного кода (поле ввода невидимое и лежит поверх), внизу полоса как в VS Code. Вставка и подмена не проходят.
function typeHead(s, st) {
  if (s.project) return projectHead(s, st);
  const items = typeItems(), it = items[Math.min(st.tyi || 0, Math.max(0, items.length - 1))];
  if (!it) return head(s);
  // у преподавателя подписи нет (02.12): что происходит, видно по самому слайду, а высота нужна плиткам учеников
  return '<div class="intro"><span class="tag">' + labelOf({ tag: 'печатаем · ' + it.tag }, current) + '</span><h2>' + it.title + '</h2>'
    + (typeLead() ? '' : '<p>Код из этой темы: печатайте прямо поверх бледного.</p>') + '</div>';
}
// пояснение слайда — одно на все уроки (в уроках осталось «в поле под ним»)
function typeSelf(s) { return s?.project ? 'Проект пишут с нуля по шагам: сначала команды терминала, потом код. Над каждым шагом сказано, что он делает и зачем нужен. Нажмите «Старт» и печатайте поверх бледного образца, пока идёт время. Закончили шаг: сразу видно, что заработало.' + (s.self ? ' ' + s.self : '') : 'Печатайте прямо поверх бледного кода, пока идёт время: набранное загорается цветами кода, ошибка — красным. Отступы в начале строк можно не ставить, исправлять — Backspace. Вставить готовый код не получится. Результат — знаков в минуту: в следующий раз сравните с собой.'; }
const TYPE_LANG = { js: 'JavaScript', css: 'CSS', html: 'HTML', sh: 'Терминал', bash: 'Терминал', conf: 'Настройки', text: '' };
const typeLang = (it) => (/\.tsx?$/.test(it.file || '') ? 'TypeScript' : /\.prisma$/.test(it.file || '') ? 'Prisma' : TYPE_LANG[it.lang]);
// строки typePaint — в строки окна с номерами (подсветка закрывается в конце каждой строки, перевод строки внутри разметки не бывает)
const typeLines = (it, typed) => typePaint(it.code, typed, it.lang, it.rows).split('\n').map((l, n) => '<span class="code-line"><span class="line-no">' + (n + 1) + '</span><span>' + (l || ' ') + '</span></span>').join('');
function typeEditor(it, typed, cls, inner, foot) {
  const cap = it.file || (it.lang === 'html' ? 'index.html' : it.lang === 'css' ? 'style.css' : it.lang === 'sh' ? 'Terminal' : TR.file);
  return '<div class="code-window tp-ed' + (/^(sh|bash)$/.test(it.lang) ? ' is-term' : '') + cls + '" id="tpEd"><div class="code-head"><span><span class="dots"><i></i><i></i><i></i></span></span><span>' + esc(cap) + '</span></div>'
    + '<div class="tp-body"><pre class="code-pre tp-code' + (typed === null ? '' : ' tp-typing') + '" id="tpCode" aria-hidden="' + (typed !== null) + '">' + typeLines(it, typed) + '</pre>' + (inner || '') + '</div>' + (foot || '') + '</div>';
}
// полоса внизу окна, как в VS Code: где курсор, ошибки, язык; до «Старт» — что делать
function typeStatus(it, lead) {
  // 01.12: вторая подсказка — клавиатура осталась на русском (на телефоне язык меняют на самой клавиатуре, сочетаний клавиш там нет)
  if (TYPE.warn) return '<span class="tp-warn">' + (TYPE.warn === 'ru' ? 'Русская раскладка: переключите на английскую' + (matchMedia('(pointer: coarse)').matches ? '' : ' (Windows: Alt+Shift, Mac: Ctrl+Пробел)') : 'Вставлять нельзя — только печатать') + '</span><span>' + typeLang(it) + '</span>';
  if (!lead && !TYPE.res[TYPE.i]) return '<span>' + (following ? 'Прочитайте код. Время пойдёт по «Старт» преподавателя' : 'Прочитайте код и нажмите «Старт»') + '</span><span>' + typeLang(it) + '</span>';
  const rows = typeNorm(TYPE.text).split('\n');
  return '<span>Стр. ' + rows.length + ', стлб. ' + (rows[rows.length - 1].length + 1) + '</span><span>' + (TYPE.errors ? 'Ошибок: ' + TYPE.errors : 'Без ошибок') + '</span><span>' + typeLang(it) + '</span>';
}
// Проект урока (01.01, SPEC.md §7.40, §7.44; Кирилл: «то, что печатают, были реальными проектами… которые собираются»). У слайда type есть
// project (название). С 02.01 печатают прямо здесь («не на отдельной странице… с нуля прописывали команду, затем код, и так по частям на
// время»): первая часть это команды терминала, дальше код по шагам проекта, справа то, что из него уже работает. Время, «Старт» и доска
// класса те же, что у «Печатаем код». Части, цвета и рамку готовит web/project/slide.js. Урок без проекта печатает код своих тем.
const PJ = { d: null, busy: false, err: false };
// щёлкнули по проекту в рамке, и клавиши уходят ему: стрелки и пульт всё равно листают слайды (если проект сам их не занял)
const PJ_KEYS = '<!doctype html><script>addEventListener("keydown",function(e){var t=e.target;if(!e.defaultPrevented&&!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&/^(ArrowLeft|ArrowRight|PageUp|PageDown)$/.test(e.key))parent.postMessage({pjKey:e.key},"*")})<\/script>';
window.addEventListener('message', (e) => {
  if (!e.data?.pjKey || e.source !== document.querySelector('.pj-see iframe')?.contentWindow) return;
  go(current + (/Right|Down/.test(e.data.pjKey) ? 1 : -1));
});
function projectLoad() {
  if (PJ.d || PJ.busy || exploring) return;
  PJ.busy = true;
  import('/project/slide.js').then((m) => m.loadParts(LID, PJ_KEYS)).then((d) => { PJ.d = d; PJ.err = false; }, () => { PJ.err = true; setTimeout(() => { if (slides[current].project) projectLoad(); }, 5000); })
    .then(() => { PJ.busy = false; if (slides[current].project) { delete KEEP[current]; render(false); } });
}
const projectOver = (st) => !!PJ.d && (st.tyi || 0) >= PJ.d.items.length; // все части позади: итог
function projectHead(s, st) {
  const d = PJ.d; if (!d) return head(s);
  const i = st.tyi || 0, it = d.items[i], tag = (t) => '<div class="intro pj-intro"><span class="tag">' + labelOf({ tag: t }, current) + '</span>';
  if (!it) return tag('проект урока') + '<h2>' + esc(d.title) + '</h2><p>Проект собран с нуля: попробуйте его в деле и заберите себе.</p></div>';
  return tag('проект: ' + esc(d.title) + ' · ' + (it.cmds ? 'команды' : 'шаг ' + it.step + ' из ' + d.steps)) + '<h2>' + esc(it.title) + '</h2><p>' + it.why + '</p>' + (it.use ? '<p class="pj-use"><b>Зачем:</b> ' + it.use + '</p>' : '') + '</div>';
}
// рамка проекта: до части то, что уже собрано, после неё новый результат; пока печатают команды, видно, что соберём. n: сколько шагов собрано
const projectSee = (n, label) => '<div class="browser pj-see" data-n="' + n + '"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">' + label + '</span>' + (document.fullscreenEnabled ? '<button type="button" data-action="pj-full"><i>На весь экран</i><i>К слайду</i></button>' : '') + '</div><iframe sandbox="allow-scripts allow-modals allow-forms" title="Проект"></iframe></div>';
// часть проекта: слева код, справа зачем эти команды и что уже работает. Строка «что проверить» занимает место всегда
function projectSplit(it, left, done) {
  const first = it.step <= 1, goal = first && !done; // пока ничего не собрано, видно, что соберём
  return '<div class="pj-split m-keep' + (done ? ' done' : '') + '"><div class="pj-left">' + left + '</div><div class="pj-right">'
    + (it.cmds ? '<ul class="pj-cmds">' + it.cmds.map((c) => '<li><code>' + c.code + '</code><span>' + c.why + '</span></li>').join('') + '</ul>' : '')
    + projectSee(goal || it.cmds ? PJ.d.steps : done ? it.step : it.step - 1, goal || it.cmds ? 'что соберём' : done ? 'работает' : 'пока так')
    + (it.cmds ? '' : '<p class="pj-try">' + (done ? it.try : '') + '</p>') + '</div></div>';
}
function projectEnd() {
  const d = PJ.d, back = typeLead() || !following ? '<button class="secondary" data-action="type-prev">К шагам проекта</button>' : '';
  return '<div class="tp-wrap pj"><div class="pj-split m-keep done"><div class="pj-left pj-home' + ((d.open + d.own).replace(/<[^>]+>/g, '').length > 420 ? ' long' : '') + '"><h3>Запустите у себя</h3><ol class="flow"><li><button class="primary" data-action="pj-zip">Скачать проект</button></li><li>' + d.open.replace(/ (?=\d\) )/g, '<br>') + '</li>' + (d.own ? '<li>' + d.own + '</li>' : '') + '</ol><div class="buttons">' + back + '</div></div>'
    + '<div class="pj-right">' + projectSee(d.steps, 'ваш проект') + '</div></div></div>';
}
const pjFull = () => !!document.fullscreenElement?.matches('.pj-see');
function projectMount() {
  projectLoad();
  const box = document.querySelector('.pj-see'), n = Number(box?.dataset.n);
  if (!box || !PJ.d || exploring) return;
  PJ.d.show(box.querySelector('iframe'), n).then((f) => { if (f) f.style.opacity = ''; /* fadeFrames прячет рамку до загрузки, а эта новая */ }).catch(() => { /* страница не собралась: код и время работают без неё */ });
}
// напечатал часть на уроке: дома, на странице /project/, продолжит со следующей (тот же ключ, что в web/project/project.js)
function projectKeep(it) {
  try {
    const key = 'ml-project:' + (localStorage.getItem('mlp_who') || 'anon') + ':' + LID, was = JSON.parse(localStorage.getItem(key) || 'null') || { n: 0, at: 0, errors: 0, ms: 0, sent: '' };
    if (it.step === was.n + 1) localStorage.setItem(key, JSON.stringify({ ...was, n: it.step, at: 0 }));
  } catch (e) { /* памяти нет */ }
}
const typeNextBtn = (s, i, items, cls) => (i < items.length - 1 || s.project ? '<button class="' + cls + '" data-action="type-next">' + (!s.project ? 'Следующий код' : i < items.length - 1 ? 'Следующий шаг' : 'Итог проекта') + '</button>' : '');
function typeView(s, st) {
  if (s.project && !PJ.d) return '<p class="tp-hint">' + (PJ.err ? 'Проект не загрузился: проверьте интернет. Пробуем ещё раз.' : 'Загружаем проект…') + '</p>';
  if (s.project && projectOver(st)) return projectEnd();
  const items = typeItems();
  if (!items.length) return '<p class="tp-none">В объяснениях этого урока нет кода для набора.</p>';
  const i = Math.min(st.tyi || 0, items.length - 1), it = items[i];
  if (typeLead()) return typeLeadView(st, i, it, items);
  const run = following ? st.tyRun || '' : '';
  if (TYPE.i !== i || (following && TYPE.run !== run)) { // другой код или новый запуск у преподавателя — с чистого листа
    if (TYPE.i === i) delete TYPE.res[i];
    Object.assign(TYPE, { i, run, text: '', at: following && run ? Date.now() : 0, errors: 0, sentAt: 0, warn: false });
    // закончил и обновил страницу: итог остаётся, печатать заново не просим (27.12)
    try { const m = run && JSON.parse(sessionStorage.getItem('ml_type')); if (m && m.k === LIVE + ':' + run + ':' + i) { TYPE.text = m.text; TYPE.res[i] = m.r; } } catch (e) { /* памяти нет */ }
    if (TYPE.at && !TYPE.res[i] && !exploring) typeCatch(st, i, run); // warn: подсказка прошлого кода на новый не переезжает (01.12)
  }
  const lead = following ? !!run : !!TYPE.at, sec = following ? typeSec(st, i) : it.sec;
  const res = TYPE.res[i];
  const left = TYPE.at ? Math.max(0, sec - Math.floor((Date.now() - TYPE.at) / 1000)) : sec;
  const ctrl = following ? '<span class="tp-wait">' + (res ? (s.project ? 'Попробуйте, что заработало. Следующий шаг начнёт преподаватель' : 'Готово. Ждём следующий код от преподавателя') : run ? 'Печатайте' : 'Преподаватель нажмёт «Старт»') + '</span>'
    : (lead || res ? '' : '<button class="primary" data-action="type-start">Старт</button>')
      + (s.project && !res ? '' : typeNextBtn(s, i, items, s.project ? 'primary' : 'secondary')); // проект: пока часть не закончена, дело одно
  const ed = typeEditor(it, TYPE.text, (lead && !res ? ' on' : '') + (res ? ' done' : ''),
    '<textarea class="tp-in" id="tpIn" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" translate="no" data-gramm="false" aria-label="Наберите код, который показан выше" maxlength="' + (it.code.length + 40) + '"' + (lead && !res ? '' : ' readonly') + '>' + esc(TYPE.text) + '</textarea>',
    '<div class="tp-status" id="tpStatus" aria-live="polite">' + typeStatus(it, lead) + '</div>');
  return '<div class="tp-wrap' + (s.project ? ' pj' : '') + '">' + typeTop(items, i, it, formatTime(left), left <= 10 && lead && !res, (k) => !!TYPE.res[k])
    + (s.project ? projectSplit(it, ed, !!res) : ed)
    + '<div class="buttons tp-bar">' + (res ? '<span class="tp-res" id="tpRes">' + typeResText(res) + '</span>' : '<span class="tp-res" id="tpRes"></span>') + ctrl + '</div></div>';
}
// 27.12: открыл урок посреди набора (опоздал, перезагрузил страницу) — время общее, а не с начала: раньше у учителя «время вышло»,
// а ученик ещё минуту печатал. Время «Старт» — по часам сервера (tySrv)
async function typeCatch(st, i, run) {
  if (!st.tySrv) return;
  await syncClock();
  const gone = srvNow() - st.tySrv, sec = typeSec(st, i);
  if (gone < 3000 || TYPE.i !== i || TYPE.run !== run || TYPE.res[i]) return; // до 3 секунд — просто дорога
  if (gone >= sec * 1000) TYPE.res[i] = { cpm: 0, errors: 0, done: false, ms: 0, chars: 0, of: 0 }; // уже кончилось: на сервер не пишем
  else TYPE.at = Date.now() - gone;
  if (slides[current].type === 'type') render(false);
}
const typeDots = (items, i, done) => '<span class="tp-dots" aria-label="Код ' + (i + 1) + ' из ' + items.length + '">'
  + items.map((x, k) => '<span class="tp-dot' + (k === i ? ' now' : '') + (done(k) ? ' done' : '') + '" title="' + esc(x.section) + '">' + (x.cmds ? '$' : x.step || k + 1) + '</span>').join('') + '</span>';
const typeClock = (time, low) => '<span class="tp-time' + (low ? ' low' : '') + '" id="tpTime" role="timer">' + time + '</span>';
function typeTop(items, i, it, time, low, done) {
  return '<div class="tp-top">' + typeDots(items, i, done) + typeClock(time, low) + '</div>';
}
// у преподавателя: «ждём» (выбор времени, «Старт») → «идёт» (таймер, «Закончить») → «время вышло» («Ещё раз», «Следующий код»)
function typePhase(st, i) {
  if (!st.tyRun || !st.tyAt) return 'idle';
  if (st.tyStop === st.tyRun || Date.now() - st.tyAt >= typeSec(st, i) * 1000) return 'over';
  return 'run';
}
// 02.12 (Кирилл: «зачем учителю код чтоб стоял пусть только прогресс учеников отображается и дизайн элементов надо доработать»):
// кода у преподавателя нет. Слайд — табло для проектора: время крупно, итог класса четырьмя числами, плитки учеников на весь слайд.
// Раскладка одна на «ждём», «идёт» и «время вышло»: место кнопок времени занято всегда (вне выбора они скрыты), главная кнопка
// одной ширины — при нажатии ничего не сдвигается. Причины: docs/UX.md §5з38
function typeLeadView(st, i, it, items) {
  const sec = typeSec(st, i), ph = typePhase(st, i), idle = ph === 'idle';
  const left = ph === 'run' ? Math.max(0, sec - Math.floor((Date.now() - st.tyAt) / 1000)) : ph === 'over' ? 0 : sec;
  const step = (d, sign, label, off) => '<button type="button" class="secondary" data-action="type-time" data-value="' + d + '" aria-label="' + label + '"' + (off || !idle ? ' disabled' : '') + '>' + sign + '</button>';
  const pick = '<span class="tp-pick' + (idle ? '' : ' off') + '" role="group" aria-label="Время на этот код">' + step(-15, '−', 'Меньше на 15 секунд', sec <= 15) + step(15, '+', 'Больше на 15 секунд', sec >= 600) + '</span>';
  const main = idle ? '<button class="primary tp-main" data-action="type-start">Старт</button>'
    : ph === 'run' ? '<button class="secondary tp-main" data-action="type-stop">Закончить</button>'
      : '<button class="secondary tp-main" data-action="type-again">Ещё раз</button>';
  const s = slides[current], next = typeNextBtn(s, i, items, ph === 'over' ? 'primary' : 'secondary');
  return '<div class="tp-wrap tp-lead">'
    + '<div class="tp-ctl">' + typeClock(formatTime(left), ph === 'run' && left <= 10) + pick + typeDots(items, i, (k) => k < i) + '<div class="buttons tp-bar">' + main + next + '</div></div>'
    + (s.project && ph !== 'run' ? projectSplit(it, typeEditor(it, null, ''), ph === 'over') // до «Старт» часть разбирают вместе, после неё смотрят, что вышло
      : liveRoom ? '<div class="tp-board" id="tpBoard" aria-live="polite">' + typeBoardHtml(st) + '</div>'
      : '<p class="tp-hint">Начните урок группы: здесь появятся ученики и ход каждого.<br>Печатают они у себя, на телефоне или ноутбуке.</p>')
    + '</div>';
}
function typeBoardHtml(st) {
  // «Старт», «Ещё раз», «Следующий код» меняют запуск, а ответ сервера о нём приходит через миг: до него показываем тех же
  // учеников с пустыми полосками, а не «Ждём учеников…» — плитки не исчезают и не появляются заново при каждом нажатии
  const b = !TYPE.board ? null : TYPE.board.key === (st.tyi || 0) + ':' + (st.tyRun || '') ? TYPE.board.data
    : { done: 0, students: TYPE.board.data.students.map((x) => ({ name: x.name, chars: 0, of: 0, cpm: 0, done: false, started: false })) };
  if (!b) return '<p class="tp-hint">Ждём учеников…</p>';
  if (!b.students.length) return '<p class="tp-hint">На уроке пока никого: ученики открывают ссылку урока.</p>';
  const n = b.students.length, started = !!st.tyRun;
  // итог класса — четыре числа на своих местах: пока числа нет, стоит прочерк, и строка не прыгает, когда оно появляется.
  // Места и сравнения учеников между собой нет: «быстрее прошлого раза» — каждый против себя (docs/UX.md §5з37)
  const stat = (label, val, cls) => '<div class="tp-stat' + (val ? (cls ? ' ' + cls : '') : ' none') + '"><span>' + label + '</span><b>' + (val || '—') + '</b></div>';
  const stats = '<div class="tp-stats m-keep">' + (started ? stat('Закончили', b.done + ' из ' + n) : stat('На уроке', String(n)))
    + stat('В среднем', b.cpm ? b.cpm + ' <small>зн/мин</small>' : '') + stat('Точность', b.acc ? b.acc + '%' : '')
    + stat('Быстрее прошлого раза', b.compared ? b.better + ' из ' + b.compared : '', 'tp-up') + '</div>';
  const card = (x) => {
    const pct = x.of ? Math.round((x.chars / x.of) * 100) : 0, full = x.done && x.chars >= x.of;
    const up = x.done && x.prev && x.cpm > x.prev ? '<span class="tp-up" title="Быстрее своего прошлого раза на ' + (x.cpm - x.prev) + ' знаков в минуту">↑' + (x.cpm - x.prev) + '</span>' : '';
    // закончил (сам или по времени) — скорость; печатает — сколько набрано. Не успел до конца: полоска не полная, другого знака нет
    // До «Старт» у плитки только имя и пустая полоска: «ждёт» двенадцать раз подряд ничего не сообщает
    const num = x.done && x.cpm ? '<b>' + x.cpm + '</b><small>зн/мин</small>' + up : x.started ? '<b>' + pct + '%</b>' : started ? 'не начал' : '';
    return '<div class="tp-st ' + (full ? 'full' : x.started ? 'go' : started ? 'idle' : 'wait') + '"><b class="tp-name">' + esc(x.name) + '</b><span class="tp-meter"><i style="width:' + (full ? 100 : pct) + '%"></i></span><span class="tp-num">' + num + '</span></div>';
  };
  // плитки заполняют слайд: крупно, до четырёх рядов (столбцов от 2 до 6 по числу учеников); не поместилось — typeGridFit
  const cols = Math.min(6, Math.max(2, Math.ceil(n / 4)));
  return stats + '<div class="tp-grid m-keep c' + cols + '" data-c="' + cols + '">' + b.students.map(card).join('') + '</div>';
}
// Высота под плитки зависит от длины заголовка и числа учеников: если плитки не помещаются, добавляем столбец,
// на шести столбцах делаем плитки ниже. Прокрутка остаётся, только когда не помогло и это.
// m-keep: на телефоне mobileFlow складывает сетки в столбец сам — итог класса и плитки раскладывает engine.css (.m-flow .tp-…)
function typeGridFit() {
  const g = document.querySelector('#tpBoard .tp-grid');
  if (!g) return;
  const fits = () => g.scrollHeight <= g.clientHeight + 1;
  let c = Number(g.dataset.c) || 6; // каждый раз с крупного: окно могли и увеличить
  for (g.className = 'tp-grid m-keep c' + c; !fits() && c < 6;) { c += 1; g.className = 'tp-grid m-keep c' + c; }
  if (!fits()) g.classList.add('tight');
}
// доска обновляется раз в 2 секунды. Ученики те же — правим их плитки на месте: полоска доезжает плавно, а не прыгает
// (замена всей разметки создаёт плитки заново, и переход ширины не срабатывает)
function typeBoardPut(el, html) {
  const t = document.createElement('div');
  t.innerHTML = html;
  const was = el.querySelectorAll('.tp-st'), now = t.querySelectorAll('.tp-st');
  if (!was.length || was.length !== now.length || [...was].some((x, k) => x.firstChild.textContent !== now[k].firstChild.textContent)) { el.innerHTML = html; typeGridFit(); return; }
  was.forEach((x, k) => { x.className = now[k].className; x.querySelector('i').style.width = now[k].querySelector('i').style.width; x.lastChild.innerHTML = now[k].lastChild.innerHTML; });
  el.querySelector('.tp-stats').innerHTML = t.querySelector('.tp-stats').innerHTML;
}
// образец с цветами кода: набранное верно — в полную силу, ещё не набранное — приглушённо, ошибка — красным, курсор мигает.
// typed === null — показ без набора (у преподавателя): весь код в полную силу. Отступы в начале строк не сравниваются.
function typePaint(code, typed, lang, rows) { // rows: готовые строки проекта [[знак, цвет], …] без отступов
  const want = typeNorm(code), got = typed === null ? null : typeNorm(typed);
  let k = 0, out = '';
  const cls = (n) => (got === null ? '' : n < got.length ? (got[n] === want[n] ? 'ok' : 'bad') : n === got.length ? 'cur' : 'w');
  for (const [n, line] of String(code).split('\n').entries()) {
    const pad = line.match(/^\s*/)[0];
    out += esc(pad);
    if (rows) out += rows[n].map(([ch, tk]) => { const c = (cls(k++) + ' ' + tk).trim(); return c ? '<i class="' + c + '">' + esc(ch) + '</i>' : esc(ch); }).join('');
    const html = rows ? '' : hl(line.slice(pad.length), lang || 'js');
    for (let p = 0; p < html.length;) { // разметку подсветки переносим как есть, каждый знак — в свою обёртку
      if (html[p] === '<') { const e = html.indexOf('>', p) + 1; out += html.slice(p, e); p = e; continue; }
      const e = html[p] === '&' ? html.indexOf(';', p) + 1 : p + 1, c = cls(k++);
      out += c ? '<i class="' + c + '">' + html.slice(p, e) + '</i>' : html.slice(p, e); p = e;
    }
    if (k < want.length) { const c = cls(k++); out += (c === 'bad' && got[k - 1] !== '\n' ? '<i class="bad nl">↵</i>' : c === 'cur' ? '<i class="cur nl"> </i>' : '') + '\n'; }
  }
  return out;
}
// 01.12 (работа от 30.11, Кирилл: «доработай как надо, продуманно»): в итоге есть точность — верные нажатия из всех, исправленная
// ошибка тоже нажатие. Скорость без точности приучает печатать с ошибками; сравнение только с собой прошлым
const typeResText = (r) => !r.chars ? 'Время вышло' : '<b>' + r.cpm + ' знаков в минуту</b> · точность ' + Math.round((r.chars / (r.chars + r.errors)) * 100) + '%' + (r.errors ? ', ошибок ' + r.errors : ', без ошибок') + (r.done ? '' : ', не успели до конца') + (r.prev ? ' · в прошлый раз ' + r.prev + (r.cpm > r.prev ? ', быстрее на ' + (r.cpm - r.prev) : '') : '');
function typeMount(s, st) {
  clearInterval(TYPE.tick);
  if (s.project) { projectMount(); if (!PJ.d || projectOver(st)) return; }
  if (!typeItems().length) return;
  if (typeLead()) {
    const i = Math.min(st.tyi || 0, typeItems().length - 1);
    if (typePhase(st, i) === 'run') TYPE.tick = setInterval(() => {
      const left = Math.max(0, typeSec(st, i) - Math.floor((Date.now() - st.tyAt) / 1000)), t = document.getElementById('tpTime');
      if (t) { t.textContent = formatTime(left); t.classList.toggle('low', left <= 10); }
      if (!left) { clearInterval(TYPE.tick); if (slides[current].type === 'type') render(false); } // «Время вышло», «Ещё раз»
    }, 250);
    typeGridFit(); syncClock();
    if (liveRoom) typeBoardWatch(0);
    return;
  }
  const box = document.getElementById('tpIn'); if (!box) return;
  const it = typeItems()[TYPE.i], sec = following ? typeSec(st, TYPE.i) : it.sec;
  // преподаватель нажал «Закончить» — у кого время ещё идёт, итог сейчас
  if (following && st.tyRun && st.tyStop === st.tyRun && TYPE.at && !TYPE.res[TYPE.i]) { typeFinish(false); return; }
  // Честный набор: только знаки с клавиатуры, по одному-два за раз. Вставка, перетаскивание, подсказки клавиатуры, подмена текста
  // из консоли (событие не от человека) откатываются. Курсор всегда в конце: исправлять — только Backspace.
  const ed = document.getElementById('tpEd'), end = () => box.setSelectionRange(box.value.length, box.value.length);
  const repaint = () => { document.getElementById('tpCode').innerHTML = typeLines(it, TYPE.text); const b = document.getElementById('tpStatus'); if (b) b.innerHTML = typeStatus(it, true); };
  const warn = (kind) => { TYPE.warn = kind || true; repaint(); clearTimeout(TYPE.wt); TYPE.wt = setTimeout(() => { TYPE.warn = false; if (document.getElementById('tpIn') === box) repaint(); }, kind === 'ru' ? 4000 : 2500); };
  box.addEventListener('focus', () => { TYPE.focus = true; ed.classList.add('focus'); });
  box.addEventListener('blur', () => { TYPE.focus = false; ed.classList.remove('focus'); });
  for (const ev of ['paste', 'drop', 'cut', 'copy', 'contextmenu', 'dragover']) box.addEventListener(ev, (e) => { e.preventDefault(); if (ev === 'paste' || ev === 'drop') warn(); });
  for (const ev of ['select', 'click', 'keyup', 'mouseup']) box.addEventListener(ev, () => { if (box.selectionStart !== box.value.length || box.selectionEnd !== box.value.length) end(); });
  box.addEventListener('keydown', (e) => {
    e.stopPropagation(); // клавиши — не листание слайдов
    if (e.key === 'Tab' || /^(Arrow|Home$|End$|Page)/.test(e.key) || ((e.metaKey || e.ctrlKey) && /^[azyvx]$/i.test(e.key))) e.preventDefault(); // Tab, стрелки, отмена, выделение, вставка
  });
  box.addEventListener('beforeinput', (e) => {
    const t = e.inputType || '';
    if (!e.isTrusted || /Paste|Drop|Yank|Replacement|Link|history/i.test(t) || (t === 'insertText' && (e.data || '').length > 2)) { e.preventDefault(); warn(); }
  });
  ed.addEventListener('mousedown', (e) => { if (e.target !== box && !box.readOnly) { e.preventDefault(); box.focus({ preventScroll: true }); end(); } });
  // слайд перерисовался (пришёл шаг преподавателя) — поле то же: текст и курсор на месте; пока идёт время, поле в фокусе
  if (!box.readOnly && (TYPE.focus || (TYPE.at && !TYPE.res[TYPE.i]))) { box.focus({ preventScroll: true }); end(); }
  box.addEventListener('input', (e) => {
    // запасная проверка, если что-то прошло мимо beforeinput (телефонные клавиатуры): больше 3 знаков разом — не набор
    if (!e.isTrusted || box.value.length - TYPE.text.length > 3) { box.value = TYPE.text; end(); warn(); return; }
    const want = typeNorm(it.code);
    // 01.12 (работа от 30.11): новые знаки смотрим по одному, зная, какой знак кода стоит на их месте.
    //  · телефон сам меняет кавычки на «умные» (“ ” „ « » и ‘ ’): там, где в коде обычная кавычка, это не ошибка ученика;
    //  · клавиатура осталась на русском: русская буква там, где в коде её нет, не принимается и ошибкой не считается —
    //    иначе весь код красный, точность падает, а ученик не понимает почему. Русское слово в строке кода набирается как обычно
    if (box.value.length > TYPE.text.length && box.value.startsWith(TYPE.text)) {
      let v = TYPE.text, ru = false;
      for (const c of box.value.slice(TYPE.text.length)) {
        const need = want[typeNorm(v).length] || '';
        const ch = need === '"' && '“”„«»'.includes(c) ? '"' : need === "'" && '‘’‚'.includes(c) ? "'" : need === 'ё' && c === 'е' ? 'ё' : c;
        if (/[А-Яа-яЁё]/.test(ch) && !/[А-Яа-яЁё]/.test(need)) { ru = true; break; }
        v += ch;
      }
      if (v !== box.value) { box.value = v; end(); }
      if (ru) warn('ru');
    }
    const before = typeNorm(TYPE.text), now = typeNorm(box.value);
    if (now.length > before.length && now.slice(0, before.length) === before) for (let k = before.length; k < now.length; k++) if (now[k] !== want[k]) TYPE.errors++; // ошибка — каждый неверный знак при наборе
    TYPE.text = box.value;
    repaint();
    if (now === want || (now.length >= want.length && now.replace(/\s+$/, '') === want)) typeFinish(true);
    else typeSendLive();
  });
  if (TYPE.at && !TYPE.res[TYPE.i]) TYPE.tick = setInterval(() => {
    const left = Math.max(0, sec - Math.floor((Date.now() - TYPE.at) / 1000)), t = document.getElementById('tpTime');
    if (t) { t.textContent = formatTime(left); t.classList.toggle('low', left <= 10); }
    if (!left) typeFinish(false);
  }, 250);
}
const typeRight = (it) => { const want = typeNorm(it.code), got = typeNorm(TYPE.text); let right = 0; for (let k = 0; k < Math.min(want.length, got.length); k++) if (want[k] === got[k]) right++; return { right, of: want.length }; };
const typeDevice = () => { try { return localStorage.getItem('mlp_device') || ''; } catch (e) { return ''; } };
// ход набора — преподавателю, не чаще раза в 2 секунды (последний знак уходит с задержкой)
function typeSendLive() {
  if (!LIVE || !following || !TYPE.run || TYPE.res[TYPE.i]) return;
  clearTimeout(TYPE.sendT);
  const wait = Math.max(0, 2000 - (Date.now() - TYPE.sentAt));
  TYPE.sendT = setTimeout(() => {
    if (TYPE.res[TYPE.i] || !TYPE.at) return;
    TYPE.sentAt = Date.now();
    const it = typeItems()[TYPE.i], { right, of } = typeRight(it);
    fetch('/api/live/' + LIVE + '/typing/live', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device: typeDevice(), item: TYPE.i, run: TYPE.run, chars: right, of, errors: TYPE.errors, ms: Date.now() - TYPE.at }) }).catch(() => { /* нет сети — пришлём со следующим знаком */ });
  }, wait);
}
// итог не принят: телефон не узнан на уроке (журнал сайта 19–25.12: 7 таких итогов) — окно входа, как у голосования (attend.js, 26.12)
function typeFinish(done) {
  const i = TYPE.i, it = typeItems()[i];
  if (TYPE.res[i] || !TYPE.at) return;
  clearInterval(TYPE.tick); clearTimeout(TYPE.sendT);
  const { right, of } = typeRight(it);
  const ms = Math.max(1000, Date.now() - TYPE.at);
  const r = { cpm: Math.round(right / (ms / 60000)), errors: TYPE.errors, done, ms, chars: right, of };
  TYPE.res[i] = r;
  if (done && slides[current].project && it.step) projectKeep(it);
  if (following) try { sessionStorage.setItem('ml_type', JSON.stringify({ k: LIVE + ':' + TYPE.run + ':' + i, r, text: TYPE.text })); } catch (e) { /* памяти нет */ }
  render(false);
  if (!LIVE || TEACHER) return; // без ссылки группы — результат только на этом устройстве
  const body = JSON.stringify({ device: typeDevice(), lesson: LID, item: i, run: following ? TYPE.run : '', code: it.code, chars: r.chars, of: r.of, errors: r.errors, ms: r.ms, done });
  // связь пропала на последнем знаке: итог терялся, у учителя ученик оставался «99%» (27.12) — повторяем до 2 минут
  const post = (left) => fetch('/api/live/' + LIVE + '/typing', { signal: AbortSignal.timeout?.(10_000), method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body })
    .then((x) => { if (x.status >= 500) throw new Error('сервер ' + x.status); return x; })
    .catch((e) => { if (!left) throw e; return new Promise((ok) => setTimeout(ok, 5000)).then(() => post(left - 1)); });
  post(24)
    .then((x) => { if (x.status === 401) document.dispatchEvent(new CustomEvent('ml-need-login')); return x.ok ? x.json() : null; }).then((d) => { if (d && d.prev) { r.prev = d.prev; if (slides[current].type === 'type' && TYPE.i === i) { const el = document.getElementById('tpRes'); if (el) el.innerHTML = typeResText(r); } } }).catch(() => { /* не записалось — результат остался на экране */ });
}
// преподаватель: кто из присутствующих сколько набрал — раз в 2 секунды, пока слайд открыт
function typeBoardWatch(delay) {
  clearTimeout(TYPE.bw);
  TYPE.bw = setTimeout(async () => {
    if (slides[current].type !== 'type' || !liveRoom || !typeLead()) return;
    if (!awake()) { typeBoardWatch(5000); return; }
    const st = state(), key = (st.tyi || 0) + ':' + (st.tyRun || '');
    try {
      const r = await liveFetch('/api/live/' + liveRoom + '/typing/board?item=' + (st.tyi || 0) + '&run=' + encodeURIComponent(st.tyRun || ''), 'GET');
      if (r.ok) { TYPE.board = { key, data: await r.json() }; const el = document.getElementById('tpBoard'); if (el && key === (state().tyi || 0) + ':' + (state().tyRun || '')) typeBoardPut(el, typeBoardHtml(state())); }
    } catch (e) { /* нет сети */ }
    typeBoardWatch(2000);
  }, delay);
}

function guessView(s, st) {
  const g = L.guess[s.demo || 'main'];
  st.open = st.open || {};
  const opened = Object.values(st.open).filter(Boolean).length;
  // 29.11 (Кирилл: «стоит сразу несколько окон… активной должна быть одна, а учитель поочерёдно каждую спрашивал отдельно»):
  // активна первая неоткрытая карточка, остальные неоткрытые приглушены; пробел или Enter открывает активную (guessNext)
  const act = g.items.findIndex((_, k) => !st.open[k]);
  const focus = (i) => (st.open[i] ? '' : i === act ? 'gc-act ' : 'gc-wait ');
  // 17.11 (Кирилл): карточка со своим вопросом — как файл с кодом: шапка с именем файла, номера строк, вопрос — последней
  // строкой-комментарием («// Что выведется?»), при открытии в ту же строку дописывается ответ, «почему» — полоской внизу
  const lang = (v) => (g.lang === 'css' || g.lang === 'sh' ? g.lang : /^<[a-zA-Z/!]/.test(v) ? 'html' : 'js'); // sh — терминал (уроки Git)
  const paintLine = (l, v) => (lang(v) === 'sh' ? hlSH(l) : lang(v) === 'css' ? hlCSS(l) : lang(v) === 'html' ? hlHTML(l) : hlJS(l));
  const cmt = (v, t) => (lang(v) === 'sh' ? ['# ', ''] : lang(v) === 'css' ? ['/* ', ' */'] : lang(v) === 'html' ? ['&lt;!-- ', ' <span class="nw">--&gt;</span>'] : ['// ', '']).join(t);
  const fileCard = ([val, ans, cls, q, why], i) => {
    const lines = String(val).split('\n'), on = !!st.open[i];
    const qHtml = esc(q).replace(/`([^`]+)`/g, '<b class="gq-var">$1</b>') + ' <b class="gf-ans ty-' + (cls || 'number') + (on ? '' : ' gf-hide') + '"' + (on ? '' : ' aria-hidden="true"') + '>→ ' + esc(ans) + '</b>';
    return '<button class="guess-card gfile has-q ' + focus(i) + (why ? 'has-why ' : '') + (on ? 'open ty-' + (cls || 'number') : '') + '" data-action="guess" data-value="' + i + '"' + (i === act ? ' aria-current="step"' : '') + '>'
      + '<span class="gf-head"><span class="dots"><i></i><i></i><i></i></span><span class="gf-name">' + esc(g.file ?? { css: 'style.css', html: 'index.html', js: TR.lang === 'js' ? TR.file : 'script.js', sh: 'Terminal' }[lang(val)]) + '</span><span class="gf-state">' + (!on ? '?' : st.tries && st.tries[i] !== undefined ? '' : '✓') + '</span></span>'
      + '<code class="gc-multi gf-code">' + lines.map((l, k) => '<span class="gf-line"><i>' + (k + 1) + '</i><span>' + (l ? paintLine(l, val) : ' ') + '</span></span>').join('')
      + '<span class="gf-line gf-qline"><i>' + (lines.length + 1) + '</i><span class="gf-q">' + cmt(val, qHtml) + '</span></span></code>'
      + (on && st.tries && st.tries[i] !== undefined ? '<span class="gc-mine">ваш ответ: «' + esc(st.tries[i]) + '»</span>' : '')
      + (why ? '<span class="guess-why">' + (on ? rich(why).replace(/<code\b[^>]*>/g, '<b class="gw">').replace(/<\/code>/g, '</b>') : '') + '</span>' : '') + '</button>';
  };
  return '<div class="guess-grid cols-' + (g.cols || 6) + '" style="grid-template-columns:repeat(' + (g.cols || 6) + ',minmax(0,1fr));grid-template-rows:repeat(' + Math.ceil(g.items.length / (g.cols || 6)) + ',minmax(0,1fr))">' + g.items.map((it, i) => (it[3] ? fileCard(it, i) : null)).map((h, i) => h || (([val, ans, cls, q, why]) => '<button class="guess-card ' + focus(i) + (q ? 'has-q ' : '') + (why ? 'has-why ' : '') + (st.open[i] ? 'open ty-' + (cls || 'number') : '') + '" data-action="guess" data-value="' + i + '"' + (i === act ? ' aria-current="step"' : '') + '><code' + (val.includes('\n') ? ' class="gc-multi"' : '') + '>' + (g.lang === 'css' ? String(val).split('\n').map(hlCSS).join('\n') : /^<[a-zA-Z/!]/.test(val) ? hlHTML(val) : hlJS(val)) + '</code>'
      // у карточки может быть свой вопрос (4-й элемент): «Чему равно `city`?» — он виден всегда, ответ появляется под ним
      + (q ? '<span class="guess-q">' + esc(q).replace(/`([^`]+)`/g, '<b class="gq-var">$1</b>') + '</span>' : '') + '<span class="guess-ans">' + (st.open[i] ? esc(ans) : q ? '?' : esc(g.prompt || '?')) + '</span>'
      + (st.open[i] && st.tries && st.tries[i] !== undefined ? '<span class="gc-mine">ваш ответ: «' + esc(st.tries[i]) + '»</span>' : '')
      // 5-й элемент — почему так (одной фразой); место под него занято всегда, чтобы карточка не прыгала
      + (why ? '<span class="guess-why">' + (st.open[i] ? rich(why).replace(/<code\b[^>]*>/g, '<b class="gw">').replace(/<\/code>/g, '</b>') : '') + '</span>' : '') + '</button>')(g.items[i])).join('') + '</div>'
    + '<div class="buttons guess-bar">' + (attemptGate() ? '<span class="key-hint">Нажмите на карточку, напишите свой вариант — откроется ответ</span>' : '<button class="secondary" data-action="guess-all">Открыть все</button><button class="secondary" data-action="guess-reset">Закрыть все</button>') + '<span class="key-hint">Открыто: ' + opened + ' / ' + g.items.length + '</span></div>';
}
// lab: picks — значения x, rows — [подпись выражения с x, функция(x) → [результат как в коде, тип, пояснение]]
function labView(s, st) {
  const d = L.lab[s.demo || 'main'];
  const i = st.pick ?? 0, [label, v] = d.picks[i];
  return '<div class="conv"><div class="conv-picks"><span class="caps">' + esc(d.var || 'x') + ' =</span>' + d.picks.map((c, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + hlJS(c[0]) + '</button>').join('') + '</div>'
    + '<div class="conv-table" style="grid-template-rows:repeat(' + d.rows.length + ',1fr)">' + d.rows.map(([expr, fn]) => {
      const [shown, type, note] = fn(v);
      return '<div class="conv-row"><code class="conv-expr">' + hlJS(expr.replace(new RegExp('(^|[^.\\w$])' + (d.var || 'x') + '\\b(\\.)?', 'g'), (m, was, dot) => was + (dot && /^-/.test(label) ? '(' + label + ')' : label) + (dot || ''))) + '</code><span class="conv-arrow">→</span><code class="conv-res">' + hlJS(shown) + '</code>' + badge(type, type) + '<span class="conv-note">' + esc(note || '') + '</span></div>';
    }).join('') + '</div></div>';
}

// ───────── Ошибки, практика, словарь, шпаргалка
// строки исправленного кода, которых не было в коде с ошибкой, — подсвечиваются: сразу видно, что поменяли
const changed = (bad, good) => { if (typeof bad !== 'string' || typeof good !== 'string') return []; const was = new Set(bad.split('\n').map((x) => x.trim())); return good.split('\n').map((x, k) => (was.has(x.trim()) ? 0 : k + 1)).filter(Boolean); };
function bugsView(s, st) {
  st.open = st.open || {};
  const B = L.bugs, i = st.bug || 0, open = st.open[i];
  const cap = B[i].file || (B[i].lang === 'html' ? 'index.html' : TR.file);
  // язык подсветки — из имени файла, если не задан (иначе CSS раскрашивался как JavaScript — бесцветно)
  const b = { ...B[i], lang: B[i].lang || (/\.css$/.test(cap) ? 'css' : /\.html?$/.test(cap) ? 'html' : undefined) };
  const fixCol = '<div class="bug-col"><div class="caps good-cap">✓ Исправлено</div>' + codeBlock(b.good, { lang: b.lang, caption: cap }) + '<p class="bug-why">' + rich(b.why) + '</p><button class="secondary small-btn bug-hide" data-action="bug-hide" data-value="' + i + '">Скрыть исправление</button></div>';
  // Новый вид: сверху «Задача 1, 2…» без названий, карточка с конкретной проблемой и вопросом, ниже код
  if (B.every((x) => x.problem && x.ask)) {
    return '<div class="bugs3"><div class="bug-nums">' + B.map((x, k) => '<button class="bug-num ' + (k === i ? 'active' : '') + ' ' + (st.open[k] ? 'done' : '') + '" data-action="bug-pick" data-value="' + k + '">Задача ' + (k + 1) + '</button>').join('') + '</div>'
      // карточка: проблема → вопрос → (после «Показать исправление») ответ; код обеим колонкам — во всю высоту
      + '<div class="bug-card' + (open ? ' solved' : '') + '"><p class="bug-problem">' + rich(b.problem) + '</p><p class="bug-ask">' + rich(b.ask) + '</p>' + (open ? '<div class="bug-answer-row"><p class="bug-answer">' + (st.why && st.why[i] !== undefined ? '<span class="bug-mine">Ваш ответ: «' + esc(st.why[i]) + '»</span>' : '') + rich(b.why) + '</p><button class="secondary small-btn bug-hide" data-action="bug-hide" data-value="' + i + '">Скрыть</button></div>' : '') + '</div>'
      + '<div class="bug-main"><div class="bug-col"><div class="caps bad-cap">✗ С ошибкой</div>' + codeBlock(b.bad, { lang: b.lang, caption: cap }) + '</div>'
      + '<div class="bug-col"><div class="caps good-cap">✓ Исправлено</div>'
      + (open ? codeBlock(b.good, { lang: b.lang, caption: cap, active: changed(b.bad, b.good) })
        : '<div class="bug-hidden"><p>' + (following ? 'Подумайте: в чём ошибка? Исправление покажет преподаватель.' : SELF ? 'Сначала ответьте сами.' : 'Сначала обсудите вслух.') + '</p><button class="primary" data-action="bug" data-value="' + i + '">Показать исправление</button></div>')
      + '</div></div></div>';
  }
  return '<div class="bugs2"><div class="bug-list">' + B.map((x, k) => '<button class="bug-tab ' + (k === i ? 'active' : '') + ' ' + (st.open[k] ? 'done' : '') + '" data-action="bug-pick" data-value="' + k + '"><span>' + pad(k + 1) + '</span>' + esc(x.title) + '</button>').join('') + '</div>'
    + '<div class="bug-main"><div class="bug-col"><div class="caps bad-cap">✗ С ошибкой</div>' + codeBlock(b.bad, { lang: b.lang, caption: cap }) + '</div>'
    + (open ? fixCol : '<div class="bug-hidden"><p>' + (following ? 'Почему не работает? Исправление покажет преподаватель.' : SELF ? 'Почему не работает? Ответьте сами.' : 'Почему не работает? Ответьте вслух.') + '</p><button class="primary" data-action="bug" data-value="' + i + '">Показать исправление</button></div>') + '</div></div>';
}
// Шаги работы над заданием по умолчанию — по направлению: проекты TypeScript, Node.js, NestJS запускают npm start, React — npm run dev,
// HTML и JavaScript открывают в браузере. Урок может задать свои шаги (practice.flow)
const RUN = { ts: 'npm start', node: 'npm run dev', nest: 'npm start', react: 'npm run dev' };
const RUN_OWN = { 'ts/06': 'npm run dev', 'react/11': 'npm start', 'node/01': 'npm start' }; // у этих уроков в заготовке другая команда
const SEE = L.track === 'html' || L.track === 'git' ? 'Проверьте' : 'Проверка'; // как эта строка называется в ТЗ
// Практика урока (joint) — каждый делает сам по шагам ТЗ, преподаватель ходит и помогает; дополнительное задание (solo) — для тех,
// кто сделал практику, без своих минут (27.11, Кирилл: «ВМЕСТЕ, чтобы была самостоятельной, а САМИ дополнительным заданием»;
// SPEC.md §7.23). Имена частей joint и solo прежние: по ним записаны попытки учеников
// Практика в браузере (SPEC.md §7.27): задание, код и результат на одной странице, «Проверить» — та же автопроверка.
// Есть у практик с автопроверкой, кроме Git (его делают в терминале). По коду трансляции попытка записывается за учеником
const liveOk = (part) => !!(PCHECK && PCHECK[part] && PCHECK[part].mode !== 'git');
const practiceUrl = (part) => '/practice/?l=' + LID + '&p=' + part + (LIVE ? '&code=' + encodeURIComponent(LIVE) : '');
const liveBtn = (part, cls) => (liveOk(part) ? '<a class="' + (cls || 'secondary') + '" href="' + practiceUrl(part) + '" target="_blank" rel="noopener">Делать в браузере ↗</a>' : '');
function practiceFlow(part) {
  const run = RUN_OWN[LID] || RUN[L.track];
  // HTML и JavaScript: в браузере всё сразу видно; TypeScript остаётся в VS Code: там проверка типов (npm run check), ради неё урок
  if (!run && liveOk(part)) return ['Нажмите <b>«Делать в браузере»</b>: задание, код и результат на одной странице', 'Шаг ТЗ → код → результат рядом обновляется сам → сверьте со строкой «' + SEE + '»', 'Сделали шаг: <b>«Проверить»</b>, у шага появится ✓. Удобнее в VS Code: скачайте ZIP'];
  return run
    ? ['Скачайте задание и откройте папку в <b>VS Code</b>', 'В терминале VS Code один раз: <b>npm install</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>' + run + '</b> → сверьте с «Проверкой»']
    : ['Скачайте задание и откройте папку в <b>VS Code</b>', 'Откройте <b>index.html</b> в браузере, консоль: <b>F12 → Console</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверьте со строкой «' + SEE + '»'];
}
function practice(s, st) {
  const p = L.practice[s.practice], joint = s.practice === 'joint', extra = s.practice === 'solo';
  pcheckLoad();
  if (TEACHER && liveRoom && PCHECK && PCHECK[s.practice]) setTimeout(pcLiveStart, 0);
  const remaining = st.remaining ?? s.minutes * 60;
  return '<div class="practice-layout"><div class="task-list"><div class="pane-heading">Шаг → что пишем → ' + (joint ? 'повторяем / новое' : 'подсказка') + '<span>' + esc(p.files) + '</span></div>'
    + p.tasks.map((x, i) => '<div class="task-step pr-row m-keep"><i>' + pad(i + 1) + '</i><div class="pr-btn">' + esc(x[0]) + '</div>' + inlineCode(x[1]) + '<div class="pr-ret">→ ' + esc(x[2]) + '</div></div>').join('')
    + '<div class="tip">' + (p.tip || (joint && !SELF ? '<b>Каждый делает сам</b>, шаг за шагом по ТЗ. Сделали шаг: сверились со строкой «' + SEE + '»' + (TEACHER || !PCHECK || PCHECK[s.practice] ? ' и нажали «Проверить работу»' : '') + '. Преподаватель ходит по классу и помогает.' : null) || 'В файлах — только <b>ТЗ в комментариях</b>: что сделать, зачем и ' + ((L.track === 'html' || L.track === 'git') ? '«Проверьте:» — что увидеть на странице' : '«Проверка»') + '. Код пишем сами под каждым пунктом.') + '</div></div>'
    // Блок задания — одна карточка в порядке действий ученика (26.11, Кирилл: «как эту часть визуально лучше сделать?»; docs/STANDARD.md §2.6.4):
    // подпись словами («Самостоятельно · 12 минут», а не имя папки), шаги для своего направления (TypeScript запускают npm start, а не
    // index.html), ссылки на задание рядом с шагами, одна яркая кнопка — таймер учителя; код задания для расширения VS Code — сноской.
    // Названия практики в карточке нет: оно уже в заголовке слайда
    + '<div class="task-side"><div class="goal task-card"><span class="caps">' + (extra ? 'Дополнительно · по желанию' : (joint ? 'Самостоятельное задание' : 'Домашнее задание') + ' · ' + s.minutes + ' ' + minutesWord(s.minutes)) + '</span>'
    + '<ol class="flow">' + (p.flow || practiceFlow(s.practice)).map((x) => '<li>' + x + '</li>').join('') + '</ol>'
    // уроки Git: тренажёр команд в браузере (29.11, web/gitsim) — у кого Git на ноутбуке ещё не стоит, и чтобы руки запомнили команды
    + '<div class="task-links">' + liveBtn(s.practice) + (L.track === 'git' && Number(L.n) <= 4 ? '<a class="secondary" href="/gitsim/?m=' + LID + (LIVE ? '&live=' + encodeURIComponent(LIVE) : '') + '" target="_blank" rel="noopener">Тренажёр Git ↗</a>' : '') + '<a class="secondary" href="' + MAT + s.practice + '.zip" download>↓ Задание (ZIP)</a><a class="secondary" href="' + viewUrl(s.practice) + '" target="_blank" rel="noopener">ТЗ ↗</a>' + pcheckBtn(s.practice, 'secondary pc-btn') + (joint ? cabinetBtn('Сдать в кабинете ↗') : '') + '</div>'
    // у дополнительного задания своего времени нет: его делают те, кто успел практику урока, остальные дома по желанию
    + (extra ? '<p class="task-extra">Для тех, кто сделал практику урока. Не успели: сделайте дома, если хочется.</p>'
      : '<div class="task-timer"><div class="minutes" id="timerDisplay" role="timer">' + formatTime(remaining) + '</div><div class="buttons"><button class="primary" data-action="timer">' + (st.running ? 'Пауза' : 'Старт таймера') + '</button><button class="secondary" data-action="timer-reset">Сброс</button></div></div>')
    // код задания для расширения MetaLabs в VS Code (18.11): одно слово «html13-1» (1 — практика урока, 2 — дополнительное, 3 — домашка)
    + '<p class="vsc-note">Расширение MetaLabs в VS Code: код задания <code>' + L.track + Number(L.n) + '-' + ({ joint: 1, solo: 2, homework: 3 }[s.practice] || 1) + '</code> · <a href="/vscode/" target="_blank" rel="noopener">как поставить</a></p></div>'
    + (TEACHER && PCHECK && PCHECK[s.practice] ? '<div class="pc-live" id="pcLive"' + (pcLiveHtml[current] ? '>' + pcLiveHtml[current] : ' hidden>') + '</div>' : '') + '</div></div>';
}
function glossaryView() {
  const rows = Math.ceil(L.glossary.length / 2);
  return '<div class="gl-grid" style="grid-template-rows:repeat(' + rows + ',minmax(0,1fr))">' + L.glossary.map((g) => '<div class="gl-row"><div class="gl-ru"><b>' + esc(g[0]) + '</b><em>' + esc(g[1]) + '</em></div><span class="gl-say">' + esc(g[2]) + '</span>' + inlineCode(g[3]) + '</div>').join('') + '</div>';
}
function summaryView(s) {
  const buttons = '<div class="buttons sum-actions"><a class="primary" href="' + viewUrl('summary') + '" target="_blank" rel="noopener">Шпаргалка</a><button class="secondary" data-action="print">Печать / PDF</button></div>';
  if (s.part === 'exceptions') return '<div class="exc-grid">' + L.exceptions.map((x, i) => '<div class="exc-card"><span>' + pad(i + 1) + '</span><p>' + rich(x) + '</p></div>').join('') + '</div>' + buttons;
  return '<div class="sum-grid">' + L.summary.map(([h, en, list], i) => '<div class="sum-card"><div class="sum-n">' + pad(i + 1) + '</div><h3>' + esc(h) + ' <em>' + esc(en) + '</em></h3><ul>' + list.map((x) => '<li>' + rich(x) + '</li>').join('') + '</ul></div>').join('') + '</div>' + buttons;
}

// ───────── Объяснение навыка, собранное движком-конструктором (engine/kit/explain.js; docs/ENGINE-TZ.md, раздел 4.5)
// «Сцена» (stage): слева код с пометками, справа то, что из него получается: страница, коробки вложенности или пояснение.
// Листается шагами (Пробел), переключателем или выбором части. Состояние одно: st.step, поэтому клавиши, второй экран
// и трансляция работают так же, как у остальных слайдов по шагам.
// Главное правило вида: при нажатии ничего не сдвигается. Раскладка слайда считается один раз по всем его кадрам (kxPlan):
// одни и те же блоки стоят на одних и тех же местах в каждом состоянии, меняется только то, что в них написано.
//   - строка кода стоит там, где она будет в последнем кадре: новая строка появляется на своём месте, остальные не едут;
//   - размер шрифта кода один на весь слайд: его задаёт самая длинная строка из всех кадров;
//   - фразы учителя и пояснения всех кадров лежат в одной клетке: высота по самой длинной, видна текущая;
//   - коробки вложенности рисуются сразу все: той, которой в кадре ещё нет, не видно, но место под неё занято.
// Общий механизм «резервировать место» (explore, keepPlace) эти слайды не трогает: им нечего резервировать.
const kxText = (t) => rich(String(t || '')).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); // `код` и **важное**
const kxTitle = (t) => esc(t).replace(/\*([^*]+)\*/g, '<span>$1</span>');
// учебная запись: теги русскими словами (<заголовок>) переводятся словарём курса в настоящие, чтобы браузер показал страницу
const kxReal = (code, alias) => (alias ? String(code).replace(/<(\/?)([а-яА-ЯёЁ][\wа-яА-ЯёЁ-]*)/g, (m, sl, n) => '<' + sl + (alias[n.toLowerCase()] || 'span')) : String(code));
const KX_VOID = /^(br|hr|img|input|meta|link|source|area|base|col|embed|track|wbr)$/;
// вид страницы в окне браузера: заголовок, абзац и кнопка узнаются с задних рядов; у картинки без файла серая заглушка
const KX_PAGE = ':host{display:block;overflow:hidden;background:#fff;color:#1d1f24;font:500 26px/1.5 Inter,system-ui,sans-serif}.pg{padding:32px 36px}h1{margin:0 0 14px;font:800 54px/1.12 Inter,system-ui,sans-serif;letter-spacing:-.025em}p{margin:0 0 24px;color:#4a4d57}button{font:700 26px Inter,system-ui,sans-serif;padding:16px 34px;border:0;border-radius:14px;background:#101114;color:#fff}img{display:block;width:240px;height:150px;margin:0 0 22px;border-radius:18px;background:#e3e3ec}ul{margin:0 0 22px;padding-left:34px}';
// дерево элементов из кода (свой разбор: настоящий разборщик браузера не знает тегов русскими словами)
function kxTree(code, alias) {
  const root = { kids: [] }, stack = [root], re = /<!--[\s\S]*?-->|<(\/?)([A-Za-zА-Яа-яЁё][\wА-Яа-яЁё-]*)[^<>]*>/g;
  for (let m; (m = re.exec(code));) {
    if (!m[2]) continue;
    const name = m[2].toLowerCase();
    if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
    const node = { name, kids: [] };
    stack[stack.length - 1].kids.push(node);
    if (!KX_VOID.test((alias && alias[name]) || name)) stack.push(node);
  }
  return root.kids;
}
const kxNames = (nodes, out = []) => { for (const n of nodes) { out.push(n.name); kxNames(n.kids, out); } return out; };
// Раскладка слайда по всем его кадрам: считается один раз
const KX_PLAN = new WeakMap();
function kxPlan(s) {
  if (KX_PLAN.has(s)) return KX_PLAN.get(s);
  const F = s.frames, codes = [];
  F.forEach((f, k) => codes.push(typeof f.code === 'string' ? f.code : k ? codes[k - 1] : null)); // кадр без своего кода показывает код предыдущего
  const has = codes.some((c) => c !== null), last = [...codes].reverse().find((c) => c !== null) || '';
  const ref = last.split('\n');
  // строки по местам последнего кадра (у хода по шагам; у переключателя каждый кадр это свой вариант кода)
  let lines = codes.map((c) => {
    if (c === null) return [];
    const mine = c.split('\n');
    if (s.mode !== 'steps' || mine.length === ref.length) return mine;
    const out = ref.map(() => null);
    let p = 0;
    for (const line of mine) {
      let j = ref.findIndex((r, i) => i >= p && r.trim() === line.trim());
      const same = j >= 0;
      if (!same) j = p;
      out[j] = same ? ref[j] : line; // та же строка стоит сразу с отступом последнего кадра: при шаге она не сдвинется
      p = j + 1;
    }
    return out;
  });
  const rows = Math.max(1, ...lines.map((l) => l.length));
  lines = lines.map((l) => Array.from({ length: rows }, (_, i) => (l[i] === undefined ? null : l[i]))); // строк во всех кадрах поровну
  const widest = lines.flat().reduce((a, l) => (l && l.length > a.length ? l : a), '');
  const guides = !!s.guides || F.some((f) => f.guides), files = F.some((f) => f.files);
  const plan = {
    lines, has, widest,
    snip: has && !guides && !files && s.mode !== 'side' && codes.every((c) => c === null || (!c.includes('\n') && c.length <= 44)), // одна короткая строка: крупно, без окна редактора
    labeled: F.some((f) => (f.mark || []).some((m) => Array.isArray(m) && m[1])),
    tree: F.some((f, k) => (f.view || s.view) === 'boxes') ? kxTree(last, s.alias) : null, // все коробки последнего кадра
    present: codes.map((c) => (c === null ? [] : kxNames(kxTree(c, s.alias)))),
    roles: s.roles || (F.find((f) => f.roles) || {}).roles || null,
  };
  KX_PLAN.set(s, plan);
  return plan;
}
function kxMarks(code, mark) {
  const out = [];
  let from = 0;
  for (const m of mark || []) {
    const piece = Array.isArray(m) ? m[0] : m;
    let at = code.indexOf(piece, from);
    if (at < 0) at = code.indexOf(piece);
    if (at < 0) continue;
    out.push([at, at + piece.length, (Array.isArray(m) && m[1]) || '']);
    from = at + piece.length;
  }
  return out.sort((a, b) => a[0] - b[0]);
}
// строки кода кадра с пометками: [номер или уровень, разметка]; пустое место (строки ещё нет) это [null, '']
function kxLines(lines, o) {
  const code = lines.map((l) => l || '').join('\n'), marks = kxMarks(code, o.mark), paint = (t) => (o.plain ? esc(t) : hl(t, o.lang || 'html'));
  let pos = 0, n = 0;
  return lines.map((line, i) => {
    const text = line || '', a = pos, b = pos + text.length, ind = o.guides ? text.match(/^ */)[0].length : 0;
    pos = b + 1;
    if (line === null) return [null, '', false];
    n++;
    let html = '', at = a + ind;
    for (const [m0, m1, label] of marks) {
      if (m1 <= at || m0 >= b) continue;
      const s0 = Math.max(m0, at), s1 = Math.min(m1, b);
      if (s0 > at) html += paint(code.slice(at, s0));
      html += '<mark class="kx-m' + (o.bad ? ' bad' : '') + '"' + (label && m0 >= a ? ' data-l="' + esc(label) + '"' : '') + '>' + paint(code.slice(s0, s1)) + '</mark>';
      at = s1;
    }
    if (at < b) html += paint(code.slice(at, b));
    return [o.guides ? ind / 2 : n, (ind ? '<span class="kx-ind" style="--n:' + ind / 2 + '">' + ' '.repeat(ind) + '</span>' : '') + html, !!(o.was && o.was[i] === null)];
  });
}
function kxCode(lines, o) {
  const rows = kxLines(lines, o);
  if (o.snip) return '<div class="kx-snip' + (o.bad ? ' bad' : '') + (o.labeled ? ' labeled' : '') + '" data-fix="код" style="--len:' + Math.max(8, o.widest.length) + '"><code>' + rows[0][1] + '</code></div>';
  const side = o.files ? '<div class="kx-files"><b>Проект</b>' + o.files.map((f) => '<span' + (f === o.file ? ' class="on"' : '') + '>' + esc(f) + '</span>').join('') + '</div>' : '';
  return '<div class="code-window kx-code' + (o.bad ? ' bad' : '') + (o.labeled ? ' labeled' : '') + (o.plain ? ' plain' : '') + (o.guides ? ' guides' : '') + '" data-fix="код"><div class="code-head"><span><span class="dots"><i></i><i></i><i></i></span></span><span>' + esc(o.file || 'index.html') + '</span></div><div class="kx-body">' + side
    + '<pre class="code-pre">' + rows.map(([n, html, fresh]) => '<span class="code-line' + (n === null ? ' kx-gap' : '') + (fresh ? ' kx-new' : '') + '"><span class="line-no">' + (n === null || o.plain ? '' : n) + '</span><span>' + (html || ' ') + '</span></span>').join('')
    // невидимая строка-мерка: самая длинная строка из всех кадров. По ней подбирается размер шрифта, поэтому он один во всех состояниях слайда
    + '<span class="code-line kx-sizer" aria-hidden="true"><span class="line-no">' + (o.plain ? '' : '00') + '</span><span>' + esc(o.widest) + '</span></span></pre></div></div>';
}
// коробки вложенности: элемент это коробка, вложенный лежит внутри. Рисуются все коробки последнего кадра: той, которой
// в этом кадре ещё нет, не видно (место занято). Подписи по уровням («родитель», «дочерний») тоже занимают место заранее.
function kxBoxes(nodes, depth, have, was, roles, on) {
  return nodes.map((n) => {
    const i = have.indexOf(n.name), here = i >= 0, j = was ? was.indexOf(n.name) : 0;
    if (here) have.splice(i, 1);
    if (was && j >= 0) was.splice(j, 1);
    return '<div class="kx-box' + (here ? '' : ' ghost') + (here && was && j < 0 ? ' kx-new' : '') + (n.kids.length ? '' : ' leaf') + '"><span class="kx-box-name">' + esc(n.name) + (roles && roles[depth] ? '<i' + (on ? '' : ' class="off"') + '>' + esc(roles[depth]) + '</i>' : '') + '</span>'
      + (n.kids.length ? '<div class="kx-box-kids">' + kxBoxes(n.kids, depth + 1, have, was, roles, on) + '</div>' : '') + '</div>';
  }).join('');
}
// все кадры в одной клетке: высота по самому высокому, виден текущий. Так блок не меняет размер при шаге
const kxStack = (name, k, layers) => '<div class="kx-stack" data-fix="' + name + '">' + layers.map((h, i) => '<div class="kx-layer' + (i === k ? ' cur' : '') + '"' + (i === k ? '' : ' aria-hidden="true"') + '>' + h + '</div>').join('') + '</div>';
const kxSum = (s) => (s.sum ? '<div class="kx-sum m-keep' + (s.term ? ' def' : '') + '" data-fix="вывод">' + (s.term ? '<b>' + esc(s.term) + '</b>' : '') + '<span>' + kxText(s.sum) + '</span></div>' : '');
const KX_LAST = {}; // какой кадр слайда был на экране перед этим: чтобы мягко показать то, что появилось
function stageView(s, st) {
  const F = s.frames, n = F.length, k = Math.max(0, Math.min(st.step || 0, n - 1)), f = F[k], mode = s.mode, P = kxPlan(s);
  const prev = exploring || KX_LAST[current] === undefined || KX_LAST[current] === k ? null : KX_LAST[current];
  if (!exploring) KX_LAST[current] = k;
  const view = f.view || s.view, bad = !!f.bad, file = f.file || s.file, lines = P.lines[k];
  const code = lines.map((l) => l || '').join('\n');
  const winOf = (x, i, was) => kxCode(P.lines[i], { lang: s.lang, file: x.file || s.file, mark: x.mark, bad: !!x.bad, guides: x.guides ?? s.guides, plain: x.look === 'plain', files: x.files, snip: P.snip, labeled: P.labeled, widest: P.widest, was });
  const win = P.has ? winOf(f, k, prev === null ? null : P.lines[prev]) : '';
  // страница: настоящий HTML кадра (учебная запись переведена в настоящие теги), рисует её браузер; вставляется после отрисовки (kxMount)
  const page = view === 'page' ? f.page ?? kxReal(code, s.alias) : null;
  const browser = page === null ? '' : '<div class="browser kx-browser" data-fix="страница"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">' + esc(f.addr || 'страница в браузере') + '</span></div><div class="kx-pageview" data-html="' + esc(page) + '" data-css="' + esc(s.css || '') + '"></div></div>';
  const boxes = view === 'boxes' && P.tree ? '<div class="kx-boxes" data-fix="коробки">' + kxBoxes(P.tree, 0, [...P.present[k]], prev === null ? null : [...P.present[prev]], P.roles, !!(f.roles || s.roles)) + '</div>' : '';
  const heading = (left, right) => '<div class="pane-heading"><span>' + esc(left) + '</span>' + (right ? '<span>' + esc(right) + '</span>' : '') + '</div>';
  const says = F.some((x) => x.say) ? kxStack('фраза', k, F.map((x) => (x.say ? '<div class="mem-step kx-say' + (x.bad ? ' bad' : '') + '">' + kxText(x.say) + '</div>' : ''))) : '';
  const tabs = mode === 'tabs' ? '<div class="kx-tabs m-keep" role="tablist" data-fix="переключатель">' + F.map((x, i) => '<button type="button" role="tab" aria-selected="' + (i === k) + '" class="kx-tab' + (i === k ? ' on' : '') + '" data-action="set-step" data-value="' + i + '">' + esc(x.label || String(i + 1)) + '</button>').join('') + '<span class="key-hint">Пробел: дальше</span></div>' : '';
  const steps = mode === 'steps' || mode === 'side' ? '<div data-fix="шаги">' + stepButtons(k, n) + '</div>' : '';
  const note = s.note ? '<div class="kx-note" data-fix="пометка">' + kxText(s.note) + '</div>' : '';
  // пояснение кадра карточкой: название, пункты по порядку, фраза
  const card = (x, i) => '<div class="kx-card' + (x.bad ? ' bad' : '') + (mode === 'parts' && !i ? ' idle' : '') + '">' + (mode === 'parts' ? '<div class="caps">' + (i ? 'Часть ' + i + ' из ' + (n - 1) : 'Разбор по частям') + '</div>' : '')
    + (x.name ? '<h3>' + esc(x.name) + '</h3>' : '') + (x.points ? '<ol class="kx-list m-keep">' + x.points.map((t) => '<li><span>' + kxText(t) + '</span></li>').join('') + '</ol>' : '') + (x.say ? '<p>' + kxText(x.say) + '</p>' : '') + '</div>';
  const cards = kxStack('пояснение', k, F.map(card));
  const names = mode === 'parts' ? '<div class="kx-parts m-keep" data-fix="части">' + F.slice(1).map((x, i) => '<button type="button" class="kx-part' + (i + 1 === k ? ' on' : '') + '" data-action="set-step" data-value="' + (i + 1) + '"><i>' + (i + 1) + '</i>' + esc(x.name) + '</button>').join('') + '<span class="key-hint">Пробел: следующая часть</span></div>' : '';
  let body;
  // «рядом»: два окна стоят бок о бок (Блокнот и редактор кода), второе появляется вторым шагом на своём месте.
  // Переключателя нет: сравнивают, глядя на оба сразу, и ничего не сдвигается
  if (mode === 'side') body = '<div class="pair kx-pair kx-side">' + F.map((x, i) => '<div class="pane' + (i > k ? ' kx-later' : '') + (i === k && prev !== null && i > prev ? ' kx-new' : '') + '">' + heading(x.label || x.file || '') + winOf(x, i, null) + '</div>').join('') + '</div>' + says;
  else if (!P.has) body = '<div class="kx-solo">' + browser + says + '</div>'; // кода на слайде нет: одна страница и фраза
  else if (P.snip && mode === 'parts') body = '<div class="kx-solo wide">' + win + names + cards + '</div>'; // короткая запись крупно, части и пояснение под ней
  else if (P.snip && !browser && !boxes) body = '<div class="kx-solo">' + win + says + '</div>';
  else {
    // две колонки одной высоты: слева код, справа то, что из него получается. У обеих сверху подпись: верх окон на одной линии
    const side = browser ? heading(f.head || 'Что покажет браузер') + browser : boxes ? heading(f.head || 'Что внутри чего') + boxes
      : heading(f.head || f.label || 'Разбор', mode === 'parts' && k ? k + ' / ' + (n - 1) : '') + cards;
    body = '<div class="pair kx-pair"><div class="pane left">' + heading(file, mode === 'steps' ? 'Шаг ' + (k + 1) + ' / ' + n : '') + win + (browser || boxes ? says : '') + names + steps + '</div><div class="pane right">' + side + '</div></div>';
  }
  return '<div class="kx by-' + mode + '" data-scan-skip>' + note + tabs + body + (mode === 'side' ? steps : '') + kxSum(s) + '</div>';
}
// страница в окне браузера: настоящий HTML в своём отдельном дереве (shadow DOM). Стили слайда на неё не действуют,
// а при шаге она не гаснет и не мигает, как страница в iframe: браузер просто рисует новый HTML на том же месте.
function kxMount() {
  stage.querySelectorAll('.kx-pageview').forEach((host) => { host.attachShadow({ mode: 'open' }).innerHTML = '<style>' + KX_PAGE + host.dataset.css + '</style><div class="pg">' + host.dataset.html + '</div>'; });
}
// Карточки открываются по одной (Пробел): учитель называет свойство, оно появляется, остальные ждут. Места у всех заняты сразу
function pointsView(s, st) {
  const k = s.steps ? Math.max(0, Math.min(st.step || 0, s.cards.length - 1)) : s.cards.length - 1; // без шагов все карточки открыты сразу
  const card = ([t, text, chips], i, cls) => '<button type="button" class="kx-point' + (cls || '') + (i > k ? ' wait' : i === k ? ' now' : '') + '" data-action="set-step" data-value="' + i + '"><h3>' + esc(t) + '</h3>' + (text ? '<p>' + kxText(text) + '</p>' : '') + (chips ? '<span class="kx-chips">' + chips.map((c) => '<span>' + esc(c) + '</span>').join('') + '</span>' : '') + '</button>';
  const sign = (t, i) => '<i' + (i > k ? ' class="wait"' : '') + '>' + t + '</i>';
  const grid = s.plus ? '<div class="kx-plus" data-fix="карточки">' + card(s.cards[0], 0) + sign('+', 1) + card(s.cards[1], 1) + sign('=', 2) + card(s.cards[2], 2, ' sum') + '</div>'
    : '<div class="kx-points" data-fix="карточки" style="grid-template-columns:repeat(' + (s.cols || Math.min(3, s.cards.length)) + ',minmax(0,1fr))">' + s.cards.map((c, i) => card(c, i)).join('') + '</div>';
  return '<div class="kx by-cards" data-scan-skip>' + grid + '<span class="key-hint kx-hint' + (k < s.cards.length - 1 ? '' : ' off') + '" data-fix="подсказка">Пробел: дальше</span>' + kxSum(s) + '</div>';
}
// Задание практики: шаги списком, справа «готово, когда» и таймер. У задания с подсказками шаги идут по одному:
// сделали шаг, сверились, Пробел, следующий.
function taskView(s, st) {
  // тест урока (s.big): большой код для камеры и кнопка, справа «как считается» и таймер; инструкции текстом нет (26.11, Кирилл)
  if (s.big) { const remaining = st.remaining ?? (s.minutes || 0) * 60;
    return '<div class="kx kx-task kx-big" data-scan-skip><div class="kx-bigqr" data-fix="переход">' + (s.qr ? '<div class="kx-qr-big" role="img" aria-label="Код для камеры телефона">' + s.qr + '</div><p>Наведите камеру телефона на код</p>' : '')
      + (s.go ? '<a class="primary kx-goto-btn" href="' + esc(s.go[1]) + '" target="_blank" rel="noopener">' + esc(s.go[0]) + ' →</a>' : '') + '</div>'
      + '<div class="pane right">' + (s.check ? '<div class="kx-card" data-fix="готово"><div class="caps">' + esc(s.checkTitle || 'Готово, когда') + '</div><p>' + kxText(s.check) + '</p></div>' : '')
      + (s.minutes ? '<div class="kx-timer" data-fix="таймер"><div class="minutes" id="timerDisplay" role="timer">' + formatTime(remaining) + '</div><div class="buttons"><button class="primary" data-action="timer">' + (st.running ? 'Пауза' : 'Старт таймера') + '</button><button class="secondary" data-action="timer-reset">Сброс</button></div></div>' : '') + '</div></div>'; }
  const n = s.list.length, k = s.steps ? Math.max(0, Math.min(st.step || 0, n - 1)) : -1, remaining = st.remaining ?? (s.minutes || 0) * 60;
  // ссылка шага: сайт или файл, который нужен именно на этом шаге. Адрес сайта написан в подписи: с проектора его набирают руками
  const link = (i) => { const l = s.links && s.links[i]; if (!l) return ''; const file = /\.(zip|pdf)$/.test(l[1]); return '<a class="kx-step-link" href="' + esc(l[1]) + '"' + (file ? ' download' : ' target="_blank" rel="noopener"') + '>' + esc(l[0]) + ' <span aria-hidden="true">' + (file ? '↓' : '↗') + '</span></a>'; };
  // у задания по шагам класс идёт вместе: текущий шаг обведён, у сделанных галочка; под списком написано, какой шаг сейчас, и кнопка «Шаг сделан»
  const bar = k < 0 ? '' : '<div class="kx-stepbar" data-fix="ход"><b>Шаг ' + (k + 1) + ' из ' + n + '</b><button type="button" class="secondary" data-action="prev-step"' + (k === 0 ? ' disabled' : '') + '>← Назад</button><button type="button" class="primary" data-action="next-step"' + (k === n - 1 ? ' disabled' : '') + '>Шаг сделан →</button><span class="key-hint">или пробел</span></div>';
  return '<div class="kx kx-task" data-scan-skip><div class="pair kx-pair"><div class="pane left"><ol class="kx-steps m-keep' + (n > 6 ? ' many' : '') + '" data-fix="шаги">' + s.list.map((x, i) => '<li class="' + (k < 0 ? '' : i < k ? 'done' : i === k ? 'now' : 'wait') + (s.links && s.links[i] ? ' has-link' : '') + '"><button type="button" data-action="set-step" data-value="' + i + '"' + (k < 0 ? ' disabled' : '') + '><i>' + (k >= 0 && i < k ? '✓' : i + 1) + '</i><span>' + kxText(x) + '</span></button>' + link(i) + '</li>').join('') + '</ol>'
    + bar + '</div>'
    // явная кнопка перехода (тест урока, тренажёр, материалы) и код для камеры телефона: его рисует сервер (server/services/learn.js)
    + '<div class="pane right">' + (s.go ? '<div class="kx-goto' + (s.qr ? '' : ' solo') + '" data-fix="переход">' + (s.qr ? '<div class="kx-qr" role="img" aria-label="Код для камеры телефона">' + s.qr + '</div>' : '')
      + '<div><a class="primary kx-goto-btn" href="' + esc(s.go[1]) + '" target="_blank" rel="noopener">' + esc(s.go[0]) + ' →</a>' + (s.qr ? '<p>С телефона: наведите камеру на код</p>' : '') + '</div></div>' : '')
    + (s.check ? '<div class="kx-card" data-fix="готово"><div class="caps">' + esc(s.checkTitle || 'Готово, когда') + '</div><p>' + kxText(s.check) + '</p></div>' : '')
    + (s.minutes ? '<div class="kx-timer" data-fix="таймер"><div class="minutes" id="timerDisplay" role="timer">' + formatTime(remaining) + '</div><div class="buttons"><button class="primary" data-action="timer">' + (st.running ? 'Пауза' : 'Старт таймера') + '</button><button class="secondary" data-action="timer-reset">Сброс</button></div></div>' : '') + '</div></div></div>';
}
// ───────── Шаблон «компилятор» (26.11, Кирилл: «шаблонным… чтобы ничего не прыгало и не дёргалось при смене… если показываешь
// ошибку, объяснялось её значение… чтобы фокус был всегда один»; правила — docs/STANDARD.md §2.6.2).
// Данные урока: L.compile[demo] = { from, to, toLabel, tool, cases: [{ label, src, line, code, err, meaning, out, say }] }.
// У примера три шага, у каждого один фокус: код в редакторе → что сказал инструмент и что это значит → что уйдёт дальше.
// Раскладка одна на все примеры и шаги: окна кода одной высоты (по самому длинному коду), поле ошибки и строка под
// результатом заняты заранее; не открытое ещё стоит бледным или закрыто подсказкой «Что скажет …?»
function compileView(s, st) {
  const D = L.compile[s.demo || 'main'], i = Math.max(0, Math.min(st.pick || 0, D.cases.length - 1)), c = D.cases[i], k = Math.min(st.step || 0, 2);
  const rows = Math.max(...D.cases.flatMap((x) => [x.src, x.out]).map((t) => String(t).split('\n').length));
  const pad = (t) => t + '\n'.repeat(rows - String(t).split('\n').length);
  const part = (n) => (k === n ? ' is-focus' : k < n ? ' is-wait' : ' is-past');
  return '<div class="cp-wrap"><div class="cp-picks"><div class="caps">Пример</div>' + D.cases.map((x, n) => '<button class="conv-pick' + (n === i ? ' on' : '') + '" data-action="conv" data-value="' + n + '">' + esc(x.label) + '</button>').join('') + '</div>'
    + '<div class="cp-main" data-chars="' + Math.max(...D.cases.flatMap((x) => [x.src, x.out]).flatMap((t) => String(t).split('\n')).map((l) => l.length)) + '"><div class="cp-left">'
    + '<div class="cp-col cp-src' + part(0) + (k >= 1 && c.err ? ' show-err' : '') + '"><div class="pane-heading"><span>' + esc(D.from) + ': в редакторе</span></div>' + codeWindow(pad(c.src), { caption: D.from, active: k >= 1 && c.line ? [c.line] : [] }) + '</div>'
    + '<div class="cp-err' + part(1) + (c.err ? ' bad' : ' good') + '" data-fix="ошибка"><div class="cp-err-in"><div class="cp-msg">' + (c.err ? '<b>' + esc(c.code) + '</b><code>' + esc(c.err) + '</code>' : '<b>✓</b><code>0 ошибок</code>') + '</div><p>' + rich(c.meaning) + '</p></div><span class="cp-wait">Что скажет ' + esc(D.tool || 'компилятор') + '?</span></div>'
    + '</div><div class="cp-col cp-out' + part(2) + '"><div class="pane-heading"><span>' + esc(D.to) + ': ' + esc(D.toLabel || 'в браузер') + '</span></div>' + codeWindow(pad(c.out), { caption: D.to, active: [] }) + '<p class="cp-say">' + rich(c.say) + '</p></div>'
    + '</div>' + stepButtons(k, 3) + '</div>';
}
// ───────── Шаблон «без кода» (26.11, Кирилл: «нужно, чтобы всегда было одно ясное действие… поочерёдно фокус плавно перемещался
// и тема без кода раскрывалась… не текстом, а визуалом… аппликация продуманная… гибко»; правила — docs/STANDARD.md §2.6.2).
// Данные урока: L.scene[demo] = { steps: [{ art, label, say, ...параметры рисунка }], sum, term }. Карточки стоят на своих местах
// с начала (ничего не сдвигается): ещё не открытые бледные, текущая в фокусе, пройденные приглушены. Внизу одна фраза к текущему
// шагу; последний шаг — вывод одной строкой и термин. Рисунок — из библиотеки ART (ниже), а не эмодзи
function sceneView(s, st) {
  const D = L.scene[s.demo || 'main'], n = D.steps.length, k = Math.min(st.step || 0, n), done = k === n;
  const card = (x, i) => '<figure class="sc-card' + (done ? ' is-done' : i === k ? ' is-focus' : i < k ? ' is-past' : ' is-wait') + '"><div class="sc-art">' + (ART[x.art] ? ART[x.art](x) : '') + '</div><figcaption>' + esc(x.label) + '</figcaption></figure>';
  return '<div class="sc-wrap" style="--n:' + n + '"><div class="sc-row">' + D.steps.map(card).join('') + '</div>'
    // термин стоит внизу поля на всех шагах: он называет то, что объясняют карточки; фраза сверху меняется, термин не двигается
    + '<div class="sc-say' + (done ? ' is-sum' : '') + '" data-fix="фраза"><p>' + rich(done ? D.sum : D.steps[k].say) + '</p>' + (D.term ? term(D.term) : '') + '</div>'
    + stepButtons(k, n + 1) + '</div>';
}
// Библиотека рисунков «аппликацией» для шаблона «без кода»: плоские детали в два слоя (деталь и её тень со сдвигом), как
// бумажная аппликация; цвета — фирменный из colors.css и тёплые материалы, как у дома ученика (web/app/house.js).
// Новый рисунок — новая функция здесь по тем же правилам (docs/STANDARD.md §2.6.2), урок только называет его и даёт подписи
const SHADOW = 'var(--art-shadow)', PAPER = '#fffdf8', INKC = '#2b2742', REDC = '#e0525a', CARDB = '#e2b27a', CARDB_D = '#cf9c63', CARDB_T = '#eec58f';
// xml:space="preserve": отступы строк кода в рисунке редактора не схлопываются, и подчёркивание стоит под своим словом
const svgT = (x, y, t, o = {}) => '<text xml:space="preserve" x="' + x + '" y="' + y + '" font-size="' + (o.size || 18) + '" font-weight="' + (o.w || 600) + '" font-family="' + (o.mono ? 'ui-monospace,Menlo,monospace' : 'Inter,system-ui,sans-serif') + '" fill="' + (o.fill || INKC) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') + '>' + esc(t) + '</text>';
const wavy = (x0, x1, y, color = REDC) => { let d = 'M' + x0 + ' ' + y; for (let x = x0; x < x1; x += 8) d += ' q2 -4 4 0 t4 0'; return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.6" stroke-linecap="round"/>'; };
// футболка: cx — середина, y — верх ворота, k — масштаб (40×44 при k = 1)
const tee = (cx, y, k, fill) => { const p = (dx, dy) => (cx + dx * k) + ' ' + (y + dy * k);
  return '<path d="M' + p(-10, 0) + ' L' + p(-20, 4) + ' L' + p(-30, 16) + ' L' + p(-22, 25) + ' L' + p(-16, 20) + ' L' + p(-16, 44) + ' L' + p(16, 44) + ' L' + p(16, 20) + ' L' + p(22, 25) + ' L' + p(30, 16) + ' L' + p(20, 4) + ' L' + p(10, 0) + ' Q' + p(0, 9) + ' ' + p(-10, 0) + ' Z" fill="' + fill + '"/>'; };
// запрещающий знак над чужим предметом
const NO_SIGN = (cx, cy) => '<circle cx="' + cx + '" cy="' + cy + '" r="26" fill="' + PAPER + '" stroke="' + REDC + '" stroke-width="7"/><path d="M' + (cx - 18) + ' ' + (cy - 18) + ' L' + (cx + 18) + ' ' + (cy + 18) + '" stroke="' + REDC + '" stroke-width="7" stroke-linecap="round"/>';
// что видно в открытой коробке: стоит между задней и передней стенкой, низ закрыт передней
const BOX_IN = {
  books: '<rect x="84" y="62" width="22" height="58" rx="3" style="fill:var(--ml-brand)"/><rect x="110" y="72" width="18" height="48" rx="3" fill="#2fa77d"/><rect x="132" y="56" width="20" height="64" rx="3" fill="#f2b84b"/>',
  shirts: tee(98, 46, 1.1, '#8a6fd8') + tee(153, 36, 1.1, '#2fa77d') + tee(208, 46, 1.1, '#f2b84b'),
  toys: '<circle cx="100" cy="86" r="22" fill="#ef6b6b"/><path d="M80 80 Q100 92 120 80" fill="none" stroke="#fff" stroke-width="4"/>'
    + '<rect x="132" y="62" width="40" height="40" rx="6" fill="#4c9be8"/>' + svgT(152, 90, 'A', { size: 22, w: 800, anchor: 'middle', fill: '#fff' })
    + '<polygon points="206,52 230,104 182,104" fill="#f2b84b"/><rect x="194" y="74" width="24" height="7" fill="#2fa77d"/>',
  cups: ['#8a6fd8', '#2fa77d', '#f2b84b'].map((c, i) => { const x = 82 + i * 52; return '<path d="M' + (x + 30) + ' 58 q14 0 14 12 t-14 12" fill="none" stroke="' + c + '" stroke-width="5"/><rect x="' + x + '" y="50" width="32" height="44" rx="6" fill="' + c + '"/>'; }).join(''),
  brick: '<rect x="96" y="50" width="114" height="56" rx="3" fill="#c0583f"/><path d="M96 78 H210 M134 50 V78 M172 50 V78 M115 78 V106 M153 78 V106 M191 78 V106" stroke="#e5a089" stroke-width="3"/>',
};
const ART = {
  // телефон (01.12 сообщение с волной под ошибкой, rows — список под title; 23.12 JavaScript #24, React #15, #16, HTML&CSS #11): bad — волна под значением строки, stamp — наклейка (stale — серая, экран выцвел), notes — жёлтая заметка от руки, restart — «после выкл.», bar — полоса внизу экрана, scrolled — список прокручен
  phone: (o) => { const nb = o.notes, sy = o.scrolled ? -8 : 0, hand = (s) => s.replace('Inter,system-ui,sans-serif', 'Marker Felt,Segoe Print,cursive'), scr = nb ? '#fff1a8' : PAPER;
    const title = o.rows ? svgT(197, 62, o.title || 'МЕНЮ', { size: 15, w: 800, anchor: 'middle' }) : '';
    const list = o.rows ? (nb ? [106, 148, 190].map((y) => '<path d="M144 ' + y + ' H250" stroke="#e3cf6a" stroke-width="2"/>').join('') : '') + o.rows.map(([a, b], i) => { const y = 76 + sy + i * 42;
      return nb ? hand(svgT(150, y + 23, a, { size: Math.min(19, Math.floor(200 / String(a).length)) })) + (b ? hand(svgT(244, y + 23, b, { size: 19, anchor: 'end' })) : '')
        : '<rect x="144" y="' + y + '" width="106" height="34" rx="8" fill="#ece8f6"/>' + svgT(154, y + 23, a, { size: 15 }) + svgT(240, y + 23, b, { size: 15, w: 800, anchor: 'end' })
          + (o.bad === i + 1 ? wavy(236 - String(b).length * 9, 242, y + 30) : ''); }).join('')
      : '<rect x="146" y="58" width="96" height="40" rx="14" style="fill:var(--ml-brand)"/>' + svgT(158, 84, o.hello || 'Привет!', { fill: '#fff', size: 17 })
      + '<rect x="146" y="110" width="104" height="40" rx="14" fill="#ece8f6"/>' + svgT(158, 136, o.text || 'как дила?', { size: 17 }) + wavy(o.from || 195, o.to || 233, 143)
      + '<rect x="146" y="168" width="104" height="44" rx="10" fill="#f1eee8"/><circle cx="162" cy="182" r="4" fill="#cfc8bb"/><circle cx="178" cy="182" r="4" fill="#cfc8bb"/><circle cx="194" cy="182" r="4" fill="#cfc8bb"/><circle cx="210" cy="182" r="4" fill="#cfc8bb"/><circle cx="226" cy="182" r="4" fill="#cfc8bb"/><rect x="160" y="194" width="72" height="8" rx="4" fill="#cfc8bb"/>';
    // при прокрутке шапка с title закрывает верх списка: первая строка срезана её краем
    const screen = '<rect x="134" y="30" width="126" height="196" rx="14" fill="' + scr + '"/>'
      + (o.scrolled ? list + '<rect x="134" y="30" width="126" height="44" rx="14" fill="' + scr + '"/><rect x="134" y="50" width="126" height="24" fill="' + scr + '"/><rect x="134" y="74" width="126" height="4" style="fill:' + SHADOW + '"/>' + title : title + list)
      + (o.bar ? '<rect x="134" y="180" width="126" height="6" style="fill:' + SHADOW + '"/><path d="M134 186 H260 V212 A14 14 0 0 1 246 226 H148 A14 14 0 0 1 134 212 Z" style="fill:var(--ml-brand)"/>' + svgT(197, 212, o.bar, { size: 15, w: 700, anchor: 'middle', fill: '#fff' }) : '');
    const sw = o.stamp ? String(o.stamp).length * 10 + 22 : 0, sc = o.stale ? '#cdbf86' : '#2fa77d';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="131" y="17" width="146" height="236" rx="28" style="fill:' + SHADOW + '"/><rect x="124" y="10" width="146" height="236" rx="28" fill="#3a3550"/>'
      + (o.stale ? '<g opacity=".6">' + screen + '</g>' : screen)
      + (o.stamp ? '<g transform="rotate(-8 240 196)"><rect x="' + (243 - sw / 2) + '" y="185" width="' + sw + '" height="30" rx="6" style="fill:' + SHADOW + '"/><rect x="' + (240 - sw / 2) + '" y="182" width="' + sw + '" height="30" rx="6" fill="' + sc + '"/>'
        + svgT(240, 203, o.stamp, { size: 16, w: 800, anchor: 'middle', fill: o.stale ? INKC : '#fff' }) + '</g>' : '')
      + (o.restart ? '<path d="M361 116 A26 26 0 1 1 348 93.5" fill="none" style="stroke:var(--ml-brand)" stroke-width="6" stroke-linecap="round"/><polygon points="359,99 352,85 343,101" style="fill:var(--ml-brand)"/>'
        + svgT(335, 172, 'после выкл.', { size: 16, w: 700, anchor: 'middle' }) : '')
      + (o.scrolled ? '<path d="M306 96 V170" stroke="#7d8698" stroke-width="5" stroke-linecap="round"/><path d="M294 106 L306 90 L318 106 M294 160 L306 176 L318 160" fill="none" stroke="#7d8698" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' : '')
      + '</svg>'; },
  // касса с экраном оплаты (01.12, TypeScript #3 «union»): ways — способы, которые касса принимает (кнопки на экране);
  // рядом перечёркнут QR-код: этого способа в списке нет. pick (23.12, TypeScript #3 «Проверка») — номер выбранного способа (с 0):
  // его кнопка фирменная, остальные бледные, вместо QR к кассе приложена карта с волнами бесконтактной оплаты
  till: (o) => { const ways = o.ways || ['Карта', 'Наличные'], on = (i) => o.pick == null || o.pick === i;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="77" y="31" width="160" height="212" rx="20" style="fill:' + SHADOW + '"/><rect x="70" y="24" width="160" height="212" rx="20" fill="#3a3550"/>'
      + '<rect x="84" y="40" width="132" height="146" rx="10" fill="' + PAPER + '"/>' + svgT(150, 66, o.title || 'ОПЛАТА', { size: 15, w: 800, anchor: 'middle' })
      + ways.map((w, i) => '<rect x="96" y="' + (80 + i * 48) + '" width="108" height="38" rx="10"' + (on(i) ? ' style="fill:var(--ml-brand)"' : ' fill="#ece8f6"') + '/>' + svgT(150, 105 + i * 48, w, { size: 16, w: 700, anchor: 'middle', fill: on(i) ? '#fff' : '#9a96ad' })).join('')
      + [0, 1, 2].map((c) => [0, 1].map((r) => '<rect x="' + (100 + c * 36) + '" y="' + (198 + r * 18) + '" width="28" height="12" rx="4" fill="#5d5675"/>').join('')).join('')
      + (o.pick != null
        ? '<g transform="rotate(-14 290 150)"><rect x="243" y="123" width="104" height="66" rx="10" style="fill:' + SHADOW + '"/><rect x="236" y="116" width="104" height="66" rx="10" fill="#3d8fc4"/>'
          + '<rect x="252" y="134" width="24" height="18" rx="4" fill="#f2b84b"/><rect x="252" y="162" width="70" height="8" rx="4" fill="#9fd3f2"/></g>'
          + [22, 38].map((r) => '<path d="M' + (300 - r * 0.6) + ' ' + (92 - r * 0.8) + ' A' + r + ' ' + r + ' 0 0 1 ' + (300 + r * 0.6) + ' ' + (92 - r * 0.8) + '" fill="none" stroke="#7d8698" stroke-width="5" stroke-linecap="round"/>').join('')
        : '<rect x="289" y="161" width="66" height="66" rx="8" style="fill:' + SHADOW + '"/><rect x="284" y="156" width="66" height="66" rx="8" fill="' + PAPER + '"/>'
          + [[292, 164], [324, 164], [292, 196]].map(([x, y]) => '<rect x="' + x + '" y="' + y + '" width="18" height="18" rx="2" fill="none" stroke="' + INKC + '" stroke-width="4"/><rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="6" height="6" fill="' + INKC + '"/>').join('')
          + '<rect x="326" y="198" width="7" height="7" fill="' + INKC + '"/><rect x="336" y="206" width="7" height="7" fill="' + INKC + '"/><rect x="326" y="210" width="7" height="5" fill="' + INKC + '"/>'
          + NO_SIGN(317, 132))
      + '</svg>'; },
  // облако с сохранением (01.12, Git #2 «GitHub»): одно сохранение в облаке, его забирают с любого компьютера; places — подписи под ноутбуками.
  // 23.12: off — подпись третьего ноутбука (автора) с погасшим экраном, к нему пунктира нет (HTML&CSS+ #26 «публикация»);
  // alone — облака нет, tag на экране левого ноутбука, у правого запрет (Git #2 «только дома»); flow — 'push', 'pull' или
  // 'both': толстые стрелки вместо пунктира (левый отправляет в облако, правый забирает)
  cloud: (o) => { const places = o.places || ['дома', 'у друга'], laptop = (cx, scr = '#c7e6ff') => '<rect x="' + (cx - 41) + '" y="167" width="82" height="54" rx="6" style="fill:' + SHADOW + '"/><rect x="' + (cx - 46) + '" y="160" width="82" height="54" rx="6" fill="#3a3550"/><rect x="' + (cx - 40) + '" y="166" width="70" height="42" rx="3" fill="' + scr + '"/><rect x="' + (cx - 58) + '" y="214" width="106" height="9" rx="4" fill="#7d8698"/>';
    const xs = o.off ? [70, 200, 330] : [100, 300];
    const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (d, s) => (x2 + Math.cos(a) * d - Math.sin(a) * s).toFixed(1) + ',' + (y2 + Math.sin(a) * d + Math.cos(a) * s).toFixed(1), bx = x2 - Math.cos(a) * 16, by = y2 - Math.sin(a) * 16;
      return '<path d="M' + x1 + ' ' + y1 + ' L' + bx.toFixed(1) + ' ' + by.toFixed(1) + '" style="stroke:var(--ml-brand)" stroke-width="10" stroke-linecap="round"/><polygon points="' + p(4, 0) + ' ' + p(-22, -17) + ' ' + p(-22, 17) + '" style="fill:var(--ml-brand)"/>'; };
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (o.alone ? '' : o.flow ? (o.flow !== 'pull' ? arrow(xs[0] + 8, 150, 146, 112) : '') + (o.flow !== 'push' ? arrow(256, 112, xs[1] - 8, 150) : '')
        : '<path d="M150 106 L' + (xs[0] + 6) + ' 160 M' + (o.off ? '202 118' : '250 106') + ' L' + (xs[1] - 6) + ' 160" style="stroke:var(--ml-brand)" stroke-width="4" stroke-dasharray="8 7" stroke-linecap="round"/>')
      + (o.alone ? '' : '<g style="fill:' + SHADOW + '" transform="translate(7 7)"><circle cx="160" cy="78" r="30"/><circle cx="202" cy="58" r="38"/><circle cx="244" cy="80" r="28"/><rect x="140" y="76" width="124" height="38" rx="19"/></g>'
        + '<g fill="' + PAPER + '"><circle cx="160" cy="78" r="30"/><circle cx="202" cy="58" r="38"/><circle cx="244" cy="80" r="28"/><rect x="140" y="76" width="124" height="38" rx="19"/></g>'
        + '<rect x="166" y="66" width="72" height="30" rx="8" style="fill:var(--ml-brand)"/>' + svgT(202, 87, o.tag || 'Слот 3', { size: 15, w: 700, anchor: 'middle', fill: '#fff' }))
      + laptop(xs[0]) + laptop(xs[1]) + svgT(xs[0] - 5, 248, places[0], { size: 15, w: 700, anchor: 'middle', fill: '#7d8698' }) + svgT(xs[1] - 5, 248, places[1], { size: 15, w: 700, anchor: 'middle', fill: '#7d8698' })
      + (o.off ? laptop(xs[2], '#5d5675') + svgT(xs[2] - 5, 248, o.off, { size: 15, w: 700, anchor: 'middle', fill: '#7d8698' }) : '')
      + (o.alone ? '<rect x="' + (xs[0] - 38) + '" y="175" width="66" height="24" rx="6" style="fill:var(--ml-brand)"/>' + svgT(xs[0] - 5, 192, o.tag || 'Слот 3', { size: 13, w: 700, anchor: 'middle', fill: '#fff' }) + NO_SIGN(xs[1] - 5, 112) : '')
      + '</svg>'; },
  // сортер (01.12, TypeScript #2 «interface»): доска с отверстиями круг, квадрат, треугольник; квадратный кубик входит в своё
  // отверстие, звезда не подходит ни к одному и перечёркнута — пролезает только то, что совпало по форме
  shapes: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<rect x="37" y="157" width="232" height="72" rx="12" style="fill:' + SHADOW + '"/><rect x="30" y="150" width="232" height="72" rx="12" fill="' + CARDB + '"/><rect x="30" y="150" width="232" height="14" rx="7" fill="' + CARDB_T + '"/>'
    + '<circle cx="76" cy="190" r="20" fill="#8a6a3c"/><rect x="126" y="171" width="38" height="38" rx="4" fill="#8a6a3c"/><polygon points="218,170 240,208 196,208" fill="#8a6a3c"/>'
    + '<rect x="129" y="92" width="34" height="34" rx="4" style="fill:var(--ml-brand)"/><path d="M146 134 V158" stroke="#2fa77d" stroke-width="4" stroke-dasharray="6 5" stroke-linecap="round"/><path d="M138 150 L146 160 L154 150" fill="none" stroke="#2fa77d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<polygon points="' + [...Array(10)].map((_, i) => { const r = i % 2 ? 14 : 32, a = -Math.PI / 2 + i * Math.PI / 5; return (322 + r * Math.cos(a)).toFixed(1) + ',' + (190 + r * Math.sin(a)).toFixed(1); }).join(' ') + '" fill="#f2b84b"/>'
    + NO_SIGN(322, 126) + '</svg>',
  // подписанная коробка: на ней написано, что внутри; чужой предмет рядом перечёркнут. alone — без чужого предмета (27.11,
  // JavaScript #1 «переменная»), sealed — коробка заклеена лентой: внутрь ничего не положить (const).
  // 01.12 (Кирилл: «та же кастрюля, хотя про одежду речь»): inside — что видно в открытой коробке (BOX_IN: books, shirts, toys,
  // cups, brick), no — чужой размер на футболке вместо кастрюли, pad — мягкая прокладка между вещами и стенкой (Box Model)
  // 23.12 (TypeScript #4 и #6, JavaScript #1 и #20, HTML&CSS #7): verdict 'ok' | 'no' — галочка или запрет у открытой коробки; center — коробка посередине, табличка по длине tag; taken — номер вещи (с 0), её держит рука над коробкой, hold — бирка у неё; inside 'tallbooks' — четыре высокие книги; wrap — пупырчатая плёнка вокруг книг
  box: (o) => { const tall = (x, top, c) => '<rect x="' + x + '" y="' + top + '" width="24" height="' + (120 - top) + '" rx="3" fill="' + c + '"/><rect x="' + x + '" y="' + (top + 12) + '" width="24" height="6" fill="#fff" fill-opacity=".55"/>';
    // вещи наборов по одной: вместе это те же строки, что BOX_IN.books, toys, cups; [вещь, середина по x, низ]
    const IT = {
      books: [['<rect x="84" y="62" width="22" height="58" rx="3" style="fill:var(--ml-brand)"/>', 95, 120], ['<rect x="110" y="72" width="18" height="48" rx="3" fill="#2fa77d"/>', 119, 120], ['<rect x="132" y="56" width="20" height="64" rx="3" fill="#f2b84b"/>', 142, 120]],
      tallbooks: [[tall(80, 40, '#4c9be8'), 92, 120], [tall(108, 34, '#2fa77d'), 120, 120], [tall(136, 44, '#f2b84b'), 148, 120], [tall(164, 38, '#ef6b6b'), 176, 120]],
      toys: [['<circle cx="100" cy="86" r="22" fill="#ef6b6b"/><path d="M80 80 Q100 92 120 80" fill="none" stroke="#fff" stroke-width="4"/>', 100, 108],
        ['<rect x="132" y="62" width="40" height="40" rx="6" fill="#4c9be8"/>' + svgT(152, 90, 'A', { size: 22, w: 800, anchor: 'middle', fill: '#fff' }), 152, 102],
        ['<polygon points="206,52 230,104 182,104" fill="#f2b84b"/><rect x="194" y="74" width="24" height="7" fill="#2fa77d"/>', 206, 104]],
      cups: ['#8a6fd8', '#2fa77d', '#f2b84b'].map((c, i) => { const x = 82 + i * 52; return ['<path d="M' + (x + 30) + ' 58 q14 0 14 12 t-14 12" fill="none" stroke="' + c + '" stroke-width="5"/><rect x="' + x + '" y="50" width="32" height="44" rx="6" fill="' + c + '"/>', x + 20, 94]; }),
    };
    const list = IT[o.inside] || (BOX_IN[o.inside] ? null : IT.books), held = list && list[o.taken], X = o.center && !held ? 72 : 0;
    const tag = o.tag || 'КНИГИ', pw = o.center ? Math.max(114, tag.length * 17 + 30) : 114;
    const bub = (x, y, w, h) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" fill="#bfe0f2"/>' + [...Array(Math.max(1, Math.floor((h - 4) / 14)))].map((_, r) => [...Array(Math.max(1, Math.floor((w - 4) / 14)))].map((_, c) => '<circle cx="' + (x + 9 + c * 14 + (r % 2) * 4) + '" cy="' + (y + 9 + r * 14) + '" r="4.5" fill="#e6f4fb"/>').join('')).join('');
    const inner = list ? list.filter((it) => it !== held).map((it) => it[0]).join('') : BOX_IN[o.inside];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">' + (X ? '<g transform="translate(' + X + ' 0)">' : '')
    + '<rect x="65" y="111" width="190" height="136" rx="8" style="fill:' + SHADOW + '"/>'
    + (o.sealed ? '' : '<polygon points="58,104 76,86 230,86 248,104" fill="' + CARDB_D + '"/>' // задняя стенка изнутри: вещи стоят в коробке
      + (o.pad ? '<rect x="64" y="40" width="178" height="66" rx="10" fill="#bfe0f2"/>' + [0, 1, 2].map((r) => [76, 98, 120, 142, 164, 186, 208, 230].map((x) => '<circle cx="' + (x + (r % 2) * 11) + '" cy="' + (52 + r * 18) + '" r="6" fill="#e6f4fb"/>').join('')).join('') : '')
      + (o.wrap ? bub(64, 50, 50, 70) + bub(192, 50, 50, 70) + '<g transform="translate(35 0)">' + inner + '</g>' + bub(64, 40, 178, 16) : inner))
    + '<rect x="58" y="104" width="190" height="136" rx="8" fill="' + CARDB + '"/><rect x="58" y="104" width="190" height="14" fill="' + CARDB_D + '"/>' // передняя стенка закрывает низ книг
    + (o.sealed ? '<polygon points="58,104 76,86 230,86 248,104" fill="' + CARDB_T + '"/><rect x="140" y="86" width="26" height="18" fill="#efe2b4"/><rect x="140" y="104" width="26" height="40" fill="#efe2b4"/>'
      : '<polygon points="58,104 34,82 120,82 140,104" fill="' + CARDB_T + '"/><polygon points="248,104 272,82 186,82 166,104" fill="' + CARDB_T + '"/>')
    + '<rect x="' + (153 - pw / 2) + '" y="150" width="' + pw + '" height="46" rx="8" fill="' + PAPER + '"/>' + svgT(153, 181, tag, { size: 22, w: 800, anchor: 'middle' })
    + (o.alone || o.verdict || held ? '' : '<ellipse cx="320" cy="214" rx="46" ry="12" style="fill:' + SHADOW + '"/>'
      + (o.no ? tee(320, 156, 1.35, '#ef6b6b') + svgT(320, 200, o.no, { size: 20, w: 800, anchor: 'middle', fill: '#fff' }) // чужой размер: футболка с биркой
        : '<rect x="282" y="158" width="76" height="54" rx="10" fill="#9aa3b5"/><rect x="276" y="152" width="88" height="12" rx="6" fill="#b8c0cf"/><rect x="358" y="172" width="26" height="8" rx="4" fill="#7d8698"/>')
      + NO_SIGN(320, 140))
    + (o.verdict === 'ok' ? '<circle cx="313" cy="73" r="26" style="fill:' + SHADOW + '"/><circle cx="308" cy="68" r="26" fill="#2fa77d"/><path d="M295 68 L304 78 L322 58" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
      : o.verdict === 'no' ? NO_SIGN(308, 68) : '')
    // вынутая вещь: рука справа держит её над коробкой, дуга от коробки к ней
    + (held ? '<path d="M176 74 Q228 -2 282 70" fill="none" style="stroke:var(--ml-brand)" stroke-width="5" stroke-linecap="round"/><path d="M268 62 L283 72 L285 54" fill="none" style="stroke:var(--ml-brand)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<rect x="291" y="135" width="120" height="26" rx="13" style="fill:' + SHADOW + '"/><rect x="286" y="130" width="120" height="26" rx="13" fill="#f2c39b"/><rect x="356" y="124" width="50" height="38" rx="6" fill="#8a6fd8"/>'
      + '<g transform="translate(' + (322 - held[1]) + ' ' + (132 - held[2]) + ')">' + held[0] + '</g>'
      + '<rect x="296" y="110" width="16" height="34" rx="8" fill="#f2c39b"/>'
      + (o.hold ? (() => { const w = String(o.hold).length * 12 + 26; return '<path d="M322 50 V66" stroke="#8a6a3c" stroke-width="3"/><rect x="' + (327 - w / 2) + '" y="23" width="' + w + '" height="30" rx="8" style="fill:' + SHADOW + '"/><rect x="' + (322 - w / 2) + '" y="18" width="' + w + '" height="30" rx="8" fill="' + PAPER + '"/>' + svgT(322, 39, o.hold, { size: 17, w: 800, anchor: 'middle' }); })() : '') : '')
    + (X ? '</g>' : '') + '</svg>'; },
  // ячейки на полке (27.11, JavaScript #8 «строки», #9, #11; 23.12 #13 «поиск», Nest #10 «транзакции»): items с номерами с нуля (nums: false без них), mark обведена, title над полкой, seen — последняя проверенная (правее бледные, «не смотрели»), back — вещь из корзины стрелкой обратно в ячейку
  cells: (o) => { const items = o.items || ['К', 'О', 'Ф', 'Е'], w = Math.max(52, Math.max(...items.map((v) => String(v).length)) * 12 + 18), gap = 8, x0 = (400 - items.length * w - (items.length - 1) * gap) / 2;
    const dim = (i) => o.seen != null && i > o.seen, xa = x0 + (o.seen + 1) * (w + gap), xb = x0 + items.length * (w + gap) - gap;
    const bc = o.back != null ? x0 + o.back * (w + gap) + w / 2 : 0, bx = bc > 200 ? 64 : 336, sx = bc > 200 ? bx + 36 : bx - 36;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (o.title ? svgT(200, 64, o.title, { size: 16, w: 800, anchor: 'middle' }) : '')
      + '<rect x="' + (x0 - 12) + '" y="170" width="' + (items.length * w + (items.length - 1) * gap + 24) + '" height="12" rx="4" fill="#b98552"/>'
      + items.map((v, i) => { const x = x0 + i * (w + gap), cx = x + w / 2;
        const cell = '<rect x="' + (x + 6) + '" y="104" width="' + w + '" height="66" rx="8" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="98" width="' + w + '" height="66" rx="8" fill="' + PAPER + '"'
          + (o.mark === i || o.back === i ? ' style="stroke:var(--ml-brand)" stroke-width="4"' : ' stroke="#d9d3c4" stroke-width="2"') + '/>' + svgT(cx, 138, String(v), { size: 18, w: 700, anchor: 'middle', mono: true });
        return (dim(i) ? '<g opacity=".35">' + cell + '</g>' : cell)
          + (o.nums === false || dim(i) ? '' : svgT(cx, 210, String(i), { size: 16, w: 700, anchor: 'middle', mono: true, fill: '#8a6fd8' })); }).join('')
      + (o.seen != null && o.seen < items.length - 1 ? '<path d="M' + xa + ' 190 V198 H' + xb + ' V190" fill="none" stroke="#7d8698" stroke-width="3" stroke-linejoin="round"/>' + svgT((xa + xb) / 2, 226, 'не смотрели', { size: 17, w: 700, anchor: 'middle' }) : '')
      + (o.back != null ? '<polygon points="' + (bx - 27) + ',39 ' + (bx + 37) + ',39 ' + (bx + 31) + ',71 ' + (bx - 21) + ',71" style="fill:' + SHADOW + '"/>'
        + '<path d="M' + (bx - 22) + ' 32 Q' + bx + ' 4 ' + (bx + 22) + ' 32" fill="none" stroke="#c94a4f" stroke-width="5" stroke-linecap="round"/>'
        + '<polygon points="' + (bx - 32) + ',34 ' + (bx + 32) + ',34 ' + (bx + 26) + ',66 ' + (bx - 26) + ',66" fill="#ef6b6b"/>'
        + [-14, 0, 14].map((d) => '<rect x="' + (bx + d - 3) + '" y="42" width="6" height="16" rx="3" fill="#c94a4f"/>').join('')
        + '<path d="M' + sx + ' 44 Q' + bc + ' 14 ' + bc + ' 80" fill="none" style="stroke:var(--ml-brand)" stroke-width="5" stroke-linecap="round"/>'
        + '<path d="M' + (bc - 10) + ' 76 L' + bc + ' 90 L' + (bc + 10) + ' 76 Z" style="fill:var(--ml-brand)"/>' : '')
      + '</svg>'; },
  // машинка (27.11, JavaScript #6 «функции»): положили одно, получили другое; name — подпись на машинке
  // 23.12 (JavaScript #6): apples — сколько яблок положили, cups — сколько стаканов сока вышло (вместо плашек input и output)
  machine: (o) => { const grid = (n, cx, f) => { const per = n <= 2 ? n : Math.ceil(n / 2), rows = n <= 2 ? 1 : 2;
      return [...Array(n)].map((_, k) => { const r = Math.floor(k / per), inRow = r === rows - 1 ? n - per * r : per; return f(cx + ((k % per) - (inRow - 1) / 2) * 38, 134 + (r - (rows - 1) / 2) * 38); }).join(''); };
    const apple = (x, y) => '<circle cx="' + (x + 4) + '" cy="' + (y + 4) + '" r="16" style="fill:' + SHADOW + '"/><circle cx="' + x + '" cy="' + y + '" r="16" fill="' + REDC + '"/><rect x="' + (x - 1.5) + '" y="' + (y - 22) + '" width="3" height="9" rx="1.5" fill="#8a6a3c"/><ellipse cx="' + (x + 7) + '" cy="' + (y - 18) + '" rx="7" ry="3.5" fill="#2fa77d" transform="rotate(-25 ' + (x + 7) + ' ' + (y - 18) + ')"/>';
    const cup = (x, y) => '<polygon points="' + (x - 11) + ',' + (y - 13) + ' ' + (x + 19) + ',' + (y - 13) + ' ' + (x + 15) + ',' + (y + 27) + ' ' + (x - 7) + ',' + (y + 27) + '" style="fill:' + SHADOW + '"/>'
      + '<polygon points="' + (x - 15) + ',' + (y - 18) + ' ' + (x + 15) + ',' + (y - 18) + ' ' + (x + 11) + ',' + (y + 22) + ' ' + (x - 11) + ',' + (y + 22) + '" fill="#f4ead8"/><rect x="' + (x - 14) + '" y="' + (y - 2) + '" width="28" height="10" fill="' + CARDB + '"/><ellipse cx="' + x + '" cy="' + (y - 18) + '" rx="15" ry="5" fill="#f2b84b"/>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + (o.apples ? grid(o.apples, 72, apple) : '<rect x="26" y="114" width="92" height="40" rx="12" fill="#ece8f6"/>' + svgT(72, 140, o.input || 'яблоки', { size: 16, w: 700, anchor: 'middle' }))
    + '<path d="M124 134 H146" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><path d="M140 126 L150 134 L140 142" fill="none" stroke="' + INKC + '" stroke-width="4" stroke-linejoin="round"/>'
    + '<rect x="161" y="77" width="96" height="120" rx="14" style="fill:' + SHADOW + '"/><rect x="154" y="70" width="96" height="120" rx="14" fill="#8a6fd8"/><polygon points="174,70 230,70 216,52 188,52" fill="#6f55c2"/>'
    + '<circle cx="202" cy="114" r="18" fill="' + PAPER + '"/><circle cx="202" cy="114" r="7" fill="#6f55c2"/>' + svgT(202, 172, o.name || 'функция', { size: 13, w: 700, anchor: 'middle', fill: '#fff', mono: true })
    + '<path d="M256 134 H278" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><path d="M272 126 L282 134 L272 142" fill="none" stroke="' + INKC + '" stroke-width="4" stroke-linejoin="round"/>'
    + (o.cups ? grid(o.cups, 336, cup) : '<rect x="288" y="114" width="92" height="40" rx="12" fill="#f2b84b"/>' + svgT(334, 140, o.output || 'сок', { size: 16, w: 700, anchor: 'middle' }))
    + '</svg>'; },
  // документ и копия (27.11, JavaScript #13 «ссылка или копия»): copy — у каждого свой лист, иначе два человека смотрят в один;
  // edit — на листе b дописана строка (при общем листе она видна обоим).
  // 23.12 (NestJS #3 «экспорт модуля»): who — два слова под кружками вместо a и b; rows — строки на листе вместо серых полос;
  // editRow — дописанная строка словами (фирменным цветом, при edit)
  docs: (o) => { const rows = o.rows, sheet = (x, mine) => '<rect x="' + (x + 7) + '" y="97" width="104" height="134" rx="8" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="90" width="104" height="134" rx="8" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>'
      + (rows ? rows.map((t, i) => svgT(x + 14, 124 + i * 26, t, { size: 17, w: 700 })).join('') + (mine && o.edit && o.editRow ? svgT(x + 14, 124 + rows.length * 26, o.editRow, { size: 17, w: 800, fill: 'var(--ml-brand)' }) : '')
        : [112, 132, 152].map((y) => '<rect x="' + (x + 14) + '" y="' + y + '" width="76" height="8" rx="4" fill="#e9e4d8"/>').join(''))
      + (mine && o.edit && !rows ? '<rect x="' + (x + 14) + '" y="172" width="60" height="8" rx="4" style="fill:var(--ml-brand)"/>' : '');
    const who = (x, t, to) => o.who
      ? '<circle cx="' + x + '" cy="24" r="14" fill="#ece8f6"/><circle cx="' + x + '" cy="20" r="5" fill="#8a6fd8"/><path d="M' + (x - 8) + ' 33 Q' + x + ' 24 ' + (x + 8) + ' 33 Z" fill="#8a6fd8"/>'
        + svgT(x, 56, t, { size: 14, w: 800, anchor: 'middle' }) + '<path d="M' + x + ' 64 L' + to + ' 86" stroke="#8a6fd8" stroke-width="3" stroke-linecap="round"/>'
      : '<circle cx="' + x + '" cy="40" r="16" fill="#ece8f6"/>' + svgT(x, 46, t, { size: 17, w: 800, anchor: 'middle', mono: true }) + '<path d="M' + x + ' 58 L' + to + ' 86" stroke="#8a6fd8" stroke-width="3" stroke-linecap="round"/>';
    const [a, b] = o.who || ['a', 'b'];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (o.copy ? sheet(70, false) + sheet(226, true) + who(122, a, 122) + who(278, b, 278) : sheet(148, true) + who(110, a, 176) + who(290, b, 224))
      + '</svg>'; },
  // табличка на двери (27.11, JavaScript #15 «изменение страницы»): text — надпись, closed — красная сторона.
  // 23.12: flip (JavaScript #15) — табличку переворачивают: она сжата, за ней край другой стороны, под ней стрелка поворота;
  // window (HTML+ #23 «куда сдать») — картонная табличка над окошком приёма, в щель окошка вставлен бланк
  sign: (o) => { const face = o.closed ? REDC : '#2fa77d', back = o.closed ? '#2fa77d' : REDC, text = o.text || (o.closed ? 'ЗАКРЫТО' : 'ОТКРЫТО');
    if (o.window) return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="47" y="85" width="320" height="168" rx="12" style="fill:' + SHADOW + '"/><rect x="40" y="78" width="320" height="168" rx="12" fill="#b98552"/>'
      + '<rect x="112" y="100" width="176" height="96" rx="8" fill="#c7e6ff"/><path d="M128 110 L150 110 M128 122 L140 122" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'
      + '<rect x="146" y="188" width="108" height="20" rx="6" fill="#3a3550"/><rect x="90" y="206" width="220" height="14" rx="4" fill="#a8743f"/>'
      + '<rect x="166" y="194" width="68" height="62" rx="3" fill="' + PAPER + '"/>' + [208, 222, 236].map((y) => '<rect x="176" y="' + y + '" width="48" height="5" rx="2.5" fill="#d9d3c4"/>').join('')
      + '<circle cx="200" cy="12" r="5" fill="#7d8698"/><path d="M200 12 L150 30 M200 12 L250 30" stroke="#7d8698" stroke-width="3"/>'
      + '<rect x="125" y="35" width="160" height="50" rx="10" style="fill:' + SHADOW + '"/><rect x="120" y="30" width="160" height="50" rx="10" fill="' + CARDB + '"/>'
      + svgT(200, 64, text, { size: 24, w: 800, anchor: 'middle' })
      + '</svg>';
    const k = o.flip ? 0.6 : 1, l = 200 - 110 * k, r = 200 + 110 * k;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<circle cx="200" cy="40" r="6" fill="#7d8698"/><path d="M200 40 L' + (l + 40 * k) + ' 100 M200 40 L' + (r - 40 * k) + ' 100" stroke="#7d8698" stroke-width="3"/>'
      + (o.flip ? '<rect x="' + (l + 7) + '" y="107" width="' + (r - l + 18) + '" height="100" rx="14" style="fill:' + SHADOW + '"/><rect x="' + (l + 18) + '" y="96" width="' + (r - l) + '" height="100" rx="14" fill="' + back + '"/>'
        : '<rect x="97" y="107" width="220" height="100" rx="14" style="fill:' + SHADOW + '"/>')
      + '<rect x="' + l + '" y="100" width="' + (r - l) + '" height="100" rx="14" fill="' + face + '"/>'
      + (o.flip ? '<g transform="translate(200 0) scale(' + k + ' 1) translate(-200 0)">' + svgT(200, 160, text, { size: 26, w: 800, anchor: 'middle', fill: '#fff' }) + '</g>'
        + '<path d="M118 214 Q200 252 282 214" fill="none" style="stroke:var(--ml-brand)" stroke-width="5" stroke-linecap="round"/><path d="M266 208 L284 213 L276 230" fill="none" style="stroke:var(--ml-brand)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        : svgT(200, 160, text, { size: 26, w: 800, anchor: 'middle', fill: '#fff' }))
      + '</svg>'; },
  // дверь со звонком (27.11, JavaScript #16 «события»; 23.12 люди для js/16): ring — звонок звенит, вокруг кнопки волны; host 'busy' — хозяин за столиком спиной к двери, 'go' — идёт к двери; guest — гость жмёт кнопку
  door: (o) => { const shirt = (x, y, w, h, c) => '<rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="' + w + '" height="' + h + '" rx="12" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="' + c + '"/>';
    const limb = (d, c, wd) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + wd + '" stroke-linecap="round" stroke-linejoin="round"/>', head = (cx, cy) => '<circle cx="' + cx + '" cy="' + cy + '" r="14" fill="#3a3550"/>';
    const host = o.host === 'busy'
      ? '<rect x="12" y="150" width="64" height="9" rx="4" fill="#a8743f"/><rect x="40" y="158" width="9" height="86" fill="#a8743f"/><rect x="24" y="132" width="18" height="18" rx="4" fill="' + PAPER + '"/><path d="M42 136 q8 0 8 6 t-8 6" fill="none" stroke="' + PAPER + '" stroke-width="3"/>'
        + limb('M92 182 H66 V240', '#3a3550', 13) + '<rect x="80" y="180" width="40" height="9" rx="4" fill="#a8743f"/><rect x="112" y="128" width="9" height="116" rx="4" fill="#a8743f"/><rect x="84" y="188" width="7" height="56" fill="#a8743f"/>'
        + shirt(80, 116, 30, 70, '#2fa77d') + limb('M88 128 L64 146 L46 142', '#2fa77d', 11) + head(96, 98)
      : o.host === 'go'
        ? limb('M12 120 H44 M4 142 H40 M14 164 H46', '#7d8698', 5) + limb('M86 178 L70 240 M96 178 L112 240', '#3a3550', 13)
          + shirt(72, 112, 34, 74, '#2fa77d') + limb('M80 124 L62 160 M100 124 L118 156', '#2fa77d', 11) + head(89, 94) : '';
    const guest = o.guest ? limb('M360 178 L352 240 M370 178 L380 240', '#3a3550', 13) + shirt(348, 112, 34, 74, '#f2b84b') + limb('M352 126 L326 132', '#f2b84b', 11) + head(366, 94) : '';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">' + host + guest + (o.host ? '<g transform="translate(14 0)">' : '')
      + '<rect x="137" y="37" width="140" height="210" rx="6" style="fill:' + SHADOW + '"/><rect x="130" y="30" width="140" height="210" rx="6" fill="#b98552"/>'
      + '<rect x="146" y="48" width="108" height="78" rx="4" fill="#a8743f"/><rect x="146" y="140" width="108" height="84" rx="4" fill="#a8743f"/><circle cx="250" cy="136" r="7" fill="#f2b84b"/>'
      + '<rect x="300" y="110" width="30" height="40" rx="6" fill="#3a3550"/><circle cx="315" cy="130" r="8" fill="' + (o.ring ? '#f2b84b' : '#d9d3c4') + '"/>'
      + (o.ring ? [16, 28].map((r) => '<path d="M' + (315 + r * 0.7) + ' ' + (130 - r * 0.7) + ' A' + r + ' ' + r + ' 0 0 1 ' + (315 + r * 0.7) + ' ' + (130 + r * 0.7) + '" fill="none" style="stroke:var(--ml-brand)" stroke-width="4" stroke-linecap="round"/>').join('') : '')
      + (o.host ? '</g>' : '') + '</svg>'; },
  // светофор (27.11, JavaScript #5 «условия»): on — какой свет горит: green, yellow или red; tag (23.12, JavaScript #5) — табличка
  // справа цветом горящего света, что делаем (до 10 знаков), светофор сдвинут влево; off — все огни погасли (светофор сломан)
  lights: (o) => { const dx = o.tag ? -70 : 0, lamps = [['red', REDC, 56], ['yellow', '#f2b84b', 110], ['green', '#2fa77d', 164]], lit = o.off ? null : lamps.find(([k]) => k === o.on);
    const tw = Math.min(200, String(o.tag || '').length * 17 + 40), tc = lit ? lit[1] : '#7d8698';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="' + (197 + dx) + '" y="200" width="12" height="52" fill="#7d8698"/><rect x="' + (167 + dx) + '" y="27" width="80" height="180" rx="18" style="fill:' + SHADOW + '"/><rect x="' + (160 + dx) + '" y="20" width="80" height="180" rx="18" fill="#3a3550"/>'
      + lamps.map(([k, c, y]) => '<circle cx="' + (200 + dx) + '" cy="' + y + '" r="20" fill="' + c + '"' + (lit && lit[0] === k ? '' : ' fill-opacity=".22"') + '/>').join('')
      // на жёлтой табличке белый текст не читается с последней парты: на ней текст тёмный
      + (o.tag ? '<rect x="' + (297 - tw / 2) + '" y="85" width="' + tw + '" height="64" rx="12" style="fill:' + SHADOW + '"/><rect x="' + (290 - tw / 2) + '" y="78" width="' + tw + '" height="64" rx="12" fill="' + tc + '"/>'
        + svgT(290, 120, o.tag, { size: 26, w: 800, anchor: 'middle', fill: tc === '#f2b84b' ? INKC : '#fff' }) : '')
      + '</svg>'; },
  // чертёж (27.11, TypeScript #5 «Классы»): синий лист с контуром дома и подписью — один чертёж для многих объектов
  plan: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<rect x="67" y="37" width="270" height="196" rx="12" style="fill:' + SHADOW + '"/><rect x="60" y="30" width="270" height="196" rx="12" fill="#2f5fa8"/>'
    + '<g stroke="#ffffff" stroke-opacity=".14" stroke-width="1">' + [80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300].map((x) => '<line x1="' + x + '" y1="38" x2="' + x + '" y2="218"/>').join('') + [50, 70, 90, 110, 130, 150, 170, 190, 210].map((y) => '<line x1="68" y1="' + y + '" x2="322" y2="' + y + '"/>').join('') + '</g>'
    + '<g fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"><path d="M130 176 L130 118 L195 74 L260 118 L260 176 Z"/><rect x="182" y="134" width="28" height="42"/><rect x="144" y="128" width="26" height="22"/><rect x="222" y="128" width="26" height="22"/></g>'
    + svgT(76, 208, o.tag || 'class House', { fill: '#ffffff', mono: true, size: 15, w: 600 })
    + '</svg>',
  // 23.12 (JavaScript #14 «DOM»): mark: дом (с 0) в фирменной рамке и лупа над ним, дома с той же подписью приглушены; empty: вместо дома пустой участок с перечёркнутой табличкой; mixed: дома разной формы, по одному виду на подпись
  houses: (o) => { const names = o.names || ['a', 'b', 'c'], doors = ['#ef6b6b', '#46c08a', '#f2b84b', '#4c9be8', '#8a6fd8'], dim = (i) => o.mark != null && i !== o.mark && names[i] === names[o.mark];
    const kinds = { tall: [58, 118], low: [104, 62], porch: [80, 84], base: [84, 80] }, uniq = [...new Set(names)];
    const list = o.mixed ? names.map((t) => ['tall', 'low', 'porch', 'base'][uniq.indexOf(t) % 4]) : [];
    const sum = list.reduce((a, k) => a + kinds[k][0], 0), sc = Math.min(1, (372 - 18 * (list.length - 1)) / (sum || 1));
    const slots = o.mixed ? list.map((k, i) => ({ x: Math.round((400 - sum * sc - 18 * (list.length - 1)) / 2 + list.slice(0, i).reduce((a, q) => a + kinds[q][0] * sc + 18, 0)), w: Math.round(kinds[k][0] * sc), h: kinds[k][1], k }))
      : [22, 142, 262].map((x) => ({ x, w: 102, h: 92 }));
    const top = (s) => (o.mixed ? 202 - s.h - Math.min(50, Math.round(s.w * 0.49)) : 62);
    // прежний дом по чертежу: без mixed строки те же, что до 23.12
    const same = (i) => { const x = slots[i].x, c = doors[i];
      return '<rect x="' + (x + 7) + '" y="117" width="102" height="92" rx="6" style="fill:' + SHADOW + '"/>'
        + '<rect x="' + x + '" y="110" width="102" height="92" rx="6" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>'
        + '<polygon points="' + (x - 8) + ',112 ' + (x + 51) + ',62 ' + (x + 110) + ',112" fill="#8a6fd8"/>'
        + '<rect x="' + (x + 40) + '" y="152" width="22" height="50" rx="3" fill="' + c + '"/><rect x="' + (x + 12) + '" y="128" width="20" height="18" rx="2" fill="#c7e6ff"/><rect x="' + (x + 70) + '" y="128" width="20" height="18" rx="2" fill="#c7e6ff"/>'; };
    const hut = (i) => { const { x, w, h, k } = slots[i], c = doors[i % 5], dw = Math.min(22, Math.round(w * 0.3)), dh = Math.min(k === 'porch' ? 40 : 50, h - 24), dx = x + (w - dw) / 2;
      return '<rect x="' + (x + 7) + '" y="' + (209 - h) + '" width="' + w + '" height="' + h + '" rx="6" style="fill:' + SHADOW + '"/>'
        + '<rect x="' + x + '" y="' + (202 - h) + '" width="' + w + '" height="' + h + '" rx="6" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>'
        + '<polygon points="' + (x - 8) + ',' + (204 - h) + ' ' + (x + w / 2) + ',' + top(slots[i]) + ' ' + (x + w + 8) + ',' + (204 - h) + '" fill="#8a6fd8"/>'
        + '<rect x="' + dx + '" y="' + (202 - dh) + '" width="' + dw + '" height="' + dh + '" rx="3" fill="' + c + '"/>'
        + (k === 'porch' ? '<rect x="' + (dx - 10) + '" y="' + (194 - dh) + '" width="' + (dw + 20) + '" height="8" rx="2" fill="#8a6fd8"/><rect x="' + (dx - 8) + '" y="198" width="' + (dw + 16) + '" height="8" rx="2" fill="#a8743f"/>' : '')
        + (k === 'tall' ? '<rect x="' + (x + w / 2 - 10) + '" y="' + (216 - h) + '" width="20" height="18" rx="2" fill="#c7e6ff"/>'
          : '<rect x="' + (x + 7) + '" y="' + (214 - h) + '" width="' + (k === 'porch' ? 14 : 18) + '" height="16" rx="2" fill="#c7e6ff"/><rect x="' + (x + w - (k === 'porch' ? 21 : 25)) + '" y="' + (214 - h) + '" width="' + (k === 'porch' ? 14 : 18) + '" height="16" rx="2" fill="#c7e6ff"/>'); };
    const lot = (i) => { const s = slots[i], t = String(names[i]), tw = t.length * 11 + 22, cx = Math.min(Math.max(s.x + s.w / 2, tw / 2 + 6), 394 - tw / 2);
      return '<ellipse cx="' + (s.x + s.w / 2) + '" cy="204" rx="' + (s.w / 2 + 4) + '" ry="9" fill="#c99a63"/><rect x="' + (s.x + s.w / 2 - 4) + '" y="140" width="8" height="64" rx="2" fill="#a8743f"/>'
        + '<rect x="' + (cx - tw / 2 + 5) + '" y="113" width="' + tw + '" height="40" rx="6" style="fill:' + SHADOW + '"/><rect x="' + (cx - tw / 2) + '" y="108" width="' + tw + '" height="40" rx="6" fill="' + PAPER + '"/>'
        + svgT(cx, 135, t, { size: 18, w: 700, anchor: 'middle', mono: true }) + '<path d="M' + (cx - tw / 2 + 4) + ' 129 H' + (cx + tw / 2 - 4) + '" stroke="' + REDC + '" stroke-width="4" stroke-linecap="round"/>'; };
    const glass = (s) => { const cx = s.x + s.w / 2, cy = top(s) - 30;
      return '<g transform="rotate(-20 ' + cx + ' ' + cy + ')"><rect x="' + (cx - 4) + '" y="' + (cy + 14) + '" width="8" height="20" rx="3" fill="#3a3550"/><circle cx="' + cx + '" cy="' + cy + '" r="17" fill="#3a3550"/><circle cx="' + cx + '" cy="' + cy + '" r="11" fill="#c7e6ff"/></g>'; };
    const m = o.mark != null && o.mark !== o.empty ? slots[o.mark] : null;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + slots.map((s, i) => { if (o.empty === i) return lot(i); const one = (o.mixed ? hut(i) : same(i)) + svgT(s.x + s.w / 2, 234, names[i], { size: 17, w: 700, anchor: 'middle', mono: true });
        return dim(i) ? '<g opacity=".35">' + one + '</g>' : one; }).join('')
      + (m ? '<rect x="' + (m.x - 12) + '" y="' + (top(m) - 8) + '" width="' + (m.w + 24) + '" height="' + (254 - top(m)) + '" rx="12" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' + glass(m) : '')
      + '</svg>'; },
  // табло меню (27.11, React #1 «экран из данных»): мелом его переписывают руками и забывают строку (старая цена подчёркнута
  // волной, bad — номер строки), экранное (screen) показывает цены из кассы само. Одна раскладка у обоих: меняется только материал
  // 23.12 (JavaScript #15, #19, #24, Git #1, #3, React #1, #13, Node #3, NestJS #5, #8, HTML&CSS #5, #17 второго месяца): mark — новая строка в рамке, ok — подошла (зелёная), warn — красная с «!», stray — дописана от руки мимо блокнота, wiped — доску стёрли, rows до пяти, bg — фон экрана, from — касса слева шлёт строку, source — карточка справа даёт значение всем строкам (справа, чтобы пунктиры не зачёркивали названия), game — джойстик
  board: (o) => { const rows = o.wiped ? [] : o.rows || [['Латте', '250'], ['Капучино', '230'], ['Чай', '120']], ink = o.screen ? PAPER : '#f4f1e6';
    const side = o.from || o.source, x0 = o.source ? 20 : o.from ? 130 : 40, w = side ? 230 : 320, cx = x0 + w / 2, nx = x0 + 38, vx = x0 + w - 38;
    const small = rows.length >= 4, fs = small ? 16 : 18, y = (i) => (small ? 96 : 116) + i * (small ? 26 : 32), HAND = '#ffd166';
    const fr = (i, c) => '<rect x="' + (x0 + 22) + '" y="' + (y(i) - fs - 5) + '" width="' + (w - 44) + '" height="' + (fs + 14) + '" rx="6" fill="none" ' + (c ? 'stroke="' + c + '"' : 'style="stroke:var(--ml-brand)"') + ' stroke-width="3"/>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="' + (x0 + 7) + '" y="37" width="' + w + '" height="190" rx="14" style="fill:' + SHADOW + '"/><rect x="' + x0 + '" y="30" width="' + w + '" height="190" rx="14" fill="' + (o.screen ? '#3a3550' : '#b98552') + '"/>'
      + '<rect x="' + (x0 + 14) + '" y="44" width="' + (w - 28) + '" height="162" rx="6" fill="' + (o.bg || (o.screen ? INKC : '#34453d')) + '"/>'
      + (o.source ? '<rect x="298" y="106" width="96" height="54" rx="8" style="fill:' + SHADOW + '"/><rect x="292" y="100" width="96" height="54" rx="8" fill="' + PAPER + '"/>' + svgT(340, 134, o.source, { size: 18, w: 800, anchor: 'middle', mono: true })
        + rows.map(([, v], i) => '<path d="M292 127 L' + (vx + 6) + ' ' + (y(i) - 6) + '" fill="none" style="stroke:var(--ml-brand)" stroke-width="3" stroke-dasharray="6 6" stroke-linecap="round"/>').join('') : '')
      + (o.from ? '<path d="M110 176 Q124 176 132 160" fill="none" style="stroke:var(--ml-brand)" stroke-width="5" stroke-linecap="round"/><rect x="20" y="98" width="94" height="104" rx="12" style="fill:' + SHADOW + '"/><rect x="14" y="92" width="94" height="104" rx="12" fill="#3a3550"/>'
        + '<rect x="22" y="102" width="78" height="32" rx="5" fill="' + PAPER + '"/>' + svgT(61, 123, o.from, { size: 13, w: 700, anchor: 'middle', mono: true })
        + [0, 1, 2].map((c) => [0, 1].map((r) => '<rect x="' + (26 + c * 25) + '" y="' + (146 + r * 20) + '" width="19" height="13" rx="4" fill="#5d5675"/>').join('')).join('') : '')
      + svgT(cx, small ? 68 : 78, o.title || 'МЕНЮ', { fill: ink, size: 18, w: 800, anchor: 'middle' })
      + (o.wiped ? '<g fill="none" stroke="' + ink + '" stroke-opacity=".07" stroke-width="30" stroke-linecap="round"><path d="M' + (x0 + 44) + ' 118 q' + (w / 4) + ' -22 ' + (w / 2) + ' 0 t' + (w / 2 - 88) + ' 0"/><path d="M' + (x0 + 60) + ' 160 q' + (w / 4) + ' 20 ' + (w / 2) + ' 0 t' + (w / 2 - 110) + ' 0"/></g>'
        + '<rect x="' + (cx + 46) + '" y="204" width="70" height="30" rx="7" style="fill:' + SHADOW + '"/><rect x="' + (cx + 40) + '" y="198" width="70" height="30" rx="7" fill="#f2b84b"/><rect x="' + (cx + 40) + '" y="198" width="70" height="9" rx="4" fill="#2fa77d"/>'
        + [[52, 216], [68, 222], [84, 214], [98, 221]].map(([dx, yy]) => '<circle cx="' + (cx + dx) + '" cy="' + yy + '" r="3" fill="#d99a2b"/>').join('') : '')
      + rows.map(([name, price], i) => { const k = i + 1, ok = o.ok === k, warn = o.warn === k, hit = o.from && (o.from === name || String(o.from).startsWith(name + ' '));
        const text = svgT(warn ? nx + 14 : nx, y(i), name, { fill: o.stray === k ? HAND : ink, size: fs, w: 600 })
          + svgT(ok ? vx - 30 : vx, y(i), price, { fill: o.stray === k ? HAND : ok ? '#46c08a' : warn ? '#ff6b6b' : o.screen ? '#f2b84b' : ink, size: fs, w: 700, anchor: 'end', mono: true });
        return (o.mark === k || hit ? fr(i) : '') + (ok ? fr(i, '#46c08a') + '<path d="M' + (vx - 16) + ' ' + (y(i) - 7) + ' l5 6 l10 -12" fill="none" stroke="#46c08a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' : '')
          + (warn ? '<circle cx="' + (nx - 4) + '" cy="' + (y(i) - 6) + '" r="11" fill="' + REDC + '"/>' + svgT(nx - 4, y(i), '!', { size: 16, w: 800, anchor: 'middle', fill: '#fff' }) : '')
          + (o.stray === k ? '<g transform="rotate(-3 ' + cx + ' ' + y(i) + ')">' + text + '</g>' + wavy(nx, vx, y(i) + 9) : text)
          + (o.bad === k ? wavy(vx - 36, vx + 2, y(i) + 8) : ''); }).join('')
      + (o.stray && rows[o.stray - 1] ? '<g transform="rotate(5 ' + (x0 + w - 70) + ' 214)"><rect x="' + (x0 + w - 138) + '" y="203" width="136" height="32" rx="4" style="fill:' + SHADOW + '"/><rect x="' + (x0 + w - 142) + '" y="198" width="136" height="32" rx="4" fill="#f9d65c"/>' + svgT(x0 + w - 74, 219, 'нет в блокноте', { size: 14, w: 800, anchor: 'middle' }) + '</g>' : '')
      + (o.screen ? '<rect x="' + (cx - 14) + '" y="220" width="28" height="20" fill="#3a3550"/><rect x="' + (cx - 40) + '" y="238" width="80" height="10" rx="5" fill="#3a3550"/>' : '')
      + (o.game ? '<rect x="304" y="196" width="88" height="50" rx="22" style="fill:' + SHADOW + '"/><rect x="298" y="190" width="88" height="50" rx="22" fill="#5d5675"/><rect x="312" y="209" width="24" height="8" rx="2" fill="' + PAPER + '"/><rect x="320" y="201" width="8" height="24" rx="2" fill="' + PAPER + '"/><circle cx="358" cy="207" r="6" fill="' + REDC + '"/><circle cx="371" cy="219" r="6" fill="#f2b84b"/>' : '')
      + '</svg>'; },
  // ценники на рейке (27.11, React #2 «props»): один бланк, в него вписывают разные данные. items — [[название, цена]],
  // пустые строки рисуют бланк (места для названия и цены); один ценник шире и стоит по центру.
  // loose (23.12, React #18 «создать элемент»): рейка пустая, ценник items[0] ещё не повешен — его держит рука
  tags: (o) => { const items = o.items || [['', '']], n = items.length, w = n === 1 ? 150 : 108, gap = 20, x0 = (400 - n * w - (n - 1) * gap) / 2, BLANK = '#e9e4d8';
    const face = (x, y, w, name, price, cx) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="140" rx="10" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/><circle cx="' + cx + '" cy="' + (y + 16) + '" r="6" fill="' + BLANK + '"/>'
      + (name ? svgT(cx, y + 62, name, { size: 18, w: 700, anchor: 'middle' }) : '<rect x="' + (cx - 40) + '" y="' + (y + 48) + '" width="80" height="14" rx="7" fill="' + BLANK + '"/>')
      + (price ? svgT(cx, y + 106, price, { size: 28, w: 800, anchor: 'middle' }) : '<rect x="' + (cx - 30) + '" y="' + (y + 82) + '" width="60" height="24" rx="8" fill="' + BLANK + '"/>')
      + svgT(cx, y + 128, 'сом', { size: 14, w: 600, anchor: 'middle', fill: '#8a6fd8' });
    const rail = '<rect x="28" y="34" width="352" height="12" rx="6" style="fill:' + SHADOW + '"/><rect x="20" y="26" width="360" height="12" rx="6" fill="#b98552"/>';
    if (o.loose) { const [name, price] = items[0], SKIN = '#f1c6a0', SKIN_D = '#d9a27c';
      const hand = (dx, fill) => '<g transform="translate(' + dx + ' ' + dx + ') rotate(-28 300 212)" fill="' + fill + '"><rect x="262" y="186" width="160" height="62" rx="28"/>'
        + [0, 1, 2, 3].map((i) => '<rect x="' + (214 + i * 6) + '" y="' + (176 + i * 16) + '" width="80" height="20" rx="10"/>').join('') + '</g>';
      return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">' + rail
        + hand(6, SKIN_D) + hand(0, SKIN)
        + '<g transform="rotate(-8 200 168)"><rect x="132" y="105" width="150" height="140" rx="10" style="fill:' + SHADOW + '"/>' + face(125, 98, 150, name, price, 200) + '</g>'
        + '<g transform="rotate(-40 268 216)"><rect x="244" y="212" width="58" height="22" rx="11" fill="' + SKIN_D + '"/><rect x="240" y="208" width="58" height="22" rx="11" fill="' + SKIN + '"/></g>'
        + '</svg>'; }
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">' + rail
      + items.map(([name, price], i) => { const x = x0 + i * (w + gap), cx = x + w / 2, y = 70;
        return '<path d="M' + cx + ' 38 L' + cx + ' ' + (y + 16) + '" stroke="#8a6fd8" stroke-width="3"/>'
          + '<rect x="' + (x + 7) + '" y="' + (y + 7) + '" width="' + w + '" height="140" rx="10" style="fill:' + SHADOW + '"/>'
          + face(x, y, w, name, price, cx); }).join('')
      + '</svg>'; },
  // дом с роутером (27.11, React #9 «контекст»; 23.12 подписи): wire — провод через все комнаты, без него Wi-Fi; rooms — бирки комнат, router — ярлык роутера, devices — подписи под домом у ноутбуков (считая от дальней комнаты)
  wifi: (o) => { const laptop = (cx) => '<rect x="' + (cx - 20) + '" y="168" width="40" height="28" rx="3" fill="#3a3550"/><rect x="' + (cx - 16) + '" y="172" width="32" height="20" rx="2" fill="#c7e6ff"/><rect x="' + (cx - 26) + '" y="196" width="52" height="7" rx="3" fill="#7d8698"/>';
    const arcs = (cx, cy, rs) => rs.map((r) => '<path d="M' + (cx - r * 0.87) + ' ' + (cy - r * 0.5) + ' A' + r + ' ' + r + ' 0 0 1 ' + (cx + r * 0.87) + ' ' + (cy - r * 0.5) + '" fill="none" style="stroke:var(--ml-brand)" stroke-width="4" stroke-linecap="round"/>').join('');
    const tag = (cx, t, y, fill, ink) => { const tw = String(t).length * 10 + 18; return '<rect x="' + (cx - tw / 2 + 3) + '" y="' + (y + 3) + '" width="' + tw + '" height="26" rx="6" style="fill:' + SHADOW + '"/><rect x="' + (cx - tw / 2) + '" y="' + y + '" width="' + tw + '" height="26" ' + fill + ' rx="6"/>' + svgT(cx, y + 19, t, { size: 16, w: 800, anchor: 'middle', mono: true, fill: ink }); };
    const lap = o.wire ? [305] : [199, 305], dev = o.devices || [];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="47" y="57" width="316" height="180" rx="12" style="fill:' + SHADOW + '"/><rect x="40" y="50" width="316" height="180" rx="12" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>'
      + '<rect x="143" y="50" width="6" height="180" fill="#d9d3c4"/><rect x="249" y="50" width="6" height="180" fill="#d9d3c4"/>'
      + '<path d="M72 188 L66 166 M108 188 L114 166" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><rect x="62" y="186" width="56" height="20" rx="5" fill="' + INKC + '"/><circle cx="76" cy="196" r="3" fill="#46c08a"/><circle cx="88" cy="196" r="3" fill="#46c08a"/>'
      + (o.wire
        ? '<path d="M118 198 Q132 214 150 214 L286 214 Q300 214 300 204" fill="none" stroke="' + REDC + '" stroke-width="5" stroke-linecap="round"/><circle cx="146" cy="214" r="6" fill="#8a6a3c"/><circle cx="252" cy="214" r="6" fill="#8a6a3c"/>' + laptop(305)
        : arcs(90, 170, [26, 44, 62]) + laptop(199) + laptop(305) + arcs(199, 160, [10, 18]) + arcs(305, 160, [10, 18]))
      + (o.rooms || []).map((t, i) => tag([92, 199, 305][i], t, 62, 'fill="#f6e7c8"', INKC)).join('')
      + (o.router ? tag(90, o.router, 206, 'style="fill:var(--ml-brand)"', '#fff') : '')
      + dev.map((t, i) => svgT(lap[lap.length - dev.length + i], 254, t, { size: 15, w: 700, anchor: 'middle', mono: true })).join('')
      + '</svg>'; },
  // 23.12 (ts/02, js/17, node/04–05, nest/04, html/05, html/13, htmlx/23): bad: строки с ошибкой (красная рамка и волна), note: красная метка у первой, stamp: печать ('ok' ПРИНЯТО, 'back' ВЕРНУТЬ), strike: перечёркнутая строка, stop: строка, где всё встало, tall: поле на 3 линейки, group и legend: рамка вокруг строк, big: подписи крупнее
  form: (o) => { const rows = o.rows || [['Имя', ''], ['Напиток', ''], ['Сахар', '']], bad = [].concat(o.bad || []), ys = [];
    rows.reduce((y, _, i) => (ys.push(y), y + (o.tall ? 36 : 44) + (o.tall === i + 1 ? 40 : 0)), (o.tall ? 92 : 100) + (o.group ? 8 : 0));
    const box = (y, h, attr) => '<rect x="128" y="' + (y - 20) + '" width="144" height="' + h + '" rx="8" ' + attr + '/>';
    const wrap = (t) => String(t).split(' ').reduce((ls, w) => { const l = ls[ls.length - 1]; if (l && (l + ' ' + w).length <= 12) ls[ls.length - 1] = l + ' ' + w; else ls.push(w); return ls; }, []).slice(0, 3);
    const word = { ok: 'ПРИНЯТО', back: 'ВЕРНУТЬ' }[o.stamp] || o.stamp, sc = word === 'ПРИНЯТО' ? '#2fa77d' : REDC;
    const note = (y) => { const t = String(o.note), ls = t.length > 9 && t.includes(' ') ? t.split(' ') : [t], w = Math.round(Math.max(...ls.map((l) => l.length)) * 9.6 + 24), h = ls.length * 20 + 12, top = y - 16;
      return '<rect x="289" y="' + (top + 5) + '" width="' + w + '" height="' + h + '" rx="8" style="fill:' + SHADOW + '"/><rect x="284" y="' + top + '" width="' + w + '" height="' + h + '" rx="8" fill="' + REDC + '"/>'
        + '<polygon points="285,' + (top + 8) + ' 274,' + (top + 16) + ' 285,' + (top + 24) + '" fill="' + REDC + '"/>' + ls.map((l, k) => svgT(296, top + 22 + k * 20, l, { size: 15, w: 800, fill: '#fff' })).join(''); };
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="117" y="25" width="180" height="228" rx="12" style="fill:' + SHADOW + '"/><rect x="110" y="18" width="180" height="228" rx="12" fill="#b98552"/>'
      + '<rect x="122" y="40" width="156" height="196" rx="6" fill="' + PAPER + '"/><rect x="170" y="10" width="60" height="22" rx="6" fill="#7d8698"/>'
      + svgT(200, 70, o.title || 'ЗАКАЗ', { size: 16, w: 800, anchor: 'middle' })
      + (o.group ? '<rect x="125" y="' + (ys[o.group[0] - 1] - 24) + '" width="150" height="' + (ys[o.group[1] - 1] - ys[o.group[0] - 1] + (o.tall === o.group[1] ? 92 : 52)) + '" rx="10" fill="none" style="stroke:var(--ml-brand)" stroke-width="3"/>'
        + '<rect x="132" y="' + (ys[o.group[0] - 1] - 32) + '" width="' + (String(o.legend || '').length * 8.6 + 12) + '" height="16" fill="' + PAPER + '"/>'
        + svgT(138, ys[o.group[0] - 1] - 19, o.legend || '', { size: 13, w: 800 }).replace('fill="' + INKC + '"', 'style="fill:var(--ml-brand)"') : '')
      + rows.map(([name, value], i) => { const y = ys[i], n = i + 1, tall = o.tall === n, h = tall ? 88 : 48, wrong = bad.includes(n);
        const row = (o.stop === n ? box(y, h, 'fill="#fbe0e0"') : '')
          + (o.edit === n ? box(y, h, 'fill="none" style="stroke:var(--ml-brand)" stroke-width="3"') : '')
          + (wrong ? box(y, h, 'fill="none" stroke="' + REDC + '" stroke-width="3"') : '')
          + svgT(136, y, name, { size: o.big ? 15 : 12, w: 700, fill: '#8a6a3c' })
          + (tall ? [0, 1, 2] : [0]).map((k) => '<path d="M136 ' + (y + 22 + k * 20) + ' H264" stroke="#d9d3c4" stroke-width="2"/>').join('')
          + (value ? (tall ? wrap(value).map((l, k) => svgT(136, y + 19 + k * 20, l, { size: 17, w: 700 })).join('') : svgT(136, y + 19, value, { size: 17, w: 700 })) : '')
          + (wrong ? (value ? wavy(136, Math.min(264, 136 + String(value).length * 10), y + 26) : wavy(136, 264, y + 22)) : '')
          + (o.strike === n ? '<path d="M132 ' + (y + 12) + ' H268" stroke="' + REDC + '" stroke-width="4" stroke-linecap="round"/>' : '')
          + (o.stop === n ? '<path d="M' + 250 + ' ' + (y - 6) + ' l14 14 m0 -14 l-14 14" stroke="' + REDC + '" stroke-width="4" stroke-linecap="round"/>' : '');
        return o.stop && n > o.stop ? '<g opacity=".35">' + row + '</g>' : row; }).join('')
      + (word ? '<g transform="rotate(-12 264 204)"><circle cx="269" cy="209" r="43" style="fill:' + SHADOW + '"/><circle cx="264" cy="204" r="43" fill="' + PAPER + '" fill-opacity=".9" stroke="' + sc + '" stroke-width="5"/>'
        + '<circle cx="264" cy="204" r="35" fill="none" stroke="' + sc + '" stroke-width="2"/>' + svgT(264, 209, word, { size: String(word).length > 7 ? 12 : 14, w: 800, anchor: 'middle', fill: sc }) + '</g>' : '')
      + (o.note && bad.length ? note(ys[bad[0] - 1]) : '')
      + '</svg>'; },
  // гардероб: куртки на вешалках, номерки снизу; gone — номер места (с 1), с которого куртку забрали (React #4 «ключи»).
  // 23.12: shift — куртки правее ушедшей сдвинулись влево, последняя вешалка пустая, номерки остались на местах;
  // miss — номер места (с 1), где номерок теперь от чужой куртки: обведён красным, метка «чужая»
  cloak: (o) => { const nums = o.nums || ['12', '7', '31'], colors = ['#ef6b6b', '#46c08a', '#f2b84b'], sh = o.shift && o.gone;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="28" y="38" width="352" height="10" rx="5" style="fill:' + SHADOW + '"/><rect x="20" y="30" width="360" height="10" rx="5" fill="#b98552"/>'
      + nums.map((num, i) => { const cx = 80 + i * 120, src = sh && i >= o.gone - 1 ? i + 1 : i, here = sh ? src < nums.length : o.gone !== i + 1, bad = o.miss === i + 1;
        return '<path d="M' + cx + ' 40 v14 M' + (cx - 40) + ' 92 L' + cx + ' 58 L' + (cx + 40) + ' 92 Z" fill="none" stroke="#3a3550" stroke-width="4" stroke-linejoin="round"/>'
          + (here ? '<polygon points="' + (cx - 27) + ',99 ' + (cx + 41) + ',99 ' + (cx + 51) + ',203 ' + (cx - 37) + ',203" style="fill:' + SHADOW + '"/>'
            + '<polygon points="' + (cx - 34) + ',92 ' + (cx + 34) + ',92 ' + (cx + 44) + ',196 ' + (cx - 44) + ',196" fill="' + colors[src % 3] + '"/>'
            + '<polygon points="' + (cx - 12) + ',92 ' + cx + ',114 ' + (cx + 12) + ',92" fill="' + PAPER + '"/>' : '')
          + (here || sh ? '<rect x="' + (cx - 22) + '" y="206" width="44" height="30" rx="6" fill="' + PAPER + '" stroke="' + (bad ? REDC + '" stroke-width="4"' : '#d9d3c4" stroke-width="2"') + '/>' + svgT(cx, 227, num, { size: 17, w: 800, anchor: 'middle', mono: true }) : '')
          + (bad ? '<rect x="' + (cx - 40) + '" y="136" width="80" height="30" rx="15" fill="' + REDC + '"/>' + svgT(cx, 157, 'чужая', { size: 16, w: 800, anchor: 'middle', fill: '#fff' }) : ''); }).join('')
      + '</svg>'; },
  // карта гостя со штампами (27.11, React #3 «состояние»; 23.12): n — штампов из шести, tick — галочки вместо чашек, pile — стопка новых карт веером, fresh — последний штамп только что поставлен: кольцо и штемпель рядом
  stamps: (o) => { const n = o.n || 0, card = (fill) => '<rect x="67" y="47" width="270" height="176" rx="16" style="fill:' + SHADOW + '"/><rect x="60" y="40" width="270" height="176" rx="16" fill="' + fill + '"/>';
    const k = n - 1, fx = 120 + (k % 3) * 75, fy = 118 + Math.floor(k / 3) * 58, right = k % 3 === 2, hx = right ? 364 : 32;
    const stamper = (d, f) => '<g transform="translate(' + (hx + d) + ' ' + (fy + 30 + d) + ') rotate(' + (right ? -12 : 12) + ')">'
      + '<rect x="-20" y="-8" width="40" height="9" rx="3" ' + (f || 'fill="#3a3550"') + '/><rect x="-17" y="-28" width="34" height="21" rx="4" ' + (f || 'fill="#b98552"') + '/><rect x="-5" y="-44" width="10" height="17" ' + (f || 'fill="#8a6a3c"') + '/><circle cx="0" cy="-52" r="12" ' + (f || 'fill="#b98552"') + '/></g>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (o.pile ? '<g transform="rotate(-8 195 128)">' + card('#ecd9b2') + '</g><g transform="rotate(6 195 128)">' + card('#f1e0bd') + '</g>' : '')
      + card('#f6e7c8')
      + svgT(195, 76, o.title || 'КАРТА ГОСТЯ', { size: 16, w: 800, anchor: 'middle', fill: '#8a6a3c' })
      + [0, 1, 2, 3, 4, 5].map((k) => { const cx = 120 + (k % 3) * 75, cy = 118 + Math.floor(k / 3) * 58;
        return k < n
          ? '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="#8a6fd8"/>' + (o.tick // tick (01.12): отметка-галочка вместо чашки, для кругов и посещений
            ? '<path d="M' + (cx - 10) + ' ' + cy + ' L' + (cx - 3) + ' ' + (cy + 8) + ' L' + (cx + 11) + ' ' + (cy - 8) + '" fill="none" stroke="' + PAPER + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
            : '<rect x="' + (cx - 9) + '" y="' + (cy - 8) + '" width="15" height="16" rx="3" fill="' + PAPER + '"/><circle cx="' + (cx + 8) + '" cy="' + cy + '" r="4.5" fill="none" stroke="' + PAPER + '" stroke-width="2.6"/>')
          : '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="' + PAPER + '" stroke="#d9b98a" stroke-width="3" stroke-dasharray="6 5"/>'; }).join('')
      + (o.fresh && n ? '<circle cx="' + fx + '" cy="' + fy + '" r="29" fill="none" style="stroke:var(--ml-brand)" stroke-width="5"/>' + stamper(5, 'style="fill:' + SHADOW + '"') + stamper(0) : '')
      + '</svg>'; },
  // картина в рамке (27.11, HTML&CSS #15 «Картинки, подписи и фон»): caption — табличка под картиной, как в музее (figure и figcaption);
  // wall — узор обоев за картиной: украшение, которое не подписывают и не разглядывают (фон блока);
  // glass — полоса тонированного стекла с надписью поверх картины: сквозь неё видны горы (#16, rgba); glassY — верх полосы;
  // pane (23.12, #16) — у стекла светлая кромка и тень, надпись плотнее; dim (23.12, #15, с wall) — картина приглушена, обои крупнее, рядом лампа;
  // faded — выцветший плакат: бледный целиком, с табличкой (#16, opacity)
  frame: (o) => { const gy = o.glassY ?? 68, dim = o.wall && o.dim;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + (o.wall ? '<g fill="#8a6fd8" fill-opacity="' + (dim ? '.4' : '.18') + '">' + [...Array(40)].map((_, i) => '<circle cx="' + (20 + (i % 10) * 40) + '" cy="' + (22 + Math.floor(i / 10) * 64 + (i % 2) * 32) + '" r="' + (dim ? 11 : 7) + '"/>').join('') + '</g>' : '')
    + (dim ? '<polygon points="330,62 300,250 398,250 370,62" fill="#fff3c4" fill-opacity=".6"/><rect x="347" y="60" width="6" height="190" fill="#7d8698"/><rect x="326" y="244" width="48" height="10" rx="4" fill="#7d8698"/><polygon points="326,64 374,64 364,28 336,28" fill="#f2b84b"/>' : '') // торшер светит на обои
    + '<g' + (o.faded ? ' opacity=".4"' : dim ? ' opacity=".5"' : '') + '>'
    + '<rect x="122" y="27" width="170" height="130" rx="6" style="fill:' + SHADOW + '"/><rect x="115" y="20" width="170" height="130" rx="6" fill="#b98552"/>'
    + '<rect x="129" y="34" width="142" height="102" fill="#c7e6ff"/><polygon points="129,110 165,70 190,95 220,60 271,110" fill="#7d8698"/><rect x="129" y="108" width="142" height="28" fill="#3d8fc4"/><circle cx="246" cy="56" r="11" fill="#f2b84b"/>'
    + (o.glass ? (o.pane ? '<rect x="129" y="' + (gy + 6) + '" width="142" height="34" fill="#3a3550" fill-opacity=".25"/><rect x="129" y="' + gy + '" width="142" height="34" fill="#ffffff" fill-opacity=".6"/><rect x="129" y="' + gy + '" width="142" height="4" fill="#ffffff"/>'
        + svgT(200, gy + 25, o.glass, { size: 20, w: 900, anchor: 'middle' })
      : '<rect x="129" y="' + gy + '" width="142" height="34" fill="#ffffff" fill-opacity=".55"/>' + svgT(200, gy + 24, o.glass, { size: 18, w: 800, anchor: 'middle' })) : '')
    + (o.caption ? '<rect x="129" y="179" width="156" height="44" rx="8" style="fill:' + SHADOW + '"/><rect x="122" y="172" width="156" height="44" rx="8" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>' + svgT(200, 200, o.caption, { size: 16, w: 700, anchor: 'middle' }) : '')
    + '</g></svg>'; },
  // редактор кода: строка с ошибкой подчёркнута волной, рядом короткая подсказка редактора; ok — строка верная, волна и подсказка зелёные.
  // 27.11 (Кирилл: «видно на странице» в HTML #2 вылезала за низ окна и за край своей плашки): плашка-подсказка всегда внутри
  // окна — под последней строкой (не закрывает строки ниже подчёркнутой), шириной по своему тексту и не за правым краем;
  // при четырёх строках они плотнее, окно ниже растёт под плашку.
  // notes (23.12, JavaScript #10 «циклы»): подписи строк — фирменные плашки у правого края, код мельче; волны и подсказки нет
  editor: (o) => { const lines = o.lines || ['let price: number = 250;', 'price = "дорого";'], bad = o.bad || [2, 8, 16], mark = o.ok ? '#2fa77d' : REDC, tip = o.tip || 'строка ≠ число';
    const n = lines.length, gap = o.notes ? 44 : n >= 4 ? 30 : 34, y = (i) => (o.notes ? 106 : n >= 4 ? 96 : 100) + i * gap;
    const tw = Math.round(tip.length * 9.2 + 26), tx = Math.min(Math.max(66 + bad[1] * 10.8 - 6, 34), 366 - tw), ty = y(n - 1) + 18, h = o.notes ? 196 : Math.max(224, ty + 46) - 28;
    const fs = o.notes ? 14 : 18, cx = o.notes ? 40 : 66, fx = o.notes ? 8 : 20, fw = o.notes ? 384 : 356;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="' + (fx + 7) + '" y="35" width="' + fw + '" height="' + h + '" rx="16" style="fill:' + SHADOW + '"/><rect x="' + fx + '" y="28" width="' + fw + '" height="' + h + '" rx="16" fill="' + PAPER + '"/>'
      + '<rect x="' + fx + '" y="28" width="' + fw + '" height="34" rx="16" fill="#ece8f6"/><rect x="' + fx + '" y="46" width="' + fw + '" height="16" fill="#ece8f6"/>'
      + '<circle cx="' + (fx + 22) + '" cy="45" r="5" fill="#ef6b6b"/><circle cx="' + (fx + 38) + '" cy="45" r="5" fill="#f2b84b"/><circle cx="' + (fx + 54) + '" cy="45" r="5" fill="#46c08a"/>'
      + lines.map((l, i) => svgT(o.notes ? 20 : 40, y(i), (i + 1) + '', { mono: true, size: o.notes ? 14 : 16, w: 500, fill: '#9a96ad' }) + svgT(cx, y(i), l, { mono: true, size: fs, w: 500 })).join('')
      + (o.notes
        ? o.notes.map((t, i) => { const w = Math.round(String(t).length * 8.6 + 20), x = 382 - w; return '<rect x="' + x + '" y="' + (y(i) - 22) + '" width="' + w + '" height="32" rx="8" style="fill:var(--ml-brand)"/>' + svgT(x + w / 2, y(i) - 1, t, { fill: '#fff', size: 15, w: 700, anchor: 'middle' }); }).join('')
        : wavy(66 + bad[1] * 10.8, 66 + bad[2] * 10.8, y(bad[0] - 1) + 8, mark)
          + '<rect x="' + tx + '" y="' + ty + '" width="' + tw + '" height="32" rx="8" fill="' + mark + '"/>' + svgT(tx + 12, ty + 22, tip, { fill: '#fff', size: 16 }))
      + '</svg>'; },
  // ───── HTML&CSS #18–21 второго месяца (28.11)
  // 23.12 (JavaScript #20, HTML&CSS #7, #9, #18): look 'toys' или 'boxes'; tip: подпись к месту между вещами; tall и align: высота и выравнивание; from: прежнее место вещи mark; squeeze и keep: узкая ниша сжимает вещи, кроме keep
  shelf: (o) => { const items = o.items || ['Лого', 'Меню', 'Бронь'], look = o.look, tall = o.tall || [], sq = !!o.squeeze, n = items.length;
    const base = items.map((t) => (look === 'toys' ? 64 : look === 'boxes' ? Math.max(96, String(t).length * 13 + 36) : Math.max(72, String(t).length * 12 + 24)));
    const ws = sq ? base.map((w, i) => (i === o.keep ? w : Math.max(40, Math.round(w * 0.55)))) : base, sum = ws.reduce((a, b) => a + b, 0);
    const inner = sq ? sum + 6 * (n - 1) + 24 : 340, L = 200 - inner / 2, R = L + inner, x0 = sq ? L + 12 : 42;
    const gap = sq ? 6 : o.spread && n > 1 ? (316 - sum) / (n - 1) : 12, pos = ws.map((_, i) => x0 + ws.slice(0, i).reduce((a, b) => a + b, 0) + i * gap);
    const hs = items.map((_, i) => (o.align === 'stretch' ? 124 : tall.includes(i) ? 104 : look === 'boxes' ? 72 : 64));
    const ys = items.map((_, i) => (o.align || o.tall ? (o.align === 'start' || o.align === 'stretch' ? 60 : o.align === 'end' ? 184 - hs[i] : 122 - hs[i] / 2) : (o.low === i ? 136 : 98) + (o.from != null ? 14 : 0)));
    const head = (x, y, d) => '<polygon points="' + x + ',' + (y - 8) + ' ' + (x + d * 10) + ',' + y + ' ' + x + ',' + (y + 8) + '" fill="#8a6fd8"/>';
    const dash = (a, b) => (b - a > 16 ? '<line x1="' + a + '" y1="194" x2="' + b + '" y2="194" stroke="#8a6fd8" stroke-width="4" stroke-dasharray="7 7" stroke-linecap="round"/>'
      + (o.tip ? head(a - 2, 194, -1) + head(b + 2, 194, 1) + svgT((a + b) / 2, 182, o.tip, { size: 15, w: 700, anchor: 'middle', fill: '#8a6fd8' }) : '') : '');
    const label = (t, x, y, w, h) => (sq && w < base[items.indexOf(t)] ? (() => { const s = String(t), k = Math.ceil(s.length / 2); return svgT(x + w / 2, y + h / 2 - 3, s.slice(0, k) + '-', { size: 16, w: 800, anchor: 'middle' }) + svgT(x + w / 2, y + h / 2 + 17, s.slice(k), { size: 16, w: 800, anchor: 'middle' }); })()
      : svgT(x + w / 2, y + h / 2 + 7, String(t), { size: 19, w: 800, anchor: 'middle' }));
    const ring = (i, x, y, w, h) => (o.mark === i ? '<rect x="' + (x - 6) + '" y="' + (y - 6) + '" width="' + (w + 12) + '" height="' + (h + 12) + '" rx="14" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' : '');
    const toy = (i, x, y) => [
      '<circle cx="' + (x + 37) + '" cy="' + (y + 37) + '" r="28" style="fill:' + SHADOW + '"/><circle cx="' + (x + 32) + '" cy="' + (y + 32) + '" r="28" fill="#ef6b6b"/><path d="M' + (x + 8) + ' ' + (y + 24) + ' Q' + (x + 32) + ' ' + (y + 40) + ' ' + (x + 56) + ' ' + (y + 24) + '" fill="none" stroke="#fff" stroke-width="5"/>',
      '<rect x="' + (x + 11) + '" y="' + (y + 11) + '" width="54" height="54" rx="7" style="fill:' + SHADOW + '"/><rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="54" height="54" rx="7" fill="#4c9be8"/>' + svgT(x + 32, y + 42, 'А', { size: 28, w: 800, anchor: 'middle', fill: '#fff' }),
      '<polygon points="' + (x + 37) + ',' + (y + 4) + ' ' + (x + 68) + ',' + (y + 68) + ' ' + (x + 6) + ',' + (y + 68) + '" style="fill:' + SHADOW + '"/><polygon points="' + (x + 32) + ',' + (y - 2) + ' ' + (x + 63) + ',' + (y + 62) + ' ' + (x + 1) + ',' + (y + 62) + '" fill="#f2b84b"/><rect x="' + (x + 16) + '" y="' + (y + 28) + '" width="32" height="9" fill="#2fa77d"/>'][i % 3];
    const crate = (t, x, y, w, h) => '<rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="' + w + '" height="' + h + '" rx="4" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="' + CARDB + '"/>'
      + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="14" rx="4" fill="' + CARDB_D + '"/><rect x="' + (x + w / 2 - 9) + '" y="' + y + '" width="18" height="22" fill="' + CARDB_T + '"/>'
      + '<rect x="' + (x + 10) + '" y="' + (y + 28) + '" width="' + (w - 20) + '" height="32" rx="4" fill="' + PAPER + '"/>' + svgT(x + w / 2, y + 51, String(t), { size: 17, w: 800, anchor: 'middle' });
    const m = o.mark, gx = o.from != null && m != null ? pos[o.from] : 0;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="' + (L - 7) + '" y="43" width="' + (inner + 28) + '" height="188" rx="14" style="fill:' + SHADOW + '"/><rect x="' + (L - 14) + '" y="36" width="' + (inner + 28) + '" height="188" rx="14" fill="#b98552"/><rect x="' + L + '" y="50" width="' + inner + '" height="160" rx="8" fill="#f4ead8"/>'
      + (sq ? '' : o.spread ? pos.slice(1).map((p, i) => dash(pos[i] + ws[i] + 8, p - 8)).join('') : dash(pos[n - 1] + ws[n - 1] + 8, 356))
      + (o.align === 'center' ? '<path d="M' + (L + 6) + ' 122 H' + (R - 6) + '" style="stroke:var(--ml-brand)" stroke-width="3"/>' : '')
      + items.map((t, i) => { const y = ys[i], w = ws[i], h = hs[i], x = pos[i];
        return look === 'toys' ? toy(i, x, y) + ring(i, x, y, w, h) : look === 'boxes' ? crate(t, x, y, w, h) + ring(i, x, y, w, h)
          : '<rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="' + w + '" height="' + h + '" rx="12" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="' + PAPER + '"'
          + (o.mark === i ? ' style="stroke:var(--ml-brand)" stroke-width="5"' : ' stroke="#d9d3c4" stroke-width="2"') + '/>' + label(t, x, y, w, h); }).join('')
      + (gx ? '<rect x="' + gx + '" y="58" width="' + ws[m] + '" height="40" rx="10" fill="none" stroke="#8a6fd8" stroke-width="3" stroke-dasharray="7 6"/>'
        + '<path d="M' + (gx + ws[m] + 4) + ' 78 Q' + (pos[m] + ws[m] / 2) + ' 78 ' + (pos[m] + ws[m] / 2) + ' ' + (ys[m] - 12) + '" fill="none" stroke="#8a6fd8" stroke-width="4" stroke-linecap="round"/>'
        + '<polygon points="' + (pos[m] + ws[m] / 2 - 8) + ',' + (ys[m] - 14) + ' ' + (pos[m] + ws[m] / 2 + 8) + ',' + (ys[m] - 14) + ' ' + (pos[m] + ws[m] / 2) + ',' + (ys[m] - 3) + '" fill="#8a6fd8"/>' : '')
      + (sq ? '<path d="M' + (L - 58) + ' 130 H' + (L - 30) + ' M' + (R + 58) + ' 130 H' + (R + 30) + '" stroke="#8a6fd8" stroke-width="5" stroke-linecap="round"/>' + head(L - 30, 130, 1) + head(R + 30, 130, -1) : '')
      + '</svg>'; },
  // план этажа (HTML&CSS #19 «Сетка разделов и галерея»): синий чертёж, комнаты подписаны словами. areas — строки как
  // в grid-template-areas («кухня спальня»): строка это ряд, слово это клетка, одно имя в соседних клетках — одна комната;
  // mark — имя комнаты, обведённой жёлтым; put — [имя комнаты, вещь]: жёлтая карточка вещи стоит в этой комнате;
  // arrow (23.12, HTML #14 «меню к разделу») — [откуда, куда]: жёлтая стрелка идёт сбоку справа от подписей, конечная комната обведена
  floor: (o) => { const rows = (o.areas || ['кухня спальня', 'гостиная гостиная']).map((r) => r.trim().split(/\s+/)), cw = 344 / rows[0].length, ch = 182 / rows.length, box = {};
    rows.forEach((r, y) => r.forEach((n, x) => { const b = box[n] || (box[n] = { x0: x, x1: x, y0: y, y1: y }); b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }));
    const rect = (b) => [28 + b.x0 * cw + 5, 42 + b.y0 * ch + 5, (b.x1 - b.x0 + 1) * cw - 10, (b.y1 - b.y0 + 1) * ch - 10], put = o.put && box[o.put[0]] ? o.put : null;
    const arrow = o.arrow && box[o.arrow[0]] && box[o.arrow[1]] ? o.arrow : null;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (o.title ? svgT(200, 34, o.title, { size: 16, w: 800, anchor: 'middle' }) : '')
      + '<rect x="23" y="37" width="368" height="206" rx="14" style="fill:' + SHADOW + '"/><rect x="16" y="30" width="368" height="206" rx="14" fill="#2f5fa8"/>'
      + Object.entries(box).map(([n, b]) => { const [x, y, w, h] = rect(b), on = o.mark === n || (arrow && arrow[1] === n);
        return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#ffffff" fill-opacity="' + (on ? '.2' : '.06') + '" stroke="' + (on ? '#f2b84b' : '#ffffff') + '" stroke-width="' + (on ? 4 : 2.5) + '"/>'
          + svgT(x + w / 2, put && put[0] === n ? y + 28 : y + h / 2 + 7, n, { size: 20, w: 800, anchor: 'middle', fill: '#ffffff' }); }).join('')
      + (put ? (() => { const [x, y, w, h] = rect(box[put[0]]), tw = String(put[1]).length * 12 + 28, bx = x + (w - tw) / 2, by = y + h / 2 + 2;
        return '<rect x="' + (bx + 4) + '" y="' + (by + 4) + '" width="' + tw + '" height="34" rx="9" fill="#1d3f75"/><rect x="' + bx + '" y="' + by + '" width="' + tw + '" height="34" rx="9" fill="#f2b84b"/>' + svgT(bx + tw / 2, by + 23, put[1], { size: 18, w: 800, anchor: 'middle' }); })() : '')
      // стрелка от правого края подписи «откуда» вбок, по полосе у правого края комнат, к правому краю подписи «куда»
      + (arrow ? (() => { const end = (n) => { const [x, y, w, h] = rect(box[n]); return [x + w / 2 + String(n).length * 6.5 + 14, y + h / 2, x + w]; };
        // shortcut: подпись «куда» у самой полосы (узкая комната справа): наконечник ложится на полосу; встретится в уроке — вести стрелку слева
        const [sx, sy, sr] = end(arrow[0]), [ex, ey, er] = end(arrow[1]), lane = Math.max(sr, er) - 20, d = 'M' + sx + ' ' + sy + ' H' + lane + ' V' + ey + ' H' + (ex + 10);
        const head = (dx, dy) => '<polygon points="' + (ex + dx) + ',' + (ey + dy) + ' ' + (ex + 16 + dx) + ',' + (ey - 11 + dy) + ' ' + (ex + 16 + dx) + ',' + (ey + 11 + dy) + '"';
        return '<path d="' + d + '" transform="translate(3 3)" fill="none" stroke="#1d3f75" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>' + head(3, 3) + ' fill="#1d3f75"/>'
          + '<path d="' + d + '" fill="none" stroke="#f2b84b" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>' + head(0, 0) + ' fill="#f2b84b"/>'; })() : '')
      + '</svg>'; },
  // фото-карточка (HTML&CSS #20 «Метки, затемнение и окно поверх страницы»): бумажная карточка со светлым фото гор.
  // sticker — текст наклейки в углу фото (метка); text — белая надпись на фото; shade — тёмная полупрозрачная плёнка
  // поверх фото, на ней надпись читается (затемнение); note — записка поверх всей картинки, остальное затемнено (окно)
  card: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<rect x="97" y="27" width="220" height="214" rx="14" style="fill:' + SHADOW + '"/><rect x="90" y="20" width="220" height="214" rx="14" fill="' + PAPER + '"/>'
    + '<rect x="104" y="34" width="192" height="134" rx="8" fill="#fdf3d8"/><circle cx="264" cy="62" r="15" fill="#f2b84b"/><polygon points="104,142 150,92 180,120 222,78 296,142" fill="#c9cfd8"/><rect x="104" y="140" width="192" height="28" fill="#9fd3f2"/>'
    + (o.shade ? '<rect x="104" y="34" width="192" height="134" rx="8" fill="#1b1830" fill-opacity=".5"/>' : '')
    + (o.text ? svgT(200, 110, o.text, { size: 26, w: 800, anchor: 'middle', fill: '#ffffff' }) : '')
    + '<rect x="104" y="182" width="124" height="14" rx="7" fill="#d9d3c4"/><rect x="104" y="206" width="84" height="12" rx="6" fill="#e9e4d8"/>'
    + (o.sticker ? (() => { const w = String(o.sticker).length * 12 + 24; return '<rect x="119" y="49" width="' + w + '" height="28" rx="14" style="fill:' + SHADOW + '"/><rect x="114" y="44" width="' + w + '" height="28" rx="14" fill="#f2b84b"/>' + svgT(114 + w / 2, 63, o.sticker, { size: 15, w: 800, anchor: 'middle' }); })() : '')
    + (o.note ? '<rect width="400" height="260" fill="#1b1830" fill-opacity=".55"/><rect x="133" y="73" width="148" height="114" rx="12" style="fill:' + SHADOW + '"/><rect x="126" y="66" width="148" height="114" rx="12" fill="' + PAPER + '"/>'
      + svgT(200, 104, o.note, { size: 18, w: 800, anchor: 'middle' }) + '<rect x="146" y="122" width="108" height="12" rx="6" fill="#e9e4d8"/><rect x="146" y="146" width="108" height="22" rx="11" style="fill:var(--ml-brand)"/>' : '')
    + '</svg>',
  // три экрана (HTML&CSS #21 «Адаптив глубже: rem и max-width»): телефон, планшет и ноутбук с одной и той же страницей.
  // cols — сколько колонок карточек на каждом экране [телефон, планшет, ноутбук]; mark — номера экранов (с 0), где работает
  // правило: рамка фирменным цветом; под экранами их ширина в пикселях
  // 23.12 (HTML&CSS #12 «Медиазапрос»): dim — экраны без правила бледные, у экранов с правилом рамка толще и с тенью
  screens: (o) => { const cols = o.cols || [3, 3, 3], mark = o.mark || [];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + [[34, 74, 70, 128, '375'], [128, 58, 110, 144, '768'], [262, 68, 120, 96, '1280']].map(([x, y, w, h, px], i) => {
        const ix = x + 6, iy = y + 8, iw = w - 12, n = cols[i], cw = (iw - (n - 1) * 4) / n, on = mark.includes(i), dim = o.dim && !on, bold = o.dim && on;
        return (dim ? '<g opacity=".45">' : '') + '<rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="' + w + '" height="' + h + '" rx="10" style="fill:' + SHADOW + '"' + (bold ? ' stroke="var(--art-shadow)" stroke-width="6"' : '') + '/>'
          + (i === 2 ? '<rect x="' + (x - 10) + '" y="' + (y + h) + '" width="' + (w + 20) + '" height="9" rx="4" fill="#3a3550"/>' : '')
          + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="#3a3550"' + (on ? ' style="stroke:var(--ml-brand)" stroke-width="' + (bold ? 6 : 4) + '"' : '') + '/>'
          + '<rect x="' + ix + '" y="' + iy + '" width="' + iw + '" height="' + (h - 16) + '" rx="4" fill="' + PAPER + '"/><rect x="' + ix + '" y="' + iy + '" width="' + iw + '" height="10" rx="3" fill="#8a6fd8"/>'
          + [0, 1, 2].map((r) => [...Array(n)].map((_, c) => '<rect x="' + (ix + c * (cw + 4)) + '" y="' + (iy + 16 + r * 20) + '" width="' + cw + '" height="15" rx="3" fill="#e2d9f3"/>').join('')).join('')
          + svgT(x + w / 2, 236, px, { size: 15, w: bold ? 800 : 700, anchor: 'middle', mono: true, fill: on ? '#8a6fd8' : '#7d8698' }) + (dim ? '</g>' : ''); }).join('')
      + '</svg>'; },
  // полка и вопросы «да или нет» (23.12, JavaScript #13 «some и every»): items — подписи на корешках, marks — номера книг (с 0),
  // обведённых фирменным цветом; rows — [[вопрос, 'да' | 'нет']]: карточки справа, на каждой штамп-ответ
  answers: (o) => { const items = o.items || ['стихи', 'роман', 'сказки', 'роман'], marks = o.marks || [], rows = o.rows || [['Хоть один роман?', 'да'], ['Все романы?', 'нет']];
    const n = items.length, gap = 8, w = Math.min(38, (156 - (n - 1) * gap) / n), x0 = 30 + (156 - n * w - (n - 1) * gap) / 2, colors = ['#2fa77d', '#f2b84b', '#ef6b6b', '#4c9be8', '#b98552'];
    const wrap = (q) => String(q).split(' ').reduce((ls, word) => { const last = ls[ls.length - 1]; if (last && (last + ' ' + word).length <= 15) ls[ls.length - 1] = last + ' ' + word; else ls.push(word); return ls; }, []);
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="21" y="217" width="180" height="12" rx="4" style="fill:' + SHADOW + '"/><rect x="14" y="210" width="180" height="12" rx="4" fill="#b98552"/>'
      + items.map((t, i) => { const x = x0 + i * (w + gap), h = [156, 136, 148, 128][i % 4], y = 210 - h, cx = x + w / 2, cy = y + h / 2, c = colors[i % colors.length];
        return '<rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="' + w + '" height="' + (h - 5) + '" rx="4" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="' + c + '"/>'
          + '<g transform="rotate(-90 ' + cx + ' ' + cy + ')">' + svgT(cx, cy + 6, t, { size: 17, w: 800, anchor: 'middle', fill: c === '#f2b84b' ? INKC : '#fff' }) + '</g>'
          + (marks.includes(i) ? '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="' + (w + 10) + '" height="' + (h + 10) + '" rx="8" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' : ''); }).join('')
      + rows.slice(0, 2).map(([q, a], i) => { const y = 24 + i * 112, yes = a === 'да';
        return '<rect x="219" y="' + (y + 7) + '" width="168" height="100" rx="12" style="fill:' + SHADOW + '"/><rect x="212" y="' + y + '" width="168" height="100" rx="12" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>'
          + wrap(q).slice(0, 2).map((l, k) => svgT(226, y + 30 + k * 22, l, { size: 17, w: 800 })).join('')
          + '<circle cx="342" cy="' + (y + 72) + '" r="23" fill="' + (yes ? '#2fa77d' : REDC) + '"/><circle cx="342" cy="' + (y + 72) + '" r="17" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>'
          + svgT(342, y + 78, a, { size: 17, w: 800, anchor: 'middle', fill: '#fff' }); }).join('')
      + '</svg>'; },
  // окно выдачи кухни (23.12, JavaScript #21 «модули», NestJS #1): tag — табличка над окном; inside — за окном бледно кастрюля,
  // доска с ножом, банка (true — всё, или список из 'кастрюля', 'доска', 'банка'); cook — за окном повар; out — подписи на
  // стаканах на подоконнике; take — номер стакана (с 0), его забирает рука официанта, наклейка обведена фирменным цветом
  kitchen: (o) => { const out = o.out || [], n = out.length, step = o.cook ? 84 : 104, x0 = (o.cook ? 252 : 200) - (n - 1) * step / 2, BACK = '#5b4636';
    const has = (k) => o.inside === true || (Array.isArray(o.inside) && o.inside.includes(k));
    const cup = (cx, t, take) => { const dy = take ? -16 : 0, y = 120 + dy, k = cx > 200 ? -1 : 1, s = String(t).length > 6 ? 13 : 16;
      return '<polygon points="' + (cx - 30) + ',' + (y + 5) + ' ' + (cx + 40) + ',' + (y + 5) + ' ' + (cx + 33) + ',' + (y + 71) + ' ' + (cx - 23) + ',' + (y + 71) + '" fill="#3e2f24"/>'
        + '<polygon points="' + (cx - 35) + ',' + y + ' ' + (cx + 35) + ',' + y + ' ' + (cx + 28) + ',' + (y + 66) + ' ' + (cx - 28) + ',' + (y + 66) + '" fill="' + PAPER + '"/><rect x="' + (cx - 39) + '" y="' + (y - 10) + '" width="78" height="14" rx="5" fill="#3a3550"/>'
        + '<rect x="' + (cx - 34) + '" y="' + (y + 18) + '" width="68" height="28" rx="6" fill="' + CARDB_T + '"' + (take ? ' style="stroke:var(--ml-brand)" stroke-width="4"' : '') + '/>' + svgT(cx, y + 38, t, { size: s, w: 800, anchor: 'middle' })
        + (take ? '<polygon points="' + (cx - 15 * k) + ',186 ' + (cx + 15 * k) + ',186 ' + (cx + 65 * k) + ',262 ' + (cx + 31 * k) + ',262" fill="#3a3550"/><polygon points="' + (cx - 15 * k) + ',186 ' + (cx + 15 * k) + ',186 ' + (cx + 21 * k) + ',196 ' + (cx - 9 * k) + ',196" fill="' + PAPER + '"/>'
          + '<rect x="' + (cx - 32) + '" y="' + (y + 56) + '" width="64" height="20" rx="10" fill="#f0c3a0"/><rect x="' + (k > 0 ? cx - 32 : cx + 16) + '" y="' + (y + 50) + '" width="16" height="16" rx="8" fill="#f0c3a0"/>' : ''); };
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="21" y="21" width="372" height="236" rx="10" style="fill:' + SHADOW + '"/><rect x="14" y="14" width="372" height="236" rx="10" fill="' + CARDB + '"/>'
      + '<rect x="48" y="64" width="304" height="126" rx="6" fill="#b98552"/><rect x="56" y="72" width="288" height="118" fill="' + BACK + '"/>'
      + '<g fill="#ffffff" opacity=".22">'
      + (has('кастрюля') ? '<rect x="76" y="130" width="64" height="44" rx="8"/><rect x="70" y="122" width="76" height="10" rx="5"/><rect x="100" y="112" width="16" height="10" rx="4"/>' : '')
      + (has('доска') ? '<rect x="168" y="104" width="64" height="74" rx="12"/><circle cx="200" cy="114" r="4" fill="' + BACK + '"/><rect x="178" y="146" width="34" height="9" rx="3" fill="' + BACK + '"/><rect x="210" y="147" width="16" height="7" rx="3" fill="' + BACK + '"/>' : '')
      + (has('банка') ? '<rect x="268" y="124" width="46" height="52" rx="10"/><rect x="272" y="112" width="38" height="12" rx="3"/>' : '')
      + '</g>'
      + (o.cook ? '<rect x="72" y="146" width="76" height="50" rx="18" fill="' + PAPER + '"/><circle cx="110" cy="130" r="18" fill="#f0c3a0"/>'
        + '<rect x="92" y="96" width="36" height="22" rx="4" fill="' + PAPER + '"/><circle cx="97" cy="96" r="12" fill="' + PAPER + '"/><circle cx="110" cy="88" r="14" fill="' + PAPER + '"/><circle cx="123" cy="96" r="12" fill="' + PAPER + '"/>' : '')
      + '<rect x="40" y="186" width="320" height="18" rx="4" fill="#8a6a3c"/><rect x="40" y="180" width="320" height="16" rx="4" fill="#b98552"/>'
      + (() => { const w = String(o.tag || 'КУХНЯ').length * 15 + 40; return '<rect x="' + (205 - w / 2) + '" y="25" width="' + w + '" height="34" rx="8" style="fill:' + SHADOW + '"/><rect x="' + (200 - w / 2) + '" y="20" width="' + w + '" height="34" rx="8" fill="' + PAPER + '"/>' + svgT(200, 44, o.tag || 'КУХНЯ', { size: 19, w: 800, anchor: 'middle' }); })()
      + out.map((t, i) => (o.take === i ? '' : cup(x0 + i * step, t, false))).join('') + out.map((t, i) => (o.take === i ? cup(x0 + i * step, t, true) : '')).join('')
      + '</svg>'; },
  // касса кофейни (23.12, React #11 «useReducer»): бланк заказа form — [[подпись, значение]]; справа счёт стола title до заказа
  // (before, бледный) и после (after, в рамке фирменного цвета) — [[название, число]], последняя строка за чертой (итог)
  register: (o) => { const form = o.form || [['Латте', '+1']], before = o.before || [['Латте', '1']], after = o.after || [['Латте', '2']];
    const sheet = (x, rows, now) => '<g' + (now ? '' : ' opacity=".45"') + '><rect x="' + (x + 6) + '" y="64" width="110" height="164" rx="8" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="58" width="110" height="164" rx="8" fill="' + PAPER + '"'
      + (now ? ' style="stroke:var(--ml-brand)" stroke-width="4"' : ' stroke="#d9d3c4" stroke-width="2"') + '/>'
      + rows.map(([a, b], i) => { const y = 94 + i * 36 + (i && i === rows.length - 1 ? 10 : 0);
        return (i && i === rows.length - 1 ? '<path d="M' + (x + 10) + ' ' + (y - 26) + ' H' + (x + 100) + '" stroke="' + INKC + '" stroke-width="2" stroke-dasharray="5 4"/>' : '')
          + svgT(x + 10, y, a, { size: 15, w: 600 }) + svgT(x + 100, y, b, { size: 18, w: 800, anchor: 'end', mono: true }); }).join('') + '</g>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="21" y="47" width="104" height="196" rx="10" style="fill:' + SHADOW + '"/><rect x="14" y="40" width="104" height="196" rx="10" fill="#b98552"/>'
      + '<rect x="24" y="58" width="84" height="168" rx="5" fill="' + PAPER + '"/><rect x="42" y="32" width="48" height="18" rx="5" fill="#7d8698"/>'
      + svgT(66, 84, 'ЗАКАЗ', { size: 14, w: 800, anchor: 'middle' })
      + form.map(([a, b], i) => { const y = 114 + i * 46; return svgT(34, y, a, { size: 12, w: 700, fill: '#8a6a3c' }) + '<path d="M34 ' + (y + 24) + ' H98" stroke="#d9d3c4" stroke-width="2"/>' + svgT(34, y + 21, b, { size: 18, w: 800 }); }).join('')
      + svgT(260, 34, o.title || 'СЧЁТ', { size: 16, w: 800, anchor: 'middle' })
      + sheet(132, before, false)
      + '<path d="M248 140 H268" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><path d="M262 132 L272 140 L262 148" fill="none" stroke="' + INKC + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'
      + sheet(278, after, true)
      + '</svg>'; },
  // сцена и секундомер (23.12, React #18 «Demo Day»): tag — лист плана на стойке, time — время на секундомере над сценой
  // ('м:сс', стрелка стоит на секундах), ok — уложились: стрелка и время зелёные
  stage: (o) => { const time = String(o.time || '3:00'), sec = Number(time.split(':').pop()) || 0, a = sec / 60 * 2 * Math.PI, c = o.ok ? '#2fa77d' : INKC, CUR = '#8e2b3a', FOLD = '#74202e';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="27" y="27" width="360" height="226" rx="10" style="fill:' + SHADOW + '"/><rect x="20" y="20" width="360" height="226" rx="10" fill="#2b2742"/>'
      + '<rect x="20" y="200" width="360" height="46" fill="#b98552"/><path d="M20 216 H380 M20 231 H380" stroke="#a8743f" stroke-width="3"/><rect x="20" y="200" width="360" height="6" fill="#8a6a3c"/>'
      + [[20, 1], [380, -1]].map(([x, s]) => '<polygon points="' + x + ',20 ' + (x + s * 82) + ',20 ' + (x + s * 52) + ',200 ' + x + ',200" fill="' + CUR + '"/>'
        + [24, 48].map((d) => '<polygon points="' + (x + s * d) + ',20 ' + (x + s * (d + 8)) + ',20 ' + (x + s * (d * 0.6 + 6)) + ',200 ' + (x + s * d * 0.6) + ',200" fill="' + FOLD + '"/>').join('')).join('')
      + '<rect x="20" y="20" width="360" height="22" rx="10" fill="' + CUR + '"/>' + [...Array(9)].map((_, i) => '<circle cx="' + (40 + i * 40) + '" cy="46" r="18" fill="' + FOLD + '"/><circle cx="' + (40 + i * 40) + '" cy="40" r="18" fill="' + CUR + '"/>').join('')
      + '<rect x="193" y="56" width="14" height="12" rx="3" fill="#7d8698"/><circle cx="205" cy="107" r="36" fill="#1b1830"/><circle cx="200" cy="102" r="36" fill="#3a3550"/><circle cx="200" cy="102" r="28" fill="' + PAPER + '"/>'
      + '<path d="M200 102 L' + (200 + 22 * Math.sin(a)).toFixed(1) + ' ' + (102 - 22 * Math.cos(a)).toFixed(1) + '" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/><circle cx="200" cy="102" r="5" fill="' + c + '"/>'
      + '<rect x="249" y="87" width="76" height="34" rx="10" fill="#1b1830"/><rect x="244" y="82" width="76" height="34" rx="10" fill="' + (o.ok ? '#2fa77d' : PAPER) + '"/>' + svgT(282, 106, time, { size: 21, w: 800, anchor: 'middle', mono: true, fill: o.ok ? '#fff' : INKC })
      + '<rect x="196" y="186" width="8" height="34" fill="#3a3550"/><polygon points="176,226 224,226 206,216 194,216" fill="#3a3550"/>'
      + '<rect x="151" y="149" width="108" height="48" rx="6" fill="#1b1830"/><rect x="146" y="144" width="108" height="48" rx="6" fill="' + PAPER + '"/>' + svgT(200, 175, o.tag || 'ПЛАН', { size: 19, w: 800, anchor: 'middle' })
      + '</svg>'; },
  // касса в три шага (23.12, React #6 «формы»): гость говорит say, кассир пишет в бланк, экран показывает записанное.
  // wrote — записали: строка «Имя» и экран заполнены value; wrote: false — строка пустая в красной рамке, экран пуст,
  // стрелка от гостя перечёркнута (сказанное не попало в бланк)
  order: (o) => { const value = o.value || o.say || '', arrow = (x1, x2, y) => '<path d="M' + x1 + ' ' + y + ' H' + (x2 - 2) + '" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><path d="M' + (x2 - 8) + ' ' + (y - 8) + ' L' + x2 + ' ' + y + ' L' + (x2 - 8) + ' ' + (y + 8) + '" fill="none" stroke="' + INKC + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="20" y="40" width="124" height="54" rx="16" style="fill:' + SHADOW + '"/><rect x="14" y="34" width="124" height="54" rx="16" fill="' + PAPER + '"/><polygon points="48,86 70,86 54,110" fill="' + PAPER + '"/>'
      + svgT(76, 68, o.say || 'Айгуль', { size: 18, w: 800, anchor: 'middle' })
      + '<rect x="40" y="183" width="62" height="64" rx="24" style="fill:' + SHADOW + '"/><rect x="34" y="176" width="62" height="64" rx="24" fill="#4c9be8"/><circle cx="65" cy="148" r="21" fill="#f0c3a0"/><path d="M44 146 A21 21 0 0 1 86 146 Q65 134 44 146 Z" fill="#3a3550"/>'
      + arrow(104, 146, 200) + (o.wrote === false ? '<path d="M114 214 L136 186" stroke="' + REDC + '" stroke-width="6" stroke-linecap="round"/>' : '')
      + '<rect x="162" y="63" width="100" height="180" rx="10" style="fill:' + SHADOW + '"/><rect x="156" y="56" width="100" height="180" rx="10" fill="#b98552"/>'
      + '<rect x="164" y="72" width="84" height="154" rx="5" fill="' + PAPER + '"/><rect x="186" y="48" width="40" height="16" rx="5" fill="#7d8698"/>' + svgT(206, 96, 'ЗАКАЗ', { size: 13, w: 800, anchor: 'middle' })
      + '<rect x="168" y="108" width="76" height="52" rx="8" fill="none"' + (o.wrote === false ? ' stroke="' + REDC + '" stroke-width="3" stroke-dasharray="6 5"' : ' style="stroke:var(--ml-brand)" stroke-width="3"') + '/>'
      + svgT(176, 126, 'Имя', { size: 12, w: 700, fill: '#8a6a3c' }) + '<path d="M176 150 H236" stroke="#d9d3c4" stroke-width="2"/>' + (o.wrote === false ? '' : svgT(176, 147, value, { size: 16, w: 800 }))
      + '<rect x="176" y="178" width="60" height="8" rx="4" fill="#e9e4d8"/><rect x="176" y="200" width="44" height="8" rx="4" fill="#e9e4d8"/>'
      + arrow(262, 286, 140)
      + '<rect x="299" y="107" width="90" height="70" rx="8" style="fill:' + SHADOW + '"/><rect x="292" y="100" width="90" height="70" rx="8" fill="#3a3550"/><rect x="299" y="107" width="76" height="56" rx="4" fill="' + PAPER + '"/>'
      + '<rect x="331" y="170" width="12" height="18" fill="#3a3550"/><rect x="313" y="186" width="48" height="8" rx="4" fill="#3a3550"/>'
      + (o.wrote === false ? '' : svgT(337, 141, value, { size: 16, w: 800, anchor: 'middle' }))
      + '</svg>'; },
  // окно раздачи между залом и кухней (23.12, Node #2 «HTTP», NestJS #14): note — строки записки гостя (до трёх), status — табло над окном,
  // bad — ответ «нет»: табло красное с волной; back — что вернулось в окно: тарелка с подписью, при bad записка
  hatch: (o) => { const note = (o.note || ['POST', '/orders']).slice(0, 3), nh = 42 + note.length * 24, ny = 152 - nh / 2, back = o.status || o.back, bc = o.bad ? REDC : '#2fa77d';
    const arrow = (x0, x1, yy, c, cs) => '<path d="M' + x0 + ' ' + yy + ' H' + x1 + '" ' + cs + ' stroke-width="5" stroke-linecap="round"/><path d="M' + (x1 - 10 * Math.sign(x1 - x0)) + ' ' + (yy - 9) + ' L' + x1 + ' ' + yy + ' L' + (x1 - 10 * Math.sign(x1 - x0)) + ' ' + (yy + 9) + '" fill="none" ' + cs + ' stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      // стена с окном и табло
      + '<rect x="147" y="27" width="126" height="220" rx="10" style="fill:' + SHADOW + '"/><rect x="140" y="20" width="126" height="220" rx="10" fill="#e9dcc3"/>'
      + '<rect x="150" y="30" width="106" height="62" rx="8" fill="' + INKC + '"' + (o.bad ? ' stroke="' + REDC + '" stroke-width="4"' : '') + '/>'
      + (o.status ? svgT(203, 74, o.status, { size: 32, w: 800, anchor: 'middle', mono: true, fill: o.bad ? '#ff6b6b' : '#46c08a' }) + (o.bad ? wavy(172, 234, 84, '#ff6b6b') : '') : [190, 203, 216].map((x) => '<circle cx="' + x + '" cy="61" r="4" fill="#5d5675"/>').join(''))
      + '<rect x="154" y="106" width="98" height="80" rx="4" fill="#4a4466"/><rect x="146" y="184" width="114" height="12" rx="4" fill="#b98552"/>'
      // кухня: плита с кастрюлей
      + '<rect x="291" y="157" width="98" height="86" rx="8" style="fill:' + SHADOW + '"/><rect x="284" y="150" width="98" height="86" rx="8" fill="#9aa3b5"/><rect x="284" y="150" width="98" height="12" rx="6" fill="#7d8698"/>'
      + '<rect x="298" y="174" width="70" height="46" rx="5" fill="#3a3550"/><rect x="304" y="114" width="58" height="36" rx="6" fill="#ef6b6b"/><rect x="298" y="110" width="70" height="9" rx="4" fill="#c94f56"/><rect x="326" y="102" width="14" height="9" rx="3" fill="#c94f56"/>'
      + '<path d="M318 94 q-6 -8 0 -16 t0 -16 M346 94 q-6 -8 0 -16 t0 -16" fill="none" stroke="#d9d3c4" stroke-width="4" stroke-linecap="round"/>'
      // записка гостя и рука
      + '<rect x="18" y="' + (ny + 6) + '" width="118" height="' + nh + '" rx="6" style="fill:' + SHADOW + '"/><rect x="12" y="' + ny + '" width="118" height="' + nh + '" rx="6" fill="' + PAPER + '"/>'
      + note.map((t, i) => svgT(24, ny + 32 + i * 24, t, { size: 15, w: 700, mono: true })).join('')
      + '<rect x="4" y="' + (ny + nh - 4) + '" width="54" height="24" rx="12" style="fill:' + SHADOW + '"/><rect x="-6" y="' + (ny + nh - 10) + '" width="58" height="24" rx="12" fill="#f2c39b"/><rect x="36" y="' + (ny + nh - 22) + '" width="16" height="34" rx="8" fill="#f2c39b"/><rect x="-6" y="' + (ny + nh - 14) + '" width="20" height="32" rx="4" fill="#8a6fd8"/>'
      + arrow(22, 128, ny - 18, '', 'style="stroke:var(--ml-brand)"')
      + (back ? arrow(132, 40, 230, '', 'stroke="' + bc + '"') : '')
      // что вернулось
      + (o.back ? (o.bad ? '<rect x="166" y="146" width="80" height="40" rx="5" style="fill:' + SHADOW + '"/><rect x="162" y="142" width="80" height="40" rx="5" fill="' + PAPER + '"/>' + svgT(202, 167, o.back, { size: 14, w: 800, anchor: 'middle' })
        : '<ellipse cx="207" cy="183" rx="44" ry="9" style="fill:' + SHADOW + '"/><path d="M180 178 a24 20 0 0 1 48 0 Z" fill="#e9a23b"/><ellipse cx="204" cy="180" rx="44" ry="9" fill="' + PAPER + '"/><path d="M184 176 a20 16 0 0 1 40 0 Z" fill="#e9a23b"/>'
          + (() => { const tw = String(o.back).length * 11 + 24; return '<rect x="' + (203 - tw / 2) + '" y="203" width="' + tw + '" height="28" rx="7" fill="' + PAPER + '"/>' + svgT(203, 223, o.back, { size: 16, w: 800, anchor: 'middle' }); })()) : '')
      + '</svg>'; },
  // касса и телефоны (23.12, React #12 «WebSocket»): касса шлёт по тонким линиям; tables — подписи телефонов, on — номер (с 0) того,
  // кому пришло: он яркий, с пузырём text, остальные бледные и пустые
  notify: (o) => { const tables = o.tables || ['Стол 4', 'Стол 7', 'Стол 9'], on = o.on ?? 0, text = o.text || 'Латте × 2', xs = [70, 200, 330];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + xs.map((x, i) => '<path d="M200 166 L' + x + ' 140" fill="none" ' + (i === on ? 'style="stroke:var(--ml-brand)" stroke-width="4"' : 'stroke="#d9d3c4" stroke-width="3"') + ' stroke-linecap="round"/>').join('')
      + '<rect x="160" y="172" width="96" height="70" rx="12" style="fill:' + SHADOW + '"/><rect x="152" y="164" width="96" height="70" rx="12" fill="#3a3550"/><rect x="164" y="174" width="72" height="22" rx="4" fill="' + PAPER + '"/>'
      + [0, 1, 2].map((c) => '<rect x="' + (166 + c * 24) + '" y="206" width="18" height="12" rx="4" fill="#5d5675"/>').join('')
      + xs.map((x, i) => '<g' + (i === on ? '' : ' opacity=".35"') + '>' + svgT(x, 30, tables[i] || '', { size: 16, w: 800, anchor: 'middle' })
        + '<rect x="' + (x - 26) + '" y="46" width="64" height="96" rx="12" style="fill:' + SHADOW + '"/><rect x="' + (x - 32) + '" y="40" width="64" height="96" rx="12" fill="#3a3550"/><rect x="' + (x - 26) + '" y="52" width="52" height="72" rx="5" fill="' + PAPER + '"/>'
        + (i === on ? (() => { const bw = String(text).length * 9.5 + 24; return '<rect x="' + (x - bw / 2) + '" y="66" width="' + bw + '" height="34" rx="10" style="fill:var(--ml-brand)"/><polygon points="' + (x - 8) + ',99 ' + (x + 8) + ',99 ' + x + ',109" style="fill:var(--ml-brand)"/>' + svgT(x, 89, text, { size: 16, w: 800, anchor: 'middle', fill: '#fff' }); })() : '') + '</g>').join('')
      + '</svg>'; },
  // досмотр посылки (23.12, NestJS #6 «Загрузка файла»): коробка с наклейкой tag едет по ленте сквозь рамку, на экране рамки видно,
  // что внутри (inside, наборы BOX_IN), рядом весы показывают weight; bad — экран обведён красным: внутри не то, что на наклейке
  xray: (o) => { const sil = (BOX_IN[o.inside] || BOX_IN.books).replace(/style="fill:[^"]*"/g, 'fill="#bfe6ff"').replace(/fill="(?!none)[^"]*"/g, 'fill="#bfe6ff"').replace(/stroke="[^"]*"/g, 'stroke="#1f2a44"');
    const tw = String(o.tag || 'КНИГА').length * 12 + 20;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="141" y="21" width="148" height="88" rx="10" style="fill:' + SHADOW + '"/><rect x="134" y="14" width="148" height="88" rx="10" fill="#1f2a44"' + (o.bad ? ' stroke="' + REDC + '" stroke-width="6"' : '') + '/>'
      + '<g transform="translate(208 58) scale(.8) translate(-156 -84)">' + sil + '</g>'
      + '<rect x="150" y="102" width="16" height="104" fill="#9aa3b5"/><rect x="250" y="102" width="16" height="104" fill="#9aa3b5"/>'
      + '<rect x="22" y="202" width="290" height="18" rx="9" style="fill:' + SHADOW + '"/><rect x="16" y="196" width="290" height="18" rx="9" fill="#3a3550"/>' + [36, 76, 116, 156, 196, 236, 276].map((x) => '<circle cx="' + x + '" cy="205" r="4" fill="#7d8698"/>').join('')
      + '<rect x="181" y="141" width="80" height="55" rx="5" style="fill:' + SHADOW + '"/><rect x="174" y="134" width="80" height="62" rx="5" fill="' + CARDB + '"/><rect x="174" y="134" width="80" height="10" rx="4" fill="' + CARDB_D + '"/>'
      + '<rect x="' + (214 - tw / 2) + '" y="154" width="' + tw + '" height="28" rx="5" fill="' + PAPER + '"/>' + svgT(214, 174, o.tag || 'КНИГА', { size: 16, w: 800, anchor: 'middle' })
      + '<rect x="160" y="102" width="96" height="10" fill="#9aa3b5"/>'
      + (o.weight ? '<rect x="327" y="129" width="62" height="40" rx="8" style="fill:' + SHADOW + '"/><rect x="320" y="122" width="62" height="40" rx="8" fill="#3a3550"/>' + svgT(351, 149, o.weight, { size: 17, w: 800, anchor: 'middle', mono: true, fill: '#46c08a' })
        + '<rect x="347" y="162" width="8" height="34" fill="#7d8698"/><rect x="316" y="196" width="70" height="10" rx="4" fill="#9aa3b5"/><rect x="324" y="206" width="54" height="14" rx="4" fill="#7d8698"/>' : '')
      + '</svg>'; },
  // коробку высыпали (23.12, JavaScript #20 «перебор»): та же коробка лежит на боку, пустая, вещи inside (BOX_IN) выкатились вправо в ряд; tag — надпись на коробке
  spill: (o) => { const sets = { books: [[95, 120, 14], [119, 120, 12], [142, 120, 13]], shirts: [[98, 95, 30], [153, 85, 30], [208, 95, 30]], toys: [[100, 108, 24], [152, 102, 22], [206, 104, 26]], cups: [[100, 94, 22], [152, 94, 22], [204, 94, 22]], brick: [[153, 106, 60]] };
    const kind = BOX_IN[o.inside] ? o.inside : 'books', at = sets[kind], dx = 228 - Math.min(...at.map(([x, , w]) => x - w)), dy = 226 - Math.max(...at.map(([, b]) => b));
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="27" y="131" width="130" height="104" rx="6" style="fill:' + SHADOW + '"/><polygon points="157,235 181,213 211,221 189,243" style="fill:' + SHADOW + '"/>'
      + '<polygon points="150,228 174,206 204,214 182,236" fill="' + CARDB_T + '"/>' // нижний клапан лёг на пол
      + '<rect x="20" y="124" width="130" height="104" rx="6" fill="' + CARDB + '"/><polygon points="20,124 44,102 174,102 150,124" fill="' + CARDB_T + '"/>'
      + '<polygon points="150,124 174,102 174,206 150,228" fill="#8a6a3c"/><polygon points="155,126 170,112 170,200 155,214" fill="#6e5233"/>' // открытый бок: внутри пусто
      + '<polygon points="174,102 150,124 168,80 196,62" fill="' + CARDB_T + '"/>' // верхний клапан откинут
      + (o.tag ? '<rect x="32" y="152" width="106" height="44" rx="8" fill="' + PAPER + '"/>' + svgT(85, 182, o.tag, { size: 18, w: 800, anchor: 'middle' }) : '')
      + at.map(([x, b, w]) => '<ellipse cx="' + (x + dx) + '" cy="' + (b + dy + 2) + '" rx="' + w + '" ry="7" style="fill:' + SHADOW + '"/>').join('')
      + '<g transform="translate(' + dx + ' ' + dy + ')">' + BOX_IN[kind] + '</g>'
      + '</svg>'; },
  // бумажные полоски (23.12, JavaScript #8 «строки»): from — исходная строка (пробелы светлыми клетками), по стрелке с ярлыком tip — новая строка to в рамке; исходная остаётся целой
  strips: (o) => { const from = String(o.from ?? '  Кофе '), to = String(o.to ?? 'кофе'), tip = o.tip || 'trim', cw = 16, fw = from.length * cw + 20, tw = to.length * cw + 20, aw = Math.max(76, tip.length * 10 + 24), x0 = (400 - fw - tw - aw - 24) / 2, x1 = x0 + fw + 12 + aw + 12;
    const strip = (x, s, mine) => '<rect x="' + (x + 6) + '" y="112" width="' + (s.length * cw + 20) + '" height="56" rx="4" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="106" width="' + (s.length * cw + 20) + '" height="56" rx="4" fill="' + PAPER + '"'
      + (mine ? ' style="stroke:var(--ml-brand)" stroke-width="4"' : '') + '/>'
      + [...s].map((c, i) => { const cx = x + 10 + i * cw + cw / 2; return c === ' ' ? '<rect x="' + (cx - 6) + '" y="122" width="12" height="24" rx="3" fill="#e4ddf7"/>' : svgT(cx, 142, c, { size: 20, w: 700, anchor: 'middle', mono: true }); }).join('');
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + strip(x0, from, false)
      + '<path d="M' + (x0 + fw + 14) + ' 134 H' + (x1 - 14) + '" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><path d="M' + (x1 - 22) + ' 125 L' + (x1 - 12) + ' 134 L' + (x1 - 22) + ' 143" fill="none" stroke="' + INKC + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'
      + '<rect x="' + (x0 + fw + 12 + aw / 2 - (tip.length * 10 + 20) / 2) + '" y="76" width="' + (tip.length * 10 + 20) + '" height="32" rx="8" fill="#ece8f6"/>' + svgT(x0 + fw + 12 + aw / 2, 98, tip, { size: 17, w: 700, anchor: 'middle', mono: true })
      + strip(x1, to, true)
      + '</svg>'; },
  // ящички для писем (23.12, Node #3 «маршруты»): ячейки с этикетками slots, нижняя шире (всё другое); конверт letter по пунктиру попадает в ячейку hit (с 1); stamp404 — красный штамп на нижней
  pigeonholes: (o) => { const slots = o.slots || ['GET /menu', 'GET /menu/:id', 'POST /menu', 'всё другое'], n = slots.length, h = n > 3 ? 44 : 56, gap = 10, top = (260 - n * h - (n - 1) * gap) / 2;
    const cell = (i) => { const last = i === n - 1; return { x: last ? 200 : 222, w: last ? 180 : 136, y: top + i * (h + gap) }; }, hit = cell((o.hit || 1) - 1);
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="197" y="' + (top - 7) + '" width="196" height="' + (n * h + (n - 1) * gap + 28) + '" rx="10" style="fill:' + SHADOW + '"/><rect x="190" y="' + (top - 14) + '" width="200" height="' + (n * h + (n - 1) * gap + 28) + '" rx="10" fill="#b98552"/>'
      + slots.map((s, i) => { const c = cell(i); return '<rect x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + h + '" rx="4" fill="#6e5233"/><rect x="' + (c.x + 5) + '" y="' + (c.y + 12) + '" width="' + (c.w - 10) + '" height="' + (h - 17) + '" rx="3" fill="' + PAPER + '"/>'
        + svgT(c.x + 12, c.y + h - 12, s, { size: 15, w: 700, mono: true }); }).join('')
      + '<rect x="' + (hit.x - 4) + '" y="' + (hit.y - 4) + '" width="' + (hit.w + 8) + '" height="' + (h + 8) + '" rx="7" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>'
      + (o.stamp404 ? (({ x, y }) => '<g transform="rotate(-10 ' + (x + 148) + ' ' + (y + h / 2) + ')"><rect x="' + (x + 120) + '" y="' + (y + h / 2 - 16) + '" width="56" height="32" rx="5" fill="' + PAPER + '" stroke="' + REDC + '" stroke-width="3.5"/>' + svgT(x + 148, y + h / 2 + 8, '404', { size: 21, w: 900, anchor: 'middle', fill: REDC }) + '</g>')(cell(n - 1)) : '')
      + '<rect x="25" y="97" width="140" height="92" rx="6" style="fill:' + SHADOW + '"/><rect x="18" y="90" width="140" height="92" rx="6" fill="' + PAPER + '"/><polygon points="18,90 158,90 88,128" fill="#ece5d4"/>'
      + svgT(88, 164, o.letter || 'GET /menu/2', { size: 15, w: 700, anchor: 'middle', mono: true })
      + '<path d="M150 136 Q' + (hit.x - 30) + ' 136 ' + (hit.x - 10) + ' ' + (hit.y + h / 2) + '" fill="none" style="stroke:var(--ml-brand)" stroke-width="4" stroke-dasharray="8 7" stroke-linecap="round"/>'
      + '<circle cx="' + (hit.x - 10) + '" cy="' + (hit.y + h / 2) + '" r="6" style="fill:var(--ml-brand)"/>'
      + '</svg>'; },
  // столик кафе (23.12, JavaScript #22 «async», Nest #1): номерок num, чашка cup ('empty' | 'full'), телефон экраном вверх с сообщением text, сзади бледно пустая стойка; waiter — строки бланка [[поле, значение]] у официанта, edit — строка (с 1) в рамке
  table: (o) => { const w = !!o.waiter, tx = w ? 14 : 24, tw = w ? 214 : 352, cupX = w ? 156 : 196;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (w ? '' : '<g opacity=".28"><rect x="20" y="34" width="360" height="14" rx="5" fill="#8a6a3c"/><rect x="34" y="48" width="332" height="70" fill="#b98552"/></g>') // пустая стойка
      + '<rect x="' + (tx + 7) + '" y="167" width="' + tw + '" height="54" rx="12" style="fill:' + SHADOW + '"/><rect x="' + tx + '" y="160" width="' + tw + '" height="54" rx="12" fill="#d9a56b"/><rect x="' + tx + '" y="204" width="' + tw + '" height="14" rx="6" fill="#b98552"/>'
      + '<rect x="' + (tx + 30) + '" y="218" width="12" height="38" fill="#8a6a3c"/><rect x="' + (tx + tw - 42) + '" y="218" width="12" height="38" fill="#8a6a3c"/>'
      // номерок: табличка-домик
      + '<polygon points="' + (tx + 24) + ',186 ' + (tx + 37) + ',102 ' + (tx + 93) + ',102 ' + (tx + 106) + ',186" style="fill:' + SHADOW + '"/><polygon points="' + (tx + 18) + ',180 ' + (tx + 31) + ',96 ' + (tx + 87) + ',96 ' + (tx + 100) + ',180" fill="' + PAPER + '"/>'
      + svgT(tx + 59, 152, o.num || '12', { size: 36, w: 800, anchor: 'middle' })
      // чашка на блюдце
      + '<ellipse cx="' + (cupX + 4) + '" cy="184" rx="44" ry="11" style="fill:' + SHADOW + '"/><ellipse cx="' + cupX + '" cy="180" rx="42" ry="10" fill="' + PAPER + '"/>'
      + '<path d="M' + (cupX + 22) + ' 140 q20 0 20 14 t-20 14" fill="none" stroke="' + PAPER + '" stroke-width="6"/><path d="M' + (cupX - 24) + ' 134 H' + (cupX + 24) + ' L' + (cupX + 20) + ' 174 Q' + cupX + ' 180 ' + (cupX - 20) + ' 174 Z" fill="' + PAPER + '"/>'
      + '<rect x="' + (cupX - 24) + '" y="168" width="48" height="5" fill="#e9e4d8"/><ellipse cx="' + cupX + '" cy="134" rx="24" ry="6" fill="' + (o.cup === 'full' ? '#6b4426' : '#e9e4d8') + '"/>'
      + (o.cup === 'full' ? '<path d="M' + (cupX - 8) + ' 122 q-6 -10 0 -20 t0 -20 M' + (cupX + 8) + ' 122 q-6 -10 0 -20 t0 -20" fill="none" stroke="#cfc8bb" stroke-width="4" stroke-linecap="round"/>' : '')
      + (w ? (() => { const rows = o.waiter, bx = 248, by = 108;
        return '<circle cx="320" cy="44" r="24" fill="#e8b98f"/><path d="M296 40 Q298 16 320 16 Q342 16 344 40 Q332 28 320 30 Q306 30 296 40 Z" fill="#3a3550"/>' // голова
          + '<path d="M280 256 L284 96 Q286 74 320 74 Q354 74 356 96 L360 256 Z" fill="#3a3550"/><polygon points="306,74 320,92 334,74" fill="' + PAPER + '"/>' // официант: тёмная одежда, белый воротник
          + '<rect x="' + (bx + 6) + '" y="' + (by + 6) + '" width="128" height="' + (rows.length * 46 + 22) + '" rx="8" style="fill:' + SHADOW + '"/><rect x="' + bx + '" y="' + by + '" width="128" height="' + (rows.length * 46 + 22) + '" rx="8" fill="#b98552"/><rect x="' + (bx + 8) + '" y="' + (by + 10) + '" width="112" height="' + (rows.length * 46 + 4) + '" rx="4" fill="' + PAPER + '"/>'
          + rows.map(([name, value], i) => { const y = by + 28 + i * 46;
            return (o.edit === i + 1 ? '<rect x="' + (bx + 10) + '" y="' + (y - 16) + '" width="108" height="44" rx="6" fill="none" style="stroke:var(--ml-brand)" stroke-width="3"/>' : '')
              + svgT(bx + 16, y, name, { size: 12, w: 700, fill: '#8a6a3c' }) + '<path d="M' + (bx + 16) + ' ' + (y + 22) + ' H' + (bx + 112) + '" stroke="#d9d3c4" stroke-width="2"/>' + (value ? svgT(bx + 16, y + 19, value, { size: 17, w: 700 }) : ''); }).join('')
          + '<circle cx="' + (bx + 4) + '" cy="' + (by + 60) + '" r="9" fill="#e8b98f"/>'; })() // рука держит планшет
        : '<rect x="260" y="156" width="124" height="44" rx="9" style="fill:' + SHADOW + '"/><rect x="254" y="150" width="124" height="44" rx="9" fill="#3a3550"/><rect x="262" y="155" width="108" height="34" rx="5" fill="' + PAPER + '"/>'
          + '<rect x="267" y="159" width="98" height="26" rx="8" style="fill:var(--ml-brand)"/>' + svgT(316, 178, o.text || 'Жду кофе', { size: 16, w: 700, anchor: 'middle', fill: '#fff' }))
      + '</svg>'; },
  // блокнот на пружине (23.12, React #10 «useRef», HTML #1, Git #4): title сверху, rows — [[подпись, значение]] от руки; margin — подпись карандашом на полях; edit — строка (с 1) в рамке;
  // bad — [строка, начало, конец]: слово подчёркнуто красной волной; note — жёлтая наклейка; who — кружок с буквой проверяющего
  notebook: (o) => { const rows = o.rows || [['Чеков за смену', '37']], PEN = '#2c4a8c', hand = "'Segoe Print','Bradley Hand','Comic Sans MS',cursive", lx = o.margin ? 122 : 62, y0 = o.title ? 112 : 92;
    const ht = (x, y, t, size, fill, len) => '<text xml:space="preserve" x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="700" font-family="' + hand + '" fill="' + fill + '"' + (len ? ' textLength="' + len + '" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(t) + '</text>';
    const line = (r) => (r[0] && !o.margin ? r[0] + ': ' : '') + r[1], cw = 11; // ширина знака от руки при размере 20: строку с волной растягиваем ровно по ней
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="37" y="37" width="290" height="208" rx="10" style="fill:' + SHADOW + '"/><rect x="30" y="30" width="290" height="208" rx="10" fill="' + PAPER + '"/>'
      + [...Array(13)].map((_, i) => '<rect x="' + (46 + i * 21) + '" y="20" width="7" height="22" rx="3.5" fill="#7d8698"/>').join('') // пружина
      + rows.map((_, i) => '<path d="M46 ' + (y0 + 10 + i * 44) + ' H304" stroke="#c7e6ff" stroke-width="2"/>').join('')
      + (o.margin ? '<path d="M112 46 V226" stroke="#f3b3b6" stroke-width="2"/>' : '')
      + (o.title ? svgT(175, 74, o.title, { size: 16, w: 800, anchor: 'middle' }) : '')
      + rows.map((r, i) => { const y = y0 + i * 44, t = line(r), bad = o.bad && o.bad[0] === i + 1;
        return (o.edit === i + 1 ? '<rect x="' + (lx - 10) + '" y="' + (y - 28) + '" width="' + (308 - lx) + '" height="40" rx="8" fill="none" style="stroke:var(--ml-brand)" stroke-width="3"/>' : '')
          + (o.margin && r[0] ? ht(40, y, r[0], 12, '#7d8698') : '') + ht(lx, y, t, 20, PEN, bad ? t.length * cw : 0)
          + (bad ? wavy(lx + o.bad[1] * cw, lx + o.bad[2] * cw, y + 7) : ''); }).join('')
      + '<g transform="rotate(14 360 140)"><rect x="356" y="56" width="20" height="160" rx="3" style="fill:' + SHADOW + '"/><rect x="350" y="50" width="20" height="150" rx="3" fill="#f2b84b"/><rect x="350" y="50" width="20" height="16" rx="3" fill="#ef9aa6"/>'
      + '<polygon points="350,200 370,200 360,226" fill="' + CARDB_T + '"/><polygon points="356,216 364,216 360,226" fill="' + INKC + '"/></g>' // карандаш
      + (o.note ? '<g transform="rotate(-5 250 196)"><rect x="200" y="176" width="112" height="50" rx="3" style="fill:' + SHADOW + '"/><rect x="194" y="170" width="112" height="50" rx="3" fill="#f7dc6f"/>' + svgT(250, 201, o.note, { size: 16, w: 800, anchor: 'middle' }) + '</g>' : '')
      + (o.who ? '<circle cx="' + (o.note ? 196 : 296) + '" cy="' + (o.note ? 168 : 60) + '" r="16" fill="#ece8f6"/>' + svgT(o.note ? 196 : 296, o.note ? 174 : 66, o.who, { size: 17, w: 800, anchor: 'middle', mono: true }) : '')
      + '</svg>'; },
  // блендер (23.12, Nest #11 «хэширование»): input — яблоко слева, output — миска пюре справа; salt — солонка сыплет щепотку в чашу (текст на солонке);
  // check — рядом две одинаковые миски, «=» и галочка; check: 'bad' — «≠» и красный крестик
  blender: (o) => { const bowl = (cx, fill, label) => '<ellipse cx="' + (cx + 4) + '" cy="204" rx="34" ry="7" style="fill:' + SHADOW + '"/><ellipse cx="' + cx + '" cy="168" rx="28" ry="8" fill="' + fill + '"/><path d="M' + (cx - 34) + ' 170 H' + (cx + 34) + ' Q' + (cx + 32) + ' 200 ' + cx + ' 202 Q' + (cx - 32) + ' 200 ' + (cx - 34) + ' 170 Z" fill="#8a6fd8"/>'
      + (label ? svgT(cx, 232, label, { size: 16, w: 700, anchor: 'middle' }) : '');
    const arrow = (x) => '<path d="M' + x + ' 150 H' + (x + 16) + '" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><path d="M' + (x + 12) + ' 143 L' + (x + 20) + ' 150 L' + (x + 12) + ' 157" fill="none" stroke="' + INKC + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>';
    const out = o.output || 'пюре', mash = '#f3dc8a', ok = o.check === true, bad = o.check === 'bad';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      // яблоко
      + '<ellipse cx="60" cy="196" rx="34" ry="7" style="fill:' + SHADOW + '"/><circle cx="48" cy="164" r="24" fill="#ef6b6b"/><circle cx="70" cy="164" r="24" fill="#ef6b6b"/><rect x="57" y="126" width="5" height="16" rx="2" fill="#8a6a3c"/><ellipse cx="72" cy="132" rx="11" ry="6" fill="#2fa77d" transform="rotate(-25 72 132)"/>'
      + svgT(60, 232, o.input || 'яблоко', { size: 16, w: 700, anchor: 'middle' }) + arrow(96)
      // блендер: прозрачная чаша на подставке фирменного цвета
      + '<rect x="129" y="203" width="86" height="40" rx="10" style="fill:' + SHADOW + '"/><rect x="122" y="196" width="86" height="40" rx="10" style="fill:var(--ml-brand)"/><circle cx="165" cy="216" r="8" fill="' + PAPER + '"/>'
      + '<path d="M196 104 q22 0 22 22 v26 q0 20 -22 20" fill="none" stroke="#bfe0f2" stroke-width="8"/><polygon points="128,92 202,92 192,196 138,196" fill="#bfe0f2" fill-opacity=".75"/><rect x="124" y="86" width="82" height="10" rx="4" fill="#9ccbe6"/>'
      + '<rect x="138" y="104" width="7" height="72" rx="3" fill="#fff" fill-opacity=".8"/><path d="M150 184 L180 176 M150 176 L180 184" stroke="#7d8698" stroke-width="5" stroke-linecap="round"/><rect x="161" y="180" width="8" height="16" fill="#7d8698"/>'
      + (o.salt ? '<g transform="rotate(32 90 54)"><rect x="66" y="28" width="48" height="58" rx="10" fill="' + PAPER + '"/><rect x="70" y="16" width="40" height="16" rx="6" fill="#9aa3b5"/>' + svgT(90, 66, o.salt === true ? 'соль' : o.salt, { size: 14, w: 800, anchor: 'middle' }) + '</g>'
        + [[134, 62], [144, 74], [138, 82], [150, 66], [154, 80]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#9aa3b5"/>').join('') : '')
      + arrow(220)
      + (ok || bad ? bowl(274, mash, out) + bowl(356, bad ? '#e9a0a0' : mash, out) + svgT(315, 178, bad ? '≠' : '=', { size: 30, w: 800, anchor: 'middle' })
        + (ok ? '<circle cx="315" cy="96" r="24" fill="#2fa77d"/><path d="M303 96 L312 106 L328 86" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
          : '<circle cx="315" cy="96" r="24" fill="' + REDC + '"/><path d="M305 86 L325 106 M325 86 L305 106" stroke="#fff" stroke-width="6" stroke-linecap="round"/>')
        : bowl(310, mash, out))
      + '</svg>'; },
  // машина с тонированным стеклом у светофора (23.12, JavaScript #7 «область видимости»): look 'out' — водитель изнутри видит
  // светофор (стрелка, галочка), look 'in' — прохожий снаружи не видит, что в салоне (стрелка упирается в стекло, знак запрета)
  car: (o) => { const inside = o.look === 'in';
    const body = (dx, dy, fill) => '<g transform="translate(' + dx + ' ' + dy + ')"' + fill + '><polygon points="118,140 152,82 252,82 286,140"/><rect x="66" y="132" width="246" height="66" rx="18"/></g>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="349" y="150" width="10" height="96" fill="#7d8698"/><rect x="335" y="35" width="44" height="120" rx="12" style="fill:' + SHADOW + '"/><rect x="330" y="30" width="44" height="120" rx="12" fill="#3a3550"/>'
      + '<circle cx="352" cy="56" r="11" fill="' + REDC + '" fill-opacity=".22"/><circle cx="352" cy="90" r="11" fill="#f2b84b" fill-opacity=".22"/><circle cx="352" cy="124" r="11" fill="#2fa77d"/>'
      + body(7, 7, ' style="fill:' + SHADOW + '"') + body(0, 0, ' style="fill:var(--ml-brand)"')
      + '<polygon points="132,134 158,92 246,92 272,134" fill="#2b2742"/><rect x="198" y="90" width="9" height="46" style="fill:var(--ml-brand)"/><path d="M168 98 L150 128" stroke="#4a4466" stroke-width="6" stroke-linecap="round"/>'
      + '<rect x="296" y="146" width="16" height="12" rx="4" fill="#f2b84b"/>'
      + [118, 260].map((x) => '<circle cx="' + x + '" cy="200" r="24" fill="#3a3550"/><circle cx="' + x + '" cy="200" r="9" fill="#d9d3c4"/>').join('')
      + (inside
        ? '<circle cx="36" cy="102" r="13" fill="' + CARDB + '"/><rect x="20" y="118" width="32" height="66" rx="12" fill="#2fa77d"/><rect x="22" y="178" width="11" height="58" rx="5" fill="#3a3550"/><rect x="39" y="178" width="11" height="58" rx="5" fill="#3a3550"/>'
          + '<path d="M54 106 L136 106" stroke="' + INKC + '" stroke-width="4" stroke-dasharray="8 7" stroke-linecap="round"/><path d="M128 97 L140 106 L128 115" fill="none" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
          + NO_SIGN(178, 112)
        : '<circle cx="232" cy="108" r="10" fill="#7d74a0"/><path d="M216 134 Q216 120 232 120 Q248 120 248 134 Z" fill="#7d74a0"/>'
          + '<path d="M244 106 L318 116" stroke="#2fa77d" stroke-width="4" stroke-dasharray="8 7" stroke-linecap="round"/><path d="M308 106 L322 117 L306 124" fill="none" stroke="#2fa77d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<circle cx="286" cy="62" r="18" fill="#2fa77d"/><path d="M277 62 L284 69 L296 55" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>')
      + '</svg>'; },
  // бейдж на шнурке (23.12, NestJS #12 «токен», HTML #6 «класс»): один — крупно: title, кружок-лицо, name, until; seal 'ok' — печать
  // на имени и галочка, 'broken' — имя переписано, печать разорвана, крестик; expired — время на часах, until зачёркнут, крестик;
  // check 'passport' — паспорт с галочкой охраны. items — [[имя, роль]] 2–4 бейджа в ряд; mark — роль: эти бейджи в рамке
  // и на фирменном шнурке
  badge: (o) => { const ok = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="22" fill="#2fa77d"/><path d="M' + (x - 10) + ' ' + y + ' L' + (x - 2) + ' ' + (y + 8) + ' L' + (x + 11) + ' ' + (y - 8) + '" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
    const no = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="22" fill="' + REDC + '"/><path d="M' + (x - 8) + ' ' + (y - 8) + ' L' + (x + 8) + ' ' + (y + 8) + ' M' + (x + 8) + ' ' + (y - 8) + ' L' + (x - 8) + ' ' + (y + 8) + '" stroke="#fff" stroke-width="5" stroke-linecap="round"/>';
    const face = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#ece8f6"/><circle cx="' + x + '" cy="' + (y - r * 0.22) + '" r="' + (r * 0.36) + '" fill="#8a6fd8"/><path d="M' + (x - r * 0.62) + ' ' + (y + r * 0.72) + ' Q' + x + ' ' + (y + r * 0.05) + ' ' + (x + r * 0.62) + ' ' + (y + r * 0.72) + ' Z" fill="#8a6fd8"/>';
    const cord = (x, top, y, brand) => '<path d="M' + (x - 34) + ' ' + top + ' L' + (x - 5) + ' ' + y + ' M' + (x + 34) + ' ' + top + ' L' + (x + 5) + ' ' + y + '" ' + (brand ? 'style="stroke:var(--ml-brand)"' : 'stroke="#9a96ad"') + ' stroke-width="6" stroke-linecap="round"/><rect x="' + (x - 11) + '" y="' + (y - 4) + '" width="22" height="16" rx="4" fill="#7d8698"/>';
    const open = '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">';
    if (o.check === 'passport') return open
      + '<rect x="137" y="37" width="126" height="176" rx="12" style="fill:' + SHADOW + '"/><rect x="130" y="30" width="126" height="176" rx="12" fill="#8a3b4a"/>'
      + '<circle cx="193" cy="98" r="26" fill="none" stroke="#f2b84b" stroke-width="5"/><circle cx="193" cy="98" r="9" fill="#f2b84b"/>' + svgT(193, 166, 'ПАСПОРТ', { size: 17, w: 800, anchor: 'middle', fill: '#f2b84b' })
      + ok(296, 118) + '</svg>';
    if (o.items) { const n = o.items.length, w = n >= 4 ? 84 : 100, gap = n >= 4 ? 14 : 22, x0 = (400 - n * w - (n - 1) * gap) / 2;
      return open + o.items.map(([name, role], i) => { const x = x0 + i * (w + gap), cx = x + w / 2, on = o.mark != null && role === o.mark;
        return cord(cx, 0, 62, on) + '<rect x="' + (x + 6) + '" y="76" width="' + w + '" height="150" rx="12" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="70" width="' + w + '" height="150" rx="12" fill="' + PAPER + '"'
          + (on ? ' style="stroke:var(--ml-brand)" stroke-width="5"' : ' stroke="#d9d3c4" stroke-width="2"') + '/>'
          + face(cx, 110, 20) + svgT(cx, 156, name, { size: 13, w: 600, anchor: 'middle', fill: '#7d8698' }) + svgT(cx, 192, role, { size: 19, w: 800, anchor: 'middle' }); }).join('') + '</svg>'; }
    const broken = o.seal === 'broken', bad = broken || o.expired;
    return open + cord(200, 0, 46, false)
      + '<rect x="137" y="61" width="140" height="190" rx="14" style="fill:' + SHADOW + '"/><rect x="130" y="54" width="140" height="190" rx="14" fill="' + PAPER + '"/>'
      + '<rect x="130" y="54" width="140" height="34" rx="14" fill="#3a3550"/><rect x="130" y="74" width="140" height="14" fill="#3a3550"/>' + svgT(200, 78, o.title || 'ПРОПУСК', { size: 15, w: 800, anchor: 'middle', fill: '#fff' })
      + face(200, 124, 26) + svgT(200, 186, o.name || '', { size: 24, w: 800, anchor: 'middle', fill: broken ? '#3d8fc4' : INKC })
      + (o.until ? svgT(200, 222, o.until, { size: 16, w: 700, anchor: 'middle', fill: '#7d8698' }) + (o.expired ? '<path d="M152 216 L248 216" stroke="' + REDC + '" stroke-width="4" stroke-linecap="round"/>' : '') : '')
      + (o.seal ? '<g style="stroke:var(--ml-brand)" fill="none" opacity=".85">' + (broken
        ? '<g transform="translate(-10 9)"><path d="M252 152 A24 24 0 0 0 252 200" stroke-width="4"/><path d="M252 161 A15 15 0 0 0 252 191" stroke-width="2.5"/></g>'
        + '<g transform="translate(10 -9)"><path d="M252 152 A24 24 0 0 1 252 200" stroke-width="4"/><path d="M252 161 A15 15 0 0 1 252 191" stroke-width="2.5"/></g>'
        : '<circle cx="252" cy="176" r="24" stroke-width="4"/><circle cx="252" cy="176" r="15" stroke-width="2.5"/>') + '</g>' : '')
      + (o.expired ? '<rect x="292" y="196" width="84" height="38" rx="8" fill="#3a3550"/>' + svgT(334, 222, o.expired, { size: 19, w: 700, anchor: 'middle', mono: true, fill: '#f2b84b' }) : '')
      + (bad ? no(318, 120) : o.seal === 'ok' ? ok(318, 120) : '')
      + '</svg>'; },
  // ростомер у батута (23.12, HTML+ #21 «условие по ширине»): планка со шкалой, жёлтая отметка limit; people — фигурки 'low',
  // 'edge', 'high' (ниже, вровень, выше отметки): пропущенным галочка, остальным знак запрета; без min пускают не выше
  // отметки, min — табличка «от limit», пускают не ниже; mark — номер фигурки (с 0) в фирменной рамке
  height: (o) => { const people = o.people || ['low', 'edge', 'high'], limit = o.limit || '120 см', LY = 118, G = 238, tops = { low: 150, edge: LY, high: 84 }, colors = ['#ef6b6b', '#46c08a', '#f2b84b'];
    const step = 250 / people.length, x0 = 138 + step / 2;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="47" y="' + (o.min ? 63 : 37) + '" width="38" height="' + (o.min ? 182 : 208) + '" rx="6" style="fill:' + SHADOW + '"/><rect x="40" y="' + (o.min ? 56 : 30) + '" width="38" height="' + (o.min ? 182 : 208) + '" rx="6" fill="' + CARDB + '"/>'
      + [...Array(o.min ? 9 : 10)].map((_, i) => '<rect x="40" y="' + (G - 12 - i * 20) + '" width="' + (i % 2 ? 12 : 20) + '" height="4" fill="' + CARDB_D + '"/>').join('')
      + '<line x1="80" y1="' + LY + '" x2="388" y2="' + LY + '" stroke="#f2b84b" stroke-width="4" stroke-dasharray="10 8"/>'
      + '<rect x="28" y="' + (LY - 16) + '" width="84" height="32" rx="8" fill="#f2b84b"/>' + svgT(70, LY + 7, limit, { size: 17, w: 800, anchor: 'middle' })
      + (o.min ? '<rect x="17" y="13" width="114" height="34" rx="8" style="fill:' + SHADOW + '"/><rect x="12" y="8" width="114" height="34" rx="8" fill="' + PAPER + '"/>' + svgT(69, 31, 'от ' + limit, { size: 17, w: 800, anchor: 'middle' }) : '')
      + people.map((p, i) => { const cx = x0 + i * step, t = tops[p] || tops.edge, pass = o.min ? p !== 'low' : p !== 'high', bh = G - t - 62;
        return (o.mark === i ? '<rect x="' + (cx - 32) + '" y="' + (t - 10) + '" width="64" height="' + (G - t + 16) + '" rx="12" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' : '')
          + '<g transform="translate(5 5)" style="fill:' + SHADOW + '"><circle cx="' + cx + '" cy="' + (t + 13) + '" r="13"/><rect x="' + (cx - 17) + '" y="' + (t + 28) + '" width="34" height="' + bh + '" rx="10"/></g>'
          + '<circle cx="' + cx + '" cy="' + (t + 13) + '" r="13" fill="' + CARDB + '"/><rect x="' + (cx - 17) + '" y="' + (t + 28) + '" width="34" height="' + bh + '" rx="10" fill="' + colors[i % 3] + '"/>'
          + '<rect x="' + (cx - 13) + '" y="' + (t + 22 + bh) + '" width="11" height="' + (G - t - 22 - bh) + '" rx="5" fill="#3a3550"/><rect x="' + (cx + 2) + '" y="' + (t + 22 + bh) + '" width="11" height="' + (G - t - 22 - bh) + '" rx="5" fill="#3a3550"/>'
          + (pass ? '<circle cx="' + cx + '" cy="44" r="22" fill="#2fa77d"/><path d="M' + (cx - 10) + ' 44 L' + (cx - 2) + ' 52 L' + (cx + 11) + ' 36" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' : NO_SIGN(cx, 44)); }).join('')
      + '</svg>'; },
  // очередь у кассы кафе (23.12, JavaScript #9 «массив»): people: подписи, у каждого табличка с номером с 0; mark: номер в фирменной рамке; join: новый у хвоста; leave: первый уходит, номера остальных на 1 меньше
  queue: (o) => { const people = o.people || ['Аня', 'Бек', 'Вика'], n = people.length + (o.join ? 1 : 0), dx = Math.min(78, (o.join ? 182 : 226) / Math.max(1, n - 1)), colors = ['#ef6b6b', '#46c08a', '#f2b84b', '#4c9be8', '#8a6fd8'];
    const man = (cx, c, op) => '<g' + (op ? ' opacity="' + op + '"' : '') + '><rect x="' + (cx - 17) + '" y="146" width="46" height="60" rx="16" style="fill:' + SHADOW + '"/><circle cx="' + (cx + 6) + '" cy="125" r="18" style="fill:' + SHADOW + '"/>'
      + '<rect x="' + (cx - 15) + '" y="196" width="12" height="34" rx="5" fill="#3a3550"/><rect x="' + (cx + 3) + '" y="196" width="12" height="34" rx="5" fill="#3a3550"/>'
      + '<rect x="' + (cx - 23) + '" y="140" width="46" height="62" rx="16" fill="' + c + '"/><circle cx="' + cx + '" cy="119" r="18" fill="#f0c39b"/><path d="M' + (cx - 18) + ' 117 a18 18 0 0 1 36 0 q-18 -8 -36 0" fill="#3a3550"/></g>';
    const tag = (cx, t, on) => '<rect x="' + (cx - 15) + '" y="68" width="36" height="32" rx="7" style="fill:' + SHADOW + '"/><rect x="' + (cx - 20) + '" y="62" width="40" height="32" rx="7" fill="' + PAPER + '"'
      + (on ? ' style="stroke:var(--ml-brand)" stroke-width="4"' : ' stroke="#d9d3c4" stroke-width="2"') + '/>' + svgT(cx, 85, String(t), { size: 19, w: 800, anchor: 'middle', mono: true });
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="330" y="98" width="62" height="150" rx="8" style="fill:' + SHADOW + '"/><rect x="322" y="92" width="70" height="150" rx="8" fill="#b98552"/><rect x="322" y="92" width="70" height="14" rx="6" fill="#a8743f"/>'
      + '<rect x="338" y="58" width="42" height="34" rx="5" fill="#3a3550"/><rect x="344" y="64" width="30" height="14" rx="2" fill="#c7e6ff"/>'
      + people.map((name, i) => { const cx = 266 - i * dx, gone = o.leave && i === 0, k = o.leave ? i - 1 : i;
        return gone ? man(cx, colors[0], '.35') + '<path d="M' + (cx + 14) + ' 96 Q' + (cx + 40) + ' 40 ' + (cx + 52) + ' 26" fill="none" stroke="#8a6fd8" stroke-width="4" stroke-dasharray="7 7" stroke-linecap="round"/><polygon points="' + (cx + 44) + ',28 ' + (cx + 58) + ',16 ' + (cx + 58) + ',36" fill="#8a6fd8"/>' + svgT(cx, 250, name, { size: 16, w: 700, anchor: 'middle', fill: '#b9b4c6' })
          : man(cx, colors[i % 5]) + tag(cx, k, o.mark === k) + svgT(cx, 250, name, { size: 16, w: 700, anchor: 'middle' }); }).join('')
      + (o.join ? (() => { const cx = 266 - people.length * dx, k = people.length - (o.leave ? 1 : 0);
        return man(cx, colors[people.length % 5]) + tag(cx, k, o.mark === k) + '<path d="M' + (cx - 66) + ' 172 H' + (cx - 34) + '" stroke="#8a6fd8" stroke-width="4" stroke-dasharray="7 6" stroke-linecap="round"/><polygon points="' + (cx - 34) + ',164 ' + (cx - 24) + ',172 ' + (cx - 34) + ',180" fill="#8a6fd8"/>'; })() : '')
      + '</svg>'; },
  // кухня с двумя кофемашинами (23.12, React #14 «свой хук»): один рецепт на стене на всех, а чашка у каждого своя; names: бариста, nums: наклейки на чашках, mark: чашка в фирменной рамке
  baristas: (o) => { const names = o.names || ['Айбек', 'Нурай'], nums = o.nums || ['12', '13'], cups = ['#ef6b6b', '#46c08a'];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="105" y="15" width="200" height="58" rx="8" style="fill:' + SHADOW + '"/><rect x="100" y="10" width="200" height="58" rx="8" fill="' + PAPER + '"/><circle cx="200" cy="19" r="5" style="fill:var(--ml-brand)"/>'
      + svgT(200, 44, o.title || 'РЕЦЕПТ', { size: 18, w: 800, anchor: 'middle' }) + '<rect x="134" y="53" width="132" height="7" rx="3" fill="#e9e4d8"/>'
      + [104, 296].map((cx, i) => '<path d="M' + (200 + (i ? 50 : -50)) + ' 72 L' + (cx + (i ? -20 : 20)) + ' 90" stroke="#8a6fd8" stroke-width="3" stroke-dasharray="6 6" stroke-linecap="round"/>'
        + '<rect x="' + (cx - 57) + '" y="97" width="128" height="124" rx="12" style="fill:' + SHADOW + '"/><rect x="' + (cx - 64) + '" y="90" width="128" height="124" rx="12" fill="#3a3550"/>'
        + '<rect x="' + (cx - 50) + '" y="100" width="100" height="22" rx="4" fill="#7d8698"/><rect x="' + (cx - 14) + '" y="122" width="28" height="12" rx="3" fill="#7d8698"/><rect x="' + (cx - 50) + '" y="200" width="100" height="8" rx="3" fill="#7d8698"/>'
        + '<path d="M' + (cx + 22) + ' 158 q16 0 16 14 t-16 14" fill="none" stroke="' + cups[i] + '" stroke-width="6"/><rect x="' + (cx - 26) + '" y="146" width="50" height="54" rx="7" fill="' + cups[i] + '"/>'
        + '<rect x="' + (cx - 19) + '" y="160" width="36" height="26" rx="4" fill="' + PAPER + '"/>' + svgT(cx - 1, 179, nums[i] || '', { size: 17, w: 800, anchor: 'middle', mono: true })
        + (o.mark === i ? '<rect x="' + (cx - 35) + '" y="137" width="80" height="72" rx="10" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' : '')
        + svgT(cx, 244, names[i] || '', { size: 18, w: 700, anchor: 'middle' })).join('')
      + '</svg>'; },
  // двери с замком на карту (23.12, Nest #13 «права», #15, #16): items: таблички над дверями, open: открытые (с 0): лампа зелёная и свет, card и tag: карта у считывателя (не открыла: знак «нельзя»), gate: турникет с табло text
  doors: (o) => { const items = o.items || ['101', '102', '103'], open = o.open || [], n = items.length, sw = 380 / n, dw = n === 1 ? 120 : Math.min(96, sw - 40), dh = n === 1 ? 168 : 150;
    const lamp = (x, y, on) => '<rect x="' + x + '" y="' + y + '" width="22" height="40" rx="5" fill="#3a3550"/><circle cx="' + (x + 11) + '" cy="' + (y + 11) + '" r="7" fill="' + (on ? '#2fa77d' : REDC) + '"/><rect x="' + (x + 5) + '" y="' + (y + 23) + '" width="12" height="10" rx="2" fill="#7d8698"/>';
    const pass = (x, y) => { const w = Math.max(70, String(o.tag || '').length * 9 + 22);
      return '<g transform="rotate(-10 ' + (x + w) + ' ' + y + ')"><rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="' + w + '" height="44" rx="6" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="44" rx="6" fill="' + PAPER + '"/>'
        + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="12" rx="5" style="fill:var(--ml-brand)"/>' + svgT(x + w / 2, y + 34, o.tag || '', { size: 14, w: 800, anchor: 'middle' }) + '</g>'; };
    const passW = Math.max(70, String(o.tag || '').length * 9 + 22);
    if (o.gate) { const on = open.includes(0), sign = items[0] || '';
      return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
        + '<rect x="97" y="21" width="210" height="50" rx="8" style="fill:' + SHADOW + '"/><rect x="92" y="16" width="210" height="50" rx="8" fill="#2b2742"/>' + svgT(197, 50, o.text || '', { size: 22, w: 800, anchor: 'middle', fill: on ? '#46c08a' : '#ff7a7a' })
        + (sign ? '<rect x="321" y="95" width="68" height="34" rx="6" style="fill:' + SHADOW + '"/><rect x="316" y="90" width="68" height="34" rx="6" fill="' + PAPER + '"/>' + svgT(350, 113, sign, { size: 16, w: 800, anchor: 'middle' }) : '')
        + '<rect x="0" y="226" width="400" height="34" fill="#e9e4d8"/>'
        + [118, 248].map((x) => '<rect x="' + (x + 6) + '" y="104" width="34" height="126" rx="6" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="98" width="34" height="128" rx="6" fill="#7d8698"/>').join('')
        + lamp(124, 108, on)
        + (on ? '<rect x="152" y="136" width="14" height="88" rx="6" fill="#f2b84b"/>' : '<rect x="152" y="150" width="96" height="14" rx="6" fill="#f2b84b"/>')
        + (o.card === 0 ? (on ? '' : NO_SIGN(200, 196)) + pass(136 - passW, 134) : '')
        + '</svg>'; }
    const xs = items.map((_, i) => Math.round(10 + i * sw + (sw - dw - 28) / 2)), y = 222 - dh;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="0" y="222" width="400" height="38" fill="#e9e4d8"/>'
      + items.map((t, i) => { const x = xs[i], on = open.includes(i), pw = String(t).length * 10 + 20, px = Math.min(Math.max(x + dw / 2 - pw / 2, 4), 396 - pw);
        return '<rect x="' + (px + 4) + '" y="' + (y - 44) + '" width="' + pw + '" height="32" rx="6" style="fill:' + SHADOW + '"/><rect x="' + px + '" y="' + (y - 48) + '" width="' + pw + '" height="32" rx="6" fill="' + PAPER + '"/>' + svgT(px + pw / 2, y - 26, t, { size: 16, w: 800, anchor: 'middle' })
          + '<rect x="' + (x - 6) + '" y="' + (y - 6) + '" width="' + (dw + 12) + '" height="' + (dh + 6) + '" rx="6" fill="#3a3550"/>'
          + (on ? '<rect x="' + x + '" y="' + y + '" width="' + dw + '" height="' + dh + '" fill="#ffe6a3"/><polygon points="' + x + ',222 ' + (x + dw) + ',222 ' + (x + dw + 26) + ',258 ' + (x - 10) + ',258" fill="#ffe6a3" fill-opacity=".7"/>'
            + '<polygon points="' + x + ',' + y + ' ' + (x + dw * 0.6) + ',' + (y + 10) + ' ' + (x + dw * 0.6) + ',' + (y + dh - 6) + ' ' + x + ',' + (y + dh) + '" fill="#b98552"/>'
            : '<rect x="' + x + '" y="' + y + '" width="' + dw + '" height="' + dh + '" fill="#b98552"/><rect x="' + (x + 10) + '" y="' + (y + 12) + '" width="' + (dw - 20) + '" height="' + (dh * 0.38) + '" rx="3" fill="#a8743f"/><circle cx="' + (x + dw - 12) + '" cy="' + (y + dh * 0.55) + '" r="5" fill="#f2b84b"/>')
          + lamp(x + dw + 10, y + dh * 0.4, on); }).join('')
      + (o.card != null && items[o.card] != null ? (open.includes(o.card) ? '' : NO_SIGN(xs[o.card] + dw / 2, y + 12 + dh * 0.19)) + pass(xs[o.card] + dw + 30 - passW, y + dh * 0.4 + 36) : '')
      + '</svg>'; },
  // кинолента (23.12, HTML&CSS #22 «анимация»): frames: сколько кадров, keys: главные кадры в фирменной рамке, fill: промежуточные кадры дорисованы, move 'up' или 'fade', play и tip: кнопка ▶ и плашка
  film: (o) => { const n = Math.min(6, Math.max(4, o.frames || 5)), keys = o.keys || [0, n - 1], gap = 10, w = (352 - gap * (n - 1)) / n, y0 = 52;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="21" y="' + (y0 + 7) + '" width="372" height="140" rx="8" style="fill:' + SHADOW + '"/><rect x="14" y="' + y0 + '" width="372" height="140" rx="8" fill="#2b2742"/>'
      + [...Array(17)].map((_, k) => '<rect x="' + (24 + k * 21.6) + '" y="' + (y0 + 8) + '" width="12" height="10" rx="2" fill="#e9e4d8"/><rect x="' + (24 + k * 21.6) + '" y="' + (y0 + 122) + '" width="12" height="10" rx="2" fill="#e9e4d8"/>').join('')
      + [...Array(n)].map((_, i) => { const x = 24 + i * (w + gap), y = y0 + 26, h = 88, key = keys.includes(i), t = i / (n - 1), show = key || o.fill;
        const cy = o.move === 'fade' ? y + h / 2 : y + h - 18 - t * (h - 36), op = o.move === 'fade' ? 1 - t * 0.85 : 1;
        return (key || o.fill ? '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="#c7e6ff"' + (key ? '' : ' fill-opacity=".6"') + '/>'
            : '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + (w - 4) + '" height="' + (h - 4) + '" rx="4" fill="none" stroke="#7d8698" stroke-width="2.5" stroke-dasharray="6 5"/>')
          + (show ? '<circle cx="' + (x + w / 2) + '" cy="' + cy + '" r="14" style="fill:var(--ml-brand)" opacity="' + (key ? op : op * 0.45) + '"/>' : '')
          + (key ? '<rect x="' + (x - 3) + '" y="' + (y - 3) + '" width="' + (w + 6) + '" height="' + (h + 6) + '" rx="6" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' : ''); }).join('')
      + (o.play ? (() => { const tw = String(o.tip || '').length * 9.4 + 28, x = 200 - (52 + tw) / 2;
        return '<circle cx="' + (x + 24) + '" cy="224" r="22" style="fill:var(--ml-brand)"/><polygon points="' + (x + 17) + ',212 ' + (x + 35) + ',224 ' + (x + 17) + ',236" fill="#fff"/>'
          + (o.tip ? '<rect x="' + (x + 61) + '" y="209" width="' + tw + '" height="36" rx="8" style="fill:' + SHADOW + '"/><rect x="' + (x + 56) + '" y="204" width="' + tw + '" height="36" rx="8" fill="' + PAPER + '"/>' + svgT(x + 56 + tw / 2, 228, o.tip, { size: 16, w: 700, anchor: 'middle' }) : ''); })() : '')
      + '</svg>'; },
  // лист проверки на планшете (23.12, JavaScript #4 «условия», HTML&CSS+ #25 «лендинг по плану»): rows [подпись, true|false] с галочкой или крестиком, result итог под чертой, mark строка (с 1) в рамке
  checklist: (o) => { const rows = o.rows || [['Есть 18', true], ['Билет', false]], res = o.result, bottom = res ? 190 : 232, step = Math.min(46, (bottom - 76) / rows.length);
    const sign = (cx, cy, ok, r, on) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (on ? PAPER : ok ? '#2fa77d' : REDC) + '"/><path d="' + (ok
      ? 'M' + (cx - r * 0.45) + ' ' + cy + ' L' + (cx - r * 0.12) + ' ' + (cy + r * 0.38) + ' L' + (cx + r * 0.48) + ' ' + (cy - r * 0.36)
      : 'M' + (cx - r * 0.38) + ' ' + (cy - r * 0.38) + ' L' + (cx + r * 0.38) + ' ' + (cy + r * 0.38) + ' M' + (cx + r * 0.38) + ' ' + (cy - r * 0.38) + ' L' + (cx - r * 0.38) + ' ' + (cy + r * 0.38))
      + '" fill="none" stroke="' + (on ? (ok ? '#2fa77d' : REDC) : PAPER) + '" stroke-width="' + r * 0.3 + '" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="47" y="23" width="320" height="232" rx="14" style="fill:' + SHADOW + '"/><rect x="40" y="16" width="320" height="232" rx="14" fill="#b98552"/>'
      + '<rect x="54" y="36" width="292" height="202" rx="6" fill="' + PAPER + '"/><rect x="168" y="8" width="64" height="22" rx="6" fill="#7d8698"/>'
      + svgT(200, 64, o.title || 'ПРОВЕРКА', { size: 18, w: 800, anchor: 'middle' })
      + rows.map(([name, ok], i) => { const cy = 76 + step * (i + 0.5);
        return (o.mark === i + 1 ? '<rect x="62" y="' + (cy - step / 2 + 1) + '" width="276" height="' + (step - 2) + '" rx="8" fill="none" style="stroke:var(--ml-brand)" stroke-width="3"/>' : '')
          + svgT(74, cy + 5, name, { size: 18, w: 700 }) + (ok ? '' : wavy(74, 74 + String(name).length * 10.5, cy + 13)) + sign(318, cy, ok, Math.min(13, step * 0.4)); }).join('')
      + (res ? '<path d="M66 ' + (bottom + 4) + ' H334" stroke="' + INKC + '" stroke-width="3" stroke-linecap="round"/><rect x="66" y="' + (bottom + 12) + '" width="268" height="34" rx="8" fill="' + (res[1] ? '#2fa77d' : REDC) + '"/>'
        + svgT(80, bottom + 35, res[0], { size: 18, w: 800, fill: '#ffffff' }) + sign(318, bottom + 29, res[1], 11, true) : '')
      + '</svg>'; },
  // беговая дорожка (23.12, JavaScript #10 «циклы»): бегун на дорожке и табличка «КРУГ done из total»; total по умолчанию 6, title над табличкой
  track: (o) => { const total = o.total || 6, done = o.done || 0, limb = (d) => '<path d="' + d + '" fill="none" stroke="#3a3550" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="21" y="75" width="236" height="176" rx="88" style="fill:' + SHADOW + '"/><rect x="14" y="68" width="236" height="176" rx="88" fill="#c9694a"/>'
      + '<rect x="35" y="89" width="194" height="134" rx="67" fill="none" stroke="' + PAPER + '" stroke-opacity=".55" stroke-width="2.5" stroke-dasharray="10 8"/>'
      + '<rect x="56" y="110" width="152" height="92" rx="46" fill="#46c08a"/><rect x="129" y="202" width="7" height="42" fill="' + PAPER + '"/>'
      + '<path d="M132 198 V150" stroke="#3a3550" stroke-width="4" stroke-linecap="round"/><polygon points="134,150 166,160 134,171" fill="#f2b84b"/>'
      + limb('M106 62 L120 74 L114 94 M106 62 L90 74 L76 70') + limb('M116 30 L128 42 L140 34 M116 30 L102 38 L96 50')
      + '<path d="M117 28 L106 62" stroke="#4c9be8" stroke-width="15" stroke-linecap="round"/><circle cx="123" cy="13" r="10" fill="#3a3550"/>'
      + (o.title ? svgT(328, 46, o.title, { size: 18, w: 800, anchor: 'middle' }) : '')
      + '<rect x="279" y="65" width="112" height="152" rx="12" style="fill:' + SHADOW + '"/><rect x="272" y="58" width="112" height="152" rx="12" fill="' + PAPER + '"/>'
      + svgT(328, 90, 'КРУГ', { size: 18, w: 800, anchor: 'middle', fill: '#8a6a3c' })
      + svgT(328, 156, String(done), { size: 64, w: 800, anchor: 'middle' }).replace(/fill="[^"]*"/, 'style="fill:var(--ml-brand)"')
      + svgT(328, 194, 'из ' + total, { size: 22, w: 700, anchor: 'middle' })
      + '</svg>'; },
  // кладовая кухни (23.12, Node.js #1 «что такое Node.js»): стеллаж в две полки, банки и мешки с этикетками items (до 4), mark — этикетка (с 0) фирменным цветом
  pantry: (o) => { const items = (o.items || ['Молоко', 'Зёрна', 'Сахар']).slice(0, 4), up = Math.ceil(items.length / 2), JAM = ['#f4f1e6', '#c98a4b', '#ffffff', '#e8c98f'];
    const sack = (cx, b) => 'M' + (cx - 38) + ' ' + b + ' Q' + (cx - 48) + ' ' + (b - 50) + ' ' + (cx - 18) + ' ' + (b - 74) + ' L' + (cx - 26) + ' ' + (b - 92) + ' L' + (cx + 26) + ' ' + (b - 92) + ' L' + (cx + 18) + ' ' + (b - 74) + ' Q' + (cx + 48) + ' ' + (b - 50) + ' ' + (cx + 38) + ' ' + b + ' Z';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="27" y="23" width="270" height="228" rx="4" style="fill:' + SHADOW + '"/><rect x="20" y="16" width="270" height="228" rx="4" fill="#b98552"/><rect x="32" y="26" width="246" height="208" fill="#efe2c8"/>'
      + '<rect x="20" y="118" width="270" height="12" fill="#a8743f"/>'
      + items.map((t, i) => { const top = i < up, cx = 94 + (top ? i : i - up) * 122, b = top ? 118 : 234, w = Math.max(64, String(t).length * 10 + 20), on = o.mark === i;
        return (i % 2 ? '<path d="' + sack(cx, b) + '" transform="translate(5 0)" style="fill:' + SHADOW + '"/><path d="' + sack(cx, b) + '" fill="#d8b07a"/><rect x="' + (cx - 18) + '" y="' + (b - 80) + '" width="36" height="9" rx="4" fill="#a8743f"/>'
          : '<rect x="' + (cx - 31) + '" y="' + (b - 84) + '" width="72" height="84" rx="12" style="fill:' + SHADOW + '"/><rect x="' + (cx - 36) + '" y="' + (b - 84) + '" width="72" height="84" rx="12" fill="#d3e8ea"/>'
            + '<rect x="' + (cx - 30) + '" y="' + (b - 58) + '" width="60" height="52" rx="8" fill="' + JAM[i] + '"/><rect x="' + (cx - 28) + '" y="' + (b - 96) + '" width="56" height="15" rx="4" fill="#7d8698"/>')
          + '<rect x="' + (cx - w / 2) + '" y="' + (b - 48) + '" width="' + w + '" height="28" rx="4" ' + (on ? 'style="fill:var(--ml-brand)"' : 'fill="' + PAPER + '"') + '/>'
          + svgT(cx, b - 28, String(t), { size: 16, w: 800, anchor: 'middle', fill: on ? '#ffffff' : INKC }); }).join('')
      + '<rect x="309" y="21" width="84" height="230" rx="4" style="fill:' + SHADOW + '"/><rect x="302" y="14" width="84" height="230" rx="4" fill="#b98552"/><rect x="310" y="24" width="68" height="220" fill="#f8dd94"/>'
      + '<polygon points="378,24 340,36 340,236 378,244" fill="#a8743f"/><circle cx="348" cy="138" r="5" fill="#f2b84b"/>'
      + '</svg>'; },
  // электрощиток (23.12, React #14 «Error Boundary»): автоматы с подписями rooms и комнаты с лампами; off — выбитый автомат (с 1): рычаг вниз, его комната тёмная; all — тёмные все
  fuses: (o) => { const rooms = (o.rooms || ['Кухня', 'Спальня', 'Зал']).slice(0, 4), h = 196 / rooms.length;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="21" y="23" width="152" height="226" rx="10" style="fill:' + SHADOW + '"/><rect x="14" y="16" width="152" height="226" rx="10" fill="#a9aebb"/><rect x="24" y="26" width="132" height="206" rx="6" fill="#e9eaee"/>'
      + rooms.map((name, i) => { const cy = 30 + h * (i + 0.5), bh = Math.min(44, h * 0.74), down = o.off === i + 1 || (o.all && !o.off), dark = o.all || o.off === i + 1, sh = Math.min(46, h * 0.8);
        return '<rect x="32" y="' + (cy - bh / 2) + '" width="28" height="' + bh + '" rx="4" fill="#3a3550"/><rect x="38" y="' + (down ? cy + bh / 2 - 17 : cy - bh / 2 + 3) + '" width="16" height="14" rx="3" fill="' + (down ? REDC : PAPER) + '"/>'
          + svgT(68, cy + 6, name, { size: 17, w: 700 }) + '<path d="M166 ' + cy + ' H190" stroke="#7d8698" stroke-width="4"/>'
          + '<rect x="195" y="' + (cy - sh / 2 + 5) + '" width="190" height="' + sh + '" rx="8" style="fill:' + SHADOW + '"/><rect x="190" y="' + (cy - sh / 2) + '" width="190" height="' + sh + '" rx="8" fill="' + (dark ? '#3a3550' : '#f8dd94') + '"/>'
          + (dark ? '' : '<circle cx="285" cy="' + (cy + 4) + '" r="' + sh * 0.42 + '" fill="#fff6d6"/>')
          + '<path d="M285 ' + (cy - sh / 2) + ' V' + (cy - 6) + '" stroke="' + (dark ? '#7d8698' : '#3a3550') + '" stroke-width="2.5"/><polygon points="' + (285 - 13) + ',' + (cy + 2) + ' ' + (285 - 6) + ',' + (cy - 8) + ' ' + (285 + 6) + ',' + (cy - 8) + ' ' + (285 + 13) + ',' + (cy + 2) + '" fill="' + (dark ? '#5a5470' : '#b98552') + '"/>'
          + '<circle cx="285" cy="' + (cy + 4) + '" r="5" fill="' + (dark ? '#7d8698' : '#f2b84b') + '"/>'; }).join('')
      + '</svg>'; },
  // открытая книга с оглавлением (23.12, HTML #3 «заголовки»): rows [уровень 1–3, текст, номер]: отступ по уровню, номер справа через отточие; bad — строка (с 1), под номером волна
  book: (o) => { const rows = o.rows || [[1, 'Завтраки', '1'], [2, 'Сырники', '1.1'], [1, 'Напитки', '2']], step = Math.min(38, 148 / rows.length);
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="31" y="25" width="352" height="228" rx="12" style="fill:' + SHADOW + '"/><rect x="24" y="18" width="352" height="228" rx="12" fill="#3a3550"/><rect x="24" y="18" width="30" height="228" rx="8" style="fill:var(--ml-brand)"/>'
      + '<rect x="54" y="28" width="312" height="212" rx="4" fill="#ece6d8"/><rect x="54" y="28" width="308" height="206" rx="4" fill="' + PAPER + '"/>'
      + svgT(208, 64, o.title || 'ОГЛАВЛЕНИЕ', { size: 18, w: 800, anchor: 'middle', fill: '#8a6a3c' })
      + rows.map(([lvl, text, num], i) => { const cy = 80 + step * (i + 0.5), x = 74 + (lvl - 1) * 26, nw = String(num).length * 10.2, tx = x + String(text).length * (lvl === 1 ? 11 : 10.3);
        return svgT(x, cy + 6, text, { size: 18, w: lvl === 1 ? 800 : 600 }) + svgT(346, cy + 6, num, { size: 17, w: 700, mono: true, anchor: 'end' })
          + (346 - nw - 8 > tx + 8 ? '<path d="M' + (tx + 8) + ' ' + (cy + 5) + ' H' + (346 - nw - 8) + '" stroke="#b8ad98" stroke-width="3" stroke-dasharray="0 7" stroke-linecap="round"/>' : '')
          + (o.bad === i + 1 ? wavy(346 - nw, 346, cy + 14) : ''); }).join('')
      + '</svg>'; },
  // папка с копиями файлов (23.12, Git #1 «коммит»): картонная папка, в ней листы с подписями items (3–4), ask — над ними большой знак вопроса
  files: (o) => { const items = (o.items || ['сайт.html', 'финал.html', 'финал_2.html']).slice(0, 4), step = items.length > 3 ? 30 : 38;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">' + '<g transform="translate(' + (o.ask ? 0 : 38) + ' 0)">'
      + '<rect x="41" y="79" width="270" height="168" rx="10" style="fill:' + SHADOW + '"/><rect x="34" y="58" width="92" height="30" rx="8" fill="' + CARDB_D + '"/><rect x="34" y="72" width="270" height="168" rx="10" fill="' + CARDB_D + '"/>'
      + items.map((t, i) => { const y = 40 + i * step, x = 56, w = 226;
        return '<polygon points="' + (x + 5) + ',' + (y + 5) + ' ' + (x + w - 17) + ',' + (y + 5) + ' ' + (x + w + 5) + ',' + (y + 27) + ' ' + (x + w + 5) + ',236 ' + (x + 5) + ',236" style="fill:' + SHADOW + '"/>'
          + '<polygon points="' + x + ',' + y + ' ' + (x + w - 22) + ',' + y + ' ' + (x + w) + ',' + (y + 22) + ' ' + (x + w) + ',236 ' + x + ',236" fill="' + PAPER + '"/>'
          + '<polygon points="' + (x + w - 22) + ',' + y + ' ' + (x + w - 22) + ',' + (y + 22) + ' ' + (x + w) + ',' + (y + 22) + '" fill="#e2dccd"/>'
          + svgT(x + 16, y + 23, String(t), { size: 17, w: 700, mono: true }); }).join('')
      + '<polygon points="29,181 319,181 311,251 37,251" style="fill:' + SHADOW + '"/><polygon points="22,174 314,174 306,246 30,246" fill="' + CARDB + '"/><polygon points="22,174 314,174 313,182 23,182" fill="' + CARDB_T + '"/>'
      + '</g>'
      + (o.ask ? svgT(357, 145, '?', { size: 120, w: 800, anchor: 'middle', fill: SHADOW }).replace(/fill="[^"]*"/, 'style="fill:' + SHADOW + '" transform="translate(5 5)"')
        + svgT(357, 145, '?', { size: 120, w: 800, anchor: 'middle' }).replace(/fill="[^"]*"/, 'style="fill:var(--ml-brand)"') : '')
      + '</svg>'; },
  // конфеты по коробкам (23.12, JavaScript #3 «остаток от деления»): total конфет раскладывают по per; полные коробки открыты,
  // остаток total % per лежит справа в рамке; extra — рядом пустая пунктирная коробка для остатка (Math.ceil); title сверху
  candies: (o) => { const total = o.total ?? 17, per = Math.max(1, o.per || 5), nb = Math.floor(total / per), rest = total % per;
    const k = Math.max(1, nb + (rest ? 1 : 0) + (o.extra ? 1 : 0)), gap = 14, W = Math.min(112, (380 - gap * (k - 1)) / k), x0 = (400 - k * W - (k - 1) * gap) / 2;
    let fit = { r: 0 }; for (let c = 1; c <= per; c++) { const rows = Math.ceil(per / c), r = Math.min(16, (W - 20) / (c * 2.5), 140 / (rows * 2.5)); if (r > fit.r) fit = { r, c, rows }; }
    const { r, c, rows } = fit, H = rows * r * 2.5 + 22, y0 = 50 + (170 - H) / 2, xs = (i) => x0 + i * (W + gap);
    const dots = (x, m, sh) => [...Array(m)].map((_, i) => { const cx = x + (W - c * r * 2.5) / 2 + r * 1.25 + (i % c) * r * 2.5, cy = y0 + 11 + r * 1.25 + Math.floor(i / c) * r * 2.5;
      return '<circle cx="' + (cx + 2.5) + '" cy="' + (cy + 2.5) + '" r="' + r + '" fill="' + sh + '"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" style="fill:var(--ml-brand)"/>'; }).join('');
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (o.title ? svgT(200, 32, o.title, { size: 20, w: 800, anchor: 'middle' }) : '')
      + [...Array(nb)].map((_, i) => '<rect x="' + (xs(i) + 6) + '" y="' + (y0 + 6) + '" width="' + W + '" height="' + H + '" rx="8" style="fill:' + SHADOW + '"/><rect x="' + xs(i) + '" y="' + y0 + '" width="' + W + '" height="' + H + '" rx="8" fill="' + CARDB + '"/>'
        + '<rect x="' + (xs(i) + 7) + '" y="' + (y0 + 7) + '" width="' + (W - 14) + '" height="' + (H - 14) + '" rx="4" fill="' + CARDB_D + '"/>' + dots(xs(i), per, '#a87a45')).join('')
      + (rest ? '<rect x="' + xs(nb) + '" y="' + y0 + '" width="' + W + '" height="' + H + '" rx="10" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' + dots(xs(nb), rest, SHADOW)
        + svgT(xs(nb) + W / 2, y0 + H + 28, 'остаток', { size: 17, w: 800, anchor: 'middle' }) : '')
      + (o.extra ? '<rect x="' + xs(k - 1) + '" y="' + y0 + '" width="' + W + '" height="' + H + '" rx="8" fill="none" stroke="' + CARDB_D + '" stroke-width="4" stroke-dasharray="9 7"/>' : '')
      + '</svg>'; },
  // кошелёк и самсы (23.12, JavaScript #10 «цикл while»): в открытом кошельке money, на бумажке items самс с биркой price;
  // money < price — последней купюры нет (пунктир перечёркнут), метка «не хватает»
  wallet: (o) => { const money = o.money ?? 100, price = o.price ?? 150, n = Math.min(6, Math.max(1, o.items || 2)), short = money < price;
    const row = (i) => (i < 3 ? [i, 0, Math.min(n, 3)] : i < 5 ? [i - 3, 1, Math.min(n - 3, 2)] : [0, 2, 1]);
    const samsa = (i) => { const [j, lv, m] = row(i), cx = 296 + (j - (m - 1) / 2) * 46, by = 196 - lv * 34;
      return '<polygon points="' + (cx - 23 + 4) + ',' + (by + 4) + ' ' + (cx + 23 + 4) + ',' + (by + 4) + ' ' + (cx + 4) + ',' + (by - 36 + 4) + '" fill="#c98f3c" stroke="#c98f3c" stroke-width="8" stroke-linejoin="round"/>'
        + '<polygon points="' + (cx - 23) + ',' + by + ' ' + (cx + 23) + ',' + by + ' ' + cx + ',' + (by - 36) + '" fill="#ecb65e" stroke="#ecb65e" stroke-width="8" stroke-linejoin="round"/>'; };
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="33" y="83" width="160" height="136" rx="16" style="fill:' + SHADOW + '"/><rect x="26" y="76" width="160" height="136" rx="16" fill="#7a4a2e"/>'
      + (short ? '<g transform="rotate(14 170 90)"><rect x="112" y="40" width="96" height="62" rx="6" fill="' + PAPER + '" stroke="' + REDC + '" stroke-width="4" stroke-dasharray="8 6"/><path d="M146 52 L196 90 M196 52 L146 90" stroke="' + REDC + '" stroke-width="5" stroke-linecap="round"/></g>' : '')
      + '<rect x="46" y="42" width="120" height="78" rx="6" fill="#7fbf8c"/><rect x="40" y="36" width="120" height="78" rx="6" fill="#b5e0b9"/><circle cx="100" cy="66" r="15" fill="#7fbf8c"/>'
      + svgT(100, 102, String(money), { size: 22, w: 800, anchor: 'middle', mono: true })
      + '<rect x="26" y="120" width="160" height="92" rx="16" fill="#a86b45"/><rect x="26" y="120" width="160" height="12" fill="#8f5a38"/><circle cx="106" cy="168" r="9" fill="#e2b27a"/>'
      + (short ? '<rect x="40" y="224" width="132" height="30" rx="15" fill="' + REDC + '"/>' + svgT(106, 245, 'не хватает', { size: 16, w: 800, anchor: 'middle', fill: '#fff' }) : '')
      + '<rect x="221" y="203" width="160" height="22" rx="8" style="fill:' + SHADOW + '"/><rect x="214" y="196" width="160" height="22" rx="8" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>'
      + [...Array(n)].map((_, i) => samsa(i)).join('')
      + '<g transform="rotate(8 330 60)"><rect x="295" y="37" width="84" height="50" rx="8" style="fill:' + SHADOW + '"/><rect x="290" y="32" width="84" height="50" rx="8" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/><circle cx="302" cy="57" r="5" fill="#e9e4d8"/>'
      + svgT(338, 64, String(price), { size: 24, w: 800, anchor: 'middle' }) + svgT(338, 78, 'сом', { size: 12, w: 600, anchor: 'middle', fill: '#8a6fd8' }) + '</g>'
      + '</svg>'; },
  // окно браузера (23.12, HTML&CSS #2 «head и body», #4 «смысловая разметка», HTML&CSS+ #19 «сетка страницы», React #7 «адреса»):
  // вкладка tab, адресная строка url (reload — значок перезагрузки). Внутри одно из: page [заголовок, строка]; nav + rows —
  // шапка сайта с пунктами (on — подсвеченный) и строки [[название, цена]]; areas — строки как в grid-template-areas
  // (как у floor), у каждой области бумажный ярлык, '?' — пустой ярлык с вопросом (div), put [область, надпись].
  // mark — 'tab', 'page' или имя области: рамка фирменного цвета; tip — плашка внизу, как у editor
  browser: (o) => { const tip = o.tip, bot = tip ? 194 : 236, BR = ' style="stroke:var(--ml-brand)" stroke-width="5"';
    const tab = o.tab || '', tw = tab ? Math.min(250, tab.length * 10.5 + 34) : 110, ux = o.reload ? 66 : 34;
    let body = '';
    if (o.page) body = svgT(52, 142, o.page[0], { size: 26, w: 800 }) + svgT(52, 178, o.page[1] || '', { size: 20, w: 600 })
      + (tip ? '' : '<rect x="52" y="198" width="220" height="12" rx="6" fill="#e9e4d8"/><rect x="52" y="218" width="150" height="12" rx="6" fill="#e9e4d8"/>');
    else if (o.nav) { let nx = 46;
      body = '<rect x="34" y="102" width="328" height="34" rx="6" fill="#ece8f6"/>' + o.nav.map((t, i) => { const w = String(t).length * 9.6 + 22, x = nx; nx += w + 6;
        return (o.on === i ? '<rect x="' + x + '" y="107" width="' + w + '" height="24" rx="12" style="fill:var(--ml-brand)"/>' : '') + svgT(x + w / 2, 124, t, { size: 15, w: 700, anchor: 'middle', fill: o.on === i ? '#fff' : INKC }); }).join('')
        + (o.rows || []).filter((_, i) => 146 + i * 38 + 30 <= bot).map(([a, b], i) => '<rect x="34" y="' + (146 + i * 38) + '" width="328" height="30" rx="8" fill="#f4f1e6"/>' + svgT(48, 167 + i * 38, a, { size: 17 }) + svgT(348, 167 + i * 38, b, { size: 17, w: 800, anchor: 'end', mono: true })).join(''); }
    else if (o.areas) { let q = 0; const rows = o.areas.map((r) => r.trim().split(/\s+/).map((n) => (n === '?' ? '?' + q++ : n))), cw = 336 / rows[0].length, ch = (bot - 100) / rows.length, box = {};
      rows.forEach((r, y) => r.forEach((n, x) => { const b = box[n] || (box[n] = { x0: x, x1: x, y0: y, y1: y }); b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }));
      const put = o.put && box[o.put[0]] ? o.put : null;
      body = Object.entries(box).map(([n, b]) => { const x = 30 + b.x0 * cw + 4, y = 100 + b.y0 * ch + 3, w = (b.x1 - b.x0 + 1) * cw - 8, h = (b.y1 - b.y0 + 1) * ch - 6, ask = n[0] === '?' && n !== '?';
        const lh = Math.min(30, put && put[0] === n ? (h - 18) / 2 : h - 8), t = ask ? '?' : n, lw = String(t).length * 11 + 30, ly = put && put[0] === n ? y + 6 : y + (h - lh) / 2, lx = x + (w - lw) / 2;
        return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#f4f1e6"' + (o.mark === n ? BR : '') + '/>'
          + (ask ? svgT(x + 8, y + 16, 'div', { size: 13, w: 600, mono: true, fill: '#7d8698' }) : '')
          + '<rect x="' + (lx + 3) + '" y="' + (ly + 3) + '" width="' + lw + '" height="' + lh + '" rx="6" style="fill:' + SHADOW + '"/><rect x="' + lx + '" y="' + ly + '" width="' + lw + '" height="' + lh + '" rx="6" fill="' + PAPER + '"' + (ask ? ' stroke="#b9b2a3" stroke-width="2" stroke-dasharray="5 4"' : '') + '/>'
          + svgT(x + w / 2, ly + lh / 2 + 6, t, { size: ask ? 19 : 16, w: 800, anchor: 'middle' })
          + (put && put[0] === n ? (() => { const pw = String(put[1]).length * 11 + 26, px = x + (w - pw) / 2, py = ly + lh + 6; return '<rect x="' + px + '" y="' + py + '" width="' + pw + '" height="' + lh + '" rx="8" fill="#f2b84b"/>' + svgT(px + pw / 2, py + lh / 2 + 6, put[1], { size: 15, w: 800, anchor: 'middle' }); })() : ''); }).join(''); }
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="27" y="23" width="356" height="226" rx="16" style="fill:' + SHADOW + '"/><rect x="20" y="16" width="356" height="226" rx="16" fill="' + PAPER + '"/>'
      + '<rect x="20" y="16" width="356" height="80" rx="16" fill="#ece8f6"/><rect x="20" y="60" width="356" height="36" fill="#ece8f6"/>'
      + '<circle cx="40" cy="36" r="5" fill="#ef6b6b"/><circle cx="56" cy="36" r="5" fill="#f2b84b"/><circle cx="72" cy="36" r="5" fill="#46c08a"/>'
      + '<rect x="88" y="22" width="' + tw + '" height="34" rx="8" fill="' + PAPER + '"' + (o.mark === 'tab' ? BR : '') + '/>' + (o.mark === 'tab' ? '' : '<rect x="88" y="44" width="' + tw + '" height="14" fill="' + PAPER + '"/>')
      + (tab ? svgT(102, 45, tab, { size: 16, w: 700 }) : '<rect x="102" y="34" width="' + (tw - 28) + '" height="10" rx="5" fill="#e9e4d8"/>')
      + (o.reload ? '<path d="M50 66 A10 10 0 1 0 54 74" fill="none" stroke="#5d5675" stroke-width="3.5" stroke-linecap="round"/><polygon points="46,62 56,64 50,72" fill="#5d5675"/>' : '')
      + '<rect x="' + ux + '" y="62" width="' + (362 - ux) + '" height="26" rx="13" fill="' + PAPER + '"/>'
      + (o.url ? svgT(ux + 14, 81, o.url, { size: 16, w: 600, mono: true }) : '<rect x="' + (ux + 14) + '" y="71" width="120" height="8" rx="4" fill="#e9e4d8"/>')
      + body
      + (o.mark === 'page' ? '<rect x="28" y="98" width="340" height="' + (bot - 96) + '" rx="8" fill="none"' + BR + '/>' : '')
      + (tip ? (() => { const w = Math.round(tip.length * 9.2 + 28); return '<rect x="' + (198 - w / 2) + '" y="202" width="' + w + '" height="32" rx="8" style="fill:var(--ml-brand)"/>' + svgT(198, 224, tip, { size: 16, anchor: 'middle', fill: '#fff' }); })() : '')
      + '</svg>'; },
  // настенный календарь (23.12, HTML&CSS #10 «Grid»): лист с кольцами, полоса title, пн–вс, числа 1..days по cols в ряд;
  // mark — число в рамке фирменного цвета; event [первое число, сколько дней, подпись] — полоса бумаги поверх клеток
  calendar: (o) => { const days = o.days || 14, cols = o.cols || 7, rows = Math.ceil(days / cols), cw = 316 / cols, ch = Math.min(56, 138 / rows), gy = 98 + (138 - rows * ch) / 2;
    const red = (c) => cols === 7 && c >= 5, cell = (d) => [42 + ((d - 1) % cols) * cw, gy + Math.floor((d - 1) / cols) * ch], ev = o.event;
    const strip = ev ? [...Array(Math.min(ev[1], days - ev[0] + 1))].map((_, i) => ev[0] + i).reduce((a, d) => { const r = Math.floor((d - 1) / cols); (a[r] = a[r] || []).push(d); return a; }, {}) : {};
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="37" y="29" width="340" height="222" rx="12" style="fill:' + SHADOW + '"/><rect x="30" y="22" width="340" height="222" rx="12" fill="' + PAPER + '"/>'
      + '<rect x="30" y="22" width="340" height="44" rx="12" fill="#3a3550"/><rect x="30" y="50" width="340" height="16" fill="#3a3550"/>' + svgT(200, 53, o.title || 'ДЕКАБРЬ', { size: 20, w: 800, anchor: 'middle', fill: '#fff' })
      + [120, 280].map((x) => '<rect x="' + (x - 5) + '" y="10" width="10" height="24" rx="5" fill="#7d8698"/>').join('')
      + (cols === 7 ? ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((t, c) => svgT(42 + c * cw + cw / 2, 88, t, { size: 15, w: 700, anchor: 'middle', fill: red(c) ? REDC : '#7d8698' })).join('') : '')
      + [...Array(rows * cols)].map((_, i) => { const d = i + 1, [x, y] = cell(d), on = o.mark === d;
        return '<rect x="' + (x + 3) + '" y="' + (y + 3) + '" width="' + (cw - 6) + '" height="' + (ch - 6) + '" rx="6" fill="' + (d > days ? '#f6f2ea' : '#efe9dd') + '"' + (on ? ' style="stroke:var(--ml-brand)" stroke-width="5"' : '') + '/>'
          + (d > days ? '' : svgT(x + cw / 2, y + ch / 2 + 7, String(d), { size: 19, w: 700, anchor: 'middle', fill: red((d - 1) % cols) ? REDC : INKC })); }).join('')
      + Object.values(strip).map((ds, k, all) => { const [x, y] = cell(ds[0]), w = ds.length * cw - 4;
        return '<rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="' + w + '" height="' + (ch - 4) + '" rx="8" fill="#4a3a9c" fill-opacity=".35"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + w + '" height="' + (ch - 4) + '" rx="8" style="fill:var(--ml-brand)"/>'
          + ds.map((d, i) => svgT(x + i * cw + 8, y + 16, String(d), { size: 11, w: 700, fill: '#ffffffb0' })).join('')
          + (ds.length === Math.max(...all.map((z) => z.length)) && all.findIndex((z) => z.length === ds.length) === k && ev[2] ? svgT(x + 2 + w / 2, y + ch / 2 + 8, ev[2], { size: 17, w: 800, anchor: 'middle', fill: '#fff' }) : ''); }).join('')
      + '</svg>'; },
  // кассовый чек (23.12, JavaScript #3 «порядок действий»): rows — [[что, сумма]], total — итог жирно, mark — строка (с 1) на подложке фирменного цвета
  receipt: (o) => { const rows = o.rows || [['Хлеб', '20'], ['Чай', '60']], x = 90, w = 220, h = 84 + rows.length * 36, y0 = Math.round((252 - h) / 2), yd = y0 + 30 + rows.length * 36;
    const strip = (d, fill) => { let p = 'M' + (x + d) + ' ' + (y0 + d) + ' H' + (x + w + d) + ' V' + (y0 + h + d); for (let i = 1; i <= 22; i++) p += ' L' + (x + w + d - i * 10 + 5) + ' ' + (y0 + h + d + 8) + ' L' + (x + w + d - i * 10) + ' ' + (y0 + h + d); return '<path d="' + p + ' Z" ' + fill + '/>'; };
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + strip(7, 'style="fill:' + SHADOW + '"') + strip(0, 'fill="' + PAPER + '"')
      + rows.map(([a, b], i) => { const y = y0 + 48 + i * 36, on = o.mark === i + 1, ink = on ? '#fff' : INKC;
        return (on ? '<rect x="' + (x + 8) + '" y="' + (y - 25) + '" width="' + (w - 16) + '" height="35" rx="6" style="fill:var(--ml-brand)"/>' : '')
          + svgT(x + 18, y, a, { size: 17, fill: ink }) + svgT(x + w - 18, y, b, { size: 17, w: 700, anchor: 'end', mono: true, fill: ink }); }).join('')
      + '<path d="M' + (x + 16) + ' ' + yd + ' H' + (x + w - 16) + '" stroke="' + INKC + '" stroke-width="2.5" stroke-dasharray="7 6"/>'
      + svgT(x + 18, yd + 34, 'ИТОГО', { size: 18, w: 800 }) + svgT(x + w - 18, yd + 34, o.total || '', { size: 20, w: 800, anchor: 'end', mono: true })
      + '</svg>'; },
  // слова на тетрадном листе (23.12, HTML&CSS #8 «display»): words идут подряд и переносятся; block — слово (с 0) отдельной строкой во всю ширину, box — картонка выше соседей в строке, mark — слово фирменным цветом
  words: (o) => { const ws = o.words || ['Латте', 'с', 'корицей'], X0 = 60, X1 = 352, LY = [96, 162, 228]; let x = X0, line = 0;
    const plates = ws.map((t, i) => { const bw = i === o.block ? X1 - X0 : String(t).length * 11 + 24;
      if (x > X0 && (i === o.block || x + bw > X1)) { line++; x = X0; }
      const y = LY[line] || LY[2], tall = i === o.box, top = y - (tall ? 62 : 40), hh = tall ? 58 : 36, on = i === o.mark;
      const p = '<rect x="' + (x + 4) + '" y="' + (top + 4) + '" width="' + bw + '" height="' + hh + '" rx="6" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="' + top + '" width="' + bw + '" height="' + hh + '" rx="6" '
        + (on ? 'style="fill:var(--ml-brand)"' : 'fill="' + (tall ? CARDB : '#ece8f6') + '"') + '/>' + svgT(x + bw / 2, top + hh / 2 + 7, t, { size: 19, w: 700, anchor: 'middle', fill: on ? '#fff' : INKC });
      x += bw + 10; if (i === o.block) { line++; x = X0; } return p; });
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="35" y="25" width="344" height="226" rx="8" style="fill:' + SHADOW + '"/><rect x="28" y="18" width="344" height="226" rx="8" fill="' + PAPER + '"/>'
      + LY.map((y) => '<path d="M28 ' + (y + 2) + ' H372" stroke="#c7e6ff" stroke-width="2"/>').join('') + '<path d="M48 18 V244" stroke="#f2a0a0" stroke-width="2"/>'
      + plates.join('') + '</svg>'; },
  // журнал учёта (23.12, Nest #8 «база данных», #9 «миграции»): head — графы, rows — записи, mark — строка (с 1) в рамке, markHead — рамка вокруг граф, types — типы под графами; twin — [левый, правый] два журнала, lack — графа (с 1), которой нет у правого, edit — графа левого в рамке
  ledger: (o) => { const head = o.head || ['№', 'Товар', 'Цена'], rows = o.rows || [], types = o.types || [];
    const cols = (x0, W) => { const wt = head.map((h, j) => Math.max(String(h).length, String(types[j] || '').length, ...rows.map((r) => String(r[j] || '').length)) + 2), s = wt.reduce((a, b) => a + b, 0); let x = x0; return wt.map((v) => { const c = [x, v / s * W]; x += c[1]; return c; }); };
    const book = (x, y, w, h, top) => '<rect x="' + (x + 7) + '" y="' + (y + 7) + '" width="' + w + '" height="' + h + '" rx="10" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="' + CARDB + '"/>'
      + '<rect x="' + (x + 8) + '" y="' + (y + top) + '" width="' + (w - 16) + '" height="' + (h - top - 8) + '" rx="4" fill="' + PAPER + '"/><rect x="' + (x + w / 2 - 3) + '" y="' + (y + top) + '" width="6" height="' + (h - top - 8) + '" fill="#ece6d8"/>';
    if (o.twin) { const cs = cols(0, 262);
      const one = (y, who, left) => book(96, y, 290, 106, 8) + [y + 70, y + 92].map((ly) => '<path d="M104 ' + ly + ' H378" stroke="#c7e6ff" stroke-width="2"/>').join('')
        + '<path d="M104 ' + (y + 46) + ' H378" stroke="#cfc8bb" stroke-width="2"/>'
        + cs.map(([cx, cw], j) => { const a = 110 + cx;
          return !left && o.lack === j + 1 ? '<rect x="' + (a + 2) + '" y="' + (y + 14) + '" width="' + (cw - 4) + '" height="80" rx="5" fill="none" stroke="#b9b1a1" stroke-width="2.5" stroke-dasharray="7 6"/>'
            : (left && o.edit === j + 1 ? '<rect x="' + (a + 1) + '" y="' + (y + 12) + '" width="' + (cw - 2) + '" height="84" rx="6" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' : '')
              + svgT(a + cw / 2, y + 38, head[j], { size: 15, w: 800, anchor: 'middle', fill: '#8a6a3c' }); }).join('')
        + svgT(50, y + 60, who, { size: 17, w: 800, anchor: 'middle' });
      return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">' + one(16, o.twin[0], true) + one(140, o.twin[1], false) + '</svg>'; }
    const cs = cols(46, 308);
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + book(20, 8, 360, 238, 36) + svgT(200, 32, o.title || 'ЖУРНАЛ', { size: 17, w: 800, anchor: 'middle' })
      + [128, 158, 188, 218].map((y) => '<path d="M28 ' + y + ' H372" stroke="#c7e6ff" stroke-width="2"/>').join('') + '<path d="M28 98 H372" stroke="#cfc8bb" stroke-width="2.5"/>'
      + cs.slice(1).map(([cx]) => '<path d="M' + cx + ' 50 V232" stroke="#efc2c2" stroke-width="2"/>').join('')
      + (o.markHead ? '<rect x="36" y="48" width="328" height="46" rx="6" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' : '')
      + cs.map(([cx], j) => svgT(cx + 8, 70, head[j], { size: 16, w: 800, fill: '#8a6a3c' }) + (types[j] ? svgT(cx + 8, 89, types[j], { size: 14, w: 700, fill: '#8a6fd8' }) : '')).join('')
      + rows.slice(0, 4).map((r, i) => { const y = 122 + i * 30;
        return (o.mark === i + 1 ? '<rect x="36" y="' + (y - 22) + '" width="328" height="31" rx="6" fill="none" style="stroke:var(--ml-brand)" stroke-width="4"/>' : '')
          + cs.map(([cx], j) => svgT(cx + 8, y, String(r[j] == null ? '' : r[j]), { size: 17, mono: j === 0 })).join(''); }).join('')
      + '</svg>'; },
};
// Перерыв: большой таймер и время, когда продолжаем. Обратный отсчёт видно с любого места в классе; время возвращения нужно тем,
// кто вышел из класса и отсчёта не видит. Больше на слайде ничего нет
const timeAt = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
function restView(s, st) {
  const total = (s.minutes || 0) * 60, remaining = st.remaining ?? total, over = remaining === 0;
  const back = st.running ? 'Продолжаем в <b>' + timeAt(Date.now() + remaining * 1000) + '</b>' : over ? 'Перерыв закончился. Продолжаем' : remaining < total ? 'Пауза' : 'Время возвращения появится после старта';
  return '<div class="kx kx-rest" data-scan-skip><div class="kx-rest-box"><div class="minutes" id="timerDisplay" role="timer" data-fix="таймер">' + formatTime(remaining) + '</div>'
    + '<p class="kx-rest-back" data-fix="возврат">' + back + '</p>'
    + '<div class="buttons" data-fix="кнопки"><button type="button" class="primary" data-action="timer"' + (over ? ' disabled' : '') + '>' + (st.running ? 'Пауза' : remaining < total && !over ? 'Продолжить' : 'Начать перерыв') + '</button><button type="button" class="secondary" data-action="timer-reset">Сброс</button></div></div></div>';
}
// Мини-практика на слайде: выбрать строку и сдвинуть её вправо или влево, чтобы отступы показали вложенность
function indentView(s, st) {
  const lines = s.code.split('\n'), want = lines.map((l) => l.match(/^ */)[0].length / 2);
  if (!Array.isArray(st.lv) || st.lv.length !== lines.length) st.lv = lines.map(() => 0);
  st.sel = Math.max(0, Math.min(lines.length - 1, st.sel || 0));
  const ok = st.lv.join() === want.join();
  const was = st.was || []; // строка, которую только что сдвинули: она съезжает со старого места на новое
  delete st.was;
  const rows = lines.map((l, i) => '<button type="button" class="kx-row' + (i === st.sel ? ' sel' : '') + (i === was[0] ? ' moved' : '') + (st.checked ? (st.lv[i] === want[i] ? ' ok' : ' no') : '') + '" data-action="ind-pick" data-value="' + i + '"><i>' + st.lv[i] + '</i><code style="--n:' + st.lv[i] + (i === was[0] ? ';--f:' + was[1] : '') + '">' + hl(l.trim(), s.lang || 'html') + '</code></button>').join('');
  // три ответа слайда лежат в одной клетке: кнопки над ними не прыгают, когда текст меняется
  const fb = kxStack('ответ', !st.checked ? 0 : ok ? 1 : 2, ['<div class="mem-step kx-say">Выберите строку и двигайте её вправо или влево.</div>',
    '<div class="feedback">✓ Верно. Каждый уровень вложенности стоит на своём отступе.</div>',
    '<div class="feedback warn">Пока нет. Отмеченные строки стоят не на своём уровне: вложенный элемент на один отступ правее того, в котором он лежит.</div>']);
  return '<div class="kx kx-indent" data-scan-skip><div class="pair kx-pair"><div class="pane left"><div class="pane-heading"><span>' + esc(s.file || 'index.html') + '</span><span>цифра слева: уровень</span></div><div class="kx-rows m-keep" data-fix="строки">' + rows + '</div></div>'
    + '<div class="pane right"><div class="pane-heading"><span>Сдвиньте строки</span></div><div class="buttons kx-moves m-keep" data-fix="кнопки"><button type="button" class="secondary" data-action="ind-move" data-value="-1">← Влево</button><button type="button" class="secondary" data-action="ind-move" data-value="1">Вправо →</button><button type="button" class="primary" data-action="ind-check">Проверить</button><button type="button" class="secondary" data-action="ind-reset" title="Сначала">↺</button></div>' + fb + '</div></div>' + kxSum(s) + '</div>';
}

// «Состав урока» в списке слайдов презентации, собранной движком: расклад 90 минут, причины решений движка
// (что добавлено под группу, что не поместилось) и слайды с минутами. Урок из карточек показан по навыкам: у каждого
// навыка свои слайды (atom); урок на готовой презентации по её разделам. Учитель видит, как урок собран.
function kitOutline() {
  const P = L.plan, NAMES = { presentation: 'объяснение', test: 'тест', break: 'перерыв', practice: 'практика' };
  const num = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  const few = (n, one, two, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? two : many);
  const groups = [];
  slides.forEach((s, i) => {
    const name = s.type === 'cover' ? 'Обложка' : s.type === 'end' ? 'Итог' : s.atom || s.section || 'Без раздела', last = groups[groups.length - 1];
    if (last && last.name === name) last.items.push([s, i]); else groups.push({ name, items: [[s, i]] });
  });
  return '<div class="kx-plan"><div class="kx-plan-row">' + P.parts.map((p) => '<span><b>' + num(p.minutes) + '</b><i>' + NAMES[p.kind] + '</i></span>').join('') + '</div>'
    + '<p>Урок ' + num(P.parts.reduce((a, p) => a + p.minutes, 0)) + ' минут. ' + (P.built ? 'Слайды собраны движком из навыков урока. Понятий ' + P.heads + ', навыков ' + P.skills + (P.byHand ? ': ' + (P.skills - P.byHand.length) + ' объясняет презентация, ' + P.byHand.length + ' учит практика по шагам (' + P.byHand.map(esc).join(', ') + ')' : '') + '. Минуты навыков это ориентир: точное время покажут записи уроков.' : 'Слайды взяты из готовой презентации урока; навыков ' + P.skills + '.') + (P.group ? ' Собрано для группы «' + esc(P.group) + '».' : '') + '</p>'
    + (P.why.length ? '<ul>' + P.why.map((w) => '<li>' + esc(w) + '</li>').join('') + '</ul>' : '')
    // не успели всю тему: следующее занятие начинается с первого необъяснённого навыка
    + (P.rest ? '<a class="kx-next" href="?l=' + esc(L.track + '/' + pad(L.n)) + '&from=' + encodeURIComponent(P.rest) + '">Следующее занятие по этой теме →</a>' : '') + '</div>'
    + groups.map((g) => {
      const min = g.items.reduce((a, [s]) => a + (s.type === 'cover' || s.type === 'end' ? 0 : s.minutes || 0), 0);
      return '<div class="kx-ol"><div class="kx-ol-head"><b>' + esc(g.name) + '</b><span>' + (min ? (g.items[0][0].atom ? '≈ ' : '') + num(min) + ' мин · ' : '') + g.items.length + ' ' + few(g.items.length, 'слайд', 'слайда', 'слайдов') + '</span></div>'
        + g.items.map(([s, i]) => '<button type="button" data-slide="' + i + '"><strong>' + pad(i + 1) + '</strong><span>' + esc(removeTags(s.title || L.title)) + (s.tag && s.type !== 'cover' && s.type !== 'end' && s.tag.toLowerCase() !== g.name.toLowerCase() ? '<em>' + esc(s.tag) + '</em>' : '') + '</span></button>').join('') + '</div>';
    }).join('');
}

// ───────── Таймер практики
function formatTime(t) { return pad(Math.floor(t / 60)) + ':' + pad(t % 60); }
function toggleTimer() { const st = state(); st.remaining ??= slides[current].minutes * 60; st.running = !st.running; render(false); }
setInterval(() => {
  Object.keys(store).forEach((k) => {
    const st = store[k];
    if (!st.running) return;
    if (st.remaining > 0) st.remaining--;
    if (st.remaining === 0) { st.running = false; if (Number(k) === current) { render(false); notify(slides[current].type === 'rest' ? 'Перерыв закончился' : 'Время практики закончилось'); } }
    if (Number(k) === current) { const el = document.getElementById('timerDisplay'); if (el) el.textContent = formatTime(st.remaining); }
  });
}, 1000);

// ───────── Рендер
const STEPPED = { run: 'run', memory: 'memory', tree: 'tree', dom: 'dom', page: 'page' };
const maxStep = (s) => (s.type === 'compile' ? 2 : s.type === 'scene' ? L.scene[s.demo || 'main'].steps.length : s.type === 'end' ? (L.end && L.end.kit && !SELF ? L.end.items.length : !SELF && L.cover && L.cover.goals && L.cover.goals.some((g) => Array.isArray(g) && g[2]) ? L.cover.goals.length : 0) : s.type === 'theory' && s.focus ? s.focus.length - 1 : STEPPED[s.type] ? L[STEPPED[s.type]][s.demo].steps.length - 1 : s.type === 'trace' ? s.trace.rows.length - 1 : s.type === 'belt' ? beltRun(L.belt[s.demo]) + 2 : s.steps ? s.steps - 1 : 0);
// окна-страницы (iframe) пересоздаются при каждой отрисовке: пока страница не загрузилась, окно прозрачно
// (под ним фон окна в цвет темы) — без белой вспышки при «Показать решение» и смене слайда
function fadeFrames(root) {
  root.querySelectorAll('iframe').forEach((f) => {
    f.style.opacity = '0';
    const show = () => { f.style.opacity = ''; };
    f.addEventListener('load', show, { once: true });
    setTimeout(show, 900);
  });
}
// высота плашки «Вы на уроке» (одна–три строки) — для кнопок «Назад / Дальше» под слайдом на телефоне (25.12)
new ResizeObserver(([e]) => document.body.style.setProperty('--me-h', (e.contentRect.height ? Math.ceil(e.contentRect.height) + 12 : 0) + 'px')).observe(document.getElementById('tbMe'));

// ───────── Второй экран преподавателя (/teacher/presenter.html): слайд — через BroadcastChannel, данные окно берёт с сервера само.
// В Meet показывают только вкладку с презентацией — второй экран ученики не видят.
let PRES = null;
// Одна трансляция — одна ведущая вкладка: последняя открытая ведёт, в старой — «ведётся в другой вкладке» (иначе обе шлют ученикам свои слайды)
let PASSIVE = false;
const TAB_ID = Math.random().toString(36).slice(2, 10);
let OWNER = null;
function liveClaim() {
  if (!TEACHER || !liveRoom || typeof BroadcastChannel === 'undefined') return;
  if (!OWNER) {
    OWNER = new BroadcastChannel('ml-live-owner');
    OWNER.onmessage = (e) => {
      const d = e.data || {};
      if (d.type === 'own' && d.room === liveRoom && d.tab !== TAB_ID && !PASSIVE) liveYield();
    };
  }
  PASSIVE = false;
  document.getElementById('liveTaken')?.remove();
  OWNER.postMessage({ type: 'own', room: liveRoom, tab: TAB_ID });
}
function liveYield() {
  PASSIVE = true;
  clearTimeout(livePushTimer); clearInterval(POLL.timer); POLL.timer = null;
  if (document.getElementById('liveTaken')) return;
  const el = document.createElement('div');
  el.id = 'liveTaken'; el.className = 'live-taken';
  el.innerHTML = '<span>Урок ведётся в другой вкладке: отсюда ученики ничего не видят.</span><button type="button">Вести отсюда</button>';
  el.querySelector('button').addEventListener('click', () => { liveClaim(); liveBase = undefined; liveSent = ''; render(false); livePush(); }); // свой слайд, а не тот, что в другой вкладке
  document.body.append(el);
}
const presText = (t) => String(t || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
function presSend() {
  if (!PRES || PASSIVE) return;
  const s = slides[current], n = slides[current + 1];
  try {
    PRES.postMessage({ type: 'slide', code: liveRoom || '', lesson: TR.name + ' #' + NO, i: current, n: slides.length, title: presText(s.title) || s.type, notes: presText(s.notes), kind: s.type,
      step: state().step || 0, steps: maxStep(s), practice: s.practice || null, options: s.type === 'quiz' && s.choices ? s.choices.map(presText) : null, order: s.type === 'quiz' && s.choices ? quizOrder(s) : null, correct: Number.isInteger(s.correct) ? s.correct : null, next: n ? presText(n.title) || n.type : '' });
  } catch (e) { /* окно закрыто */ }
}
function presInit() {
  if (PRES || typeof BroadcastChannel === 'undefined') return;
  PRES = new BroadcastChannel('ml-presenter');
  PRES.onmessage = (e) => {
    if (!e.data) return;
    if (e.data.type === 'hello') presSend();
    // листать со второго экрана (фокус клавиатуры — на ноутбуке, презентация — на проекторе). Q (QR) — нельзя: он показался бы на проекторе
    // QR «Для гостей» — можно: код постоянный, это не отметка «в классе» (24.11: учитель ведёт урок со второго экрана, QR нужен на проекторе)
    if (e.data.type === 'guestqr' && !PASSIVE && (!e.data.code || e.data.code === (liveRoom || ''))) guestQr();
    if (e.data.type === 'key' && !PASSIVE && (!e.data.code || e.data.code === (liveRoom || '')) && /^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown| |Enter|PageUp|PageDown|Home|End|l|д)$/.test(e.data.key)) window.dispatchEvent(new KeyboardEvent('keydown', { key: e.data.key, bubbles: true }));
  };
  const b = document.getElementById('presBtn');
  b.hidden = false;
  b.addEventListener('click', () => { b.blur(); window.open('/teacher/presenter.html', 'ml-presenter', 'popup=yes,width=980,height=760'); notify('Второй экран — отдельное окно: держите его на ноутбуке, не на проекторе'); setTimeout(presSend, 800); });
  const pj = document.getElementById('projBtn');
  pj.hidden = false;
  pj.addEventListener('click', () => { pj.blur(); projectorGo(); });
  projectorWatch();
}

// ───────── Проектор: эта вкладка — на весь второй экран (проектор), второй экран преподавателя — на ноутбуке.
// Браузер разрешает показать на другом экране только по нажатию — поэтому одна кнопка; при подключении проектора — подсказка с ней.
// Нужен Chrome / Edge и разрешение «Управление окнами» (спрашивается один раз). В Meet показывают ВКЛАДКУ с презентацией.
async function projectorGo() {
  if (!('getScreenDetails' in window)) { projHelp('browser'); return; }
  let sd;
  try { sd = await window.getScreenDetails(); } catch (e) { projHelp('permission'); return; }
  const here = sd.currentScreen, other = sd.screens.find((x) => x !== here && !(x.left === here.left && x.top === here.top));
  if (!other) { projHelp('one', sd.screens.length); return; }
  document.getElementById('projHint')?.remove();
  try { await document.documentElement.requestFullscreen({ screen: other }); } catch (e) { projHelp('fullscreen'); return; }
  // второй экран — на ноутбуке, во весь его экран
  window.open('/teacher/presenter.html', 'ml-presenter', `popup=yes,left=${here.availLeft},top=${here.availTop},width=${here.availWidth},height=${here.availHeight}`);
  setTimeout(presSend, 800);
  notify('На проекторе. В Meet: «Показать экран» → «Вкладка» → эта вкладка');
}
// Помощник показа: по шагам, на русском, без терминов. reason — что помешало кнопке сделать всё самой
function projHelp(reason, screens) {
  document.querySelector('.proj-help')?.remove();
  const why = {
    browser: 'Этот браузер не умеет сам выбирать экран — сделаем руками, это минута.',
    permission: 'Chrome не дал выбрать экран: слева в адресной строке нажмите значок настроек сайта → «Управление окнами» → «Разрешить», и снова «На проектор». Или сделайте руками:',
    one: (screens === 1 ? 'Браузер видит один экран: проектор сейчас повторяет ноутбук или не подключён.' : 'Проектор не найден.') + ' Нужен режим «Расширенный рабочий стол»:',
    fullscreen: 'Не получилось развернуть на проекторе — сделайте руками:',
  }[reason] || '';
  const ov = document.createElement('div');
  ov.className = 'try-modal proj-help';
  ov.innerHTML = '<div class="try-modal-card proj-card" role="dialog" aria-modal="true"><h3>Презентация — на проектор, остальное — у вас</h3><p>' + esc(why) + '</p>'
    + '<ol class="proj-steps">'
    + '<li><b>Экраны.</b> Системные настройки → Дисплеи → у проектора «Use as»: <b>Extended display</b> (не «Mirror»). Там же «Arrange…»: проектор — справа от ноутбука.</li>'
    + '<li><b>Презентация на проектор.</b> Перетащите это окно за верхнюю полосу вправо, на проектор. Кликните в него и нажмите <kbd>F</kbd> — во весь экран.</li>'
    + '<li><b>У себя.</b> Откройте второй экран и держите его на ноутбуке: отсюда листаете (← →), видите заметки, голосование, кто на уроке. <button type="button" class="proj-open">Открыть второй экран</button></li>'
    + '<li><b>Показать код.</b> В презентации <kbd>Esc</kbd> → перетащите окно VS Code на проектор. Назад: VS Code обратно, клик в презентацию → <kbd>F</kbd>.</li>'
    + '<li><b>Google Meet.</b> «Показать экран» → «Весь экран» → второй экран (проектор): онлайн видят то же, что класс — и слайды, и код.</li>'
    + '</ol><div class="try-modal-acts"><button type="button" class="secondary" data-x>Понятно</button></div></div>';
  document.body.append(ov);
  ov.addEventListener('click', (e) => {
    if (e.target.closest('[data-x]') || e.target === ov) ov.remove();
    if (e.target.closest('.proj-open')) { window.open('/teacher/presenter.html', 'ml-presenter', 'popup=yes,width=980,height=760'); setTimeout(presSend, 800); }
  });
}
// Разрешение уже дано — следим за экранами: подключили проектор → подсказка «Показать на проекторе»
async function projectorWatch() {
  if (!('getScreenDetails' in window) || !navigator.permissions) return;
  try {
    const p = await navigator.permissions.query({ name: 'window-management' });
    if (p.state !== 'granted') return;
    const sd = await window.getScreenDetails();
    const check = () => {
      const hint = document.getElementById('projHint');
      if (sd.screens.length < 2 || document.fullscreenElement) { hint?.remove(); return; }
      if (hint) return;
      const el = document.createElement('div');
      el.id = 'projHint'; el.className = 'proj-hint';
      el.innerHTML = '<span>Подключён второй экран</span><button type="button">Показать на проекторе</button><button type="button" class="proj-x" aria-label="Закрыть">×</button>';
      el.addEventListener('click', (e) => { if (e.target.closest('.proj-x')) el.remove(); else if (e.target.closest('button')) projectorGo(); });
      document.body.append(el);
    };
    sd.addEventListener('screenschange', check);
    check();
  } catch (e) { /* браузер не умеет — только кнопка */ }
}

function render(isNavigation) {
  presSend();
  // 15.11 (решение преподавателя): голосование не начинается само при переходе на слайд — только по кнопке «Начать голосование»
  const s = slides[current], st = state();
  const V = {
    quiz: () => quiz(s, st), theory: () => theoryView(s, st), cards: () => cardsView(s), run: () => runView(s, st), memory: () => memoryView(s, st),
    tree: () => treeView(s, st), dom: () => domView(s, st), page: () => pageView(s, st), guess: () => guessView(s, st), lab: () => labView(s, st), bugs: () => bugsView(s, st),
    play: () => playView(s, st), machine: () => machineView(s, st), trace: () => traceView(s, st), belt: () => beltView(s, st), practice: () => practice(s, st), glossary: () => glossaryView(), summary: () => summaryView(s), try: () => tryView(s, st),
    compile: () => compileView(s, st), scene: () => sceneView(s, st), type: () => typeView(s, st),
    stage: () => stageView(s, st), points: () => pointsView(s, st), indent: () => indentView(s, st), task: () => taskView(s, st), rest: () => restView(s, st),
  };
  let content;
  if (s.type === 'cover') content = cover();
  else if (s.type === 'end') content = finish();
  else if (L.views && L.views[s.type]) content = head(s) + L.views[s.type](s, st, { esc, rich, hlJS, inlineCode, codeWindow, term, badge, stepButtons: (i, total, hint) => { s.steps = total; return stepButtons(i, total, hint); }, // сколько шагов, говорит сам вид: забытый steps не оставит кнопку без следующего шага (26.12)
    dark: !document.body.classList.contains('light') });
  else content = (s.type === 'quiz' ? quizHead(s) : s.type === 'type' ? typeHead(s, st) : head(s)) + V[s.type]();
  const bare = s.type === 'cover' || s.type === 'end';
  stage.innerHTML = '<section class="slide active ' + (isNavigation ? '' : 'instant') + (bare ? ' cover' : '') + ' type-' + s.type + '" aria-label="Слайд ' + (current + 1) + ' из ' + slides.length + '">' + (bare ? content : '<div class="slide-content">' + content + '</div>') + '</section>';
  kxMount();
  if (s.type === 'type') typeMount(s, st);
  fadeFrames(stage);
  fitCode();
  if (!exploring) { if (MOBILE) mobileFlow(); /* в столбик место не резервируем и код не ужимаем — страница листается */ else if (isNavigation && !KEEP[current]) explore(isNavigation); else { keepPlace(); fitCode(); } }
  document.getElementById('sectionTitle').textContent = s.section || '';

  document.getElementById('currentTitle').textContent = removeTags(s.title || L.title);
  document.getElementById('slideCounter').textContent = pad(current + 1) + ' / ' + pad(slides.length);
  // полоска прогресса — переходы: ячейка = слайд (подсказка — номер и название)
  document.getElementById('segments').innerHTML = slides.map((x, i) => {
    const name = removeTags(x.title || x.section || '').replace(/\s+/g, ' ').trim();
    const tip = (i + 1) + (name ? ' · ' + name : '');
    return '<button type="button" class="seg" data-seg="' + i + '" data-tip="' + esc(tip) + '" aria-label="Слайд ' + esc(tip) + '"' + (i === current ? ' aria-current="step"' : '') + '><i class="' + (i < current ? 'done' : i === current ? 'now' : '') + '"></i></button>';
  }).join('');
  const kitCount = document.getElementById('kitCount');
  if (kitCount) { kitCount.textContent = (current + 1) + ' / ' + slides.length; kitCount.setAttribute('aria-label', 'Слайд ' + (current + 1) + ' из ' + slides.length + '. Состав урока'); document.getElementById('kitPrev').disabled = current === 0; document.getElementById('kitNext').disabled = current === slides.length - 1 && (st.step || 0) >= maxStep(s); }
  document.getElementById('prevBtn').disabled = current === 0;
  document.getElementById('nextBtn').disabled = current === slides.length - 1;
  document.querySelectorAll('[data-slide]').forEach((b, i) => b.classList.toggle('active', i === current));
  if (SELF) selfPanel(s);
  if (liveRoom && !exploring) livePush();
  if (st.poll && st.poll.open && !POLL.timer && !exploring && !PASSIVE && pollable(s)) pollWatch(); // вернулись на слайд с открытым голосованием: счёт ответов и закрытие по времени идут дальше (25.12)
  document.getElementById('notesContent').innerHTML = '<h3>' + esc(removeTags(s.title || L.title)) + '</h3><p>' + esc(s.notes || '') + '</p><p><b>План на слайд:</b> ' + (s.minutes || 1) + ' мин.</p>';
}
// ───────── При нажатии ничего не двигается
// При первом показе слайда движок незаметно проходит его состояния (каждый ответ, шаг, выбор),
// запоминает наибольшую высоту каждого блока и сразу резервирует её. Всё синхронно — браузер не рисует промежуточные состояния.
const KEEP = {};
let exploring = false;
const STATE_CLASS = /^(on|open|active|lit|dim|hit|correct|wrong|done|now|sel|cur|ok|no|new|changed|warn|fail|pass|instant|empty|off|err|error|good|bad|yes|skip|wait|drop|fresh|go|stop|idle|past|future|here|live|ready|busy)$|^ty-|active|picked|shown/;
// замер места (explore) не нажимает то, что меняет что-то на сервере: голосование (начать / продлить / закрыть), голос, автопроверку
const SKIP_ACTIONS = new Set(['type-prev', 'pj-zip', 'pj-full', 'type-start', 'type-next', 'type-again', 'type-stop', 'type-time', 'next-slide', 'live-go', 'print', 'timer', 'timer-reset', 'goto', 'pcheck', 'poll-start', 'poll-extend', 'poll-close', 'poll-force', 'poll-min']); // poll-min: выбор времени запоминается — перебор при замере не должен его менять
function eachBox(fn) {
  // Ключ элемента — путь от слайда (тег.класс[номер] > …): так элемент узнаётся в любом состоянии слайда
  const walk = (parent, path) => {
    const seen = {};
    for (const el of parent.children) {
      // окно кода подстраивает шрифт под свободное место само (fitCode) — его не резервируем, резервируем соседей
      // [data-scan-skip] — размер задан самим видом по шагу (например, «экран 360px» в уроке про адаптив): не резервируем
      if (el.tagName === 'svg' || el.tagName === 'SCRIPT' || el.tagName === 'IFRAME' || el.classList.contains('code-window') || el.classList.contains('gf-code') || el.hasAttribute('data-scan-skip')) continue; // gf-code — код в карточке-файле «Как думаете»: шрифт подбирается сам
      const d = getComputedStyle(el).display;
      if (d === 'none') continue;
      // имя — тег и первый «постоянный» класс; классы состояния (on, wiped, …) меняются от шага к шагу и в имя не входят
      const name = el.tagName + '.' + ([...el.classList].find((c) => !STATE_CLASS.test(c)) || '');
      seen[name] = (seen[name] || 0) + 1;
      const key = path + '>' + name + '[' + seen[name] + ']';
      // кусочки внутри текста (inline, inline-block) двигаются вместе с текстом — их не резервируем
      if (!(d.startsWith('inline') || d === 'contents' || d.startsWith('table-') || el.tagName === 'TABLE')) fn(el, key);
      if (el.tagName !== 'TABLE') walk(el, key);
    }
  };
  const root = stage.querySelector('.slide-content');
  if (root) walk(root, '');
}
// Высота содержимого колонки (от верха первого до низа последнего ребёнка)
function contentHeight(el) {
  const kids = [...el.children].filter((c) => c.offsetParent !== null && getComputedStyle(c).position !== 'absolute');
  if (!kids.length) return 0;
  const top = Math.min(...kids.map((c) => c.getBoundingClientRect().top)), bottom = Math.max(...kids.map((c) => c.getBoundingClientRect().bottom));
  return bottom - top;
}
function explore(isNavigation) {
  if (MOBILE) return; // в мобильной версии слайд листается: место не резервируем, код не ужимаем
  const max = {};
  const measure = () => eachBox((el, k) => { const m = max[k] || (max[k] = [0, 0, 0]); m[0] = Math.max(m[0], el.offsetHeight); m[1] = Math.max(m[1], el.offsetWidth); m[2] = Math.max(m[2], contentHeight(el)); });
  const saved = JSON.stringify(state());
  exploring = true;
  try {
    measure();
    const actions = () => [...stage.querySelectorAll('[data-action]')].filter((b) => !SKIP_ACTIONS.has(b.dataset.action) && !b.disabled);
    const count = Math.min(actions().length, 40);
    for (let i = 0; i < count; i++) { const b = actions()[i]; if (b) { b.click(); measure(); } }
    for (let i = 0; i < 30; i++) { const b = stage.querySelector('[data-action="next-step"]'); if (!b || b.disabled) break; b.click(); measure(); }
    // разбор ошибок: каждая задача и в закрытом, и в открытом виде (с ответом)
    const picks = stage.querySelectorAll('[data-action="bug-pick"]').length;
    for (let k = 0; k < picks; k++) {
      const p = stage.querySelectorAll('[data-action="bug-pick"]')[k]; if (!p) break; p.click(); measure();
      const o = stage.querySelector('[data-action="bug"]'); if (o) { o.click(); measure(); }
    }
  } catch (e) { console.warn('explore', e); }
  store[current] = JSON.parse(saved);
  KEEP[current] = max;
  exploring = false;
  render(isNavigation);
}
// Ширину резервируем там, где от неё зависит положение соседей. В сетке ширину задают колонки — не трогаем.
// В строке (flex) — только если все элементы строки в самом широком варианте точно помещаются, иначе текст начнёт переноситься.
// Блок, который сам растягивается на оставшееся место (flex-grow в колонке, ячейка сетки «на всю высоту»),
// по высоте не резервируем: его размер задаёт раскладка, а резерв из другого состояния может не поместиться.
function stretched(el) {
  const p = el.parentElement; if (!p) return false;
  const ps = getComputedStyle(p), cs = getComputedStyle(el);
  if (ps.display.includes('flex') && ps.flexDirection.startsWith('column') && parseFloat(cs.flexGrow) > 0) return true;
  if (ps.display.includes('grid') && (cs.alignSelf === 'stretch' || (cs.alignSelf === 'auto' && /stretch|normal/.test(ps.alignItems))) && p.style.minHeight === '') return /minmax|fr/.test(ps.gridTemplateRows) || ps.height !== 'auto';
  // 30.11 (Кирилл по снимку TypeScript #2, практика: «многое криво отображается»): размер внутри «контейнера по размеру»
  // (container-type: size — цифры таймера практики подстраиваются под свободное место карточки) задаёт раскладка, а не содержимое:
  // резерв из замера при листании оказался выше места, и кнопки таймера и строка о расширении VS Code налезли друг на друга
  for (let a = p; a && !a.classList.contains('slide-content'); a = a.parentElement) if (getComputedStyle(a).containerType === 'size') return true;
  return false;
}
function keepPlace() {
  if (MOBILE) return; // в мобильной версии слайд листается: место не резервируем, код не ужимаем
  const max = KEEP[current];
  if (!max) return;
  const boxes = [];
  eachBox((el, k) => { if (max[k]) boxes.push([el, max[k]]); });
  const want = new Map();
  for (const [el, m] of boxes) {
    if (el.offsetHeight < m[0] - 1 && !stretched(el)) { el.style.minHeight = m[0] + 'px'; const cs = getComputedStyle(el); if (cs.display.includes('grid') && cs.alignContent === 'normal') el.style.alignContent = 'start'; }
    want.set(el, m[1]);
    // колонка с содержимым по центру: если содержимое меняет высоту, оно перецентрируется и всё прыгает.
    // Ставим содержимое сверху с отступом, рассчитанным по самому высокому варианту, — вид тот же, но ничего не двигается
    const cs = getComputedStyle(el);
    if (cs.display.includes('flex') && cs.flexDirection.startsWith('column') && cs.justifyContent === 'center' && m[2] && contentHeight(el) < m[2] - 1) {
      const free = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - m[2];
      if (free > 0) { el.style.justifyContent = 'flex-start'; el.style.paddingTop = (parseFloat(cs.paddingTop) + free / 2) + 'px'; }
    }
  }
  const rowFits = new Map();
  for (const [el, w] of want) {
    const p = el.parentElement; if (!p || w <= el.offsetWidth + 1) continue;
    const cs = getComputedStyle(p);
    if (cs.display.includes('grid')) continue;
    if (cs.display.includes('flex') && !cs.flexDirection.startsWith('column')) {
      if (!rowFits.has(p)) {
        const kids = [...p.children].filter((c) => c.offsetParent !== null);
        const sum = kids.reduce((a, c) => a + Math.max(c.offsetWidth, want.get(c) || 0), 0) + (parseFloat(cs.columnGap) || 0) * Math.max(0, kids.length - 1);
        rowFits.set(p, cs.flexWrap === 'nowrap' && sum <= p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1);
      }
      if (!rowFits.get(p)) continue;
    }
    el.style.minWidth = w + 'px';
  }
}
// Шрифты и размер окна меняют высоты — замеряем заново
// кнопка нажата, но не отпущена: перерисовка подменила бы её, и нажатие пропало бы (27.12) — перерисуем, когда отпустят
let pressing = false, measureLater = false;
addEventListener('pointerdown', () => { pressing = true; }, true);
for (const up of ['pointerup', 'pointercancel']) addEventListener(up, () => setTimeout(() => { pressing = false; if (measureLater) { measureLater = false; remeasure(); } }, 0), true);
const remeasure = () => { if (pressing) { measureLater = true; return; } for (const k of Object.keys(KEEP)) delete KEEP[k]; if (typeof slides !== 'undefined' && stage.querySelector('.slide-content')) explore(false); };
if (document.fonts) document.fonts.ready.then(() => setTimeout(remeasure, 0));

// Крупнейший шрифт, при котором код помещается в окно
const TRY_FS = {}; // размер кода в «Как/Решение» по слайдам
function fitCode() {
  if (MOBILE) return; // в мобильной версии слайд листается: место не резервируем, код не ужимаем
  const fits = (pre) => {
    if (pre.scrollHeight > pre.clientHeight + 1) return false;
    const lines = pre.querySelectorAll('.code-line');
    if (!lines.length) return pre.scrollWidth <= pre.clientWidth + 1;
    let widest = 0;
    // строка дерева папок (29.11) — без номера строки: её ширина целиком (30.11: раньше здесь падал весь показ слайда)
    lines.forEach((l) => { widest = Math.max(widest, l.firstElementChild ? l.firstElementChild.offsetWidth + l.lastElementChild.offsetWidth : l.scrollWidth); });
    return widest <= pre.clientWidth - 48;
  };
  // короткий код в карточках: уменьшаем, пока не влезет
  stage.querySelectorAll('.guess-card > code, .conv-pick, .gen-card code.ic, .conv-expr, .conv-res, .vt-val').forEach((c) => {
    c.style.fontSize = '';
    let size = parseFloat(getComputedStyle(c).fontSize);
    // карточка «Как думаете»: код не шире строки и не выше своей карточки
    const card = c.classList.contains('guess-card') ? null : c.closest('.guess-card');
    const tall = () => {
      if (!card) return false;
      const r = card.getBoundingClientRect(), cs = getComputedStyle(card), pt = parseFloat(cs.paddingTop) - 1, pb = parseFloat(cs.paddingBottom) - 1;
      return [...card.children].some((k) => { const q = k.getBoundingClientRect(); return q.top < r.top + pt || q.bottom > r.bottom - pb; });
    };
    while ((c.scrollWidth > c.clientWidth + 1 || tall()) && size > 16) { size -= 1; c.style.setProperty('font-size', size + 'px', 'important'); }
  });
  // код во всех карточках «Что вернёт?» — одним размером (по самой длинной), иначе глаз скачет
  const gc = [...stage.querySelectorAll('.guess-card > code')];
  if (gc.length) { const min = Math.min(...gc.map((c) => parseFloat(getComputedStyle(c).fontSize))); gc.forEach((c) => c.style.setProperty('font-size', min + 'px', 'important')); }
  // код в вопросе не крупнее 34px (27.11, Кирилл про HTML #2 слайд 4: «тоже надо, чтобы хорошо выглядело»): при 46px код
  // занимал весь экран, а варианты слева в 27px терялись
  const preMax = (pre) => (pre.closest('.bugs3') ? 28 : pre.closest('.quiz-right') ? 34 : pre.closest('.bug-col') ? 46 : 40);
  const inStack = (pre) => { const st = pre.closest('.code-stack'); return st && st.querySelectorAll('.code-pre').length > 1; };
  stage.querySelectorAll('.code-pre').forEach((pre) => {
    if (inStack(pre)) return; // стопку окон подгоняем ниже — целиком
    // шаблон «компилятор»: один размер на все примеры и оба окна — по самой длинной строке всех примеров, иначе при смене примера всё прыгает
    const cp = pre.closest('.cp-main');
    if (cp) { pre.style.fontSize = Math.max(16, Math.min(26, Math.floor((pre.clientWidth - 76) / ((Number(cp.dataset.chars) || 40) * 0.62)))) + 'px'; return; }
    const max = preMax(pre);
    let lo = pre.closest('.bugs3') ? 14 : 16, hi = max; // «Почему не так»: две колонки кода под карточкой — можно чуть мельче
    pre.style.overflow = '';
    pre.style.fontSize = hi + 'px';
    if (!fits(pre)) {
      while (hi - lo > 0.5) { const mid = (lo + hi) / 2; pre.style.fontSize = mid + 'px'; if (fits(pre)) lo = mid; else hi = mid; }
      pre.style.fontSize = lo + 'px';
    }
    if (!fits(pre)) {
      pre.style.overflow = 'auto';
      const act = pre.querySelector('.active-line');
      if (act) pre.scrollTop = Math.max(0, act.offsetTop - pre.clientHeight / 3);
    }
  });
  // «С ошибкой» и «Исправлено» — одним размером, чтобы строки стояли друг против друга
  const bp = [...stage.querySelectorAll('.bugs3 .bug-col .code-pre')];
  if (bp.length === 2) { const fs = Math.min(...bp.map((p) => parseFloat(p.style.fontSize || getComputedStyle(p).fontSize))); bp.forEach((p) => { p.style.fontSize = fs + 'px'; p.style.overflow = fits(p) ? '' : 'auto'; }); }
  // «Заготовка» и «Решение» — одним размером: запоминаем самый мелкий из обоих состояний (explore проходит оба)
  stage.querySelectorAll('.try-how .code-pre').forEach((pre) => {
    const v = parseFloat(pre.style.fontSize || getComputedStyle(pre).fontSize);
    TRY_FS[current] = Math.min(TRY_FS[current] || Infinity, v);
    pre.style.fontSize = TRY_FS[current] + 'px';
  });
  // окна одной стопки (несколько файлов): один размер шрифта для всех — самый крупный, при котором влезают все
  stage.querySelectorAll('.code-stack').forEach((st) => {
    const pres = [...st.querySelectorAll('.code-pre')];
    if (pres.length < 2) return;
    const all = () => pres.every((p) => fits(p));
    const set = (v) => pres.forEach((p) => { p.style.overflow = ''; p.style.fontSize = v + 'px'; });
    let lo = 16, hi = preMax(pres[0]);
    set(hi);
    if (!all()) { while (hi - lo > 0.5) { const mid = (lo + hi) / 2; set(mid); if (all()) lo = mid; else hi = mid; } set(lo); }
  });
}
let fitTimer;
window.addEventListener('resize', () => { if (pjFull()) return; /* проект во весь экран: слайд под ним не трогаем, перерисовка выкинула бы из полного экрана */ clearTimeout(fitTimer); fitTimer = setTimeout(() => { fitCode(); remeasure(); typeGridFit(); }, 80); });
if (document.fonts) document.fonts.ready.then(fitCode);
// шрифты теперь приходят после первого показа (27.12, scripts/build-site.mjs): замерить ещё раз, когда пришли
if (document.fonts) document.fonts.addEventListener('loadingdone', () => { remeasure(); fitCode(); }, { once: true });

// #7 — номер слайда на экране; #media — слайд по id, метке или разделу (так ссылается тест урока: «к слайду» по теме вопроса; 16.11 вело на обложку)
function fromHash() {
  const raw = decodeURIComponent(location.hash.replace('#', '')).trim(), h = Number(raw);
  // #s7 — слайд 7 из файла урока (ссылки из теста): у группы с разминкой по ошибкам номера на экране сдвинуты (02.01)
  const own = /^s(\d+)$/.exec(raw);
  if (own) { const i = own[1] - 1 + (L.warmupCount && own[1] > L.warmupAt ? L.warmupCount : 0); return slides[i] ? i : 0; }
  if (Number.isInteger(h) && h >= 1 && h <= slides.length) return h - 1;
  const k = raw.toLowerCase();
  if (k) for (const f of ['id', 'tag', 'section']) { const i = slides.findIndex((x) => String(x[f] || '').toLowerCase() === k); if (i >= 0) return i; }
  return 0;
}
function go(i, push = true) { const prev = current; current = Math.max(0, Math.min(slides.length - 1, i)); if (prev !== current) pollLeave(prev); if (push && location.hash !== '#' + (current + 1)) history.replaceState(null, '', '#' + (current + 1)); render(true); if (MOBILE) window.scrollTo(0, 0); if (SELF && !following && !TEACHER) { try { localStorage.setItem(POS_KEY, String(current)); } catch (e) { /* */ } } }
function closeOverlays() { ['outlineOverlay', 'notesOverlay', 'liveOverlay', 'menuOverlay'].forEach((id) => { document.getElementById(id).hidden = true; }); }
function toggleOverlay(id) { const el = document.getElementById(id), open = el.hidden; closeOverlays(); el.hidden = !open; }
function notify(msg) { const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('visible'); clearTimeout(toastTimeout); toastTimeout = setTimeout(() => el.classList.remove('visible'), 1900); }
function stepBy(delta) { const st = state(); st.step = Math.max(0, Math.min(maxStep(slides[current]), (st.step || 0) + delta)); render(false); }

// ───────── Голосование с устройств на слайде-вопросе (SPEC.md, модуль 3) — вместо поднятых пальцев.
// Преподаватель: «Голосование с устройств» → таймер; на экране — только «ответили N из M» (экран видит класс и онлайн через Meet,
// распределение до закрытия не показываем: увидев популярный вариант, ученики к нему переходят). Закрывается само, когда истёк таймер
// и ответили ≥ 80% присутствующих (иначе +15 с, до 2 минут), «Закрыть без 80%» — вручную. После — распределение, ответ, совет.
// Ученик: варианты нажимаются, ответ можно поменять до конца; после закрытия — «вы ответили B — верно».
const POLL = { status: {}, mine: {}, timer: null, tick: null };
let LIVE_NOGROUP = false; // трансляция без группы: голосований и посещаемости нет (сервер так ответил)
const pollable = (s) => s && s.type === 'quiz' && TEACHER && !SELF && liveRoom && liveMode === 'live' && !LIVE_NOGROUP && /^[a-z0-9]{8}$/.test(liveRoom);
const deviceId = () => { try { return localStorage.getItem('mlp_device') || ''; } catch (e) { return ''; } };
// 17.11: часы устройств расходятся с сервером на секунды (у учеников таймер в 1 минуту показывал 1:07) — таймеры
// голосования считаем по часам сервера: CLOCK — поправка «сервер минус это устройство», по трём замерам /api/time
// (берём замер с самой короткой дорогой туда-обратно, время сервера — на середине пути). Ошибка — доли секунды.
let CLOCK = null, clockAt = 0; // null: поправки ещё нет (в сложении это 0)
const srvNow = () => Date.now() + CLOCK;
async function syncClock(force) {
  if (!force && clockAt && Date.now() - clockAt < 5 * 60_000) return;
  clockAt = Date.now();
  let best = null;
  for (let k = 0; k < 3; k++) {
    try {
      const t0 = Date.now(), r = await fetch('/api/time', { cache: 'no-store', signal: AbortSignal.timeout?.(5000) }), t1 = Date.now();
      if (!r.ok) continue;
      const { now } = await r.json();
      if (Number.isFinite(now) && (!best || t1 - t0 < best.rtt)) best = { rtt: t1 - t0, off: now - (t0 + t1) / 2 };
    } catch (e) { /* нет сети — остаётся прошлая поправка */ }
  }
  if (best) CLOCK = Math.round(best.off);
}
const secLeft = (endsAt) => Math.max(0, Math.ceil((endsAt - srvNow()) / 1000));
const ADVICE = { next: 'Верно больше 70% — коротко объясните и дальше.', discuss: 'Верно 30–70% — обсудите с соседом 1 минуту и проголосуйте ещё раз.', reteach: 'Верно меньше 30% — объясните заново на примере.', done: 'Повторное голосование — для сравнения, в оценку не идёт.' };
function pollMine(st) {
  if (TEACHER || !st.poll) return null;
  const k = current + ':' + st.poll.round, m = POLL.sending?.k === k ? POLL.sending.choice : POLL.mine[k];
  return m === undefined ? null : m;
}
function pollDist(st, i) {
  const p = st.poll;
  if (!p || !p.closed || !p.dist || !((p.total || 0) - (p.noAnswer || 0))) return '';
  const n = p.dist[i] || 0, t = p.total || 1;
  const share = Math.round((n / t) * 100);
  return '<span class="poll-dist' + (n ? '' : ' zero') + '"><i style="width:' + share + '%"></i><em>' + n + ' · ' + share + '%</em></span>';
}
// Полоса голосования — карточка в стиле слайда: подпись моноширинным шрифтом (как «02 / РАЗМИНКА»), время «2:59», тонкая линия таймера
const POLL_SEC = 60; // по умолчанию 1 минута с нажатия «Начать голосование» (решение преподавателя 15.11; было 3 минуты и само)
// 17.11: время на выбор 1–5 минут перед «Начать» (сервер принимает 15–300 с). Запоминается для слайда урока
// (следующий урок, другая группа); слайд без выбора — последнее выбранное время; впервые — 1 минута.
const POLL_MIN_KEY = (i) => 'ml-poll-min:' + LID + ':' + i;
function pollMinutes(i = current) {
  const ok = (v) => (Number.isInteger(v) && v >= 1 && v <= 5 ? v : null);
  try { return ok(Number(localStorage.getItem(POLL_MIN_KEY(i)))) || ok(Number(localStorage.getItem('ml-poll-min'))) || POLL_SEC / 60; } catch (e) { return POLL_SEC / 60; }
}
function pollSetMinutes(m, i = current) {
  try { localStorage.setItem(POLL_MIN_KEY(i), String(m)); localStorage.setItem('ml-poll-min', String(m)); } catch (e) { /* без памяти — выбор действует до перезагрузки */ }
  POLL.min = POLL.min || {}; POLL.min[i] = m;
}
const mmss = (sec) => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
function pollTimer(p) {
  syncClock(); // поправка часов — раз в 5 минут, таймер ниже пересчитывается каждую секунду
  const total = Math.max(1, (p.endsAt - (p.startedAt || p.endsAt - POLL_SEC * 1000)) / 1000), left = secLeft(p.endsAt);
  return '<b class="poll-time" data-ends="' + p.endsAt + '" data-total="' + Math.round(total) + '">' + mmss(left) + '</b>'
    + '<i class="poll-line"><i style="width:' + Math.round((left / total) * 100) + '%"></i></i>';
}
function pollBar(s, st) {
  const p = st.poll;
  if (following) {
    // 26.12 (проход урока с телефона): полоска с таймером появлялась над вариантами в момент открытия голосования и сдвигала их —
    // ученик, нажимавший сразу, попадал в соседний вариант. Место под неё занято невидимой полоской той же высоты с самого начала
    const ghost = '<div class="poll-card poll-ghost" style="visibility:hidden" aria-hidden="true"><div class="poll-main"><span class="poll-cap">Голосование</span><span class="poll-text">Выберите вариант</span></div><b class="poll-time">0:00</b></div>';
    if (!p) return liveMode === 'live' ? ghost : '';
    if (p.open) {
      const mine = pollMine(st);
      return '<div class="poll-card on"><div class="poll-main"><span class="poll-cap">Голосование' + (p.round === 2 ? ' · ещё раз' : '') + '</span><span class="poll-text">'
        + (POLL.sending?.k === current + ':' + p.round ? 'Отправляем ответ…' : mine !== null ? 'Ответ принят — можно поменять до конца' : POLL.lost === current + ':' + p.round ? 'Ответ не дошёл — нажмите ещё раз' : 'Выберите вариант') + '</span></div>' + pollTimer(p) + '</div>';
    }
    const mine = POLL.mine[current + ':' + p.round];
    if (mine === undefined) return ghost;
    const ok = Number.isInteger(s.correct) ? mine === s.correct : null;
    return '<div class="poll-card done ' + (ok === true ? 'good' : ok === false ? 'bad' : '') + '"><div class="poll-main"><span class="poll-cap">Ваш ответ</span><span class="poll-text"><b>' + optLetter(s, mine) + '</b>' + (ok === null ? '' : ok ? ' — верно' : ' — неверно') + '</span></div></div>';
  }
  if (!pollable(s)) return s.type === 'quiz' && TEACHER && liveRoom && LIVE_NOGROUP && liveMode === 'live' ? '<div class="poll-card idle"><div class="poll-main"><span class="poll-cap">Голосование</span><span class="poll-text">Голосуют только ученики группы. Сейчас урок идёт без группы: меню → «Урок идёт» → «Вести для группы».</span></div></div>' : '';
  if (!p) { const m = (POLL.min || {})[current] || pollMinutes(); return '<div class="poll-card idle"><div class="poll-main"><span class="poll-cap">Голосование с устройств</span><span class="poll-text">Задайте вопрос классу и начните, когда все готовы</span></div>'
    + '<span class="poll-mins" role="group" aria-label="Время на ответ, минут">' + [1, 2, 3, 4, 5].map((k) => '<button class="poll-min' + (k === m ? ' on' : '') + '" data-action="poll-min" data-value="' + k + '" aria-pressed="' + (k === m) + '">' + k + '</button>').join('') + '<span>мин</span></span>'
    + '<button class="poll-btn" data-action="poll-start" data-value="1">▶ Начать · ' + m + ' мин</button></div>'; }
  if (p.open) {
    const v = POLL.status[current] || {};
    const left = secLeft(p.endsAt), n = v.answered ?? 0, of = v.expected ?? 0;
    const waitMore = left === 0 && !v.canClose;
    return '<div class="poll-card on"><div class="poll-main"><span class="poll-cap">Голосование' + (p.round === 2 ? ' · ещё раз' : '') + '</span>'
      + '<span class="poll-text">Ответили <b>' + n + '</b> из ' + of + (of ? '' : ' — ждём учеников на уроке') + (waitMore ? ' · нужно ещё ' + Math.max(1, Math.ceil(of * 0.8) - n) : '') + '</span></div>'
      + pollTimer(p)
      + '<span class="poll-acts"><button class="poll-btn ghost" data-action="poll-extend">+15 с</button>'
      + (v.canClose ? '<button class="poll-btn" data-action="poll-close">Показать ответ</button>' : '<button class="poll-btn ghost" data-action="poll-force">Закрыть раньше</button>') + '</span></div>';
  }
  const answered = (p.total || 0) - (p.noAnswer || 0);
  if (!answered) return '<div class="poll-card done"><div class="poll-main"><span class="poll-cap">Итог голосования</span><span class="poll-text">Ответов не было' + (p.noAnswer ? ' · на уроке без ответа ' + p.noAnswer : '') + '</span></div></div>';
  const tone = p.advice === 'next' || p.advice === 'done' ? 'good' : p.advice === 'discuss' ? 'mid' : 'bad';
  return '<div class="poll-card done ' + tone + '"><b class="poll-rate">' + p.rate + '%</b><div class="poll-main"><span class="poll-cap">Верно · ' + p.right + ' из ' + p.total + (p.noAnswer ? ' · без ответа ' + p.noAnswer : '') + '</span>'
    + '<span class="poll-text">' + ADVICE[p.advice] + '</span></div>'
    + (p.advice === 'discuss' && p.round === 1 ? '<button class="poll-btn" data-action="poll-start" data-value="2">Голосовать ещё раз</button>' : '') + '</div>';
}
async function pollApi(path, body) {
  const r = await liveFetch('/api/live/' + liveRoom + path, body ? 'POST' : 'GET', body).catch(() => { throw new Error('Нет связи с сервером'); });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Не получилось'), d);
  return d;
}
// 25.12: номер слайда берём до запроса (at): пока ответ сервера в пути, слайд могли сменить, и он доставался чужому слайду
async function pollStart(st, s, round, at = current) {
  try {
    const d = await pollApi('/poll/start', { slide: at, correct: s.correct, skill: s.skill || null, seconds: ((POLL.min || {})[at] || pollMinutes()) * 60, round });
    delete st.answer; // ответ откроется после закрытия
    if (d.closed) { // уже было на этом слайде — показываем итог, не открываем заново
      st.poll = { round: d.round, open: false, closed: true, dist: d.dist, total: d.total, right: d.right, noAnswer: d.noAnswer, rate: d.rate, advice: d.advice };
      if (Number.isInteger(s.correct)) st.answer = s.correct;
    } else st.poll = { round: d.round, open: true, endsAt: d.endsAt, startedAt: d.startedAt };
    POLL.status[at] = d;
    render(false); livePush(); if (st.poll.open) pollWatch();
  } catch (e) { notify(e.message); liveCheck(); }
}
// Преподаватель ушёл со слайда, а голосование идёт: кто-то ответил — закрываем (итог и «нет ответа» у присутствующих),
// никто не ответил — оставляем (не ставим всем «неверно» из-за случайного нажатия стрелки)
async function pollLeave(i) {
  const s = slides[i], st = store[i];
  if (!TEACHER || PASSIVE || exploring || !st || !st.poll || !st.poll.open || !s || s.type !== 'quiz' || !liveRoom) return;
  if (!((POLL.status[i] || {}).answered > 0)) return;
  try {
    const d = await pollApi('/poll/close', { slide: i, force: true });
    st.poll = { round: d.round, open: false, closed: true, dist: d.dist, total: d.total, right: d.right, noAnswer: d.noAnswer, rate: d.rate, advice: d.advice };
    if (Number.isInteger(s.correct)) st.answer = s.correct;
    if (i === current) { render(false); livePush(); } // вернулись раньше, чем сервер ответил (27.12): итог — на экран и ученикам
  } catch (e) { /* закроется при возврате на слайд */ }
}
async function pollExtend(st, at = current) {
  try { const d = await pollApi('/poll/extend', { slide: at }); st.poll.endsAt = d.endsAt; POLL.status[at] = d; render(false); livePush(); }
  catch (e) { notify(e.message); }
}
async function pollClose(st, s, force, at = current) {
  const v = POLL.status[at] || {};
  if (force && !v.canClose && !confirm('Ответили ' + (v.answered ?? 0) + ' из ' + (v.expected ?? 0) + ' — меньше 80%. Закрыть голосование? Присутствующие без ответа получат «нет ответа».')) return;
  try {
    const d = await pollApi('/poll/close', { slide: at, force });
    st.poll = { round: d.round, open: false, closed: true, dist: d.dist, total: d.total, right: d.right, noAnswer: d.noAnswer, rate: d.rate, advice: d.advice };
    if (Number.isInteger(s.correct)) st.answer = s.correct; // ответ и разбор — всем
    render(false); livePush();
  } catch (e) { notify(e.message); }
}
// преподаватель: пока голосование идёт — статус раз в 1,5 с; истёк таймер — закрыть (≥ 80%) или продлить на 15 с
function pollWatch() {
  clearInterval(POLL.timer);
  POLL.timer = setInterval(async () => {
    const at = current, s = slides[at], st = store[at] || {};
    if (PASSIVE || !pollable(s) || !st.poll || !st.poll.open) { clearInterval(POLL.timer); POLL.timer = null; return; }
    try {
      const d = await pollApi('/poll?slide=' + at);
      POLL.status[at] = d;
      if (at !== current) return; // ушли со слайда, пока ответ был в пути: закрывает pollLeave
      if (srvNow() >= st.poll.endsAt) {
        if (d.canClose) { await pollClose(st, s, false); return; }
        if (d.canExtend && !POLL['ext' + at + ':' + st.poll.endsAt]) { const was = st.poll.endsAt; POLL['ext' + at + ':' + was] = 1; await pollExtend(st, at); if (st.poll.endsAt === was) delete POLL['ext' + at + ':' + was]; return; }
      }
      if (!document.querySelector('.try-modal')) render(false);
    } catch (e) { /* сеть — следующий раз */ }
  }, 1500);
}
// ученик: голос (последний до закрытия), свой ответ — после перезагрузки тоже
async function pollVote(st, choice) {
  if (!st.poll || !st.poll.open) { notify(st.poll ? 'Голосование закрыто' : 'Голосование начнёт преподаватель — тогда отвечайте'); return; }
  // 25.12: вопрос и номер нажатия запоминаем до запроса. Иначе при медленной связи ответ, пришедший после смены слайда,
  // отмечался на следующем вопросе («Ответ принят»), и ученик его пропускал; поздний ответ на прежний выбор не затирает новый
  const at = current, round = st.poll.round, turn = POLL.turn = (POLL.turn || 0) + 1, k = at + ':' + round;
  const sent = () => { if (turn === POLL.turn) POLL.sending = null; if (at === current) render(false); };
  POLL.sending = { k, choice }; render(false); // нажатие видно сразу, а не когда ответит сервер
  try {
    const r = await fetch('/api/live/' + LIVE + '/poll/answer', { signal: AbortSignal.timeout?.(10_000), method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device: deviceId(), slide: at, choice }) });
    const d = await r.json().catch(() => ({}));
    // 26.12 (урок 25.12: 48 отказов одному телефону за 40 минут): не вошёл на урок — окно входа (attend.js), а не тот же отказ снова
    if (r.status === 403 && d.reason === 'guest') { sent(); notify('Чтобы ответить, войдите на урок'); document.dispatchEvent(new CustomEvent('ml-need-login')); return; }
    if (!r.ok) { sent(); notify(d.error || 'Ответ не принят'); return; }
    if (turn >= (POLL.got || 0)) { POLL.got = turn; POLL.mine[k] = choice; }
    sent();
  } catch (e) { // дошёл ли ответ, неизвестно: прежний не показываем, свой спрашиваем у сервера
    if (turn === POLL.turn) { delete POLL.mine[k]; POLL.lost = k; }
    sent(); notify('Нет связи — попробуйте ещё раз'); setTimeout(pollLoadMine, 1500);
  }
}
async function pollLoadMine() {
  if (!following || !LIVE) return;
  const at = current, s = slides[at];
  if (!s || s.type !== 'quiz') return;
  try {
    const d = await (await fetch('/api/live/' + LIVE + '/poll/mine?device=' + encodeURIComponent(deviceId()) + '&slide=' + at)).json();
    let fresh = false;
    Object.entries(d || {}).forEach(([round, x]) => { const k = at + ':' + round; if (x && x.choice >= 0 && POLL.mine[k] === undefined) { POLL.mine[k] = x.choice; fresh = true; } });
    if (fresh && at === current) render(false); // перезагрузил страницу во время голосования: свой ответ виден сразу
  } catch (e) { /* не важно */ }
}
// таймер на экране — раз в секунду, без перерисовки слайда
setInterval(() => { document.querySelectorAll('.poll-time[data-ends]').forEach((el) => { const left = secLeft(Number(el.dataset.ends)); el.textContent = mmss(left); const line = el.nextElementSibling && el.nextElementSibling.firstElementChild; if (line) line.style.width = Math.round((left / Number(el.dataset.total || 60)) * 100) + '%'; }); }, 500);

// ───────── Режим «сам»: ответ — только после попытки (SPEC.md, модуль 7). «Как думаете», «Заполните пропуски», «Почему не так»:
// сначала свой вариант (окно), потом — ответ рядом с ним. Попытка уходит на сервер (если урок открыт по ссылке группы) — для аналитики.
const attemptGate = () => SELF && !following && !exploring;
function guessStep(dir) {
  const s = slides[current], st = state(), items = L.guess[s.demo || 'main'].items;
  st.open = st.open || {};
  const k = dir > 0 ? items.findIndex((_, i) => !st.open[i]) : items.map((_, i) => i).filter((i) => st.open[i]).pop();
  if (k === undefined || k < 0) return;
  st.open[k] = dir > 0; render(false);
} // explore() прощёлкивает кнопки для замера места — не спрашиваем
function askAttempt({ title, prompt, value = '', multiline = false, code = false }) {
  return new Promise((resolve) => {
    if (document.querySelector('.try-modal')) return resolve(null); // окно уже открыто
    const ov = document.createElement('div');
    ov.className = 'try-modal';
    ov.innerHTML = '<div class="try-modal-card" role="dialog" aria-modal="true"><h3>' + esc(title) + '</h3><p>' + rich(prompt) + '</p>'
      + (multiline ? '<textarea rows="' + (code ? Math.min(12, String(value).split('\n').length + 1) : 4) + '"' + (code ? ' class="code" spellcheck="false"' : '') + '></textarea>' : '<input type="text">')
      + '<div class="try-modal-err"></div><div class="try-modal-acts"><button type="button" class="secondary" data-x>Отмена</button><button type="button" class="primary" data-ok>Открыть ответ</button></div></div>';
    document.body.append(ov);
    const f = ov.querySelector('textarea, input');
    f.value = value;
    if (code) import('/app/core.js').then((m) => { if (f.isConnected) m.tintField(f, () => (L.track === 'git' ? 'bash' : m.detectLang(f.value))); }).catch(() => {}); // цвет: мелочь, без него поле работает
    f.focus();
    const done = (v) => { ov.remove(); resolve(v); };
    const ok = () => {
      const v = f.value.trim();
      if (v.length < 1 || (code && value && v === String(value).trim())) { ov.querySelector('.try-modal-err').textContent = code ? 'Впишите своё вместо ___ — хотя бы попробуйте.' : 'Напишите свой вариант — хотя бы предположение.'; return; }
      done(v);
    };
    ov.addEventListener('click', (e) => { if (e.target.closest('[data-x]') || e.target === ov) done(null); if (e.target.closest('[data-ok]')) ok(); });
    f.addEventListener('keydown', (e) => { if (e.key === 'Escape') done(null); if (e.key === 'Enter' && (!multiline || e.metaKey || e.ctrlKey)) { e.preventDefault(); ok(); } });
  });
}
function sendAttempt(kind, item, text) {
  if (!LIVE) return; // самостоятельно без ссылки группы — только на этом устройстве
  let device = '';
  try { device = localStorage.getItem('mlp_device') || ''; } catch (e) { /* */ }
  fetch('/api/live/' + LIVE + '/self-answer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
    body: JSON.stringify({ device, lesson: LID, slide: current, kind, item: String(item), text: String(text).slice(0, 2000) }) }).catch(() => { /* не важно */ });
}

// ───────── Автопроверка практики по архиву (SPEC.md, модуль 12): ученик присылает ZIP или файлы — шаги ✓/✗ и подсказка.
// Решение не показывается; по ссылке группы попытка записывается за учеником. Преподавателю на экране — только сводка без имён.
let PCHECK = null, pcAsked = false; // { joint: { steps, files }, … } — какие практики урока проверяются автоматически
function pcheckLoad() {
  if (pcAsked) return;
  pcAsked = true;
  if (!['html', 'js', 'ts', 'git'].includes(L.track)) { PCHECK = {}; return; }
  fetch('/api/practice/' + LID, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d) => { PCHECK = d.parts || {}; if (!TEACHER || Object.keys(PCHECK).length) render(false); }).catch(() => { setTimeout(() => { pcAsked = false; pcheckLoad(); }, 10_000); }); // сорвался запрос: «проверок нет» не запоминаем (02.01)
}
const pcheckBtn = (part, cls) => (PCHECK && PCHECK[part] ? '<button type="button" class="' + (cls || 'secondary') + '" data-action="pcheck" data-value="' + part + '">Проверить работу</button>' : '');
const pcCap = (t) => String(t || '').replace(/[А-ЯЁ]/g, (ch, i, s) => (i && s[i - 1] !== '«' ? ch.toLowerCase() : ch)); // названия шагов набраны заглавными: HTML и начало слова в кавычках остаются
function pcDevice() {
  const d = deviceId();
  if (d) return d;
  try { let x = localStorage.getItem('ml-pc-device'); if (!x) { x = 'pc-' + Math.random().toString(36).slice(2, 12); localStorage.setItem('ml-pc-device', x); } return x; } catch (e) { return ''; }
}
function pcheckOpen(part) {
  if (document.querySelector('.try-modal')) return;
  const p = (L.practice && L.practice[part]) || {};
  const ov = document.createElement('div');
  ov.className = 'try-modal';
  ov.innerHTML = '<div class="try-modal-card pc-card" role="dialog" aria-modal="true"><h3>Проверить работу</h3>'
    + '<p>' + esc(part === 'homework' ? 'Домашнее задание' : p.title ? p.title.replace(/<[^>]+>/g, '') : 'Практика') + '. Сожмите папку практики в ZIP и пришлите её сюда — или выберите папку целиком. Проверка идёт по шагам ТЗ и подсказывает, что поправить; готового решения не показывает.' + (part === 'solo' ? '' : ' Проверка ещё не сдача: сдайте работу в кабинете.') + '</p>'
    + '<label class="pc-drop" tabindex="0"><input type="file" class="pc-files" accept=".zip,.html,.css,.js,.ts,.json,.svg,.png,.jpg,.jpeg,.webp,.gif" multiple hidden><b class="pc-desk">Перетащите ZIP сюда</b><span class="pc-desk">или нажмите, чтобы выбрать архив или файлы</span><b class="pc-phone">Выбрать ZIP или файлы</b></label>'
    + '<div class="pc-alt"><button type="button" class="text-btn" data-pc-dir>Выбрать папку целиком</button><input type="file" class="pc-dir" webkitdirectory multiple hidden></div>'
    + '<div class="pc-out" aria-live="polite"></div>'
    + '<div class="try-modal-acts"><button type="button" class="secondary" data-x>Закрыть</button></div></div>';
  document.body.append(ov);
  const out = ov.querySelector('.pc-out'), drop = ov.querySelector('.pc-drop');
  const send = (list) => pcheckSend(part, list, out, drop);
  ov.querySelector('.pc-files').addEventListener('change', (e) => { send(e.target.files); e.target.value = ''; });
  ov.querySelector('.pc-dir').addEventListener('change', (e) => { send(e.target.files); e.target.value = ''; });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); send(e.dataTransfer.files); });
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ov.querySelector('.pc-files').click(); } });
  const close = () => { ov.remove(); document.removeEventListener('keydown', esc1); };
  const esc1 = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc1);
  ov.addEventListener('click', (e) => { if (e.target.closest('[data-x]') || e.target === ov) close(); if (e.target.closest('[data-pc-dir]')) ov.querySelector('.pc-dir').click(); });
}
async function pcheckSend(part, list, out, drop) {
  const files = [...(list || [])].filter((f) => !/(^|\/)(node_modules|\.git|__MACOSX)\//.test(f.webkitRelativePath || f.name));
  if (!files.length) return;
  const zip = files.find((f) => /\.zip$/i.test(f.name));
  let body, type;
  if (zip) {
    if (zip.size > 4 * 1024 * 1024) { out.innerHTML = '<p class="pc-err">Архив больше 4 МБ. Нажмите «Выбрать папку целиком» и выберите папку практики: картинки не загружаются — проверяется только, что они на месте. Картинки из папки не удаляйте.</p>'; return; }
    body = zip; type = 'application/zip';
  } else if (L.track === 'git') {
    out.innerHTML = '<p class="pc-err">Для практики Git нужен ZIP всей папки — вместе со скрытой папкой .git (в ней история). На Mac: правый клик по папке → «Сжать». На Windows: «Отправить» → «Сжатая ZIP-папка».</p>'; return;
  } else {
    if (files.length > 200) { out.innerHTML = '<p class="pc-err">Больше 200 файлов — выберите только папку практики.</p>'; return; }
    const map = {};
    for (const f of files) map[f.webkitRelativePath || f.name] = /\.(html?|css|svg|m?js|ts|json)$/i.test(f.name) && f.size < 2e6 ? await f.text() : '';
    body = JSON.stringify({ files: map }); type = 'application/json';
  }
  const prev = out.innerHTML.replace(/<p class="pc-(?:wait|err) pc-top">[\s\S]*?<\/p>/g, '');
  out.innerHTML = '<p class="pc-wait pc-top">Проверяем…</p>' + prev;
  drop.classList.add('busy');
  const q = '?device=' + encodeURIComponent(pcDevice()) + (LIVE ? '&code=' + encodeURIComponent(LIVE) : '');
  try {
    const r = await fetch('/api/practice/' + LID + '/' + part + '/check' + q, { signal: AbortSignal.timeout?.(60_000), method: 'POST', headers: { 'Content-Type': type }, body });
    const d = await r.json().catch(() => ({}));
    // не получилось (например, «через 20 с») — сообщение сверху, прошлый результат остаётся
    out.innerHTML = r.ok ? pcheckView(d) : '<p class="pc-err pc-top">' + esc(d.error || 'Не получилось проверить — попробуйте ещё раз') + '</p>' + prev;
  } catch (e) { out.innerHTML = '<p class="pc-err pc-top">Нет связи — попробуйте ещё раз</p>' + prev; }
  drop.classList.remove('busy');
}
function pcheckView(d) {
  const icon = { ok: '✓', bad: '✗', skip: '·' };
  const skips = d.steps.filter((s) => s.state === 'skip');
  let h = '<div class="pc-sum"><b>' + d.done + ' из ' + d.total + '</b> шагов сделано</div>'
    // сначала причина («код не запустился: строка 2»), потом шаги: под ними её не видно
    + (d.notes && d.notes.length ? '<div class="pc-notes"><b>Заметили в файлах</b><ul>' + d.notes.map((n) => '<li>' + esc(n) + '</li>').join('') + '</ul></div>' : '')
    + '<ol class="pc-steps">' + d.steps.map((s) => '<li class="pc-' + s.state + '"><i>' + icon[s.state] + '</i><span>Шаг ' + s.n + ' · ' + esc(pcCap(s.title)) + '</span>' + (s.state === 'skip' ? '<small>сверьте сами</small>' : '') + '</li>').join('') + '</ol>';
  const f = d.first;
  if (f) {
    h += '<div class="pc-hint"><b>Шаг ' + f.n + ' · ' + esc(pcCap(f.title)) + '</b>'
      + (f.labels.length ? '<p>Не совпало: ' + f.labels.map((x) => '«' + esc(x) + '»').join(', ') + '.</p>' : '')
      + (f.expected && f.expected.length ? '<p>Ждали в консоли (строка «Проверка:» в ТЗ):</p><p class="pc-mine">' + f.expected.map(esc).join('<br>') + '</p><p>' + (f.mine.length ? 'У вас на этом месте:</p><p class="pc-mine">' + f.mine.map(esc).join('<br>') + '</p>' : 'У вас этого нет в консоли.</p>') : '')
      + (!f.expected && f.mine.length ? '<p class="pc-mine">Сейчас у вас:<br>' + f.mine.map(esc).join('<br>') + '</p>' : '')
      + (f.what ? '<p>Задание шага (' + esc(f.file) + '): ' + esc(f.what) + '</p>' : '')
      + (f.more ? '<div class="pc-more"><b>Подробнее</b>' + (f.more.how ? '<p>Как: ' + esc(f.more.how) + '</p>' : '') + (f.more.hint ? '<p>Подсказка: ' + esc(f.more.hint) + '</p>' : '') + (f.more.see ? '<p>Проверьте: ' + esc(f.more.see) + '</p>' : '') + '<p>Не выходит — откройте слайды урока по этой теме или спросите преподавателя.</p></div>'
        : '<p class="pc-note">Не получится с трёх попыток — откроется подсказка подробнее.</p>')
      + '</div>';
  } else if (d.total && d.done === d.total) h += '<div class="pc-hint pc-good"><b>Все проверяемые шаги сделаны.</b>' + (skips.length ? '<p>Шаги «сверьте сами» проверьте по строке «' + SEE + '» в ТЗ.</p>' : '') + '</div>';
  if (LIVE && !d.saved && !d.student) h += '<p class="pc-note">Попытка не записана за вами: на странице урока войдите номером телефона и паролем.</p>';
  if (!(d.total && d.done === d.total)) h += '<p class="pc-note">Исправьте и пришлите снова — проверка не чаще раза в 30 секунд.</p>';
  return h;
}
// Преподаватель на слайде практики во время трансляции: сводка группы без имён (экран видят все)
let pcLiveTimer = null, pcLiveBusy = false, pcLiveHtml = {}; // pcLiveHtml — последняя сводка по слайду (не мигает при перерисовке) // одна цепочка опросов раз в 15 с, пока открыт слайд практики
function pcLiveStart() { if (!pcLiveTimer && !pcLiveBusy) pcLiveTimer = setTimeout(pcLiveTick, 0); }
function pcLiveTick() {
  clearTimeout(pcLiveTimer); pcLiveTimer = null;
  const s = slides[current];
  if (pcLiveBusy || !document.getElementById('pcLive') || !s || s.type !== 'practice' || !TEACHER || !liveRoom) return; // ушли со слайда — цепочка заканчивается
  pcLiveBusy = true;
  liveFetch('/api/live/' + liveRoom + '/practice', 'GET').then((r) => r.json()).then((d) => {
    const v = d.parts && d.parts[s.practice], box = document.getElementById('pcLive');
    if (!v || !box || slides[current] !== s) return;
    const of = v.students.length;
    box.innerHTML = pcLiveHtml[current] = '<b>Автопроверка</b> прислали ' + v.tried + ' из ' + of + ' · все шаги — ' + v.complete
      + (v.stuck && v.stuck.count >= 2 ? ' · <span class="pc-stuck">застряли на шаге ' + v.stuck.n + ' «' + esc(pcCap(v.stuck.title)) + '» — ' + v.stuck.count + ' из ' + v.stuck.of + ': разберите на экране</span>' : '');
    box.title = box.textContent;
    // 30.11 (Кирилл по снимку TypeScript #2, практика: «многое криво отображается»): сводка появляется через секунду после показа
    // слайда, когда место уже рассчитано без неё, — низ панели (таймер, кнопки, строка о расширении) налезал друг на друга.
    // Появилась впервые — место на слайде считаем заново
    if (box.hidden) { box.hidden = false; remeasure(); }
  }).catch(() => { /* сводка не важна */ }).finally(() => { pcLiveBusy = false; if (slides[current] === s && document.getElementById('pcLive')) pcLiveTimer = setTimeout(pcLiveTick, 15000); });
}

stage.addEventListener('click', (e) => {
  const node = e.target.closest('[data-action]');
  if (!node) return;
  node.blur();
  const a = node.dataset.action, st = state(), v = node.dataset.value, s = slides[current];
  const acts = {
    'next-slide': () => go(current + 1),
    'live-go': () => liveGo(),
    answer: () => {
      if (following) { if (!exploring && e.isTrusted) pollVote(st, Number(v)); return; } // ученик на трансляции: голос — только своим нажатием (не замер места)
      if (TEACHER && st.poll && st.poll.open) { if (!exploring) notify('Сначала закройте голосование — ответ откроется сам'); return; }
      st.answer = Number(v); render(false);
    },
    pcheck: () => pcheckOpen(v),
    'poll-start': () => pollStart(st, s, Number(v) || 1), 'poll-min': () => { if (exploring) return; pollSetMinutes(Math.max(1, Math.min(5, Number(v) || 1))); render(false); }, 'poll-extend': () => pollExtend(st), 'poll-close': () => pollClose(st, s, false), 'poll-force': () => pollClose(st, s, true), 'reset-answer': () => { delete st.answer; render(false); },
    timer: toggleTimer, 'timer-reset': () => { st.remaining = s.minutes * 60; st.running = false; render(false); },
    'reset-step': () => { st.step = 0; render(false); }, 'prev-step': () => stepBy(-1), 'next-step': () => stepBy(1), 'set-step': () => { st.step = Number(v); render(false); },
    guess: () => {
      st.open = st.open || {}; st.tries = st.tries || {};
      if (attemptGate() && !st.open[v] && st.tries[v] === undefined) {
        const it = L.guess[s.demo || 'main'].items[Number(v)];
        askAttempt({ title: 'Как думаете?', prompt: (it[3] || 'Что будет?') + ' Напишите свой вариант — потом откроется ответ.' }).then((t) => {
          if (t === null) return;
          st.tries[v] = t; st.open[v] = true; render(false); sendAttempt('guess', v, t);
        });
        return;
      }
      st.open[v] = !st.open[v]; render(false);
    },
    // «Печатаем код»: «Старт» — таймер этого кода; «Следующий код» — к следующему (у учеников на трансляции — по «Старт» преподавателя)
    // у преподавателя: время на код (− / + по 15 секунд), «Старт» — запуск с новым номером (у учеников — с чистого листа), «Закончить», «Ещё раз»
    'type-start': () => { if (typeLead()) { st.tyRun = 'r' + Date.now().toString(36); st.tyAt = Date.now(); st.tySrv = srvNow(); st.tyStop = ''; } else { TYPE.at = Date.now(); TYPE.focus = true; } render(false); },
    'type-again': () => { st.tyRun = 'r' + Date.now().toString(36); st.tyAt = Date.now(); st.tySrv = srvNow(); st.tyStop = ''; render(false); },
    'type-stop': () => { st.tyStop = st.tyRun; render(false); },
    'type-time': () => { const i = Math.min(st.tyi || 0, typeItems().length - 1); st.tySec = { ...(st.tySec || {}), [i]: Math.min(600, Math.max(15, typeSec(st, i) + (Number(v) || 0))) }; if (!s.project) { render(false); return; } document.getElementById('tpTime').textContent = formatTime(st.tySec[i]); if (liveRoom) livePush(); /* рамка проекта не перезагружается */ },
    'pj-zip': () => PJ.d?.save(),
    'pj-full': () => { pjFull() ? document.exitFullscreen() : document.querySelector('.pj-see').requestFullscreen().catch(() => {}); },
    'type-prev': () => { st.tyi = Math.max(0, (st.tyi || 0) - 1); st.tyRun = ''; st.tyAt = 0; st.tyStop = ''; TYPE.at = 0; render(false); },
    'type-next': () => { st.tyi = Math.min(typeItems().length - (s.project ? 0 : 1), (st.tyi || 0) + 1); st.tyRun = ''; st.tyAt = 0; st.tyStop = ''; TYPE.at = 0; render(false); },
    'guess-all': () => { st.open = Object.fromEntries(L.guess[s.demo || 'main'].items.map((_, i) => [i, true])); render(false); }, 'guess-reset': () => { st.open = {}; render(false); },
    conv: () => { if ((st.pick ?? 0) !== Number(v)) st.step = 0; st.pick = Number(v); render(false); }, // другой вариант — с первого шага
    bug: () => {
      st.open = st.open || {}; st.why = st.why || {};
      const i = Number(v);
      if (attemptGate() && st.why[i] === undefined) {
        const b = L.bugs[i];
        askAttempt({ title: 'В чём ошибка?', prompt: (b.ask ? b.ask + ' ' : '') + 'Своими словами: почему не работает и что исправить.', multiline: true }).then((t) => {
          if (t === null) return;
          st.why[i] = t; st.open[i] = true; render(false); sendAttempt('bug', i, t);
        });
        return;
      }
      st.open[i] = true; render(false);
    }, 'bug-pick': () => { st.bug = Number(v); render(false); },
    'try-open': () => {
      if (attemptGate() && st.mine === undefined) {
        askAttempt({ title: 'Ваш вариант', prompt: s.how ? 'Впишите своё вместо каждого `___` — потом сравните с решением.' : 'Напишите своё решение — потом сравните.', value: s.how || '', multiline: true, code: !!s.how }).then((t) => {
          if (t === null) return;
          st.mine = t; st.open = true; render(false); sendAttempt('try', 0, t);
        });
        return;
      }
      st.open = true; render(false);
    },
    'try-close': () => { st.open = false; render(false); },
    'bug-hide': () => { st.open = st.open || {}; st.open[Number(v)] = false; render(false); }, goto: () => go(Number(v)),
    print: () => window.print(), 'play-reset': () => { st.logs = []; render(false); },
    outline: () => { if (!exploring) toggleOverlay('outlineOverlay'); },
    // мини-практика «расставьте отступы»: выбрать строку, сдвинуть, проверить
    'ind-pick': () => { st.sel = Number(v); render(false); }, 'ind-move': () => { const old = st.lv[st.sel]; st.lv[st.sel] = Math.max(0, Math.min(5, old + Number(v))); if (!exploring) st.was = [st.sel, old]; st.checked = false; render(false); },
    'ind-check': () => { st.checked = true; render(false); }, 'ind-reset': () => { st.lv = null; st.sel = 0; st.checked = false; render(false); },
  };
  if (acts[a]) acts[a]();
  else if (L.actions && L.actions[a]) { L.actions[a](st, v); render(false); }
});
document.getElementById('prevBtn').addEventListener('click', () => go(current - 1));
document.getElementById('nextBtn').addEventListener('click', () => go(current + 1));
document.getElementById('menuBtn').addEventListener('click', (e) => { e.currentTarget.blur(); toggleOverlay('menuOverlay'); });
// нажали действие в меню — меню закрывается (кроме «Поля» и «Тема»: их нажимают несколько раз подряд, глядя на слайд)
document.querySelector('.menu-panel').addEventListener('click', (e) => { const b = e.target.closest('.hud-btn'); if (b && !['safeBtn', 'themeBtn'].includes(b.id)) document.getElementById('menuOverlay').hidden = true; });
document.getElementById('outlineBtn').addEventListener('click', () => toggleOverlay('outlineOverlay'));
// ───────── Перерыв кнопкой (не слайдом): таймер идёт по часам, а не по тикам, поэтому не отстаёт в фоновой вкладке
const BREAK = { min: 10, left: 600, end: 0, tick: null };
const breakEl = (id) => document.getElementById(id);
function breakDraw() {
  if (BREAK.end) BREAK.left = Math.max(0, Math.round((BREAK.end - Date.now()) / 1000));
  breakEl('breakTime').textContent = formatTime(BREAK.left);
  breakEl('breakBack').innerHTML = !BREAK.left ? 'Перерыв закончился. Продолжаем' : BREAK.end ? 'Продолжаем в <b>' + timeAt(BREAK.end) + '</b>' : 'Пауза';
  breakEl('breakPause').textContent = BREAK.end ? 'Пауза' : 'Дальше';
  breakEl('breakPause').disabled = !BREAK.left;
  document.querySelectorAll('[data-break]').forEach((b) => b.classList.toggle('on', Number(b.dataset.break) === BREAK.min));
  if (!BREAK.left && BREAK.tick) { clearInterval(BREAK.tick); BREAK.tick = null; BREAK.end = 0; }
}
// перерыв видят и ученики на трансляции (27.11): тот же таймер и «Продолжаем в …», без кнопок; отсчёт по их часам от остатка
const breakShare = () => { if (TEACHER && typeof livePush === 'function') livePush(); };
function breakState() { return breakEl('breakOverlay').hidden ? null : { left: BREAK.end ? Math.max(0, Math.round((BREAK.end - Date.now()) / 1000)) : BREAK.left, run: !!BREAK.end }; }
function breakFollow(b) {
  if (!b) { if (!breakEl('breakOverlay').hidden) { breakEl('breakOverlay').hidden = true; clearInterval(BREAK.tick); BREAK.tick = null; BREAK.end = 0; } return; }
  breakEl('breakOverlay').hidden = false; BREAK.left = Math.max(0, Number(b.left) || 0); BREAK.end = b.run && BREAK.left ? Date.now() + BREAK.left * 1000 : 0;
  clearInterval(BREAK.tick); BREAK.tick = BREAK.end ? setInterval(breakDraw, 250) : null; breakDraw();
}
// сколько прошло с отправки состояния: по часам сервера (x.at), а не «часы телефона минус часы ноутбука учителя» (02.01). Без x.at: прежний счёт
const lateBy = (x) => (Number(x.at) && CLOCK !== null ? srvNow() - x.at : Date.now() - Number(x.seq || 0));
// таймер практики у ученика — как у учителя: с поправкой на время, пока состояние доходило (или ученик открыл урок позже)
function timerFrom(x) {
  const t = x.st, i = Number(x.slide), late = lateBy(x);
  if (!t || !Number.isFinite(t.remaining)) return;
  if (t.running && late > 0 && late < 3600_000) t.remaining = Math.max(0, t.remaining - Math.round(late / 1000));
  if (!following) { store[i] ||= {}; store[i].remaining = t.remaining; store[i].running = t.running; if (i === current) { const el = document.getElementById('timerDisplay'); if (el) el.textContent = formatTime(t.remaining); } }
}
// перерыв из состояния учителя: время уже шло, пока состояние доходило
function breakFrom(x) {
  const late = lateBy(x), b = x.brk && x.brk.run && late > 0 && late < 3600_000 ? { ...x.brk, left: Math.max(0, x.brk.left - Math.round(late / 1000)) } : x.brk;
  breakFollow(b);
}
function breakStart(min) { BREAK.min = min; BREAK.left = min * 60; BREAK.end = Date.now() + BREAK.left * 1000; clearInterval(BREAK.tick); BREAK.tick = setInterval(breakDraw, 250); breakDraw(); breakShare(); }
function breakOpen() { if (!TEACHER) return; breakEl('breakOverlay').hidden = false; breakStart(BREAK.min); breakEl('breakEnd').focus(); }
function breakClose() { breakEl('breakOverlay').hidden = true; clearInterval(BREAK.tick); BREAK.tick = null; BREAK.end = 0; breakShare(); }
breakEl('breakBtn').addEventListener('click', breakOpen);
breakEl('breakEnd').addEventListener('click', breakClose);
breakEl('breakPause').addEventListener('click', () => { if (BREAK.end) { breakDraw(); BREAK.end = 0; clearInterval(BREAK.tick); BREAK.tick = null; } else if (BREAK.left) { BREAK.end = Date.now() + BREAK.left * 1000; BREAK.tick = setInterval(breakDraw, 250); } breakDraw(); breakShare(); });
document.querySelectorAll('[data-break]').forEach((b) => b.addEventListener('click', () => breakStart(Number(b.dataset.break))));
// пока идёт перерыв, клавиши не листают слайды: Esc и Enter возвращают к уроку, B открывает перерыв
window.addEventListener('keydown', (e) => {
  if (!breakEl('breakOverlay').hidden) { if (e.key === 'Escape' || e.key === 'Enter') breakClose(); e.stopImmediatePropagation(); if (e.key !== 'Tab') e.preventDefault(); return; }
  if ((e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И') && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') && !document.activeElement?.isContentEditable) { e.preventDefault(); breakOpen(); }
}, true);
// ───────── Батл группы на уроке (30.11, Кирилл: «батлы… по тестам, кто больше ответит и ответит правильно»; SPEC.md §7.28).
// Группа против цели, без имён на проекторе; правильный ответ приходит только после «Показать ответ»; время считает сервер.
// Преподаватель ведёт кнопками; ученик видит то же окно с вариантами (у него урок без ответов) и свои очки.
const CB = { on: false, v: null, tick: null, sent: false, pick: [], gen: 0, busy: false, lost: false }; // gen — номер действия: ответ опроса, ушедшего до него, не применяем (25.12)
const cbEl = (id) => document.getElementById(id);
const cbCode = () => (TEACHER ? liveRoom : LIVE);
// разметку меняем, только когда она другая (25.12): опрос раз в секунду пересоздавал кнопки, и нажатие, попавшее на этот миг, пропадало
const putHtml = (el, html) => { if (el.putHtml !== html) { el.innerHTML = html; el.putHtml = html; } };
async function cbFetch(method, path, body) {
  const r = await liveFetch('/api/live/' + cbCode() + '/battle' + path, method, body).catch(() => { throw new Error('Нет связи с сервером'); });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Нет связи');
  return d;
}
function cbDraw() {
  const v = CB.v, box = cbEl('cbOverlay');
  if (!v || !v.on) { box.hidden = true; return; }
  box.hidden = false;
  const asking = v.phase === 'ask', reveal = v.phase === 'reveal', done = v.phase === 'done';
  cbEl('cbCount').textContent = done ? 'Батл группы · итог' : 'Батл группы · вопрос ' + v.n + ' из ' + v.of;
  if (asking) syncClock();
  const left = asking && v.endsAt ? secLeft(v.endsAt) : 0; // по часам сервера, как у голосования
  if (asking && !left && !CB.sent) CB.pick = []; // время вышло: неотправленный выбор не ответ
  const me = v.me, mine = TEACHER || !reveal ? null : me ? me.ok : CB.sent ? CB.pick.length === [].concat(v.right).length && CB.pick.every((o) => [].concat(v.right).includes(o)) : null; // ответ гостя сервер не хранит: сверяем здесь
  cbEl('cbInfo').textContent = asking ? (TEACHER ? 'Ответили ' + v.answered + ' из ' + v.present + ' · ' : '') + (left ? 'осталось ' + left + ' с' : 'время вышло') : reveal ? (mine === null ? 'Верно ' : (mine ? 'Верно!' : 'Не совсем') + ' · верно у ') + Math.round(v.share * 100) + '% ответивших' : '';
  const it = v.item;
  putHtml(cbEl('cbText'), done ? (v.result.reached ? 'Цель группы есть: ' : 'Группа: ') + Math.round(v.result.share * 100) + '% верных' + (v.result.reached ? '' : ' (цель ' + Math.round(v.goal * 100) + '%)') : it ? rich(it.text) : '');
  cbEl('cbCode').hidden = !(it && it.code && !done); if (it && it.code) putHtml(cbEl('cbCode'), it.code.split('\n').map((line) => hl(line, it.lang || TR.lang)).join('\n'));
  const right = reveal ? [].concat(v.right) : [];
  putHtml(cbEl('cbOpts'), done
    ? v.result.byQuestion.map((x, i) => '<div class="cb-bar"><span>Вопрос ' + (i + 1) + '</span><i style="--w:' + Math.round(x * 100) + '%"></i><b>' + Math.round(x * 100) + '%</b></div>').join('')
    : (it ? it.options : []).map((o, i) => '<button type="button" class="cb-opt' + (right.includes(o) ? ' right' : '') + (CB.pick.includes(o) ? ' on' + (reveal && !right.includes(o) ? ' wrong' : '') : '') + '" data-o="' + i + '"' + (TEACHER || !asking || !left || CB.sent || (v.me && v.me.answered) ? ' disabled' : '') + '><span class="cb-k">' + 'ABCDEF'[i] + '</span><span>' + phrase(o, it.lang) + '</span></button>').join(''));
  putHtml(cbEl('cbNote'), phrase(CB.lost ? 'Нет связи, ждём…' : TEACHER ? (reveal && v.explain ? v.explain : done ? 'Свои очки каждый видит у себя на телефоне.' : '')
    : done ? (me ? 'Ваши верные: ' + me.right + ' из ' + me.of + ' · ' + me.points + ' очков' : '')
    : reveal ? (mine === null && me ? 'Ответа не было. ' : '') + (v.explain || '')
    : CB.sent || (me && me.answered) ? 'Ответ принят. Ждём остальных' : !left ? 'Время вышло. Ждём ответ' : it && it.type === 'multi' ? 'Выберите все верные варианты' : 'Выберите вариант', it?.lang));
  putHtml(cbEl('cbActs'), TEACHER
    ? '<button type="button" class="secondary" data-cb="stop">Закрыть</button><button type="button" class="primary" data-cb="next">' + (asking ? 'Показать ответ' : reveal ? (v.n < v.of ? 'Следующий вопрос' : 'Итог') : 'Готово') + '</button>'
    : asking && left && it && it.type === 'multi' && !CB.sent && !(me && me.answered) ? '<button type="button" class="primary" data-cb="send"' + (CB.pick.length ? '' : ' disabled') + '>Ответить</button>' : '');
}
function cbLoop(on) {
  clearInterval(CB.tick); CB.tick = null;
  if (on) CB.tick = setInterval(async () => { const g = CB.gen; try { const v = await cbFetch('GET', TEACHER ? '' : '?device=' + encodeURIComponent(deviceId())); CB.lost = false; if (g === CB.gen) cbSet(v); } catch (e) { CB.lost = true; cbDraw(); } /* секунды идут по часам и без связи */ }, TEACHER ? 1000 : 1500);
}
function cbSet(v) {
  const was = CB.v;
  if (!was || was.n !== v.n || was.id !== v.id) { CB.sent = false; CB.pick = []; } // новый вопрос — выбор с чистого листа
  CB.v = v; CB.on = !!v.on; // итог (done) тоже на экране, пока преподаватель не нажмёт «Готово»
  cbDraw();
  if (!v.on) cbLoop(false);
  if (TEACHER && (!was || was.phase !== v.phase || was.n !== v.n || was.on !== v.on)) livePush(); // ученики узнают с трансляцией
}
// ученик: состояние пришло с трансляцией; окно открывается и само опрашивает сервер, пока батл идёт
function cbFollow(c) {
  if (TEACHER) return;
  if (!c) { CB.gen++; if (CB.v) { CB.v = null; CB.on = false; cbDraw(); } cbLoop(false); return; }
  window.mlTour?.close(); // подсказки первого входа закрывали варианты, а время шло
  if (!CB.v || CB.v.id !== c.id || CB.v.phase !== c.phase || CB.v.n !== c.n) { const g = ++CB.gen; cbFetch('GET', '?device=' + encodeURIComponent(deviceId())).then((v) => { if (g === CB.gen) cbSet(v); }).catch(() => {}); }
  if (!CB.tick) cbLoop(true);
}
async function cbAnswer(a) {
  if (CB.sent || !CB.v || !CB.v.item) return;
  CB.sent = true; cbDraw();
  try { await cbFetch('POST', '/answer', { device: deviceId(), item: CB.v.item.id, answer: a }); } catch (e) { CB.sent = false; CB.pick = []; notify(e.message); cbDraw(); } // не дошёл: вариант не остаётся отмеченным
}
cbEl('cbOpts').addEventListener('click', (e) => {
  const b = e.target.closest('.cb-opt'); if (!b || b.disabled || !CB.v || !CB.v.item) return;
  const o = CB.v.item.options[Number(b.dataset.o)];
  if (CB.v.item.type === 'multi') { CB.pick = CB.pick.includes(o) ? CB.pick.filter((x) => x !== o) : [...CB.pick, o]; cbDraw(); } else { CB.pick = [o]; cbAnswer(o); }
});
cbEl('cbActs').addEventListener('click', async (e) => {
  const a = e.target.closest('[data-cb]')?.dataset.cb; if (!a) return;
  if (a === 'send') return cbAnswer(CB.pick);
  if (CB.busy) return; // двойное нажатие (или Enter) перескакивало через «Показать ответ» сразу к следующему вопросу (25.12)
  CB.busy = true; CB.gen++;
  try {
    const stop = a === 'stop' || (a === 'next' && CB.v && CB.v.phase === 'done');
    const v = await cbFetch('POST', '', { action: stop ? 'stop' : a, n: CB.v?.n, phase: CB.v?.phase }); // что на экране: повтор того же запроса (обрыв, второй ноутбук) не перескочит через шаг (27.12)
    CB.gen++;
    if (stop) { CB.v = null; CB.on = false; cbDraw(); cbLoop(false); livePush(); } else cbSet(v);
  } catch (err) { notify(err.message); }
  CB.busy = false;
});
// пока открыт батл, клавиши не листают слайды за окном; у преподавателя Enter — следующий шаг
window.addEventListener('keydown', (e) => {
  if (cbEl('cbOverlay').hidden) return;
  if (TEACHER && e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); cbEl('cbActs').querySelector('[data-cb="next"]')?.click(); }
  if (/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|PageUp|PageDown| |Home|End)$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
cbEl('battleBtn').addEventListener('click', async (e) => {
  e.currentTarget.blur(); closeOverlays();
  try { cbSet(await cbFetch('POST', '', { action: 'start' })); cbLoop(true); } catch (err) { notify(err.message); }
});
document.getElementById('notesBtn').addEventListener('click', () => toggleOverlay('notesOverlay'));
const THEME_KEY = 'metalabs-theme';
function setThemeLabel() {
  const light = document.body.classList.contains('light'), b = document.getElementById('themeToggle');
  b.innerHTML = light ? ICON.theme : SV('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');
  const tip = light ? 'Тёмная тема · T' : 'Светлая тема · T'; b.removeAttribute('title'); b.dataset.tip = tip; b.setAttribute('aria-label', tip);
  const f = document.getElementById('themeFloat'); if (f) { f.innerHTML = b.innerHTML; f.setAttribute('aria-label', light ? 'Тёмная тема' : 'Светлая тема'); }
}
// Пауза между сменами темы (02.12, Кирилл: «чтобы нельзя было безостановочно менять тему… баловаться начинают»; docs/UX.md §5з44):
// 3 секунды, как в кабинетах (web/app/core.js). Пока идёт, на <body> класс theme-wait: кнопки темы бледные, клавиша T молчит
const THEME_PAUSE = 3000; let themeAt = 0;
function toggleTheme() { if (Date.now() - themeAt < THEME_PAUSE) return; themeAt = Date.now(); document.body.classList.add('theme-wait'); setTimeout(() => document.body.classList.remove('theme-wait'), THEME_PAUSE);
  document.body.classList.toggle('light'); try { localStorage.setItem(THEME_KEY, document.body.classList.contains('light') ? 'light' : 'dark'); } catch (e) { /* */ } setThemeLabel(); if (stage.querySelector('iframe.pv')) render(false); /* страницы в окнах браузера тоже меняют тему */ }
document.getElementById('themeBtn').addEventListener('click', toggleTheme);
document.getElementById('themeToggle').addEventListener('click', (e) => { e.currentTarget.blur(); toggleTheme(); });
document.getElementById('themeFloat').addEventListener('click', (e) => { e.currentTarget.blur(); toggleTheme(); });
document.getElementById('fullscreenBtn').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.(); });
// ученик листает сам: «Во весь экран» отдаёт слайду и место панели, листают стрелки и кнопки внизу (02.01)
document.addEventListener('fullscreenchange', () => { document.body.classList.toggle('self-full', !!document.fullscreenElement && !pjFull()); dispatchEvent(new Event('resize')); });
document.querySelectorAll('[data-close]').forEach((n) => n.addEventListener('click', closeOverlays));
document.getElementById('outlineList').innerHTML = L.kit && L.plan ? kitOutline() : slides.map((s, i) => '<button type="button" data-slide="' + i + '"><strong>' + pad(i + 1) + '</strong><span>' + esc(removeTags(s.title || (s.type === 'end' ? 'Итог урока' : L.title))) + '</span></button>').join('');
if (L.kit && L.plan) document.querySelector('#outlineOverlay .side-head h2').textContent = 'Состав урока';
document.getElementById('outlineList').addEventListener('click', (e) => { const n = e.target.closest('[data-slide]'); if (n) { closeOverlays(); go(Number(n.dataset.slide)); } });
window.addEventListener('hashchange', () => { if (following && liveLast) { liveApply(liveLast); return; } const next = fromHash(); if (next !== current) go(next, false); });
window.addEventListener('keydown', (e) => {
  if (document.querySelector('.tour')) return; // открыта подсказка: клавиши её (web/app/tour.js слушает на document, это позже)
  if (e.key === 'Escape') { closeOverlays(); return; }
  if (e.isTrusted && window.MLQR?.isOpen() && /^(Arrow|Page|Home|End| $)/.test(e.key)) { if (e.target?.tagName !== 'BUTTON' || e.key !== ' ') e.preventDefault(); return; } // QR на весь экран: слайд под ним не листаем; клавиши со второго экрана (не isTrusted) листают (27.12)
  // ученик печатает в поле (фамилия и имя, код ученика, причина «не смогу быть»…) — клавиши не трогаем, даже во время трансляции
  const ed = e.target;
  if (ed && ((ed.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|range|file|color)$/.test(ed.type)) || ed.tagName === 'TEXTAREA' || ed.tagName === 'SELECT' || ed.isContentEditable)) return;
  if (!TEACHER) { // ученик: открыто окно (вход, вопрос, проверка) — клавиши ему; кнопка или ссылка в фокусе — Enter и пробел нажимают её
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.att-ov, .try-modal')) return;
    const b = /^(Enter| )$/.test(e.key) && e.target.closest?.('button, a[href], summary');
    if (b && (!b.closest('.stage') || b.matches('[data-action="answer"], [data-action="pcheck"], a[href]'))) return;
  }
  if (following && !/^[ftpзае]$/i.test(e.key)) { if (/^(Arrow|Page|Home|End|Enter$| $)/.test(e.key)) { e.preventDefault(); e.stopPropagation(); liveNag(); } return; } // ученик следует: листает только преподаватель
  if (liveRoom && (liveMode === 'live' || liveMode === 'free') && /^[lд]$/i.test(e.key)) { liveSetMode(liveMode === 'live' ? 'free' : 'live'); return; } // преподаватель: L — отпустить на практику / вернуть
  if (/^[mь]$/i.test(e.key) && !following) { toggleOverlay('menuOverlay'); return; } // M — меню
  if (['outlineOverlay', 'notesOverlay', 'liveOverlay', 'menuOverlay'].some((id) => !document.getElementById(id).hidden)) return;
  const tgt = e.target;
  if (tgt && (tgt.tagName === 'TEXTAREA' || tgt.isContentEditable || (tgt.tagName === 'INPUT' && /^(text|search|email|number)$/.test(tgt.type)))) return;
  const stepped = maxStep(slides[current]) > 0;
  if (stepped && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown')) { e.preventDefault(); stepBy(1); return; }
  // «Как думаете»: пробел, Enter, ↓ — открыть активную карточку, следующая становится активной; ↑ — закрыть последнюю открытую
  if (slides[current].type === 'guess' && !attemptGate() && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); guessStep(e.key === 'ArrowUp' ? -1 : 1); return; }
  if (stepped && e.key === 'ArrowUp') { e.preventDefault(); stepBy(-1); return; }
  // ученик листает сам: стрелки — то же, что «Назад» и «Дальше»: сначала шаги слайда
  if (SELF && !TEACHER && /^(ArrowRight|PageDown|ArrowLeft|PageUp)$/.test(e.key)) { e.preventDefault(); document.getElementById(/Right|Down/.test(e.key) ? 'selfNext' : 'selfPrev').click(); return; }
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(current + 1); return; }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(current - 1); return; }
  if (e.key === 'Home') { e.preventDefault(); go(0); } else if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
  else if (/^[gп]$/i.test(e.key)) toggleOverlay('outlineOverlay');
  else if (/^[nт]$/i.test(e.key)) { if (TEACHER) toggleOverlay('notesOverlay'); }
  else if (/^[tе]$/i.test(e.key)) toggleTheme();
  else if (/^[fа]$/i.test(e.key)) document.getElementById('fullscreenBtn').click();
  else if (e.key.toLowerCase() === 'p' || e.key.toLowerCase() === 'з') { if (TEACHER) cycleSafe(); }
  else if (e.key.toLowerCase() === 'q' || e.key.toLowerCase() === 'й') { if (TEACHER) qrToggle(); }
}, true);
try { if (localStorage.getItem(THEME_KEY) === 'dark') document.body.classList.remove('light'); else document.body.classList.add('light'); } catch (e) { document.body.classList.add('light'); }
// ?theme=dark|light и ?step=N — открыть слайд в нужной теме и на нужном шаге (скриншоты, проверка)
const QS = new URLSearchParams(location.search);
if (QS.get('theme')) document.body.classList.toggle('light', QS.get('theme') !== 'dark');
setThemeLabel();
const deck = document.getElementById('deck');
// Режим «Проектор»: многие проекторы и телевизоры срезают края картинки (overscan) — оставляем поля.
// Размер полей запоминается на этом компьютере; ?safe=0.9 — задать вручную.
const SAFE_KEY = 'ml-safe';
let safe = 1;
try { safe = Number(QS.get('safe') || localStorage.getItem(SAFE_KEY)) || 1; } catch (e) { safe = Number(QS.get('safe')) || 1; }
// Мобильная версия: сетки и ряды слайда перестраиваем под узкий экран.
// Крупные блоки (код, пояснения, варианты ответа) — друг под другом; мелкие карточки — по две в ряд.
function mobileFlow() {
  const root = stage.querySelector('.slide-content') || stage.querySelector('.slide');
  if (!root) return;
  const big = (el) => el.matches('.guess-card') || el.querySelector('.code-window, .answer-option, .concept, pre, table, iframe, .mem-step, ul, ol') || el.offsetWidth > 330;
  root.querySelectorAll('*').forEach((el) => {
    if (el.closest('pre, .code-pre, .code-line, code, .art-card, .gf-head, .m-keep')) return; // внутренности кода и блоки .m-keep (ось времени) не трогаем
    const cs = getComputedStyle(el);
    const kids = [...el.children].filter((c) => { const k = getComputedStyle(c); return k.display !== 'none' && k.position !== 'absolute'; }); // доля ответов лежит поверх варианта и в ряд не встаёт
    if (kids.length < 2) return;
    if (cs.display === 'grid' || cs.display === 'inline-grid') {
      const cols = cs.gridTemplateColumns.split(' ').filter(Boolean).length;
      if (cols < 2) return;
      const one = kids.length <= 3 || kids.some(big);
      el.style.gridTemplateColumns = one ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))';
      el.style.gridTemplateRows = 'none'; el.style.gridAutoFlow = 'row'; el.style.gridColumn = ''; el.style.height = 'auto';
      kids.forEach((c) => { c.style.gridColumn = 'auto'; c.style.gridRow = 'auto'; });
    } else if ((cs.display === 'flex' || cs.display === 'inline-flex') && cs.flexDirection.startsWith('row') && cs.flexWrap === 'nowrap') {
      if (kids.some(big) || el.scrollWidth > el.clientWidth + 2) { el.style.flexDirection = 'column'; el.style.alignItems = 'stretch'; }
    }
  });
}
function scaleDeck() {
  window.__deckReady = true;
  const m = isMobileScreen();
  if (m !== MOBILE) { MOBILE = m; document.body.classList.toggle('m-flow', m); Object.keys(KEEP).forEach((k) => delete KEEP[k]); render(false); }
  if (MOBILE) { deck.style.width = ''; deck.style.height = ''; deck.classList.remove('deck-tall', 'deck-wide'); deck.style.setProperty('--s', document.documentElement.clientWidth / M_WIDTH); setSafeLabel(); return; }
  // Слайд подстраивается под форму окна: окно выше 16:9 — слайд выше, шире — слайд шире; без пустых полос.
  // Пропорции ограничены (до 1920×1600 и 2560×1080), чтобы раскладка не растягивалась до странного.
  const vp = deck.parentElement, vw = vp.clientWidth || 1920, vh = vp.clientHeight || 1080, r = vw / vh;
  let W = 1920, H = 1080;
  if (r < 16 / 9) H = Math.min(1600, Math.round(1920 / r)); else W = Math.min(2560, Math.round(1080 * r));
  const changed = deck.offsetWidth && (Math.abs(deck.offsetWidth - W) > 1 || Math.abs(deck.offsetHeight - H) > 1);
  deck.style.width = W + 'px'; deck.style.height = H + 'px';
  deck.classList.toggle('deck-tall', H > 1100); deck.classList.toggle('deck-wide', W > 2000); // содержимое — в размерах 16:9, по центру
  deck.style.setProperty('--s', Math.min(vw / W, vh / H) * safe); setSafeLabel();
  if (changed) { clearTimeout(scaleDeck.t); scaleDeck.t = setTimeout(remeasure, 60); } // новая площадь — заново считаем место под состояния
}
function setSafeLabel() { const b = document.querySelector('#safeBtn .mi-t'); if (b) b.textContent = 'Поля для проектора' + (safe < 1 ? ' · ' + Math.round((1 - safe) * 100) + '%' : ''); }
function cycleSafe() { safe = safe >= 1 ? 0.92 : safe > 0.88 ? 0.86 : 1; try { localStorage.setItem(SAFE_KEY, String(safe)); } catch (e) { /* без памяти — просто на этот раз */ } scaleDeck(); notify(safe < 1 ? 'Проектор: поля ' + Math.round((1 - safe) * 100) + '% — края не обрежутся' : 'Проектор: без полей'); }
document.getElementById('safeBtn').addEventListener('click', (e) => { e.currentTarget.blur(); cycleSafe(); });
// ───────── Трансляция: функции
function liveSnapshot() {
  const orders = {};
  slides.forEach((s, i) => { if (QUIZ_ORDER.has(s)) orders[i] = QUIZ_ORDER.get(s); }); // порядок вариантов — как у преподавателя
  liveSeq = Math.max(Date.now(), liveSeq + 1); // номер состояния: ученик применяет только более новое
  syncClock(); // раз в 5 минут
  return { seq: liveSeq, at: CLOCK === null ? 0 : srvNow(), tab: laptopId(), mode: liveMode, slide: current, st: store[current] || {}, orders, ans: liveAnswers(), wk: L.warmupKey || '', brk: breakState(), cb: CB.on ? { id: CB.v.id, phase: CB.v.phase, n: CB.v.n } : null };
}
// Ответы, которые преподаватель уже открыл на текущем слайде, — ученику они приходят только так (у него урок без ответов)
function liveAnswers() {
  const s = slides[current], st = store[current] || {}, open = st.open || {}, a = {};
  if (s.type === 'quiz' && Number.isInteger(st.answer)) { a.correct = s.correct; a.explain = s.explain; }
  if (s.type === 'try' && st.open) Object.assign(a, { answer: s.answer, answerNotes: s.answerNotes, lines: s.lines, pageOpen: s.pageOpen, say: s.say });
  if (s.type === 'guess') { const g = L.guess && L.guess[s.demo || 'main']; if (g) { const it = g.items.map((x, k) => (open[k] ? [x[1], x[2], x[4]] : null)); if (it.some(Boolean)) a.guess = { demo: s.demo || 'main', items: it }; } }
  if (s.type === 'bugs' && Array.isArray(L.bugs)) { const b = L.bugs.map((x, k) => (open[k] ? { good: x.good, why: x.why } : null)); if (b.some(Boolean)) a.bugs = b; }
  return Object.keys(a).length ? a : undefined;
}
// Ученик: вставить пришедшие ответы в свой урок без ответов
function liveTakeAnswers(i, a) {
  if (!a || !STRIPPED) return;
  const s = slides[i];
  if (!s) return;
  if ('correct' in a) { s.correct = a.correct; s.explain = a.explain; }
  ['answer', 'answerNotes', 'lines', 'pageOpen', 'say'].forEach((k) => { if (a[k]) s[k] = a[k]; });
  if (a.guess && L.guess && L.guess[a.guess.demo]) a.guess.items.forEach((v, k) => { const x = L.guess[a.guess.demo].items[k]; if (v && x) { x[1] = v[0]; x[2] = v[1]; x[4] = v[2]; } });
  if (a.bugs && Array.isArray(L.bugs)) a.bugs.forEach((v, k) => { if (v && L.bugs[k]) { L.bugs[k].good = v.good; L.bugs[k].why = v.why; } });
}
// Ученик: практика или конец трансляции — подгрузить полный урок (ответы, пояснения «сам») без перезагрузки страницы
let fullLoading = null;
function loadFull() {
  if (!STRIPPED) return Promise.resolve();
  if (!fullLoading) fullLoading = fetch('/api/slides/' + LID + '.js?k=' + encodeURIComponent(LIVE), { cache: 'no-store', signal: AbortSignal.timeout?.(30_000) }).then((r) => r.text()).then((text) => {
    const w = {};
    new Function('window', text)(w);
    const F = w.LESSON;
    if (!F || (w.LESSON_ACCESS && w.LESSON_ACCESS.denied) || (w.LESSON_ACCESS && w.LESSON_ACCESS.mode === 'live')) { fullLoading = null; return; }
    F.slides.forEach((f, i) => { const s = slides[i]; if (s) ['self', 'notes', 'correct', 'explain', 'answer', 'answerNotes', 'lines', 'pageOpen', 'say'].forEach((k) => { if (k in f) s[k] = f[k]; }); });
    if (F.guess) L.guess = F.guess;
    if (F.bugs) L.bugs = F.bugs;
    STRIPPED = false;
    Object.keys(KEEP).forEach((k) => delete KEEP[k]);
    render(false);
  }).catch(() => { fullLoading = null; });
  return fullLoading;
}
// 10 секунд без ответа — обрыв (27.12): запрос, зависший при смене сети, останавливал опрос, и слайд у ученика застывал
const liveFetch = (url, method, body) => fetch(url, { signal: AbortSignal.timeout?.(10_000), method, credentials: 'same-origin', cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
// слайд не дошёл до учеников: сказать учителю, пока не дойдёт (сбой длиннее одного повтора или истёкший вход)
let liveBad = 0;
function liveLink(bad) {
  let el = document.getElementById('linkHint');
  if (!bad) { liveBad = 0; el?.remove(); return; }
  if (++liveBad < 2 && bad !== 401) return;
  if (!el) { el = document.createElement('div'); el.id = 'linkHint'; el.className = 'proj-hint'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.innerHTML = bad === 401 ? '<span>Вход истёк: слайд не дошёл до учеников. <a href="/teacher/" target="_blank" rel="noopener">Войдите</a>, и урок продолжится сам</span>'
    : '<span>Нет связи с сервером: слайд мог не дойти до учеников. Отправим сами, когда связь вернётся</span>';
}
// 27.12: урок открыт на двух ноутбуках (компьютер класса и свой). Прежний сам, без нажатий, слал свой слайд каждые 1,5 секунды, пока у него
// шло голосование, и учеников отбрасывало назад. Теперь то же состояние второй раз не уходит, а если на сервере уже слайд с другого
// ноутбука, о котором этот не знает (liveBase), сервер возвращает его, и этот ноутбук переходит туда же
let liveBase, liveSent = ''; // liveBase пуст, пока состояние с сервера не прочитано: тогда сервер не сравнивает
// один на браузер, а не на вкладку: после F5 урок с того же ноутбука сам с собой не спорит (две вкладки разводит PASSIVE)
function laptopId() { try { let d = localStorage.getItem('ml_laptop'); if (!d) localStorage.setItem('ml_laptop', d = TAB_ID); return d; } catch (e) { return TAB_ID; } }
const liveKey = (x) => JSON.stringify({ ...x, seq: 0, at: 0 });
function liveAdopt(x) {
  if (PASSIVE || !liveRoom || !x || !slides[Number(x.slide)] || Number(x.seq) <= liveBase) return;
  const i = Number(x.slide);
  liveBase = Number(x.seq); liveSeq = Math.max(liveSeq, liveBase);
  Object.entries(x.orders || {}).forEach(([k, o]) => { if (slides[k] && Array.isArray(o)) QUIZ_ORDER.set(slides[k], o); });
  timerFrom(x); // таймер шёл и здесь не начинается с того, что был при отправке
  store[i] = x.st && typeof x.st === 'object' ? x.st : {};
  if (x.mode === 'live' || x.mode === 'free') { liveMode = x.mode; liveSave(); liveLabel(); }
  if (i !== current) go(i); else render(false);
  breakFrom(x);
  if (x.cb) { CB.on = true; CB.v = x.cb; cbFetch('GET', '').then((v) => { cbSet(v); if (CB.on) cbLoop(true); }, () => { /* нет сети */ }); }
  clearTimeout(livePushTimer); livePushTimer = 0; liveSent = liveKey(liveSnapshot()); // это уже видят ученики: обратно не отправляем
}
// again — повтор после обрыва: слайд, который листнули без связи, раньше доходил до учеников только со следующим нажатием (25.12)
function livePush(again) {
  clearTimeout(livePushTimer);
  const my = livePushTimer = setTimeout(async () => {
    if (PASSIVE || !liveRoom || !(liveMode === 'live' || liveMode === 'free')) return;
    const snap = liveSnapshot(), key = liveKey(snap);
    if (key === liveSent) return;
    liveSent = ''; // пока ответа нет, неизвестно, что видят ученики: быстрое «дальше → назад» иначе не уходило, и класс оставался на чужом слайде (27.12)
    const retry = () => { if (my === livePushTimer) livePush(true); }; // новее уже ушло — повторять нечего
    if (ablyCh && again !== true) ablyCh.publish('state', snap).catch(() => { /* ученики получат опросом */ });
    try {
      const r = await liveFetch('/api/live/' + liveRoom, 'PUT', { state: snap, base: liveBase });
      if (r.status === 404) { liveLink(0); liveEnd('Урок закончился.'); }
      else if (r.status === 401 || r.status >= 500) { liveLink(r.status); retry(); }
      else {
        liveLink(0);
        const d = r.ok ? await r.json() : {};
        if (d.other) { liveAdopt(d.other); if (ablyCh) { liveSent = ''; livePush(); } /* мгновенно ученикам уже ушёл устаревший слайд: возвращаем верный */ notify('Урок листают и с другого ноутбука: показан его слайд'); }
        else if (r.ok) { if (my === livePushTimer) liveSent = key; liveBase = Math.max(liveBase || 0, snap.seq); }
      }
    } catch (e) { liveLink(1); retry(); }
  }, again === true ? 3000 : 80);
}
function liveLabel() {
  const free = liveMode === 'free', on = (liveMode === 'live' || liveMode === 'free');
  // QR «в классе» — только у преподавателя и только во время трансляции по ссылке группы (код из 8 знаков)
  document.getElementById('qrBtn').hidden = !(TEACHER && liveRoom && on && /^[a-z0-9]{8}$/.test(liveRoom));
  document.getElementById('battleBtn').hidden = !(TEACHER && liveRoom && on);
  // QR для гостей — по ссылке группы и до начала урока (гости приходят заранее)
  document.getElementById('guestQrBtn').hidden = !(TEACHER && liveRoom && /^[a-z0-9]{8}$/.test(liveRoom));
  // 02.12 (Кирилл: «много лишнего, непонятного… чтобы не нужны были пояснения»): у учителя одно слово — «урок». «Трансляция», «эфир»
  // и код ссылки из восьми букв в названиях не показываются: код нужен только там, где его диктуют ученикам (docs/UX.md §5з39)
  document.querySelector('#liveBtn .mi-t').textContent = liveRoom && on ? (free ? 'Урок идёт: практика' : 'Урок идёт') : 'Урок группы';
  let tl = document.getElementById('tbLive');
  if (TEACHER && liveRoom && on && !PASSIVE) {
    if (!tl) { tl = document.createElement('div'); tl.id = 'tbLive'; tl.className = 'tb-live'; document.getElementById('tbMid')?.append(tl); }
    tl.className = 'tb-live' + (free ? ' free' : '');
    // режим урока — переключатель из двух частей: видно, какой включён, и как сменить (L)
    tl.innerHTML = '<i class="live-dot' + (free ? ' free' : '') + '"></i><div class="seg2" role="radiogroup" aria-label="Режим урока">'
      + '<button type="button" role="radio" aria-checked="' + !free + '" data-m="live" data-tip="Ученики следуют за вашими слайдами · L">Объяснение</button>'
      + '<button type="button" role="radio" aria-checked="' + free + '" data-m="free" data-tip="Ученики листают и делают сами · L">Практика</button></div>';
    tl.querySelectorAll('[data-m]').forEach((b) => { b.onclick = (e) => { e.currentTarget.blur(); if ((b.dataset.m === 'free') !== free) liveSetMode(b.dataset.m); }; });
  } else if (tl) tl.remove();
  const ml = document.getElementById('menuLive');
  if (ml) {
    ml.hidden = !(TEACHER && liveRoom);
    ml.className = 'mn-live' + (on ? (free ? ' free' : ' on') : '');
    ml.innerHTML = '<i class="live-dot' + (free ? ' free' : '') + '"></i><span><b>' + (on ? (free ? 'Практика: ученики листают сами' : 'Урок идёт: ученики видят ваш слайд') : liveMode === 'closed' ? 'Урок закончен' : 'Урок ещё не начат') + '</b>'
      + '<small>' + (on ? (free ? 'вернуть к своему слайду: «Объяснение» внизу' : 'листаете вы, листается у всех') : liveMode === 'closed' ? 'ученики могут пройти его сами' : 'у учеников «Урок скоро начнётся»') + '</small></span>'
      + (on || PASSIVE ? '' : '<button type="button" class="mn-go" id="menuGo">▶ ' + (liveMode === 'closed' ? 'Продолжить' : 'Начать') + '</button>');
    const go = document.getElementById('menuGo');
    if (go) go.onclick = () => { document.getElementById('menuOverlay').hidden = true; liveGo(); };
  }
  const chip = document.getElementById('liveChip');
  chip.hidden = !(liveRoom && on);
  chip.innerHTML = liveRoom ? '<i class="live-dot' + (free ? ' free' : '') + '"></i>' + (free ? 'Практика' : 'Урок идёт') + ' · код ' + liveRoom : '';
  liveReadyBar();
}
// 15.11: преподаватель открыл урок группы — а «Начать трансляцию» было спрятано в панели (появлялась при наведении мыши),
// и крупная «Начать урок →» на титуле лишь листала слайд. Пока урок группы не идёт — видимая плашка с кнопкой
// учитель открыл урок своей группы, а урок не идёт: его можно начать (или продолжить после «Закончить урок»)
function liveCanStart() { return !!(TEACHER && !PASSIVE && liveRoom && /^[a-z0-9]{8}$/.test(liveRoom) && (liveMode === 'ready' || liveMode === 'closed')); } // function, не const: обложку рисуют раньше, чем скрипт дойдёт до этой строки
// 02.12: крупная кнопка обложки у учителя делает то, что на ней написано. Прежде «Начать урок →» только листала слайд,
// а урок начинала другая кнопка, «Начать трансляцию», в нижней панели: новый учитель вёл урок, которого ученики не видели.
// Урок не идёт — «▶ Начать урок» (то же, что в нижней панели); идёт — «Дальше →»; без группы и у ученика — как было
function coverStart() {
  const can = liveCanStart(), on = TEACHER && liveRoom && (liveMode === 'live' || liveMode === 'free');
  return { action: can ? 'live-go' : 'next-slide', label: can ? '▶ ' + (liveMode === 'closed' ? 'Продолжить урок' : 'Начать урок') : on ? 'Дальше →' : 'Начать урок →' };
}
function liveReadyBar() {
  const cb = document.querySelector('.cover-start');
  if (cb) { const c = coverStart(); cb.dataset.action = c.action; cb.textContent = c.label; }
  let bar = document.getElementById('liveReady');
  const show = liveCanStart();
  document.getElementById('topbar')?.classList.toggle('pin', !!show);
  if (!show) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'liveReady'; bar.className = 'live-ready'; bar.setAttribute('role', 'status'); (document.getElementById('tbMid') || document.body).append(bar); }
  const done = liveMode === 'closed';
  // урок закончен — сразу видно, что дальше: итоги (кто был, тест) лежат в кабинете на «Сегодня»
  bar.innerHTML = '<span>' + (done ? 'Урок закончен' : 'Урок не начат') + '</span>'
    + (done ? '<a id="liveReadyOut" href="/teacher/" target="_blank" rel="noopener">Итоги в кабинете</a>' : '')
    + '<button type="button" id="liveReadyGo">▶ ' + (done ? 'Продолжить урок' : 'Начать урок') + '</button>';
  bar.querySelector('#liveReadyGo').onclick = () => liveGo();
}
function liveSave() { try { sessionStorage.setItem(LIVE_KEY, JSON.stringify({ code: liveRoom, mode: liveMode })); } catch (e) { /* без памяти — до перезагрузки */ } }
function liveUrl() { return location.origin + location.pathname + '?live=' + liveRoom; }
// ссылка группы в адресе у преподавателя — после перезагрузки пульт остаётся у этой группы
function liveBindUrl() { if (liveRoom && new URLSearchParams(location.search).get('live') !== liveRoom) history.replaceState(null, '', location.pathname + '?live=' + liveRoom + location.hash); }
function liveShow(mode) {
  const box = document.getElementById('liveContent');
  if (mode === 'login') box.innerHTML = '<p>Чтобы начать урок, войдите в кабинет преподавателя на этом компьютере.</p><a class="live-act" href="/teacher/" target="_blank" rel="noopener">Войти в кабинет</a><p class="live-muted">Войдите и нажмите «Урок группы» ещё раз.</p>';
  else if (!(liveMode === 'live' || liveMode === 'free')) {
    const done = liveMode === 'closed';
    box.innerHTML = '<div class="live-state ' + (done ? 'free' : 'on') + '"><b>' + (done ? 'Урок закончен' : 'Урок ещё не начат') + '</b><span>'
      + (done ? 'По этой ссылке ученики проходят урок сами, с пояснениями. Можно продолжить: они снова увидят ваш слайд.' : 'У учеников сейчас «Урок скоро начнётся». Начнёте урок, и они увидят ваш слайд.') + '</span></div>'
      + '<button type="button" class="live-act" id="liveGo">' + (done ? 'Продолжить урок' : 'Начать урок') + '</button>'
      + '<div class="live-code">' + liveRoom + '</div><div class="live-url">' + esc(liveUrl()) + '</div>'
      + '<button type="button" class="live-act sec" id="liveCopy">Копировать ссылку для учеников</button>';
  }
  else {
    const free = liveMode === 'free';
    box.innerHTML = '<div class="live-state ' + (free ? 'free' : 'on') + '"><b>' + (free ? 'Практика: ученики листают сами' : 'Урок идёт: ученики видят ваш слайд') + '</b><span>'
      + (free ? 'У учеников презентация с пояснениями к каждому слайду. Обязательная часть урока закончилась: кто онлайн, может отключиться, присутствие уже посчитано.' : 'Листаете вы, листается у всех. Ответы открываются у учеников, когда их открываете вы. «Отпустить на практику» завершает обязательную часть: кто онлайн, может отключиться.') + '</span></div>'
      + '<button type="button" class="live-act" id="liveMode">' + (free ? 'Вернуть учеников к моему экрану' : 'Отпустить на практику') + ' <kbd>L</kbd></button>'
      + '<div class="live-code">' + liveRoom + '</div><div class="live-url">' + esc(liveUrl()) + '</div>'
      + (LIVE_NOGROUP ? '<button type="button" class="live-act" id="liveForGroup">Вести для группы: с отметкой учеников и голосованием</button>' : '')
      + '<button type="button" class="live-act sec" id="liveCopy">Копировать ссылку для учеников</button><button type="button" class="live-act sec" id="liveStop">Закончить урок</button>'
      + '<p class="live-muted">У учеников всё меняется само: обновлять страницу им не нужно.</p>';
  }
  document.getElementById('liveOverlay').hidden = false;
  const on = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', fn); };
  on('liveCopy', async () => { try { await navigator.clipboard.writeText(liveUrl()); notify('Ссылка скопирована'); } catch (e) { notify('Скопируйте ссылку вручную'); } });
  on('liveStop', liveStopAll);
  on('liveGo', liveGo);
  on('liveForGroup', () => liveStart('pick'));
  on('liveMode', () => liveSetMode(liveMode === 'free' ? 'live' : 'free'));
}
// «Запись включена?» (22.11, docs/TZ.md 3.5): в самый важный момент — один вопрос о том, что чаще всего забывают.
// Не мешает уроку (слайд листается), один раз за урок группы в этот день
function recAsk() {
  const k = 'mlp_recask_' + liveRoom, d = new Date().toDateString();
  try { if (localStorage.getItem(k) === d) return; localStorage.setItem(k, d); } catch (e) { /* без хранилища — спросим каждый раз */ }
  let el = document.getElementById('recAsk');
  if (!el) {
    el = document.createElement('div');
    el.id = 'recAsk';
    el.setAttribute('role', 'alertdialog');
    el.innerHTML = '<b>Запись включена?</b><span>Без записи урок не увидят те, кого нет.</span><button type="button" id="recAskYes">Да, включена</button>';
    document.body.append(el);
    el.querySelector('#recAskYes').onclick = () => { el.hidden = true; };
  }
  el.hidden = false;
}

async function liveGo() {
  try {
    const r = await liveFetch('/api/live/' + liveRoom + '/go', 'POST', { state: liveSnapshot() });
    if (r.status === 401) { liveShow('login'); return; }
    if (!r.ok) {
      // не тот урок для группы (программа группы) — объяснение остаётся на экране, а не мелькает
      let d = {}; try { d = await r.json(); } catch (e) { /* */ }
      if (d.reason === 'program') { liveBlocked(d.error); return; }
      notify(d.error || 'Не удалось начать урок'); return;
    }
    const d = await r.json();
    liveMode = 'live';
    // 27.12: вопросы разминки поменяли на странице урока, когда презентация была уже открыта: у учеников новые слайды, здесь старые.
    // Открываем урок заново — он продолжится с этого же слайда (liveCatchUp)
    if (typeof d.wk === 'string' && !L.kit && d.wk !== (L.warmupKey || '')) { liveSave(); liveBindUrl(); location.reload(); return; }
    // 15.11: панель «Трансляция» после старта закрывала слайд и не давала листать стрелками — закрываем, слайд виден сразу
    liveSave(); liveLabel(); document.getElementById('liveOverlay').hidden = true; notify(d.other ? 'Урок уже идёт с другого ноутбука: показан его слайд' : 'Урок начался: ученики видят ваш слайд'); liveBindUrl(); liveSent = '';
    recAsk();
    ablyConnect(liveRoom, true);
    liveClaim();
    if (d.other) { liveBase = undefined; liveAdopt(d.other); } else { render(false); livePush(); } // урок пошёл: на слайде-вопросе — голосование
    classPlace(true);
  } catch (e) { notify('Нет связи с сервером'); }
}
// ───────── Вопросы учеников (14.11): «✋ У меня вопрос» на странице урока → очередь здесь, у преподавателя, поверх слайда.
// «Слушаю» — у ученика «говорите в Meet»; «Ответил» — вопрос закрыт. Раз в 4 секунды, только на идущем уроке группы
let qOpen = false, qItems = [], qAnswered = 0, qAway = [], qKnocks = []; // qAway — кто сейчас отошёл (кнопка «Отойти» у ученика, 29.11); qKnocks — гости не в Wi-Fi класса просят впустить (24.12)
const qEsc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function qTick() {
  const on = TEACHER && liveRoom && !PASSIVE && !LIVE_NOGROUP && (liveMode === 'live' || liveMode === 'free') && /^[a-z0-9]{8}$/.test(liveRoom);
  if (on) {
    try { const r = await liveFetch('/api/live/' + liveRoom + '/questions', 'GET'); if (r.ok) { const d = await r.json(); qItems = d.items || []; qAnswered = d.answered || 0; qAway = d.away || []; qKnocks = d.knocks || []; } } catch (e) { /* нет сети */ }
  } else { qItems = []; qAway = []; qKnocks = []; }
  qDraw();
  setTimeout(qTick, document.hidden ? 8000 : 4000);
}
function qDraw() {
  let box = document.getElementById('qBox');
  if (!qItems.length && !qAway.length && !qKnocks.length) { if (box) box.remove(); qOpen = false; return; }
  if (!box) { box = document.createElement('div'); box.id = 'qBox'; box.className = 'q-box'; document.body.append(box); box.addEventListener('click', qClick); } // putHtml: опрос раз в 4 секунды не пересоздаёт кнопку под пальцем
  const now = qItems.find((x) => x.status === 'now'), wait = qItems.filter((x) => x.status === 'wait');
  const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m ? m + ' мин' : 'только что'; };
  const awayLine = qKnocks.map((x) => '<div class="q-item q-knock"><b>Гость хочет посмотреть урок: ' + qEsc(x.name) + '</b><small>не в Wi-Fi класса · ' + ago(x.at) + '</small>'
    + '<span><button type="button" data-q="let" data-id="' + qEsc(x.guestId) + '">Впустить</button><button type="button" data-q="no" data-id="' + qEsc(x.guestId) + '">Нет</button></span></div>').join('')
    + (qAway.length ? '<div class="q-away">На перерыве: ' + qAway.map((x) => qEsc(x.name.split(' ').slice(0, 2).reverse().join(' ')) + ' · ' + ago(x.since)).join(', ') + '</div>' : '');
  if (!qItems.length) { box.classList.remove('open'); putHtml(box, awayLine); return; }
  const head = '<button type="button" class="q-head" data-q="toggle">✋ ' + (now ? 'Слушаете: ' + qEsc(now.name) + (wait.length ? ' · ещё ' + wait.length : '') : 'Вопросы: ' + wait.length) + '</button>';
  box.classList.toggle('open', qOpen);
  putHtml(box, awayLine + head + (qOpen ? '<div class="q-list">' + qItems.map((x) => '<div class="q-item' + (x.status === 'now' ? ' now' : '') + '"><b>' + qEsc(x.name) + '</b><small>' + ago(x.at) + '</small>'
    + (x.text ? '<p>' + qEsc(x.text) + '</p>' : '')
    + '<span>' + (x.status === 'now' ? '' : '<button type="button" data-q="now" data-id="' + qEsc(x.id) + '">Слушаю</button>') + '<button type="button" data-q="done" data-id="' + qEsc(x.id) + '">Ответил</button></span></div>').join('') + '</div>' : ''));
}
async function qClick(e) {
  const b = e.target.closest('[data-q]');
  if (!b) return;
  e.stopPropagation();
  if (b.dataset.q === 'toggle') { qOpen = !qOpen; qDraw(); return; }
  if (b.dataset.q === 'let' || b.dataset.q === 'no') { // гость не в Wi-Fi класса: впустить или нет
    try { const r = await liveFetch('/api/live/' + liveRoom + '/guest/let', 'POST', { guestId: b.dataset.id, let: b.dataset.q === 'let' }); if (r.ok) qKnocks = qKnocks.filter((x) => x.guestId !== b.dataset.id); else notify('Не получилось, нажмите ещё раз'); } catch (err) { notify('Нет связи с сервером'); }
    qDraw(); return;
  }
  try {
    const r = await liveFetch('/api/live/' + liveRoom + '/questions/' + b.dataset.id, 'POST', { status: b.dataset.q });
    if (r.ok) { const d = await r.json(); qItems = d.items || []; qAnswered = d.answered || 0; } else notify('Не получилось, нажмите ещё раз');
  } catch (err) { notify('Нет связи с сервером'); }
  qDraw();
}
setTimeout(qTick, 3000); // кто открыл (преподаватель или ученик) становится известно после загрузки — проверка внутри qTick

// Где класс: местоположение ноутбука на идущем уроке (раз в 10 минут). По нему ученик с VPN подтверждает «в классе»
// (server: attendance.locate — расстояние до ноутбука). Браузер один раз спросит разрешение; отказ — без местоположения, остальное работает
let placeAt = 0;
function classPlace(force) {
  if (!(TEACHER && liveRoom && !PASSIVE && !LIVE_NOGROUP && (liveMode === 'live' || liveMode === 'free')) || !navigator.geolocation) return;
  if (!force && Date.now() - placeAt < 10 * 60_000) return;
  placeAt = Date.now();
  navigator.geolocation.getCurrentPosition((p) => {
    liveFetch('/api/live/' + liveRoom + '/place', 'POST', { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }).catch(() => {});
  }, () => { /* нет разрешения или не определилось — ученики отметятся по Wi-Fi или QR */ }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 120000 });
}
// Трансляция из презентации: для какой группы? Ссылка группы — голосования, посещаемость, практика; без группы — только показ слайдов
async function liveStart(noGroup) {
  if (liveRoom && !(noGroup === 'pick')) { liveShow('on'); return; }
  if (noGroup !== true) {
    let list = [];
    try { const r = await liveFetch('/api/teacher/groups', 'GET'); if (r.status === 401) { liveShow('login'); return; } list = await r.json(); } catch (e) { list = []; }
    if (Array.isArray(list) && list.length) {
      const box = document.getElementById('liveContent');
      box.innerHTML = '<div class="live-state on"><b>Для какой группы урок?</b><span>Ученики группы увидят ваш слайд у себя, отметятся сами и смогут голосовать.</span></div>'
        + '<div class="live-groups">' + list.map((g) => '<button type="button" class="live-act" data-group="' + esc(g.id) + '">' + esc(g.title) + '</button>').join('') + '</div>'
        + (KIT_PAGE ? '' : '<button type="button" class="live-act sec" id="liveNoGroup">Без группы: только показать слайды</button>'); // собранную презентацию движок собирает под группу
      document.getElementById('liveOverlay').hidden = false;
      box.onclick = async (e) => {
        const b = e.target.closest('[data-group]');
        if (e.target.id === 'liveNoGroup') { box.onclick = null; liveRoom = null; liveStart(true); return; }
        if (!b) return;
        try {
          // из собранной движком презентации (/kit/) трансляция запоминает её: по ссылке трансляции у учителя и учеников тот же
          // набор слайдов; из обычной презентации — kit: null, трансляция идёт по обычной (26.11, Кирилл)
          const r = await liveFetch('/api/live/create', 'POST', { lesson: LID, group: b.dataset.group, kit: KIT_PAGE ? { budget: QS.get('budget') || '', extra: QS.get('extra') || '', part: QS.get('part') || '', from: QS.get('from') || '' } : null });
          const d = await r.json();
          if (!r.ok) { if (d.reason === 'program') liveBlocked(d.error); else notify(d.error || 'Не получилось'); return; }
          try { sessionStorage.removeItem(LIVE_KEY); } catch (err) { /* */ }
          location.href = (KIT_PAGE ? '/' + LID + '/' : location.pathname) + '?live=' + d.code + location.hash; // ссылка группы: пульт этой группы, «Начать трансляцию»
        } catch (err) { notify('Нет связи с сервером'); }
      };
      return;
    }
  }
  try {
    const r = await liveFetch('/api/live/start', 'POST', { lesson: LID, state: liveSnapshot() });
    if (r.status === 401) { liveShow('login'); return; }
    const d = await r.json();
    if (!r.ok) { notify(d.error || 'Не удалось начать урок'); return; }
    liveRoom = d.code; liveMode = 'live';
    liveSave(); liveLabel(); liveShow('on'); liveBindUrl();
    ablyConnect(liveRoom, true);
  } catch (e) { notify('Нет связи с сервером'); }
}
async function liveSetMode(mode) {
  if (!liveRoom) return;
  try {
    const r = await liveFetch('/api/live/' + liveRoom + '/mode', 'POST', { mode });
    if (r.status === 401) { liveSent = ''; livePush(); return; }
    if (r.status === 404) { liveEnd('Урок закончился.'); return; }
    if (!r.ok) { notify('Не удалось переключить'); return; }
    liveMode = mode; liveSave(); liveLabel();
    if (!document.getElementById('liveOverlay').hidden) liveShow('on');
    notify(mode === 'free' ? 'Практика: ученики листают сами' : 'Урок: ученики снова следуют за вами');
    livePush(); // новое состояние с режимом — сразу всем
  } catch (e) { notify('Нет связи с сервером'); }
}
function liveBlocked(msg) {
  document.getElementById('liveContent').innerHTML = '<p><b>Урок не начат.</b></p><p>' + esc(msg) + '</p><a class="live-act" href="/teacher/l/' + LID + '" target="_blank" rel="noopener">Страница урока в кабинете</a>';
  document.getElementById('liveOverlay').hidden = false;
}
function liveEnd(msg) {
  if (ablyCh && ablyCh.__ably) { try { ablyCh.__ably.close(); } catch (e) { /* */ } }
  ablyCh = null;
  liveRoom = null; liveMode = 'live';
  try { sessionStorage.removeItem(LIVE_KEY); } catch (e) { /* */ }
  liveLabel();
  if (msg) notify(msg);
}
async function liveStopAll() {
  const code = liveRoom;
  clearTimeout(livePushTimer);
  // «Урок закончен» говорим после ответа сервера (25.12): без связи урок у учеников продолжался, а учитель этого не видел
  try {
    const r = await liveFetch('/api/live/' + code + '/stop', 'POST');
    if (r.status === 401) { notify('Урок не закончен: войдите и нажмите ещё раз'); liveSent = ''; livePush(); return; }
    if (!r.ok && r.status !== 404) { notify('Урок не закончен: сервер не ответил. Нажмите ещё раз'); liveSent = ''; livePush(); return; }
  } catch (e) { notify('Нет связи: урок не закончен. Нажмите ещё раз'); liveSent = ''; livePush(); return; }
  if (ablyCh && ablyCh.__ably) { try { ablyCh.__ably.close(); } catch (e) { /* */ } }
  ablyCh = null;
  liveMode = 'closed';
  liveSave(); liveLabel();
  closeOverlays();
  notify('Урок закончен. По ссылке ученики могут пройти его сами');
}
function liveBadge(text, kind) { const b = document.getElementById('liveBadge'); if (!b) return; b.className = 'live-badge ' + kind; b.querySelector('span').textContent = text; }
// ученик пробует листать или нажимать во время объяснения — коротко говорим почему не выходит
function liveNag() { if (Date.now() - lastNag < 1500) return; lastNag = Date.now(); if (window.__dockShow) window.__dockShow(); const b = document.getElementById('liveBadge'); if (b && MOBILE) notify(b.textContent); /* панели с надписью на телефоне нет */ else if (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); } }
// 01.12: выделенный текст и картинки слайда не перетаскиваются ни у кого (на проекторе и у учеников оставалась «тень»);
// у ученика на трансляции выделение на слайде не начинается вовсе (поля ввода — как обычно)
const typingField = (t) => t && t.closest && t.closest('input, textarea, [contenteditable]');
document.addEventListener('dragstart', (e) => { if (e.target.closest?.('.stage') && !typingField(e.target)) e.preventDefault(); });
document.addEventListener('selectstart', (e) => { const t = e.target.nodeType === 1 ? e.target : e.target.parentElement; if (following && t?.closest('.stage') && !typingField(t)) e.preventDefault(); });
document.addEventListener('click', (e) => { if (following && e.isTrusted && !exploring && !e.target.closest('.dock, .me-corner, .prog, .att-ov, .hud, .overlay, [data-action="answer"], [data-action="pcheck"], .try-modal, a[href], .code-pre, .rs-box, .console-box')) liveNag(); }); // только настоящие нажатия ученика, не служебные клики движка
// ученик: следовать за преподавателем или работать самому — без перезагрузки страницы
function setFollowing(on) {
  if (on === following) return;
  following = on;
  document.body.classList.toggle('live-follow', on);
  if (on) selfOff(); else { selfOn(); if (!TEACHER) selfTour(false); } // отпустили на практику / урок закончился — подсказки «сам»
  scaleDeck();
  Object.keys(KEEP).forEach((k) => delete KEEP[k]); // подписи на слайдах сменились — место под состояния считаем заново
  render(true);
}
function liveApply(x) {
  if (Number(x.slide) !== current || !liveLast) setTimeout(pollLoadMine, 50); // !liveLast: страницу открыли сразу на этом слайде (#N в адресе)
  liveLast = x;
  const i = Math.max(0, Math.min(slides.length - 1, Number(x.slide) || 0));
  liveTakeAnswers(i, x.ans);
  store[i] = x.st && typeof x.st === 'object' ? x.st : {};
  if (location.hash !== '#' + (i + 1)) history.replaceState(null, '', '#' + (i + 1));
  if (i !== current) { go(i); cursorShow(null); } else render(false); // новый слайд — курсор прежнего не висит
  // перерыв преподавателя: остаток на момент отправки минус время в пути (если часы сильно расходятся, без поправки)
  breakFrom(x);
  cbFollow(x.cb);
}
// ученик: одно состояние от преподавателя (из Ably или из опроса) — применяем, только если оно новее
let liveModeSeen = '';
function liveHandle(snap, serverMode) {
  if (!snap || typeof snap !== 'object') return;
  // разминка под группу у преподавателя другая, чем загружена у ученика (набор закрепили при начале трансляции) — перезагрузить урок
  if (typeof snap.wk === 'string' && snap.wk !== (L.warmupKey || '')) {
    let k = ''; try { k = sessionStorage.getItem('ml-wk-reload') || ''; } catch (e) { /* */ }
    if (k !== snap.wk) { try { sessionStorage.setItem('ml-wk-reload', snap.wk); } catch (e) { /* */ } location.reload(); return; }
  }
  const seq = Number(snap.seq) || 0;
  if (seq && seq <= liveSeq) return;
  if (seq) liveSeq = seq;
  const mode = serverMode === 'closed' || serverMode === 'ready' ? serverMode : snap.mode || serverMode || 'live';
  Object.entries(snap.orders || {}).forEach(([i, o]) => { if (slides[i] && Array.isArray(o)) QUIZ_ORDER.set(slides[i], o); });
  document.body.classList.toggle('live-free', mode === 'free'); // таймер практики виден, пока урок идёт (engine.css)
  timerFrom(snap);
  // отметка ученика (web/app/attend.js) узнаёт о начале/конце урока сразу, а не через 30 секунд
  const late = mode === 'free' && !liveModeSeen && !OPENED_AT && current === 0; // открыл урок впервые, когда уже практика: к ней, а не на обложку (27.12)
  if (mode !== liveModeSeen) { liveModeSeen = mode; document.dispatchEvent(new CustomEvent('ml-live-mode', { detail: mode })); }
  if (mode === 'free' || mode === 'closed') {
    // полный урок не загрузился (обрыв, сервер ещё не переключил режим) — следующий опрос попробует снова: иначе практика оставалась без ответов
    loadFull().then(() => { if ((following || late) && mode === 'free') liveApply(snap); setFollowing(false); if (STRIPPED) liveSeq = 0; });
    // батл и перерыв бывают и во время практики; урок закончен — окна перерыва и батла убрать: кнопок у ученика на них нет (25.12)
    if (mode === 'free') { cbFollow(snap.cb); breakFrom(snap); } else { cbFollow(null); breakFollow(null); }
    liveBadge(mode === 'free' ? 'Практика — листайте и нажимайте сами' : 'Урок открыт — листайте сами', mode === 'free' ? 'free' : 'off');
    return;
  }
  if (mode === 'ready') { setFollowing(true); liveBadge('Урок скоро начнётся — ждём преподавателя', 'wait'); liveApply({ slide: 0, st: {} }); return; } // практику начинают с того слайда, где остановился преподаватель
  setFollowing(true);
  liveBadge('Урок — слайды идут за преподавателем', 'on');
  liveApply(snap);
}
// Вкладка «не спит» (23.12, база Neon исчерпала бесплатные часы): забытые вкладки опрашивали сервер всю ночь, и база не засыпала.
// Пока урок идёт (трансляция или практика) — опрос как раньше. Вне урока: вкладка скрыта дольше 2 минут
// или 30 минут без нажатий — запросов нет; вернулся на вкладку или нажал что-нибудь — опрос продолжается сам.
let awakeSeen = Date.now(), awakeHidden = document.hidden ? Date.now() : 0;
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((e) => addEventListener(e, () => { awakeSeen = Date.now(); }, { passive: true, capture: true }));
document.addEventListener('visibilitychange', () => { awakeHidden = document.hidden ? Date.now() : 0; if (!document.hidden) { awakeSeen = Date.now(); if (STUDENT_LINK) liveSeq = 0; } }); // телефон спал, таймер практики стоял: состояние с сервера применится заново
function awake() {
  const mode = TEACHER ? liveMode : liveModeSeen;
  if (mode === 'live' || mode === 'free') return true;
  return !(document.hidden && Date.now() - awakeHidden > 120_000) && Date.now() - awakeSeen < 30 * 60_000;
}
window.mlAwake = awake; // отметка ученика и экран QR (web/app/attend.js, checkin-qr.js, free-live.js)
let liveLost = null; // надпись до обрыва: слайд учителя тот же — нового состояния не будет, и «Нет связи» висело бы до следующего листания
async function livePoll() {
  let wait = document.hidden ? 4000 : ablyCh ? 3000 : 1000;
  if (!awake()) { setTimeout(livePoll, 5000); return; }
  try {
    const r = await liveFetch('/api/live/' + LIVE, 'GET');
    if (r.status === 404) { loadFull().then(() => setFollowing(false)); cbFollow(null); breakFollow(null); liveBadge('Урок закончился: листайте сами', 'off'); if (ablyCh && ablyCh.__ably) ablyCh.__ably.close(); return; }
    if (!r.ok) throw new Error('сервер ' + r.status); // ошибка сервера — не «другой урок»: раньше всех учеников уводило на /undefined/ (25.12)
    const d = await r.json();
    if (liveLost) { liveBadge(...liveLost); liveLost = null; document.dispatchEvent(new CustomEvent('ml-live-lost', { detail: false })); pollLoadMine(); }
    if (d.lesson !== LID) { location.replace('/' + d.lesson + '/?live=' + LIVE); return; }
    const snap = d.state || {};
    if (d.mode === 'closed' || d.mode === 'ready') { liveSeq = 0; wait = d.mode === 'closed' ? 6000 : wait; } // после конца — реже: вдруг преподаватель продолжит
    liveHandle(snap, d.mode);
    if (d.mode !== 'closed' && !ablyCh && !ablyTried) { ablyTried = true; ablyConnect(LIVE, false); } // если Ably уже принёс более новое — опрос его не откатит (номер seq)
  } catch (e) {
    const b = document.getElementById('liveBadge');
    const push = ablyCh && ablyCh.__ably?.connection?.state === 'connected' && navigator.onLine; // мгновенный канал жив: слайды идут и без опроса
    if (!push && !liveLost && b) { document.dispatchEvent(new CustomEvent('ml-live-lost', { detail: true })); liveLost = [b.querySelector('span').textContent, b.className.replace('live-badge ', '')]; liveBadge('Нет связи — переподключаемся…', 'wait'); }
    wait = 2500;
  }
  setTimeout(livePoll, wait);
}
// Ably: подключаемся, только если сервер выдал заявку на токен (ключ настроен); иначе остаётся опрос
// v3 (AblyPubSub): бесплатный тариф Ably «по ученикам» принимает только её; у каждого подключения есть имя (clientId)
const ABLY_SRC = 'https://cdn.ably.com/lib/ably.min-3.0.0.js';
function ablyCid() { try { let c = localStorage.getItem('ml-cid'); if (!/^[a-z0-9]{16}$/.test(c || '')) { c = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('ml-cid', c); } return c; } catch (e) { return Math.random().toString(16).slice(2, 18).padEnd(16, '0'); } }
async function ablyConnect(code, teacher) {
  const url = '/api/live/' + code + (teacher ? '/token-teacher' : '/token?cid=' + ablyCid()), method = teacher ? 'POST' : 'GET';
  const getToken = () => liveFetch(url, method).then((r) => (r.ok ? r.json() : Promise.reject(new Error('token ' + r.status))));
  try {
    let first = await getToken();
    // канал — из разрешения сервера: ссылка второй группы пары ведёт в общую трансляцию, её код другой (26.12)
    const room = Object.keys(JSON.parse(first.capability || '{}'))[0] || 'live:' + code;
    if (!window.AblyPubSub) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = ABLY_SRC; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
    // урок закончен (404): отключаемся. Иначе забытая вкладка просила разрешение каждые 5 минут всю ночь и не давала базе уснуть (журнал сайта 27.12).
    // Преподаватель продолжит урок — livePoll подключит снова
    const client = window.AblyPubSub.createClient({ authCallback: (params, cb) => { const t = first; first = null; (t ? Promise.resolve(t) : getToken()).then((x) => cb(null, x), (e) => { cb(String(e), null); if (/token 404/.test(String(e))) { client.close(); ablyCh = null; ablyTried = false; } }); } });
    const ch = client.channels.get(room);
    ch.__ably = client;
    if (!teacher) { await ch.subscribe('state', (m) => liveHandle(m.data)); ch.subscribe('cursor', (m) => cursorShow(m.data)).catch(() => { /* без курсора */ }); }
    ablyCh = ch;
    if (teacher) { ch.subscribe('state', (m) => { if (m.data && m.data.tab !== laptopId()) liveAdopt(m.data); }).catch(() => { /* узнаем от сервера */ }); livePush(); }
  } catch (e) { // без Ably — опрос раз в 1–2 с; ключа на сервере нет совсем (локальный просмотр) — курсор через сервер, см. cursorPoll
    noAbly = /token 503/.test(String(e && e.message));
    if (noAbly && !teacher) cursorPoll();
  }
}
// ───────── Курсор преподавателя у учеников (29.11, Кирилл: «чтобы у учеников во время трансляции был мой курсор; на онлайне могли
// наглядно включить и выключить, как с переключением темы»). На сайте — по мгновенному каналу (Ably; без ключа, локально — cursorPoll): опрос раз в секунду для курсора
// слишком медленный. Точка — доля слайда (0..1), поэтому совпадает при любом размере окна; на телефоне раскладка слайда другая
// (m-flow) — там курсора нет. Отправка не чаще 4 раз в секунду и только когда мышь двигается над слайдом: каждое сообщение
// получают все ученики, а у Ably месячный лимит сообщений; между точками курсор едет плавно (transition в engine.css)
const CURSOR_KEY = 'ml-cursor', CURSOR_MS = 250;
let cursorOn = (() => { try { return localStorage.getItem(CURSOR_KEY) !== 'off'; } catch (e) { return true; } })();
let curAt = 0, curXY = [-1, -1], curHide = 0;
function cursorSend(x, y) {
  if (!TEACHER || PASSIVE || !(ablyCh || noAbly) || liveMode !== 'live') return;
  if (Math.abs(x - curXY[0]) < 0.004 && Math.abs(y - curXY[1]) < 0.004) return; // дрожание руки — не сообщение
  curXY = [x, y];
  const d = { x, y, s: current };
  (ablyCh ? ablyCh.publish('cursor', d) : liveFetch('/api/live/' + liveRoom + '/cursor', 'POST', d)).catch(() => { /* курсор — не главное: следующий пойдёт снова */ });
}
stage.addEventListener('pointermove', (e) => {
  if (!TEACHER || !(ablyCh || noAbly) || e.pointerType === 'touch' || Date.now() - curAt < CURSOR_MS) return;
  curAt = Date.now();
  const r = stage.getBoundingClientRect();
  cursorSend(Math.round(((e.clientX - r.left) / r.width) * 1000) / 1000, Math.round(((e.clientY - r.top) / r.height) * 1000) / 1000);
});
stage.addEventListener('pointerleave', () => { if (TEACHER && (ablyCh || noAbly)) { curAt = 0; cursorSend(-1, -1); } });
// без Ably (локальный просмотр) ученик спрашивает точку у сервера 3 раза в секунду, пока идёт за преподавателем и видит курсор
let curSeen = 0;
function cursorPoll() {
  const want = following && cursorOn && !MOBILE && !document.hidden;
  (want ? liveFetch('/api/live/' + LIVE + '/cursor', 'GET').then((r) => (r.ok ? r.json() : null)) : Promise.resolve(null))
    .then((d) => { if (d && d.at !== curSeen) { curSeen = d.at; cursorShow(d); } }, () => { /* нет связи — следующий раз */ })
    .then(() => setTimeout(cursorPoll, want ? 300 : 1500));
}
function cursorShow(d) {
  let el = document.getElementById('tCursor');
  const show = d && cursorOn && following && !MOBILE && d.s === current && d.x >= 0 && d.x <= 1 && d.y >= 0 && d.y <= 1;
  if (!el && !show) return;
  if (!el) {
    el = document.createElement('div'); el.id = 'tCursor'; el.className = 't-cursor'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 24 24" width="36" height="36"><path d="M4 3v15l4-3.6 2.6 5.6 2.2-1-2.6-5.5H15z"/></svg><span>Преподаватель</span>'; // классическая стрелка; кончик — в точке (4,3)
    document.body.append(el);
  }
  clearTimeout(curHide);
  if (!show) { el.classList.remove('on'); return; }
  const r = stage.getBoundingClientRect();
  el.style.transform = 'translate(' + Math.round(r.left + d.x * r.width) + 'px,' + Math.round(r.top + d.y * r.height) + 'px)';
  el.classList.add('on');
  curHide = setTimeout(() => el.classList.remove('on'), 6000); // мышь замерла надолго — курсор не висит посреди слайда
}
function cursorLabel() {
  const b = document.getElementById('cursorToggle'); if (!b) return;
  const tip = cursorOn ? 'Скрыть курсор преподавателя' : 'Показать курсор преподавателя';
  b.setAttribute('aria-pressed', String(cursorOn)); b.setAttribute('aria-label', tip); b.dataset.tip = tip;
  b.innerHTML = SV('<path d="M7 3.5v15l4-3.6 2.6 5.6 2.2-1-2.6-5.5H18z"/>'); // классическая стрелка мыши // стрелка курсора, ровная; выключен — бледнее (класс .off)
  b.classList.toggle('off', !cursorOn);
}
(() => {
  const b = document.createElement('button'); b.type = 'button'; b.id = 'cursorToggle'; b.className = 'theme-toggle cursor-toggle';
  document.getElementById('tbRight').insertBefore(b, document.getElementById('themeToggle'));
  cursorLabel();
  b.addEventListener('click', () => {
    b.blur(); cursorOn = !cursorOn;
    try { localStorage.setItem(CURSOR_KEY, cursorOn ? 'on' : 'off'); } catch (e) { /* до перезагрузки */ }
    cursorLabel(); if (!cursorOn) cursorShow(null);
  });
})();
document.getElementById('liveBtn').addEventListener('click', (e) => { e.currentTarget.blur(); liveStart(); });
// ячейка полоски прогресса — на этот слайд (пока ученик следует за преподавателем — листает только преподаватель)
document.getElementById('segments').addEventListener('click', (e) => {
  const b = e.target.closest('[data-seg]');
  if (!b) return;
  b.blur();
  if (following) { liveNag(); return; }
  go(Number(b.dataset.seg));
});
// Пульт открыт — раз в минуту сообщаем серверу (иначе занятие группы закроется само через 5 минут тишины).
// Сервер отвечает, идёт ли занятие: если урок закончился сам (пульт молчал больше часа, ссылку открыли на другой день),
// «Эфир» не показываем — предлагаем «Начать трансляцию» (опоздание считается от неё; голосования и посещаемость — только на идущем уроке).
async function liveCheck() {
  if (!(TEACHER && liveRoom && (liveMode === 'live' || liveMode === 'free') && /^[a-z0-9]{8}$/.test(liveRoom))) return;
  try {
    const r = await liveFetch('/api/live/' + liveRoom + '/alive', 'POST', {});
    if (r.status === 401) { liveSent = ''; livePush(); } // плашка «Вход истёк»
    if (!r.ok) return;
    const d = await r.json();
    if (d.group === false) { if (!LIVE_NOGROUP) { LIVE_NOGROUP = true; render(false); } return; }
    if (d.meeting === null) { liveMode = 'ready'; liveSave(); liveLabel(); render(false); liveShow(); return; }
    classPlace(false);
    nobodyShow(d.nobody || []);
  } catch (e) { /* нет сети — следующий раз */ }
}
// 26.12: 5 минут урока, а из группы никто его не открыл — ученики, может быть, ждут не там. Пришёл хоть один — плашка уходит сама
const nobodyOff = new Set();
function nobodyShow(titles) {
  const list = PASSIVE ? [] : titles.filter((t) => !nobodyOff.has(t));
  let el = document.getElementById('nobodyHint');
  if (!list.length) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'nobodyHint'; el.className = 'proj-hint'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.innerHTML = '<span>' + esc(list.join(' и ')) + ': урок никто не открыл. Спросите, что у учеников на экране</span><button type="button" class="proj-x" aria-label="Закрыть">×</button>';
  el.querySelector('button').onclick = () => { list.forEach((t) => nobodyOff.add(t)); el.remove(); };
}
setInterval(liveCheck, 60_000);
// Экран «Отметьтесь в классе» с QR: рисуется только на этом компьютере, в трансляцию не уходит (web/app/checkin-qr.js)
function qrToggle() {
  if (document.getElementById('qrBtn').hidden) return;
  if (window.MLQR) { window.MLQR.toggle(liveRoom); return; }
  const sc = document.createElement('script');
  sc.src = '/app/checkin-qr.js';
  sc.onload = () => window.MLQR && window.MLQR.toggle(liveRoom);
  document.head.append(sc);
}
document.getElementById('qrBtn').addEventListener('click', (e) => { e.currentTarget.blur(); qrToggle(); });
// QR «Для гостей» (23.11): тот же экран QR, код постоянный — можно на проектор (web/app/checkin-qr.js, MLQR.guest)
function guestQr() {
  if (document.getElementById('guestQrBtn').hidden) return;
  if (window.MLQR) { window.MLQR.guest(liveRoom); return; }
  const sc = document.createElement('script');
  sc.src = '/app/checkin-qr.js';
  sc.onload = () => window.MLQR && window.MLQR.guest(liveRoom);
  document.head.append(sc);
}
document.getElementById('guestQrBtn').addEventListener('click', (e) => { e.currentTarget.blur(); guestQr(); });

scaleDeck();
window.addEventListener('resize', scaleDeck);
// встроенные браузеры (WhatsApp, Telegram) отдают размер окна не сразу и не всегда шлют resize — следим за размером рамки
if (window.ResizeObserver) new ResizeObserver(() => scaleDeck()).observe(deck.parentElement);
window.addEventListener('orientationchange', () => setTimeout(scaleDeck, 300));
document.addEventListener('visibilitychange', () => { if (!document.hidden) scaleDeck(); });
const hud = document.getElementById('hud');
let hudTimer;
window.addEventListener('mousemove', () => { hud.classList.add('visible'); clearTimeout(hudTimer); hudTimer = setTimeout(() => { if (!hud.matches(':hover')) hud.classList.remove('visible'); }, 2500); });
// ученик вернулся к уроку — продолжаем с того слайда, где остановился (если в ссылке не указан другой)
const OPENED_AT = location.hash; // слайд в адресе при открытии: перезагрузка вкладки или ссылка на слайд; пусто — урок открыли из кабинета (liveCatchUp)
if (!FOLLOW && (!location.hash || location.hash === '#1')) { try { const pos = Number(localStorage.getItem(POS_KEY)); if (pos > 0 && pos < slides.length) history.replaceState(null, '', '#' + (pos + 1)); } catch (e) { /* */ } }
if (!location.hash) history.replaceState(null, '', '#1');
current = fromHash();
if (QS.has('step')) state().step = Math.max(0, Math.min(maxStep(slides[current]), Number(QS.get('step')) || 0));
if (QS.has('open')) { state().open = true; render(false); } // снимки слайдов: «Заполните пропуски» с решением
render(true);
// трансляция: ученик сразу подключается; преподаватель после перезагрузки продолжает свой эфир
// поправка часов пришла позже первого состояния: берём его у сервера ещё раз, перерыв и таймер пересчитаются
if (STUDENT_LINK) { syncClock().then(() => { if (Math.abs(CLOCK) > 1500) liveSeq = 0; }); livePoll(); if (FOLLOW) { ablyTried = true; ablyConnect(LIVE, false); } }
else checkTeacher();
// Продолжили урок с другого ноутбука, а его часы отстают: номера состояний были бы меньше прежних, и ученики не шли за слайдом,
// пока часы не догонят (25.12). Начинаем с номера, который уже на сервере
async function liveCatchUp() {
  try {
    const r = await liveFetch('/api/live/' + liveRoom, 'GET');
    const x = r.ok ? (await r.json()).state || {} : {}, i = Number(x.slide);
    if (!Number(x.seq)) return;
    liveSeq = Math.max(liveSeq, Number(x.seq)); liveBase = Number(x.seq);
    // состояние от прежнего набора разминки (liveGo только что открыл урок заново): номера слайдов в нём другие
    if (typeof x.wk === 'string' && x.wk !== (L.warmupKey || '')) { recAsk(); return; }
    // 27.12: урок уже идёт, его открыли заново (другой ноутбук, закрытая вкладка) — продолжаем с того, что сейчас видят ученики:
    // слайд, шаг, открытые ответы, порядок вариантов, перерыв, батл. Раньше всех отбрасывало на обложку
    // номер слайда в адресе главнее, только если открыли ссылку. F5 и «Назад» в браузере на втором ноутбуке или в забытой вкладке:
    // номер там отставший, и он возвращал весь класс назад
    const stale = x.tab && performance.getEntriesByType('navigation')[0]?.type !== 'navigate';
    if (!slides[i] || (OPENED_AT && i !== current && !stale)) return;
    Object.entries(x.orders || {}).forEach(([k, o]) => { if (slides[k] && Array.isArray(o)) QUIZ_ORDER.set(slides[k], o); });
    await syncClock(); timerFrom(x);
    if (x.st && typeof x.st === 'object') store[i] = x.st;
    if (i !== current) go(i); else render(false);
    if (x.brk) breakFrom(x);
    if (!x.mode || x.mode === liveMode) liveSent = liveKey(liveSnapshot()); // режим отстал от урока: пусть уйдёт исправленным. Иначе это состояние с сервера: отправленное обратно, оно съедало следующее «дальше» на первом ноутбуке (27.12)
    if (x.cb) { CB.on = true; CB.v = x.cb; cbSet(await cbFetch('GET', '')); if (CB.on) cbLoop(true); }
  } catch (e) { /* нет сети — по своим часам */ }
}
// Преподаватель? (cookie кабинета) — открываем полную презентацию и продолжаем его трансляцию после перезагрузки
async function checkTeacher() {
  // урок, собранный движком-конструктором (страница /kit/, её отдаёт сервер только преподавателю): вид преподавателя
  // с заметками к слайдам, но без трансляции: вести урок по собранной презентации пока нельзя
  // по ссылке трансляции (?live=) собранная презентация идёт обычным путём трансляции: пульт, голосования, посещаемость
  if (L.kit && !QS.get('live')) {
    TEACHER = true; document.body.classList.add('is-teacher', 'is-kit'); presInit(); selfOff();
    // узкое окно (телефон, боковая панель): нижней панели со стрелками там нет, поэтому свои две кнопки.
    // «Дальше» сначала листает состояния слайда, потом переходит к следующему: весь урок проходится одной кнопкой.
    document.body.insertAdjacentHTML('beforeend', '<div class="kit-nav"><button type="button" id="kitPrev" aria-label="Предыдущий слайд">←</button><button type="button" id="kitCount"></button><button type="button" class="main" id="kitNext">Дальше →</button></div>');
    document.getElementById('kitCount').addEventListener('click', () => toggleOverlay('outlineOverlay'));
    document.getElementById('kitPrev').addEventListener('click', () => go(current - 1));
    document.getElementById('kitNext').addEventListener('click', () => { if ((state().step || 0) < maxStep(slides[current])) stepBy(1); else go(current + 1); });
    scaleDeck(); render(false); return;
  }
  let yes = false;
  if (ACCESS) { if (ACCESS.role !== 'teacher' || WANT_SELF) { if (SELF) selfTour(false); return; } yes = true; }
  else try {
    const r = await fetch('/api/teacher/me', { credentials: 'same-origin', cache: 'no-store' });
    if (r.ok) yes = !!(await r.json()).teacher;
    else yes = LOCAL_DEV && r.status === 404; // локальный сервер без API
  } catch (e) { yes = LOCAL_DEV; }
  if (!yes || WANT_SELF) { if (SELF) selfTour(false); return; } // ?self — преподаватель смотрит ровно как ученик: без своих кнопок и трансляции
  TEACHER = true;
  document.body.classList.add('is-teacher');
  // 02.12 (Кирилл: «чтобы не нужны были пояснения»): подсказки поверх презентации учителю сами не всплывают —
  // на титуле одна понятная кнопка «▶ Начать урок», остальное подписано в меню
  presInit();
  if (!WANT_SELF) { selfOff(); scaleDeck(); Object.keys(KEEP).forEach((k) => delete KEEP[k]); render(false); }
  if (ACCESS && ACCESS.code) { // открыли ссылку группы: пульт этой группы; если трансляция идёт — продолжаем её
    liveRoom = ACCESS.code; liveMode = ACCESS.mode || 'ready';
    liveSave(); liveLabel();
    if ((liveMode === 'live' || liveMode === 'free')) { await liveCatchUp(); liveClaim(); livePush(); ablyConnect(liveRoom, true); liveCheck(); }
    return;
  }
  try { const saved = JSON.parse(sessionStorage.getItem(LIVE_KEY) || 'null'); if (saved && saved.code) { liveRoom = saved.code; liveMode = ['free', 'ready', 'closed'].includes(saved.mode) ? saved.mode : 'live'; liveLabel(); if ((liveMode === 'live' || liveMode === 'free')) { livePush(); ablyConnect(liveRoom, true); liveCheck(); } } } catch (e) { /* */ }
}

// ───────── Самопроверка: ?contrast — контраст текста с фоном (WCAG: 4.5 обычный, 3 крупный) на всех слайдах и шагах в обеих темах.
// Открытые состояния: все карточки, ответ на вопрос, исправление. Приглушённое намеренно (opacity < .95) не проверяем.
if (QS.has('contrast')) document.fonts.ready.then(async () => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (t, b) => ({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 });
  const bgOf = (el) => { const chain = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) chain.push(c); if (c && c.a >= 1) break; } let bg = parse(getComputedStyle(deck).backgroundColor) || { r: 11, g: 12, b: 16, a: 1 }; if (bg.a < 1) bg = { r: 11, g: 12, b: 16, a: 1 }; for (let i = chain.length - 1; i >= 0; i--) bg = blend(chain[i], bg); return bg; };
  const dimmed = (el) => { for (let e = el; e && e !== stage; e = e.parentElement) if (parseFloat(getComputedStyle(e).opacity) < 0.95) return true; return false; };
  const bad = new Map();
  const check = (tag) => stage.querySelectorAll('*').forEach((el) => {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !el.offsetWidth || dimmed(el)) return;
    const cs = getComputedStyle(el); const fg = parse(cs.color); if (!fg || cs.visibility === 'hidden') return;
    const bg = bgOf(el), f = blend(fg, bg), a = lum(f), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 19 && parseInt(cs.fontWeight, 10) >= 700);
    if (ratio < (big ? 3 : 4.5)) { const key = tag.split(' ')[0] + ' ' + el.tagName.toLowerCase() + '.' + [...el.classList].join('.') + ' ' + cs.color + ' на rgb(' + [bg.r, bg.g, bg.b].map(Math.round).join(', ') + ')'; if (!bad.has(key)) bad.set(key, tag + ' ' + ratio.toFixed(2) + ' «' + el.textContent.trim().slice(0, 30) + '»'); }
  });
  for (const theme of ['light', 'dark']) {
    document.body.classList.toggle('light', theme === 'light');
    for (let i = 0; i < slides.length; i++) {
      current = i; delete store[i];
      const s = slides[i], st = state();
      if (s.type === 'guess') st.open = Object.fromEntries(L.guess[s.demo || 'main'].items.map((_, k) => [k, true]));
      if (s.type === 'quiz') st.answer = s.correct === 0 ? 1 : 0;
      if (s.type === 'bugs') st.open = Object.fromEntries((L.bugs || []).map((_, k) => [k, true]));
      for (let k = 0; k <= maxStep(s); k++) { st.step = k; render(false); check(theme + ' #' + (i + 1) + (maxStep(s) ? ' шаг ' + (k + 1) : '')); }
    }
  }
  window.__contrast = [...bad.entries()].map(([k, v]) => v + ' :: ' + k);
  document.body.dataset.contrast = JSON.stringify(window.__contrast);
  document.title = 'CONTRAST ' + window.__contrast.length;
});

// ───────── Самопроверка: ?scan — пройти все слайды и шаги в обеих темах и найти обрезку
if (QS.has('scan')) document.fonts.ready.then(() => {
  document.body.classList.add('scan');
  const problems = [], warnings = [];
  const check = (tag) => {
    const slide = stage.querySelector('.slide'), sr = slide.getBoundingClientRect();
    slide.querySelectorAll('*').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || el.classList.contains('art-glow')) return;
      const name = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '');
      // внутри прокрутки (код на телефоне листается вбок) — не «вылезает»
      let scrolled = false;
      for (let a = el.parentElement; a && a !== slide; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll') { scrolled = true; break; } }
      if (!scrolled && (r.right > sr.right + 2 || r.bottom > sr.bottom + 2 || r.top < sr.top - 2 || r.left < sr.left - 2)) problems.push(tag + ' вылезает: ' + name);
      const cs = getComputedStyle(el);
      const hid = cs.overflow !== 'visible' || cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis';
      // прокручиваемое (overflow auto/scroll) — не обрезано: его можно пролистать
      const canY = cs.overflowY === 'auto' || cs.overflowY === 'scroll', canX = cs.overflowX === 'auto' || cs.overflowX === 'scroll';
      if (hid && ((el.scrollHeight > el.clientHeight + 3 && !canY) || (el.scrollWidth > el.clientWidth + 2 && !canX)) && !el.matches('.code-pre, iframe, .browser, .pv, .slide, .stage, [data-scan-skip]') && !el.closest('.code-pre')) problems.push(tag + ' обрезано: ' + name + ' «' + el.textContent.trim().slice(0, 30) + '»');
    });
    slide.querySelectorAll('.code-pre').forEach((p) => { if (p.style.overflow === 'auto') warnings.push(tag + ' код прокручивается (' + p.style.fontSize + ')'); });
  };
  for (const theme of ['light', 'dark']) {
    document.body.classList.toggle('light', theme === 'light');
    for (let i = 0; i < slides.length; i++) {
      current = i;
      delete store[i];
      const s = slides[i], st = state();
      if (s.type === 'guess') st.open = Object.fromEntries(L.guess[s.demo || 'main'].items.map((_, k) => [k, true]));
      if (s.type === 'quiz') st.answer = s.correct === 0 ? 1 : 0;
      for (let k = 0; k <= maxStep(s); k++) { st.step = k; render(false); check(theme + ' #' + (i + 1) + (maxStep(s) ? ' шаг ' + (k + 1) : '')); }
    }
  }
  const uniq = (a) => [...new Set(a)];
  window.__scan = { problems: uniq(problems), warnings: uniq(warnings) };
  document.title = (problems.length ? 'SCAN ✗ ' + uniq(problems).length : 'SCAN ✓') + ' · ' + FULL;
  document.body.dataset.scan = JSON.stringify(window.__scan);
  document.body.classList.add('light');
  current = 0; render(true);
});
