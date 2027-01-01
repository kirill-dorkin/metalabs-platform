// Анкета ученика (запрос преподавателя 15.11.2026): рассылка по WhatsApp вместо ручного ввода списка.
//
// Преподаватель вставляет «Имя — номер» (из своих контактов) → у каждого своя ссылка /anketa/?k=… (секретный код,
// не подобрать) → кабинет открывает WhatsApp с готовым сообщением (wa.me, отправляет сам преподаватель: автоотправка —
// только WhatsApp Business, платно). Ученик заполняет анкету: фамилия, имя, отчество, очно или онлайн, дата рождения,
// свой WhatsApp, для младше 18 — имя и WhatsApp родителя. Проверка — те же правила, что в браузере (web/app/validate.js).
// Всё верно → ученик сразу в группе, получает код, а телефон, с которого заполнял, привязывается к нему (код вводить не нужно).
// Исправить можно по той же ссылке — код не меняется. Ученику видны только его данные: ни список группы, ни чужие номера.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { reportLink } from './summary.js';
import { HttpError } from '../http.js';
import { checkEnroll, normalizePhone, phoneDigits, samePhone, formatPhone, AIMS, CHOSE } from '../../web/app/validate.js';
import * as groups from './groups.js';
import { nameKey } from './lesson.js';
import { samePerson } from './crm-groups.js';

const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;
const MAX_INVITES = 120;

// Строки «Даулет +996 704 932 742», «Даулет ML 14 группа;+996704932742», «14,Даулет,0704932742» → [{ name, phone }]
export function parseInvites(text) {
  const out = [], bad = [];
  String(text || '').split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const m = line.match(/\+?\d[\d\s()\-.]{7,}\d/);
    if (!m) { bad.push(`строка ${i + 1}: нет номера`); return; }
    const p = normalizePhone(m[0].trim());
    if (p.error) { bad.push(`строка ${i + 1}: ${p.error.replace(/\.$/, '')}`); return; }
    const name = line.replace(m[0], ' ').replace(/\bML\b/gi, ' ').replace(/группа/gi, ' ').replace(/[^\p{L}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
    if (!name) { bad.push(`строка ${i + 1}: нет имени`); return; }
    out.push({ name: name.slice(0, 60), phone: p.digits });
  });
  if (bad.length) throw new HttpError(400, 'Проверьте список: ' + bad.slice(0, 4).join('; ') + (bad.length > 4 ? ` и ещё ${bad.length - 4}` : ''), { field: 'list' });
  if (!out.length) throw new HttpError(400, 'Вставьте хотя бы одну строку: имя и номер WhatsApp', { field: 'list' });
  return out;
}

const view = (r, st) => ({
  token: r.token, name: r.hint_name, phone: r.phone, phoneText: formatPhone(r.phone),
  sentAt: Number(r.sent_at) || 0, remindedAt: Number(r.reminded_at) || 0, openedAt: Number(r.opened_at) || 0,
  doneAt: Number(r.done_at) || 0, updatedAt: Number(r.updated_at) || 0, revoked: !!Number(r.revoked),
  student: st ? { id: st.id, fullName: st.full_name, archived: !!Number(st.archived) } : null,
});

// Преподаватель: создать ссылки (тот же номер и то же имя в группе — не повторяется; братья и сёстры с номером родителя — можно)
export async function create(groupId, text, now = Date.now()) {
  const g = await groups.get(groupId);
  const list = parseInvites(text);
  const db = await getDb();
  const have = await db.all('SELECT * FROM enroll_invites WHERE group_id = ? AND revoked = 0', [g.id]);
  if (have.length + list.length > MAX_INVITES) throw new HttpError(400, `Не больше ${MAX_INVITES} ссылок в группе`, { field: 'list' });
  const seen = new Set(have.map((r) => r.phone + ':' + nameKey(r.hint_name)));
  let added = 0;
  for (const x of list) {
    const k = x.phone + ':' + nameKey(x.name);
    if (seen.has(k)) continue;
    seen.add(k);
    await db.run('INSERT INTO enroll_invites (token, group_id, hint_name, phone, created_at, revoked) VALUES (?, ?, ?, ?, ?, 0)',
      [crypto.randomBytes(16).toString('base64url'), g.id, x.name, x.phone, now + added]); // +мс: порядок — как вставил преподаватель
    added++;
  }
  groups.forgetGroup(g.id); // переходный режим (namesAllowed) — сразу
  return { added, skipped: list.length - added, invites: await list_(g.id) };
}

