// Docker #3, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
// compose.yaml → объект: отступы, списки через «-», запись в одну строку [a, b] и {a: b}. Имена сервисов и порядок разделов не важны
const bare = (v) => v.trim().replace(/^(["'])([\s\S]*)\1$/, '$2');
const split = (s) => s.match(/(?:"[^"]*"|'[^']*'|\$?\{[^}]*\}|\[[^\]]*\]|[^,])+/g) || [];
const pairRe = /^("[^"]+"|'[^']+'|[\w./$-]+)\s*:(?:\s+([\s\S]*))?$/;
const value = (v) => { v = v.trim();
  if (/^\[.*\]$/.test(v)) return split(v.slice(1, -1)).map(bare).filter(Boolean);
  if (/^\{.*\}$/.test(v)) return Object.fromEntries(split(v.slice(1, -1)).map((x) => x.match(/^\s*([^:]+):([\s\S]*)$/)).filter(Boolean).map((m) => [bare(m[1]), value(m[2])]));
  return bare(v); };
const yaml = (src) => { const rows = src.split('\n').map((l) => l.replace(/(^|\s)#.*$/, '').trimEnd()).filter((l) => l.trim() && l.trim() !== '---').map((l) => [l.search(/\S/), l.trim()]); let i = 0;
  const block = (ind) => { if (rows[i][1].startsWith('- ') || rows[i][1] === '-') { const list = []; while (i < rows.length && rows[i][0] === ind && rows[i][1].startsWith('-')) { const t = rows[i][1].slice(1).trim(), m = !/^["'[{]/.test(t) && t.match(pairRe); if (m) { rows[i] = [ind + 2, t]; list.push(block(ind + 2)); } else { list.push(value(t)); i++; } } return list; }
    if (!pairRe.test(rows[i][1])) return value(rows[i++][1]);
    const o = {}; while (i < rows.length && rows[i][0] === ind) { const m = rows[i][1].match(pairRe); i++; if (!m) continue; const k = bare(m[1]), next = rows[i];
      if (m[2]) o[k] = value(m[2]); else if (next && (next[0] > ind || (next[0] === ind && next[1].startsWith('-')))) o[k] = block(next[0]); else o[k] = null; }
    while (i < rows.length && rows[i][0] > ind) i++; return o; };
  try { return rows.length ? block(rows[0][0]) : {}; } catch { return {}; } };
const doc = yaml(c.text(/(^|\/)(docker-)?compose\.ya?ml(\.txt)?$/i)) || {}, services = doc.services && typeof doc.services === 'object' ? doc.services : {};
const find = (f) => Object.keys(services).find((n) => services[n] && typeof services[n] === 'object' && f(services[n])) || '';
const list = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.entries(v).map(([k, x]) => k + '=' + (x ?? '')) : v ? [v] : []).map((x) => (typeof x === 'string' ? x : JSON.stringify(x)));
const env = (s, name) => { const hit = list(s?.environment).find((x) => x.startsWith(name + '=')); return hit ? bare(hit.slice(name.length + 1)) : ''; };
const db = find((s) => /^(docker\.io\/)?(library\/)?postgres(:|$)/.test(s.image || '')), api = find((s) => s.build), D = services[db], A = services[api];
const pub = (s, inner) => list(s?.ports).some((p) => new RegExp('(^|[:}])' + inner + '(/tcp)?$').test(p) && p.includes(':') || p.includes('"target":"' + inner + '"'));
const waits = (s, name) => { const d = s?.depends_on; return !!name && (Array.isArray(d) ? d.includes(name) : !!d && typeof d === 'object' && name in d); };
const healthy = () => !!D?.healthcheck && /pg_isready|psql/.test(list(D.healthcheck.test).join(' ')) && waits(A, db) && A.depends_on[db]?.condition === 'service_healthy';
// том с именем, объявленный внизу; папка с компьютера (./data) данные тоже сохраняет
const keeps = () => list(D?.volumes).some((v) => { const [from, to = ''] = v.split(':'); return /^\/var\/lib\/postgresql/.test(to) && (/^[./~]/.test(from) || (!!doc.volumes && typeof doc.volumes === 'object' && from in doc.volumes)); });
const url = () => env(A, 'DATABASE_URL'), toDb = () => !!db && new RegExp('^postgres(ql)?://[^@\\s]+@' + db + '(:5432)?/').test(url());
const hidden = (v) => /^\$\{?\w+/.test(v), urlHidden = () => /:\/\/(\$\{?\w+\}?:)?[^@]*\$\{?\w+[^@]*@/.test(url()) || /^\$\{?\w+\}?$/.test(url()) || list(A?.env_file).length > 0;
const passed = () => !!env(D, 'POSTGRES_PASSWORD') || list(D?.env_file).length > 0;
// Dockerfile: строки без комментариев, этапы (каждый FROM начинает новый). Имена этапов, порядок ключей и кавычки не важны
const df = c.text(/(^|\/)(Dockerfile|[\w-]+\.Dockerfile)(\.txt)?$/i).replace(/^\s*#.*$/gm, '').replace(/\\\r?\n\s*/g, ' ').split('\n').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean);
const stages = []; for (const x of df) { if (/^FROM /i.test(x)) stages.push([]); stages.at(-1)?.push(x); }
const last = () => stages.at(-1) || [], first = () => stages[0] || [];
const at = (list, re) => list.findIndex((x) => re.test(x));
const some = (list, re) => at(list, re) >= 0;
const COPYALL = /^(COPY|ADD) (--\S+ )*\.\/? (\.\/?|\/?app\/?)$/i, LIST = /^(COPY|ADD) (?!.*--from).*package/i, INSTALL = /^RUN .*npm (ci|install|i)\b/i, BUILD = /^RUN .*(npm run build|tsc)\b/i;
const ONLYPROD = /(--omit[ =]dev|--production|--only[ =]prod|NODE_ENV[ =]"?production)/;
const START = /^(CMD|ENTRYPOINT) .*(main\.js|npm.*start)/i;
// пакеты ставятся раньше, чем копируется весь код
const cached = (s) => some(s, LIST) && some(s, INSTALL) && at(s, LIST) < at(s, INSTALL) && (!some(s, COPYALL) || at(s, INSTALL) < at(s, COPYALL));
const ignored = c.text(/(^|\/)\.?dockerignore(\.txt)?$/i).split('\n').map((x) => x.trim().replace(/^(\.\/|\/|\*\*\/)/, '').replace(/\/(\*\*?)?$/, '')).filter((x) => x && !x.startsWith('#'));
const ignores = (name) => ignored.some((x) => new RegExp('^' + x.replace(/[.+()]/g, '\\$&').replace(/\*+/g, '.*') + '$').test(name));
step(1);
need('сервис из образа postgres:17', () => !!db && /postgres:17/.test(D.image));
need('у базы есть пароль', () => passed());
step(2);
need('Dockerfile: пакеты до кода, сборка TypeScript', () => stages.length > 1 && cached(first()) && some(first(), BUILD));
need('второй этап: dist из первого, пакеты без dev, CMD', () => some(last(), /^COPY --from=\S+ .*dist/i) && last().some((x) => ONLYPROD.test(x)) && !some(last(), COPYALL) && some(last(), START));
need('.dockerignore: node_modules, dist, .git, .env', () => ['node_modules', 'dist', '.git', '.env'].every(ignores));
step(3);
need('сервис с build и портом 3000', () => pub(A, 3000));
need('DATABASE_URL: после @ имя сервиса базы', () => toDb());
need('задан вопрос QUESTION', () => !!env(A, 'QUESTION') || list(A?.env_file).length > 0);
step(4);
need('healthcheck у базы, сервер ждёт service_healthy', () => healthy());
step(5);
need('голоса лежат в томе', () => keeps());
step(6);
need('пароль в compose.yaml только именем переменной', () => (hidden(env(D, 'POSTGRES_PASSWORD')) || list(D?.env_file).length > 0) && !!url() && urlHidden());
need('вопрос берётся из .env', () => hidden(env(A, 'QUESTION')) || list(A?.env_file).length > 0);
