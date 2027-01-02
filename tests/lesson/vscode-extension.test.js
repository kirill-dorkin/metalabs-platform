// Расширение VS Code целиком, без VS Code: «манекен» vscode + локальный сервер вместо платформы.
// Ключ «js11 вместе» → файлы задания в ~/MetaLabs/js-11-joint → «Проверить» шлёт их на /api/practice/…/check → панель с шагами.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import Module, { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const require = createRequire(import.meta.url);

test('расширение: ключ → задание в папке → проверка по шагам; подсказки в коде', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-home-'));
  const got = []; let gitSent = null;
  const srv = http.createServer((req, res) => {
    const chunks = []; req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks), body = raw.toString();
      got.push(req.method + ' ' + req.url.split('?')[0]);
      if (req.url === '/js/11/meta.js') return res.end('window.LESSON = ' + JSON.stringify({ title: 'Объекты', materials: { joint: { title: 'Вместе: напиток', files: ['script.js', 'index.html'] } } }) + ';\n');
      if (req.url === '/js/11/materials/joint.zip') return res.end(zip({ 'joint/script.js': Buffer.from('// файл script.js\n'), 'joint/index.html': Buffer.from('<p></p>'), 'joint/img/latte.svg': Buffer.from('<svg/>') }));
      if (req.url.startsWith('/git/01/')) return res.end(req.url.endsWith('meta.js') ? 'window.LESSON = ' + JSON.stringify({ title: 'Git', materials: { joint: { title: 'История' } } }) : zip({ 'joint/TASK.md': Buffer.from('# Шаги') }));
      if (req.url.startsWith('/api/practice/git/01/joint/check')) { gitSent = raw; return res.end(JSON.stringify({ steps: [], done: 1, total: 1 })); }
      if (req.url.startsWith('/api/practice/js/11/joint/check')) {
        const files = JSON.parse(body).files;
        return res.end(JSON.stringify({ steps: [{ n: 1, title: 'НАПИТОК', state: 'ok' }, { n: 2, title: 'КЛЮЧ', state: 'bad' }], done: 1, total: 2, first: { n: 2, title: 'КЛЮЧ', labels: ['вывод'], mine: [Object.keys(files).sort().join(',')] }, notes: [] }));
      }
      res.statusCode = 404; res.end('нет');
    });
  });
  await new Promise((r) => srv.listen(0, r));
  const server = 'http://localhost:' + srv.address().port;

  // манекен VS Code: только то, чем пользуется расширение
  const state = {}, commands = {}, opened = [], diag = new Map(), messages = [];
  let folder = null, html = '', provider = null;
  const vscode = {
    DiagnosticSeverity: { Error: 0, Warning: 1, Information: 2 },
    ProgressLocation: { Notification: 15, Window: 10 }, ViewColumn: { Beside: -2 }, StatusBarAlignment: { Left: 1 },
    Range: class { constructor(a, b, c, d) { this.a = [a, b, c, d]; } },
    Diagnostic: class { constructor(range, message, severity) { Object.assign(this, { range, message, severity }); } },
    ThemeColor: class {}, Uri: { file: (p) => ({ fsPath: p, scheme: 'file', toString: () => p }) },
    languages: { createDiagnosticCollection: () => ({ set: (u, l) => diag.set(u.fsPath, l), delete() {}, dispose() {} }) },
    workspace: {
      getConfiguration: () => ({ get: (k) => (k === 'server' ? server : true) }),
      get workspaceFolders() { return folder ? [{ uri: { fsPath: folder } }] : []; },
      textDocuments: [], onDidOpenTextDocument: () => ({}), onDidChangeTextDocument: () => ({}), onDidCloseTextDocument: () => ({}), saveAll: async () => true,
    },
    window: {
      showInputBox: async () => 'js11 вместе', showQuickPick: async (items) => items[0],
      showWarningMessage: async (m) => { messages.push(m); }, showErrorMessage: async (m) => { messages.push(m); }, showInformationMessage: async (m) => { messages.push(m); },
      withProgress: async (o, fn) => fn(), showTextDocument: async (u) => opened.push(u.fsPath),
      createStatusBarItem: () => ({ show() {}, dispose() {} }),
      registerWebviewViewProvider: (id, p) => { provider = p; return {}; },
      createWebviewPanel: () => ({ webview: { set html(h) { html = h; } }, reveal() {}, onDidDispose() {} }),
    },
    commands: { registerCommand: (id, fn) => { commands[id] = fn; return {}; }, executeCommand: async (id, uri) => { if (id === 'vscode.openFolder') folder = uri.fsPath; } },
    env: { openExternal() {} },
  };
  const resolve = Module._resolveFilename;
  Module._resolveFilename = function (req, ...rest) { return req === 'vscode' ? 'vscode' : resolve.call(this, req, ...rest); };
  require.cache.vscode = { id: 'vscode', filename: 'vscode', loaded: true, exports: vscode };
  const oldHome = process.env.HOME; process.env.HOME = home;
  try {
    const ext = require(path.join(ROOT, 'vscode/extension.js'));
    const ctx = { subscriptions: [], globalState: { get: (k) => state[k], update: async (k, v) => { state[k] = v; } } };
    ext.activate(ctx);

    await commands['metalabs.open']();
    const dir = path.join(home, 'MetaLabs', 'js-11-joint');
    assert.equal(folder, dir, 'открылась папка задания; сообщения: ' + messages.join(' | '));
    assert.equal(fs.readFileSync(path.join(dir, 'script.js'), 'utf8'), '// файл script.js\n');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, '.metalabs.json'), 'utf8')), { track: 'js', n: 11, part: 'joint', title: 'Вместе: напиток' });

    ext.activate(ctx); // VS Code перезапускает расширение в новой папке — открываем script.js и говорим, что делать
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(opened, [path.join(dir, 'script.js')]);
    assert.ok(messages.some((m) => /Проверить/.test(m)), 'пояснение после открытия');

    await commands['metalabs.check']();
    assert.match(html, /1 из 2 шагов/);
    assert.match(html, /✗ Шаг 2/);
    assert.match(html, /img\/latte\.svg,index\.html,script\.js/, 'на проверку ушли файлы папки без .metalabs.json');
    assert.ok(got.includes('POST /api/practice/js/11/joint/check'));

    // 18.11: левая панель «Задание» — ключ без части + «Сами» → папка js-11-solo открылась сразу, без окон
    folder = null;
    const posted = []; let onMsg = null;
    const wv = { webview: { options: {}, html: '', postMessage: (m) => posted.push(m), onDidReceiveMessage: (fn) => { onMsg = fn; } }, onDidDispose() {} };
    provider.resolveWebviewView(wv);
    assert.match(wv.webview.html, /Код задания со слайда/);
    assert.match(wv.webview.html, /Вместе: напиток/, 'прошлое задание — в «Мои задания»');
    await onMsg({ type: "open", key: "нет такого", part: "joint" });
    assert.match(posted.at(-1).msg, /Не понял код/, 'ошибка — строкой в панели');
    await onMsg({ type: "open", key: "js11-1", part: "" });
    assert.equal(folder, dir, 'уже скачанное — открывается сразу, без вопроса');
    provider.resolveWebviewView(wv);
    assert.match(wv.webview.html, /Сейчас открыто[\s\S]*Проверить задание/);
    // 02.01: практика Git: история из .git уходит на проверку
    await onMsg({ type: "open", key: "git1-1", part: "" });
    fs.mkdirSync(path.join(folder, '.git')); fs.writeFileSync(path.join(folder, '.git', 'HEAD'), 'ref: refs/heads/main\n');
    await commands['metalabs.check']();
    assert.deepEqual(Object.keys(unzip(gitSent)).sort(), ['.git/HEAD', 'TASK.md']);
  } finally {
    process.env.HOME = oldHome; Module._resolveFilename = resolve; delete require.cache.vscode; srv.close();
    fs.rmSync(home, { recursive: true, force: true });
  }
});