async function list_(groupId) {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM enroll_invites WHERE group_id = ? AND revoked = 0 ORDER BY created_at, hint_name', [groupId]);
  const ids = rows.map((r) => r.student_id).filter(Boolean);
  const st = ids.length ? await db.all(`SELECT id, full_name, archived FROM students WHERE id IN (${ids.map(() => '?').join(', ')})`, ids) : [];
  const byId = Object.fromEntries(st.map((x) => [x.id, x]));
  return rows.map((r) => view(r, byId[r.student_id]));
}
export async function list(groupId) { return list_((await groups.get(groupId, { withArchived: true })).id); }

async function invite(token) {
  if (!TOKEN_RE.test(String(token || ''))) throw new HttpError(404, 'Ссылка не найдена — проверьте, что скопировали её целиком');
  const r = await (await getDb()).get('SELECT * FROM enroll_invites WHERE token = ?', [String(token)]);
  if (!r) throw new HttpError(404, 'Ссылка не найдена — проверьте, что скопировали её целиком');
  if (Number(r.revoked)) throw new HttpError(410, 'Эта ссылка больше не действует — напишите преподавателю');
  return r;
}

// Преподаватель: отправил (или напомнил) — для «кому ещё не отправлено»; убрать ссылку
export async function mark(token, what, now = Date.now()) {
  const r = await invite(token);
  const col = what === 'remind' ? 'reminded_at' : 'sent_at';
  await (await getDb()).run(`UPDATE enroll_invites SET ${col} = ? WHERE token = ?`, [now, r.token]);
  return view({ ...r, [col]: now });
}
// Очередь для помощника на ноутбуке (scripts/wa-send.mjs, решение преподавателя 15.11): кому и что отправить из его WhatsApp.
// what: send — ещё не отправленным; remind — отправленным, но не заполнившим. Тексты — те же, что у кнопок в кабинете.
const firstWord = (n) => String(n || '').split(' ')[0];
export const inviteText = (title, name, url) => `Здравствуйте, ${firstWord(name)}! Это анкета ученика MetaLabs (${title}), заполнить — 2 минуты:\n${url}\n\nПосле анкеты сразу получите личный код ученика — по нему платформа узнаёт вас на уроках и в тестах. Ссылка личная, не пересылайте её.`;
export const remindText = (name, url) => `${firstWord(name)}, напоминаю про анкету ученика MetaLabs — пока она не заполнена, платформа вас не знает (посещаемость и тесты не засчитываются):\n${url}`;
export async function queue(groupId, what, origin) {
  const g = await groups.get(groupId, { withArchived: true });
  const all = await list_(g.id);
  const pick = all.filter((i) => !i.student && (what === 'remind' ? i.sentAt : !i.sentAt));
  return {
    group: g.title, what: what === 'remind' ? 'remind' : 'send', createdAt: Date.now(), origin,
    items: pick.map((i) => {
      const url = origin + '/anketa/?k=' + i.token;
      return { name: i.name, phone: i.phone, token: i.token, text: what === 'remind' ? remindText(i.name, url) : inviteText(g.title, i.name, url) };
    }),
  };
}

export async function revoke(token) {
  const r = await invite(token);
  await (await getDb()).run('UPDATE enroll_invites SET revoked = 1 WHERE token = ?', [r.token]);
  groups.forgetGroup(r.group_id);
  return { ok: true };
}

