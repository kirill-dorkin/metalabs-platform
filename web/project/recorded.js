// Проекты, которые в браузере не запустить: сервер (Node, NestJS) и Git. Ответы один раз записаны с настоящего запуска на каждом шаге
// (scripts/record-project.mjs → answers.json), здесь страница, которая их показывает. То, что это запись, на ней написано.
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const json = (t) => { try { return JSON.stringify(JSON.parse(t), null, 2); } catch { return t; } };
const tint = (t) => esc(json(t)).replace(/(&quot;.*?&quot;)(\s*:)?|\b(true|false|null|-?\d+(?:\.\d+)?)\b/g, (m, s, colon, v) => (v ? `<i class="n">${v}</i>` : colon ? `<i class="k">${s}</i>${colon}` : `<i class="s">${s}</i>`));

const CSS = `*{box-sizing:border-box}body{margin:0;padding:18px;font:15px/1.5 Inter,system-ui,sans-serif;color:#1d1a33;background:#f5f3fd}
h1{margin:0 0 4px;font-size:22px;letter-spacing:-.02em}.say{margin:0 0 16px;color:#5d5877;font-size:14px}pre,code,b.m,.st{font-family:"JetBrains Mono",ui-monospace,Menlo,monospace}
.r{margin:0 0 10px;border:1px solid #dcd7f2;border-radius:12px;background:#fff;overflow:hidden}.r header{display:flex;align-items:center;gap:10px;padding:10px 12px}.r div{flex:1;min-width:0}
.r p{margin:0;font-weight:600}.r code{font-size:13px;overflow-wrap:anywhere;color:#5d5877}b.m{font-size:12px;padding:3px 7px;border-radius:6px;background:#e7e2fb;color:#4a36b8}
button{flex:none;min-height:40px;padding:0 14px;border:0;border-radius:9px;background:#5b46d9;color:#fff;font:600 14px Inter,system-ui,sans-serif;cursor:pointer}button:focus-visible{outline:3px solid #b3a6f5;outline-offset:2px}
.a{display:none;border-top:1px solid #ece8fa;padding:10px 12px}.r.on .a{display:block}.st{font-weight:700;font-size:14px}.st.g{color:#157347}.st.b{color:#b3261e}.new{margin-left:8px;padding:2px 8px;border-radius:99px;background:#fff1c9;color:#6b4e00;font-size:12px;font-weight:600}
pre{margin:6px 0 0;font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}i{font-style:normal}.k{color:#5b46d9}.s{color:#157347}.n{color:#b3541e}
.t{margin:14px 0 0;padding:14px;border-radius:12px;background:#15131f;color:#e9e6f7}.t h2{margin:0 0 4px;font-size:13px;color:#a7a1c4;font-weight:600}.t pre{margin:0}.t .c{color:#c792ea;font-weight:700}.t .m{color:#82aaff}.t .q{color:#c3e88d}.t .f{color:#f78c6c}`; // те же цвета, что у команд на слайде
// команда терминала: слово-команда, действие git, строки и флаги
const cmd = (t) => esc(t).replace(/(&quot;.*?&quot;)|(\s--?[\w-]+)|^(\S+)(\s+[\w-]+)?/g, (m, q, f, first, sub = '') => (q ? `<span class="q">${q}</span>` : f ? `<span class="f">${f}</span>` : `<span class="c">${first}</span>${first === 'git' ? `<span class="m">${sub}</span>` : sub}`));

// запись шага → страница. prev — запись прошлого шага: у изменившегося ответа пометка «новый ответ»
export function recordedPage(title, now, prev) {
  const page = (say, body, js = '') => `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style></head><body><h1>${esc(title)}</h1><p class="say">${say}</p>${body}${js && `<script>${js}</script>`}</body></html>`;
  const term = (name, html) => (html ? `<section class="t"><h2>${name}</h2><pre>${html}</pre></section>` : '');
  if (now.cmd) return page(`Вывод записан: эти команды выполнил настоящий ${now.graph === undefined ? 'компьютер' : 'Git'}.`,
    term('Терминал', now.cmd.map((c, i) => `<span class="c"${i === (prev?.cmd.length || 0) ? ' id="new"' : ''}>$</span> ${cmd(c.line)}\n${c.out ? esc(c.out) + '\n' : ''}`).join('') || 'Здесь появится вывод ваших команд')
    + (now.graph ? term('История проекта', esc(now.graph)) : ''));
  const same = (a, b) => a && a.status === b.status && a.text === b.text;
  const first = prev ? now.req.findIndex((r, i) => !same(prev.req[i], r)) : -1; // к нему страница прокрутится сама (project.js, spot)
  // запросы идут по порядку: ответ следующего зависит от прошлых (сначала создали, потом читаем)
  return page('Ответы записаны с настоящего сервера, который запускали с этим кодом. Нажмите «Отправить».', now.req.map((r, i) => `<article class="r"${i === first ? ' id="new"' : ''}><header><b class="m">${esc(r.method)}</b><div><p>${esc(r.title)}</p><code>${esc(r.path)}</code></div><button type="button" aria-label="Отправить: ${esc(r.title)}">Отправить</button></header>`
    + `<section class="a">${r.body ? `<code>Отправили</code><pre>${tint(r.body)}</pre><br>` : ''}<span class="st ${r.status && r.status < 400 ? 'g' : 'b'}">${r.status || 'Сервер не отвечает'}</span>${prev && !same(prev.req[i], r) ? '<span class="new">новый ответ</span>' : ''}<pre>${tint(r.text)}</pre></section></article>`).join('')
    + term('Терминал сервера', esc(now.log)),
  `var R=${JSON.stringify(now.req.map((r) => ({ status: r.status, text: r.text }))).replace(/</g, '\\u003c')},A=document.querySelectorAll('.r');
window.ask=function(n){for(var i=0;i<n;i++)A[i].classList.add('on');var r=R[n-1],b=r.text;try{b=JSON.parse(b)}catch(e){}return{status:r.status,body:b}};A.forEach(function(a,i){a.querySelector('button').onclick=function(){a.classList.add('on')}})`);
}
