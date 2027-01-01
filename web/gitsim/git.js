// Тренажёр Git в браузере (29.11, Кирилл: «Практика по git и github плохо сейчас продумана. Надо, может, как-то через сайт, чтобы они
// могли попрактиковаться в использовании команд… чтобы прям классно было»). Ядро без страницы: папки, файлы, репозиторий, «GitHub».
// run(world, строка) → { out: [строки], ok }. Ответы — как у настоящего Git (чтобы потом узнавать их в терминале), строка «→ …» —
// пояснение по-русски. Состояние — простой объект: его можно сохранить (JSON) и проверить шаги задания (web/gitsim/missions.js).

const clone = (x) => JSON.parse(JSON.stringify(x));
const sameTree = (a, b) => JSON.stringify(sortObj(a)) === JSON.stringify(sortObj(b));
const sortObj = (o) => Object.fromEntries(Object.entries(o || {}).sort(([a], [b]) => a.localeCompare(b)));
const newId = (w) => { w.n = (w.n || 0) + 1; return (((w.n * 2654435761) >>> 0).toString(16) + 'a3f9c1').slice(0, 7); };

// Мир: домашняя папка с проектами, «GitHub» с репозиториями, логин. Проект: файлы и (после git init) репозиторий.
export function createWorld({ user = 'aigul', projects = {}, github = {} } = {}) {
  return { user, cwd: '', home: projects, github, n: 0, events: [] };
}
export const project = (w) => (w.cwd ? w.home[w.cwd] : null);
const repoOf = (w) => project(w)?.repo || null;
export const headId = (r) => (r.branches[r.head] ?? null);
export const treeOf = (r, id) => (id ? r.commits[id].tree : {});
const headTree = (r) => treeOf(r, headId(r));
const ignored = (p, name) => (p.files['.gitignore'] || '').split('\n').map((x) => x.trim()).filter(Boolean)
  .some((rule) => (rule.endsWith('/') ? name.startsWith(rule) : name === rule || name.startsWith(rule + '/')));

// ───────── Состояние файлов: что в коммите, что подготовлено (git add), что изменено и новое
export function status(w) {
  const p = project(w), r = p?.repo;
  if (!r) return null;
  const H = headTree(r), I = r.index, W = p.files, out = { staged: [], changed: [], untracked: [], deleted: [] };
  for (const f of new Set([...Object.keys(H), ...Object.keys(I)])) if (H[f] !== I[f]) out.staged.push([f, !(f in H) ? 'new file' : !(f in I) ? 'deleted' : 'modified']);
  for (const f of Object.keys(I)) { if (!(f in W)) out.deleted.push(f); else if (W[f] !== I[f]) out.changed.push(f); }
  for (const f of Object.keys(W)) if (!(f in I) && !ignored(p, f)) out.untracked.push(f);
  return out;
}
// для папки на экране: у каждого файла одно состояние
export function fileStates(w) {
  const p = project(w);
  if (!p) return [];
  const s = status(w);
  return Object.keys(p.files).sort().map((f) => {
    if (!s) return [f, 'plain'];
    if (ignored(p, f) && !(f in p.repo.index)) return [f, 'ignored'];
    if (p.repo.merging?.conflicts.includes(f) && /^<<<<<<< /m.test(p.files[f])) return [f, 'conflict'];
    if (s.untracked.includes(f)) return [f, 'new'];
    if (s.changed.includes(f)) return [f, 'changed'];
    if (s.staged.some(([x]) => x === f)) return [f, 'staged'];
    return [f, 'saved'];
  });
}
const ancestors = (r, id) => { const out = new Set(), st = [id]; while (st.length) { const x = st.pop(); if (!x || out.has(x)) continue; out.add(x); const c = r.commits[x]; if (c) st.push(c.parent, c.parent2); } return out; };
const isAncestor = (r, a, b) => !a || ancestors(r, b).has(a); // a — предок b (или b содержит a)
const mergeBase = (r, a, b) => { const A = ancestors(r, a); const q = [b], seen = new Set(); while (q.length) { const x = q.shift(); if (!x || seen.has(x)) continue; seen.add(x); if (A.has(x)) return x; const c = r.commits[x]; if (c) q.push(c.parent, c.parent2); } return null; };
const dirty = (w) => { const s = status(w); return s && (s.staged.length || s.changed.length || s.deleted.length); };
const short = (msg) => msg.split('\n')[0];