// Группа приглашения сейчас: если её влили в другую (объединение) — та, в которую влили
async function groupOf(db, groupId) {
  let id = groupId;
  for (let i = 0; i < 5; i++) {
    let m = null;
    try { m = await db.get('SELECT into_group FROM group_merges WHERE from_group = ? AND undone_at IS NULL ORDER BY at DESC', [id]); } catch { /* таблицы нет */ }
    if (!m) break;
    id = m.into_group;
  }
  return groups.get(id, { withArchived: true });
}

const filled = (st) => ({
  lastName: st.last_name, firstName: st.first_name, middleName: st.middle_name || '', mode: groups.modeOf(st.study_mode),
  birth: st.birth_date || '', phone: st.phone || '', noPhone: !st.phone, parentName: st.parent_name || '', parentPhone: st.parent_phone || '',
  aim: st.aim || '', chose: st.chose ? st.chose.split(',') : [], choseNote: st.chose_note || '',
});

// Ученик: что показать по ссылке (заполнена — его данные и код)
export async function open(token, { device = '' } = {}, now = Date.now()) {
  const r = await invite(token);
  const db = await getDb();
  if (!r.opened_at) await db.run('UPDATE enroll_invites SET opened_at = ? WHERE token = ?', [now, r.token]);
  const g = await groupOf(db, r.group_id);
  const st = r.student_id ? await db.get('SELECT * FROM students WHERE id = ?', [r.student_id]) : null;
  // 02.01: говорим только то, что правда. known: этот телефон привязан; login: номер, с которым пустит вход (его знает CRM, а не анкета)
  const known = st && device ? !!(await db.get('SELECT 1 AS x FROM student_devices WHERE student_id = ? AND device = ?', [st.id, String(device).trim().slice(0, 80)])) : false;
  const crm = st ? await db.get('SELECT phone FROM crm_codes WHERE student_id = ? AND phone IS NOT NULL', [st.id]) : null;
  return {
    group: g.title, hint: r.hint_name, phone: r.phone, phoneText: formatPhone(r.phone),
    // 23.11 (docs/TZ.md часть 2): сразу после анкеты — ссылка на кабинет ученика (личная, без пароля)
    done: !!st, ...(st ? { known, login: crm ? formatPhone(phoneDigits(crm.phone)) : '', data: filled(st), pin: st.pin, fullName: st.full_name, cabinet: (await reportLink(st.id)).path } : {}),
  };
}

// Нажал «Мой кабинет» на другом своём телефоне (02.01): на уроке этот телефон тоже узнаётся. Само открытие ссылки не привязывает:
// её мог открыть родитель или учитель
export async function claim(token, device) {
  const r = await invite(token), st = r.student_id && await (await getDb()).get('SELECT id, group_id FROM students WHERE id = ? AND archived = 0', [r.student_id]);
  if (st && String(device || '').trim()) await groups.bindDevice(st.id, st.group_id, String(device).trim().slice(0, 80));
  return { ok: true };
}

