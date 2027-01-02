// Аккаунт ученика (21.12, Кирилл: «пусть они регистрируются через lms, а уже статусы оплат и так далее только по коду,
// чтобы они аккаунт могли активировать»). ТЗ CRM §2: код CRM не пароль — им только связывают аккаунт с оплатой; людей по имени
// и телефону не склеиваем; связанный код на другой аккаунт сам не переносится.
//   регистрация: логин и пароль → аккаунт (ключ устройства a). 23.12, Кирилл: «Пусть будет не почта а просто логин пароль что бы упростить».
//   Логин хранится в столбце email (UNIQUE, нижний регистр): новый столбец и перенос не нужны, база новая; вход принимает и старые адреса почты;
//   активация: код из CRM (его даёт менеджер) + у нынешнего ученика его старый код из 6 цифр — прогресс переходит в аккаунт;
//   новый ученик без старого кода ждёт, пока менеджер поставит его в группу (курс знает группа: ТЗ «не открывай курс по одному коду»);
//   блокировка CRM — вход в кабинет закрыт, прогресс цел.
// Письма (mail.js, 22.12) остаются только для старых аккаунтов с почтой: у логина почты нет, новый пароль даёт менеджер ссылкой в WhatsApp.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { limit, exhausted, clear } from '../limits.js';
import { hash, verify } from './staff.js';
import * as crmGroups from './crm-groups.js';
import * as crmEvents from './crm-events.js';
import { CRM } from './history.js';
import * as enter from './enter.js';
import { reportLink } from './summary.js';
import { bindDevice, parseName, fullOf, forgetGroup, MODES, updateStudent, draftKey, isHim, get as groupOf } from './groups.js';
import { toRussian } from './latin.js';
import { nameKey } from './lesson.js';
import * as mail from './mail.js';
import * as parents from './parents.js';
import { phoneDigits, samePhone } from '../../web/app/validate.js';

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export const LOGIN_RE = /^[a-z0-9._-]{3,32}$/; // латиница, цифры, точка, дефис, подчёркивание; большие буквы приводятся к маленьким
export const MIN_PASSWORD = 8;
// IP — с запасом на класс за одним Wi-Fi школы (24.12: при 30 и 32 чужие ошибки закрывали вход и верные коды всему классу); подбор держат счётчики аккаунта и логина
const TRIES = { login: 8, code: 10, IP: 300, WINDOW: 15 * 60_000 };
export const RESET_MS = 3 * 24 * 3600_000;
const newToken = () => crypto.randomBytes(24).toString('base64url');
export const normEmail = (s) => String(s || '').trim().toLowerCase();
const cut = (device) => String(device || '').trim().slice(0, 80);
// счётчик подбора по последним 9 цифрам, как до 26.12: любая запись одного номера (+7…, 8…, без кода) тратит одни попытки
export const loginKey = (e) => { const d = phoneDigits(e); return `acc:login:${d ? '996' + d.slice(-9) : e}`; };
// Новый пароль (02.01): пробел по краям попадает от вставки и подсказки клавиатуры, частью пароля его не считаем.
// Один знак подряд (00000000) одноклассник угадает так же, как 0000
export function newPassword(raw) {
  const p = String(raw ?? '').trim();
  if (p.length < MIN_PASSWORD) throw new HttpError(400, `Пароль: не короче ${MIN_PASSWORD} знаков`, { field: 'password' });
  if (/^(.)\1*$/.test(p)) throw new HttpError(400, 'Такой пароль легко угадать: возьмите разные знаки', { field: 'password' });
  return p;
}


export async function register({ name, login, email, password } = {}) {
  // 22.12, Кирилл: ФИО не спрашиваем, оно приходит из CRM при активации (activate). Прежние клиенты могут прислать — берём
  const n = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 80), e = normEmail(login ?? email);
  if (!LOGIN_RE.test(e)) throw new HttpError(400, 'Логин: от 3 до 32 латинских букв и цифр, можно точку, дефис и подчёркивание', { field: 'login' });
  // номер телефона — логин того, у кого он в CRM: занять чужой нельзя (27.12)
  if (phoneDigits(e)) throw new HttpError(400, 'Номер телефона логином не выбирают: по номеру входят с паролем 0000, если номер есть у школы', { field: 'login' });
  const p = newPassword(password);
  const db = await getDb();
  if (await db.get('SELECT 1 AS x FROM student_accounts WHERE email = ?', [e])) throw new HttpError(409, 'Такой логин уже занят. Придумайте другой или войдите.', { field: 'login' });
  const a = { id: crypto.randomUUID(), token: newToken() }; // у логина почты нет: подтверждать нечего
  await db.run('INSERT INTO student_accounts (id, email, name, pass_hash, token, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [a.id, e, n, await hash(p), a.token, Date.now(), Date.now()]);
  return { a: a.token };
}

// ───────── Письма (22.12). Не чаще раза в минуту на аккаунт; ответ «Забыли пароль?» одинаковый, есть аккаунт или нет
const MAIL_GAP = 60_000;
async function letter(db, r, msg, now = Date.now()) {
  if (Number(r.mail_at) > now - MAIL_GAP) return false;
  await db.run('UPDATE student_accounts SET mail_at = ? WHERE id = ?', [now, r.id]);
  return mail.send({ to: r.email, ...msg });
}
const verifyLetter = (db, r) => letter(db, r, { subject: 'MetaLabs: подтвердите почту',
  text: `Здравствуйте!\n\nВы создали аккаунт MetaLabs. Чтобы подтвердить почту, откройте ссылку:\n${mail.site()}/me/?verify=${r.verify_token}\n\nЕсли это были не вы, просто удалите письмо.` });

