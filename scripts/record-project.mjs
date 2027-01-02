// Записать, что отвечает проект урока после каждого шага: сервер (Node, NestJS) или Git (SPEC.md §7.40, docs/PRACTICE.md §1а).
// node scripts/record-project.mjs node/03 … → course/<урок>/project/answers.json. Запускается только код курса из репозитория, на ноутбуке автора.
//   requests.http в files — поднимаем src/main.ts и шлём запросы по порядку (# @name x и {{x.response.body.token}} как в REST Client, cookie помним);
//   "commands" в project.json — выполняем команды (например npm start); "shell": "commands.sh" — выполняем команды, которые печатает ученик (Git).
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parse, assemble } from '../web/project/parts.js';
import { locked } from './prisma-lock.mjs';

const COURSE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'course'), // RECORD_LAB: папка со своим node_modules (уроки по выбору: vitest, next, socket.io); без неё пакеты из course/
  LAB = process.env.RECORD_LAB || COURSE, BIN = path.join(LAB, 'node_modules', '.bin');
const dirOf = (id) => path.join(COURSE, id, 'project');
const sources = (dir) => { const P = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')); return { P, files: Object.fromEntries(P.files.map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')])) }; };
export const recorded = (P) => P.files.includes('requests.http') || !!P.commands || !!P.shell;
export const sourceHash = (dir) => { const { P, files } = sources(dir); return crypto.createHash('sha1').update(JSON.stringify([P.commands, P.shell, P.steps.length, files])).digest('hex').slice(0, 12); };

// секреты и базы этого компьютера в запуск не передаём
const ENV = { PATH: BIN + ':' + process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, LANG: 'C', DATABASE_URL: 'file:./project.db', NO_COLOR: '1' };
const run = (cmd, args, cwd, env = ENV) => { const r = spawnSync(cmd, args, { cwd, env, encoding: 'utf8', timeout: 90_000 }); return { ok: r.status === 0, text: ((r.stdout || '') + (r.stderr || '')).trim() }; };
const write = (tmp, files) => { for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), t); } };
const clean = (t, tmp) => String(t).replaceAll(fs.realpathSync(tmp), '.').replaceAll(tmp, '.').trimEnd();

export function parseHttp(text) {
  return text.replace(/\r/g, '').split(/^###/m).map((block) => {
    const lines = block.split('\n'), title = lines.shift().trim(), at = lines.findIndex((l) => /^(GET|POST|PUT|PATCH|DELETE|OPTIONS)\s/.test(l));
    if (at < 0) return null;
    const name = lines.slice(0, at).join('\n').match(/@name\s+(\w+)/)?.[1], [method, url] = lines[at].split(/\s+/), rest = lines.slice(at + 1), gap = rest.findIndex((l) => !l.trim());
    const head = (gap < 0 ? rest : rest.slice(0, gap)).filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]);
    return { title, name, method, path: url.replace(/^https?:\/\/[^/]+/, '') || '/', headers: Object.fromEntries(head), body: gap < 0 ? '' : rest.slice(gap).join('\n').trim() };
  }).filter(Boolean);
}

