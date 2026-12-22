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

// выбор ученика → архив: один .zip отправляется как есть; файлы (или папка целиком) складываются в архив с их путями
export async function zipOfPicked(list) {
  const arr = [...list];
  if (arr.length === 1 && /\.zip$/i.test(arr[0].name)) return arr[0];
  const files = {};
  for (const f of arr) files[(f.webkitRelativePath || f.name).replace(/^\/+/, '')] = new Uint8Array(await f.arrayBuffer());
  return makeZip(files);
}
