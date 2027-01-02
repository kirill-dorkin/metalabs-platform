// Чтение репозитория Git из файлов папки .git (в памяти, без запуска git) — для автопроверки практик Git (SPEC.md, модуль 12).
// files: { 'HEAD': Buffer, 'config': Buffer, 'refs/heads/main': Buffer, 'objects/ab/cdef…': Buffer, 'objects/pack/pack-….idx|pack': Buffer, 'packed-refs': Buffer }
// Объекты: отдельные (zlib) и упакованные (pack v2: полные и дельты OFS/REF). Только чтение.
import zlib from 'node:zlib';

const TYPES = { 1: 'commit', 2: 'tree', 3: 'blob', 4: 'tag' };
const str = (b) => (b ? Buffer.from(b).toString('utf8') : '');

function applyDelta(base, delta) {
  let p = 0;
  const varint = () => { let r = 0, s = 0, c; do { c = delta[p++]; r |= (c & 0x7f) << s; s += 7; } while (c & 0x80); return r; };
  varint(); // размер основы
  const size = varint();
  const out = Buffer.alloc(size);
  let o = 0;
  while (p < delta.length) {
    const op = delta[p++];
    if (op & 0x80) {
      let off = 0, len = 0;
      for (let i = 0; i < 4; i++) if (op & (1 << i)) off |= delta[p++] << (8 * i);
      for (let i = 0; i < 3; i++) if (op & (1 << (4 + i))) len |= delta[p++] << (8 * i);
      if (len === 0) len = 0x10000;
      base.copy(out, o, off, off + len); o += len;
    } else if (op) { delta.copy(out, o, p, p + op); o += op; p += op; }
    else throw new Error('плохая дельта');
  }
  return out;
}

export function openRepo(files) {
  const f = (p) => files[p];
  const packs = Object.keys(files).filter((k) => /^objects\/pack\/pack-[0-9a-f]+\.idx$/.test(k)).map((idx) => {
    const I = f(idx), P = f(idx.replace(/\.idx$/, '.pack'));
    if (!I || !P || I.readUInt32BE(0) !== 0xff744f63) return null;
    const n = I.readUInt32BE(8 + 255 * 4);
    const shaAt = 8 + 256 * 4, offAt = shaAt + n * 20 + n * 4, bigAt = offAt + n * 4;
    const index = new Map();
    for (let i = 0; i < n; i++) {
      let off = I.readUInt32BE(offAt + i * 4);
      if (off & 0x80000000) off = Number(I.readBigUInt64BE(bigAt + (off & 0x7fffffff) * 8));
      index.set(I.subarray(shaAt + i * 20, shaAt + i * 20 + 20).toString('hex'), off);
    }
    return { P, index };
  }).filter(Boolean);
  const cache = new Map();

  function packAt(pack, off) {
    const { P } = pack;
    let p = off, c = P[p++];
    const type = (c >> 4) & 7;
    let size = c & 15, s = 4;
    while (c & 0x80) { c = P[p++]; size |= (c & 0x7f) << s; s += 7; }
    if (type === 6) { // OFS_DELTA
      c = P[p++]; let back = c & 0x7f;
      while (c & 0x80) { c = P[p++]; back = ((back + 1) << 7) | (c & 0x7f); }
      const base = packAt(pack, off - back);
      const delta = zlib.inflateSync(P.subarray(p), { maxOutputLength: 64 << 20 });
      return { type: base.type, data: applyDelta(base.data, delta) };
    }
    if (type === 7) { // REF_DELTA
      const baseSha = P.subarray(p, p + 20).toString('hex'); p += 20;
      const base = read(baseSha);
      const delta = zlib.inflateSync(P.subarray(p), { maxOutputLength: 64 << 20 });
      return { type: base.type, data: applyDelta(base.data, delta) };
    }
    return { type: TYPES[type], data: zlib.inflateSync(P.subarray(p), { maxOutputLength: 64 << 20 }) };
  }

  function read(sha) {
    if (cache.has(sha)) return cache.get(sha);
    let obj = null;
    const loose = f('objects/' + sha.slice(0, 2) + '/' + sha.slice(2));
    if (loose) {
      const raw = zlib.inflateSync(loose, { maxOutputLength: 64 << 20 });
      const z = raw.indexOf(0);
      obj = { type: raw.subarray(0, z).toString().split(' ')[0], data: raw.subarray(z + 1) };
    } else {
      for (const pk of packs) if (pk.index.has(sha)) { obj = packAt(pk, pk.index.get(sha)); break; }
    }
    if (!obj) throw new Error('нет объекта ' + sha.slice(0, 7));
    cache.set(sha, obj);
    return obj;
  }

  // ссылки: refs/… файлами и packed-refs
  const refs = {};
  for (const line of str(f('packed-refs')).split('\n')) { const m = line.match(/^([0-9a-f]{40}) (refs\/\S+)/); if (m) refs[m[2]] = m[1]; }
  for (const k of Object.keys(files)) if (k.startsWith('refs/')) { const v = str(f(k)).trim(); if (/^[0-9a-f]{40}$/.test(v)) refs[k] = v; }
  const headRaw = str(f('HEAD')).trim();
  const branch = headRaw.startsWith('ref: refs/heads/') ? headRaw.slice(16) : null;
  const head = branch ? refs['refs/heads/' + branch] || null : /^[0-9a-f]{40}$/.test(headRaw) ? headRaw : null;

  const commit = (sha) => {
    const t = read(sha).data.toString('utf8');
    const [hdr, ...msg] = t.split('\n\n');
    const parents = [...hdr.matchAll(/^parent ([0-9a-f]{40})$/gm)].map((m) => m[1]);
    const tree = hdr.match(/^tree ([0-9a-f]{40})$/m)[1];
    return { sha, tree, parents, subject: msg.join('\n\n').split('\n')[0].trim() };
  };
  // дерево → { 'путь': sha }
  const tree = (sha, pre = '', out = {}) => {
    const d = read(sha).data;
    let p = 0;
    while (p < d.length) {
      const sp = d.indexOf(32, p), z = d.indexOf(0, sp);
      const mode = d.subarray(p, sp).toString(), name = d.subarray(sp + 1, z).toString('utf8');
      const id = d.subarray(z + 1, z + 21).toString('hex');
      p = z + 21;
      if (mode === '40000') tree(id, pre + name + '/', out); else out[pre + name] = id;
    }
    return out;
  };
  const config = str(f('config'));
  return {
    branch, head, refs,
    branches: Object.keys(refs).filter((k) => k.startsWith('refs/heads/')).map((k) => k.slice(11)).sort(),
    remotes: [...config.matchAll(/^\[remote "([^"]+)"\]/gm)].map((m) => m[1]),
    commit, tree, blob: (sha) => read(sha).data,
    // история от HEAD: все достижимые коммиты (новые сверху — по порядку обхода родителей)
    log(from = head) {
      if (!from) return [];
      const seen = new Set(), out = [], queue = [from];
      while (queue.length && out.length < 500) {
        const s = queue.shift();
        if (seen.has(s)) continue;
        seen.add(s);
        const c = commit(s);
        out.push(c);
        queue.push(...c.parents);
      }
      return out;
    },
  };
}