function commitObj(w, r, msg, tree, parent, parent2 = null) {
  const id = newId(w);
  r.commits[id] = { id, msg, parent, parent2, tree: clone(tree), at: w.n };
  return id;
}

// ───────── «GitHub»: репозиторий — свои коммиты и ветки; url вида https://github.com/aigul/coffee-site.git
const repoName = (url) => { const m = /github\.com[/:]([\w.-]+)\/([\w.-]+?)(\.git)?\/?$/.exec(String(url || '')); return m ? m[1] + '/' + m[2] : null; };
export function ghCreate(w, name) {
  const full = w.user + '/' + name;
  if (!w.github[full]) w.github[full] = { commits: {}, branches: {}, prs: [] };
  w.events.push('gh-create:' + full);
  return full;
}
// напарник поправил файл прямо на GitHub (для «git pull»)
export function ghEdit(w, full, file, text, msg = 'Update ' + file) {
  const g = w.github[full], tip = g.branches.main;
  if (!tip) return false;
  const tree = { ...g.commits[tip].tree, [file]: text };
  const id = newId(w);
  g.commits[id] = { id, msg, parent: tip, parent2: null, tree, at: w.n };
  g.branches.main = id;
  w.events.push('gh-edit');
  return true;
}
// Pull Request: влить ветку в main прямо на GitHub (как кнопка «Merge pull request»)
export function ghMergePR(w, full, branch) {
  const g = w.github[full], tip = g?.branches[branch], main = g?.branches.main;
  if (!tip || !main) return 'Ветки нет на GitHub: сначала git push';
  const r = { commits: g.commits };
  if (isAncestor(r, tip, main)) return 'Нечего вливать: ветка уже в main';
  const ff = isAncestor(r, main, tip), { out, conflicts } = mergeTrees(treeOf(r, mergeBase(r, main, tip)), treeOf(r, main), treeOf(r, tip), branch);
  if (!ff && conflicts.length) return `Конфликт в ${conflicts.join(', ')}: GitHub сам не сольёт. У себя: git switch main, git pull, git switch ${branch}, git merge main, решите конфликт и отправьте git push`;
  const id = ff ? null : newId(w);
  if (id) g.commits[id] = { id, msg: `Merge pull request from ${branch}`, parent: main, parent2: tip, tree: out, at: w.n };
  g.branches.main = id || tip;
  g.prs.push({ branch, merged: true });
  w.events.push('gh-pr-merge:' + branch);
  return '';
}

// ───────── Команды
const HELP = ['Команды: pwd, ls, cd, mkdir, touch, cat, echo "текст" > файл (>> — дописать), clear',
  'git: init, status, add, commit -m, log, diff, restore, branch, switch, merge, remote, push, pull, fetch, clone'];
function words(line) {
  const out = []; let cur = '', q = '';
  for (const ch of line) {
    if (q) { if (ch === q) q = ''; else cur += ch; continue; }
    if (ch === '"' || ch === "'") { q = ch; continue; }
    if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = ''; } continue; }
    cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}
export function run(w, line) {
  const raw = String(line || '').trim().replace(/^\$\s*/, '');
  if (!raw) return { out: [], ok: true };
  const r = exec(w, raw);
  w.events.push((r.ok ? '$ ' : '! ') + raw); // «!»: команда ответила ошибкой, шаг задания она не закрывает (02.01)
  return r;
}
function exec(w, raw) {
  // echo "текст" > файл — до разбора на слова: стрелка может стоять без пробелов
  const echo = /^echo\s+(?:"([^"]*)"|'([^']*)'|(\S.*?))\s*(>>?)\s*(\S+)$/.exec(raw);
  if (echo) return shell(w, 'echo>', [echo[1] ?? echo[2] ?? echo[3], echo[4], echo[5]]);
  const [cmd, ...args] = words(raw);
  if (cmd === 'git') return git(w, args);
  return shell(w, cmd, args);
}
const res = (out, ok = true) => ({ out: [].concat(out), ok });
const err = (out) => res(out, false);

