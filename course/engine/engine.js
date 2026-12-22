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
  if (/^[a-z0-9]{4,12}$/.test(saved) && new URLSearchParams(location.search).get('live') !== saved) { location.replace(location.pathname + '?live=' + saved + location.hash); throw new Error('Переход по ссылке группы'); }
  document.body.innerHTML = '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;font:500 18px/1.5 Inter,system-ui,sans-serif;text-align:center;background:#f6f6f1;color:#101114">'
    + '<div><h1 style="font-size:30px;margin:0 0 10px">Урок открывается по ссылке от преподавателя</h1><p style="margin:0 0 18px;color:#6b6f7b">Ссылку на урок присылает преподаватель — обычно она есть в материалах урока.</p>'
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
};
const TR = TRACKS[L.track] || TRACKS.js;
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
  + menuRow('liveBtn', 'live', 'Урок группы', 'Начать и закончить урок, отпустить на практику, ссылка для учеников', '')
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
  document.addEventListener('fullscreenchange', () => document.body.classList.toggle('is-full', !!document.fullscreenElement));
  show();
})();
// подпись разработчика в мобильной версии (там нижней панели нет)
document.querySelector('.viewport').insertAdjacentHTML('beforeend', '<div class="m-credit">' + msCredit() + '</div>');
// ───────── Режим «Пройти урок самому» (?self): пояснение к каждому слайду рядом со слайдом
let SELF = false;
// урок для трансляции и ссылок: у второго занятия растянутой группы свой (htmlx/02), у остальных — трек и номер
const LID = L.lid || L.track + '/' + String(L.n).padStart(2, '0');
const KIT_PAGE = location.pathname.startsWith('/kit'); // страница собранной движком презентации учителя: /kit/?l=…
const MAT = '/' + LID + '/materials/'; // файлы урока: шпаргалка, практика, домашнее задание
// Домашнее задание и сдача работ — в кабинете ученика (22.12, SPEC.md §7.35; Кирилл: «чтобы не в презентациях это было, а с lms полностью
// связано»): ДЗ открывается там после теста урока на все верные ответы; самостоятельное с урока сдаётся там же архивом или файлами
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
const isMobileScreen = () => innerWidth < 700 && innerHeight > innerWidth;
// ───────── Трансляция урока: преподаватель ведёт (кнопка «Трансляция»), у учеников по ссылке ?live=<код>
// слайды и всё, что открыто на слайде (ответы, шаги, исправления), повторяют экран преподавателя.
const LIVE = ACCESS ? ACCESS.code || '' : new URLSearchParams(location.search).get('live') || '';
const STUDENT_LINK = ACCESS ? ACCESS.role === 'student' && !!ACCESS.code : /^\d{4}$/.test(LIVE);
// ученик следует за преподавателем, пока урок не начался или идёт объяснение; после — урок «сам»
const FOLLOW = STUDENT_LINK && (!ACCESS || ACCESS.mode === 'ready' || ACCESS.mode === 'live');
// тест урока: пришли по ссылке группы — код группы идёт дальше (ученик выбирает себя из списка группы)
const QUIZ_URL = '/quiz/?lesson=' + LID + (STUDENT_LINK && LIVE ? '&g=' + encodeURIComponent(LIVE) : '');
// на время объяснения сервер отдал урок без ответов — ответы приходят с нажатиями преподавателя, полный урок — на практике и после
let STRIPPED = !!(ACCESS && ACCESS.role === 'student' && FOLLOW);
if (ACCESS && ACCESS.role === 'student' && ACCESS.code) { try { localStorage.setItem(LINK_KEY, ACCESS.code); } catch (e) { /* */ } }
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
  guess: 'Сначала ответьте про себя, потом кликните по карточке — откроется ответ.',
  bugs: 'Задачи — кнопками сверху. Прочитайте проблему и вопрос, ответьте сами, потом нажмите «Показать исправление».',
  glossary: 'Прочитайте русский термин и вспомните английский — так говорят в документации и в команде.',
  chars: 'Выбирайте выражения — подсветятся символы, которые каждое берёт.',
  shelf: 'Нажимайте методы — смотрите, куда встаёт элемент и что метод возвращает.',
  grid: 'Нажимайте <b>Пробел</b> или кнопку шага — сетка меняется, номера линий видны сверху.',
  page: 'Нажимайте варианты — смотрите, как меняется страница.',
  layers: 'Нажимайте <b>Пробел</b> или кнопку шага и до нажатия угадывайте, где окажется элемент.',
  widths: 'Нажимайте <b>Пробел</b> или кнопку шага — меняется ширина экрана. Угадывайте, какие правила @media сработают.',
  belt: 'Нажимайте <b>Пробел</b> или кнопку шага — элементы по одному заходят в функцию. Угадывайте результат до нажатия.',
  try: 'Откройте VS Code: перепишите данные слева, напишите код по заданию и сверьте консоль с «Проверкой». Только потом откройте решение.',
  unpack: 'Выбирайте шаблоны — до нажатия угадывайте, что попадёт в каждую переменную.',
  send: 'Нажимайте <b>Пробел</b> или кнопку шага и до нажатия угадывайте, что уйдёт на сервер.',
  play: 'Нажимайте кнопки и смотрите, что появляется в консоли.',
  dom: 'Нажимайте <b>Пробел</b> или кнопку шага и следите за страницей и деревом.',
  tree: 'Нажимайте <b>Пробел</b> или кнопку шага и следите за деревом.',
};
function selfPanel(s) {
  const el = document.getElementById('selfText');
  if (!el) return;
  const part = s.practice, links = [];
  if (s.type === 'practice') links.push(['↓ Скачать ZIP', '/' + LID + '/materials/' + part + '.zip'], ['Открыть ТЗ', '/view/?l=' + LID + '&p=' + part]);
  if (s.type === 'summary') links.push(['Шпаргалка целиком', '/' + LID + '/materials/SUMMARY.md']);
  if (s.type === 'practice' && part === 'joint') links.push(['Сдать в кабинете', CABINET]);
  if (s.type === 'end') links.push(['Пройти тест урока', QUIZ_URL], ['Домашнее задание в кабинете', CABINET]);
  const text = (s.type === 'type' ? typeSelf() : s.self) || (s.type === 'cover' ? 'Это урок для самостоятельного прохождения. Справа — пояснение к каждому слайду. Листайте кнопкой «Дальше» или стрелкой →.' : '');
  // у слайда нет своего пояснения — подсказка, что делать (панель не остаётся пустой)
  const steps = maxStep(s), step = state().step || 0;
  const hint = text || (steps > 0
    ? 'Этот слайд показывается по шагам. Нажимайте «Дальше» — код меняется по одной строке, а рядом сразу видно, что получилось. До нажатия попробуйте угадать результат.'
    : 'Рассмотрите слайд и нажмите «Дальше».');
  el.innerHTML = '<button type="button" class="self-help" aria-label="Подсказки: что здесь и зачем">?</button><small class="self-kicker">Слайд ' + (current + 1) + ' из ' + slides.length + (s.section ? ' · ' + esc(s.section) : '') + (steps > 0 ? ' · шаг ' + (step + 1) + ' из ' + (steps + 1) : '') + '</small>'
    + (hint ? '<div class="self-text">' + String(hint).split('\n\n').map((x) => '<p>' + rich(x) + '</p>').join('') + '</div>' : '')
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
const JS_RE = new RegExp('(' + JSX_TAG + '\\/\\/.*$|"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'|`[^`]*`|\\b(?:' + KW + ')\\b|\\b(?:' + MT + ')\\b|\\b\\d+(?:\\.\\d+)?\\b|===|!==|\\*\\*=?|\\+\\+|--|[+\\-*/%]=|=>|>=|<=|&&|\\|\\||\\?\\?|[+\\-*/%=<>!?])', 'g');
const KW_RE = new RegExp('^(' + KW + ')$'), MT_RE = new RegExp('^(' + MT + ')$');
function hlJS(line) {
  // многострочный текст красим построчно — иначе комментарий // в первой строке не распознаётся
  if (String(line).includes('\n')) return String(line).split('\n').map(hlJS).join('\n');
  return String(line).split(JS_RE).map((t) => {
    if (!t) return '';
    if (/^\/\//.test(t)) return tok(t, 'comment');
    if (JSX_TAG && /^(<\/?([A-Za-z]|$)|\/>$)/.test(t)) return tok(t, 'jsxtag');
    if (/^["'`]/.test(t)) return tok(t, 'string');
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
const hl = (line, lang) => (lang === 'sh' ? hlSH(line) : lang === 'html' ? hlHTML(line) : lang === 'css' ? hlCSS(line) : hlJS(line));
// команда терминала в тексте («git add», «cd ..») — как в окне терминала, без «$»
const SH_RE = /^(git|cd|pwd|ls|echo|mkdir|grep)( |$)/;
function inlineCode(t) { t = String(t); return '<code class="ic">' + (/^<[a-zA-Zа-яА-ЯёЁ/!]/.test(t) ? hlHTML(t) : SH_RE.test(t) ? hlSH('$ ' + t).replace(/^<span class="token operator">\$<\/span> /, '') : hlJS(t)) + '</code>'; }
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
const leadOf = (s) => (!s.lead ? s.lead : following ? FOLLOW_LEAD.reduce((t, [re, to]) => t.replace(re, to), s.lead) : SELF ? SELF_LEAD.reduce((t, [re, to]) => t.replace(re, to), s.lead) : s.lead);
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
      + (e.links === false ? '' : '<div class="buttons"><a class="primary" href="' + QUIZ_URL + '" target="_blank" rel="noopener">Тест урока</a>' + cabinetBtn('Домашнее задание в кабинете ↗') + '</div>')
      + (e.next ? '<p class="lesson-note">Дальше: ' + esc(e.next) + '</p>' : '') + '</div></div>';
  }
  // Финал-эталон: те же цели, что на обложке, — «Проверьте себя». Не уверены — кнопка ведёт к слайду темы (goal[1] = id слайда).
  if (L.cover.goals) {
    const at = (id) => slides.findIndex((x) => x.id === id);
    return '<div class="closing check"><span class="tag">' + (L.look === 'pill' ? esc(TR.name) + ' #' + NO + ' · итог' : esc(TR.name.toUpperCase()) + ' #' + NO + ' / ИТОГ') + '</span><h1>' + (e.h1 || 'Проверьте себя') + '</h1><p>' + rich(e.p || 'Прочитайте каждый пункт и ответьте себе честно: получится сделать это без подсказки? Не уверены — вернитесь к слайду.') + '</p>'
      + '<ol class="check-list">' + L.cover.goals.map((g, i) => { const k = Array.isArray(g) ? at(g[1]) : -1; return '<li><span>' + (i + 1) + '</span><div>' + rich(goalText(g)) + '</div>' + (k >= 0 ? '<button class="secondary" data-action="goto" data-value="' + k + '">К слайду ' + (k + 1) + '</button>' : '') + '</li>'; }).join('') + '</ol>'
      + (e.links === false ? '' : '<div class="buttons" style="justify-content:center"><a class="primary" href="' + QUIZ_URL + '" target="_blank" rel="noopener">Тест урока</a>' + cabinetBtn('Домашнее задание в кабинете ↗') + '<a class="secondary" href="' + MAT + 'SUMMARY.md" download>↓ Шпаргалка</a></div>')
      + (e.next ? '<p class="lesson-note">Дальше: ' + esc(e.next) + '</p>' : '') + '</div>';
  }
  return '<div class="closing"><div class="closing-mark">{ }</div><span class="tag">' + esc(TR.name.toUpperCase()) + ' #' + NO + ' / ГОТОВО</span><h1>' + e.h1 + '</h1><p>' + esc(e.p) + '</p><div class="end-tags">' + e.tags.map((t) => '<span>' + esc(t) + '</span>').join('') + '</div>'
    + (e.links === false ? '' : '<div class="buttons" style="justify-content:center"><a class="primary" href="' + QUIZ_URL + '" target="_blank" rel="noopener">Тест урока</a>' + cabinetBtn('Домашнее задание в кабинете ↗') + '<a class="secondary" href="' + MAT + 'SUMMARY.md" download>↓ Шпаргалка</a></div>')
    + (e.next ? '<p class="lesson-note">Дальше: ' + esc(e.next) + '</p>' : '') + '</div>';
}
const viewUrl = (p) => '/view/?l=' + L.track + '/' + pad(L.n) + '&p=' + p;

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
  const after = '<div class="quiz-after" data-fix="разбор">' + (answered ? '<div class="feedback ' + (st.answer === s.correct ? '' : 'warn') + ' held">' + '<span class="fb-text">' + (st.answer === s.correct ? '✓ Верно. ' : 'Не совсем. ') + rich(s.explain) + '</span>' + ghost + '</div>' + again : idle) + '</div>';
  const bar = pollBar(s, st);
  const my = pollMine(st);
  const n = s.choices.length, cols = n === 3 ? 3 : 2; // варианты без кода стоят плитками во всю ширину слайда: четыре это два ряда по два
  const options = '<div class="quiz-options" data-fix="варианты"' + (s.code ? '' : ' style="--cols:' + cols + ';--rows:' + Math.ceil(n / cols) + '"') + '>' + quizOrder(s).map((i, pos) => '<button class="answer-option ' + (answered ? (i === s.correct ? 'correct' : i === st.answer ? 'wrong' : '') : '') + (my !== null && my === i ? ' mine' : '') + (st.poll && st.poll.closed && st.poll.dist ? ' has-dist' : '')
    + '" data-action="answer" data-value="' + i + '"><b>' + String.fromCharCode(65 + pos) + '</b>' + esc(s.choices[i]) + pollDist(st, i) + '</button>').join('') + '</div>';
  const question = '<h2 class="quiz-question">' + esc(s.question) + '</h2>';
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
  const hint = F ? '<div class="focus-hint"><b>' + (k + 1) + ' / ' + F.length + '</b> ' + (k < F.length - 1 ? 'Пробел — следующая часть' : 'все части разобраны') + '</div>' : '';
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
    + (st.open && st.mine !== undefined ? '<div class="try-mine"><b>Ваш вариант</b><pre>' + esc(st.mine) + '</pre></div>' : '')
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
  const mark = step.sel ? 'try{var L=document.querySelectorAll(' + JSON.stringify(step.sel) + ');var A=' + (step.all ? 'L.length' : 'Math.min(1,L.length)') + ';for(var i=0;i<A;i++){L[i].classList.add("__hl");' + (step.all ? 'L[i].setAttribute("data-n",i);' : '') + '}}catch(e){}' : '';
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
  if (!m || !m.__ml) return;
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
let TYPE_ITEMS = null;
function typeItems() {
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
  const items = typeItems(), it = items[Math.min(st.tyi || 0, Math.max(0, items.length - 1))];
  if (!it) return head(s);
  // у преподавателя подписи нет (02.12): что происходит, видно по самому слайду, а высота нужна плиткам учеников
  return '<div class="intro"><span class="tag">' + labelOf({ tag: 'печатаем · ' + it.tag }, current) + '</span><h2>' + it.title + '</h2>'
    + (typeLead() ? '' : '<p>Код из этой темы: печатайте прямо поверх бледного.</p>') + '</div>';
}
// пояснение слайда — одно на все уроки (в уроках осталось «в поле под ним»)
function typeSelf() { return 'Печатайте прямо поверх бледного кода, пока идёт время: набранное загорается цветами кода, ошибка — красным. Отступы в начале строк можно не ставить, исправлять — Backspace. Вставить готовый код не получится. Результат — знаков в минуту: в следующий раз сравните с собой.'; }
const TYPE_LANG = { js: 'JavaScript', css: 'CSS', html: 'HTML', sh: 'Терминал' };
// строки typePaint — в строки окна с номерами (подсветка закрывается в конце каждой строки, перевод строки внутри разметки не бывает)
const typeLines = (code, typed, lang) => typePaint(code, typed, lang).split('\n').map((l, n) => '<span class="code-line"><span class="line-no">' + (n + 1) + '</span><span>' + (l || ' ') + '</span></span>').join('');
function typeEditor(it, typed, cls, inner, foot) {
  const cap = it.file || (it.lang === 'html' ? 'index.html' : it.lang === 'css' ? 'style.css' : it.lang === 'sh' ? 'Terminal' : TR.file);
  return '<div class="code-window tp-ed' + (it.lang === 'sh' ? ' is-term' : '') + cls + '" id="tpEd"><div class="code-head"><span><span class="dots"><i></i><i></i><i></i></span></span><span>' + esc(cap) + '</span></div>'
    + '<div class="tp-body"><pre class="code-pre tp-code' + (typed === null ? '' : ' tp-typing') + '" id="tpCode" aria-hidden="' + (typed !== null) + '">' + typeLines(it.code, typed, it.lang) + '</pre>' + (inner || '') + '</div>' + (foot || '') + '</div>';
}
// полоса внизу окна, как в VS Code: где курсор, ошибки, язык; до «Старт» — что делать
function typeStatus(it, lead) {
  // 01.12: вторая подсказка — клавиатура осталась на русском (на телефоне язык меняют на самой клавиатуре, сочетаний клавиш там нет)
  if (TYPE.warn) return '<span class="tp-warn">' + (TYPE.warn === 'ru' ? 'Русская раскладка: переключите на английскую' + (matchMedia('(pointer: coarse)').matches ? '' : ' (Windows: Alt+Shift, Mac: Ctrl+Пробел)') : 'Вставлять нельзя — только печатать') + '</span><span>' + TYPE_LANG[it.lang] + '</span>';
  if (!lead && !TYPE.res[TYPE.i]) return '<span>' + (following ? 'Прочитайте код. Время пойдёт по «Старт» преподавателя' : 'Прочитайте код и нажмите «Старт»') + '</span><span>' + TYPE_LANG[it.lang] + '</span>';
  const rows = typeNorm(TYPE.text).split('\n');
  return '<span>Стр. ' + rows.length + ', стлб. ' + (rows[rows.length - 1].length + 1) + '</span><span>' + (TYPE.errors ? 'Ошибок: ' + TYPE.errors : 'Без ошибок') + '</span><span>' + TYPE_LANG[it.lang] + '</span>';
}
function typeView(s, st) {
  const items = typeItems();
  if (!items.length) return '<p class="tp-none">В объяснениях этого урока нет кода для набора.</p>';
  const i = Math.min(st.tyi || 0, items.length - 1), it = items[i];
  if (typeLead()) return typeLeadView(st, i, it, items);
  const run = following ? st.tyRun || '' : '';
  if (TYPE.i !== i || (following && TYPE.run !== run)) { // другой код или новый запуск у преподавателя — с чистого листа
    if (TYPE.i === i) delete TYPE.res[i];
    Object.assign(TYPE, { i, run, text: '', at: following && run ? Date.now() : 0, errors: 0, sentAt: 0, warn: false }); // warn: подсказка прошлого кода на новый не переезжает (01.12)
  }
  const lead = following ? !!run : !!TYPE.at, sec = following ? typeSec(st, i) : it.sec;
  const res = TYPE.res[i];
  const left = TYPE.at ? Math.max(0, sec - Math.floor((Date.now() - TYPE.at) / 1000)) : sec;
  const ctrl = following ? '<span class="tp-wait">' + (res ? 'Готово. Ждём следующий код от преподавателя' : run ? 'Печатайте' : 'Преподаватель нажмёт «Старт»') + '</span>'
    : (lead || res ? '' : '<button class="primary" data-action="type-start">Старт</button>')
      + (i < items.length - 1 ? '<button class="secondary" data-action="type-next">Следующий код</button>' : '');
  return '<div class="tp-wrap">' + typeTop(items, i, it, formatTime(left), left <= 10 && lead && !res, (k) => !!TYPE.res[k])
    + typeEditor(it, TYPE.text, (lead && !res ? ' on' : '') + (res ? ' done' : ''),
      '<textarea class="tp-in" id="tpIn" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" translate="no" data-gramm="false" aria-label="Наберите код, который показан выше" maxlength="' + (it.code.length + 40) + '"' + (lead && !res ? '' : ' readonly') + '>' + esc(TYPE.text) + '</textarea>',
      '<div class="tp-status" id="tpStatus" aria-live="polite">' + typeStatus(it, lead) + '</div>')
    + '<div class="buttons tp-bar">' + (res ? '<span class="tp-res" id="tpRes">' + typeResText(res) + '</span>' : '<span class="tp-res" id="tpRes"></span>') + ctrl + '</div></div>';
}
const typeDots = (items, i, done) => '<span class="tp-dots" aria-label="Код ' + (i + 1) + ' из ' + items.length + '">'
  + items.map((x, k) => '<span class="tp-dot' + (k === i ? ' now' : '') + (done(k) ? ' done' : '') + '" title="' + esc(x.section) + '">' + (k + 1) + '</span>').join('') + '</span>';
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
  const next = i < items.length - 1 ? '<button class="' + (ph === 'over' ? 'primary' : 'secondary') + '" data-action="type-next">Следующий код</button>' : '';
  return '<div class="tp-wrap tp-lead">'
    + '<div class="tp-ctl">' + typeClock(formatTime(left), ph === 'run' && left <= 10) + pick + typeDots(items, i, (k) => k < i) + '<div class="buttons tp-bar">' + main + next + '</div></div>'
    + (liveRoom ? '<div class="tp-board" id="tpBoard" aria-live="polite">' + typeBoardHtml(st) + '</div>'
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
function typePaint(code, typed, lang) {
  const want = typeNorm(code), got = typed === null ? null : typeNorm(typed);
  let k = 0, out = '';
  const cls = (n) => (got === null ? '' : n < got.length ? (got[n] === want[n] ? 'ok' : 'bad') : n === got.length ? 'cur' : 'w');
  for (const line of String(code).split('\n')) {
    const pad = line.match(/^\s*/)[0];
    out += esc(pad);
    const html = hl(line.slice(pad.length), lang || 'js');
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
  if (!typeItems().length) return;
  if (typeLead()) {
    const i = Math.min(st.tyi || 0, typeItems().length - 1);
    if (typePhase(st, i) === 'run') TYPE.tick = setInterval(() => {
      const left = Math.max(0, typeSec(st, i) - Math.floor((Date.now() - st.tyAt) / 1000)), t = document.getElementById('tpTime');
      if (t) { t.textContent = formatTime(left); t.classList.toggle('low', left <= 10); }
      if (!left) { clearInterval(TYPE.tick); if (slides[current].type === 'type') render(false); } // «Время вышло», «Ещё раз»
    }, 250);
    typeGridFit();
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
  const repaint = () => { document.getElementById('tpCode').innerHTML = typeLines(it.code, TYPE.text, it.lang); const b = document.getElementById('tpStatus'); if (b) b.innerHTML = typeStatus(it, true); };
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
        const ch = need === '"' && '“”„«»'.includes(c) ? '"' : need === "'" && '‘’‚'.includes(c) ? "'" : c;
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
function typeFinish(done) {
  const i = TYPE.i, it = typeItems()[i];
  if (TYPE.res[i] || !TYPE.at) return;
  clearInterval(TYPE.tick); clearTimeout(TYPE.sendT);
  const { right, of } = typeRight(it);
  const ms = Math.max(1000, Date.now() - TYPE.at);
  const r = { cpm: Math.round(right / (ms / 60000)), errors: TYPE.errors, done, ms, chars: right, of };
  TYPE.res[i] = r;
  render(false);
  if (!LIVE || TEACHER) return; // без ссылки группы — результат только на этом устройстве
  fetch('/api/live/' + LIVE + '/typing', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
    body: JSON.stringify({ device: typeDevice(), lesson: LID, item: i, run: following ? TYPE.run : '', code: it.code, chars: r.chars, of: r.of, errors: r.errors, ms: r.ms, done }) })
    .then((x) => (x.ok ? x.json() : null)).then((d) => { if (d && d.prev) { r.prev = d.prev; if (slides[current].type === 'type' && TYPE.i === i) { const el = document.getElementById('tpRes'); if (el) el.innerHTML = typeResText(r); } } }).catch(() => { /* не записалось — результат остался на экране */ });
}
// преподаватель: кто из присутствующих сколько набрал — раз в 2 секунды, пока слайд открыт
function typeBoardWatch(delay) {
  clearTimeout(TYPE.bw);
  TYPE.bw = setTimeout(async () => {
    if (slides[current].type !== 'type' || !liveRoom || !typeLead()) return;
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
  const cmt = (v, t) => (lang(v) === 'sh' ? ['# ', ''] : lang(v) === 'css' ? ['/* ', ' */'] : lang(v) === 'html' ? ['&lt;!-- ', ' --&gt;'] : ['// ', '']).join(t);
  const fileCard = ([val, ans, cls, q, why], i) => {
    const lines = String(val).split('\n'), on = !!st.open[i];
    const qHtml = esc(q).replace(/`([^`]+)`/g, '<b class="gq-var">$1</b>') + ' <b class="gf-ans ty-' + (cls || 'number') + (on ? '' : ' gf-hide') + '"' + (on ? '' : ' aria-hidden="true"') + '>→ ' + esc(ans) + '</b>';
    return '<button class="guess-card gfile has-q ' + focus(i) + (why ? 'has-why ' : '') + (on ? 'open ty-' + (cls || 'number') : '') + '" data-action="guess" data-value="' + i + '"' + (i === act ? ' aria-current="step"' : '') + '>'
      + '<span class="gf-head"><span class="dots"><i></i><i></i><i></i></span><span class="gf-name">' + esc(g.file || { css: 'style.css', html: 'index.html', js: TR.lang === 'js' ? TR.file : 'script.js', sh: 'Terminal' }[lang(val)]) + '</span><span class="gf-state">' + (on ? '✓' : '?') + '</span></span>'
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
      return '<div class="conv-row"><code class="conv-expr">' + hlJS(expr.replace(new RegExp('(?<!\\.)\\b' + (d.var || 'x') + '\\b(\\.)?', 'g'), (m, dot) => (dot && /^-/.test(label) ? '(' + label + ')' : label) + (dot || ''))) + '</code><span class="conv-arrow">→</span><code class="conv-res">' + hlJS(shown) + '</code>' + badge(type, type) + '<span class="conv-note">' + esc(note || '') + '</span></div>';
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
const RUN = { ts: 'npm start', node: 'npm start', nest: 'npm start', react: 'npm run dev' };
// Практика урока (joint) — каждый делает сам по шагам ТЗ, преподаватель ходит и помогает; дополнительное задание (solo) — для тех,
// кто сделал практику, без своих минут (27.11, Кирилл: «ВМЕСТЕ, чтобы была самостоятельной, а САМИ дополнительным заданием»;
// SPEC.md §7.23). Имена частей joint и solo прежние: по ним записаны попытки учеников
// Практика в браузере (SPEC.md §7.27): задание, код и результат на одной странице, «Проверить» — та же автопроверка.
// Есть у практик с автопроверкой, кроме Git (его делают в терминале). По коду трансляции попытка записывается за учеником
const liveOk = (part) => !!(PCHECK && PCHECK[part] && PCHECK[part].mode !== 'git');
const practiceUrl = (part) => '/practice/?l=' + LID + '&p=' + part + (LIVE ? '&code=' + encodeURIComponent(LIVE) : '');
const liveBtn = (part, cls) => (liveOk(part) ? '<a class="' + (cls || 'secondary') + '" href="' + practiceUrl(part) + '" target="_blank" rel="noopener">Делать в браузере ↗</a>' : '');
function practiceFlow(part) {
  const run = RUN[L.track];
  // HTML и JavaScript: в браузере всё сразу видно; TypeScript остаётся в VS Code: там проверка типов (npm run check), ради неё урок
  if (!run && liveOk(part)) return ['Нажмите <b>«Делать в браузере»</b>: задание, код и результат на одной странице', 'Шаг ТЗ → код → результат справа обновляется сам → сверьте с «Проверьте»', 'Сделали шаг: <b>«Проверить»</b>, у шага появится ✓. Удобнее в VS Code: скачайте ZIP'];
  return run
    ? ['Скачайте задание и откройте папку в <b>VS Code</b>', 'В терминале VS Code один раз: <b>npm install</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>' + run + '</b> → сверьте с «Проверкой»']
    : ['Скачайте задание и откройте папку в <b>VS Code</b>', 'Откройте <b>index.html</b> в браузере, консоль: <b>F12 → Console</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверьте с «Проверкой»'];
}
function practice(s, st) {
  const p = L.practice[s.practice], joint = s.practice === 'joint', extra = s.practice === 'solo';
  pcheckLoad();
  if (TEACHER && liveRoom && PCHECK && PCHECK[s.practice]) setTimeout(pcLiveStart, 0);
  const remaining = st.remaining ?? s.minutes * 60;
  return '<div class="practice-layout"><div class="task-list"><div class="pane-heading">Шаг → что пишем → ' + (joint ? 'повторяем / новое' : 'подсказка') + '<span>' + esc(p.files) + '</span></div>'
    + p.tasks.map((x, i) => '<div class="task-step pr-row m-keep"><i>' + pad(i + 1) + '</i><div class="pr-btn">' + esc(x[0]) + '</div>' + inlineCode(x[1]) + '<div class="pr-ret">→ ' + esc(x[2]) + '</div></div>').join('')
    + '<div class="tip">' + (p.tip || (joint && !SELF ? '<b>Каждый делает сам</b>, шаг за шагом по ТЗ. Сделали шаг: сверились с «Проверьте:» и нажали «Проверить работу». Преподаватель ходит по классу и помогает.' : null) || 'В файлах — только <b>ТЗ в комментариях</b>: что сделать, зачем и ' + ((L.track === 'html' || L.track === 'git') ? '«Проверьте:» — что увидеть на странице' : '«Проверка»') + '. Код пишем сами под каждым пунктом.') + '</div></div>'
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
  const buttons = '<div class="buttons sum-actions"><a class="primary" href="' + MAT + 'SUMMARY.md" download>↓ Шпаргалка .md</a><button class="secondary" data-action="print">Печать / PDF</button></div>';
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
  // телефон: сообщение, в котором неверное слово подчёркнуто волной
  phone: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<rect x="131" y="17" width="146" height="236" rx="28" style="fill:' + SHADOW + '"/><rect x="124" y="10" width="146" height="236" rx="28" fill="#3a3550"/>'
    + '<rect x="134" y="30" width="126" height="196" rx="14" fill="' + PAPER + '"/>'
    // rows (01.12, HTML&CSS #12 «меню на телефоне»): на экране страница-список одной колонкой — [[название, цена]] под заголовком title
    + (o.rows ? svgT(197, 62, o.title || 'МЕНЮ', { size: 15, w: 800, anchor: 'middle' }) + o.rows.map(([a, b], i) => '<rect x="144" y="' + (76 + i * 42) + '" width="106" height="34" rx="8" fill="#ece8f6"/>' + svgT(154, 99 + i * 42, a, { size: 15 }) + svgT(240, 99 + i * 42, b, { size: 15, w: 800, anchor: 'end' })).join('')
      : '<rect x="146" y="58" width="96" height="40" rx="14" style="fill:var(--ml-brand)"/>' + svgT(158, 84, o.hello || 'Привет!', { fill: '#fff', size: 17 })
      + '<rect x="146" y="110" width="104" height="40" rx="14" fill="#ece8f6"/>' + svgT(158, 136, o.text || 'как дила?', { size: 17 }) + wavy(o.from || 195, o.to || 233, 143)
      + '<rect x="146" y="168" width="104" height="44" rx="10" fill="#f1eee8"/><circle cx="162" cy="182" r="4" fill="#cfc8bb"/><circle cx="178" cy="182" r="4" fill="#cfc8bb"/><circle cx="194" cy="182" r="4" fill="#cfc8bb"/><circle cx="210" cy="182" r="4" fill="#cfc8bb"/><circle cx="226" cy="182" r="4" fill="#cfc8bb"/><rect x="160" y="194" width="72" height="8" rx="4" fill="#cfc8bb"/>')
    + '</svg>',
  // касса с экраном оплаты (01.12, TypeScript #3 «union»): ways — способы, которые касса принимает (кнопки на экране);
  // рядом перечёркнут QR-код: этого способа в списке нет
  till: (o) => { const ways = o.ways || ['Карта', 'Наличные'];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="77" y="31" width="160" height="212" rx="20" style="fill:' + SHADOW + '"/><rect x="70" y="24" width="160" height="212" rx="20" fill="#3a3550"/>'
      + '<rect x="84" y="40" width="132" height="146" rx="10" fill="' + PAPER + '"/>' + svgT(150, 66, o.title || 'ОПЛАТА', { size: 15, w: 800, anchor: 'middle' })
      + ways.map((w, i) => '<rect x="96" y="' + (80 + i * 48) + '" width="108" height="38" rx="10" style="fill:var(--ml-brand)"/>' + svgT(150, 105 + i * 48, w, { size: 16, w: 700, anchor: 'middle', fill: '#fff' })).join('')
      + [0, 1, 2].map((c) => [0, 1].map((r) => '<rect x="' + (100 + c * 36) + '" y="' + (198 + r * 18) + '" width="28" height="12" rx="4" fill="#5d5675"/>').join('')).join('')
      + '<rect x="289" y="161" width="66" height="66" rx="8" style="fill:' + SHADOW + '"/><rect x="284" y="156" width="66" height="66" rx="8" fill="' + PAPER + '"/>'
      + [[292, 164], [324, 164], [292, 196]].map(([x, y]) => '<rect x="' + x + '" y="' + y + '" width="18" height="18" rx="2" fill="none" stroke="' + INKC + '" stroke-width="4"/><rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="6" height="6" fill="' + INKC + '"/>').join('')
      + '<rect x="326" y="198" width="7" height="7" fill="' + INKC + '"/><rect x="336" y="206" width="7" height="7" fill="' + INKC + '"/><rect x="326" y="210" width="7" height="5" fill="' + INKC + '"/>'
      + NO_SIGN(317, 132) + '</svg>'; },
  // облако с сохранением (01.12, Git #2 «GitHub»): одно сохранение в облаке, его забирают с любого компьютера; places — подписи под ноутбуками
  cloud: (o) => { const places = o.places || ['дома', 'у друга'], laptop = (cx) => '<rect x="' + (cx - 41) + '" y="167" width="82" height="54" rx="6" style="fill:' + SHADOW + '"/><rect x="' + (cx - 46) + '" y="160" width="82" height="54" rx="6" fill="#3a3550"/><rect x="' + (cx - 40) + '" y="166" width="70" height="42" rx="3" fill="#c7e6ff"/><rect x="' + (cx - 58) + '" y="214" width="106" height="9" rx="4" fill="#7d8698"/>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<path d="M150 106 L106 160 M250 106 L294 160" style="stroke:var(--ml-brand)" stroke-width="4" stroke-dasharray="8 7" stroke-linecap="round"/>'
      + '<g style="fill:' + SHADOW + '" transform="translate(7 7)"><circle cx="160" cy="78" r="30"/><circle cx="202" cy="58" r="38"/><circle cx="244" cy="80" r="28"/><rect x="140" y="76" width="124" height="38" rx="19"/></g>'
      + '<g fill="' + PAPER + '"><circle cx="160" cy="78" r="30"/><circle cx="202" cy="58" r="38"/><circle cx="244" cy="80" r="28"/><rect x="140" y="76" width="124" height="38" rx="19"/></g>'
      + '<rect x="166" y="66" width="72" height="30" rx="8" style="fill:var(--ml-brand)"/>' + svgT(202, 87, o.tag || 'Слот 3', { size: 15, w: 700, anchor: 'middle', fill: '#fff' })
      + laptop(100) + laptop(300) + svgT(95, 248, places[0], { size: 15, w: 700, anchor: 'middle', fill: '#7d8698' }) + svgT(295, 248, places[1], { size: 15, w: 700, anchor: 'middle', fill: '#7d8698' })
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
  box: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<rect x="65" y="111" width="190" height="136" rx="8" style="fill:' + SHADOW + '"/>'
    + (o.sealed ? '' : '<polygon points="58,104 76,86 230,86 248,104" fill="' + CARDB_D + '"/>' // задняя стенка изнутри: вещи стоят в коробке
      + (o.pad ? '<rect x="64" y="40" width="178" height="66" rx="10" fill="#bfe0f2"/>' + [0, 1, 2].map((r) => [76, 98, 120, 142, 164, 186, 208, 230].map((x) => '<circle cx="' + (x + (r % 2) * 11) + '" cy="' + (52 + r * 18) + '" r="6" fill="#e6f4fb"/>').join('')).join('') : '')
      + (BOX_IN[o.inside] || BOX_IN.books))
    + '<rect x="58" y="104" width="190" height="136" rx="8" fill="' + CARDB + '"/><rect x="58" y="104" width="190" height="14" fill="' + CARDB_D + '"/>' // передняя стенка закрывает низ книг
    + (o.sealed ? '<polygon points="58,104 76,86 230,86 248,104" fill="' + CARDB_T + '"/><rect x="140" y="86" width="26" height="18" fill="#efe2b4"/><rect x="140" y="104" width="26" height="40" fill="#efe2b4"/>'
      : '<polygon points="58,104 34,82 120,82 140,104" fill="' + CARDB_T + '"/><polygon points="248,104 272,82 186,82 166,104" fill="' + CARDB_T + '"/>')
    + '<rect x="96" y="150" width="114" height="46" rx="8" fill="' + PAPER + '"/>' + svgT(153, 181, o.tag || 'КНИГИ', { size: 22, w: 800, anchor: 'middle' })
    + (o.alone ? '' : '<ellipse cx="320" cy="214" rx="46" ry="12" style="fill:' + SHADOW + '"/>'
      + (o.no ? tee(320, 156, 1.35, '#ef6b6b') + svgT(320, 200, o.no, { size: 20, w: 800, anchor: 'middle', fill: '#fff' }) // чужой размер: футболка с биркой
        : '<rect x="282" y="158" width="76" height="54" rx="10" fill="#9aa3b5"/><rect x="276" y="152" width="88" height="12" rx="6" fill="#b8c0cf"/><rect x="358" y="172" width="26" height="8" rx="4" fill="#7d8698"/>')
      + NO_SIGN(320, 140))
    + '</svg>',
  // ячейки с номерами (27.11, JavaScript #8 «строки», #9 «массивы», #11 «объекты»): значения по порядку на полке, под каждым
  // номер с нуля; mark — номер ячейки, обведённой фирменным цветом
  cells: (o) => { const items = o.items || ['К', 'О', 'Ф', 'Е'], w = Math.max(52, Math.max(...items.map((v) => String(v).length)) * 12 + 18), gap = 8, x0 = (400 - items.length * w - (items.length - 1) * gap) / 2;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (o.title ? svgT(200, 64, o.title, { size: 16, w: 800, anchor: 'middle' }) : '')
      + '<rect x="' + (x0 - 12) + '" y="170" width="' + (items.length * w + (items.length - 1) * gap + 24) + '" height="12" rx="4" fill="#b98552"/>'
      + items.map((v, i) => { const x = x0 + i * (w + gap), cx = x + w / 2;
        return '<rect x="' + (x + 6) + '" y="104" width="' + w + '" height="66" rx="8" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="98" width="' + w + '" height="66" rx="8" fill="' + PAPER + '"'
          + (o.mark === i ? ' style="stroke:var(--ml-brand)" stroke-width="4"' : ' stroke="#d9d3c4" stroke-width="2"') + '/>' + svgT(cx, 138, String(v), { size: 18, w: 700, anchor: 'middle', mono: true })
          + (o.nums === false ? '' : svgT(cx, 210, String(i), { size: 16, w: 700, anchor: 'middle', mono: true, fill: '#8a6fd8' })); }).join('')
      + '</svg>'; },
  // машинка (27.11, JavaScript #6 «функции»): положили одно, получили другое; name — подпись на машинке
  machine: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<rect x="26" y="114" width="92" height="40" rx="12" fill="#ece8f6"/>' + svgT(72, 140, o.input || 'яблоки', { size: 16, w: 700, anchor: 'middle' })
    + '<path d="M124 134 H146" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><path d="M140 126 L150 134 L140 142" fill="none" stroke="' + INKC + '" stroke-width="4" stroke-linejoin="round"/>'
    + '<rect x="161" y="77" width="96" height="120" rx="14" style="fill:' + SHADOW + '"/><rect x="154" y="70" width="96" height="120" rx="14" fill="#8a6fd8"/><polygon points="174,70 230,70 216,52 188,52" fill="#6f55c2"/>'
    + '<circle cx="202" cy="114" r="18" fill="' + PAPER + '"/><circle cx="202" cy="114" r="7" fill="#6f55c2"/>' + svgT(202, 172, o.name || 'функция', { size: 13, w: 700, anchor: 'middle', fill: '#fff', mono: true })
    + '<path d="M256 134 H278" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><path d="M272 126 L282 134 L272 142" fill="none" stroke="' + INKC + '" stroke-width="4" stroke-linejoin="round"/>'
    + '<rect x="288" y="114" width="92" height="40" rx="12" fill="#f2b84b"/>' + svgT(334, 140, o.output || 'сок', { size: 16, w: 700, anchor: 'middle' })
    + '</svg>',
  // документ и копия (27.11, JavaScript #13 «ссылка или копия»): copy — у каждого свой лист, иначе два человека смотрят в один;
  // edit — на листе b дописана строка (при общем листе она видна обоим)
  docs: (o) => { const sheet = (x, mine) => '<rect x="' + (x + 7) + '" y="97" width="104" height="134" rx="8" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="90" width="104" height="134" rx="8" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>'
      + [112, 132, 152].map((y) => '<rect x="' + (x + 14) + '" y="' + y + '" width="76" height="8" rx="4" fill="#e9e4d8"/>').join('') + (mine && o.edit ? '<rect x="' + (x + 14) + '" y="172" width="60" height="8" rx="4" style="fill:var(--ml-brand)"/>' : '');
    const who = (x, t, to) => '<circle cx="' + x + '" cy="40" r="16" fill="#ece8f6"/>' + svgT(x, 46, t, { size: 17, w: 800, anchor: 'middle', mono: true }) + '<path d="M' + x + ' 58 L' + to + ' 86" stroke="#8a6fd8" stroke-width="3" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (o.copy ? sheet(70, false) + sheet(226, true) + who(122, 'a', 122) + who(278, 'b', 278) : sheet(148, true) + who(110, 'a', 176) + who(290, 'b', 224))
      + '</svg>'; },
  // табличка на двери (27.11, JavaScript #15 «изменение страницы»): text — надпись, closed — красная сторона
  sign: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<circle cx="200" cy="40" r="6" fill="#7d8698"/><path d="M200 40 L130 100 M200 40 L270 100" stroke="#7d8698" stroke-width="3"/>'
    + '<rect x="97" y="107" width="220" height="100" rx="14" style="fill:' + SHADOW + '"/><rect x="90" y="100" width="220" height="100" rx="14" fill="' + (o.closed ? REDC : '#2fa77d') + '"/>'
    + svgT(200, 160, o.text || (o.closed ? 'ЗАКРЫТО' : 'ОТКРЫТО'), { size: 26, w: 800, anchor: 'middle', fill: '#fff' })
    + '</svg>',
  // дверь со звонком (27.11, JavaScript #16 «события»): ring — звонок звенит, вокруг кнопки волны
  door: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<rect x="137" y="37" width="140" height="210" rx="6" style="fill:' + SHADOW + '"/><rect x="130" y="30" width="140" height="210" rx="6" fill="#b98552"/>'
    + '<rect x="146" y="48" width="108" height="78" rx="4" fill="#a8743f"/><rect x="146" y="140" width="108" height="84" rx="4" fill="#a8743f"/><circle cx="250" cy="136" r="7" fill="#f2b84b"/>'
    + '<rect x="300" y="110" width="30" height="40" rx="6" fill="#3a3550"/><circle cx="315" cy="130" r="8" fill="' + (o.ring ? '#f2b84b' : '#d9d3c4') + '"/>'
    + (o.ring ? [16, 28].map((r) => '<path d="M' + (315 + r * 0.7) + ' ' + (130 - r * 0.7) + ' A' + r + ' ' + r + ' 0 0 1 ' + (315 + r * 0.7) + ' ' + (130 + r * 0.7) + '" fill="none" style="stroke:var(--ml-brand)" stroke-width="4" stroke-linecap="round"/>').join('') : '')
    + '</svg>',
  // светофор (27.11, JavaScript #5 «условия»): on — какой свет горит: green, yellow или red
  lights: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<rect x="197" y="200" width="12" height="52" fill="#7d8698"/><rect x="167" y="27" width="80" height="180" rx="18" style="fill:' + SHADOW + '"/><rect x="160" y="20" width="80" height="180" rx="18" fill="#3a3550"/>'
    + [['red', REDC, 56], ['yellow', '#f2b84b', 110], ['green', '#2fa77d', 164]].map(([k, c, y]) => '<circle cx="200" cy="' + y + '" r="20" fill="' + c + '"' + (o.on === k ? '' : ' fill-opacity=".22"') + '/>').join('')
    + '</svg>',
  // чертёж (27.11, TypeScript #5 «Классы»): синий лист с контуром дома и подписью — один чертёж для многих объектов
  plan: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + '<rect x="67" y="37" width="270" height="196" rx="12" style="fill:' + SHADOW + '"/><rect x="60" y="30" width="270" height="196" rx="12" fill="#2f5fa8"/>'
    + '<g stroke="#ffffff" stroke-opacity=".14" stroke-width="1">' + [80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300].map((x) => '<line x1="' + x + '" y1="38" x2="' + x + '" y2="218"/>').join('') + [50, 70, 90, 110, 130, 150, 170, 190, 210].map((y) => '<line x1="68" y1="' + y + '" x2="322" y2="' + y + '"/>').join('') + '</g>'
    + '<g fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"><path d="M130 176 L130 118 L195 74 L260 118 L260 176 Z"/><rect x="182" y="134" width="28" height="42"/><rect x="144" y="128" width="26" height="22"/><rect x="222" y="128" width="26" height="22"/></g>'
    + svgT(76, 208, o.tag || 'class House', { fill: '#ffffff', mono: true, size: 15, w: 600 })
    + '</svg>',
  // дома по одному чертежу: одинаковые, у каждого своя дверь и своя подпись — у каждого объекта свои данные
  houses: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + [[22, '#ef6b6b'], [142, '#46c08a'], [262, '#f2b84b']].map(([x, c], i) => '<rect x="' + (x + 7) + '" y="117" width="102" height="92" rx="6" style="fill:' + SHADOW + '"/>'
      + '<rect x="' + x + '" y="110" width="102" height="92" rx="6" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>'
      + '<polygon points="' + (x - 8) + ',112 ' + (x + 51) + ',62 ' + (x + 110) + ',112" fill="#8a6fd8"/>'
      + '<rect x="' + (x + 40) + '" y="152" width="22" height="50" rx="3" fill="' + c + '"/><rect x="' + (x + 12) + '" y="128" width="20" height="18" rx="2" fill="#c7e6ff"/><rect x="' + (x + 70) + '" y="128" width="20" height="18" rx="2" fill="#c7e6ff"/>'
      + svgT(x + 51, 234, (o.names || ['a', 'b', 'c'])[i], { size: 17, w: 700, anchor: 'middle', mono: true })).join('')
    + '</svg>',
  // табло меню (27.11, React #1 «экран из данных»): мелом его переписывают руками и забывают строку (старая цена подчёркнута
  // волной, bad — номер строки), экранное (screen) показывает цены из кассы само. Одна раскладка у обоих: меняется только материал
  board: (o) => { const rows = o.rows || [['Латте', '250'], ['Капучино', '230'], ['Чай', '120']], ink = o.screen ? PAPER : '#f4f1e6';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="47" y="37" width="320" height="190" rx="14" style="fill:' + SHADOW + '"/><rect x="40" y="30" width="320" height="190" rx="14" fill="' + (o.screen ? '#3a3550' : '#b98552') + '"/>'
      + '<rect x="54" y="44" width="292" height="162" rx="6" fill="' + (o.screen ? INKC : '#34453d') + '"/>'
      + svgT(200, 78, o.title || 'МЕНЮ', { fill: ink, size: 18, w: 800, anchor: 'middle' })
      + rows.map(([name, price], i) => svgT(78, 116 + i * 32, name, { fill: ink, size: 18, w: 600 }) + svgT(322, 116 + i * 32, price, { fill: o.screen ? '#f2b84b' : ink, size: 18, w: 700, anchor: 'end', mono: true })
        + (o.bad === i + 1 ? wavy(286, 324, 124 + i * 32) : '')).join('')
      + (o.screen ? '<rect x="186" y="220" width="28" height="20" fill="#3a3550"/><rect x="160" y="238" width="80" height="10" rx="5" fill="#3a3550"/>' : '')
      + '</svg>'; },
  // ценники на рейке (27.11, React #2 «props»): один бланк, в него вписывают разные данные. items — [[название, цена]],
  // пустые строки рисуют бланк (места для названия и цены); один ценник шире и стоит по центру
  tags: (o) => { const items = o.items || [['', '']], n = items.length, w = n === 1 ? 150 : 108, gap = 20, x0 = (400 - n * w - (n - 1) * gap) / 2, BLANK = '#e9e4d8';
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="28" y="34" width="352" height="12" rx="6" style="fill:' + SHADOW + '"/><rect x="20" y="26" width="360" height="12" rx="6" fill="#b98552"/>'
      + items.map(([name, price], i) => { const x = x0 + i * (w + gap), cx = x + w / 2, y = 70;
        return '<path d="M' + cx + ' 38 L' + cx + ' ' + (y + 16) + '" stroke="#8a6fd8" stroke-width="3"/>'
          + '<rect x="' + (x + 7) + '" y="' + (y + 7) + '" width="' + w + '" height="140" rx="10" style="fill:' + SHADOW + '"/>'
          + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="140" rx="10" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/><circle cx="' + cx + '" cy="' + (y + 16) + '" r="6" fill="' + BLANK + '"/>'
          + (name ? svgT(cx, y + 62, name, { size: 18, w: 700, anchor: 'middle' }) : '<rect x="' + (cx - 40) + '" y="' + (y + 48) + '" width="80" height="14" rx="7" fill="' + BLANK + '"/>')
          + (price ? svgT(cx, y + 106, price, { size: 28, w: 800, anchor: 'middle' }) : '<rect x="' + (cx - 30) + '" y="' + (y + 82) + '" width="60" height="24" rx="8" fill="' + BLANK + '"/>')
          + svgT(cx, y + 128, 'сом', { size: 14, w: 600, anchor: 'middle', fill: '#8a6fd8' }); }).join('')
      + '</svg>'; },
  // дом с роутером (27.11, React #9 «контекст»): wire — провод тянут через все комнаты к ноутбуку в дальней (props сквозь
  // всех), без wire — роутер раздаёт Wi-Fi, ноутбуки в комнатах подключены сами (контекст)
  wifi: (o) => { const laptop = (cx) => '<rect x="' + (cx - 20) + '" y="168" width="40" height="28" rx="3" fill="#3a3550"/><rect x="' + (cx - 16) + '" y="172" width="32" height="20" rx="2" fill="#c7e6ff"/><rect x="' + (cx - 26) + '" y="196" width="52" height="7" rx="3" fill="#7d8698"/>';
    const arcs = (cx, cy, rs) => rs.map((r) => '<path d="M' + (cx - r * 0.87) + ' ' + (cy - r * 0.5) + ' A' + r + ' ' + r + ' 0 0 1 ' + (cx + r * 0.87) + ' ' + (cy - r * 0.5) + '" fill="none" style="stroke:var(--ml-brand)" stroke-width="4" stroke-linecap="round"/>').join('');
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="47" y="57" width="316" height="180" rx="12" style="fill:' + SHADOW + '"/><rect x="40" y="50" width="316" height="180" rx="12" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>'
      + '<rect x="143" y="50" width="6" height="180" fill="#d9d3c4"/><rect x="249" y="50" width="6" height="180" fill="#d9d3c4"/>'
      + '<path d="M72 188 L66 166 M108 188 L114 166" stroke="' + INKC + '" stroke-width="4" stroke-linecap="round"/><rect x="62" y="186" width="56" height="20" rx="5" fill="' + INKC + '"/><circle cx="76" cy="196" r="3" fill="#46c08a"/><circle cx="88" cy="196" r="3" fill="#46c08a"/>'
      + (o.wire
        ? '<path d="M118 198 Q132 214 150 214 L286 214 Q300 214 300 204" fill="none" stroke="' + REDC + '" stroke-width="5" stroke-linecap="round"/><circle cx="146" cy="214" r="6" fill="#8a6a3c"/><circle cx="252" cy="214" r="6" fill="#8a6a3c"/>' + laptop(305)
        : arcs(90, 170, [26, 44, 62]) + laptop(199) + laptop(305) + arcs(199, 160, [10, 18]) + arcs(305, 160, [10, 18]))
      + '</svg>'; },
  // бланк заказа на планшете (27.11, React #6 «формы»): rows — [[подпись, значение]], пустое значение рисует пустую строку;
  // edit — номер строки (с 1), которую сейчас заполняют: она обведена фирменным цветом
  form: (o) => { const rows = o.rows || [['Имя', ''], ['Напиток', ''], ['Сахар', '']];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="117" y="25" width="180" height="228" rx="12" style="fill:' + SHADOW + '"/><rect x="110" y="18" width="180" height="228" rx="12" fill="#b98552"/>'
      + '<rect x="122" y="40" width="156" height="196" rx="6" fill="' + PAPER + '"/><rect x="170" y="10" width="60" height="22" rx="6" fill="#7d8698"/>'
      + svgT(200, 70, o.title || 'ЗАКАЗ', { size: 16, w: 800, anchor: 'middle' })
      + rows.map(([name, value], i) => { const y = 100 + i * 44;
        return (o.edit === i + 1 ? '<rect x="128" y="' + (y - 20) + '" width="144" height="48" rx="8" fill="none" style="stroke:var(--ml-brand)" stroke-width="3"/>' : '')
          + svgT(136, y, name, { size: 12, w: 700, fill: '#8a6a3c' })
          + '<path d="M136 ' + (y + 22) + ' H264" stroke="#d9d3c4" stroke-width="2"/>' + (value ? svgT(136, y + 19, value, { size: 17, w: 700 }) : ''); }).join('')
      + '</svg>'; },
  // гардероб (27.11, React #4 «ключи»): у каждой куртки свой номерок; gone — номер вешалки (с 1), с которой куртку забрали:
  // вешалка пустая, номерки остальных прежние
  cloak: (o) => { const nums = o.nums || ['12', '7', '31'], colors = ['#ef6b6b', '#46c08a', '#f2b84b'];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="28" y="38" width="352" height="10" rx="5" style="fill:' + SHADOW + '"/><rect x="20" y="30" width="360" height="10" rx="5" fill="#b98552"/>'
      + nums.map((num, i) => { const cx = 80 + i * 120, here = o.gone !== i + 1;
        return '<path d="M' + cx + ' 40 v14 M' + (cx - 40) + ' 92 L' + cx + ' 58 L' + (cx + 40) + ' 92 Z" fill="none" stroke="#3a3550" stroke-width="4" stroke-linejoin="round"/>'
          + (here ? '<polygon points="' + (cx - 27) + ',99 ' + (cx + 41) + ',99 ' + (cx + 51) + ',203 ' + (cx - 37) + ',203" style="fill:' + SHADOW + '"/>'
            + '<polygon points="' + (cx - 34) + ',92 ' + (cx + 34) + ',92 ' + (cx + 44) + ',196 ' + (cx - 44) + ',196" fill="' + colors[i % 3] + '"/>'
            + '<polygon points="' + (cx - 12) + ',92 ' + cx + ',114 ' + (cx + 12) + ',92" fill="' + PAPER + '"/>'
            + '<rect x="' + (cx - 22) + '" y="206" width="44" height="30" rx="6" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>' + svgT(cx, 227, num, { size: 17, w: 800, anchor: 'middle', mono: true }) : ''); }).join('')
      + '</svg>'; },
  // карта гостя со штампами (27.11, React #3 «состояние»): карта помнит, сколько чашек выпито; n — сколько штампов из шести
  stamps: (o) => { const n = o.n || 0;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="67" y="47" width="270" height="176" rx="16" style="fill:' + SHADOW + '"/><rect x="60" y="40" width="270" height="176" rx="16" fill="#f6e7c8"/>'
      + svgT(195, 76, o.title || 'КАРТА ГОСТЯ', { size: 16, w: 800, anchor: 'middle', fill: '#8a6a3c' })
      + [0, 1, 2, 3, 4, 5].map((k) => { const cx = 120 + (k % 3) * 75, cy = 118 + Math.floor(k / 3) * 58;
        return k < n
          ? '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="#8a6fd8"/>' + (o.tick // tick (01.12): отметка-галочка вместо чашки, для кругов и посещений
            ? '<path d="M' + (cx - 10) + ' ' + cy + ' L' + (cx - 3) + ' ' + (cy + 8) + ' L' + (cx + 11) + ' ' + (cy - 8) + '" fill="none" stroke="' + PAPER + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
            : '<rect x="' + (cx - 9) + '" y="' + (cy - 8) + '" width="15" height="16" rx="3" fill="' + PAPER + '"/><circle cx="' + (cx + 8) + '" cy="' + cy + '" r="4.5" fill="none" stroke="' + PAPER + '" stroke-width="2.6"/>')
          : '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="' + PAPER + '" stroke="#d9b98a" stroke-width="3" stroke-dasharray="6 5"/>'; }).join('')
      + '</svg>'; },
  // редактор кода: строка с ошибкой подчёркнута волной, рядом короткая подсказка редактора; ok — строка верная, волна и подсказка зелёные
  // картина в рамке (27.11, HTML&CSS #15 «Картинки, подписи и фон»): caption — табличка под картиной, как в музее (figure и figcaption);
  // wall — узор обоев за картиной: украшение, которое не подписывают и не разглядывают (фон блока);
  // glass — полоса тонированного стекла с надписью поверх картины: сквозь неё видны горы (#16, rgba);
  // faded — выцветший плакат: бледный целиком, с табличкой (#16, opacity)
  frame: (o) => '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
    + (o.wall ? '<g fill="#8a6fd8" fill-opacity=".18">' + [...Array(40)].map((_, i) => '<circle cx="' + (20 + (i % 10) * 40) + '" cy="' + (22 + Math.floor(i / 10) * 64 + (i % 2) * 32) + '" r="7"/>').join('') + '</g>' : '')
    + '<g' + (o.faded ? ' opacity=".4"' : '') + '>'
    + '<rect x="122" y="27" width="170" height="130" rx="6" style="fill:' + SHADOW + '"/><rect x="115" y="20" width="170" height="130" rx="6" fill="#b98552"/>'
    + '<rect x="129" y="34" width="142" height="102" fill="#c7e6ff"/><polygon points="129,110 165,70 190,95 220,60 271,110" fill="#7d8698"/><rect x="129" y="108" width="142" height="28" fill="#3d8fc4"/><circle cx="246" cy="56" r="11" fill="#f2b84b"/>'
    + (o.glass ? '<rect x="129" y="68" width="142" height="34" fill="#ffffff" fill-opacity=".55"/>' + svgT(200, 92, o.glass, { size: 18, w: 800, anchor: 'middle' }) : '')
    + (o.caption ? '<rect x="129" y="179" width="156" height="44" rx="8" style="fill:' + SHADOW + '"/><rect x="122" y="172" width="156" height="44" rx="8" fill="' + PAPER + '" stroke="#d9d3c4" stroke-width="2"/>' + svgT(200, 200, o.caption, { size: 16, w: 700, anchor: 'middle' }) : '')
    + '</g></svg>',
  // 27.11 (Кирилл: «видно на странице» в HTML #2 вылезала за низ окна и за край своей плашки): плашка-подсказка всегда внутри
  // окна — под последней строкой (не закрывает строки ниже подчёркнутой), шириной по своему тексту и не за правым краем;
  // при четырёх строках они плотнее, окно ниже растёт под плашку
  editor: (o) => { const lines = o.lines || ['let price: number = 250;', 'price = "дорого";'], bad = o.bad || [2, 8, 16], mark = o.ok ? '#2fa77d' : REDC, tip = o.tip || 'строка ≠ число';
    const n = lines.length, gap = n >= 4 ? 30 : 34, y = (i) => (n >= 4 ? 96 : 100) + i * gap;
    const tw = Math.round(tip.length * 9.2 + 26), tx = Math.min(Math.max(66 + bad[1] * 10.8 - 6, 34), 366 - tw), ty = y(n - 1) + 18, h = Math.max(224, ty + 46) - 28;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="27" y="35" width="356" height="' + h + '" rx="16" style="fill:' + SHADOW + '"/><rect x="20" y="28" width="356" height="' + h + '" rx="16" fill="' + PAPER + '"/>'
      + '<rect x="20" y="28" width="356" height="34" rx="16" fill="#ece8f6"/><rect x="20" y="46" width="356" height="16" fill="#ece8f6"/>'
      + '<circle cx="42" cy="45" r="5" fill="#ef6b6b"/><circle cx="58" cy="45" r="5" fill="#f2b84b"/><circle cx="74" cy="45" r="5" fill="#46c08a"/>'
      + lines.map((l, i) => svgT(40, y(i), (i + 1) + '', { mono: true, size: 16, w: 500, fill: '#9a96ad' }) + svgT(66, y(i), l, { mono: true, size: 18, w: 500 })).join('')
      + wavy(66 + bad[1] * 10.8, 66 + bad[2] * 10.8, y(bad[0] - 1) + 8, mark)
      + '<rect x="' + tx + '" y="' + ty + '" width="' + tw + '" height="32" rx="8" fill="' + mark + '"/>' + svgT(tx + 12, ty + 22, tip, { fill: '#fff', size: 16 })
      + '</svg>'; },
  // ───── HTML&CSS #18–21 второго месяца (28.11)
  // ниша полки (HTML&CSS #18 «Шапка сайта на flex»): вещи стоят в ряд, пунктир показывает свободное место; spread — место
  // между вещами (space-between), иначе они слиплись у левого края и место справа; low — номер вещи (с 0), которая стоит
  // у нижнего края (align-self), остальные по центру; mark — номер вещи, обведённой фирменным цветом
  shelf: (o) => { const items = o.items || ['Лого', 'Меню', 'Бронь'], ws = items.map((t) => Math.max(72, String(t).length * 12 + 24)), sum = ws.reduce((a, b) => a + b, 0);
    const gap = o.spread && items.length > 1 ? (316 - sum) / (items.length - 1) : 12, pos = ws.map((_, i) => 42 + ws.slice(0, i).reduce((a, b) => a + b, 0) + i * gap);
    const dash = (a, b) => (b - a > 16 ? '<line x1="' + a + '" y1="194" x2="' + b + '" y2="194" stroke="#8a6fd8" stroke-width="4" stroke-dasharray="7 7" stroke-linecap="round"/>' : '');
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + '<rect x="23" y="43" width="368" height="188" rx="14" style="fill:' + SHADOW + '"/><rect x="16" y="36" width="368" height="188" rx="14" fill="#b98552"/><rect x="30" y="50" width="340" height="160" rx="8" fill="#f4ead8"/>'
      + (o.spread ? pos.slice(1).map((p, i) => dash(pos[i] + ws[i] + 8, p - 8)).join('') : dash(pos[pos.length - 1] + ws[ws.length - 1] + 8, 356))
      + items.map((t, i) => { const y = o.low === i ? 136 : 98, w = ws[i], x = pos[i];
        return '<rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="' + w + '" height="64" rx="12" style="fill:' + SHADOW + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="64" rx="12" fill="' + PAPER + '"'
          + (o.mark === i ? ' style="stroke:var(--ml-brand)" stroke-width="5"' : ' stroke="#d9d3c4" stroke-width="2"') + '/>' + svgT(x + w / 2, y + 39, String(t), { size: 19, w: 800, anchor: 'middle' }); }).join('')
      + '</svg>'; },
  // план этажа (HTML&CSS #19 «Сетка разделов и галерея»): синий чертёж, комнаты подписаны словами. areas — строки как
  // в grid-template-areas («кухня спальня»): строка это ряд, слово это клетка, одно имя в соседних клетках — одна комната;
  // mark — имя комнаты, обведённой жёлтым; put — [имя комнаты, вещь]: жёлтая карточка вещи стоит в этой комнате
  floor: (o) => { const rows = (o.areas || ['кухня спальня', 'гостиная гостиная']).map((r) => r.trim().split(/\s+/)), cw = 344 / rows[0].length, ch = 182 / rows.length, box = {};
    rows.forEach((r, y) => r.forEach((n, x) => { const b = box[n] || (box[n] = { x0: x, x1: x, y0: y, y1: y }); b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }));
    const rect = (b) => [28 + b.x0 * cw + 5, 42 + b.y0 * ch + 5, (b.x1 - b.x0 + 1) * cw - 10, (b.y1 - b.y0 + 1) * ch - 10], put = o.put && box[o.put[0]] ? o.put : null;
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + (o.title ? svgT(200, 34, o.title, { size: 16, w: 800, anchor: 'middle' }) : '')
      + '<rect x="23" y="37" width="368" height="206" rx="14" style="fill:' + SHADOW + '"/><rect x="16" y="30" width="368" height="206" rx="14" fill="#2f5fa8"/>'
      + Object.entries(box).map(([n, b]) => { const [x, y, w, h] = rect(b), on = o.mark === n;
        return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#ffffff" fill-opacity="' + (on ? '.2' : '.06') + '" stroke="' + (on ? '#f2b84b' : '#ffffff') + '" stroke-width="' + (on ? 4 : 2.5) + '"/>'
          + svgT(x + w / 2, put && put[0] === n ? y + 28 : y + h / 2 + 7, n, { size: 20, w: 800, anchor: 'middle', fill: '#ffffff' }); }).join('')
      + (put ? (() => { const [x, y, w, h] = rect(box[put[0]]), tw = String(put[1]).length * 12 + 28, bx = x + (w - tw) / 2, by = y + h / 2 + 2;
        return '<rect x="' + (bx + 4) + '" y="' + (by + 4) + '" width="' + tw + '" height="34" rx="9" fill="#1d3f75"/><rect x="' + bx + '" y="' + by + '" width="' + tw + '" height="34" rx="9" fill="#f2b84b"/>' + svgT(bx + tw / 2, by + 23, put[1], { size: 18, w: 800, anchor: 'middle' }); })() : '')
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
  screens: (o) => { const cols = o.cols || [3, 3, 3], mark = o.mark || [];
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + esc(o.label || '') + '">'
      + [[34, 74, 70, 128, '375'], [128, 58, 110, 144, '768'], [262, 68, 120, 96, '1280']].map(([x, y, w, h, px], i) => {
        const ix = x + 6, iy = y + 8, iw = w - 12, n = cols[i], cw = (iw - (n - 1) * 4) / n, on = mark.includes(i);
        return '<rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="' + w + '" height="' + h + '" rx="10" style="fill:' + SHADOW + '"/>'
          + (i === 2 ? '<rect x="' + (x - 10) + '" y="' + (y + h) + '" width="' + (w + 20) + '" height="9" rx="4" fill="#3a3550"/>' : '')
          + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="#3a3550"' + (on ? ' style="stroke:var(--ml-brand)" stroke-width="4"' : '') + '/>'
          + '<rect x="' + ix + '" y="' + iy + '" width="' + iw + '" height="' + (h - 16) + '" rx="4" fill="' + PAPER + '"/><rect x="' + ix + '" y="' + iy + '" width="' + iw + '" height="10" rx="3" fill="#8a6fd8"/>'
          + [0, 1, 2].map((r) => [...Array(n)].map((_, c) => '<rect x="' + (ix + c * (cw + 4)) + '" y="' + (iy + 16 + r * 20) + '" width="' + cw + '" height="15" rx="3" fill="#e2d9f3"/>').join('')).join('')
          + svgT(x + w / 2, 236, px, { size: 15, w: 700, anchor: 'middle', mono: true, fill: on ? '#8a6fd8' : '#7d8698' }); }).join('')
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
  clearTimeout(livePushTimer); clearInterval(POLL.timer);
  if (document.getElementById('liveTaken')) return;
  const el = document.createElement('div');
  el.id = 'liveTaken'; el.className = 'live-taken';
  el.innerHTML = '<span>Урок ведётся в другой вкладке: отсюда ученики ничего не видят.</span><button type="button">Вести отсюда</button>';
  el.querySelector('button').addEventListener('click', () => { liveClaim(); render(false); livePush(); });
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
  else if (L.views && L.views[s.type]) content = head(s) + L.views[s.type](s, st, { esc, rich, hlJS, inlineCode, codeWindow, term, badge, stepButtons, dark: !document.body.classList.contains('light') });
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
  document.getElementById('notesContent').innerHTML = '<h3>' + esc(removeTags(s.title || L.title)) + '</h3><p>' + esc(s.notes || '') + '</p><p><b>План на слайд:</b> ' + (s.minutes || 1) + ' мин.</p>';
}
// ───────── При нажатии ничего не двигается
// При первом показе слайда движок незаметно проходит его состояния (каждый ответ, шаг, выбор),
// запоминает наибольшую высоту каждого блока и сразу резервирует её. Всё синхронно — браузер не рисует промежуточные состояния.
const KEEP = {};
let exploring = false;
const STATE_CLASS = /^(on|open|active|lit|dim|hit|correct|wrong|done|now|sel|cur|ok|no|new|changed|warn|fail|pass|instant|empty|off|err|error|good|bad|yes|skip|wait|drop|fresh|go|stop|idle|past|future|here|live|ready|busy)$|^ty-|active|picked|shown/;
// замер места (explore) не нажимает то, что меняет что-то на сервере: голосование (начать / продлить / закрыть), голос, автопроверку
const SKIP_ACTIONS = new Set(['type-start', 'type-next', 'type-again', 'type-stop', 'type-time', 'next-slide', 'live-go', 'print', 'timer', 'timer-reset', 'goto', 'pcheck', 'poll-start', 'poll-extend', 'poll-close', 'poll-force', 'poll-min']); // poll-min: выбор времени запоминается — перебор при замере не должен его менять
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
const remeasure = () => { for (const k of Object.keys(KEEP)) delete KEEP[k]; if (typeof slides !== 'undefined' && stage.querySelector('.slide-content')) explore(false); };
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
window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => { fitCode(); remeasure(); typeGridFit(); }, 80); });
if (document.fonts) document.fonts.ready.then(fitCode);

// #7 — номер слайда; #media — слайд по id, метке или разделу (так ссылается тест урока: «к слайду» по теме вопроса; 16.11 вело на обложку)
function fromHash() {
  const raw = decodeURIComponent(location.hash.replace('#', '')).trim(), h = Number(raw);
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
let CLOCK = 0, clockAt = 0;
const srvNow = () => Date.now() + CLOCK;
async function syncClock(force) {
  if (!force && clockAt && Date.now() - clockAt < 5 * 60_000) return;
  clockAt = Date.now();
  let best = null;
  for (let k = 0; k < 3; k++) {
    try {
      const t0 = Date.now(), r = await fetch('/api/time', { cache: 'no-store' }), t1 = Date.now();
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
  if (!following || !st.poll) return null;
  const m = POLL.mine[current + ':' + st.poll.round];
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
    if (!p) return '';
    if (p.open) {
      const mine = pollMine(st);
      return '<div class="poll-card on"><div class="poll-main"><span class="poll-cap">Голосование' + (p.round === 2 ? ' · ещё раз' : '') + '</span><span class="poll-text">'
        + (mine === null ? 'Выберите вариант' : 'Ответ принят — можно поменять до конца') + '</span></div>' + pollTimer(p) + '</div>';
    }
    const mine = POLL.mine[current + ':' + p.round];
    if (mine === undefined) return '';
    const ok = Number.isInteger(s.correct) ? mine === s.correct : null;
    return '<div class="poll-card done ' + (ok === true ? 'good' : ok === false ? 'bad' : '') + '"><div class="poll-main"><span class="poll-cap">Ваш ответ</span><span class="poll-text"><b>' + String.fromCharCode(65 + quizOrder(s).indexOf(mine)) + '</b>' + (ok === null ? '' : ok ? ' — верно' : ' — неверно') + '</span></div></div>';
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
  const r = await liveFetch('/api/live/' + liveRoom + path, body ? 'POST' : 'GET', body);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Не получилось'), d);
  return d;
}
async function pollStart(st, s, round) {
  try {
    const d = await pollApi('/poll/start', { slide: current, correct: s.correct, skill: s.skill || null, seconds: ((POLL.min || {})[current] || pollMinutes()) * 60, round });
    delete st.answer; // ответ откроется после закрытия
    if (d.closed) { // уже было на этом слайде — показываем итог, не открываем заново
      st.poll = { round: d.round, open: false, closed: true, dist: d.dist, total: d.total, right: d.right, noAnswer: d.noAnswer, rate: d.rate, advice: d.advice };
      if (Number.isInteger(s.correct)) st.answer = s.correct;
    } else st.poll = { round: d.round, open: true, endsAt: d.endsAt, startedAt: d.startedAt };
    POLL.status[current] = d;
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
  } catch (e) { /* закроется при возврате на слайд */ }
}
async function pollExtend(st) {
  try { const d = await pollApi('/poll/extend', { slide: current }); st.poll.endsAt = d.endsAt; POLL.status[current] = d; render(false); livePush(); }
  catch (e) { notify(e.message); }
}
async function pollClose(st, s, force) {
  const v = POLL.status[current] || {};
  if (force && !v.canClose && !confirm('Ответили ' + (v.answered ?? 0) + ' из ' + (v.expected ?? 0) + ' — меньше 80%. Закрыть голосование? Присутствующие без ответа получат «нет ответа».')) return;
  try {
    const d = await pollApi('/poll/close', { slide: current, force });
    st.poll = { round: d.round, open: false, closed: true, dist: d.dist, total: d.total, right: d.right, noAnswer: d.noAnswer, rate: d.rate, advice: d.advice };
    if (Number.isInteger(s.correct)) st.answer = s.correct; // ответ и разбор — всем
    render(false); livePush();
  } catch (e) { notify(e.message); }
}
// преподаватель: пока голосование идёт — статус раз в 1,5 с; истёк таймер — закрыть (≥ 80%) или продлить на 15 с
function pollWatch() {
  clearInterval(POLL.timer);
  POLL.timer = setInterval(async () => {
    const s = slides[current], st = store[current] || {};
    if (!pollable(s) || !st.poll || !st.poll.open) { clearInterval(POLL.timer); return; }
    try {
      const d = await pollApi('/poll?slide=' + current);
      POLL.status[current] = d;
      if (srvNow() >= st.poll.endsAt) {
        if (d.canClose) { await pollClose(st, s, false); return; }
        if (d.canExtend && !POLL['ext' + current + ':' + st.poll.endsAt]) { POLL['ext' + current + ':' + st.poll.endsAt] = 1; await pollExtend(st); return; }
      }
      if (!document.querySelector('.try-modal')) render(false);
    } catch (e) { /* сеть — следующий раз */ }
  }, 1500);
}
// ученик: голос (последний до закрытия), свой ответ — после перезагрузки тоже
async function pollVote(st, choice) {
  if (!st.poll || !st.poll.open) { notify(st.poll ? 'Голосование закрыто' : 'Голосование начнёт преподаватель — тогда отвечайте'); return; }
  try {
    const r = await fetch('/api/live/' + LIVE + '/poll/answer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device: deviceId(), slide: current, choice }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { notify(d.error || 'Ответ не принят'); return; }
    POLL.mine[current + ':' + st.poll.round] = choice;
    render(false);
  } catch (e) { notify('Нет связи — попробуйте ещё раз'); }
}
async function pollLoadMine() {
  if (!following || !LIVE) return;
  const s = slides[current];
  if (!s || s.type !== 'quiz') return;
  try {
    const d = await (await fetch('/api/live/' + LIVE + '/poll/mine?device=' + encodeURIComponent(deviceId()) + '&slide=' + current)).json();
    Object.entries(d || {}).forEach(([round, x]) => { if (x && x.choice >= 0) POLL.mine[current + ':' + round] = x.choice; });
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
      + '<div class="try-modal-err"></div><div class="try-modal-acts"><button type="button" class="secondary" data-x>Отмена</button><button type="button" class="primary" data-ok>Проверить</button></div></div>';
    document.body.append(ov);
    const f = ov.querySelector('textarea, input');
    f.value = value;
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
let PCHECK = null; // { joint: { steps, files }, … } — какие практики урока проверяются автоматически
function pcheckLoad() {
  if (PCHECK !== null || !['html', 'js', 'ts', 'git'].includes(L.track)) return;
  PCHECK = {};
  fetch('/api/practice/' + LID, { cache: 'no-store' }).then((r) => r.json()).then((d) => { PCHECK = d.parts || {}; if (Object.keys(PCHECK).length) render(false); }).catch(() => { /* без автопроверки */ });
}
const pcheckBtn = (part, cls) => (PCHECK && PCHECK[part] ? '<button type="button" class="' + (cls || 'secondary') + '" data-action="pcheck" data-value="' + part + '">Проверить работу</button>' : '');
const pcCap = (t) => { const s = String(t || '').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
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
    + '<p>' + esc(part === 'homework' ? 'Домашнее задание' : p.title ? p.title.replace(/<[^>]+>/g, '') : 'Практика') + '. Сожмите папку практики в ZIP и пришлите её сюда — или выберите папку целиком. Проверка идёт по шагам ТЗ и подсказывает, что поправить; готового решения не показывает.</p>'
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
    const r = await fetch('/api/practice/' + LID + '/' + part + '/check' + q, { method: 'POST', headers: { 'Content-Type': type }, body });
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
    + '<ol class="pc-steps">' + d.steps.map((s) => '<li class="pc-' + s.state + '"><i>' + icon[s.state] + '</i><span>Шаг ' + s.n + ' · ' + esc(pcCap(s.title)) + '</span>' + (s.state === 'skip' ? '<small>сверьте в браузере сами</small>' : '') + '</li>').join('') + '</ol>';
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
  } else if (d.total && d.done === d.total) h += '<div class="pc-hint pc-good"><b>Все проверяемые шаги сделаны.</b>' + (skips.length ? '<p>Шаги «сверьте в браузере» проверьте сами по «Проверьте:» в ТЗ.</p>' : '') + '</div>';
  if (d.notes && d.notes.length) h += '<div class="pc-notes"><b>Заметили в файлах</b><ul>' + d.notes.map((n) => '<li>' + esc(n) + '</li>').join('') + '</ul></div>';
  if (LIVE && !d.saved) h += '<p class="pc-note">Попытка не записана за вами: на странице урока войдите своим кодом ученика.</p>';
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
    'type-start': () => { if (typeLead()) { st.tyRun = 'r' + Date.now().toString(36); st.tyAt = Date.now(); st.tyStop = ''; } else { TYPE.at = Date.now(); TYPE.focus = true; } render(false); },
    'type-again': () => { st.tyRun = 'r' + Date.now().toString(36); st.tyAt = Date.now(); st.tyStop = ''; render(false); },
    'type-stop': () => { st.tyStop = st.tyRun; render(false); },
    'type-time': () => { const i = Math.min(st.tyi || 0, typeItems().length - 1); st.tySec = { ...(st.tySec || {}), [i]: Math.min(600, Math.max(15, typeSec(st, i) + (Number(v) || 0))) }; render(false); },
    'type-next': () => { st.tyi = Math.min(typeItems().length - 1, (st.tyi || 0) + 1); st.tyRun = ''; st.tyAt = 0; st.tyStop = ''; TYPE.at = 0; render(false); },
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
const CB = { on: false, v: null, tick: null, sent: false, pick: [] };
const cbEl = (id) => document.getElementById(id);
const cbCode = () => (TEACHER ? liveRoom : LIVE);
async function cbFetch(method, path, body) {
  const r = await liveFetch('/api/live/' + cbCode() + '/battle' + path, method, body);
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
  const left = asking && v.endsAt ? Math.max(0, Math.ceil((v.endsAt - Date.now()) / 1000)) : 0;
  cbEl('cbInfo').textContent = asking ? (TEACHER ? 'Ответили ' + v.answered + ' из ' + v.present + ' · ' : '') + (left ? 'осталось ' + left + ' с' : 'время вышло') : reveal ? 'Верно ' + Math.round(v.share * 100) + '% ответивших' : '';
  const it = v.item;
  cbEl('cbText').textContent = done ? (v.result.reached ? 'Цель группы есть: ' : 'Группа: ') + Math.round(v.result.share * 100) + '% верных' + (v.result.reached ? '' : ' (цель ' + Math.round(v.goal * 100) + '%)') : it ? it.text : '';
  cbEl('cbCode').hidden = !(it && it.code && !done); if (it && it.code) cbEl('cbCode').textContent = it.code;
  const right = reveal ? [].concat(v.right) : [];
  cbEl('cbOpts').innerHTML = done
    ? v.result.byQuestion.map((x, i) => '<div class="cb-bar"><span>Вопрос ' + (i + 1) + '</span><i style="--w:' + Math.round(x * 100) + '%"></i><b>' + Math.round(x * 100) + '%</b></div>').join('')
    : (it ? it.options : []).map((o, i) => '<button type="button" class="cb-opt' + (right.includes(o) ? ' right' : '') + (CB.pick.includes(o) ? ' on' : '') + '" data-o="' + i + '"' + (TEACHER || !asking || CB.sent ? ' disabled' : '') + '><span class="cb-k">' + 'ABCDEF'[i] + '</span><span>' + esc(o) + '</span></button>').join('');
  const me = v.me;
  cbEl('cbNote').textContent = TEACHER ? (reveal && v.explain ? v.explain : done ? 'Свои очки каждый видит у себя на телефоне.' : '')
    : done ? (me ? 'Ваши верные: ' + me.right + ' из ' + me.of + ' · ' + me.points + ' очков' : '')
    : reveal ? (me && me.ok === true ? 'Верно! ' : me && me.ok === false ? 'Не совсем. ' : 'Ответа не было. ') + (v.explain || '')
    : CB.sent || (me && me.answered) ? 'Ответ принят. Ждём остальных' : it && it.type === 'multi' ? 'Выберите все верные варианты' : 'Выберите вариант';
  const acts = cbEl('cbActs');
  acts.innerHTML = TEACHER
    ? '<button type="button" class="secondary" data-cb="stop">Закрыть</button><button type="button" class="primary" data-cb="next">' + (asking ? 'Показать ответ' : reveal ? (v.n < v.of ? 'Следующий вопрос' : 'Итог') : 'Готово') + '</button>'
    : asking && it && it.type === 'multi' && !CB.sent && !(me && me.answered) ? '<button type="button" class="primary" data-cb="send"' + (CB.pick.length ? '' : ' disabled') + '>Ответить</button>' : '';
}
function cbLoop(on) {
  clearInterval(CB.tick); CB.tick = null;
  if (on) CB.tick = setInterval(async () => { try { cbSet(await cbFetch('GET', TEACHER ? '' : '?device=' + encodeURIComponent(deviceId()))); } catch (e) { /* следующий раз */ } }, TEACHER ? 1000 : 1500);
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
  if (!c) { if (CB.v) { CB.v = null; CB.on = false; cbDraw(); cbLoop(false); } return; }
  if (!CB.v || CB.v.id !== c.id || CB.v.phase !== c.phase || CB.v.n !== c.n) cbFetch('GET', '?device=' + encodeURIComponent(deviceId())).then(cbSet).catch(() => {});
  if (!CB.tick) cbLoop(true);
}
async function cbAnswer(a) {
  if (CB.sent || !CB.v || !CB.v.item) return;
  CB.sent = true; cbDraw();
  try { await cbFetch('POST', '/answer', { device: deviceId(), item: CB.v.item.id, answer: a }); } catch (e) { CB.sent = false; notify(e.message); cbDraw(); }
}
cbEl('cbOpts').addEventListener('click', (e) => {
  const b = e.target.closest('.cb-opt'); if (!b || b.disabled || !CB.v || !CB.v.item) return;
  const o = CB.v.item.options[Number(b.dataset.o)];
  if (CB.v.item.type === 'multi') { CB.pick = CB.pick.includes(o) ? CB.pick.filter((x) => x !== o) : [...CB.pick, o]; cbDraw(); } else { CB.pick = [o]; cbAnswer(o); }
});
cbEl('cbActs').addEventListener('click', async (e) => {
  const a = e.target.closest('[data-cb]')?.dataset.cb; if (!a) return;
  if (a === 'send') return cbAnswer(CB.pick);
  try {
    const stop = a === 'stop' || (a === 'next' && CB.v && CB.v.phase === 'done');
    cbSet(await cbFetch('POST', '', { action: stop ? 'stop' : a }));
    if (stop) { CB.v = null; CB.on = false; cbDraw(); cbLoop(false); livePush(); }
  } catch (err) { notify(err.message); }
});
// пока открыт батл, клавиши не листают слайды за окном; у преподавателя Enter — следующий шаг
window.addEventListener('keydown', (e) => {
  if (cbEl('cbOverlay').hidden) return;
  if (TEACHER && e.key === 'Enter') { e.preventDefault(); cbEl('cbActs').querySelector('[data-cb="next"]')?.click(); }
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
document.querySelectorAll('[data-close]').forEach((n) => n.addEventListener('click', closeOverlays));
document.getElementById('outlineList').innerHTML = L.kit && L.plan ? kitOutline() : slides.map((s, i) => '<button type="button" data-slide="' + i + '"><strong>' + pad(i + 1) + '</strong><span>' + esc(removeTags(s.title || L.title)) + '</span></button>').join('');
if (L.kit && L.plan) document.querySelector('#outlineOverlay .side-head h2').textContent = 'Состав урока';
document.getElementById('outlineList').addEventListener('click', (e) => { const n = e.target.closest('[data-slide]'); if (n) { closeOverlays(); go(Number(n.dataset.slide)); } });
window.addEventListener('hashchange', () => { if (following && liveLast) { liveApply(liveLast); return; } const next = fromHash(); if (next !== current) go(next, false); });
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeOverlays(); return; }
  // ученик печатает в поле (фамилия и имя, код ученика, причина «не смогу быть»…) — клавиши не трогаем, даже во время трансляции
  const ed = e.target;
  if (ed && ((ed.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|range|file|color)$/.test(ed.type)) || ed.tagName === 'TEXTAREA' || ed.tagName === 'SELECT' || ed.isContentEditable)) return;
  if (following && !/^[ftpз]$/i.test(e.key)) { e.preventDefault(); e.stopPropagation(); liveNag(); return; } // ученик следует: листает только преподаватель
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
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(current + 1); return; }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(current - 1); return; }
  if (e.key === 'Home') { e.preventDefault(); go(0); } else if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
  else if (e.key.toLowerCase() === 'g') toggleOverlay('outlineOverlay');
  else if (e.key.toLowerCase() === 'n') { if (TEACHER) toggleOverlay('notesOverlay'); }
  else if (e.key.toLowerCase() === 't') toggleTheme();
  else if (e.key.toLowerCase() === 'f') document.getElementById('fullscreenBtn').click();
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
    const kids = [...el.children].filter((c) => getComputedStyle(c).display !== 'none');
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
  return { seq: liveSeq, mode: liveMode, slide: current, st: store[current] || {}, orders, ans: liveAnswers(), wk: L.warmupKey || '', brk: breakState(), cb: CB.on ? { id: CB.v.id, phase: CB.v.phase, n: CB.v.n } : null };
}
// Ответы, которые преподаватель уже открыл на текущем слайде, — ученику они приходят только так (у него урок без ответов)
function liveAnswers() {
  const s = slides[current], st = store[current] || {}, open = st.open || {}, a = {};
  if (s.type === 'quiz' && Number.isInteger(st.answer)) { a.correct = s.correct; a.explain = s.explain; }
  if (s.type === 'try' && st.open) a.answer = s.answer;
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
  if ('answer' in a) s.answer = a.answer;
  if (a.guess && L.guess && L.guess[a.guess.demo]) a.guess.items.forEach((v, k) => { const x = L.guess[a.guess.demo].items[k]; if (v && x) { x[1] = v[0]; x[2] = v[1]; x[4] = v[2]; } });
  if (a.bugs && Array.isArray(L.bugs)) a.bugs.forEach((v, k) => { if (v && L.bugs[k]) { L.bugs[k].good = v.good; L.bugs[k].why = v.why; } });
}
// Ученик: практика или конец трансляции — подгрузить полный урок (ответы, пояснения «сам») без перезагрузки страницы
let fullLoading = null;
function loadFull() {
  if (!STRIPPED) return Promise.resolve();
  if (!fullLoading) fullLoading = fetch('/api/slides/' + LID + '.js?k=' + encodeURIComponent(LIVE), { cache: 'no-store' }).then((r) => r.text()).then((text) => {
    const w = {};
    new Function('window', text)(w);
    const F = w.LESSON;
    if (!F || (w.LESSON_ACCESS && w.LESSON_ACCESS.denied) || (w.LESSON_ACCESS && w.LESSON_ACCESS.mode === 'live')) { fullLoading = null; return; }
    F.slides.forEach((f, i) => { const s = slides[i]; if (s) ['self', 'notes', 'correct', 'explain', 'answer'].forEach((k) => { if (k in f) s[k] = f[k]; }); });
    if (F.guess) L.guess = F.guess;
    if (F.bugs) L.bugs = F.bugs;
    STRIPPED = false;
    Object.keys(KEEP).forEach((k) => delete KEEP[k]);
    render(false);
  }).catch(() => { fullLoading = null; });
  return fullLoading;
}
const liveFetch = (url, method, body) => fetch(url, { method, credentials: 'same-origin', cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
function livePush() {
  clearTimeout(livePushTimer);
  livePushTimer = setTimeout(async () => {
    if (PASSIVE || !liveRoom || !(liveMode === 'live' || liveMode === 'free')) return;
    const snap = liveSnapshot();
    if (ablyCh) ablyCh.publish('state', snap).catch(() => { /* ученики получат опросом */ });
    try {
      const r = await liveFetch('/api/live/' + liveRoom, 'PUT', { state: snap });
      if (r.status === 401) liveEnd('Вход преподавателя истёк. Войдите в кабинет и начните урок снова.');
      else if (r.status === 404) liveEnd('Урок закончился.');
    } catch (e) { /* нет сети — следующий шаг отправит состояние снова */ }
  }, 80);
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
    liveMode = 'live';
    // 15.11: панель «Трансляция» после старта закрывала слайд и не давала листать стрелками — закрываем, слайд виден сразу
    liveSave(); liveLabel(); document.getElementById('liveOverlay').hidden = true; notify('Урок начался: ученики видят ваш слайд'); liveBindUrl();
    recAsk();
    ablyConnect(liveRoom, true);
    liveClaim();
    render(false); // урок пошёл: на слайде-вопросе — голосование
    livePush();
    classPlace(true);
  } catch (e) { notify('Нет связи с сервером'); }
}
// ───────── Вопросы учеников (14.11): «✋ У меня вопрос» на странице урока → очередь здесь, у преподавателя, поверх слайда.
// «Слушаю» — у ученика «говорите в Meet»; «Ответил» — вопрос закрыт. Раз в 4 секунды, только на идущем уроке группы
let qOpen = false, qItems = [], qAnswered = 0, qAway = []; // qAway — кто сейчас отошёл (кнопка «Отойти» у ученика, 29.11)
const qEsc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function qTick() {
  const on = TEACHER && liveRoom && !PASSIVE && !LIVE_NOGROUP && (liveMode === 'live' || liveMode === 'free') && /^[a-z0-9]{8}$/.test(liveRoom);
  if (on) {
    try { const r = await liveFetch('/api/live/' + liveRoom + '/questions', 'GET'); if (r.ok) { const d = await r.json(); qItems = d.items || []; qAnswered = d.answered || 0; qAway = d.away || []; } } catch (e) { /* нет сети */ }
  } else { qItems = []; qAway = []; }
  qDraw();
  setTimeout(qTick, document.hidden ? 8000 : 4000);
}
function qDraw() {
  let box = document.getElementById('qBox');
  if (!qItems.length && !qAway.length) { if (box) box.remove(); qOpen = false; return; }
  if (!box) { box = document.createElement('div'); box.id = 'qBox'; box.className = 'q-box'; document.body.append(box); box.addEventListener('click', qClick); }
  const now = qItems.find((x) => x.status === 'now'), wait = qItems.filter((x) => x.status === 'wait');
  const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m ? m + ' мин' : 'только что'; };
  const awayLine = qAway.length ? '<div class="q-away">На перерыве: ' + qAway.map((x) => qEsc(x.name.split(' ').slice(0, 2).reverse().join(' ')) + ' · ' + ago(x.since)).join(', ') + '</div>' : '';
  if (!qItems.length) { box.classList.remove('open'); box.innerHTML = awayLine; return; }
  const head = '<button type="button" class="q-head" data-q="toggle">✋ ' + (now ? 'Слушаете: ' + qEsc(now.name) + (wait.length ? ' · ещё ' + wait.length : '') : 'Вопросы: ' + wait.length) + '</button>';
  box.classList.toggle('open', qOpen);
  box.innerHTML = awayLine + head + (qOpen ? '<div class="q-list">' + qItems.map((x) => '<div class="q-item' + (x.status === 'now' ? ' now' : '') + '"><b>' + qEsc(x.name) + '</b><small>' + ago(x.at) + '</small>'
    + (x.text ? '<p>' + qEsc(x.text) + '</p>' : '')
    + '<span>' + (x.status === 'now' ? '' : '<button type="button" data-q="now" data-id="' + qEsc(x.id) + '">Слушаю</button>') + '<button type="button" data-q="done" data-id="' + qEsc(x.id) + '">Ответил</button></span></div>').join('') + '</div>' : '');
}
async function qClick(e) {
  const b = e.target.closest('[data-q]');
  if (!b) return;
  e.stopPropagation();
  if (b.dataset.q === 'toggle') { qOpen = !qOpen; qDraw(); return; }
  try {
    const r = await liveFetch('/api/live/' + liveRoom + '/questions/' + b.dataset.id, 'POST', { status: b.dataset.q });
    if (r.ok) { const d = await r.json(); qItems = d.items || []; qAnswered = d.answered || 0; }
  } catch (err) { /* нет сети */ }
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
    if (r.status === 401) { liveEnd('Вход преподавателя истёк. Войдите в кабинет и начните урок снова.'); return; }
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
  if (ablyCh && ablyCh.__ably) { try { ablyCh.__ably.close(); } catch (e) { /* */ } }
  ablyCh = null;
  liveMode = 'closed';
  liveSave(); liveLabel();
  closeOverlays();
  notify('Урок закончен. По ссылке ученики могут пройти его сами');
  try { await liveFetch('/api/live/' + code + '/stop', 'POST'); } catch (e) { /* закончится сама через 6 часов */ }
}
function liveBadge(text, kind) { const b = document.getElementById('liveBadge'); if (!b) return; b.className = 'live-badge ' + kind; b.querySelector('span').textContent = text; }
// ученик пробует листать или нажимать во время объяснения — коротко говорим почему не выходит
function liveNag() { if (Date.now() - lastNag < 1500) return; lastNag = Date.now(); if (window.__dockShow) window.__dockShow(); const b = document.getElementById('liveBadge'); if (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); } }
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
  liveLast = x;
  if (Number(x.slide) !== current) setTimeout(pollLoadMine, 50);
  Object.entries(x.orders || {}).forEach(([i, o]) => { if (slides[i] && Array.isArray(o)) QUIZ_ORDER.set(slides[i], o); });
  const i = Math.max(0, Math.min(slides.length - 1, Number(x.slide) || 0));
  liveTakeAnswers(i, x.ans);
  store[i] = x.st && typeof x.st === 'object' ? x.st : {};
  if (location.hash !== '#' + (i + 1)) history.replaceState(null, '', '#' + (i + 1));
  if (i !== current) { go(i); cursorShow(null); } else render(false); // новый слайд — курсор прежнего не висит
  // перерыв преподавателя: остаток на момент отправки минус время в пути (если часы сильно расходятся, без поправки)
  const late = Date.now() - Number(x.seq || 0), b = x.brk && x.brk.run && late > 0 && late < 3600_000 ? { ...x.brk, left: Math.max(0, x.brk.left - Math.round(late / 1000)) } : x.brk;
  breakFollow(b);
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
  // отметка ученика (web/app/attend.js) узнаёт о начале/конце урока сразу, а не через 30 секунд
  if (mode !== liveModeSeen) { liveModeSeen = mode; document.dispatchEvent(new CustomEvent('ml-live-mode', { detail: mode })); }
  if (mode === 'free' || mode === 'closed') {
    loadFull().then(() => { if (following && mode === 'free') liveApply(snap); setFollowing(false); });
    liveBadge(mode === 'free' ? 'Практика — листайте и нажимайте сами' : 'Урок открыт — листайте сами', mode === 'free' ? 'free' : 'off');
    return;
  }
  if (mode === 'ready') { setFollowing(true); liveBadge('Урок скоро начнётся — ждём преподавателя', 'wait'); liveApply({ slide: 0, st: {} }); return; } // практику начинают с того слайда, где остановился преподаватель
  setFollowing(true);
  liveBadge('Урок — слайды идут за преподавателем', 'on');
  liveApply(snap);
}
async function livePoll() {
  let wait = document.hidden ? 4000 : ablyCh ? 3000 : 1000;
  try {
    const r = await liveFetch('/api/live/' + LIVE, 'GET');
    if (r.status === 404) { loadFull().then(() => setFollowing(false)); liveBadge('Урок закончился: листайте сами', 'off'); if (ablyCh && ablyCh.__ably) ablyCh.__ably.close(); return; }
    const d = await r.json();
    if (d.lesson !== LID) { location.replace('/' + d.lesson + '/?live=' + LIVE); return; }
    const snap = d.state || {};
    if (d.mode === 'closed' || d.mode === 'ready') { liveSeq = 0; wait = d.mode === 'closed' ? 6000 : wait; } // после конца — реже: вдруг преподаватель продолжит
    liveHandle(snap, d.mode);
    if (d.mode !== 'closed' && !ablyCh && !ablyTried) { ablyTried = true; ablyConnect(LIVE, false); } // если Ably уже принёс более новое — опрос его не откатит (номер seq)
  } catch (e) { if (!ablyCh) liveBadge('Нет связи — переподключаемся…', 'wait'); wait = 2500; }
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
    if (!window.AblyPubSub) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = ABLY_SRC; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
    const client = window.AblyPubSub.createClient({ authCallback: (params, cb) => { const t = first; first = null; (t ? Promise.resolve(t) : getToken()).then((x) => cb(null, x), (e) => cb(String(e), null)); } });
    const ch = client.channels.get('live:' + code);
    ch.__ably = client;
    if (!teacher) { await ch.subscribe('state', (m) => liveHandle(m.data)); ch.subscribe('cursor', (m) => cursorShow(m.data)).catch(() => { /* без курсора */ }); }
    ablyCh = ch;
    if (teacher) livePush();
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
    if (!r.ok) return;
    const d = await r.json();
    if (d.group === false) { if (!LIVE_NOGROUP) { LIVE_NOGROUP = true; render(false); } return; }
    if (d.meeting === null) { liveMode = 'ready'; liveSave(); liveLabel(); render(false); liveShow(); return; }
    classPlace(false);
  } catch (e) { /* нет сети — следующий раз */ }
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
if (!FOLLOW && (!location.hash || location.hash === '#1')) { try { const pos = Number(localStorage.getItem(POS_KEY)); if (pos > 0 && pos < slides.length) history.replaceState(null, '', '#' + (pos + 1)); } catch (e) { /* */ } }
if (!location.hash) history.replaceState(null, '', '#1');
current = fromHash();
if (QS.has('step')) state().step = Math.max(0, Math.min(maxStep(slides[current]), Number(QS.get('step')) || 0));
if (QS.has('open')) { state().open = true; render(false); } // снимки слайдов: «Заполните пропуски» с решением
render(true);
// трансляция: ученик сразу подключается; преподаватель после перезагрузки продолжает свой эфир
if (STUDENT_LINK) { livePoll(); if (FOLLOW) { ablyTried = true; ablyConnect(LIVE, false); } }
else checkTeacher();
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
    if ((liveMode === 'live' || liveMode === 'free')) { liveClaim(); livePush(); ablyConnect(liveRoom, true); liveCheck(); }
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
