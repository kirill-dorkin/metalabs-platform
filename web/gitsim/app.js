// Тренажёр Git: страница (web/gitsim/index.html). Ядро команд — git.js, задания — missions.js. Адрес: /gitsim/?m=git/01 … git/04.
// Слева задание: активен один шаг, «Подсказка» показывает команду (её надо набрать самому — так руки привыкают к командам).
// Справа — что команда сделала: файлы и их состояние, история коммитов, GitHub. Всё хранится на этом устройстве (localStorage):
// закрыл вкладку — вернулся туда же; «Начать заново» — с начала задания.
import { run, project, fileStates, graph, editFile, ghCreate, ghEdit, ghMergePR } from './git.js';
import { MISSIONS, progress } from './missions.js';
import { highlight, tintField, fileLang } from '/app/core.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const ids = Object.keys(MISSIONS);
const mid = ids.includes(new URLSearchParams(location.search).get('m')) ? new URLSearchParams(location.search).get('m') : ids[0];
const LIVE = new URLSearchParams(location.search).get('live') || '', ME = ls.get('mlp_me') || '';
// работа своя у каждого ученика (02.01): на общем компьютере чужой прогресс уходил на сервер за следующего. Ученик: постоянный отпечаток
// из кабинета (mlp_who, как у черновиков практики), без входа: конец номера устройства, его стирает «Выйти»
const OWNER = (ME && ls.get('mlp_who')) || (ls.get('mlp_device') || '').slice(-6);
const M = MISSIONS[mid], keyOf = (id) => `gitsim:${OWNER || 'anon'}:${id}`, KEY = keyOf(mid);
const href = (id) => `?m=${id}${LIVE ? '&live=' + encodeURIComponent(LIVE) : ''}`; // без live урок не узнаёт ученика и не записывает шаги
const made = (id) => { try { return !!JSON.parse(ls.get(keyOf(id)) || 'null')?.complete; } catch { return false; } };
let S = null, editing = null, hintOpen = -1, hist = [], histAt = -1;

function fresh() { return { world: M.world(), done: [], log: [{ t: 'dim', s: 'Терминал тренажёра: набирайте команды, как в настоящем. help покажет список команд.' }] }; }
function load() { try { S = JSON.parse(ls.get(KEY) || 'null'); } catch { S = null; } if (!S || !S.world) S = fresh(); }
const save = () => ls.set(KEY, JSON.stringify(S));
const promptText = () => `${S.world.user}@mac ${S.world.cwd || '~'} %`;