function shell(w, cmd, args) {
  const p = project(w);
  switch (cmd) {
    case 'help': return res(HELP);
    case 'clear': return { out: [], ok: true, clear: true };
    case 'pwd': return res('/Users/' + w.user + (w.cwd ? '/' + w.cwd : ''));
    case 'ls': {
      if (!p) return res(Object.keys(w.home).map((x) => x + '/').join('  ') || '(пусто)');
      const all = args.includes('-a') || args.includes('-la');
      const names = new Set(Object.keys(p.files).map((f) => (f.includes('/') ? f.split('/')[0] + '/' : f)));
      if (all && p.repo) names.add('.git/');
      return res([...names].filter((f) => all || !f.startsWith('.')).sort().join('  ') || '(папка пустая)');
    }
    case 'cd': {
      const to = (args[0] || '~').replace(/\/$/, '');
      if (to === '..' || to === '~') { w.cwd = ''; return res([]); }
      if (p) return err([`cd: ${to}: No such file or directory`, '→ папки проектов лежат рядом: сначала cd ..']);
      if (!w.home[to]) return err([`cd: ${to}: No such file or directory`, `→ такой папки нет. Посмотрите, что есть: ls`]);
      w.cwd = to; return res([]);
    }
    case 'mkdir': {
      const name = (args[0] || '').replace(/\/$/, '');
      if (!name) return err('mkdir: укажите имя папки');
      if (!p) { if (w.home[name]) return err(`mkdir: ${name}: File exists`); w.home[name] = { files: {}, repo: null }; return res([]); }
      p.files[name + '/.keep'] = ''; return res([]);
    }
    case 'touch': if (!p) return err('→ сначала перейдите в папку проекта: cd …'); for (const f of args) if (!(f in p.files)) p.files[f] = ''; return res([]);
    case 'cat': {
      if (!p || !(args[0] in p.files)) return err(`cat: ${args[0] || ''}: No such file or directory`);
      return res(p.files[args[0]].split('\n'));
    }
    case 'rm': if (!p || !(args[0] in p.files)) return err(`rm: ${args[0] || ''}: No such file or directory`); delete p.files[args[0]]; return res([]);
    case 'echo>': {
      if (!p) return err('→ сначала перейдите в папку проекта: cd …');
      const [raw, op, file] = args, text = raw.replace(/\\n/g, '\n'); // как echo в zsh: \n — новая строка
      p.files[file] = op === '>>' && p.files[file] ? p.files[file] + '\n' + text : text;
      return res([]);
    }
    case 'echo': return res(args.join(' '));
    case 'code': return res('→ здесь редактора нет: меняйте файл кнопкой «Изменить» в папке справа или командой echo "текст" >> файл');
    default: { const n = near(cmd, ['git', 'cd', 'ls', 'pwd', 'cat', 'echo', 'mkdir', 'touch', 'clear', 'help']); return err([`zsh: command not found: ${cmd}`, n ? `→ опечатка? ${n}` : '→ посмотрите команды: help']); }
  }
}

