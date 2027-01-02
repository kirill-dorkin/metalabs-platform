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
const { safeName, unzip, zip } = require('./zip');

const PART_NAMES = { joint: 'Вместе', solo: 'Сами', homework: 'Домашка' };
const LEVEL = { error: vscode.DiagnosticSeverity.Error, warn: vscode.DiagnosticSeverity.Warning, info: vscode.DiagnosticSeverity.Information };
const server = () => String(vscode.workspace.getConfiguration('metalabs').get('server') || 'https://metalabs-platform.vercel.app').replace(/\/+$/, '');
const pad = (n) => String(n).padStart(2, '0');

function request(url, { method = 'GET', body = null } = {}) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.request(url, { method, headers: body ? { 'Content-Type': Buffer.isBuffer(body) ? 'application/zip' : 'application/json', 'Content-Length': Buffer.byteLength(body) } : {}, timeout: 20000 }, (res) => {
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

// given — из боковой панели: { key, part, fresh }; без него — команда: ключ спрашиваем окошком.
// Ошибку показываем там, откуда пришли: в панели — строкой под полем, иначе — уведомлением.
async function openTask(ctx, given) {
  const fail = (msg) => (given ? view.post({ type: 'error', msg }) : vscode.window.showErrorMessage(msg));
  const key = given ? given.key : await vscode.window.showInputBox({ title: 'MetaLabs: открыть задание', prompt: 'Код задания со слайда практики', placeHolder: 'например: html13-1', ignoreFocusOut: true });
  if (!key) return given && fail('Введите код задания со слайда практики — например html13-1.');
  const k = parseKey(key);
  if (!k) return fail('Не понял код «' + key + '». Он на слайде практики, например: html13-1.');
  const base = server() + '/' + k.track + '/' + pad(k.n);
  let meta;
  try {
    const r = await request(base + '/meta.js');
    if (r.status !== 200) throw new Error('урок ' + k.track + ' ' + k.n + ' не найден');
    meta = JSON.parse(r.text.replace(/^[^{]*/, '').replace(/;\s*$/, ''));
  } catch (e) { return fail('Не получилось загрузить задание: ' + e.message + '. Проверьте интернет и ключ.'); }
  const parts = Object.keys(meta.materials || {});
  let part = (given && given.part) || k.part;
  if (!parts.includes(part)) part = null;
  if (!part) {
    const pick = await vscode.window.showQuickPick(parts.map((p) => ({ label: PART_NAMES[p] || p, description: meta.materials[p].title, p })), { title: meta.title, placeHolder: 'Какое задание открыть?' });
    if (!pick) return;
    part = pick.p;
  }
  if (!PART_NAMES[part]) return fail('Неизвестное задание: ' + part);
  // домашнее задание выдаёт кабинет ученика после теста урока на все верные ответы (22.12): там же его и сдают
  if (part === 'homework') {
    vscode.env.openExternal(vscode.Uri.parse(server() + '/me/lesson/' + k.track + '/' + pad(k.n)));
    return fail('Домашнее задание открывается в кабинете ученика после теста урока: ссылка открылась в браузере. Скачайте архив там и откройте папку в VS Code.');
  }
  const dir = path.join(os.homedir(), 'MetaLabs', k.track + '-' + pad(k.n) + '-' + part);
  if (fs.existsSync(path.join(dir, '.metalabs.json')) && !(given && given.fresh)) {
    // уже скачано: из панели — сразу открываем свой код; «начать заново» — отдельной кнопкой
    if (!given) {
      const a = await vscode.window.showWarningMessage('Это задание уже скачано — в папке ваш код.', { modal: true }, 'Открыть мой код', 'Скачать заново (мой код удалится)');
      if (!a) return;
      if (a.startsWith('Открыть')) return vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(dir), false);
    } else return vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(dir), false);
  }
  if (given) view.post({ type: 'busy', msg: 'Скачиваем «' + meta.materials[part].title + '»…' });
  try {
    await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Скачиваем задание…' }, async () => {
      // тот же архив, что «Скачать ZIP» на слайде: все файлы задания, с картинками и package.json (02.01: список из meta.js был неполным)
      const r = await request(base + '/materials/' + part + '.zip');
      if (r.status !== 200) throw new Error('нет архива задания');
      const files = Object.entries(unzip(r.buf)).map(([f, data]) => [f.replace(part + '/', ''), data]);
      const odd = files.find(([f]) => !safeName(f));
      if (odd) throw new Error('странное имя файла ' + odd[0]);
      for (const [f, data] of files) {
        fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
        fs.writeFileSync(path.join(dir, f), data); // как есть: картинки не портим
      }
    });
  } catch (e) { return fail('Не получилось скачать: ' + e.message); }
  fs.writeFileSync(path.join(dir, '.metalabs.json'), JSON.stringify({ track: k.track, n: k.n, part, title: meta.materials[part].title }, null, 1));
  await ctx.globalState.update('metalabs.welcome', dir);
  await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(dir), false);
}

