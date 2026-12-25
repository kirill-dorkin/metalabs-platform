// Вход ученика в кабинет без личной ссылки (24.11, docs/UX.md §5ю, docs/SCENARIOS.md «Вход ученика в кабинет»):
//  1) устройство, с которого ученик уже вводил код на уроке (student_devices), узнаётся само;
//  2) на новом устройстве — фамилия и код ученика, тот же, что на уроке.
// Оба пути отдают ключ личной ссылки (students.report_token): страница /me/ запоминает его так же, как после перехода по ссылке.
// Код короткий (6 цифр) и уникален только внутри группы, поэтому одного кода мало: нужна фамилия, а подбор ограничен в четырёх местах.
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { limit, exhausted, clear } from '../limits.js';
import { cleanName } from './lesson.js';
import { bindDevice, callName } from './groups.js';
import { reportLink } from './summary.js';

// Неверных попыток: по фамилии, с устройства и с адреса — за 15 минут; по всей школе — за час (подбор с многих адресов упирается в общий счёт).
// С одного адреса может входить целый класс за Wi-Fi школы, поэтому у адреса запас больше, чем у фамилии
export const TRIES = { name: 5, device: 8, ip: 30, all: 60 };
export const WINDOW = 15 * 60_000, ALL_WINDOW = 3600_000;

const norm = (s) => cleanName(s).toLowerCase().replace(/ё/g, 'е');
const cut = (device) => String(device || '').trim().slice(0, 80);
const out = async (s) => ({ name: s.full_name, firstName: callName(s.full_name), k: (await reportLink(s.id)).token });

// Знакомое устройство → ученики, которые вводили на нём свой код (обычно один; брат и сестра на одном телефоне — оба)
export async function known(device) {
  const dev = cut(device);
  if (!dev) return [];
  const rows = await (await getDb()).all(`SELECT s.id, s.full_name, s.first_name, g.title FROM student_devices d
    JOIN students s ON s.id = d.student_id JOIN study_groups g ON g.id = s.group_id
    WHERE d.device = ? AND s.archived = 0 ORDER BY d.last_seen DESC`, [dev]);
  return Promise.all(rows.map(async (s) => ({ ...(await out(s)), group: s.title })));
}

// Код ученика (и фамилия, если код совпал у двоих) → ключ кабинета. Устройство запоминается за учеником, как после кода на уроке: там код больше не спросят
export async function byCode({ lastName, code, device } = {}, ip, now = Date.now()) {
  const name = norm(lastName), pin = String(code ?? '').replace(/\D/g, ''), dev = cut(device);
  // опечатки в форме — не попытки входа: счётчики подбора не растут
  if (pin.length !== 6) throw new HttpError(400, 'В коде 6 цифр', { field: 'code' });
  // Общий экран входа (docs/UX.md §5я): хватает одного кода. Фамилия нужна, только когда код совпал у двух учеников
  // (коды уникальны внутри группы, а не школы): тогда счёт по фамилии — по первому слову, «Асанова А» и «Асанова Б» — одна фамилия
  const kName = name && 'enter:name:' + name.split(' ')[0], kDev = dev && 'enter:dev:' + dev;
  const wait = [kName && [kName, TRIES.name, WINDOW], kDev && [kDev, TRIES.device, WINDOW], [`enter:ip:${ip || 'x'}`, TRIES.ip, WINDOW]].filter(Boolean);
  for (const [k, max, win] of wait) if (await exhausted(k, max, win, now)) throw new HttpError(429, 'Слишком много неверных попыток. Подождите 15 минут или откройте личную ссылку: её пришлёт преподаватель.');
  if (await exhausted('enter:all', TRIES.all, ALL_WINDOW, now)) throw new HttpError(429, 'Вход по коду временно закрыт. Откройте личную ссылку от преподавателя или попробуйте через час.');
  const rows = await (await getDb()).all('SELECT id, group_id, last_name, first_name, full_name FROM students WHERE pin = ? AND archived = 0', [pin]);
  const count = async () => { for (const [k, max, win] of [...wait, ['enter:all', TRIES.all, ALL_WINDOW]]) await limit(k, max, win, now); };
  // «код совпал у двоих» тоже считается попыткой: иначе этим ответом можно без счёта искать действующие коды
  if (!name && rows.length > 1) { await count(); throw new HttpError(409, 'Такой код есть у двух учеников. Напишите свою фамилию.', { field: 'lastName' }); }
  // фамилию можно написать вместе с именем: «Беков Тимур»
  const st = name ? rows.find((s) => { const l = norm(s.last_name); return name === l || name.startsWith(l + ' '); }) : rows[0];
  if (!st) {
    await count();
    // один отказ на всё: по ответу не понять, есть ли такая фамилия и чей это код
    throw new HttpError(401, name ? 'Фамилия или код не подошли. Проверьте, нет ли опечатки.' : 'Код не подошёл. Проверьте, нет ли опечатки.', { field: 'code' });
  }
  if (kName) await clear(kName);
  if (kDev) { await clear(kDev); await bindDevice(st.id, st.group_id, dev, now); }
  return out(st);
}