export async function resendVerify(a) {
  const r = await need(a), db = await getDb();
  if (!r.verify_token) return { ok: true };
  if (!(await verifyLetter(db, r))) throw new HttpError(429, 'Письмо уже ушло: подождите минуту и проверьте папку «Спам».');
  return { ok: true };
}
export async function confirmEmail({ verify } = {}) {
  const db = await getDb();
  const r = typeof verify === 'string' && verify.length >= 20 ? await db.get('SELECT id FROM student_accounts WHERE verify_token = ?', [verify]) : null;
  if (!r) throw new HttpError(410, 'Ссылка уже использована или устарела. Войдите: если почта не подтверждена, там будет кнопка «Отправить письмо ещё раз».');
  await db.run('UPDATE student_accounts SET verify_token = NULL WHERE id = ?', [r.id]);
  return { ok: true };
}
export async function forgot({ email } = {}, now = Date.now()) {
  if (!mail.on() || !EMAIL_RE.test(normEmail(email))) return { mail: false }; // почта не подключена или это логин: пароль сбрасывает менеджер
  const db = await getDb();
  const r = await db.get('SELECT id, email, mail_at FROM student_accounts WHERE email = ?', [normEmail(email)]);
  if (r) {
    const t = newToken();
    if (Number(r.mail_at) <= now - MAIL_GAP) {
      await db.run('UPDATE student_accounts SET reset_token = ?, reset_until = ? WHERE id = ?', [t, now + RESET_MS, r.id]);
      await letter(db, r, { subject: 'MetaLabs: новый пароль', text: `Здравствуйте!\n\nЧтобы задать новый пароль, откройте ссылку (действует 3 дня):\n${mail.site()}/me/?reset=${t}\n\nЕсли вы не просили, просто удалите письмо: старый пароль работает.` }, now)
        .catch((x) => console.error('mail', x.message));
    }
  }
  return { mail: true };
}

// 24.12, Кирилл: «не было никакой активации, пусть если оплачен автоматически активирован… У всех учеников пусть будет логином
// номер телефона, а пароль 0000 и что бы его уже сами ученики… меняли». Телефон в CRM — ученика. Номер пишут по-разному
// (+996 555…, 0555…, 555…). 26.12 (иностранные номера): логин — полный номер цифрами с кодом страны (phoneDigits, web/app/validate.js),
// у Кыргызстана это по-прежнему 996XXXXXXXXX. До 26.12 логин любого номера был '996' + последние 9 цифр: такие аккаунты находит accountByPhone
export const FIRST_PASSWORD = '0000';
// записи с этим номером (num — номер записи цифрами): совпавшие полностью; таких нет — те, где у одной записи нет кода страны (samePhone)
export const pick = (rows, full, num) => { const ex = rows.filter((r) => num(r) === full); return ex.length ? ex : rows.filter((r) => samePhone(num(r), full)); };
const crmByPhone = async (db, full) => pick(await db.all('SELECT code, name, phone, student_id FROM crm_codes WHERE phone IS NOT NULL'), full, (c) => phoneDigits(c.phone));
// Аккаунт по номеру. Чей номер, решает CRM: логин запомнен при первом входе, а номер в CRM потом исправляют или отдают другому, и новый
// хозяин номера попадал в чужой кабинет (27.12). Поэтому сначала аккаунт того, у кого этот номер в CRM сейчас; по самому логину — только если
// в CRM номер ни за кем. Несколько подходят (номер без кода страны) — не угадываем. inCrm — записи CRM с этим номером
const PHONE_LOGIN = /^\d{9,15}(\.[\da-f]{6})?$/; // «.ab12cd» — номер ушёл другому ученику (vacate)
async function accountByPhone(db, full, inCrm) {
  const rows = (await db.all('SELECT a.id, a.token, a.pass_hash, a.email, a.crm_code, c.phone FROM student_accounts a LEFT JOIN crm_codes c ON c.code = a.crm_code')).filter((r) => PHONE_LOGIN.test(r.email));
  // логин старого аккаунта '996' + 9 цифр иностранного номера: настоящий номер — из CRM, кыргызскому номеру с теми же цифрами он не достаётся
  const real = (r) => { const c = phoneDigits(r.phone); return r.email.startsWith('996') && c && c !== r.email && c.slice(-9) === r.email.slice(3) ? c : r.email; };
  const hit = inCrm.length ? rows.filter((r) => inCrm.some((c) => c.code === r.crm_code)) : pick(rows, full, real);
  return hit.length === 1 ? hit[0] : null;
}
// логин-номер занят аккаунтом, которому номер больше не принадлежит: освободить. Тот ученик входит по своему номеру из CRM
async function vacate(db, login) {
  const r = await db.get('SELECT a.id, c.phone FROM student_accounts a LEFT JOIN crm_codes c ON c.code = a.crm_code WHERE a.email = ?', [login]);
  if (!r) return;
  const own = phoneDigits(r.phone), free = own && own !== login && !(await db.get('SELECT 1 AS x FROM student_accounts WHERE email = ?', [own]));
  await db.run('UPDATE student_accounts SET email = ? WHERE id = ?', [free ? own : `${login}.${crypto.randomBytes(3).toString('hex')}`, r.id]);
}
// CRM поменяла номер ученика (crm-events.js apply): логин и телефон в карточке — новый, если стоял прежний номер CRM (27.12)
export async function renumber(db, code, was, phone) {
  const old = phoneDigits(was), next = phoneDigits(phone);
  if (!old || !next || old === next) return;
  const a = await db.get('SELECT id, email, student_id FROM student_accounts WHERE crm_code = ?', [code]);
  if (a && a.email.split('.')[0] === old && !(await db.get('SELECT 1 AS x FROM student_accounts WHERE email = ?', [next]))) await db.run('UPDATE student_accounts SET email = ? WHERE id = ?', [next, a.id]);
  const st = await db.get('SELECT s.id, s.phone, s.group_id FROM students s WHERE s.id = COALESCE(?, (SELECT student_id FROM crm_codes WHERE code = ?))', [a?.student_id ?? null, code]);
  if (st && phoneDigits(st.phone) === old) { await db.run('UPDATE students SET phone = ? WHERE id = ?', [String(phone).slice(0, 40), st.id]); forgetGroup(st.group_id); }
}
// один ли человек в записях CRM с одним номером (повторная заявка) — или это брат и сестра с телефоном родителя
const onePerson = (rows) => rows.every((c) => String(c.name || '').trim().toLowerCase() === String(rows[0].name || '').trim().toLowerCase() || crmGroups.samePerson(c.name || '', rows[0].name || ''));

