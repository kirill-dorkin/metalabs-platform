// Ссылка для саппорта (решение преподавателя 14.11.2026): после урока — список «кто был в классе, кто онлайн, кого не было»
// одной ссылкой в WhatsApp. В ссылке — секретный код (не подобрать), живёт час: саппорт спокойно отмечает учеников в CRM.
// Без входа в кабинет; видно только это занятие — фамилии, имена и отметки, без адресов, устройств и кодов учеников.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { meetingById } from './attendance.js';
import { lessons } from './lesson.js';

const HOUR = 3600_000;
const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;
// WhatsApp саппорта по умолчанию (дал преподаватель); можно сменить в кабинете — хранится в settings
const SUPPORT_PHONE = '996502004759';

export async function supportPhone() {
  try { const r = await (await getDb()).get("SELECT value FROM settings WHERE key = 'support_phone'"); if (r?.value) return r.value; } catch { /* нет настройки */ }
  return SUPPORT_PHONE;
}
export async function setSupportPhone(phone) {
  const p = String(phone || '').replace(/\D/g, '');
  if (p.length < 9 || p.length > 15) throw new HttpError(400, 'Номер WhatsApp — с кодом страны, например +996 555 123 456', { field: 'phone' });
  const db = await getDb();
  if (await db.get("SELECT key FROM settings WHERE key = 'support_phone'")) await db.run("UPDATE settings SET value = ? WHERE key = 'support_phone'", [p]);
  else await db.run("INSERT INTO settings (key, value) VALUES ('support_phone', ?)", [p]);
  return p;
}

// Преподаватель: ссылка на занятие (по умолчанию на час)
export async function create(meetingId, hours = 1, now = Date.now()) {
  const m = await meetingById(meetingId, now);
  if (!m) throw new HttpError(404, 'Занятие не найдено');
  const h = Math.min(Math.max(Number(hours) || 1, 0.25), 24);
  const token = crypto.randomBytes(16).toString('base64url');
  const db = await getDb();
  await db.run('INSERT INTO share_links (token, meeting_id, created_at, expires_at) VALUES (?, ?, ?, ?)', [token, m.view.id, now, now + h * HOUR]);
  return { token, path: '/share/?k=' + token, expiresAt: now + h * HOUR, phone: await supportPhone() };
}

// Саппорт: список по ссылке
export async function view(token, now = Date.now()) {
  if (!TOKEN_RE.test(String(token || ''))) throw new HttpError(404, 'Ссылка не найдена');
  const db = await getDb();
  const link = await db.get('SELECT * FROM share_links WHERE token = ?', [String(token)]);
  if (!link) throw new HttpError(404, 'Ссылка не найдена');
  if (now > Number(link.expires_at)) throw new HttpError(410, 'Ссылка устарела — попросите у преподавателя новую');
  const r = await meetingById(link.meeting_id, now);
  if (!r) throw new HttpError(404, 'Занятие не найдено');
  const m = r.view;
  const title = lessons().find((l) => l.id === m.lessonId)?.title || m.lessonId;
  return {
    group: r.group ? r.group.title : null,
    lesson: title,
    startedAt: m.startedAt, endedAt: m.endedAt, live: m.live, minutes: m.minutes,
    expiresAt: Number(link.expires_at),
    totals: m.totals,
    students: m.students.map((s) => ({
      name: s.name, status: s.status, place: s.place || null, minutes: s.minutes ?? null,
      late: !!s.late, lateMin: s.lateMin || 0, left: !!s.left, manual: !!s.manual,
      reason: s.status === 'excused' ? s.reason || null : null, inRoster: !!s.inRoster,
    })),
    // гости: не ученики группы — или ученики без кода (анкета не заполнена): саппорт сверяет с CRM
    guests: (m.guests || []).map((x) => ({ name: x.name, place: x.place, minutes: x.minutes ?? null, contact: x.contact || null })),
  };
}
