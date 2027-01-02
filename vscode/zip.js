// ZIP без сторонних библиотек: задание приходит архивом с платформы, практика Git уходит на проверку вместе с папкой .git.
'use strict';
const zlib = require('zlib');

// имена приходят с сервера: только обычные файлы внутри папки задания (не ../, не абсолютные пути; из скрытых лишь .env и .gitignore заготовок)
const safeName = (f) => /^[\w\-./]+$/.test(f) && f.split('/').every((x) => x && (!x.startsWith('.') || x === '.env' || x === '.gitignore' || x === '.dockerignore'))
  && /(\.(html|css|m?jsx?|m?tsx?|json|svg|png|jpe?g|gif|webp|md|txt|http|prisma|sql|toml|ya?ml|conf)|\/\.env|\/\.gitignore|\/\.dockerignore|\/Dockerfile)$/i.test('/' + f);

// архив → { 'joint/index.html': Buffer }
function unzip(buf) {
  const out = {}, end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (end < 0) throw new Error('сервер прислал не архив');
  let at = buf.readUInt32LE(end + 16);
  for (let k = buf.readUInt16LE(end + 10); k > 0; k--) {
    const len = buf.readUInt16LE(at + 28), name = buf.toString('utf8', at + 46, at + 46 + len), from = buf.readUInt32LE(at + 42);
    const start = from + 30 + buf.readUInt16LE(from + 26) + buf.readUInt16LE(from + 28), data = buf.subarray(start, start + buf.readUInt32LE(at + 20));
    if (!name.endsWith('/')) out[name] = buf.readUInt16LE(at + 10) ? zlib.inflateRawSync(data, { maxOutputLength: 20e6 }) : data;
    at += 46 + len + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
  }
  return out;
}

// { имя: Buffer } → архив. shortcut: без контрольных сумм, платформа их не сверяет (server/zip.js); для других программ их нужно добавить
function zip(files) {
  const body = [], list = [];
  let at = 0;
  for (const [name, data] of Object.entries(files)) {
    const n = Buffer.from(name), z = zlib.deflateRawSync(data), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8);
    h.writeUInt32LE(z.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); h.copy(c, 6, 4, 30); c.writeUInt32LE(at, 42);
    body.push(h, n, z); list.push(c, n); at += 30 + n.length + z.length;
  }
  const dir = Buffer.concat(list), e = Buffer.alloc(22), count = Object.keys(files).length;
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(count, 8); e.writeUInt16LE(count, 10); e.writeUInt32LE(dir.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...body, dir, e]);
}

module.exports = { safeName, unzip, zip };