// первый вход по телефону: аккаунт из CRM, как после активации кодом (activate): имя, запись в группе, если менеджер уже поставил (placeCode).
// Не оплачен — аккаунт есть, но state даст «Доступ приостановлен» с причиной из CRM
async function fromPhone(db, full, now) {
  const all = await crmByPhone(db, full);
  if (!all.length) return null;
  // несколько учеников на номер: обычно это телефон родителя у братьев и сестёр, и он записан родителем в анкете: вход родителя (parents.js)
  if (all.length > 1 && await parents.knows(db, full)) return null;
  // повторная заявка того же человека (27.12): код, по которому он стоит в группе; такого одного нет — не угадываем
  const seated = all.length > 1 && all.every((x) => x.name) && onePerson(all) ? all.filter((x) => x.student_id) : [];
  const c = all.length === 1 ? all[0] : seated.length === 1 ? seated[0] : null;
  if (!c) throw new HttpError(409, 'На этот номер в CRM записано несколько учеников. Напишите менеджеру.', { field: 'login' });
  // уже есть: второе нажатие или второй телефон в ту же секунду — тот же аккаунт, пароль у него ещё 0000 (27.12)
  const ready = async () => { const x = await db.get('SELECT token, pass_default FROM student_accounts WHERE crm_code = ?', [c.code]); return x && Number(x.pass_default) ? { a: x.token } : x; };
  const had = await ready();
  if (had) { if (had.a) return had; throw new HttpError(409, 'Вы уже зарегистрированы: войдите своим логином и паролем.', { field: 'login' }); }
  const pre = c.student_id ? await db.get('SELECT id, full_name FROM students WHERE id = ? AND NOT EXISTS (SELECT 1 FROM student_accounts a WHERE a.student_id = students.id)', [c.student_id]) : null;
  const a = { id: crypto.randomUUID(), token: newToken() };
  const pass = await hash(FIRST_PASSWORD);
  await vacate(db, phoneDigits(c.phone));
  try { await db.run('INSERT INTO student_accounts (id, email, name, pass_hash, token, crm_code, student_id, pass_default, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)',
    [a.id, phoneDigits(c.phone), String(pre?.full_name || c.name || '').trim().slice(0, 80), pass, a.token, c.code, pre?.id || null, now, now]); } catch (e) { const x = await ready(); if (x?.a) return x; throw e; }
  await copyPhone(db, a.id);
  return { a: a.token };
}

export async function login({ login, email, password } = {}, ip, now = Date.now(), io = {}) {
  const phone = phoneDigits(login ?? email); // полный номер
  const e = phone || normEmail(login ?? email); // телефон, логин или (у старых аккаунтов) почта
  // пустое поле не попытка подбора: 8 пустых нажатий закрывали вход на 15 минут (02.01)
  const pw = String(password ?? '').trim();
  if (!e) throw new HttpError(400, 'Введите номер телефона', { field: 'login' });
  if (!pw) throw new HttpError(400, 'Введите пароль', { field: 'password' });
  const keys = [[loginKey(e), TRIES.login], [`acc:ip:${ip || 'x'}`, TRIES.IP]];
  for (const [k, max] of keys) if (await exhausted(k, max, TRIES.WINDOW, now)) throw new HttpError(429, 'Слишком много неверных попыток. Подождите 15 минут.');
  const db = await getDb();
  const same = phone ? await crmByPhone(db, phone) : [];
  let r = phone ? await accountByPhone(db, phone, same) : e ? await db.get('SELECT id, token, pass_hash FROM student_accounts WHERE email = ?', [e]) : null;
  // номер у брата и сестры один: по общему паролю 0000 не понять, кто входит, и второй попадал в кабинет первого (27.12). Свой пароль — вход
  if (r && pw === FIRST_PASSWORD && !onePerson(same)) r = null;
  if (!r && phone && pw === FIRST_PASSWORD) {
    let made = await fromPhone(db, phone, now);
    // оплатили только что, а CRM забирали давно (25.12): вход сам забирает свежих учеников, иначе «Номер или пароль не подошли» до чужого входа.
    // Подбор номеров держат счётчики выше: неизвестный номер — неверная попытка
    if (!made && !(await parents.knows(db, phone))) {
      const synced = await crmEvents.sync(io).catch((e) => console.error('CRM sync', e.message));
      if (synced?.skipped) await crmEvents.sync({ ...io, force: true }).catch((e) => console.error('CRM sync', e.message));
      made = await fromPhone(db, phone, now);
    }
    if (made) { await clear(keys[0][0]); return made; }
  }
  // ученика с этим номером нет: может быть, это родитель (24.12, parents.js). Номер ученика важнее, поэтому родитель — после
  if (!r && phone) {
    const par = await parents.login(db, phone, pw, now);
    if (par) { await clear(keys[0][0]); return par; }
  }
  // пароль, заданный до 02.01, мог сохраниться с пробелом по краям: сначала как ввели, потом без пробелов
  const ok = await verify(password, r?.pass_hash || 'scrypt$AAAA$AAAA') || (pw !== password && await verify(pw, r?.pass_hash || 'scrypt$AAAA$AAAA'));
  if (!r || !ok) {
    for (const [k, max] of keys) await limit(k, max, TRIES.WINDOW, now);
    // первый вход, а номера в CRM нет (часто записан номер родителя): сказать прямо, иначе ученик подбирает пароль
    // 26.12 (урок 25.12: ученик 40 минут подбирал пароль, а дело было в номере) — при любом пароле. Перебору номеров это не помогает:
    // с паролем 0000 ответ тот же с 24.12. Номер родителя с неверным паролем — «не подошли».
    // Номер есть в CRM, а аккаунта ещё нет (ни разу не входил) — «не подошли» с подсказкой про 0000 (найдено проверкой 26.12)
    const inCrm = !r && phone && (await crmByPhone(db, phone)).length > 0;
    if (inCrm) throw new HttpError(401, 'Номер или пароль не подошли. Первый вход: пароль 0000.', { field: 'password' });
    const par = !r && phone && await parents.knows(db, phone);
    if (!r && phone && !par) throw new HttpError(401, 'Этого номера нет в списке учеников. Введите номер, который вы оставили школе, или напишите менеджеру.', { field: 'login' });
    // номер не целиком или с лишним знаком: ошибка под номером, иначе ученик перебирает пароль
    if (!r && !phone && !e.includes('@') && e.replace(/\D/g, '').length >= 5) throw new HttpError(401, 'Проверьте номер: в нём не хватает цифр или есть лишние знаки. Пример: 0555 123 456', { field: 'login' });
    if ((r || par) && pw === FIRST_PASSWORD) throw new HttpError(401, 'Пароль 0000 больше не подходит: вы уже задали свой', { field: 'password' });
    throw new HttpError(401, 'Номер или пароль не подошли', { field: 'password' });
  }
  await clear(keys[0][0]);
  await db.run('UPDATE student_accounts SET last_login_at = ? WHERE id = ?', [now, r.id]);
  return { a: r.token };
}