function tabs() {
  $('tabs').innerHTML = ids.map((id) => `<a class="gs-tab" href="${href(id)}"${id === mid ? ' aria-current="page"' : ''}>${esc(MISSIONS[id].title.split(' · ')[0])}${made(id) ? '<span class="gs-tab-ok" aria-label="сделано">✓</span>' : ''}</a>`).join('');
}
function missionHtml() {
  const p = progress(M, S.world, S.done);
  S.done = p.marks; S.complete = p.active === -1;
  const n = p.marks.filter(Boolean).length, next = ids[ids.indexOf(mid) + 1] || ids.find((id) => id !== mid && !made(id));
  $('mission').innerHTML = `<h2>${esc(M.title)}</h2><p class="gs-intro">${esc(M.intro)}</p><div class="gs-count">Сделано ${n} из ${M.steps.length}</div>
    <ol class="gs-steps">${M.steps.map((s, i) => `<li class="gs-step ${p.marks[i] ? 'done' : i === p.active ? 'now' : 'wait'}"${i === p.active ? ' aria-current="step"' : ''}><span class="n">${p.marks[i] ? '✓' : i + 1}</span><div>${esc(s.text)}
      ${i === p.active ? `<div class="gs-hint">${hintOpen === i ? `<pre class="code-dark">${highlight(s.hint, 'bash')}</pre>` : '<button type="button" class="gs-link" data-hint>Подсказка</button>'}</div>` : ''}</div></li>`).join('')}</ol>
    ${S.complete ? `<div class="gs-done">Задание сделано! ${next ? `Дальше: <a href="${href(next)}">${esc(MISSIONS[next].title)}</a>` : 'Все четыре задания пройдены.'}</div>` : ''}`;
  // активный шаг (или итог) виден: список прокручивается сам, страница не двигается
  const box = $('mission'), a = box.getBoundingClientRect(), b = box.querySelector('.gs-step.now, .gs-done').getBoundingClientRect();
  if (b.bottom > a.bottom - 12) box.scrollTop += b.bottom - a.bottom + 12; else if (b.top < a.top + 12) box.scrollTop -= a.top - b.top + 12;
}
function folderHtml() {
  const w = S.world, p = project(w);
  if (!p) {
    const names = Object.keys(w.home);
    $('folder').innerHTML = `<h3>Папка /Users/${esc(w.user)} <small>вы здесь</small></h3>${names.length ? `<ul class="gs-files">${names.map((f) => `<li class="gs-file">${DIR}<span class="name">${esc(f)}/</span><span class="chip ${w.home[f].repo ? 'saved' : 'plain'}">${w.home[f].repo ? 'с историей Git' : 'без Git'}</span></li>`).join('')}</ul><p class="gs-empty" style="margin-top:8px">Войти в папку проекта: <code>${highlight('cd ' + names[0], 'bash')}</code></p>` : '<p class="gs-empty">Пусто</p>'}`;
    return;
  }
  const LBL = { conflict: 'конфликт', new: 'новый', changed: 'изменён', staged: 'готов к снимку', saved: 'сохранён', ignored: 'не в Git', plain: 'без Git' };
  const st = fileStates(w);
  $('folder').innerHTML = `<h3>${DIR} ${esc(w.cwd)}/ <small>${p.repo ? 'ветка ' + esc(p.repo.head) : 'истории Git нет'}</small></h3>
    <ul class="gs-files">${st.map(([f, k]) => `<li class="gs-file">${FILE}<span class="name">${esc(f)}</span><span class="chip ${k}">${LBL[k]}</span><button type="button" class="gs-link" data-edit="${esc(f)}">Изменить</button></li>`).join('') || '<li class="gs-empty">Файлов нет</li>'}</ul>
    ${editing ? `<form class="gs-edit" id="editForm"><label class="gs-empty" for="editText">${esc(editing)}: как в редакторе, поменяйте текст и сохраните файл</label><textarea id="editText" spellcheck="false">${esc(p.files[editing] ?? '')}</textarea><div class="row"><button class="gs-btn main">Сохранить файл</button><button type="button" class="gs-btn" data-cancel>Отмена</button></div></form>` : ''}`;
}
const tintEdit = () => { if ($('editText')) tintField($('editText'), () => fileLang(editing || '')); };
function historyHtml() {
  const g = graph(S.world), p = project(S.world);
  $('history').innerHTML = `<h3>История коммитов <small>${g.length ? g.length + ' ' + (g.length % 10 === 1 && g.length % 100 !== 11 ? 'снимок' : g.length % 10 >= 2 && g.length % 10 <= 4 && (g.length % 100 < 10 || g.length % 100 >= 20) ? 'снимка' : 'снимков') : ''}</small></h3>${!p?.repo ? '<p class="gs-empty">Истории нет: <code>' + highlight('git init', 'bash') + '</code></p>' : g.length ? `<ul class="gs-commits">${g.map((c) => `<li class="gs-commit${c.head ? ' head' : ''}${c.merge ? ' merge' : ''}"><span class="dot"></span><div>${esc(c.msg)} <code>${c.id}</code><div>${c.branches.map((b) => `<span class="gs-tag${c.head && b === p.repo.head ? ' head' : ''}">${c.head && b === p.repo.head ? 'HEAD → ' : ''}${esc(b)}</span>`).join('')}${c.remote.map((b) => `<span class="gs-tag remote">${esc(b)}</span>`).join('')}</div></div></li>`).join('')}</ul>` : '<p class="gs-empty">Снимков ещё нет: git add и git commit -m "…"</p>'}`;
}
function githubHtml() {
  const w = S.world, mine = Object.entries(w.github).filter(([k]) => k.startsWith(w.user + '/'));
  $('github').innerHTML = `<h3>${GH} GitHub <small>${esc(w.user)}</small></h3><div class="gs-gh">
    ${mine.map(([full, g]) => `<div class="repo">${esc(full)}</div>
      ${Object.keys(g.branches).length ? Object.entries(g.branches).map(([b, id]) => `<div class="br"><span>${esc(b)}</span><span>${esc(g.commits[id]?.msg.split('\n')[0] || '')}</span></div>`).join('') : '<p class="gs-empty">Пустой: отправьте историю git push</p>'}
      <div class="row">${g.branches.main ? `<button type="button" class="gs-btn" data-ghedit="${esc(full)}">Правка на GitHub</button>` : ''}
        ${Object.keys(g.branches).filter((b) => b !== 'main').map((b) => `<button type="button" class="gs-btn main" data-pr="${esc(full)}|${esc(b)}">Pull Request: ${esc(b)} → main · Merge</button>`).join('')}</div>`).join('')}
    <form class="row" id="newRepo"><input name="name" value="${mine.length ? '' : 'coffee-site'}" placeholder="имя репозитория" aria-label="Имя нового репозитория"><button class="gs-btn${mine.length ? '' : ' main'}">Новый репозиторий</button></form></div>`;
}
const DIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.3l2 2.2h8.7A1.5 1.5 0 0 1 21 8.7v8.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/></svg>';
const FILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3h7.5l4.5 4.5V21h-12z"/><path d="M14 3v4.5h4.5"/></svg>';
const GH = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5a3.9 3.9 0 0 1 1-2.7 3.6 3.6 0 0 1 .1-2.7s.8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .4 1 .4 2 .1 2.7a3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.8V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>';

