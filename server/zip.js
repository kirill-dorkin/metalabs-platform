// Чтение ZIP-архива ученика в память (SPEC.md, модуль 12) — без сторонних библиотек, с защитой:
//   архив до 4 МБ (ограничение запроса на Vercel — 4,5 МБ); записей в архиве до 2000, файлов проекта до 200;
//   распакованный текст до 20 МБ всего и до 2 МБ на файл (защита от «zip-бомбы»: распаковка с maxOutputLength);
//   распаковываются только текстовые файлы веб-проекта, остальные — только имя (для проверки «картинка на месте»);
//   пути с «..», абсолютные, node_modules, .git, __MACOSX и скрытые файлы — отбрасываются; зашифрованные и ZIP64 — нет.
import zlib from 'node:zlib';
import { HttpError } from './http.js';

export const LIMITS = { zip: 4 * 1024 * 1024, entries: 2000, files: 200, total: 20 * 1024 * 1024, file: 2 * 1024 * 1024 };
export const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|ico)$/i;
export const TEXT_EXT = /\.(html?|css|js|mjs|m?ts|tsx|jsx|json|md|txt|svg|prisma|ya?ml|conf)$|(^|\/)(Dockerfile|\.dockerignore)$/i;

// Путь из архива → безопасный относительный путь или null (отбросить)
export function safePath(name) {
  const p = String(name || '').replace(/\\/g, '/').replace(/^(\.\/)+/, ''); // «./index.html»: так пишет команда tar
  if (!p || p.startsWith('/') || /^[a-z]:/i.test(p) || p.endsWith('/')) return null;
  const parts = p.split('/');
  if (parts.some((x) => x === '..' || x === '' || x === '.')) return null;
  // скрытые — нет, кроме .gitignore и папки .git (практики Git: история читается из неё; служебное в ней — hooks, logs, info — не нужно)
  if (parts.some((x) => x === 'node_modules' || x === '__MACOSX' || (x.startsWith('.') && x !== '.git' && x !== '.gitignore' && x !== '.dockerignore'))) return null;
  const gi = parts.indexOf('.git');
  if (gi >= 0 && (gi === parts.length - 1 || ['hooks', 'logs', 'info'].includes(parts[gi + 1]) || parts[gi + 1] === 'index')) return null;
  return parts.join('/');
}

// имя без пометки UTF-8: Windows пишет русские имена в кодировке cp866, некоторые программы UTF-8 без пометки (27.12: были «иероглифы»)
const CP866 = new TextDecoder('ibm866'), UTF8 = new TextDecoder('utf-8', { fatal: true });
const oldName = (raw) => { try { return UTF8.decode(raw); } catch { return CP866.decode(raw); } };

// Buffer с архивом → { 'папка/index.html': 'текст', 'папка/img/a.png': '' }
// images: картинки тоже распаковать (байтами): страница работы ученика у проверяющего (27.12)
export function readZip(buf, { images = false } = {}) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new HttpError(400, 'Это не ZIP-архив');
  if (buf.length > LIMITS.zip) throw new HttpError(413, 'Архив больше 4 МБ: уберите лишнее (видео, большие картинки, папку node_modules) и отправьте снова');
  // конец центрального каталога: подпись 0x06054b50 в последних 64 КБ
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new HttpError(400, 'Это не ZIP-архив');
  const count = buf.readUInt16LE(eocd + 10), cdSize = buf.readUInt32LE(eocd + 12), cdOff = buf.readUInt32LE(eocd + 16);
  if (count === 0xffff || cdOff === 0xffffffff) throw new HttpError(400, 'Архив слишком большой (ZIP64) — сожмите папку проекта заново');
  if (count > LIMITS.entries) throw new HttpError(413, 'В архиве слишком много файлов');
  if (cdOff + cdSize > buf.length) throw new HttpError(400, 'Архив повреждён');
  const files = {};
  let kept = 0, gitKept = 0, total = 0, p = cdOff;
  for (let k = 0; k < count; k++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new HttpError(400, 'Архив повреждён');
    const flags = buf.readUInt16LE(p + 8), method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20), usize = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const raw = buf.subarray(p + 46, p + 46 + nlen);
    const name = safePath(flags & 0x800 ? raw.toString('utf8') : oldName(raw));
    p += 46 + nlen + xlen + clen;
    if (!name) continue;
    if (flags & 1) throw new HttpError(400, 'Архив с паролем — сожмите папку без пароля');
    const git = /(^|\/)\.git\//.test(name);
    if (git ? ++gitKept > 2000 : ++kept > LIMITS.files) throw new HttpError(413, 'В архиве больше 200 файлов — отправьте только папку практики');
    const pic = images && IMAGE_EXT.test(name);
    if (!git && !pic && !TEXT_EXT.test(name)) { files[name] = ''; continue; }
    if (pic && (usize > LIMITS.file || total + usize > LIMITS.total)) { files[name] = ''; continue; } // тяжёлое фото не мешает показать код
    if (usize > LIMITS.file) throw new HttpError(413, `Файл ${name} больше 2 МБ`);
    if (total + usize > LIMITS.total) throw new HttpError(413, 'Распакованный архив больше 20 МБ');
    if (local + 30 > buf.length || buf.readUInt32LE(local) !== 0x04034b50) throw new HttpError(400, 'Архив повреждён');
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + csize);
    let out;
    try {
      if (method === 0) out = data;
      else if (method === 8) out = zlib.inflateRawSync(data, { maxOutputLength: Math.max(1, Math.min(LIMITS.file, LIMITS.total - total)) });
      else throw new HttpError(400, 'Неизвестное сжатие в архиве — сожмите папку стандартным ZIP');
    } catch (e) {
      if (e instanceof HttpError) throw e;
      throw new HttpError(413, `Файл ${name} не распаковывается или больше 2 МБ`);
    }
    total += out.length; // настоящий размер, а не записанный в архиве (27.12: 5 КБ распаковывались в 120 МБ)
    if (out.length > LIMITS.file || total > LIMITS.total) throw new HttpError(413, 'Распакованный архив больше 20 МБ');
    files[name] = git || pic ? Buffer.from(out) : out.toString('utf8'); // .git — байты (объекты сжаты zlib)
  }
  return files;
}

// Корень проекта: папка с index.html ближе всего к корню архива («joint/index.html» → корень «joint/»).
// Файлы вне корня отбрасываются, пути — от корня.
export function projectRoot(files) {
  const idx = Object.keys(files).filter((f) => /(^|\/)index\.html$/i.test(f)).sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b))[0];
  if (!idx) return { files, root: '' };
  const root = idx.slice(0, idx.length - 'index.html'.length);
  const out = {};
  for (const [k, v] of Object.entries(files)) if (k.startsWith(root)) out[k.slice(root.length)] = v;
  if (!out['index.html']) out['index.html'] = files[idx]; // Index.html — тоже главная
  return { files: out, root };
}
