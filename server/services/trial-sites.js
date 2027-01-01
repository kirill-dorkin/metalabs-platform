// Сайт гостя пробного урока (28.11, docs/UX.md §5з22): практика ml-free — ИИ сделал index.html, гость перетащил файл на слайд
// «Публикуем» → ссылка и QR, сайт открывается с телефона. Правила те же, что были на сервере ml-free: .html до 2 МБ, полный документ
// до </html>, содержимое не проверяется — поэтому отдаётся в песочнице (CSP sandbox: без доступа к платформе, без запросов наружу), 14 дней.
// Удалить может только тот, кто опубликовал: ключ удаления — у него в браузере, на сервере — только отпечаток.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';

export const MAX = 2 * 1024 * 1024;
export const DAYS = 14;
const ID_RE = /^[A-Za-z0-9_-]{12}$/;
const sha = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
// allow-forms, allow-modals: без них не работают обработчик отправки формы и alert, а промпт просит рабочие формы; данные наружу не уйдут (form-action), источник свой.
// allow-popups: ссылка target="_blank" (Instagram, WhatsApp, карта) открывается; новая вкладка это обычный чужой сайт, без песочницы (02.01)
export const CSP = ["default-src 'none'", "script-src 'unsafe-inline'", "style-src 'unsafe-inline'", 'img-src data: blob:', 'font-src data:', 'media-src data: blob:',
  "connect-src 'none'", "object-src 'none'", "frame-src 'none'", "form-action 'none'", "base-uri 'none'", "frame-ancestors 'self'", 'sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox'].join('; ');

// файл из multipart/form-data (поле file) — один файл, без библиотеки: презентация шлёт ровно его
export function filePart(buf, type) {
  const b = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(String(type || ''));
  if (!b || !Buffer.isBuffer(buf)) return null;
  const sep = Buffer.from('--' + (b[1] || b[2]));
  for (let i = buf.indexOf(sep); i >= 0;) {
    const next = buf.indexOf(sep, i + sep.length);
    if (next < 0) break;
    const part = buf.subarray(i + sep.length + 2, next - 2); // после разделителя и перед следующим — перевод строки
    const head = part.indexOf('\r\n\r\n');
    const m = head > 0 && /name="file";\s*filename="([^"]*)"/i.exec(part.subarray(0, head).toString('utf8'));
    if (m) return { name: m[1], data: part.subarray(head + 4) };
    i = next;
  }
  return null;
}

export async function publish(buf, type, base, now = Date.now()) {
  const f = filePart(buf, type);
  if (!f) throw new HttpError(400, 'Выберите HTML-файл перед публикацией.');
  if (!/\.html$/i.test(f.name)) throw new HttpError(400, 'Можно загрузить только файл с расширением .html.');
  if (!f.data.length || f.data.length > MAX) throw new HttpError(400, 'Размер файла должен быть больше 0 и не превышать 2 МБ.');
  const html = f.data.toString('utf8');
  if (!/<(?:!doctype\s+html|html)\b/i.test(html) || !/<\/html\s*>/i.test(html)) throw new HttpError(400, 'Файл не похож на полноценную HTML-страницу. Нужен полный HTML-код от начала до </html>.');
  const id = crypto.randomBytes(9).toString('base64url'), token = crypto.randomBytes(24).toString('hex');
  await (await getDb()).run('INSERT INTO trial_sites (id, html, file_name, token_hash, created_at) VALUES (?, ?, ?, ?, ?)', [id, html, f.name.slice(0, 120), sha(token), now]);
  const url = `${base}/api/free/site/${id}`;
  return { url, previewUrl: url, publicationId: id, deleteToken: token, originalName: f.name, storedFilename: 'index.html', retentionDays: DAYS };
}

// удалил сам — сайт больше не открывается (строка остаётся с отметкой)
export async function remove({ publicationId, deleteToken } = {}, now = Date.now()) {
  const id = String(publicationId || '');
  if (!ID_RE.test(id)) throw new HttpError(400, 'Некорректный идентификатор публикации.');
  const db = await getDb();
  const r = await db.get('SELECT token_hash FROM trial_sites WHERE id = ?', [id]);
  if (!r || !deleteToken || r.token_hash !== sha(deleteToken)) throw new HttpError(403, 'Не удалось подтвердить право на удаление этой публикации.');
  await db.run('UPDATE trial_sites SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL', [now, id]);
  return { ok: true };
}

export async function site(id, now = Date.now()) {
  if (!ID_RE.test(String(id || ''))) return null;
  const r = await (await getDb()).get('SELECT html, created_at, deleted_at FROM trial_sites WHERE id = ?', [String(id)]);
  return r && r.deleted_at == null && now - Number(r.created_at) < DAYS * 864e5 ? r.html : null;
}