const byToken = async (a) => (typeof a === 'string' && a.length >= 20 ? (await getDb()).get('SELECT * FROM student_accounts WHERE token = ?', [a]) : null);
async function need(a) {
  const r = await byToken(a);
  if (!r) throw new HttpError(401, 'Войдите заново');
  return r;
}

// Устройство, на котором открыт кабинет (вход паролем или личная ссылка, 02.01): на уроке и в тесте оно узнаётся само
export async function knowDevice(st, device) {
  const dev = cut(device);
  if (!dev || Number(st.archived)) return;
  await bindDevice(st.id, st.group_id, dev);
  // до входа был на уроке гостем с этого телефона: это время его (27.12). Гостем здесь назвался кто-то другой (общий компьютер): время не его
  const was = await (await getDb()).all('SELECT name FROM lesson_guests WHERE device = ? AND group_id = ? AND student_id IS NULL', [dev, st.group_id]);
  if (!was.length) return;
  const { students } = await groupOf(st.group_id), his = was.filter((x) => isHim(students, st, /[A-Za-z]/.test(x.name) ? toRussian(x.name) : x.name));
  if (his.length) await (await import('./attendance.js')).guestsToStudent(st.group_id, st.id, his.length === was.length ? dev : '');
}

// Где ученик сейчас: нужен код / заблокирован / ждёт группу / готов (k — ключ кабинета, тот же, что у личной ссылки).
// Перед ответом — свежие события CRM (не чаще раза в минуту на весь сайт)
export async function state(a, { device } = {}) {
  let r = await need(a);
  // после sync перечитать: группа из CRM могла только что посадить ученика (seatAll), иначе первый вход покажет «ждёт группу»
  if (r.crm_code) { await crmEvents.sync().catch((e) => console.error('CRM sync', e.message)); r = await need(a); }
  const crm = r.crm_code ? await crmEvents.codeState(r.crm_code) : null;
  // newPassword: вошёл с 0000 — кабинет просит свой пароль (одноклассники знают номер и 0000), а урок отмечает сразу, не задерживая класс
  const base = { name: r.name, login: r.email, code: r.crm_code || null, newPassword: !!Number(r.pass_default) };
  if (r.verify_token) return { ...base, step: 'verify' }; // 22.12: сначала подтвердить почту (только когда письма включены)
  if (!r.crm_code) return { ...base, step: 'code' };
  // в CRM только имя без фамилии (ТЗ: name — «отображаемое имя»): группе и журналу нужны фамилия и имя — один раз спросить
  if (!r.student_id && !parseName(r.name)) return { ...base, step: 'name', crmName: crm?.name || '' };
  if (crm?.blocked) return { ...base, step: 'blocked', reason: crmEvents.REASON_TEXT[crm.reason] || 'доступ приостановлен' };
  const st = r.student_id ? await (await getDb()).get('SELECT id, group_id, archived, left_reason, mode_set, last_name FROM students WHERE id = ?', [r.student_id]) : null;
  // left (27.12): заморожен или ушёл, а не новичок. k (02.01): кабинет с его прогрессом открыт и по паролю, как по личной ссылке
  if (!st || st.archived) return { ...base, step: 'group', ...(st ? { left: st.left_reason === 'freeze' ? 'freeze' : 'left', k: (await reportLink(st.id)).token } : {}) };
  await knowDevice(st, device);
  // chooseMode (24.12): формат обучения ещё никто не указал — кабинет один раз спрашивает; урок от этого не ждёт
  return { ...base, step: 'ready', k: (await reportLink(st.id)).token, who: draftKey(st.id), chooseMode: !Number(st.mode_set),
    needName: !st.last_name }; // 25.12: в CRM одно имя, ученик уже в группе — кабинет один раз спросит фамилию; урок от этого не ждёт
}

// Формат обучения выбирает сам ученик, один раз (24.12, Кирилл: «Пусть это указывает ученик, а менеджер имеет возможность менять формат»).
// Указанный формат меняет только менеджер: иначе ученик переключал бы себя в «онлайн» перед каждым прогулом
export async function setMode(a, { mode } = {}) {
  const r = await need(a);
  if (!r.student_id) throw new HttpError(409, 'Сначала менеджер поставит вас в группу');
  if (!Object.hasOwn(MODES, mode)) throw new HttpError(400, 'Выберите формат', { field: 'mode' });
  const db = await getDb();
  const st = await db.get('SELECT mode_set FROM students WHERE id = ?', [r.student_id]);
  if (Number(st?.mode_set)) throw new HttpError(403, 'Формат уже указан. Поменять его может менеджер.');
  await updateStudent(r.student_id, { mode });
  return { ok: true, mode };
}

