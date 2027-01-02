// Docker #3, практика урока: проверка по коду (engine/code-check.js), код не выполняется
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
step(1);
need('сервис из образа postgres', () => !!db);
need('у базы есть пароль POSTGRES_PASSWORD', () => passed());
step(2);
need('сервис с build: . и портом 3000', () => pub(A, 3000));
need('DATABASE_URL: после @ имя сервиса базы', () => toDb());
step(3);
need('healthcheck у базы, api ждёт service_healthy', () => healthy());
step(4);
need('том подключён к /var/lib/postgresql/data и объявлен в volumes', () => keeps());
step(5);
need('пароль базы берётся из переменной ${…}', () => hidden(env(D, 'POSTGRES_PASSWORD')) || list(D?.env_file).length > 0);
need('в DATABASE_URL пароль тоже из переменной', () => !!url() && urlHidden());
step(6);
need('"rows": docker compose exec и запрос к items', () => { const r = c.text(/package\.json$/).match(/"rows"\s*:\s*"((?:\\.|[^"])*)"/)?.[1] || ''; return /docker(-| )compose\b.*\b(exec|run)\b.*\bpsql\b.*\bitems\b/i.test(r); });
