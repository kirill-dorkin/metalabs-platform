// Архив .zip из файлов прямо в браузере (22.12, SPEC.md §7.35): ученик сдаёт работу «файлами» — страница складывает их в один архив,
// и сервер принимает одно и то же — архив (server/services/work.js). Без сжатия (метод 0): код весит мало, а так хватает 40 строк
// без библиотек. files: { 'папка/index.html': строка | Uint8Array } → Blob (application/zip)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

export function makeZip(files) {
  const enc = new TextEncoder(), parts = [], dir = [];
  let off = 0;
  for (const [name, body] of Object.entries(files)) {
    const n = enc.encode(name), d = typeof body === 'string' ? enc.encode(body) : body, c = crc32(d);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); // 0x800: имя в UTF-8 (русские имена файлов)
    h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    const e = new DataView(new ArrayBuffer(46));
    e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x800, true);
    e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, n.length, true); e.setUint32(42, off, true);
    parts.push(h, n, d); dir.push(e, n);
    off += 30 + n.length + d.length;
  }
  const size = dir.reduce((s, x) => s + x.byteLength, 0), count = Object.keys(files).length;
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, count, true); end.setUint16(10, count, true); end.setUint32(12, size, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...dir, end], { type: 'application/zip' });
}

// Папку React, Node и Nest сжимают вместе с node_modules (скачанные библиотеки, десятки мегабайт): в проверке они не нужны, а такой
// архив не пройдёт по размеру. Убираем их здесь, не распаковывая: берём из файла только нужные куски. Непонятный архив — как есть (27.12)
export async function slimZip(file) {
  const cut = async (a, b) => new Uint8Array(await file.slice(a, b).arrayBuffer()), view = (b) => new DataView(b.buffer);
  const start = Math.max(0, file.size - 65557), tail = await cut(start, file.size), tv = view(tail);
  let e = tail.length - 22;
  while (e >= 0 && tv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) return file;
  const count = tv.getUint16(e + 10, true), at = tv.getUint32(e + 16, true), dir = await cut(at, at + tv.getUint32(e + 12, true)), v = view(dir);
  const all = [];
  for (let k = 0, p = 0; k < count; k++) {
    if (p + 46 > dir.length || v.getUint32(p, true) !== 0x02014b50) return file;
    const n = v.getUint16(p + 28, true), size = 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    all.push({ off: v.getUint32(p + 42, true), head: dir.slice(p, p + size), name: new TextDecoder().decode(dir.subarray(p + 46, p + 46 + n)) });
    p += size;
  }
  const keep = (x) => !/(^|[\\/])(node_modules|__MACOSX)([\\/]|$)/.test(x.name);
  if (all.every(keep)) return file;
  all.sort((a, b) => a.off - b.off); // кусок файла тянется до начала следующего
  const parts = [], heads = [];
  let off = 0;
  all.forEach((x, i) => {
    if (!keep(x)) return;
    const body = file.slice(x.off, all[i + 1]?.off ?? at);
    view(x.head).setUint32(42, off, true);
    parts.push(body); heads.push(x.head); off += body.size;
  });
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, heads.length, true); end.setUint16(10, heads.length, true); end.setUint32(12, heads.reduce((s, x) => s + x.length, 0), true); end.setUint32(16, off, true);
  return new Blob([...parts, ...heads, end], { type: 'application/zip' });
}

// Архив → сервер. Пока данные идут, отправку не обрываем, сколько бы она ни длилась (2,5 МБ на слабом мобильном интернете идут дольше двух
// минут, 02.01); сеть стоит полторы минуты: обрыв. say(0…100): сколько ушло, по десять процентов. fetch об отправленном не говорит, поэтому XHR
const STALL = 90_000;
export const sendZip = (url, blob, say) => new Promise((ok, no) => {
  const x = new XMLHttpRequest();
  let t = 0, was = -1;
  const alive = () => { clearTimeout(t); t = setTimeout(() => x.abort(), STALL); };
  x.open('POST', url);
  x.setRequestHeader('Content-Type', 'application/zip');
  x.upload.onprogress = (e) => { alive(); const p = e.total ? Math.floor(e.loaded / e.total * 10) * 10 : 0; if (p !== was) say(was = p); };
  x.onload = () => { clearTimeout(t); ok({ ok: x.status >= 200 && x.status < 300, status: x.status, json: async () => JSON.parse(x.responseText) }); };
  x.onerror = x.onabort = () => { clearTimeout(t); no(new Error('Нет связи: попробуйте ещё раз')); };
  alive(); x.send(blob);
});

// Выбор ученика → архив: один .zip отправляется без библиотек (slimZip); файлы или папка складываются в архив с их путями.
// Скачанные библиотеки и служебные папки не читаем вовсе: в node_modules десятки тысяч файлов. git: в этом задании .git и есть работа
const paths = new WeakMap(); // путь файла, который бросили мышью: у самого File его нет
const pathOf = (f) => (paths.get(f) || f.webkitRelativePath || f.name).replace(/^\/+/, '');
const junk = (path, git) => path.split('/').some((x) => x === 'node_modules' || x === '__MACOSX' || x === '.DS_Store' || x === '.git' && !git);
const BIG = 20 * 1024 * 1024; // сервер принимает 3 МБ: столько в память не берём
export async function zipOfPicked(list, { git } = {}) {
  const arr = [...list].filter((f) => !junk(pathOf(f), git));
  if (!arr.length) return null;
  if (arr.length === 1 && /\.zip$/i.test(arr[0].name)) return slimZip(arr[0]);
  const size = arr.reduce((s, f) => s + f.size, 0);
  if (size > BIG) return { size };
  const files = {};
  for (const f of arr) files[pathOf(f)] = new Uint8Array(await f.arrayBuffer());
  return makeZip(files);
}
// Бросили мышью папку или файлы: список читается сразу, пока событие живо; папки обходим сами
export async function filesOfDrop(data, { git } = {}) {
  const out = [], tops = [...data.items].map((x) => x.webkitGetAsEntry?.()).filter(Boolean);
  if (!tops.length) return [...data.files];
  const walk = async (e, dir) => {
    const path = dir + e.name;
    if (junk(path, git)) return;
    if (e.isFile) { const f = await new Promise((ok, no) => e.file(ok, no)); paths.set(f, path); out.push(f); return; }
    const r = e.createReader();
    for (;;) { const part = await new Promise((ok, no) => r.readEntries(ok, no)); if (!part.length) break; for (const x of part) await walk(x, path + '/'); } // браузер отдаёт папку частями по 100
  };
  for (const e of tops) await walk(e, '');
  return out;
}