// скачанные раньше задания — папки ~/MetaLabs/* с .metalabs.json, новые сверху
function recentTasks() {
  const root = path.join(os.homedir(), 'MetaLabs');
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).map((d) => path.join(root, d)).filter((d) => fs.existsSync(path.join(d, '.metalabs.json')))
    .map((dir) => { try { return { ...JSON.parse(fs.readFileSync(path.join(dir, '.metalabs.json'), 'utf8')), dir, at: fs.statSync(dir).mtimeMs }; } catch { return null; } })
    .filter(Boolean).sort((a, b) => b.at - a.at).slice(0, 8);
}

// ── боковая панель «Задание» (значок MetaLabs слева)
const view = {
  wv: null,
  post(m) { if (this.wv) this.wv.webview.postMessage(m); },
  render() { if (this.wv) this.wv.webview.html = homeHtml(this.wv.webview); },
};
function homeHtml(webview) {
  const nonce = crypto.randomBytes(12).toString('hex');
  const t = taskHere();
  const recent = recentTasks().filter((r) => !t || r.dir !== t.dir);
  const page = t && fs.existsSync(path.join(t.dir, 'index.html'));
  return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'nonce-' + nonce + '\';"><style>'
    + 'body{padding:4px 14px 18px;font-family:var(--vscode-font-family);font-size:13px;color:var(--vscode-foreground)}'
    + '.brand{display:flex;align-items:center;gap:10px;margin:10px 0 16px}.brand i{width:30px;height:30px;border-radius:9px;background:#d7ff6a;color:#101115;display:grid;place-items:center;font:800 17px var(--vscode-editor-font-family);font-style:normal}.brand b{font-size:15px}.brand small{display:block;opacity:.7;font-size:12px}'
    + 'h3{font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.75;margin:18px 0 8px}'
    + '.card{border:1px solid var(--vscode-widget-border,rgba(127,127,127,.3));border-radius:10px;padding:12px;background:var(--vscode-editorWidget-background)}.card p{margin:0 0 10px;line-height:1.4}'
    + 'label{display:block;margin:0 0 6px;font-weight:600}input{box-sizing:border-box;width:100%;padding:9px 10px;font:600 15px var(--vscode-editor-font-family);color:var(--vscode-input-foreground);background:var(--vscode-input-background);border:1px solid var(--vscode-input-border,transparent);border-radius:7px;outline:none}input:focus{border-color:var(--vscode-focusBorder)}'
    + '.hint{opacity:.7;font-size:12px;margin:6px 0 12px}.seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:12px}.seg button{padding:7px 0;border-radius:7px;border:1px solid var(--vscode-widget-border,rgba(127,127,127,.35));background:transparent;color:inherit;cursor:pointer;font:inherit}.seg button.on{background:var(--vscode-button-secondaryBackground);border-color:var(--vscode-focusBorder);font-weight:700}'
    + '.go{width:100%;padding:9px;border:0;border-radius:7px;background:var(--vscode-button-background);color:var(--vscode-button-foreground);font:600 13px var(--vscode-font-family);cursor:pointer}.go:hover{background:var(--vscode-button-hoverBackground)}.go.alt{background:var(--vscode-button-secondaryBackground);color:var(--vscode-button-secondaryForeground);margin-top:6px}'
    + '.msg{min-height:18px;margin-top:8px;font-size:12px}.msg.err{color:var(--vscode-errorForeground)}a{color:var(--vscode-textLink-foreground);cursor:pointer;text-decoration:none;font-size:12px}'
    + 'ul{list-style:none;padding:0;margin:0}li button{width:100%;text-align:left;padding:7px 8px;border:0;border-radius:7px;background:transparent;color:inherit;font:inherit;cursor:pointer}li button:hover{background:var(--vscode-list-hoverBackground)}li small{display:block;opacity:.65}'
    + '.tips{opacity:.75;font-size:12px;line-height:1.45;margin-top:18px}</style></head><body>'
    + '<div class="brand"><i>M</i><div><b>MetaLabs</b><small>задания курса и подсказки</small></div></div>'
    + (t ? '<h3>Сейчас открыто</h3><div class="card"><p><b>' + esc(t.title) + '</b></p><button class="go" data-a="check">✓ Проверить задание</button>'
      + (page ? '<button class="go alt" data-a="browser">Открыть страницу в браузере</button>' : '') + '<div style="margin-top:10px"><a data-a="reset">Начать заново — скачать чистые файлы</a></div></div>' : '')
    + '<h3>Открыть задание</h3><div class="card"><label for="key">Код задания со слайда</label><input id="key" placeholder="html13-1" autocomplete="off" spellcheck="false" aria-describedby="h">'
    + '<div class="hint" id="h">Например <b>html13-1</b> — он на слайде «Практика». Цифра в конце сама выберет задание ниже.</div>'
    + '<div class="seg" role="radiogroup" aria-label="Какое задание">' + Object.entries(PART_NAMES).map(([p, n], i) => '<button role="radio" aria-checked="' + (i === 0) + '" data-p="' + p + '" class="' + (i === 0 ? 'on' : '') + '">' + n + '</button>').join('') + '</div>'
    + '<button class="go" id="open">Открыть задание</button><div class="msg" id="msg" role="status" aria-live="polite"></div></div>'
    + (recent.length ? '<h3>Мои задания</h3><ul>' + recent.map((r) => '<li><button data-a="recent" data-dir="' + esc(r.dir) + '">' + esc(r.title) + '<small>' + esc(r.track + r.n + ' · ' + (PART_NAMES[r.part] || r.part)) + '</small></button></li>').join('') + '</ul>' : '')
    + '<div class="tips">Ошибки в коде подчёркиваются — наведите мышь, и MetaLabs объяснит, что не так и почему.</div>'
    + '<script nonce="' + nonce + '">(function(){const vs=acquireVsCodeApi(),$=(q)=>document.querySelector(q),key=$("#key"),msg=$("#msg");let part="joint";'
    + 'const pick=(p)=>{part=p;document.querySelectorAll(".seg button").forEach((b)=>{const on=b.dataset.p===p;b.classList.toggle("on",on);b.setAttribute("aria-checked",on)});};'
    + 'document.querySelectorAll(".seg button").forEach((b)=>b.onclick=()=>pick(b.dataset.p));'
    + 'key.oninput=()=>{const v=key.value.toLowerCase(),n=/\\d\\s*[-–—_ ]\\s*([123])\\s*$/.exec(v);if(n)pick(["joint","solo","homework"][n[1]-1]);else if(/вмест/.test(v))pick("joint");else if(/сам/.test(v))pick("solo");else if(/дз|дом/.test(v))pick("homework");msg.textContent="";msg.className="msg";};'
    + 'const open=()=>{msg.className="msg";msg.textContent="Ищем задание…";vs.postMessage({type:"open",key:key.value,part});};$("#open").onclick=open;key.onkeydown=(e)=>{if(e.key==="Enter")open();};'
    + 'document.querySelectorAll("[data-a]").forEach((b)=>b.onclick=()=>vs.postMessage({type:b.dataset.a,dir:b.dataset.dir}));'
    + 'window.addEventListener("message",(e)=>{const m=e.data;msg.textContent=m.msg||"";msg.className="msg"+(m.type==="error"?" err":"");});'
    + (t ? '' : 'key.focus();') + '})();</script></body></html>';
}

