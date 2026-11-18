// MetaLabs для VS Code: задание по ключу со слайда, подсказки по-русски в коде, проверка по шагам ТЗ (та же, что на платформе).
'use strict';
const vscode = require('vscode');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const https = require('https');
const crypto = require('crypto');
const { hintsFor, parseKey } = require('./hints');

const PART_NAMES = { joint: 'Вместе', solo: 'Сами', homework: 'Домашка' };
const LEVEL = { error: vscode.DiagnosticSeverity.Error, warn: vscode.DiagnosticSeverity.Warning, info: vscode.DiagnosticSeverity.Information };
const server = () => String(vscode.workspace.getConfiguration('metalabs').get('server') || 'https://metalabs-platform.vercel.app').replace(/\/+$/, '');
const pad = (n) => String(n).padStart(2, '0');

function request(url, { method = 'GET', body = null } = {}) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.request(url, { method, headers: body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {}, timeout: 20000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); return resolve(request(new URL(res.headers.location, url).href, { method, body })); }
      const chunks = []; res.on('data', (c) => chunks.push(c)); res.on('end', () => { const buf = Buffer.concat(chunks); resolve({ status: res.statusCode, buf, text: buf.toString('utf8') }); });
    });
    req.on('timeout', () => req.destroy(new Error('сервер не ответил за 20 секунд')));
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

// ── подсказки в коде
function lintDoc(doc, coll) {
  if (!/\.(js|html?|css)$/i.test(doc.fileName) || doc.uri.scheme !== 'file') return;
  const style = vscode.workspace.getConfiguration('metalabs').get('style') !== false;
  const list = hintsFor(doc.fileName, doc.getText()).filter((h) => style || h.level !== 'info');
  coll.set(doc.uri, list.map((h) => {
    const d = new vscode.Diagnostic(new vscode.Range(h.line, h.col, h.line, h.end), h.msg, LEVEL[h.level]);
    d.source = 'MetaLabs';
    return d;
  }));
}

// ── задание текущей папки (.metalabs.json кладём при скачивании)
function taskHere() {
  for (const f of vscode.workspace.workspaceFolders || []) {
    const p = path.join(f.uri.fsPath, '.metalabs.json');
    if (fs.existsSync(p)) { try { return { ...JSON.parse(fs.readFileSync(p, 'utf8')), dir: f.uri.fsPath }; } catch { /* битый файл — как будто нет */ } }
  }
  return null;
}

async function openTask(ctx) {
  const key = await vscode.window.showInputBox({ title: 'MetaLabs: открыть задание', prompt: 'Ключ со слайда практики', placeHolder: 'например: html13 вместе или js11', ignoreFocusOut: true });
  if (!key) return;
  const k = parseKey(key);
  if (!k) return vscode.window.showErrorMessage('Не понял ключ «' + key + '». Он на слайде практики, например: html13 вместе или js11.');
  const base = server() + '/' + k.track + '/' + pad(k.n);
  let meta;
  try {
    const r = await request(base + '/meta.js');
    if (r.status !== 200) throw new Error('урок ' + k.track + ' ' + k.n + ' не найден');
    meta = JSON.parse(r.text.replace(/^[^{]*/, '').replace(/;\s*$/, ''));
  } catch (e) { return vscode.window.showErrorMessage('Не получилось загрузить задание: ' + e.message + '. Проверьте интернет и ключ.'); }
  const parts = Object.keys(meta.materials || {});
  let part = k.part && parts.includes(k.part) ? k.part : null;
  if (!part) {
    const pick = await vscode.window.showQuickPick(parts.map((p) => ({ label: PART_NAMES[p] || p, description: meta.materials[p].title, p })), { title: meta.title, placeHolder: 'Какое задание открыть?' });
    if (!pick) return;
    part = pick.p;
  }
  if (!PART_NAMES[part]) return vscode.window.showErrorMessage('Неизвестное задание: ' + part);
  const files = meta.materials[part].files || [];
  const dir = path.join(os.homedir(), 'MetaLabs', k.track + '-' + pad(k.n) + '-' + part);
  if (fs.existsSync(path.join(dir, '.metalabs.json'))) {
    const a = await vscode.window.showWarningMessage('Это задание уже скачано — в папке ваш код.', { modal: true }, 'Открыть мой код', 'Скачать заново (мой код удалится)');
    if (!a) return;
    if (a.startsWith('Открыть')) return vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(dir), false);
  }
  try {
    await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Скачиваем задание…' }, async () => {
      for (const f of files) {
        // имена файлов приходят с сервера: только обычные файлы внутри папки задания (не ../, не скрытые, не абсолютные пути)
        const target = path.resolve(dir, f);
        if (!/^[\w\-./]+\.(html|css|js|json|svg|png|jpe?g|gif|webp|md|txt)$/i.test(f) || f.split('/').some((x) => !x || x.startsWith('.')) || !target.startsWith(path.resolve(dir) + path.sep)) throw new Error('странное имя файла ' + f);
        const r = await request(base + '/materials/' + part + '/' + f.split('/').map(encodeURIComponent).join('/'));
        if (r.status !== 200) throw new Error('нет файла ' + f);
        fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
        fs.writeFileSync(path.join(dir, f), r.buf); // как есть: картинки не портим
      }
    });
  } catch (e) { return vscode.window.showErrorMessage('Не получилось скачать: ' + e.message); }
  fs.writeFileSync(path.join(dir, '.metalabs.json'), JSON.stringify({ track: k.track, n: k.n, part, title: meta.materials[part].title }, null, 1));
  await ctx.globalState.update('metalabs.welcome', dir);
  await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(dir), false);
}