function outHtml() {
  const box = $('out');
  box.innerHTML = S.log.map((x) => (x.t === 'cmd' ? `<div class="cmd"><b>${esc(x.p)}</b> ${highlight(x.s, 'bash')}</div>` : `<div class="${x.t}">${esc(x.s) || ' '}</div>`)).join('');
  box.scrollTop = box.scrollHeight;
  $('prompt').textContent = promptText();
  $('termTitle').textContent = 'Терминал · ' + (S.world.cwd || '~');
}
function render() {
  // команда в терминале перерисовывает всё: несохранённый текст открытого файла и имя репозитория остаются как были
  const text = $('editText')?.value, was = editing, repo = document.querySelector('#newRepo input');
  const name = repo && repo.value !== repo.defaultValue ? repo.value : null;
  missionHtml(); folderHtml(); historyHtml(); githubHtml(); outHtml(); save(); tabs(); report();
  if (text !== undefined && was && $('editText')) $('editText').value = text;
  tintEdit();
  if (name !== null) document.querySelector('#newRepo input').value = name;
}

// ───────── результат за учеником (29.11, Кирилл: «чтобы результаты тренажёра записывались за учеником»): сколько шагов сделано.
// Ученика узнаём по личной ссылке кабинета на этом устройстве (mlp_me) или по ссылке урока группы (?live=…) и устройству (mlp_device).
// Без них — только на этом устройстве. Отправляем, когда шагов стало больше
let sent = -1;
function report() {
  const done = S.done.filter(Boolean).length;
  if (done <= sent || (!ME && !LIVE) || !OWNER) return; // чья работа, неизвестно: за ученика не записываем
  sent = done;
  const url = ME ? '/api/me/' + encodeURIComponent(ME) + '/gitsim' : '/api/live/' + encodeURIComponent(LIVE) + '/gitsim';
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ mission: mid, done, total: M.steps.length, device: ls.get('mlp_device') || '' }) }).catch(() => { sent = -1; });
}