// Активация кодом CRM. oldCode (6 цифр) — у нынешнего ученика: прогресс из старой записи переходит в аккаунт
// io — поддельное соединение с CRM для тестов
export async function activate(a, { code, oldCode, lastName, device, name } = {}, ip, now = Date.now(), io = {}) {
  const r = await need(a);
  const c = String(code || '').trim();
  const keys = [[`acc:code:${r.id}`, TRIES.code], [`acc:codeip:${ip || 'x'}`, TRIES.IP]];
  for (const [k, max] of keys) if (await exhausted(k, max, TRIES.WINDOW, now)) throw new HttpError(429, 'Слишком много неверных попыток. Подождите 15 минут или напишите менеджеру.');
  const miss = async (text, field = 'code') => { for (const [k, max] of keys) await limit(k, max, TRIES.WINDOW, now); throw new HttpError(400, text, { field }); };
  const db = await getDb();
  if (!r.crm_code) {
    if (!crmEvents.validCode(c)) return miss('Код из CRM: 6 латинских букв и цифр. Большие и маленькие буквы различаются.');
    const synced = await crmEvents.sync(io).catch((e) => console.error('CRM sync', e.message));
    // код выдали только что, а CRM забирали меньше минуты назад: забрать ещё раз, а не считать попыткой подбора (24.12).
    // Лишний поход в CRM — только у неверного кода, а их держат счётчики выше
    if (synced?.skipped && !(await crmEvents.codeState(c))) await crmEvents.sync({ ...io, force: true }).catch((e) => console.error('CRM sync', e.message));
    if (!(await crmEvents.codeState(c))) return miss('Такого кода нет. Проверьте большие и маленькие буквы; если код выдали только что, попробуйте через минуту.');
    const other = await db.get('SELECT id FROM student_accounts WHERE crm_code = ?', [c]);
    if (other && other.id !== r.id) return miss('Этот код уже активирован другим аккаунтом. Напишите менеджеру.');
    await db.run('UPDATE student_accounts SET crm_code = ? WHERE id = ?', [c, r.id]);
    // имя из CRM, если при регистрации его не дали (с 22.12 не спрашиваем); без фамилии — шаг 'name' в state
    if (!parseName(r.name)) await db.run('UPDATE student_accounts SET name = ? WHERE id = ?', [String((await crmEvents.codeState(c)).name || '').trim().slice(0, 80), r.id]);
    // менеджер уже поставил этот код в группу (placeCode): аккаунт — сразу этот ученик, без «Ждут группу»
    const pre = await db.get(`SELECT s.id FROM crm_codes c JOIN students s ON s.id = c.student_id
      WHERE c.code = ? AND NOT EXISTS (SELECT 1 FROM student_accounts a WHERE a.student_id = s.id)`, [c]);
    if (pre && !r.student_id) {
      await db.run('UPDATE student_accounts SET student_id = ?, name = (SELECT full_name FROM students WHERE id = ?) WHERE id = ?', [pre.id, pre.id, r.id]);
      r.student_id = pre.id;
    }
  } else if (name !== undefined && !r.student_id) {
    const p = parseName(String(name).replace(/\s+/g, ' ').trim().slice(0, 80));
    if (!p) throw new HttpError(400, 'Напишите фамилию и имя: например, Иванова Асель', { field: 'name' });
    await db.run('UPDATE student_accounts SET name = ? WHERE id = ?', [fullOf(p), r.id]);
  }
  // ученик уже в группе под одним именем из CRM (25.12): фамилию дописывает сам, один раз; есть фамилия — меняет только менеджер
  if (name !== undefined && r.crm_code && r.student_id) {
    const st = await db.get('SELECT last_name FROM students WHERE id = ?', [r.student_id]);
    if (st && !st.last_name) {
      const p = parseName(String(name).replace(/\s+/g, ' ').trim().slice(0, 80));
      if (!p) throw new HttpError(400, 'Напишите фамилию и имя: например, Иванова Асель', { field: 'name' });
      await crmGroups.setName(r.student_id, p, now);
      await db.run('UPDATE student_accounts SET name = ? WHERE id = ?', [fullOf(p), r.id]);
    }
  }
  // старый код ученика — через обычный вход по коду (его счётчики подбора); прогресс — это запись students
  if (!r.student_id && String(oldCode || '').replace(/\D/g, '').length === 6) {
    let k;
    try { ({ k } = await enter.byCode({ lastName, code: oldCode, device }, ip, now)); } catch (e) { throw Object.assign(e, { field: e.field === 'code' ? 'oldCode' : e.field }); }
    const st = await db.get('SELECT id FROM students WHERE report_token = ?', [k]);
    const taken = await db.get('SELECT id FROM student_accounts WHERE student_id = ? AND id <> ?', [st.id, r.id]);
    if (taken) throw new HttpError(409, 'Этот ученик уже перенесён в другой аккаунт. Напишите менеджеру.', { field: 'oldCode' });
    await db.run('UPDATE student_accounts SET student_id = ?, name = (SELECT full_name FROM students WHERE id = ?) WHERE id = ?', [st.id, st.id, r.id]);
  }
  await clear(keys[0][0]);
  await copyPhone(db, r.id);
  return state(a, { device });
}

// Блокировка по личной ссылке ученика (весь /api/me): null — можно; иначе текст причины
export async function blockedByStudentToken(k) {
  const r = await (await getDb()).get(`SELECT c.blocked, c.reason FROM students s LEFT JOIN student_accounts a ON a.student_id = s.id
    JOIN crm_codes c ON c.code = a.crm_code OR (a.crm_code IS NULL AND c.student_id = s.id) WHERE s.report_token = ?`, [String(k || '')]);
  return r?.blocked ? (crmEvents.REASON_TEXT[r.reason] || 'доступ приостановлен') : null;
}

