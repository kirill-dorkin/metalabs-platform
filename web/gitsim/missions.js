// Задания тренажёра Git по урокам (web/gitsim/git.js): у каждого — стартовый мир и шаги. Шаг засчитывается сам, когда выполнен
// (done смотрит на состояние), активен один — следующий несделанный; «Подсказка» показывает команду. Шаги — те же, что в уроках Git #1–4.
import { createWorld, headId, status, ghCreate, ghEdit, ancestors } from './git.js';

const SITE = {
  'index.html': '<h1>Кофейня Утро</h1>\n<p>Открыты с 8:00</p>',
  'style.css': 'h1 { color: #6b3e26; }',
};
const repo = (w, name = 'coffee-site') => w.home[name]?.repo;
const commits = (r) => { let n = 0; for (let id = r && headId(r); id; id = r.commits[id].parent) n++; return n; };
const has = (r, id) => !!r && !!id && ancestors(r, headId(r)).has(id);
const ran = (w, re) => w.events.some((e) => re.test(e));
// команда re удалась после последнего события from: прежний git log или git restore за новое дело не считается (02.01)
const since = (w, from, re) => w.events.reduce((ok, e) => (from.test(e) ? false : ok || re.test(e)), false);
// тексты index.html в истории по порядку, без повторов: сколько снимков ученик сделал, неважно, важно, сохранена ли правка (02.01)
const versions = (r) => { const out = []; for (let id = r && headId(r); id; id = r.commits[id].parent) out.unshift(r.commits[id].tree['index.html']); return out.filter((t, i) => t !== undefined && t !== out[i - 1]); };
const edited = (w) => { const v = versions(repo(w)), now = w.home['coffee-site'].files['index.html']; return v.length > 1 || (v.length === 1 && now !== undefined && now !== v[0]); };
// index.html в последнем снимке ветки; ownOf: в ветке b есть снимок, которого нет в ветке other
const tipOf = (r, b) => (r?.branches[b] && r.commits[r.branches[b]].tree['index.html']) || '';
const ownOf = (r, b, other) => { const A = ancestors(r, r?.branches[other]); return !!r?.branches[b] && [...ancestors(r, r.branches[b])].some((id) => !A.has(id)); };
const OLD_HOURS = /<p>Открыты с 8:00<\/p>/;
// ветка ушла от main и часы в ней свои. Какие, неважно
const hours = (r, b, other) => ownOf(r, b, other) && !!tipOf(r, b) && !OLD_HOURS.test(tipOf(r, b)) && tipOf(r, b) !== tipOf(r, other);
// конфликт с feature/hours решён, в какую бы сторону ни вливали (02.01)
const solved = (r) => Object.values(r?.commits || {}).some((c) => c.solved?.includes('feature/hours'));
// файлы в папке такие же, как в Git. Новый файл рядом не мешает (02.01: верный git restore не засчитывался)
const same = (w) => { const s = status(w); return s && !s.changed.length && !s.deleted.length; };
// любая новая страница: имя ученик мог выбрать своё
const newPage = (tree) => Object.keys(tree || {}).some((f) => /\.html$/.test(f) && f !== 'index.html');