// опечатка в команде: ближайшая по буквам (как у Git: «The most similar command is …»)
const GIT_CMDS = ['init', 'status', 'add', 'commit', 'log', 'diff', 'restore', 'branch', 'switch', 'checkout', 'merge', 'remote', 'push', 'pull', 'fetch', 'clone', 'help'];
function near(word, list) {
  const d = (a, b) => { const m = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m[a.length][b.length]; };
  const best = list.map((x) => [x, d(word, x)]).sort((x, y) => x[1] - y[1])[0];
  return best && best[1] <= 2 ? best[0] : '';
}
function git(w, [sub, ...a]) {
  const p = project(w);
  if (!sub || sub === 'help' || sub === '--help' || sub === '-h') return res(['usage: git <command>', ...HELP]);
  if (sub === '--version' || sub === 'version') return res('git version 2.47.0');
  if (!GIT_CMDS.includes(sub)) { const n = near(sub.replace(/^-+/, ''), GIT_CMDS); return err([`git: '${sub}' is not a git command. See 'git --help'.`, ...(n ? ['', 'The most similar command is', `\t${n}`, `→ опечатка? git ${n}`] : ['→ посмотрите команды: help'])]); }
  if (sub === 'clone') return gitClone(w, a);
  if (!p) return err(['fatal: not a git repository (or any of the parent directories): .git', '→ вы не в папке проекта. cd имя-папки']);
  if (sub === 'init') {
    if (p.repo) return res(`Reinitialized existing Git repository in /Users/${w.user}/${w.cwd}/.git/`);
    p.repo = { commits: {}, branches: {}, head: 'main', index: {}, remotes: {}, tracking: {}, remoteSeen: {} };
    return res(`Initialized empty Git repository in /Users/${w.user}/${w.cwd}/.git/`);
  }
  const r = p.repo;
  if (!r) return err(['fatal: not a git repository (or any of the parent directories): .git', '→ в этой папке ещё нет истории: git init']);
  switch (sub) {
    case 'status': return gitStatus(w, a);
    case 'add': {
      if (!a.length) return err(['Nothing specified, nothing added.', '→ какой файл? git add index.html или все: git add .']);
      const all = a.includes('.') || a.includes('-A') || a.includes('--all');
      const list = all ? new Set([...Object.keys(p.files), ...Object.keys(r.index)]) : a;
      for (const f of list) {
        if (all && ignored(p, f) && !(f in r.index)) continue;
        if (f in p.files) r.index[f] = p.files[f];
        else if (f in r.index) delete r.index[f];
        else if (!all) return err(`fatal: pathspec '${f}' did not match any files`);
      }
      return res([]);
    }
    case 'commit': {
      const k = a.findIndex((x) => x === '-m' || x === '-am');
      if (a.includes('-am') || a.includes('-a')) for (const f of Object.keys(r.index)) { if (f in p.files) r.index[f] = p.files[f]; else delete r.index[f]; }
      if (k < 0 || !a[k + 1]) return err(['→ нужна подпись к снимку: git commit -m "что сделали"']);
      if (r.merging) {
        const left = r.merging.conflicts.filter((f) => /^<<<<<<< /m.test(r.index[f] || ''));
        if (left.length) return err([`error: Committing is not possible because you have unmerged files.`, `→ уберите метки <<<<<<< ======= >>>>>>> в ${left.join(', ')} и сделайте git add`]);
      }
      if (sameTree(r.index, headTree(r)) && !r.merging) {
        const s = status(w);
        return err(s.changed.length || s.untracked.length ? ['no changes added to commit (use "git add")', '→ сначала git add: в снимок попадает только подготовленное'] : ['nothing to commit, working tree clean', '→ всё уже сохранено']);
      }
      const parent = headId(r), id = commitObj(w, r, a[k + 1], r.index, parent, r.merging?.theirs || null);
      r.branches[r.head] = id;
      const s = Object.keys(r.index).filter((f) => r.index[f] !== treeOf(r, parent)[f]).length;
      r.merging = null;
      return res([`[${r.head}${parent ? '' : ' (root-commit)'} ${id}] ${a[k + 1]}`, ` ${s} file${s === 1 ? '' : 's'} changed`]);
    }
    case 'log': {
      const oneline = a.includes('--oneline'), subj = a.some((x) => x === '--format=%s' || x === '--pretty=%s');
      const out = [];
      for (let id = headId(r); id; id = r.commits[id].parent) {
        const c = r.commits[id], dec = Object.entries(r.branches).filter(([, v]) => v === id).map(([b]) => (b === r.head ? 'HEAD -> ' + b : b));
        for (const [b, v] of Object.entries(r.remoteSeen)) if (v === id) dec.push('origin/' + b);
        if (subj) out.push(short(c.msg));
        else if (oneline) out.push(`${id}${dec.length ? ` (${dec.join(', ')})` : ''} ${short(c.msg)}`);
        else out.push(`commit ${id}${dec.length ? ` (${dec.join(', ')})` : ''}`, `    ${c.msg}`, '');
      }
      return out.length ? res(out) : err([`fatal: your current branch '${r.head}' does not have any commits yet`, '→ сначала первый снимок: git add . и git commit -m "…"']);
    }
    case 'diff': {
      const staged = a.includes('--staged') || a.includes('--cached');
      const A = staged ? headTree(r) : r.index, B = staged ? r.index : p.files, out = [];
      for (const f of Object.keys(B)) if (f in A && A[f] !== B[f]) {
        out.push(`diff --git a/${f} b/${f}`);
        const x = A[f].split('\n'), y = B[f].split('\n');
        for (const l of x) if (!y.includes(l)) out.push('-' + l);
        for (const l of y) if (!x.includes(l)) out.push('+' + l);
      }
      return res(out.length ? out : staged ? '→ подготовленного (git add) нет' : '→ изменений нет: файлы как в последнем git add');
    }
    case 'restore': {
      const staged = a.includes('--staged'), files = a.filter((x) => !x.startsWith('-'));
      if (!files.length) return err('→ какой файл вернуть? git restore index.html');
      for (const f of files) {
        if (staged) { if (f in headTree(r)) r.index[f] = headTree(r)[f]; else delete r.index[f]; continue; }
        if (!(f in r.index)) return err(`error: pathspec '${f}' did not match any file(s) known to git`);
        p.files[f] = r.index[f];
      }
      return res([]);
    }
    case 'branch': {
      if (a[0] === '-d' || a[0] === '-D') {
        const b = a[1];
        if (!(b in r.branches)) return err(`error: branch '${b}' not found.`);
        if (b === r.head) return err(`error: Cannot delete branch '${b}' checked out`);
        if (a[0] === '-d' && !isAncestor(r, r.branches[b], headId(r))) return err([`error: The branch '${b}' is not fully merged.`, '→ ветку ещё не влили: сначала git merge ' + b]);
        delete r.branches[b]; return res(`Deleted branch ${b}.`);
      }
      if (a[0] === '-c' || a[0] === '-C' || a[0] === '-m' || a[0] === '-M') {
        // -c — копия текущей ветки под новым именем, -m — переименовать; перейти в ветку они не переходят
        const b = a[1];
        if (!b || b.startsWith('-')) return err([`fatal: branch name required`, '→ создать ветку и сразу перейти в неё: git switch -c имя']);
        if (b in r.branches) return err(`fatal: a branch named '${b}' already exists`);
        if (/^-[mM]$/.test(a[0])) { r.branches[b] = r.branches[r.head]; delete r.branches[r.head]; r.head = b; return res([]); }
        r.branches[b] = headId(r);
        return res(`→ ветка ${b} создана копией ${r.head}, но вы остались в ${r.head}. Создать и сразу перейти: git switch -c ${b}`);
      }
      if (a[0] && a[0].startsWith('-')) return err([`error: unknown switch '${a[0].replace(/^-+/, '')}'`, '→ список веток: git branch, создать: git branch имя, удалить: git branch -d имя']);
      if (a[0]) {
        if (!headId(r)) return err([`fatal: Not a valid object name: '${r.head}'.`, '→ ветку делают от снимка: сначала первый коммит']);
        if (a[0] in r.branches) return err(`fatal: a branch named '${a[0]}' already exists`);
        r.branches[a[0]] = headId(r); return res([]);
      }
      const names = new Set([...Object.keys(r.branches), r.head]);
      return res([...names].sort().map((b) => (b === r.head ? '* ' : '  ') + b));
    }
    case 'switch': case 'checkout': {
      const create = a[0] === '-c' || a[0] === '-b', b = create ? a[1] : a[0];
      if (!b) return err('→ куда переключиться? git switch main');
      if (b.startsWith('-')) return err([`error: unknown switch '${b.replace(/^-+/, '')}'`, '→ создать ветку и перейти: git switch -c имя, перейти: git switch имя']);
      if (b === '--') return err('→ так возвращают файл: git restore имя-файла');
      if (create) { if (b in r.branches) return err(`fatal: a branch named '${b}' already exists`); if (!headId(r)) return err('→ ветку делают от снимка: сначала первый коммит'); r.branches[b] = headId(r); }
      else if (!(b in r.branches)) {
        if (r.remoteSeen[b]) { r.branches[b] = r.remoteSeen[b]; r.tracking[b] = true; }
        else return err([`fatal: invalid reference: ${b}`, `→ такой ветки нет. Список: git branch, создать: git switch -c ${b}`]);
      }
      if (b === r.head && !create) return res(`Already on '${b}'`);
      // ветка на том же снимке (новая или ещё не ушедшая вперёд) — изменения переходят с вами, как в настоящем Git
      if (r.branches[b] === headId(r)) { r.head = b; return res(create ? `Switched to a new branch '${b}'` : `Switched to branch '${b}'`); }
      if (dirty(w)) return err(['error: Your local changes would be overwritten by checkout.', '→ сначала сохраните изменения: git add и git commit']);
      r.head = b;
      const t = headTree(r);
      for (const f of Object.keys(p.files)) if (f in r.index && !(f in t)) delete p.files[f];
      Object.assign(p.files, clone(t)); r.index = clone(t);
      return res(create ? `Switched to a new branch '${b}'` : `Switched to branch '${b}'`);
    }
    case 'merge': return gitMerge(w, a[0]);
    case 'remote': {
      if (a[0] === 'add') {
        if (!a[1] || !a[2]) return err('→ git remote add origin https://github.com/логин/репозиторий.git');
        if (r.remotes[a[1]]) return err([`error: remote ${a[1]} already exists.`, `→ поменять адрес: git remote set-url ${a[1]} ${a[2]}`]);
        r.remotes[a[1]] = a[2]; return res([]);
      }
      if (a[0] === 'set-url' || a[0] === 'remove' || a[0] === 'rm') {
        if (!r.remotes[a[1]]) return err([`error: No such remote '${a[1] || ''}'`, '→ какие адреса есть: git remote -v']);
        if (a[0] !== 'set-url') { delete r.remotes[a[1]]; r.tracking = {}; r.remoteSeen = {}; return res([]); }
        if (!a[2]) return err(`→ git remote set-url ${a[1]} https://github.com/${w.user}/имя.git`);
        r.remotes[a[1]] = a[2]; return res([]);
      }
      if (a[0] === '-v') return res(Object.entries(r.remotes).flatMap(([k, v]) => [`${k}\t${v} (fetch)`, `${k}\t${v} (push)`]));
      if (a[0]) return err([`error: Unknown subcommand: ${a[0]}`, '→ адреса: git remote -v, добавить: git remote add, поменять: git remote set-url, убрать: git remote remove']);
      return res(Object.keys(r.remotes));
    }
    case 'push': return gitPush(w, a);
    case 'fetch': return gitFetch(w);
    case 'pull': { const f = gitFetch(w); if (!f.ok) return f; return gitMerge(w, 'origin/' + r.head, true); }
    default: { const n = near(sub.replace(/^-+/, ''), GIT_CMDS); return err([`git: '${sub}' is not a git command. See 'git --help'.`, ...(n ? ['', 'The most similar command is', `\t${n}`, `→ опечатка? git ${n}`] : ['→ посмотрите команды: help'])]); }
  }
}

