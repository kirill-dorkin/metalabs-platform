// Библиотеки React для автопроверки практики в браузере (web/app/react-check.js) → web/app/vendor/react/*.js,
// и linkedom (дерево страницы) для той же проверки на сервере, в песочнице → engine/sandbox/dom.js (globalThis.__linkedom).
// Берутся из course/node_modules (те же версии, что в package.json заданий). Результат лежит в репозитории: сборке сайта
// course/node_modules не нужен. Запускать вручную, когда версии в course/package.json поменялись: node scripts/build-react-libs.mjs
// Сборка React «для разработки», как у ученика в «npm run dev»: понятные ошибки и предупреждение про key.
// Каждая библиотека — вызов __def(имя, function (require, module, exports) {…}): общий React один на всех (web/app/react-frame.js).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COURSE = path.join(ROOT, 'course'), OUT = path.join(ROOT, 'web', 'app', 'vendor', 'react');
const require = createRequire(path.join(COURSE, 'package.json'));
const esbuild = require('esbuild');

const cjs = (name) => `module.exports = require(${JSON.stringify(name)});`;
// у рамки проверки нет своего адреса (about:srcdoc): маршрутам даём адрес и историю из __win
const router = `export * from "react-router-dom";
import * as R from "react-router-dom";
import { createElement } from "react";
export const BrowserRouter = (p) => createElement(R.BrowserRouter, { ...p, window: globalThis.__win });
export const createBrowserRouter = (routes, o) => R.createBrowserRouter(routes, { ...o, window: globalThis.__win });`;
const FILES = {
  core: { react: cjs('react'), 'react/jsx-runtime': cjs('react/jsx-runtime'), 'react-dom': cjs('react-dom'), 'react-dom/client': cjs('react-dom/client') },
  router: { 'react-router-dom': router },
  redux: { '@reduxjs/toolkit': cjs('@reduxjs/toolkit'), 'react-redux': cjs('react-redux') },
  query: { '@tanstack/react-query': cjs('@tanstack/react-query') },
};
const names = Object.values(FILES).flatMap(Object.keys);
fs.mkdirSync(OUT, { recursive: true });
for (const [file, libs] of Object.entries(FILES)) {
  let text = '';
  for (const [name, contents] of Object.entries(libs)) {
    const self = { name: 'self', setup(b) { // чужие библиотеки — через общий require, своя — внутрь
      b.onResolve({ filter: /.*/ }, (a) => (a.path !== name && names.includes(a.path) ? { path: a.path, external: true } : undefined));
    } };
    const r = await esbuild.build({
      stdin: { contents, resolveDir: COURSE, loader: 'js' }, plugins: [self], bundle: true, write: false, format: 'cjs', platform: 'browser',
      define: { 'process.env.NODE_ENV': '"development"' }, minify: true, charset: 'utf8', legalComments: 'inline', logLevel: 'error',
    });
    text += `__def(${JSON.stringify(name)}, function (require, module, exports) {\n${r.outputFiles[0].text}});\n`;
  }
  fs.writeFileSync(path.join(OUT, file + '.js'), text);
  console.log(`✓ web/app/vendor/react/${file}.js — ${Math.round(text.length / 1024)} КБ`);
}
const dom = await esbuild.build({
  stdin: { contents: "export * from 'linkedom/worker';", resolveDir: ROOT, loader: 'js' }, bundle: true, write: false, format: 'iife', globalName: '__linkedom', platform: 'browser',
  minify: true, charset: 'utf8', legalComments: 'inline', logLevel: 'error',
});
// atob и btoa: в голом контексте песочницы их нет, а linkedom разбирает ими таблицу букв
const base64 = `(() => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
globalThis.atob = (s) => { let out = '', n = 0, bits = 0; for (const c of String(s).replace(/[=\\s]/g, '')) { n = (n << 6) | A.indexOf(c); if ((bits += 6) >= 8) { bits -= 8; out += String.fromCharCode((n >> bits) & 255); } } return out; };
globalThis.btoa = (s) => { let out = '', n = 0, bits = 0; for (const c of String(s)) { n = (n << 8) | c.charCodeAt(0); bits += 8; while (bits >= 6) { bits -= 6; out += A[(n >> bits) & 63]; } } if (bits) out += A[(n << (6 - bits)) & 63]; return out + '='.repeat((4 - (out.length % 4)) % 4); };
})();`;
// лицензия ISC: linkedom, htmlparser2, css-select и их части
const license = fs.readFileSync(path.join(ROOT, 'node_modules', 'linkedom', 'LICENSE'), 'utf8').trim();
fs.writeFileSync(path.join(ROOT, 'engine', 'sandbox', 'dom.js'), `/* linkedom\n${license}\n*/\n${base64}\n${dom.outputFiles[0].text}globalThis.__linkedom = __linkedom;\n`);
console.log(`✓ engine/sandbox/dom.js — ${Math.round(dom.outputFiles[0].text.length / 1024)} КБ`);