// ───────── Менеджер ─────────
// Активированные, но без группы: менеджер ставит в группу (курс выбирает платформа, не CRM). Замороженные и ушедшие не ждут группу: их
// возвращают в карточке ученика (27.12: они стояли здесь, и «Поставить в группу» заводила вторую, пустую запись)
export async function waiting() {
  const rows = await (await getDb()).all(`SELECT a.id, a.name, a.email, a.crm_code, a.created_at, c.stage, c.blocked, c.name AS crm_name
    FROM student_accounts a LEFT JOIN crm_codes c ON c.code = a.crm_code
    LEFT JOIN students s ON s.id = a.student_id
    WHERE a.crm_code IS NOT NULL AND s.id IS NULL ORDER BY a.created_at`);
  // needsName: в CRM только имя, а ученик ещё не дописал фамилию — менеджер впишет её при постановке в группу (docs/UX.md)
  return rows.map((r) => ({ id: r.id, name: r.name, login: r.email, code: r.crm_code, crmName: r.crm_name, stage: r.stage, blocked: !!r.blocked, needsName: !parseName(r.name), at: Number(r.created_at) }));
}

// 23.12 (Кирилл: «у менеджеров что бы ученики именно с crm были с кодами и отдельно без кодов»): все ученики из CRM с кодом и логином,
// если код уже активирован; отдельно — зарегистрировались, а кода ещё нет (пишут менеджеру в WhatsApp). Телефон — только цифры, для wa.me
export async function codes() {
  const db = await getDb();
  // группа: ученик аккаунта или запись, которую менеджер поставил по коду до регистрации (24.12). Убран из группы — left: причина
  // (freeze — заморозил обучение; остальное — прекратил), 24.12, Кирилл: «либо в группе… Либо замораживают обучение… либо прекращают»
  const crm = await db.all(`SELECT c.code, c.name, c.phone, c.stage, c.blocked, c.reason, a.email, s.id AS student_id, s.archived AS gone, s.left_reason, g.id AS group_id, g.title AS group_title, g.archived AS group_gone,
      (SELECT q.id FROM crm_members m JOIN study_groups q ON q.crm_id = m.group_crm WHERE m.code = c.code AND q.archived = 0) AS want_id, (SELECT q.title FROM crm_members m JOIN study_groups q ON q.crm_id = m.group_crm WHERE m.code = c.code AND q.archived = 0) AS want_title
    FROM crm_codes c LEFT JOIN student_accounts a ON a.crm_code = c.code
    LEFT JOIN students s ON s.id = COALESCE(a.student_id, c.student_id)
    LEFT JOIN study_groups g ON g.id = s.group_id ORDER BY c.name, c.code`);
  const inGroup = (r) => r.group_id && !Number(r.gone) && !Number(r.group_gone);
  const noCode = await db.all('SELECT id, email, created_at FROM student_accounts WHERE crm_code IS NULL ORDER BY created_at');
  return {
    crm: crm.map((r) => ({ code: r.code, name: r.name || '', phone: phoneDigits(r.phone) || String(r.phone || '').replace(/\D/g, '') || null, stage: r.stage, blocked: !!r.blocked, reason: r.blocked && r.reason ? crmEvents.REASON_TEXT[r.reason] || null : null, login: r.email || null,
      studentId: r.student_id || null, groupId: inGroup(r) ? r.group_id : null, group: inGroup(r) ? r.group_title : null, left: Number(r.gone) ? r.left_reason || 'other' : null,
      want: !inGroup(r) && r.want_id ? { id: r.want_id, title: r.want_title } : null })),
    noCode: noCode.map((r) => ({ id: r.id, login: r.email, at: Number(r.created_at) })),
  };
}

// Телефон из CRM — ученику, если своего нет: по нему кнопки WhatsApp у учителя, саппорта и менеджера (24.12).
// Чей телефон: 24.12, Кирилл: «Ученика» — это телефон самого ученика (кнопка «Ученику»), не родителя
async function copyPhone(db, accountId) {
  const r = await db.get(`SELECT a.student_id, s.group_id, c.phone FROM student_accounts a JOIN crm_codes c ON c.code = a.crm_code
    JOIN students s ON s.id = a.student_id WHERE a.id = ? AND c.phone IS NOT NULL AND (s.phone IS NULL OR s.phone = '')`, [accountId]);
  if (!r) return;
  await db.run('UPDATE students SET phone = ? WHERE id = ?', [String(r.phone).slice(0, 40), r.student_id]);
  forgetGroup(r.group_id);
}

// «Иванов Пётр» и «Пётр Иванов» — один человек: CRM пишет имя первым, менеджер в списке группы — фамилию (24.12): crm-groups.js samePerson

// Список группы узнаёт ученика по двум первым словам: «Нурбек уулу Азамат» получил бы запись и вход «Нурбек уулу Эмира» (25.12)
async function otherPerson(db, groupId, full) {
  const x = await db.get('SELECT full_name FROM students WHERE group_id = ? AND name_key = ?', [String(groupId), nameKey(full)]);
  if (x && parseName(full) && !crmGroups.samePerson(x.full_name, full)) throw new HttpError(409, `В группе есть «${x.full_name}», это другой человек. Впишите имя первым: «${[full.split(' ').at(-1), ...full.split(' ').slice(0, -1)].join(' ')}»`, { field: 'name' });
}

// был убран из группы — вернуть, со строкой в истории (27.12: раньше возврата в истории не было, а причина ухода оставалась)
// ушёл или заморожен и ставят в другую группу: вторая запись оставила бы прогресс в прежней (27.12). Возврат и перевод в карточке ученика
async function stayedIn(db, studentId, groupId) {
  const s = studentId && await db.get('SELECT s.full_name, s.left_reason, g.title FROM students s JOIN study_groups g ON g.id = s.group_id WHERE s.id = ? AND s.archived = 1 AND s.group_id <> ?', [studentId, String(groupId)]);
  if (s) throw new HttpError(409, `«${s.full_name}» уже учился в группе «${s.title}», там его прогресс. Откройте карточку ученика: «${s.left_reason === 'freeze' ? 'Разморозить' : 'Вернуть в группу'}», потом «Перевести в группу»`);
}
const comeBack = async (db, id) => { if (Number((await db.get('SELECT archived FROM students WHERE id = ?', [id]))?.archived)) await updateStudent(id, { archived: false }, Date.now(), { by: CRM, backReason: 'crm' }); };

