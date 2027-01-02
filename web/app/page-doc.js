// Страница из файлов работы одним документом для рамки <iframe sandbox srcdoc>: стили и скрипты ученика вставлены внутрь, консоль
// и переходы по ссылкам рамка сообщает сообщениями { __mlp }. Нужна «Практике в браузере» (web/practice/practice.js) и проверке
// работ (web/teacher/work.js). Рамка всегда без allow-same-origin: у кода ученика нет доступа к сайту, входу и кабинету
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// значение так, как его показала бы консоль браузера (02.01: undefined был пустой строкой, NaN превращался в null, элемент в {}). up: объекты выше, от кругов
const SHOW = `var S=function(x,up){var t=typeof x,n;if(t==='string')return up?JSON.stringify(x):x;if(t==='bigint')return x+'n';if(t==='function')return 'ƒ '+(x.name||'')+'()';if(x===null||t!=='object')return String(x);
if(x instanceof Element){n=x.outerHTML;return n.length>300?n.slice(0,300)+'…':n}if(x===window)return 'Window';if(x instanceof Node)return x.nodeName;if(x instanceof Error||x instanceof Date||x instanceof RegExp)return String(x);
up=up||[];if(up.indexOf(x)>=0)return '[Circular]';up=up.concat([x]);n=x.constructor&&x.constructor.name||'Object';
if(n!=='String'&&typeof x[Symbol.iterator]==='function'&&(x.length>=0||x.size>=0))return (n==='Array'?'':n+'('+(x.length>=0?x.length:x.size)+') ')+'['+Array.from(x,function(v){return S(v,up)}).join(',')+']';
return (n==='Object'?'':n+' ')+'{'+Object.keys(x).map(function(k){return JSON.stringify(k)+':'+S(x[k],up)}).join(',')+'}'};`;
const HOOK = `<script>(function(){${SHOW}var P=function(k,a){try{parent.postMessage({__mlp:1,k:k,t:Array.prototype.map.call(a,function(x){try{return S(x)}catch(e){return String(x)}}).join(' ')},'*')}catch(e){}};
['log','info','warn','error'].forEach(function(k){var o=console[k];console[k]=function(){P(k,arguments);if(o)o.apply(console,arguments)}});
addEventListener('error',function(e){P('error',[e.message+(/^data:/.test(e.filename)?' (строка '+e.lineno+')':'')])});addEventListener('unhandledrejection',function(e){P('error',[String(e.reason)])});
addEventListener('message',function(e){if(e.data==='mlp-ping')parent.postMessage({__mlp:1,pong:1},'*')});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href');if(/^(https?:|mailto:|tel:|#|javascript:)/i.test(h))return;e.preventDefault();parent.postMessage({__mlp:1,go:h},'*')},true)})();<\/script>`;
export const rel = (from, href) => { // ссылка из файла from → имя файла в папке практики
  if (!href || /^([a-z]+:|\/\/|\/|#)/i.test(href)) return '';
  const parts = from.split('/').slice(0, -1);
  for (const p of href.split(/[?#]/)[0].split('/')) { if (p === '..') parts.pop(); else if (p && p !== '.') parts.push(p); }
  return parts.join('/');
};
const dataUrl = (code) => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(code);
// модули (JavaScript #21): import './cart.js' указывает на файл ученика, а не на заготовку на сервере
function moduleUrl(files, f, seen = new Set()) {
  if (seen.has(f)) return dataUrl('');
  seen.add(f);
  const code = String(files[f]).replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"]+)\2/g, (m, a, qt, spec) => { const g = rel(f, spec); return files[g] !== undefined ? a + qt + moduleUrl(files, g, new Set(seen)) + qt : m; });
  return dataUrl(code);
}
// новая рамка вместо нового srcdoc у прежней: тот добавлял запись в историю браузера, и «назад» не уводило со страницы (02.01)
export function showDoc(frame, html) { const f = frame.cloneNode(); f.srcdoc = html; frame.replaceWith(f); return f; }
// images: картинки работы готовыми адресами data: (у проверяющего рамка не имеет входа и сама их не загрузит); policy: правила рамки (CSP)
export function pageDoc({ files, name, base, images = null, policy = '' }) {
  const pic = (from, href) => { const f = rel(from, href); return !images || !f ? '' : images[f] || (/\.svg$/i.test(f) && files[f] ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(files[f]).replace(/'/g, '%27') : ''); };
  const css = (f) => String(files[f]).replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, qt, href) => { const u = pic(f, href); return u ? `url("${u}")` : m; });
  const scripts = Object.keys(files).filter((f) => /\.m?js$/i.test(f));
  let doc = files[name] ?? `<!doctype html><meta charset="utf-8"><body>${scripts.map((f) => `<script src="${esc(f)}"><\/script>`).join('')}`;
  doc = String(doc)
    .replace(/<link\b[^>]*\bhref=["']([^"']+\.css)["'][^>]*>/gi, (m, href) => { const f = rel(name, href); return files[f] !== undefined ? `<style>${css(f)}</style>` : m; })
    .replace(/<script\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (m, a, src, b) => {
      const f = rel(name, src);
      if (files[f] === undefined || !/\.m?js$/i.test(f)) return m;
      return `<script${a}src="${/type=["']module["']/i.test(a + b) ? moduleUrl(files, f) : dataUrl(files[f])}"${b}><\/script>`;
    });
  if (images) doc = doc.replace(/(\s(?:src|href|poster)=)(["'])([^"']+)\2/gi, (m, a, qt, href) => { const u = pic(name, href); return u ? a + '"' + u + '"' : m; });
  const head = `${policy ? `<meta http-equiv="Content-Security-Policy" content="${policy}">` : ''}<base href="${base}${name.includes('/') ? name.slice(0, name.lastIndexOf('/') + 1) : ''}">${HOOK}`;
  return /<head\b[^>]*>/i.test(doc) ? doc.replace(/<head\b[^>]*>/i, (m) => m + head) : head + doc;
}