// после открытия папки: первый файл с ТЗ и что делать дальше
async function welcome(ctx) {
  const t = taskHere();
  if (!t || ctx.globalState.get('metalabs.welcome') !== t.dir) return;
  await ctx.globalState.update('metalabs.welcome', null);
  const first = ['script.js', 'index.html', 'style.css'].map((f) => path.join(t.dir, f)).find((f) => fs.existsSync(f));
  if (first) await vscode.window.showTextDocument(vscode.Uri.file(first));
  const page = path.join(t.dir, 'index.html');
  const a = await vscode.window.showInformationMessage(`${t.title}. Задание — в комментариях: «Что», «Как», «Проверка». Код пишите под каждым шагом. Ошибки подчеркнутся с подсказкой — наведите мышь. Готово — кнопка «Проверить» внизу.`, ...(fs.existsSync(page) ? ['Открыть страницу в браузере'] : []));
  if (a) vscode.env.openExternal(vscode.Uri.file(page));
}

// ── проверка по шагам ТЗ — тот же сервер, что «Проверить» на сайте
let panel = null;
async function checkTask(ctx) {
  const t = taskHere();
  if (!t) return vscode.window.showWarningMessage('Сначала откройте задание: MetaLabs: Открыть задание (ключ со слайда).');
  await vscode.workspace.saveAll(false);
  const files = {};
  const walk = (d, rel) => {
    for (const f of fs.readdirSync(d)) {
      if (f.startsWith('.') || f === 'node_modules') continue;
      const p = path.join(d, f), r = rel ? rel + '/' + f : f, st = fs.statSync(p);
      if (st.isDirectory()) walk(p, r);
      else if (Object.keys(files).length < 200) files[r] = /\.(html?|css|svg|m?js|ts|json)$/i.test(f) && st.size < 2e6 ? fs.readFileSync(p, 'utf8') : '';
    }
  };
  walk(t.dir, '');
  let device = ctx.globalState.get('metalabs.device');
  if (!device) { device = 'vsc-' + crypto.randomBytes(6).toString('hex'); await ctx.globalState.update('metalabs.device', device); }
  let r;
  try {
    r = await vscode.window.withProgress({ location: vscode.ProgressLocation.Window, title: 'MetaLabs: проверяем…' }, () =>
      request(server() + '/api/practice/' + t.track + '/' + pad(t.n) + '/' + t.part + '/check?device=' + device, { method: 'POST', body: JSON.stringify({ files }) }));
  } catch (e) { return vscode.window.showErrorMessage('Нет связи с платформой: ' + e.message); }
  let d = {}; try { d = JSON.parse(r.text); } catch { /* не JSON */ }
  if (r.status !== 200) return vscode.window.showWarningMessage(d.error || 'Не получилось проверить (' + r.status + '). Попробуйте ещё раз.');
  if (!panel) {
    panel = vscode.window.createWebviewPanel('metalabsCheck', 'Проверка задания', vscode.ViewColumn.Beside, {});
    panel.onDidDispose(() => { panel = null; });
  }
  panel.webview.html = resultHtml(t, d);
  panel.reveal(vscode.ViewColumn.Beside, true);
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function resultHtml(t, d) {
  const icon = { ok: '✓', bad: '✗', skip: '·' };
  const f = d.first;
  const all = d.total && d.done === d.total;
  return '<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:var(--vscode-font-family);font-size:14px;line-height:1.5;padding:8px 14px;color:var(--vscode-foreground)}'
    + 'h2{margin:6px 0 2px}small{opacity:.7}ol{list-style:none;padding:0}li{padding:4px 8px;border-radius:6px;margin:2px 0}li.ok{color:var(--vscode-testing-iconPassed)}li.bad{background:var(--vscode-inputValidation-errorBackground)}li.skip{opacity:.6}'
    + '.box{border-left:3px solid var(--vscode-focusBorder);padding:6px 12px;margin:10px 0;background:var(--vscode-textBlockQuote-background)}.mine{font-family:var(--vscode-editor-font-family)}</style></head><body>'
    + '<h2>' + (all ? '🎉 Все шаги сделаны' : d.done + ' из ' + d.total + ' шагов') + '</h2><small>' + esc(t.title) + '</small>'
    + '<ol>' + (d.steps || []).map((s) => '<li class="' + s.state + '">' + icon[s.state] + ' Шаг ' + s.n + ' · ' + esc(String(s.title).toLowerCase()) + (s.state === 'skip' ? ' — сверьте в браузере сами' : '') + '</li>').join('') + '</ol>'
    + (f ? '<div class="box"><b>Шаг ' + f.n + ' · ' + esc(String(f.title).toLowerCase()) + '</b>'
      + (f.labels && f.labels.length ? '<p>Не совпало: ' + f.labels.map((x) => '«' + esc(x) + '»').join(', ') + '.</p>' : '')
      + (f.expected && f.expected.length ? '<p>Ждали в консоли:</p><p class="mine">' + f.expected.map(esc).join('<br>') + '</p><p>' + (f.mine && f.mine.length ? 'У вас:</p><p class="mine">' + f.mine.map(esc).join('<br>') + '</p>' : 'У вас этого нет в консоли.</p>') : '')
      + (!f.expected && f.mine && f.mine.length ? '<p class="mine">Сейчас у вас:<br>' + f.mine.map(esc).join('<br>') + '</p>' : '')
      + (f.what ? '<p>Задание шага (' + esc(f.file) + '): ' + esc(f.what) + '</p>' : '')
      + (f.more ? '<p><b>Подробнее.</b> ' + [f.more.how && 'Как: ' + f.more.how, f.more.hint && 'Подсказка: ' + f.more.hint, f.more.see && 'Проверьте: ' + f.more.see].filter(Boolean).map(esc).join('<br>') + '</p>' : '<p><small>Не выйдет с трёх попыток — откроется подсказка подробнее.</small></p>')
      + '</div>' : '')
    + (d.notes && d.notes.length ? '<div class="box"><b>Заметили в файлах</b><ul>' + d.notes.map((n) => '<li>' + esc(n) + '</li>').join('') + '</ul></div>' : '')
    + (all ? '' : '<p><small>Исправьте и нажмите «Проверить» снова — не чаще раза в 30 секунд.</small></p>')
    + '</body></html>';
}

function activate(ctx) {
  const coll = vscode.languages.createDiagnosticCollection('metalabs');
  const timers = new Map();
  const later = (doc) => { clearTimeout(timers.get(doc.uri.toString())); timers.set(doc.uri.toString(), setTimeout(() => lintDoc(doc, coll), 400)); };
  ctx.subscriptions.push(coll,
    vscode.workspace.onDidOpenTextDocument((doc) => lintDoc(doc, coll)),
    vscode.workspace.onDidChangeTextDocument((e) => later(e.document)),
    vscode.workspace.onDidCloseTextDocument((doc) => coll.delete(doc.uri)),
    vscode.commands.registerCommand('metalabs.open', () => openTask(ctx)),
    vscode.commands.registerCommand('metalabs.check', () => checkTask(ctx)));
  vscode.workspace.textDocuments.forEach((doc) => lintDoc(doc, coll));

  const bar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  const t = taskHere();
  bar.text = t ? '$(check) Проверить задание' : '$(mortar-board) MetaLabs: открыть задание';
  bar.tooltip = t ? 'Проверить «' + t.title + '» по шагам ТЗ' : 'Ввести ключ со слайда практики';
  bar.command = t ? 'metalabs.check' : 'metalabs.open';
  bar.backgroundColor = t ? new vscode.ThemeColor('statusBarItem.warningBackground') : undefined;
  bar.show();
  ctx.subscriptions.push(bar);
  welcome(ctx);
}

module.exports = { activate, deactivate() {} };