function gitStatus(w, a) {
  const r = repoOf(w), s = status(w), short = a.includes('--short') || a.includes('-s') || a.includes('-sb');
  if (short) {
    const out = a.includes('-sb') ? ['## ' + r.head + (r.tracking[r.head] ? '...origin/' + r.head : '')] : [];
    for (const [f, k] of s.staged) out.push((k === 'new file' ? 'A ' : k === 'deleted' ? 'D ' : 'M ') + (s.changed.includes(f) ? 'M' : ' ') + ' ' + f);
    for (const f of s.changed) if (!s.staged.some(([x]) => x === f)) out.push(' M ' + f);
    for (const f of s.deleted) out.push(' D ' + f);
    for (const f of s.untracked) out.push('?? ' + f);
    return res(out);
  }
  const out = [`On branch ${r.head}`];
  if (r.merging) out.push('You have unmerged paths.', '  (fix conflicts and run "git commit")');
  if (!headId(r)) out.push('', 'No commits yet');
  if (s.staged.length) out.push('', 'Changes to be committed:', ...s.staged.map(([f, k]) => `\t${k}:   ${f}`));
  if (s.changed.length || s.deleted.length) out.push('', 'Changes not staged for commit:', ...s.changed.map((f) => `\tmodified:   ${f}`), ...s.deleted.map((f) => `\tdeleted:    ${f}`));
  if (s.untracked.length) out.push('', 'Untracked files:', ...s.untracked.map((f) => `\t${f}`));
  if (!s.staged.length && !s.changed.length && !s.untracked.length && !s.deleted.length) out.push(headId(r) ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)');
  return res(out);
}

