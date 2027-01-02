// Практика урока в браузере (SPEC.md §7.27; 28.11, Кирилл: «Что бы практикой не были статичные архивы, а всё было гибко динамично»).
// Заготовка та же, что в архиве (/<урок>/materials/<часть>/…, ТЗ в комментариях). Код ученика: HTML, CSS и JavaScript работают
// в его браузере в рамке sandbox без allow-same-origin (у кода нет доступа к сайту, входу и кабинету); TypeScript браузер не
// понимает, его вывод приходит с проверкой из песочницы сервера. «Проверить» — та же автопроверка, что у архива: шаги ✓ / ✗,
// у первого несделанного что не совпало, подробная подсказка после трёх попыток; решения нет.
import { pageDoc, rel, showDoc } from '/app/page-doc.js';
import { codeInText, fileLang, highlight, tintField } from '/app/core.js';
const q = new URLSearchParams(location.search);
const LESSON = (q.get('l') || '').replace(/[^a-z0-9/]/gi, '');
const PART = ['joint', 'solo', 'homework'].includes(q.get('p')) ? q.get('p') : 'joint';
const LIVE = (q.get('code') || '').replace(/[^\w-]/g, '');
const FROM_CABINET = q.get('me') === '1'; // открыто из кабинета ученика: попытка записывается за ним по его ссылке
// файлы задания: домашнее задание на сайте не лежит, его отдаёт сервер (22.12, SPEC.md §7.35) — ученику после теста урока, сотруднику по входу
// С трансляции ученик известен так же: вход на уроке запоминает и кабинет (web/app/attend.js), поэтому сдать работу можно и отсюда (02.01)
const ME = FROM_CABINET || LIVE ? (() => { try { return localStorage.getItem('mlp_me') || ''; } catch { return ''; } })() : '';
const FILES = PART !== 'homework' ? `/${LESSON}/materials/${PART}/` : ME ? `/api/me/${encodeURIComponent(ME)}/homework/${LESSON}/` : `/api/teacher/homework/${LESSON}/`;
const ZIP = PART !== 'homework' ? `/${LESSON}/materials/${PART}.zip` : FILES + 'homework.zip';
const NAMES = { html: 'HTML&CSS', htmlx: 'HTML&CSS', git: 'Git', js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS' };
const PARTS = { joint: 'Самостоятельное задание', solo: 'Дополнительно, по желанию', homework: 'Домашнее задание' };
const TEXT = /\.(html?|css|m?js|ts|json|md|txt|svg)$/i;
const WAIT = 30; // сервер проверяет не чаще раза в 30 секунд (server/services/practice.js, EVERY_MS)
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// названия шагов набраны заглавными: русские буквы строчными, латиница (HTML, getJSON) как есть, имя в кавычках с заглавной («Дюна»)
const cap = (t) => String(t || '').replace(/[А-ЯЁ]/g, (ch, i, s) => (i && s[i - 1] !== '«' ? ch.toLowerCase() : ch));
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } }, del(k) { try { localStorage.removeItem(k); } catch { /* */ } } };
// черновик — свой у каждого ученика (26.12): на общем компьютере класса следующий ученик не видит чужой код. Ученик — отпечаток
// (SHA-256) ключа личной ссылки кабинета mlp_me: сам ключ и его части в именах хранилища не остаются после «Выйти»; без входа — «anon»
let ranAt = 0;
let KEY = `ml-practice:anon:${LESSON}:${PART}`;
async function owner() {
  const me = ls.get('mlp_me'), who = ls.get('mlp_who');
  if (!me || !crypto.subtle) return 'anon';
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ml-practice:' + me)));
  const old = Array.from(d.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
  if (!who) return old;
  // 27.12: имя черновика — постоянный отпечаток ученика (groups.js draftKey). Ключ кабинета меняется с каждым новым паролем, и
  // после «свой пароль вместо 0000» начатая практика не находилась. Начатое под прежним именем переходит один раз
  const from = `ml-practice:${old}:${LESSON}:${PART}`, to = `ml-practice:${who}:${LESSON}:${PART}`;
  if (ls.get(from)) { if (!ls.get(to)) ls.set(to, ls.get(from)); ls.del(from); }
  return who;
}
// shortcut: черновик в прежнем ключе (до 26.12, без ученика) один раз переходит к тому, кто первым откроет задание; убрать в феврале 2027
const OLD = `ml-practice:${LESSON}:${PART}`;

let files = {}, start = {}, current = '', page = 'index.html', steps = [], mode = 'markup', track = '', state = {}, wait = 0;

// ───────── загрузка: открытые сведения урока, шаги проверки, файлы заготовки (или сохранённая работа)
async function load() {
  if (!/^[a-z]+\/\d{2}$/.test(LESSON)) return fail('Не указан урок. Пример: /practice/?l=js/12&p=joint');
  const meta = await new Promise((ok) => { const s = document.createElement('script'); s.src = `/${LESSON}/meta.js`; s.onload = () => ok(window.LESSON); s.onerror = () => fetch(s.src).then((r) => ok(r.status === 404 ? null : 'late'), () => ok('late')); setTimeout(() => ok('late'), 35_000); document.head.append(s); });
  if (meta === 'late') return fail(LOST);
  const set = meta?.materials?.[PART];
  if (!set) return fail('Задание не найдено');
  track = meta.track;
  const name = `${meta.tech || NAMES[track] || track} #${meta.no || meta.n}`, full = `${name}. ${meta.title}`; // tech, no: урок по выбору («Docker #1»)
  $('kicker').innerHTML = `${esc(name)}<span>. ${esc(meta.title)}</span> · ${PARTS[PART]}`; // тема урока на телефоне спрятана: место для кода
  const name = String(set.title || PARTS[PART]).replace(/^(Практика|Самостоятельно|Дополнительно|Домашнее задание):\s*/i, '');
  $('title').textContent = /^[а-яё]/.test(name) ? name.charAt(0).toUpperCase() + name.slice(1) : name; // код в начале названия остаётся как есть
  document.title = `${$('title').textContent} · ${full}`;
  $('zip').href = ZIP;
  const checks = await fetch(`/api/practice/${LESSON}`, { cache: 'no-store', signal: limit() }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  // нет связи — не «у задания нет автопроверки» и не пустые файлы вместо заготовки
  if (!checks) return fail(LOST);
  const t = checks.parts?.[PART];
  mode = t?.mode || 'none';
  steps = t?.steps || [];
  if (mode === 'git') return fail('Практику Git делают в терминале на своём компьютере: скачайте архив.', true);
  if (!['markup', 'js'].includes(mode)) return fail('Это задание делают в редакторе на своём компьютере: скачайте архив.', true);
  const names = (set.files || []).filter((f) => TEXT.test(f));
  if (PART === 'homework' && names.length) {
    const r = await fetch(FILES + names[0], { signal: limit() }).catch(() => null);
    if (r?.status === 403) {
      const no = await r.json().catch(() => ({}));
      if (no.blocked) return location.replace('/me/'); // доступ закрыт: причина и кнопка к менеджеру на экране кабинета
      return fail(no.error || 'Домашнее задание откроется после теста урока: ответьте верно на все вопросы.');
    }
    if (r?.status === 401) return fail('Домашнее задание открывается из кабинета: войдите номером телефона и паролем.');
  }
  let lost = false;
  start = Object.fromEntries(await Promise.all(names.map(async (f) => [f, await fetch(FILES + f, { signal: limit() }).then((r) => { if (r.status >= 500) lost = true; return r.ok ? r.text() : ''; }).catch(() => { lost = true; return ''; })])));
  if (lost) return fail(LOST);
  KEY = `ml-practice:${await owner()}:${LESSON}:${PART}`;
  let saved = null;
  try { saved = JSON.parse(ls.get(KEY) || ls.get(OLD) || 'null'); } catch { saved = null; }
  if (!ls.get(KEY) && ls.get(OLD)) { ls.set(KEY, ls.get(OLD)); ls.del(OLD); }
  files = saved?.files && Object.keys(saved.files).length ? saved.files : { ...start };
  current = pick();
  page = files['index.html'] !== undefined ? 'index.html' : Object.keys(files).find((f) => /\.html?$/i.test(f)) || '';
  drawSteps();
  drawFiles();
  $('check').disabled = !steps.length;
  $('send').hidden = $('sendRes').hidden = !(ME && PART !== 'solo');
  if (!$('send').hidden) was();
  if (!steps.length) $('res').innerHTML = '<p class="pr-note">У этого задания нет автопроверки: сверяйте шаги по строке «Проверьте».</p>';
  // 27.12: цикл без конца вешал страницу на телефоне, и при каждом открытии задание зависало снова: до «Начать заново» не добраться
  if (ls.get(KEY + ':run') && track !== 'ts') { ls.del(KEY + ':run'); stuck('В прошлый раз страница зависла: похоже, в коде цикл без конца. Исправьте код, и страница запустится сама.'); } else run();
}
const limit = () => AbortSignal.timeout?.(35_000); // запрос завис: ученик видит «нет связи», а не вечное «Проверяю…»
const LOST = 'Не получилось загрузить задание: проверьте интернет и обновите страницу.';
function fail(text, archive = false) {
  $('editor').disabled = true; $('reset').hidden = true; // файлов нет: набранное здесь сохранилось бы вместо задания
  $('steps').innerHTML = `<li class="pr-wait">${esc(text)}${archive || text === LOST ? '' : ' <a href="/me/' + (track ? 'lesson/' + LESSON : '') + '">Открыть кабинет</a>'}</li>`;
  $('zip').hidden = !archive; $('zip').classList.toggle('pr-primary', archive); // задания нет: и архива нет (02.01: скачивалась сама эта страница)
  $('main').classList.add('pr-no-page', 'pr-no-console');
  $('check').hidden = true; $('send').hidden = $('sendRes').hidden = true;
}
// первым открывается файл, где ТЗ: главный файл практики (script.js, src/main.ts, index.html)
function pick() {
  const list = Object.keys(files);
  return ['src/main.ts', 'script.js', 'index.html', 'style.css'].find((f) => list.includes(f)) || list[0] || '';
}

const AFTER = /── (?:ВОПРОСЫ|БОНУС)/;
// ───────── шаги задания: что сделать и что должно получиться; «Как» и «Подсказка» — по запросу ученика
function drawSteps() {
  // исходные данные и правила стоят в файле над шагом 1, а ученик читает эту вкладку (02.01)
  const head = Object.keys(start).find((f) => /ШАГ 1\b/.test(start[f]));
  // ТЗ написано и для архива: Ctrl+S, F5 и F12 здесь не нужны
  const keys = steps.some((s) => /Ctrl ?\+ ?S|F5|F12/.test([start[head], s.what].join(' ')));
  // «Проверьте» в вёрстке просит F12 → Elements: на телефоне его нет, об этом одна строка на всё задание, а на ноутбуке он нужен (02.01)
  const text = Object.values(start).join('\n'), tools = mode !== 'js' && /F12/.test(text), phone = matchMedia('(pointer: coarse)').matches;
  const note = !keys && !tools ? '' : `Ctrl+S и F5 здесь не нужны: код сохраняется и запускается сам${tools ? '' : ', результат виден на этой странице без F12'}.${tools && phone ? ' На телефоне нет F12 и мыши: где «Проверьте» просит их, смотрите только на страницу, остальное посмотрите потом на компьютере.' : ''}`;
  // SUMMARY.md лежит в архиве, среди вкладок его нет (02.01)
  const sheet = /шпаргалк/i.test(text) ? `<a class="pr-link" href="/view/?l=${LESSON}&p=summary${ME ? '&me=1' : ''}" target="_blank" rel="noopener">Шпаргалка урока ↗</a>` : '';
  const many = new Set(steps.map((s) => s.file)).size > 1; // шаги в разных файлах: у шага назван его файл
  const from = head && steps.length ? `<li class="pr-from"><button type="button" class="pr-link" data-head="${esc(head)}">Данные и правила задания: в начале файла ${esc(head)} →</button>${sheet}${note && `<p class="pr-note">${note}</p>`}</li>` : '';
  // вопросы и бонус стоят в файле после шагов: по вкладке их не было видно (02.01)
  const tail = Object.keys(start).find((f) => AFTER.test(start[f])), ask = tail && /── ВОПРОСЫ/.test(start[tail]), bonus = tail && /── БОНУС/.test(start[tail]);
  const after = tail && steps.length ? `<li class="pr-from"><button type="button" class="pr-link" data-head="${esc(tail)}" data-after>После шагов: ${[ask && 'ответьте на вопросы', bonus && 'бонус по желанию'].filter(Boolean).join(', ')}, в конце файла ${esc(tail)} →</button></li>` : '';
  $('steps').innerHTML = steps.length ? from + steps.map((s) => {
    const st = state[s.n] || '';
    const lang = mode === 'js' ? 'js' : undefined; // в уроках HTML язык кусочка виден по нему самому
    const more = [howHtml(s.how, lang), s.hint && `<p><b>Подсказка:</b> ${codeInText(s.hint, lang)}</p>`].filter(Boolean).join('');
    return `<li class="pr-step ${st ? 'pr-' + st : ''}" data-n="${s.n}"><i aria-hidden="true">${st === 'ok' ? '✓' : st === 'bad' ? '✗' : s.n}</i><div>
      <b>Шаг ${s.n} · ${esc(cap(s.title))}</b>${s.what ? `<p>${codeInText(s.what, lang)}</p>` : ''}${seeHtml(s.see, lang)}${many && s.file && start[s.file] !== undefined ? `<button type="button" class="pr-link pr-go" data-head="${esc(s.file)}" data-step="${s.n}">Файл ${esc(s.file)} →</button>` : ''}
      ${!s.checked ? '<p class="pr-self">Этот шаг сверьте сами: автопроверка его не смотрит</p>' : ''}
      ${more ? `<details><summary>Подсказка</summary>${more}</details>` : ''}</div></li>`;
  }).join('') + after : '<li class="pr-wait">Шаги задания написаны в комментариях файла: откройте вкладку «Код».</li>';
}

// «Как» целиком из кода: цветной блок со строками и отступами, как в редакторе; с русской фразой — текстом
const howHtml = (how, lang) => how && (lang === 'js' || !/^[А-ЯЁа-яё]/.test(how) ? `<p><b>Как:</b></p><pre>${highlight(how, lang)}</pre>` : `<p><b>Как:</b> ${codeInText(how, lang)}</p>`);
const seeHtml = (see, lang) => (!see ? '' : mode === 'js' ? `<p class="pr-see"><b>Должно появиться в консоли:</b></p><pre>${esc(see)}</pre>` : `<p class="pr-see"><b>Проверьте:</b> ${codeInText(see, lang)}</p>`);

$('main').addEventListener('click', (e) => {
  if (e.target.closest('[data-why]')) return tab('task');
  const b = e.target.closest('[data-head]');
  if (!b || files[b.dataset.head] === undefined) return;
  current = b.dataset.head; drawFiles(); tab('code');
  // к своему шагу, к вопросам или к строке с ошибкой, а не к началу файла
  const ed = $('editor'), lines = ed.value.split('\n'), { step, line } = b.dataset;
  const at = Math.max(0, line ? line - 1 : step ? lines.findIndex((l) => new RegExp(`ШАГ ${step}\\b`).test(l)) : b.hasAttribute('data-after') ? lines.findIndex((l) => AFTER.test(l)) : 0);
  // длинные строки на телефоне переносятся: высоту строк выше меряем копией раскрашенного кода
  const ruler = ed.nextElementSibling.cloneNode(); Object.assign(ruler.style, { height: 'auto', width: ed.offsetWidth + 'px' }); ruler.textContent = lines.slice(0, at).join('\n'); ed.after(ruler);
  const y = at && ruler.offsetHeight; ruler.remove();
  if (line) { const from = lines.slice(0, at).join('\n').length + (at ? 1 : 0); ed.focus({ preventScroll: true }); ed.setSelectionRange(from, from + (lines[at] || '').length); }
  ed.scrollTop = Math.max(0, y - ed.clientHeight / 3);
  ed.scrollIntoView({ block: 'nearest' });
  ed.dispatchEvent(new Event('scroll'));
});

// ───────── редактор: вкладки файлов, сохранение в браузере, «+ Файл» и «Переименовать» (TypeScript #1: cart.js → cart.ts)
function drawFiles() {
  const list = Object.keys(files);
  $('files').innerHTML = list.map((f) => `<button type="button" role="tab" aria-selected="${f === current}" data-file="${esc(f)}">${esc(f)}</button>`).join('')
    + '<button type="button" class="pr-link" data-add>+ Файл</button>' + (current ? '<button type="button" class="pr-link" data-rename>Переименовать</button>' : '');
  $('editor').value = files[current] ?? '';
  $('editor').disabled = !current;
  tint();
}
$('files').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.file !== undefined) { current = b.dataset.file; drawFiles(); return; }
  if (b.hasAttribute('data-add')) {
    const name = asked(prompt('Имя нового файла, например about.html или css/style.css'));
    if (!name) return;
    if (files[name] === undefined) files[name] = '';
    current = name; save(); drawFiles(); return;
  }
  if (b.hasAttribute('data-rename')) {
    const name = asked(prompt('Новое имя файла', current));
    if (!name || name === current || files[name] !== undefined) return;
    files = Object.fromEntries(Object.entries(files).map(([k, v]) => [k === current ? name : k, v]));
    current = name; save(); drawFiles(); run();
  }
});
// путь файла внутри папки практики: без «..», абсолютных путей и странных знаков
const clean = (p) => { const s = String(p || '').trim().replace(/\\/g, '/').replace(/^\.?\/+/, ''); return /^[\w.-]+(\/[\w.-]+)*$/.test(s) && !s.split('/').includes('..') && TEXT.test(s) ? s : ''; };
// имя не подошло: сказать об этом, а не молчать (27.12)
const asked = (p) => { const s = clean(p); $('res').innerHTML = String(p || '').trim() && !s ? '<p class="pr-err">Имя файла не подошло: латинские буквы без пробелов и окончание .html, .css или .js, например about.html</p>' : ''; return s; };
let timer = 0;
const tint = tintField($('editor'), () => fileLang(current));
$('editor').addEventListener('input', () => { files[current] = $('editor').value; save(); clearTimeout(timer); timer = setTimeout(run, 700); });
// Tab в редакторе — два пробела, как в заготовках; Esc, затем Tab — уйти из поля (клавиатура не ловится навсегда, строка под редактором)
let leave = false;
$('editor').addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || e.shiftKey || leave) { leave = e.key === 'Escape' || (leave && e.key === 'Shift'); return; }
  e.preventDefault();
  const el = e.target, a = el.selectionStart, b = el.selectionEnd;
  el.setRangeText('  ', a, b, 'end');
  el.dispatchEvent(new Event('input'));
});
// то же задание открыто в другой вкладке: показываем написанное там, иначе первая же правка здесь стёрла бы его.
// В соседней вкладке вышли или вошёл другой ученик: страница открывается заново, за него и с его черновиком (02.01)
addEventListener('storage', (e) => {
  if (e.key === 'mlp_me' || e.key === 'mlp_who') return location.reload();
  if (e.key !== KEY || !e.newValue || !current) return;
  files = JSON.parse(e.newValue).files;
  if (files[current] === undefined) current = pick();
  drawFiles(); changed(); clearTimeout(timer); timer = setTimeout(run, 700);
});
function save() { ls.set(KEY, JSON.stringify({ files, at: Date.now() })); changed(); }
let sure = 0;
$('reset').addEventListener('click', () => {
  // второй щелчок в течение 4 секунд: сделанное пропадёт, поэтому спрашиваем на месте, без окна. Второе касание двойного нажатия не в счёт (02.01)
  const gap = Date.now() - sure;
  if (gap < 600) return;
  if (gap > 4000) { sure = Date.now(); $('reset').textContent = 'Стереть всё?'; setTimeout(() => { $('reset').textContent = 'Начать заново'; }, 4000); return; }
  sure = 0; files = { ...start }; state = {}; current = pick(); save(); drawFiles(); drawSteps(); $('res').innerHTML = ''; $('reset').textContent = 'Начать заново'; run();
});