export const MISSIONS = {
  'git/01': {
    title: 'Git #1 · Первая история',
    intro: 'Папка coffee-site: сайт кофейни есть, а истории изменений нет. Начните историю и сделайте два снимка.',
    world: () => createWorld({ projects: { 'coffee-site': { files: { ...SITE }, repo: null } } }),
    steps: [
      { text: 'Перейдите в папку проекта coffee-site', hint: 'cd coffee-site', done: (w) => w.cwd === 'coffee-site' || !!repo(w) },
      { text: 'Начните историю: создайте репозиторий', hint: 'git init', done: (w) => !!repo(w) },
      { text: 'Посмотрите, что Git видит в папке', hint: 'git status', done: (w) => ran(w, /^\$ git status/) && !!repo(w) },
      { text: 'Подготовьте к снимку оба файла: index.html и style.css', hint: 'git add .', done: (w) => !!repo(w) && Object.keys(SITE).every((f) => f in repo(w).index) },
      { text: 'Сделайте первый снимок с подписью', hint: 'git commit -m "Главная кофейни"', done: (w) => commits(repo(w)) >= 1 },
      { text: 'Измените index.html: допишите строку «Меню» (кнопка «Изменить» у файла или echo)', hint: 'echo "<p>Меню: латте, капучино</p>" >> index.html', done: edited },
      { text: 'Посмотрите, что изменилось', hint: 'git diff', done: (w) => ran(w, /^saw-change:.*index\.html/) || (versions(repo(w)).length > 1 && since(w, /^\$ git commit/, /^\$ git (diff|status|log)/)) },
      { text: 'Сохраните изменение новым снимком', hint: 'git add index.html\ngit commit -m "Меню"', done: (w) => versions(repo(w)).length > 1 },
      { text: 'Посмотрите журнал: новый снимок сверху', hint: 'git log --oneline', done: (w) => since(w, /^\$ git commit/, /^\$ git log/) },
      { text: 'Испортите файл и верните его, как в последнем снимке', hint: 'echo "ой" > index.html\ngit restore index.html', done: (w) => since(w, /^\$ git commit/, /^restored/) && same(w) },
    ],
  },
  'git/02': {
    title: 'Git #2 · GitHub',
    intro: 'У проекта один снимок. Отправьте историю на GitHub, заберите правку напарника и скачайте проект как на новом ноутбуке.',
    world: () => {
      const w = createWorld({ projects: { 'coffee-site': { files: { ...SITE }, repo: null } } });
      return prepared(w, ['Главная кофейни']);
    },
    steps: [
      { text: 'Создайте на GitHub пустой репозиторий coffee-site (кнопка справа «Новый репозиторий»)', hint: 'Справа: «GitHub» → «Новый репозиторий» → coffee-site', done: (w) => !!w.github['aigul/coffee-site'] },
      { text: 'Свяжите папку с GitHub: добавьте адрес origin', hint: 'git remote add origin https://github.com/aigul/coffee-site.git', done: (w) => !!repo(w)?.remotes.origin },
      { text: 'Отправьте историю (первый раз с -u)', hint: 'git push -u origin main', done: (w) => !!w.github['aigul/coffee-site']?.branches.main },
      { text: 'Напарник поправил README на GitHub (кнопка «Правка на GitHub»). Заберите правку себе', hint: 'Справа: «Правка на GitHub», потом:\ngit pull', done: (w) => ran(w, /^gh-edit/) && has(repo(w), w.github['aigul/coffee-site']?.branches.main) },
      { text: 'Проверьте, что всё на месте: в журнале правка напарника', hint: 'git log --oneline', done: (w) => since(w, /^\$ git (pull|merge|commit)/, /^\$ git log/) && ran(w, /^gh-edit/) },
      { text: 'Новый ноутбук: выйдите из папки и скачайте проект с GitHub копией coffee-copy', hint: 'cd ..\ngit clone https://github.com/aigul/coffee-site.git coffee-copy', done: (w) => !!w.home['coffee-copy']?.repo },
    ],
  },
  'git/03': {
    title: 'Git #3 · Ветки и конфликт',
    intro: 'Подвал сайта делаем в своей ветке, вливаем в main. Потом двое правят одну строку: разберитесь с конфликтом.',
    world: () => prepared(createWorld({ projects: { 'coffee-site': { files: { ...SITE }, repo: null } } }), ['Главная кофейни']),
    steps: [
      { text: 'Посмотрите ветки: вы в main', hint: 'git branch', done: (w) => ran(w, /^\$ git branch( -\S+)*$/) },
      { text: 'Создайте ветку feature/footer и сразу перейдите в неё', hint: 'git switch -c feature/footer', done: (w) => { const r = repo(w); return !!r?.branches['feature/footer'] && (r.head === 'feature/footer' || tipOf(r, 'feature/footer') !== SITE['index.html']); } },
      { text: 'Допишите подвал в index.html и сохраните снимком в ветке', hint: 'echo "<footer>Бишкек, ул. Киевская 1</footer>" >> index.html\ngit add index.html\ngit commit -m "Подвал"', done: (w) => { const t = tipOf(repo(w), 'feature/footer'); return !!t && t !== SITE['index.html']; } },
      { text: 'Вернитесь в main и влейте ветку', hint: 'git switch main\ngit merge feature/footer', done: (w) => { const r = repo(w); return !!r && tipOf(r, 'main') !== SITE['index.html'] && !ownOf(r, 'feature/footer', 'main'); } },
      { text: 'Конфликт: создайте ветку feature/hours, замените в ней в index.html строку «Открыты с 8:00» на другие часы (например, 7:00) и сохраните снимком', hint: 'git switch -c feature/hours\necho "<h1>Кофейня Утро</h1>\\n<p>Открыты с 7:00</p>\\n<footer>Бишкек</footer>" > index.html\ngit commit -am "Часы с 7"', done: (w) => hours(repo(w), 'feature/hours', 'main') },
      { text: 'Вернитесь в main (feature/hours пока не вливайте), замените ту же строку на третьи часы и сохраните снимком', hint: 'git switch main\necho "<h1>Кофейня Утро</h1>\\n<p>Открыты с 9:00</p>\\n<footer>Бишкек</footer>" > index.html\ngit commit -am "Часы с 9"', done: (w) => hours(repo(w), 'main', 'feature/hours') && ownOf(repo(w), 'feature/hours', 'main') },
      { text: 'Влейте feature/hours: Git остановится на конфликте', hint: 'git merge feature/hours', done: (w) => !!repo(w)?.merging || solved(repo(w)) },
      { text: 'Оставьте одну строку часов без меток <<<<<<< ======= >>>>>>> и завершите слияние', hint: 'cat index.html\necho "<h1>Кофейня Утро</h1>\\n<p>Открыты с 8:00</p>\\n<footer>Бишкек</footer>" > index.html\ngit add index.html\ngit commit -m "Часы: решили конфликт"', done: (w) => { const r = repo(w); return solved(r) && !r.merging && !/^(<{7}|={7}|>{7})/m.test(r.commits[headId(r)].tree['index.html'] || ''); } },
    ],
  },
  'git/04': {
    title: 'Git #4 · Проект в паре',
    intro: 'Вы с напарником делаете сайт. Каждый в своей ветке, в main попадает только через Pull Request с ревью.',
    world: () => {
      const w = prepared(createWorld({ projects: { 'master-site': { files: { 'index.html': '<h1>Мастерская</h1>', 'style.css': 'body { margin: 0; }' }, repo: null } } }), ['Каркас сайта'], 'master-site');
      ghCreate(w, 'master-site');
      const r = w.home['master-site'].repo, g = w.github['aigul/master-site'];
      r.remotes.origin = 'https://github.com/aigul/master-site.git';
      for (const [id, c] of Object.entries(r.commits)) g.commits[id] = JSON.parse(JSON.stringify(c));
      g.branches.main = r.branches.main; r.remoteSeen.main = r.branches.main; r.tracking.main = true;
      return w;
    },
    steps: [
      { text: 'Создайте ветку своей задачи feature/contacts и перейдите в неё', hint: 'git switch -c feature/contacts', done: (w) => { const r = repo(w, 'master-site'); return !!r?.branches['feature/contacts'] && (r.head === 'feature/contacts' || r.branches['feature/contacts'] !== r.branches.main); } },
      { text: 'Сделайте в этой ветке страницу контактов contacts.html и сохраните снимком', hint: 'echo "<h1>Контакты</h1>" > contacts.html\ngit add contacts.html\ngit commit -m "Страница контактов"', done: (w) => { const r = repo(w, 'master-site'); return ownOf(r, 'feature/contacts', 'main') && newPage(r.commits[r.branches['feature/contacts']]?.tree); } },
      { text: 'Отправьте ветку на GitHub', hint: 'git push -u origin feature/contacts', done: (w) => { const g = w.github['aigul/master-site']; return newPage(g.commits[g.branches['feature/contacts']]?.tree); } },
      { text: 'На GitHub откройте Pull Request и влейте его после ревью (кнопка справа)', hint: 'Справа: «GitHub» → «Pull Request: feature/contacts → main» → «Merge»', done: (w) => w.github['aigul/master-site'].prs.some((x) => x.branch === 'feature/contacts' && x.merged) },
      { text: 'Вернитесь в main и заберите влитое', hint: 'git switch main\ngit pull', done: (w) => { const r = repo(w, 'master-site'); return r && r.head === 'main' && has(r, w.github['aigul/master-site'].branches.main) && newPage(w.home['master-site'].files); } },
      { text: 'Удалите ветку задачи: она влита', hint: 'git branch -d feature/contacts', done: (w) => { const r = repo(w, 'master-site'); return !!r && !r.branches['feature/contacts'] && w.github['aigul/master-site'].prs.some((x) => x.merged); } },
    ],
  },
};

// проект, где init и первые снимки уже были: сразу в папке, история есть
function prepared(w, msgs, name = 'coffee-site') {
  const p = w.home[name];
  p.repo = { commits: {}, branches: {}, head: 'main', index: {}, remotes: {}, tracking: {}, remoteSeen: {} };
  let parent = null;
  for (const msg of msgs) {
    w.n = (w.n || 0) + 1;
    const id = ((w.n * 2654435761) >>> 0).toString(16).slice(0, 7);
    p.repo.commits[id] = { id, msg, parent, parent2: null, tree: { ...p.files }, at: w.n };
    parent = id;
  }
  p.repo.branches.main = parent;
  p.repo.index = { ...p.files };
  w.cwd = name;
  return w;
}

// какой шаг активен: первый несделанный (сделанные раньше не «отваливаются»: отмечены, как только выполнены)
export function progress(m, w, done = []) {
  const marks = m.steps.map((s, i) => done[i] || !!s.done(w));
  // шаг засчитан, только если засчитаны предыдущие: порядок как в уроке
  for (let i = 0; i < marks.length; i++) if (marks[i] && i > 0 && !marks[i - 1]) marks[i] = false;
  return { marks, active: marks.indexOf(false) };
}
export { ghEdit, ghCreate };