// файлы двух снимков вместе: правка одной стороны берётся, разные правки одного файла это конфликт
function mergeTrees(base, O, T, b) {
  const out = {}, conflicts = [];
  for (const f of new Set([...Object.keys(O), ...Object.keys(T)])) {
    if (O[f] === T[f] || T[f] === base[f]) { if (f in O) out[f] = O[f]; continue; }
    if (O[f] === base[f]) { if (f in T) out[f] = T[f]; continue; }
    conflicts.push(f);
    out[f] = `<<<<<<< HEAD\n${O[f] ?? ''}\n=======\n${T[f] ?? ''}\n>>>>>>> ${b}`;
  }
  return { out, conflicts };
}
function gitMerge(w, b, pulling = false) {
  const p = project(w), r = p.repo;
  if (!b) return err('→ какую ветку влить? git merge feature/…');
  const theirs = b.startsWith('origin/') ? r.remoteSeen[b.slice(7)] : r.branches[b];
  if (!theirs) return err(pulling ? ['→ на GitHub этой ветки ещё нет'] : [`merge: ${b} - not something we can merge`, '→ такой ветки нет: git branch']);
  if (dirty(w)) return err(['error: Your local changes would be overwritten by merge.', '→ сначала сохраните изменения: git add и git commit']);
  const ours = headId(r);
  if (isAncestor(r, theirs, ours)) return res('Already up to date.');
  const files = (id) => treeOf(r, id);
  if (!ours || isAncestor(r, ours, theirs)) {
    r.branches[r.head] = theirs;
    const t = files(theirs); Object.assign(p.files, clone(t)); r.index = clone(t);
    return res([`Updating ${ours || '0000000'}..${theirs}`, 'Fast-forward']);
  }
  const { out, conflicts } = mergeTrees(files(mergeBase(r, ours, theirs)), files(ours), files(theirs), b);
  Object.assign(p.files, clone(out));
  if (conflicts.length) {
    r.index = { ...clone(out) };
    for (const f of conflicts) r.index[f] = out[f];
    r.merging = { theirs, conflicts, branch: b };
    return err([...conflicts.map((f) => `CONFLICT (content): Merge conflict in ${f}`), 'Automatic merge failed; fix conflicts and then commit the result.',
      '→ откройте файл (cat ' + conflicts[0] + '), оставьте нужное без меток <<<<<<< ======= >>>>>>>: echo "…" > ' + conflicts[0] + ', потом git add и git commit']);
  }
  const id = commitObj(w, r, `Merge branch '${b}'`, out, ours, theirs);
  r.branches[r.head] = id; r.index = clone(out);
  return res(`Merge made by the 'ort' strategy.`);
}