// ───────── результат: страница и консоль сразу после правки (HTML, CSS, JavaScript); TypeScript — после «Проверить»
function run() {
  $('main').classList.toggle('pr-no-page', track === 'ts');
  $('main').classList.toggle('pr-no-console', track === 'html' && !Object.keys(files).some((f) => /\.m?js$/i.test(f)));
  $('console').textContent = '';
  if (track === 'ts') {
    $('pageName').textContent = 'TypeScript';
    $('console').textContent = 'TypeScript запускается при проверке: нажмите «Проверить», вывод консоли появится здесь.';
    // типы браузер не проверяет: их показывает редактор VS Code или песочница TypeScript (ссылка та же, что на слайде TypeScript #1)
    if ($('clear')) $('clear').outerHTML = '<a class="pr-link" href="https://www.typescriptlang.org/play" target="_blank" rel="noopener">Проверить типы: TypeScript Playground ↗</a>';
    return;
  }
  $('pageName').textContent = page ? `Страница · ${page}` : 'Страница';
  ls.set(KEY + ':run', '1'); ranAt = Date.now(); silent = 0;
  let loaded = false;
  showDoc($('view'), pageDoc({ files, name: page, base: location.origin + FILES })).onload = () => { ls.del(KEY + ':run'); if (loaded) silent = -1; loaded = true; }; // второй раз: страница сама ушла (форма без preventDefault), отвечать некому
}
// Цикл без конца: рамка белая и молчит. Спрашиваем её каждые полторы секунды; не ответила четыре раза подряд: убираем её и говорим почему (02.01)
const LOOP = 'Страница не отвечает: похоже, в коде цикл без конца. Проверьте, меняется ли внутри него переменная из условия.';
const stuck = (text) => { showDoc($('view'), `<body style="margin:16px;font:16px/1.5 system-ui,sans-serif">${text}`); log(text, 'error'); }; // белой страницы без слов нет
let silent = -1; // -1: рамка не запущена
setInterval(() => {
  if (silent < 0) return;
  if (document.hidden) { silent = 0; return; }
  if (silent++ < 4) return $('view').contentWindow?.postMessage('mlp-ping', '*');
  silent = -1;
  // открытое окно alert тоже молчит, а убрать рамку под ним нельзя: Chrome закрывается целиком
  if (/\b(alert|confirm|prompt)\s*\(/.test(Object.values(files).join('\n'))) log('Страница не отвечает: закройте окно с сообщением. Если его нет, в коде цикл без конца.', 'error');
  else stuck(LOOP);
}, 1500);
// обновили, пока страница ещё грузилась: она не зависла. Дольше 5 секунд — похоже на цикл без конца, пометка остаётся (27.12)
addEventListener('pagehide', () => { if (Date.now() - ranAt < 5000) ls.del(KEY + ':run'); });
addEventListener('message', (e) => {
  const m = e.data;
  if (!m || !m.__mlp || e.source !== $('view').contentWindow) return;
  if (m.pong) { if (silent > 0) silent = 0; return; }
  if (m.go) { const f = rel(page, m.go); if (files[f] !== undefined && /\.html?$/i.test(f)) { page = f; run(); } return; }
  log(m.t, m.k);
});
function log(text, kind = 'log') {
  const line = document.createElement('div');
  line.className = 'pr-log pr-' + kind;
  line.textContent = text;
  $('console').append(line);
  $('console').scrollTop = $('console').scrollHeight;
}
$('rerun').addEventListener('click', () => { if (page && !files[page]) page = files['index.html'] !== undefined ? 'index.html' : page; run(); });
$('clear').addEventListener('click', () => { $('console').textContent = ''; });

// ───────── «Проверить»: та же автопроверка, что у архива; по ссылке кабинета или коду трансляции попытка записывается за учеником
function device() {
  let d = ls.get('mlp_device') || ls.get('ml-pc-device');
  if (!d) { d = 'pc-' + Math.random().toString(36).slice(2, 12); ls.set('ml-pc-device', d); }
  return d;
}
$('check').addEventListener('click', async () => {
  if (wait > 0) return;
  const url = FROM_CABINET && ME ? `/api/me/${encodeURIComponent(ME)}/practice/${LESSON}/${PART}`
    : `/api/practice/${LESSON}/${PART}/check?device=${encodeURIComponent(device())}${LIVE ? '&code=' + encodeURIComponent(LIVE) : ''}`;
  $('check').disabled = true;
  $('check').textContent = 'Проверяю…';
  try {
    const r = await fetch(url, { signal: limit(), method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ files }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { $('res').innerHTML = `<p class="pr-err">${esc(d.error || 'Не получилось проверить: попробуйте ещё раз')}${r.status === 404 && ME ? ' <a href="/me/">Войти</a>' : ''}</p>`; cooldown(d.wait || (r.status === 429 ? WAIT : 0)); return; }
    show(d);
    cooldown(WAIT);
  } catch { $('res').innerHTML = '<p class="pr-err">Нет связи: попробуйте ещё раз</p>'; cooldown(0); }
});
function cooldown(sec) {
  wait = sec;
  const tick = () => {
    $('check').disabled = wait > 0;
    $('check').textContent = wait > 0 ? `Через ${wait} с` : 'Проверить';
    if (wait-- > 0) setTimeout(tick, 1000);
  };
  tick();
}
function show(d) {
  state = Object.fromEntries((d.steps || []).filter((s) => s.state !== 'skip').map((s) => [s.n, s.state]));
  drawSteps();
  const f = d.first, lang = mode === 'js' ? 'js' : undefined, st = f && steps.find((s) => s.n === f.n);
  const more = st?.how || st?.hint || (mode !== 'js' && st?.see); // подсказки у шага нет: не обещаем её (02.01)
  // на телефоне у кода и результата только эта строка, подробности на вкладке «Задание»: иначе от кода оставалась одна строка (02.01)
  let h = `<p class="pr-sum"><b>${d.done} из ${d.total}</b> шагов сделано${d.done < d.total ? '<button type="button" class="pr-link pr-why" data-why>Что не так →</button>' : ''}</p>`;
  // ошибка в коде и цикл без конца: настоящая причина, она раньше шага (02.01: на телефоне стояла ниже края панели)
  const notes = (list) => (list.length ? `<ul class="pr-notes">${list.map((n) => `<li>${esc(n).replace(/([\w./-]+\.(?:m?js|ts)), строка (\d+)/, (m, file, line) => (files[file] === undefined ? m : `<button type="button" class="pr-link" data-head="${file}" data-line="${line}">${m}</button>`))}</li>`).join('')}</ul>` : '');
  const aside = (n) => n.startsWith('Типы здесь не проверяются');
  h += notes((d.notes || []).filter((n) => !aside(n)));
  if (f) {
    h += `<div class="pr-hint"><b>Шаг ${f.n} · ${esc(cap(f.title))}</b>`
      + (f.labels?.length ? `<p>Не совпало: ${f.labels.map((x) => '«' + esc(x) + '»').join(', ')}.</p>` : '')
      + (f.expected?.length ? `<p>Ждали в консоли:</p><pre>${f.expected.map(esc).join('\n')}</pre><p>${f.mine?.length ? 'У вас на этом месте:' : 'У вас этих строк нет.'}</p>${f.mine?.length ? `<pre>${f.mine.map(esc).join('\n')}</pre>` : ''}` : '')
      + (!f.expected?.length && f.mine?.length ? `<p>Сейчас у вас:</p><pre>${f.mine.map(esc).join('\n')}</pre>` : '')
      + (!more ? `<p class="pr-note">${ME && !left ? `Не получается? <a href="/me/lesson/${LESSON}${ANCHOR}">Задайте вопрос</a>` : 'Не получается? Спросите преподавателя.'}</p>` : f.more ? `<details open><summary>Подробнее</summary>${howHtml(f.more.how, lang) || ''}${f.more.hint ? `<p><b>Подсказка:</b> ${codeInText(f.more.hint, lang)}</p>` : ''}${mode === 'js' ? '' : seeHtml(f.more.see, lang)}</details>`
        : '<p class="pr-note">Не получится с трёх попыток: откроется подсказка подробнее.</p>')
      + '</div>';
    const box = $('steps').parentElement; // на телефоне боком прокручивается вся страница: от кнопки она не уезжает
    if (box.scrollHeight > box.clientHeight) document.querySelector(`.pr-step[data-n="${f.n}"]`)?.scrollIntoView({ block: 'nearest' });
  } else if (d.total && d.done === d.total) h += `<div class="pr-hint pr-good"><b>${steps.every((s) => s.checked) ? 'Все шаги сделаны.</b>' : 'Все проверяемые шаги сделаны.</b><p>Шаги без автопроверки сверьте сами.</p>'}</div>`;
  h += notes((d.notes || []).filter(aside));
  if ((LIVE || FROM_CABINET) && !d.saved) h += '<p class="pr-note">Попытка не записана за вами: войдите номером телефона и паролем на странице урока.</p>';
  else if (LIVE && !ME && PART !== 'solo') h += `<p class="pr-note">Проверка ещё не сдача: сдайте работу <a href="/me/lesson/${LESSON}">в кабинете</a>.</p>`;
  // проверка ещё не сдача (27.12: все шаги сделаны, а через неделю «не сдано»): сдать отсюда же, теми же файлами
  $('send').disabled = false;
  $('res').innerHTML = h; $('res').scrollTop = 0;
  if (track === 'ts' && Array.isArray(d.logs)) { $('console').textContent = ''; d.logs.forEach((t) => log(t)); if (!d.logs.length) log('Программа ничего не вывела'); }
}

// ───────── сдача: строка под кнопками всегда говорит, чья работа, сдана ли она и какая оценка (02.01)
const ANCHOR = PART === 'homework' ? '#homework' : '';
let who = '', sent = null; // sent: последняя сдача { status, grade, shift, auto }
const say = (text, link = '') => { $('sendRes').innerHTML = (who ? `<b>${esc(who)}</b> · ` : '') + esc(text) + link; };
const mark = () => (sent.status === 'graded' ? `оценка ${sent.grade}` : 'оценка появится в кабинете');
// заморозка, выпуск или не в группе: сервер работу не примет. Проверять код можно, вместо «Сдать работу» причина, как на странице урока (02.01)
let left = '';
async function was() {
  const get = (path) => fetch(`/api/me/${encodeURIComponent(ME)}/${path}`, { cache: 'no-store', signal: limit() }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [x, c] = await Promise.all([get(`work/${LESSON}`), get('cabinet?look=1')]); // look: за посещение кабинета не считается
  if (!x || sent) return; // пока спрашивали, работу уже сдали
  who = x.who || ''; sent = x[PART]?.current || null;
  if (c?.left) {
    left = c.left.why === 'done' ? 'Курс пройден' : c.left.why === 'freeze' ? 'Обучение заморожено' : 'Вы сейчас не в группе';
    $('send').hidden = true;
    return say(`${sent ? `Сдано, ${mark()}. ` : ''}${left}: сдавать не нужно, проверить код можно.`);
  }
  say(sent ? `Сдано, ${mark()}. Исправите код: сдайте работу снова.` : 'Проверка ещё не сдача: проверьте и сдайте работу.');
}
// код после сдачи изменился: прежняя оценка не про него, сдать можно сразу
function changed() {
  if (!sent || $('send').hidden) return;
  $('send').disabled = false;
  say(`Код изменён и ещё не сдан. Сейчас ${mark()}.`);
}
$('send').onclick = send;
async function send() {
  const b = $('send');
  b.disabled = true; say('Отправляю…');
  const body = JSON.stringify(files);
  try {
    const { makeZip, sendZip } = await import('/app/zip-make.js');
    const r = await sendZip(`/api/me/${encodeURIComponent(ME)}/work/${LESSON}/${PART}`, makeZip(files), (p) => say(p < 100 ? `Отправляю… ${p}%` : 'Проверяю…'));
    const x = await r.json().catch(() => ({}));
    if (!r.ok) { say(x.error || 'Не получилось отправить: попробуйте ещё раз', r.status === 404 ? ' <a href="/me/">Войти</a>' : ''); b.disabled = false; return; }
    who = x.who || who; sent = x[PART]?.current || null;
    // шаги и ошибки сданной работы, а не прошлой проверки
    const y = b.getBoundingClientRect().top;
    if (sent?.auto?.total) show({ ...sent.auto, first: sent.auto.fix, saved: true }); else $('res').innerHTML = '';
    scrollBy(0, b.getBoundingClientRect().top - y); // телефон боком: итог над кнопками стал другой высоты, а кнопки стоят где были (02.01)
    if (JSON.stringify(files) !== body) return changed(); // пока работа уходила, код дописали
    b.disabled = true;
    const fine = !sent || sent.status !== 'graded' || sent.grade === 5;
    say(x.same ? `Эта же работа уже отправлена, ${mark()}.` : sent?.status === 'graded' ? `Принято, ${mark()}${sent.shift < 0 ? ': сдано позже, минус балл' : ''}.` : 'Отправлено. Оценка появится в кабинете.',
      LIVE ? ` <a href="/${LESSON}/?live=${LIVE}">Вернуться к уроку</a>` : ` <a href="/me/lesson/${LESSON}${ANCHOR}">${fine ? 'Вернуться к уроку' : 'Задать вопрос'}</a>`);
  } catch { say('Нет связи: попробуйте ещё раз'); b.disabled = false; }
}

// ───────── телефон: три вкладки вместо трёх колонок
document.querySelector('.pr-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });
function tab(name) {
  $('main').dataset.tab = name;
  document.querySelectorAll('.pr-tabs [data-tab]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.tab === name)));
}

load();
