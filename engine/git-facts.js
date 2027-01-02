// Итог практики Git как список фактов (SPEC.md, модуль 12): у эталона — после скрипта решения, у ученика — из его папки .git.
// Сравнение — по наличию факта: «коммит: Первая версия сайта», «в последнем коммите: style.css», «.gitignore: notes.txt»,
// «в последнем коммите нет: notes.txt», «ветка: feature», «сейчас на ветке: main», «слияний: 1», «связан с GitHub: да», «отправлено на GitHub: да».
// Хэши, даты и авторы не сравниваются.
import { openRepo } from './git-read.js';
import { plain } from './graders/plain.js';

export const norm = (s) => String(s).replace(/\s+/g, ' ').trim().toLowerCase();
// Есть ли у ученика факт из задания (27.12). Не ошибки: точка в конце подписи коммита, «е» вместо «ё», «drafts» без косой черты
// и лишнее слияние (его делает git pull, когда правили и там, и там)
export function hasFact(want, facts) {
  const key = (f) => { const t = norm(plain(f)); return t.startsWith('коммит:') ? t.replace(/[.!]+$/, '') : t.startsWith('.gitignore:') ? t.replace(/: \//, ': ').replace(/\/$/, '') : t; };
  const merges = /^слияний: (\d+)$/.exec(want);
  return merges ? facts.some((f) => Number(/^слияний: (\d+)$/.exec(f)?.[1]) >= Number(merges[1])) : facts.some((f) => key(f) === key(want));
}

// Что написано в файле последнего коммита (02.01: логотипа на странице нет, цена прежняя, а «Все шаги выполнены»).
// w: { file, re, exact }; комментарии HTML не считаются. exact: большие и маленькие буквы важны (путь к файлу на GitHub Pages)
export const inside = (w, read) => read(w.file) !== null && new RegExp(w.re, w.exact ? 'm' : 'mi').test(read(w.file).replace(/<!--[\s\S]*?-->/g, ''));

// files — содержимое папки .git ({ путь от .git: Buffer }); absent — файлы, которых в коммите быть не должно (из задания)
export function gitFacts(files, { absent = [] } = {}) {
  const r = openRepo(files);
  if (!r.head) return { facts: ['коммитов: 0'], error: null, read: () => null, ahead: [] };
  // что видно с этого коммита: его история и файлы
  const at = (sha) => {
    const log = r.log(sha), tree = r.tree(r.commit(sha).tree), out = [];
    for (const c of log) out.push('коммит: ' + c.subject);
    out.push('коммитов: ' + log.length);
    out.push('слияний: ' + log.filter((c) => c.parents.length > 1).length);
    for (const p of Object.keys(tree).sort()) out.push('в последнем коммите: ' + p);
    for (const p of absent) if (!tree[p]) out.push('в последнем коммите нет: ' + p);
    if (tree['.gitignore']) for (const l of r.blob(tree['.gitignore']).toString('utf8').split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'))) out.push('.gitignore: ' + l);
    return { log, facts: out, read: (f) => (tree[f] ? r.blob(tree[f]).toString('utf8') : null) };
  };
  const { log, facts: seen, read } = at(r.head);
  const out = ['сейчас на ветке: ' + (r.branch || '(без ветки)'), ...r.branches.map((b) => 'ветка: ' + b), ...seen];
  const origin = r.remotes.includes('origin');
  out.push('связан с GitHub: ' + (origin ? 'да' : 'нет'));
  if (origin) out.push('отправлено на GitHub: ' + (r.branch && r.refs['refs/remotes/origin/' + r.branch] === r.head ? 'да' : 'нет'));
  // что именно не совпало с GitHub: ahead — подписи коммитов, которых там нет (новые сверху), behind — на GitHub есть то, чего нет здесь (02.01)
  const there = r.branch && r.refs['refs/remotes/origin/' + r.branch];
  let push = null;
  if (origin && there && there !== r.head) try {
    const theirs = new Set(r.log(there).map((c) => c.sha));
    push = { ahead: log.filter((c) => !theirs.has(c.sha)).map((c) => c.subject), behind: !log.some((c) => c.sha === there) };
  } catch { /* коммита с GitHub в архиве нет */ }
  // забыт git pull (02.01): нужное уже есть на GitHub (был git fetch) или в ветке, которая ушла дальше этой
  const ahead = [];
  if (origin && r.branch) for (const [ref, sha] of Object.entries(r.refs)) {
    const remote = ref === 'refs/remotes/origin/' + r.branch, name = ref.replace(/^refs\/(heads|remotes\/origin)\//, '');
    if (sha === r.head || !/^refs\/(heads|remotes\/origin)\//.test(ref) || name === 'HEAD') continue;
    try { const x = at(sha); if (remote ? !log.some((c) => c.sha === sha) : x.log.some((c) => c.sha === r.head)) ahead[remote ? 'unshift' : 'push']({ name: remote ? null : name, facts: x.facts, read: x.read }); } catch { /* объектов этой ветки в архиве нет */ }
  }
  return { facts: [...new Set(out)], push, read, ahead };
}

// Шаги TASK.md: «── ШАГ N · НАЗВАНИЕ ──», «Что:», «Как:», «Подсказка:», «Проверьте:» (+ строки-продолжения с отступом)
export function taskSteps(text) {
  const steps = [];
  let cur = null, key = null;
  for (const line of String(text).split('\n')) {
    const h = line.match(/──\s*ШАГ\s+(\d+)\s*·\s*(.+?)\s*──/);
    if (h) { cur = { n: Number(h[1]), title: h[2].trim(), what: '', how: '', hint: '', see: '', body: '' }; steps.push(cur); key = null; continue; }
    if (!cur) continue;
    cur.body += line + '\n';
    const f = line.match(/^\s*(Что|Как|Подсказка|Проверьте|Действие):\s?(.*)$/);
    if (f) { key = { 'Что': 'what', 'Как': 'how', 'Подсказка': 'hint', 'Проверьте': 'see', 'Действие': 'how' }[f[1]]; cur[key] = (cur[key] ? cur[key] + ' ' : '') + f[2].trim(); continue; }
    if (key && /^\s{2,}\S/.test(line)) cur[key] += ' ' + line.trim();
    else key = null;
  }
  return steps;
}

// К какому шагу относится факт: где в тексте шага названо его значение (сообщение коммита, файл, ветка) или команда
const KEYWORD = [[/^(в последнем коммите нет|\.gitignore):/, /gitignore/i], [/^связан с GitHub/, /remote add|origin/i], [/^отправлено на GitHub/, /\bpush\b/i], [/^слияний/, /merge pull request|удалите маркеры/i], [/^сейчас на ветке/, /\bswitch\b|checkout/i], [/^ветка: /, /\bbranch\b|switch -c/i]];
export function stepOf(fact, steps) {
  const value = norm(fact.slice(fact.indexOf(':') + 1));
  let best = null, score = 0;
  for (const s of steps) {
    const body = norm(s.body);
    let sc = value && value.length > 2 && body.includes(value) ? 3 : 0;
    for (const [re, kw] of KEYWORD) if (re.test(fact) && kw.test(s.body)) sc += 1;
    if (sc > score) { best = s.n; score = sc; } // при равенстве — раньше: шаг, где это появилось
  }
  return best ?? (steps.length ? steps[steps.length - 1].n : 0);
}