function remoteOf(w, name = 'origin') {
  const r = repoOf(w), url = r.remotes[name];
  if (!url) return { error: err([`fatal: '${name}' does not appear to be a git repository`, '→ сначала адрес: git remote add origin https://github.com/' + w.user + '/имя.git']) };
  const full = repoName(url), g = full && w.github[full];
  if (!g) return { error: err([`remote: Repository not found.`, `fatal: repository '${url}' not found`, '→ репозитория нет на GitHub: создайте его справа, «Новый репозиторий». Или в адресе опечатка: git remote set-url ' + name + ' https://github.com/' + w.user + '/имя.git']) };
  return { g, full, url };
}
function gitPush(w, a) {
  const r = repoOf(w), rest = a.filter((x) => !x.startsWith('-')), setUp = a.includes('-u') || a.includes('--set-upstream');
  const remote = rest[0] || 'origin', b = rest[1] || r.head;
  if (!rest[1] && !r.tracking[r.head] && !setUp) return err([`fatal: The current branch ${r.head} has no upstream branch.`, `→ первый раз ветку отправляют с -u: git push -u origin ${r.head}`]);
  const { g, url, error } = remoteOf(w, remote);
  if (error) return error;
  const tip = r.branches[b];
  if (!tip) return err([`error: src refspec ${b} does not match any`, '→ в этой ветке ещё нет снимков: git commit']);
  for (const id of ancestors(r, tip)) g.commits[id] = clone(r.commits[id]);
  const was = g.branches[b];
  if (was && !isAncestor({ commits: g.commits }, was, tip)) return err([` ! [rejected]        ${b} -> ${b} (fetch first)`, `error: failed to push some refs to '${url}'`, '→ на GitHub есть то, чего нет у вас: сначала git pull']);
  g.branches[b] = tip; r.remoteSeen[b] = tip;
  if (setUp) r.tracking[b] = true;
  w.events.push('push:' + b);
  return res([`To ${url}`, `   ${was ? was + '..' : ' * [new branch]      '}${was ? tip + '  ' + b + ' -> ' + b : b + ' -> ' + b}`, ...(setUp ? [`branch '${b}' set up to track 'origin/${b}'.`] : [])]);
}
function gitFetch(w) {
  const r = repoOf(w), { g, url, error } = remoteOf(w);
  if (error) return error;
  for (const [id, c] of Object.entries(g.commits)) if (!r.commits[id]) r.commits[id] = clone(c);
  const out = [];
  for (const [b, id] of Object.entries(g.branches)) { if (r.remoteSeen[b] !== id) out.push(`   ${r.remoteSeen[b] || ''}..${id}  ${b} -> origin/${b}`); r.remoteSeen[b] = id; }
  return res(out.length ? [`From ${url.replace(/\.git$/, '')}`, ...out] : []);
}
function gitClone(w, [url, dir]) {
  if (project(w)) return err(['→ клонируют рядом, а не внутри проекта: сначала cd ..']);
  const full = repoName(url), g = full && w.github[full];
  if (!g) return err([`Cloning into '${dir || (full || 'repo').split('/')[1]}'...`, 'remote: Repository not found.', '→ проверьте адрес: https://github.com/логин/репозиторий.git']);
  const name = dir || full.split('/')[1];
  if (w.home[name]) return err(`fatal: destination path '${name}' already exists and is not an empty directory.`);
  const tip = g.branches.main;
  const r = { commits: clone(g.commits), branches: tip ? { main: tip } : {}, head: 'main', index: tip ? clone(g.commits[tip].tree) : {}, remotes: { origin: url }, tracking: { main: true }, remoteSeen: clone(g.branches) };
  w.home[name] = { files: tip ? clone(g.commits[tip].tree) : {}, repo: r };
  w.events.push('clone:' + name);
  return res([`Cloning into '${name}'...`, 'done.']);
}

// «Изменить файл» кнопкой (вместо редактора): дописать строку или задать текст
export function editFile(w, file, text, append = true) {
  const p = project(w);
  if (!p) return false;
  p.files[file] = append && p.files[file] ? p.files[file] + '\n' + text : text;
  w.events.push('edit:' + file);
  return true;
}
// история для рисунка: коммиты от новых к старым по всем веткам
export function graph(w) {
  const r = repoOf(w);
  if (!r) return [];
  const tips = Object.values(r.branches).filter(Boolean), seen = new Set(), list = [];
  for (const t of tips) for (const id of ancestors(r, t)) if (!seen.has(id)) { seen.add(id); list.push(r.commits[id]); }
  return list.sort((a, b) => b.at - a.at).map((c) => ({ id: c.id, msg: short(c.msg), merge: !!c.parent2, branches: Object.entries(r.branches).filter(([, v]) => v === c.id).map(([b]) => b), head: headId(r) === c.id, remote: Object.entries(r.remoteSeen).filter(([, v]) => v === c.id).map(([b]) => 'origin/' + b) }));
}
export { repoName, ancestors, isAncestor };