async function http(tmp, files, last) {
  const nest = /@nestjs\/core/.test(files['package.json'] || ''), prisma = !!files['prisma/schema.prisma'], fail = (what, t) => { throw new Error(`${what}: ${t.split('\n').filter((l) => /error|Error|TS\d/.test(l)).slice(0, 3).join(' | ') || t.slice(0, 300)}`); };
  if (prisma) { const r = run('prisma', files[Object.keys(files).find((f) => f.startsWith('prisma/migrations/'))] ? ['migrate', 'reset', '--force', '--skip-seed'] : ['db', 'push', '--force-reset'], tmp); if (!r.ok) fail('prisma', r.text); }
  if (nest || last) { const r = run('tsc', nest ? ['-p', '.'] : ['--noEmit', '-p', '.'], tmp); if (!r.ok) fail('tsc', r.text); }
  if (nest && fs.existsSync(path.join(tmp, 'dist', 'seed.js'))) { const r = run('node', ['dist/seed.js'], tmp); if (!r.ok) fail('seed', r.text); }
  // порт из кода (3000) может быть занят: подменяем его на свободный
  const port = await new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  fs.writeFileSync(path.join(tmp, '__port.mjs'), `import net from 'node:net';const l=net.Server.prototype.listen;net.Server.prototype.listen=function(...a){const cb=a.filter((x)=>typeof x==='function');return l.call(this,${port},...cb)};`);
  const child = spawn(nest ? 'node' : path.join(BIN, 'tsx'), ['--import', './__port.mjs', nest ? 'dist/main.js' : 'src/main.ts'], { cwd: tmp, env: ENV });
  let log = '', gone = false; child.stdout.on('data', (d) => { log += d; }); child.stderr.on('data', (d) => { log += d; }); child.on('exit', () => { gone = true; });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const up = () => new Promise((ok) => { const s = net.connect(port, 'localhost', () => { s.destroy(); ok(true); }).on('error', () => ok(false)); });
  let ready = false; for (let i = 0; i < 100 && !gone && !(ready = await up()); i++) await wait(150);
  const req = [], named = {}, jar = {};
  try {
    for (const q of parseHttp(files['requests.http'])) {
      const fill = (t) => t.replace(/\{\{(\w+)\.response\.body\.([\w.]+)\}\}/g, (m, n, keys) => keys.split('.').reduce((o, k) => o?.[k], named[n]) ?? '');
      const one = { title: q.title, method: q.method, path: fill(q.path), ...(q.body ? { body: fill(q.body) } : {}), status: 0, text: '' };
      if (ready) {
        const headers = Object.fromEntries(Object.entries(q.headers).map(([k, v]) => [k, fill(v)])); if (Object.keys(jar).length) headers.cookie = Object.entries(jar).map((x) => x.join('=')).join('; ');
        const r = await fetch(`http://localhost:${port}${one.path}`, { method: q.method, headers, ...(q.body ? { body: one.body } : {}), signal: AbortSignal.timeout(10_000) }).catch(() => null);
        if (r) { one.status = r.status; one.text = clean(await r.text(), tmp).slice(0, 3000); for (const c of r.headers.getSetCookie()) { const [k, ...v] = c.split(';')[0].split('='); jar[k] = v.join('='); } if (q.name) try { named[q.name] = JSON.parse(one.text); } catch { /* не JSON */ } }
      }
      req.push(one);
    }
    await wait(100);
  } finally { child.kill(); }
  // время, номер процесса и цвет в журнале Nest ученику не нужны
  return { req, log: clean(log, tmp).replace(/\x1b\[[0-9;]*m/g, '').replace(/^\[Nest\] \d+\s+- [^A-Z]*(?:AM|PM)?\s*/gm, '').split('\n').slice(-25).join('\n'), ready };
}

// команды подряд в одном терминале: cd и файлы сохраняются
function shell(tmp, lines, git) {
  const work = path.join(tmp, 'site'), remotes = path.join(tmp, 'github'), env = { ...ENV, GIT_CONFIG_NOSYSTEM: '1', GIT_PAGER: 'cat', GIT_EDITOR: 'true', GIT_TERMINAL_PROMPT: '0' };
  if (git) {
    env.HOME = tmp; env.GIT_CEILING_DIRECTORIES = [tmp, fs.realpathSync(tmp)].join(':'); env.GIT_AUTHOR_DATE = env.GIT_COMMITTER_DATE = '2027-01-01T12:00:00+06:00';
    fs.writeFileSync(path.join(tmp, '.gitconfig'), `[user]\n\tname = Айбек\n\temail = aibek@example.com\n[init]\n\tdefaultBranch = main\n[pull]\n\trebase = false\n[url "${remotes}/"]\n\tinsteadOf = https://github.com/\n`);
    for (const [, repo] of lines.join('\n').matchAll(/https:\/\/github\.com\/([\w.-]+\/[\w.-]+)/g)) run('git', ['init', '--bare', path.join(remotes, repo)], tmp, env);
  }
  const script = lines.map((l, i) => `printf '\\001${i}\\n'\n${l}`).join('\n') + (git ? "\nprintf '\\001G\\n'\ngit log --all --graph --oneline --decorate 2>/dev/null\n" : '\n');
  fs.writeFileSync(path.join(tmp, '__run.sh'), 'exec 2>&1\n' + script);
  const r = spawnSync('sh', ['../__run.sh'], { cwd: work, env, encoding: 'utf8', timeout: 60_000 }), out = {};
  for (const part of (r.stdout || '').split('\x01').slice(1)) { const nl = part.indexOf('\n'); out[part.slice(0, nl)] = clean(part.slice(nl + 1).replaceAll(fs.realpathSync(tmp) + '/github/', 'https://github.com/').replaceAll(remotes + '/', 'https://github.com/'), tmp).slice(0, 3000); }
  return { cmd: lines.map((line, i) => ({ line, out: out[i] || '' })), ...(git ? { graph: out.G || '' } : {}) };
}

export async function record(id, log = console.log) {
  const dir = dirOf(id), { P, files } = sources(dir), parsed = Object.fromEntries(Object.entries(files).map(([f, t]) => [f, parse(t)])), steps = [];
  // серверу нужны пакеты из course/node_modules, поэтому его черновик внутри course/. Git туда нельзя: до «git init» команды
  // ученика достались бы хранилищу самого проекта
  const root = P.shell ? os.tmpdir() : path.join(LAB, '.verify-tmp'); fs.mkdirSync(root, { recursive: true });
  for (let k = 0; k <= P.steps.length; k++) {
    const tmp = fs.mkdtempSync(path.join(root, 'project-')), now = assemble(parsed, k);
    try {
      if (P.shell || P.commands) {
        const git = !!P.shell, { [P.shell]: typed = '', ...rest } = now;
        write(path.join(tmp, 'site'), rest);
        const lines = git ? typed.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : P.commands;
        if (!git && k === P.steps.length && now['tsconfig.json']) { const r = run('tsc', ['--noEmit', '-p', '.'], path.join(tmp, 'site')); if (!r.ok) throw new Error('tsc: ' + r.text.split('\n')[0]); }
        steps.push(shell(tmp, lines, git));
      } else {
        write(tmp, now);
        const go = () => http(tmp, now, k === P.steps.length), { ready, ...r } = await (now['prisma/schema.prisma'] ? locked(go) : go());
        if (!ready && k) throw new Error('сервер не запустился: ' + r.log.slice(-400));
        steps.push(r);
      }
      log(`  ${id}, шаг ${k}: записано`);
    } catch (e) { if (k) throw new Error(`${id}, после шага ${k}: ${e.message}`); steps.push(P.shell || P.commands ? { cmd: [] } : { req: parseHttp(now['requests.http']).map(({ title, method, path: p, body }) => ({ title, method, path: p, body, status: 0, text: '' })), log: '' }); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  fs.writeFileSync(path.join(dir, 'answers.json'), JSON.stringify({ src: sourceHash(dir), steps }, null, 1) + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const id of process.argv.slice(2)) { try { await record(id); console.log('✓ ' + id); } catch (e) { console.error('✗ ' + e.message); process.exitCode = 1; } }