// 02.01: задания TypeScript, React, Node и NestJS не открывались, у других не хватало файлов; проверка безопасности 18.11: имена
// файлов приходят с сервера, писать за пределы папки задания нельзя
const { safeName, unzip, zip } = require(path.join(ROOT, 'vscode/zip.js'));
test('расширение: архив каждого задания курса раскрывается целиком, имена безопасные', () => {
  let n = 0;
  for (const t of ['html', 'htmlx', 'js', 'git', 'ts', 'react', 'node', 'nest', 'plus']) for (const l of fs.readdirSync(path.join(ROOT, 'course', t)).filter((x) => /^\d\d$/.test(x))) for (const part of ['joint', 'solo']) {
    const dir = path.join(ROOT, 'course', t, l, 'materials', part);
    if (!fs.existsSync(dir + '.zip')) continue;
    for (const [f, data] of Object.entries(unzip(fs.readFileSync(dir + '.zip')))) {
      assert.ok(f.startsWith(part + '/') && safeName(f.slice(part.length + 1)), `${t}/${l} ${f}`);
      assert.ok(data.equals(fs.readFileSync(path.join(dir, f.slice(part.length + 1)))), `${t}/${l} ${f}: содержимое`); n++;
    }
  }
  assert.ok(n > 500, 'проверено файлов: ' + n);
  for (const f of ['../.ssh/authorized_keys', '../evil.js', '.vscode/settings.json', '/etc/x.js', 'a//b.js', 'run.sh', '.git/config']) assert.equal(safeName(f), false, f);
});
test('расширение: практика Git уходит архивом с .git, сервер его читает', async () => {
  const { readZip } = await import('../../server/zip.js');
  const got = readZip(zip({ '.git/HEAD': Buffer.from('ref: refs/heads/main\n'), '.git/objects/ab/cd': Buffer.from([0, 255, 1]), 'TASK.md': Buffer.from('# Кофейня') }));
  assert.equal(got['TASK.md'], '# Кофейня'); assert.deepEqual([...got['.git/objects/ab/cd']], [0, 255, 1]); assert.equal(String(got['.git/HEAD']), 'ref: refs/heads/main\n');
});