// name — фамилия и имя, которые вписал менеджер (в CRM было только имя); тестовая группа преподавателя — не для учеников
export async function placeInGroup(accountId, groupId, addStudent, name, { single = false } = {}) {
  const db = await getDb();
  const r = await db.get('SELECT id, name, crm_code, student_id FROM student_accounts WHERE id = ?', [String(accountId)]);
  if (!r) throw new HttpError(404, 'Аккаунт не найден');
  if (!r.crm_code) throw new HttpError(409, 'Аккаунт ещё не активирован кодом из CRM');
  await stayedIn(db, r.student_id, groupId);
  if (!(await db.get('SELECT 1 AS x FROM study_groups WHERE id = ? AND archived = 0 AND (is_test IS NULL OR is_test = 0)', [String(groupId)]))) throw new HttpError(404, 'Группа не найдена');
  if (name !== undefined && name !== null && String(name).trim()) {
    const p = parseName(String(name).replace(/\s+/g, ' ').trim().slice(0, 80));
    if (!p) throw new HttpError(400, 'Впишите фамилию и имя: например, Асанов Айбек', { field: 'name' });
    r.name = fullOf(p);
    await db.run('UPDATE student_accounts SET name = ? WHERE id = ?', [r.name, r.id]);
  }
  if (!parseName(r.name) && !single) throw new HttpError(400, `У «${r.name || r.email}» нет фамилии: впишите фамилию и имя`, { field: 'name' });
  // тёзка из CRM уже стоит в группе, но ещё не входил: раньше второй получал его запись, а первый оставался без группы (27.12)
  const twins = await db.all('SELECT s.full_name FROM students s WHERE s.group_id = ? AND EXISTS (SELECT 1 FROM crm_codes k WHERE k.student_id = s.id AND k.code <> ?) AND NOT EXISTS (SELECT 1 FROM student_accounts a WHERE a.student_id = s.id)', [String(groupId), r.crm_code]);
  if (parseName(r.name) && twins.some((s) => crmGroups.samePerson(s.full_name, r.name))) throw new HttpError(409, `В этой группе уже есть «${r.name}» с другим кодом. Если это тёзка, допишите отчество в аккаунте`, { field: 'name' });
  // уже в списке группы (менеджер вписал заранее, порядок слов любой) и без своего аккаунта — связать с этой записью, второго не заводить
  const same = (await db.all(`SELECT s.id, s.full_name FROM students s LEFT JOIN student_accounts a ON a.student_id = s.id
    WHERE s.group_id = ? AND a.id IS NULL`, [String(groupId)])).filter((s) => crmGroups.samePerson(s.full_name, r.name));
  if (!same.length) await otherPerson(db, groupId, r.name);
  const st = same.length === 1 ? { id: same[0].id, fullName: same[0].full_name } : await addStudent(groupId, r.name);
  if (!st) throw new HttpError(409, 'Не получилось поставить в группу: проверьте ФИО в аккаунте');
  const other = await db.get('SELECT id FROM student_accounts WHERE student_id = ? AND id <> ?', [st.id, r.id]);
  if (other) throw new HttpError(409, `В этой группе уже есть «${st.fullName}» со своим аккаунтом. Если это тот же человек, он уже может войти; если тёзка, допишите отчество в аккаунте`);
  await db.run('UPDATE student_accounts SET student_id = ? WHERE id = ?', [st.id, r.id]);
  if (same.length === 1) await comeBack(db, st.id);
  await copyPhone(db, r.id);
  return { studentId: st.id };
}

// 24.12, Кирилл: «надо учеников из crm распределить по группам в lms. Только ученики из crm могут состоять в группах»:
// менеджер ставит в группу по коду CRM, даже если ученик ещё не зарегистрировался. Запись ученика связывается с кодом
// (crm_codes.student_id); кто потом активирует аккаунт этим кодом, сразу в своей группе (activate). Уже в группе — второй раз не ставим
// single (25.12): в CRM одно имя — поставить под ним (crm-groups.js seat); менеджер вручную по-прежнему вписывает фамилию
export async function placeCode(code, groupId, addStudent, name, { single = false } = {}) {
  const db = await getDb();
  const c = await db.get('SELECT code, name, student_id FROM crm_codes WHERE code = ?', [String(code || '')]);
  if (!c) throw new HttpError(404, 'Такого кода нет в CRM');
  const acc = await db.get('SELECT id, student_id FROM student_accounts WHERE crm_code = ?', [c.code]);
  const now = await db.get(`SELECT g.title FROM students s JOIN study_groups g ON g.id = s.group_id WHERE s.id = ? AND s.archived = 0 AND g.archived = 0`, [acc ? acc.student_id : c.student_id]);
  if (now) throw new HttpError(409, `Уже в группе «${now.title}». Перевести в другую — в карточке ученика`);
  await stayedIn(db, acc ? acc.student_id : c.student_id, groupId);
  if (acc) { // уже зарегистрировался и активировал: как из «Ждут группу»
    const out = await placeInGroup(acc.id, groupId, addStudent, name, { single });
    await db.run('UPDATE crm_codes SET student_id = ? WHERE code = ?', [out.studentId, c.code]);
    return out;
  }
  if (!(await db.get('SELECT 1 AS x FROM study_groups WHERE id = ? AND archived = 0 AND (is_test IS NULL OR is_test = 0)', [String(groupId)]))) throw new HttpError(404, 'Группа не найдена');
  const p = parseName(String((name !== undefined && name !== null && String(name).trim()) ? name : c.name || '').replace(/\s+/g, ' ').trim().slice(0, 80));
  if (!p && !(single && String(c.name || '').trim())) throw new HttpError(400, `В CRM «${c.name || c.code}» без фамилии: впишите фамилию и имя`, { field: 'name' });
  const full = p ? fullOf(p) : String(c.name).trim();
  // тёзка в группе (порядок слов любой) уже со своим аккаунтом или кодом — не склеивать двух людей в одну запись
  // одно имя из CRM не сравниваем: оно никого не определяет, второй «Адилет» получит свою запись (groups.js addSingle)
  const twin = p && (await db.all(`SELECT s.full_name FROM students s WHERE s.group_id = ? AND (EXISTS (SELECT 1 FROM student_accounts a WHERE a.student_id = s.id)
    OR EXISTS (SELECT 1 FROM crm_codes k WHERE k.student_id = s.id AND k.code <> ?))`, [String(groupId), c.code])).some((s) => crmGroups.samePerson(s.full_name, full) || nameKey(s.full_name) === full.toLowerCase());
  if (twin) throw new HttpError(409, `В этой группе уже есть «${full}» с другим кодом. Если это тёзка, впишите фамилию и имя с отчеством`, { field: 'name' });
  // запись без аккаунта и кода под этим именем (старый список группы) — связывается, а не задваивается; порядок слов любой:
  // в списке «Токтогулов Айбек», CRM пишет «Айбек Токтогулов» (25.12). Таких две — не угадываем, заводим новую
  const same = (await db.all('SELECT id, full_name FROM students WHERE group_id = ?', [String(groupId)])).filter((s) => crmGroups.samePerson(s.full_name, full));
  if (!same.length) await otherPerson(db, groupId, full);
  const st = same.length === 1 ? { id: same[0].id } : await addStudent(groupId, full);
  if (!st) throw new HttpError(409, 'Не получилось поставить в группу: проверьте фамилию и имя');
  if (same.length === 1) await comeBack(db, st.id);
  await db.run('UPDATE crm_codes SET student_id = ? WHERE code = ?', [st.id, c.code]);
  const ph = await db.get('SELECT phone FROM crm_codes WHERE code = ?', [c.code]);
  if (ph?.phone) await db.run(`UPDATE students SET phone = ? WHERE id = ? AND (phone IS NULL OR phone = '')`, [String(ph.phone).slice(0, 40), st.id]);
  forgetGroup(groupId);
  return { studentId: st.id };
}