// Ученик: отправить анкету. confirm — подтвердил предупреждения («Да, всё верно»). device — этот телефон привязать к ученику.
export async function submit(token, body = {}, { device = '' } = {}, now = Date.now()) {
  const r = await invite(token);
  const db = await getDb();
  const { value: v, errors, warnings } = checkEnroll(body, { hint: r.hint_name, now: new Date(now) });
  if (Object.keys(errors).length) throw new HttpError(400, Object.values(errors)[0], { field: Object.keys(errors)[0], errors });
  if (Object.keys(warnings).length && !body.confirm) throw new HttpError(409, Object.values(warnings)[0], { field: Object.keys(warnings)[0], warnings, needConfirm: true });

  const g = await groupOf(db, r.group_id);
  const full = groups.fullOf(v), key = nameKey(full);
  let st = r.student_id ? await db.get('SELECT * FROM students WHERE id = ?', [r.student_id]) : null;
  if (st && Number(st.archived)) throw new HttpError(410, 'Преподаватель убрал вас из группы — если это ошибка, напишите ему');
  const groupId = st ? st.group_id : g.id;
  // такие фамилия и имя в группе уже есть: это он сам (добавлен списком раньше) — берём эту запись; заполнил другой — не даём
  // порядок слов любой: CRM пишет «Айбек Новиков», анкета «Новиков Айбек», и заводилась вторая запись того же человека (02.01)
  const alike = (await db.all('SELECT * FROM students WHERE group_id = ? AND id <> ?', [groupId, st ? st.id : ''])).filter((x) => x.name_key === key || samePerson(x.full_name, full));
  const same = alike.find((x) => x.name_key === key) || alike[0];
  if (same) {
    const owner = await db.get('SELECT token FROM enroll_invites WHERE student_id = ? AND revoked = 0 AND token <> ?', [same.id, r.token]);
    // 27.12: у записи уже есть аккаунт, анкета или телефон — по чужой ссылке и фамилии её не занять. С телефона, где ученик вошёл в кабинет,
    // это он сам: иначе анкету не заполнит никто из пришедших из CRM
    const own = device && await db.get('SELECT 1 AS x FROM student_devices WHERE student_id = ? AND device = ?', [same.id, String(device).trim().slice(0, 80)]);
    // ссылку прислали на номер, который у этой записи в CRM, и в кабинет ещё не входили (его открыли бы этот номер и 0000): это он сам (02.01)
    const crm = await db.get('SELECT phone FROM crm_codes WHERE student_id = ? AND NOT EXISTS (SELECT 1 FROM student_accounts a WHERE a.student_id = crm_codes.student_id)', [same.id]);
    const his = own || samePhone(r.phone, phoneDigits(crm?.phone));
    const taken = his ? false : (same.name_key !== key && alike.length > 1) || !!same.enrolled_at || await db.get('SELECT 1 AS x FROM student_accounts WHERE student_id = ? UNION ALL SELECT 1 FROM crm_codes WHERE student_id = ? UNION ALL SELECT 1 FROM student_devices WHERE student_id = ? AND device <> ?', [same.id, same.id, same.id, String(device || '').trim().slice(0, 80)]);
    if (owner || st || taken) throw new HttpError(409, `В группе уже есть ученик «${same.full_name}». Если это вы, войдите в кабинет с этого телефона номером, который оставили школе (первый раз пароль 0000), и откройте анкету снова: написанное сохранится.`, { field: 'lastName' });
    st = same;
  }
  const cols = [v.lastName, v.firstName, v.middleName || null, full, key, v.mode, v.phone || null, v.birth, v.parentName || null, v.parentPhone || null, v.aim, v.chose.join(','), v.choseNote || null];
  const dev = String(device || '').trim().slice(0, 80);
  // ученик, анкета и телефон — целиком или никак (28.11): сбой посередине оставлял ученика без привязанной анкеты
  st = await db.tx(async () => {
    if (st) {
      await db.run(`UPDATE students SET last_name = ?, first_name = ?, middle_name = ?, full_name = ?, name_key = ?, study_mode = ?, mode_set = 1, phone = ?, birth_date = ?, parent_name = ?, parent_phone = ?,
        aim = ?, chose = ?, chose_note = ?, archived = 0, enrolled_at = COALESCE(enrolled_at, ?) WHERE id = ?`, [...cols, now, st.id]);
    } else {
      if (g.count >= 80) throw new HttpError(400, 'В группе уже 80 учеников — напишите преподавателю');
      const taken = new Set((await db.all('SELECT pin FROM students WHERE group_id = ?', [g.id])).map((x) => x.pin));
      let pin; do pin = groups.newPin(); while (taken.has(pin));
      const id = groups.uid();
      await db.run(`INSERT INTO students (id, group_id, last_name, first_name, middle_name, full_name, name_key, study_mode, phone, birth_date, parent_name, parent_phone, aim, chose, chose_note, archived, created_at, pin, enrolled_at, mode_set)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 1)`, [id, g.id, ...cols, now, pin, now]);
      st = { id, group_id: g.id };
    }
    await db.run('UPDATE enroll_invites SET student_id = ?, done_at = COALESCE(done_at, ?), updated_at = ? WHERE token = ?', [st.id, now, now, r.token]);
    // этот телефон — его: на уроке и в тестах код не спросят
    if (dev) {
      await db.run('DELETE FROM student_devices WHERE device = ? AND group_id = ?', [dev, st.group_id]);
      await db.run('INSERT INTO student_devices (student_id, device, group_id, created_at, last_seen) VALUES (?, ?, ?, ?, ?)', [st.id, dev, st.group_id, now, now]);
    }
    return st;
  }).finally(() => groups.forgetGroup(groupId));
  await linkCrm(db, r.phone, st, full);
  // был на уроках гостем (без кода) с этого телефона или под этими фамилией и именем — уроки теперь его (16.11)
  try { const att = await import('./attendance.js'); await att.guestsToStudent(st.group_id, st.id, dev); } catch (e) { console.error('гости → ученик', e.message); }
  try { const exam = await import('./exam.js'); await exam.syncGroupRoster(await groups.get(st.group_id)); } catch { /* итоговых нет */ }
  return open(r.token, { device: dev }, now);
}