// ───────── ввод команды
function exec(line) {
  S.log.push({ t: 'cmd', p: promptText(), s: line });
  const r = run(S.world, line);
  if (r.clear) S.log = [];
  else for (const s of r.out) S.log.push({ t: /^→/.test(s) ? 'why' : r.ok ? 'out' : 'bad', s });
  if (S.log.length > 400) S.log = S.log.slice(-400);
  hintOpen = -1;
  render();
}
$('line').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('cmd').value; $('cmd').value = '';
  if (v.trim()) { hist.push(v); histAt = hist.length; }
  exec(v);
});
// ↑ ↓ — прошлые команды; Tab — дописать команду или имя файла
const WORDS = ['git', 'config', 'init', 'status', 'add', 'commit', 'log', 'diff', 'restore', 'branch', 'switch', 'checkout', 'merge', 'remote', 'push', 'pull', 'fetch', 'clone', 'cd', 'ls', 'cat', 'echo', 'mkdir', 'touch', 'pwd', 'clear', 'help', 'origin', 'main', '--oneline', '--short'];
$('cmd').addEventListener('keydown', (e) => {
  const inp = e.currentTarget;
  if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); histAt = Math.max(0, histAt - 1); inp.value = hist[histAt]; }
  else if (e.key === 'ArrowDown' && hist.length) { e.preventDefault(); histAt = Math.min(hist.length, histAt + 1); inp.value = hist[histAt] || ''; }
  else if (e.key === 'Tab') {
    e.preventDefault();
    const parts = inp.value.split(' '), last = parts.pop(), p = project(S.world);
    const pool = [...WORDS, ...(p ? Object.keys(p.files) : Object.keys(S.world.home)), ...(p?.repo ? Object.keys(p.repo.branches) : [])];
    const hit = last && pool.filter((x) => x.startsWith(last));
    if (hit && hit.length === 1) inp.value = [...parts, hit[0]].join(' ') + ' ';
  }
});
document.addEventListener('click', (e) => {
  const t = e.target.closest('button, a'); if (!t) return;
  if (t.matches('[data-hint]')) { hintOpen = progress(M, S.world, S.done).active; missionHtml(); return; }
  if (t.matches('[data-edit]')) { editing = t.dataset.edit; folderHtml(); tintEdit(); $('editText')?.focus(); return; }
  if (t.matches('[data-cancel]')) { editing = null; folderHtml(); return; }
  if (t.matches('[data-ghedit]')) { ghEdit(S.world, t.dataset.ghedit, 'README.md', '# Кофейня Утро\nСайт кофейни. Правка напарника.', 'Описание проекта'); S.log.push({ t: 'why', s: '→ напарник поправил README.md на GitHub. У вас этой правки ещё нет: git pull' }); render(); return; }
  if (t.matches('[data-pr]')) { const [full, b] = t.dataset.pr.split('|'); const er = ghMergePR(S.world, full, b); S.log.push({ t: er ? 'bad' : 'why', s: er ? '→ ' + er : `→ на GitHub Pull Request ${b} → main влит. У вас main ещё старый: git switch main и git pull` }); render(); return; }
  if (t.id === 'reset' && confirm('Начать задание заново? Всё, что сделали в нём, сотрётся.')) { S = fresh(); editing = null; render(); $('cmd').focus(); }
});
document.addEventListener('submit', (e) => {
  if (e.target.id === 'editForm') { e.preventDefault(); editFile(S.world, editing, $('editText').value, false); S.log.push({ t: 'why', s: `→ файл ${editing} изменён и сохранён в папке. Для Git это ещё не снимок: посмотрите git status` }); editing = null; render(); return; }
  if (e.target.id === 'newRepo') {
    e.preventDefault();
    const name = e.target.name.value.trim().replace(/[^\w.-]/g, '-');
    if (!name) return;
    const full = ghCreate(S.world, name);
    S.log.push({ t: 'why', s: `→ на GitHub создан пустой репозиторий ${full}. Адрес: https://github.com/${full}.git` });
    e.target.reset(); // имя уже стало репозиторием
    render();
  }
});

// в соседней вкладке вышли или вошёл другой ученик: страница открывается заново, за него (02.01)
addEventListener('storage', (e) => { if (e.key === 'mlp_me' || e.key === 'mlp_who') location.reload(); });
// чья это работа: на общем компьютере мог остаться другой ученик
if (ME) fetch(`/api/me/${encodeURIComponent(ME)}/work/${mid}`).then((r) => r.json()).then((x) => { $('who').textContent = x.who || ''; }).catch(() => {});

load();
render();
if (matchMedia('(pointer: fine)').matches) $('cmd').focus();