// Аккаунт ученика в карточке менеджера: логин, код CRM, оплата, ссылка сброса пароля
export async function ofStudent(studentId) {
  const r = await (await getDb()).get(`SELECT a.id, a.email, a.crm_code, a.last_login_at, c.stage, c.blocked, c.reason FROM student_accounts a
    LEFT JOIN crm_codes c ON c.code = a.crm_code WHERE a.student_id = ?`, [String(studentId)]);
  return r ? { id: r.id, login: r.email, code: r.crm_code, stage: r.stage || null, blocked: !!r.blocked, reason: r.reason ? crmEvents.REASON_TEXT[r.reason] : null, lastLogin: r.last_login_at ? Number(r.last_login_at) : null } : null;
}

export async function resetLink(accountId, now = Date.now()) {
  const db = await getDb();
  const t = newToken();
  const r = await db.run('UPDATE student_accounts SET reset_token = ?, reset_until = ? WHERE id = ?', [t, now + RESET_MS, String(accountId)]);
  if (!r.changes) throw new HttpError(404, 'Аккаунт не найден');
  return { path: `/me/?reset=${t}` };
}

// новый пароль закрывает и кабинет (27.12): новый ключ личной ссылки, устройства забыты. Иначе тот, кто раньше вошёл по чужому номеру и 0000,
// открывал кабинет старым ключом и своим телефоном. Это устройство узнается снова: страница сразу спрашивает state
async function closeCabinet(accountId) {
  const r = await (await getDb()).get('SELECT student_id FROM student_accounts WHERE id = ?', [accountId]);
  if (r?.student_id) await reportLink(r.student_id, { renew: true });
}

// свой пароль вместо 0000 (newPassword в state). Только пока пароль 0000: иначе чужой ключ устройства менял бы пароль без старого.
// Новый ключ устройства закрывает входы, сделанные с 0000 до этого (кто-то мог войти по чужому номеру)
export async function setPassword(a, { password } = {}) {
  const r = await need(a);
  if (!Number(r.pass_default)) throw new HttpError(403, 'Пароль уже задан. Новый пароль даёт менеджер ссылкой.');
  const p = newPassword(password), token = newToken();
  const ch = await (await getDb()).run('UPDATE student_accounts SET pass_hash = ?, token = ?, pass_default = 0 WHERE id = ? AND pass_default = 1', [await hash(p), token, r.id]);
  if (!ch.changes) throw new HttpError(403, 'Пароль уже задан. Новый пароль даёт менеджер ссылкой.'); // второй запрос в ту же секунду: его ключ не сохранён (27.12)
  await closeCabinet(r.id);
  return { a: token };
}

export async function resetPassword({ reset, password } = {}, now = Date.now()) {
  const db = await getDb(), t = typeof reset === 'string' && reset.length >= 20 ? reset : '';
  // сначала ссылка, потом пароль: страница спрашивает без пароля, жива ли ссылка (400), до того как ученик его придумает (02.01)
  const r = t ? await db.get('SELECT id, email, reset_until FROM student_accounts WHERE reset_token = ?', [t]) : null;
  const parent = !r && t ? await parents.reset(t, password, now) : null;
  if (parent) return parent;
  if (!r || Number(r.reset_until) < now) throw new HttpError(410, 'Ссылка больше не действует');
  const p = newPassword(password);
  // новый пароль закрывает входы на всех устройствах: ключ устройства меняется
  const token = newToken();
  await db.run('UPDATE student_accounts SET pass_hash = ?, token = ?, reset_token = NULL, reset_until = NULL, verify_token = NULL, pass_default = 0, last_login_at = ? WHERE id = ?', [await hash(p), token, now, r.id]);
  await clear(loginKey(r.email)); // попытки со старым паролем не держат вход закрытым для нового (02.01)
  await closeCabinet(r.id);
  return { a: token };
}