// Ученик уже есть в CRM, но без группы (02.01): анкета говорила «Вы в группе», а вход по тому же номеру отвечал «группы ещё нет».
// Связываем, только когда сомнений нет: ссылку послали на номер из CRM, он там у одного человека, и это то же имя
async function linkCrm(db, phone, st, full) {
  if (await db.get('SELECT 1 AS x FROM crm_codes WHERE student_id = ?', [st.id])) return;
  const rows = (await db.all('SELECT code, name, phone, student_id FROM crm_codes WHERE phone IS NOT NULL')).filter((c) => samePhone(phone, phoneDigits(c.phone)));
  if (rows.length !== 1 || !samePerson(rows[0].name || '', full)) return;
  // placeCode сам найдёт эту запись и откажет, если у человека уже есть группа. Не вышло: анкета принята, свяжет менеджер
  try { await (await import('./accounts.js')).placeCode(rows[0].code, st.group_id, () => null, full); } catch (e) { if (!e.status) console.error('анкета → CRM', e.message); }
}

// «Программа обучения, Другое: друг посоветовал»
export const choseText = (s) => s.chose.map((k) => (k === 'other' && s.choseNote ? 'Другое: ' + s.choseNote : CHOSE[k])).filter(Boolean).join(', ');

// CSV для преподавателя: всё из анкет группы
export async function csv(groupId) {
  const g = await groups.get(groupId, { withArchived: true });
  const inv = await list_(g.id);
  const byStudent = Object.fromEntries(inv.filter((x) => x.student).map((x) => [x.student.id, x]));
  const row = (cells) => cells.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';');
  const age = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number), n = new Date(); return n.getFullYear() - y - (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d) ? 1 : 0); };
  const lines = [row(['Фамилия, имя, отчество', 'Формат обучения', 'Дата рождения', 'Возраст', 'WhatsApp', 'Родитель', 'WhatsApp родителя', 'Код ученика', 'В контактах', 'Анкета', 'Цель', 'Почему MetaLabs'])];
  for (const s of g.students) {
    const i = byStudent[s.id];
    lines.push(row([s.fullName, groups.MODES[s.mode], s.birthDate ? s.birthDate.split('-').reverse().join('.') : '', age(s.birthDate), formatPhone(s.phone), s.parentName, formatPhone(s.parentPhone), s.pin, i ? i.name : '', s.enrolledAt ? new Date(s.enrolledAt).toLocaleDateString('ru-RU') : 'не заполнял', AIMS[s.aim] || '', choseText(s)]));
  }
  for (const i of inv.filter((x) => !x.student)) lines.push(row(['', '', '', '', i.phoneText, '', '', '', i.name, i.openedAt ? 'открыл, не заполнил' : i.sentAt ? 'отправлена, не открыл' : 'не отправлена']));
  return '﻿' + lines.join('\r\n');
}