// после открытия папки: первый файл с ТЗ и что делать дальше
async function welcome(ctx) {
  const t = taskHere();
  if (!t || ctx.globalState.get('metalabs.welcome') !== t.dir) return;
  await ctx.globalState.update('metalabs.welcome', null);
  const first = ['script.js', 'TASK.md', 'TASK.ts', 'src/TASK.ts', 'src/App.tsx', 'src/main.ts', 'index.html', 'style.css'].map((f) => path.join(t.dir, f)).find((f) => fs.existsSync(f));
  if (first) await vscode.window.showTextDocument(vscode.Uri.file(first));
  const page = path.join(t.dir, 'index.html');
  const a = await vscode.window.showInformationMessage(`${t.title}. Задание — в комментариях: «Что», «Как», «Проверка». Код пишите под каждым шагом. Ошибки подчеркнутся с подсказкой — наведите мышь. Готово — кнопка «Проверить» внизу.`, ...(fs.existsSync(page) ? ['Открыть страницу в браузере'] : []));
  if (a) vscode.env.openExternal(vscode.Uri.file(page));
}

// ── проверка по шагам ТЗ — тот же сервер, что «Проверить» на сайте
let panel = null;
async function checkTask(ctx) {
  const t = taskHere();
  if (!t) return vscode.window.showWarningMessage('Сначала откройте задание: значок M слева → код задания со слайда, например html13-1.');
  await vscode.workspace.saveAll(false);
  const files = {}, git = t.track === 'git' ? {} : null; // практику Git проверяют по истории: вся папка архивом, вместе с .git (02.01)
  const walk = (d, rel) => {
    for (const f of fs.readdirSync(d)) {
      if ((f.startsWith('.') && !(git && /^\.git(ignore)?$/.test(rel ? '' : f))) || f === 'node_modules') continue;
      const p = path.join(d, f), r = rel ? rel + '/' + f : f, st = fs.statSync(p);
      if (st.isDirectory()) walk(p, r);
      else if (git) git[r] = fs.readFileSync(p);
      else if (Object.keys(files).length < 200) files[r] = /\.(html?|css|svg|m?js|jsx|m?tsx?|json|prisma|ya?ml|conf)$|^(Dockerfile|\.dockerignore)$/i.test(f) && st.size < 2e6 ? fs.readFileSync(p, 'utf8') : '';
    }
  };
  walk(t.dir, '');
  let device = ctx.globalState.get('metalabs.device');
  if (!device) { device = 'vsc-' + crypto.randomBytes(6).toString('hex'); await ctx.globalState.update('metalabs.device', device); }
  let r;
  try {
    r = await vscode.window.withProgress({ location: vscode.ProgressLocation.Window, title: 'MetaLabs: проверяем…' }, () =>
      request(server() + '/api/practice/' + t.track + '/' + pad(t.n) + '/' + t.part + '/check?device=' + device, { method: 'POST', body: git ? zip(git) : JSON.stringify({ files }) }));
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
    vscode.commands.registerCommand('metalabs.check', () => checkTask(ctx)),
    vscode.window.registerWebviewViewProvider('metalabs.home', {
      resolveWebviewView(wv) {
        view.wv = wv;
        wv.webview.options = { enableScripts: true };
        view.render();
        wv.onDidDispose(() => { view.wv = null; });
        wv.webview.onDidReceiveMessage(async (m) => {
          const t = taskHere();
          if (m.type === 'open') return openTask(ctx, { key: String(m.key || ''), part: String(m.part || '') });
          if (m.type === 'check') return checkTask(ctx);
          if (m.type === 'browser' && t) return vscode.env.openExternal(vscode.Uri.file(path.join(t.dir, 'index.html')));
          if (m.type === 'recent' && m.dir && recentTasks().some((r) => r.dir === m.dir)) return vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(m.dir), false);
          if (m.type === 'reset' && t) {
            const a = await vscode.window.showWarningMessage('Скачать чистые файлы задания? Ваш код в этой папке удалится.', { modal: true }, 'Да, начать заново');
            if (a) return openTask(ctx, { key: t.track + t.n, part: t.part, fresh: true });
          }
        });
      },
    }));
  vscode.workspace.textDocuments.forEach((doc) => lintDoc(doc, coll));

  const bar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  const t = taskHere();
  bar.text = t ? '$(check) Проверить задание' : '$(mortar-board) MetaLabs: открыть задание';
  bar.tooltip = t ? 'Проверить «' + t.title + '» по шагам ТЗ' : 'Ввести код задания со слайда практики';
  bar.command = t ? 'metalabs.check' : 'metalabs.open';
  bar.backgroundColor = t ? new vscode.ThemeColor('statusBarItem.warningBackground') : undefined;
  bar.show();
  ctx.subscriptions.push(bar);
  welcome(ctx);
}

module.exports = { activate, deactivate() {} };
