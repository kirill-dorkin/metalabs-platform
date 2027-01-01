// Правила проверки, общие для браузера и сервера (сервер импортирует этот же файл).

const LETTERS = 'A-Za-zА-Яа-яЁёӨөҮүҢңІіЇїЄєҒғҚқҺһ';
const VOWELS = /[аеёиоуыэюяөүіїєaeiouy]/i;
const CYR = /[А-Яа-яЁёӨөҮүҢңІіЇїЄєҒғҚқҺһ]/;
const LAT = /[A-Za-z]/;
export const RUS_ONLY = 'Пишите по-русски — русскими буквами, как в паспорте.';

// Что можно вводить в поле ФИО: буквы, дефис, пробел, апостроф
export const NAME_ALLOWED = new RegExp(`[^${LETTERS}\\- ']`, 'g');

export function cleanNameInput(value) {
  return String(value || '')
    .replace(NAME_ALLOWED, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/-{2,}/g, '-')
    .replace(/^[\s'-]+/, '')
    .slice(0, 40);
}

export function capitalizeName(value) {
  return String(value || '').toLowerCase().replace(/(^|[\s-])(\S)/g, (m, a, b) => a + b.toUpperCase());
}

// Проверка одной части ФИО. Возвращает текст ошибки или ''.
export function nameError(value, { label, required = true } = {}) {
  const v = String(value || '').trim();
  if (!v) return required ? `Введите ${label}.` : '';
  if (/\d/.test(v)) return 'Только буквы, без цифр.';
  if (new RegExp(`[^${LETTERS}\\- ']`).test(v)) return 'Только буквы, дефис или апостроф.';
  const letters = v.replace(/[\s'-]/g, '');
  if (letters.length < 2) return 'Слишком коротко — минимум 2 буквы.';
  if (v.length > 40) return 'Слишком длинно — максимум 40 символов.';
  if (CYR.test(v) && LAT.test(v)) return 'Смешаны русские и латинские буквы — проверьте раскладку.';
  if (LAT.test(v)) return RUS_ONLY; // 16.11, Кирилл: «только на русском» — одни пишут по-английски, другие по-русски
  if (!VOWELS.test(v)) return 'Похоже на опечатку — проверьте, как написано в паспорте.';
  if (/(.)\1\1/i.test(letters)) return 'Похоже на опечатку — три одинаковые буквы подряд.';
  if (/^[-']|[-']$/.test(v)) return 'Дефис или апостроф не может стоять в начале или в конце.';
  return '';
}

// Строка списка группы: «Фамилия Имя [Отчество]»
export function rosterLineError(line) {
  const parts = String(line || '').replace(/^\s*\d+[.)]\s*/, '').trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return 'нужны минимум фамилия и имя';
  if (parts.length > 4) return 'слишком много слов';
  for (const p of parts) {
    const err = nameError(p, { label: 'имя' });
    if (err) return `«${p}»: ${err.charAt(0).toLowerCase()}${err.slice(1).replace(/\.$/, '')}`;
  }
  return '';
}

export function rosterErrors(text) {
  return String(text || '').split(/\r?\n/)
    .map((line, i) => ({ line: line.trim(), n: i + 1 }))
    .filter((x) => x.line)
    .map((x) => ({ ...x, error: rosterLineError(x.line) }))
    .filter((x) => x.error);
}

export function titleError(v) {
  const t = String(v || '').trim();
  if (t.length < 3) return 'Название — минимум 3 символа, например «FS-16 · 18 урок».';
  if (t.length > 120) return 'Название — максимум 120 символов.';
  return '';
}

export function durationError(v) {
  const s = String(v ?? '').trim();
  if (!/^\d+$/.test(s)) return 'Укажите целое число минут.';
  const n = Number(s);
  if (n < 10 || n > 240) return 'От 10 до 240 минут.';
  return '';
}

export function pointsError(v, max) {
  const s = String(v ?? '').trim().replace(',', '.');
  if (s === '') return '';
  if (!/^\d+(\.\d+)?$/.test(s)) return 'Баллы — число, например 7 или 7.5.';
  const n = Number(s);
  if (n < 0 || n > max) return `От 0 до ${max}.`;
  return '';
}

// ───────── Анкета ученика (рассылка по WhatsApp): телефон, дата рождения, вся анкета.
// Ошибка (errors) — отправить нельзя; предупреждение (warnings) — можно, если ученик подтвердил («Да, всё верно»).

// Номер WhatsApp → только цифры с кодом страны (как в wa.me) или ошибка.
// Местные записи: 0555 12 34 56 и 555 123 456 — Кыргызстан; 8 9xx … — Россия.
// номер, скопированный из WhatsApp или контактов: невидимые знаки направления текста и неразрывный дефис (27.12)
const plain = (raw) => String(raw ?? '').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-').trim();
// Запись номера → цифры с кодом страны, без проверок: с «+» или 00 — как есть, местные — Кыргызстан или Россия
function toDigits(s) {
  let d = s.replace(/\D/g, '');
  if (s.startsWith('00')) d = d.slice(2);
  else if (!s.startsWith('+') || d[0] === '0' || /^8[79]\d{9}$/.test(d)) { // «+0555…» и «+8 700…»: плюс поставили к местной записи, таких кодов стран нет
    if (d.length === 10 && d[0] === '0') d = '996' + d.slice(1); // 0555 123 456
    else if (d.length === 9) d = '996' + d; // 555 123 456
    else if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); // 8 9xx … (Россия, Казахстан)
  }
  return d.startsWith('9960') ? '996' + d.slice(4) : d; // +996 0555 …
}
// Номер для входа и сравнения (логин ученика и родителя, номер из CRM): полный номер цифрами или null, если это не номер.
// 26.12, Кирилл: «Есть ученики, которые учиться из-за рубежа или просто номер использовали иностранный»
export function phoneDigits(raw) {
  const s = plain(raw);
  if (!/^[\d\s()+\-.]+$/.test(s)) return null;
  const d = toDigits(s);
  return d.length >= 9 && d.length <= 15 ? d : null;
}
// Один ли номер: совпали полностью или у одной записи нет кода страны (9161234567 и 79161234567).
// Последние 9 цифр при разных кодах стран (996555123450 и 79555123450) — разные номера
export const samePhone = (a, b) => !!a && !!b && (a === b || (a.length !== b.length && (a.endsWith(b) || b.endsWith(a))));

export function normalizePhone(raw) {
  const s = plain(raw);
  if (!s) return { error: 'Введите номер WhatsApp.' };
  if (/[^\d\s()+\-.]/.test(s)) return { error: 'В номере только цифры, пробелы и «+».' };
  const d = toDigits(s);
  if (d.startsWith('996')) {
    if (d.length !== 12) return { error: 'Кыргызский номер: +996 и ещё 9 цифр, например +996 555 123 456.' };
    if (!/^996[2-9]/.test(d)) return { error: 'Такого кыргызского номера нет — проверьте цифры после +996.' };
  } else if (d.startsWith('7')) {
    if (d.length !== 11) return { error: 'Номер России или Казахстана: +7 и ещё 10 цифр.' };
  } else if (d.length < 8 || d.length > 15 || d[0] === '0') {
    return { error: 'Номер неполный или с лишней цифрой. Пример: 0700 123 456, иностранный с кодом страны.' };
  }
  // 555 000 000, 555 555 555, 123 456 789 — не настоящие (а «…123 456» в конце бывает и у настоящих)
  const sub = d.slice(-9);
  if (/(\d)\1{5}$/.test(d) || ['123456789', '987654321', '012345678'].includes(sub)) return { error: 'Похоже, это не настоящий номер — проверьте цифры.' };
  return { digits: d };
}
// +996 555 123 456 — для показа
export function formatPhone(digits) {
  const d = String(digits || '').replace(/\D/g, ''); // «+996…» с плюсом давало «++996»
  if (d.startsWith('996') && d.length === 12) return `+996 ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}`;
  if (d.startsWith('7') && d.length === 11) return `+7 ${d.slice(1, 4)} ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9)}`;
  return d ? '+' + d : '';
}

// «05.03.2009» (также 5.3.2009, 05/03/2009, 2009-03-05) → { iso: '2009-03-05', age } или ошибка
export function parseBirth(raw, now = new Date()) {
  const s = String(raw ?? '').trim();
  if (!s) return { error: 'Введите дату рождения.' };
  let m = s.match(/^(\d{1,2})[./\-\s](\d{1,2})[./\-\s](\d{4})$/), d, mo, y;
  if (m) [, d, mo, y] = m.map(Number);
  else if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/))) [, y, mo, d] = m.map(Number);
  else return { error: 'Дата — день.месяц.год, например 05.03.2009.' };
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (mo < 1 || mo > 12 || dt.getUTCDate() !== d) return { error: 'Такой даты нет — проверьте день и месяц.' };
  const today = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  let age = today.y - y - (today.m < mo || (today.m === mo && today.d < d) ? 1 : 0);
  if (age < 0) return { error: 'Дата рождения в будущем — проверьте год.' };
  if (age < 7 || age > 90) return { error: 'Проверьте год рождения.' };
  return { iso: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, age };
}

const sameName = (a, b) => String(a || '').toLowerCase().replace(/ё/g, 'е').trim() === String(b || '').toLowerCase().replace(/ё/g, 'е').trim() && !!String(a || '').trim();
// окончания фамилий (русские, кыргызские, казахские) и «уулу», «кызы»
const SURNAME = /(ов|ова|ев|ева|ёв|ёва|ский|ская|цкий|цкая|енко|бекова?|баева?)$/i; // не «-ин(а)»: Алина, Медина, Карина — имена
const looksSurname = (s) => SURNAME.test(String(s || '').trim().split(/\s+/)[0]) || /\s(уулу|кызы|улы)$/i.test(String(s || '').trim());
const JUNK = new Set(['фамилия', 'имя', 'отчество', 'нет', 'test', 'тест', 'ученик', 'студент', 'мама', 'папа', 'родитель', 'аноним', 'неизвестно']);
// латинские буквы-двойники в русском слове (A, o, e, c, p, x …) → русские: частая ошибка раскладки
const TWINS = { A: 'А', a: 'а', B: 'В', C: 'С', c: 'с', E: 'Е', e: 'е', H: 'Н', K: 'К', k: 'к', M: 'М', O: 'О', o: 'о', P: 'Р', p: 'р', T: 'Т', X: 'Х', x: 'х', y: 'у' };
export function fixTwins(v) {
  const s = String(v || '');
  if (!CYR.test(s) || !LAT.test(s)) return s;
  const fixed = s.replace(/[A-Za-z]/g, (ch) => TWINS[ch] || ch);
  return LAT.test(fixed) ? s : fixed;
}
// «курманбек уулу» → «Курманбек уулу»: уулу, кызы, улы — со строчной
const cleanPart = (v) => capitalizeName(fixTwins(String(v ?? '').replace(/\s+/g, ' ').trim())).replace(/(\s)(Уулу|Кызы|Улы|Кизи)(?=\s|$)/g, (m, sp, w) => sp + w.toLowerCase());

// Вся анкета. input: { lastName, firstName, middleName, mode, birth, phone, noPhone, parentName, parentPhone, consent }
// hint — имя из контактов преподавателя (как ученик записан в приглашении)
export function checkEnroll(input = {}, { hint = '', now = new Date() } = {}) {
  const errors = {}, warnings = {};
  const v = {
    lastName: cleanPart(input.lastName), firstName: cleanPart(input.firstName), middleName: cleanPart(input.middleName),
    mode: ['class', 'online', 'hybrid'].includes(input.mode) ? input.mode : '',
  };
  const part = (k, label, required = true) => {
    const e = nameError(v[k], { label, required });
    if (e) errors[k] = e;
    else if (v[k] && JUNK.has(v[k].toLowerCase())) errors[k] = `Впишите настоящ${k === 'lastName' ? 'ую фамилию' : k === 'firstName' ? 'ее имя' : 'ее отчество'}.`;
  };
  // отчество — обязательно (решение преподавателя 15.11); фамилия вида «Курманбек уулу» / «Талайбек кызы» уже содержит отчество
  const patroInLast = /\s(уулу|кызы|улы|кызы)$/i.test(v.lastName);
  part('lastName', 'фамилию'); part('firstName', 'имя'); part('middleName', 'отчество — как в паспорте', !patroInLast);
  if (!errors.firstName && /\s/.test(v.firstName) && v.firstName.split(' ').length > 2) errors.firstName = 'Имя — одно-два слова. Фамилию впишите в своё поле.';
  if (!errors.lastName && v.lastName.split(' ').length > 3) errors.lastName = 'Слишком много слов в фамилии.';
  if (!errors.lastName && !errors.firstName && sameName(v.lastName, v.firstName)) errors.lastName = 'Фамилия и имя совпадают — впишите фамилию.';
  if (!errors.lastName && !errors.firstName) {
    if (hint && sameName(v.lastName, hint) && !sameName(v.firstName, hint)) warnings.lastName = `Похоже, фамилия и имя перепутаны: «${v.lastName}» — это имя?`;
    else if (looksSurname(v.firstName) && !looksSurname(v.lastName)) warnings.lastName = `Похоже, фамилия и имя перепутаны: «${v.firstName}» похоже на фамилию.`;
  }
  if (!v.mode) errors.mode = 'Выберите, как учитесь: в классе или онлайн.';

  const b = parseBirth(input.birth, now);
  if (b.error) errors.birth = b.error;
  else { v.birth = b.iso; v.age = b.age; if (b.age < 11 || b.age > 60) warnings.birth = `Вам ${b.age} — проверьте год рождения.`; }
  const minor = !b.error && b.age < 18;

  v.noPhone = !!input.noPhone && minor;
  if (input.noPhone && !minor && !b.error) errors.phone = 'Своего WhatsApp нет только у учеников младше 18 — впишите свой номер.';
  if (!v.noPhone) { const p = normalizePhone(input.phone); if (p.error) errors.phone = p.error; else v.phone = p.digits; }

  if (minor) {
    const pn = cleanPart(input.parentName);
    const e = nameError(pn, { label: 'имя родителя' });
    if (e) errors.parentName = e; else v.parentName = pn;
    const pp = normalizePhone(input.parentPhone);
    if (pp.error) errors.parentPhone = pp.error.replace('Введите номер WhatsApp.', 'Введите WhatsApp родителя.');
    else if (v.phone && pp.digits === v.phone) errors.parentPhone = 'Номер родителя совпадает с вашим. Если своего WhatsApp у вас нет — отметьте «У меня нет своего WhatsApp».';
    else v.parentPhone = pp.digits;
  }
  // зачем учится и почему MetaLabs (29.11, Кирилл: «обязательно в начале спрашивать»)
  v.aim = AIMS[input.aim] ? input.aim : '';
  if (!v.aim) errors.aim = 'Выберите главную цель.';
  v.chose = [...new Set([].concat(input.chose || []))].filter((k) => CHOSE[k]);
  if (!v.chose.length) errors.chose = 'Отметьте, почему выбрали MetaLabs. Можно несколько.';
  v.choseNote = v.chose.includes('other') ? String(input.choseNote ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) : '';
  if (v.chose.includes('other') && !v.choseNote) errors.chose = 'Напишите, что именно, в поле «Другое».';
  if (!input.consent) errors.consent = 'Нужно согласие — без него анкету не сохранить.';
  return { value: v, errors, warnings, minor };
}

// Ответы анкеты и причины ухода: код → как показать. Порядок ключей — порядок на экране.
export const AIMS = { job: 'Трудоустройство', own: 'Свои разработки', switch: 'Смена деятельности', self: 'Интерес и саморазвитие' };
export const CHOSE = { program: 'Программа обучения', terms: 'Условия обучения', intern: 'Стажировочная программа', reputation: 'Рекомендации и репутация', other: 'Другое' };
// почему ушёл: LEAVE_SELF спрашиваем и у самого ученика; остальное знает преподаватель или менеджер.
// Для оплаты учителя (server/services/retention.js): freeze — в пользу учителя (как остался), mistake — не ученик группы
export const LEAVE = {
  time: 'Нет времени', money: 'Дорого, нет денег', hard: 'Сложно, не успевает', expect: 'Не то, что ожидал(а)', quality: 'Не устроило обучение',
  life: 'Переезд, здоровье, семья', freeze: 'Заморозил(а) обучение', silent: 'Не выходит на связь', moved: 'Перешёл(ла) в другую группу', mistake: 'Добавлен(а) по ошибке', done: 'Закончил(а) курс', other: 'Другое',
};
export const LEAVE_SELF = ['time', 'money', 'hard', 'expect', 'quality', 'life', 'other'];
// причина ухода: код из LEAVE (или только из LEAVE_SELF — от самого ученика) и пояснение; «Другое» без пояснения — ошибка
export function checkLeave(input = {}, { self = false } = {}) {
  const reason = (self ? LEAVE_SELF.includes(input.reason) : LEAVE[input.reason]) ? input.reason : '';
  const note = String(input.note ?? '').replace(/\s+/g, ' ').trim().slice(0, 500);
  const error = !reason ? 'Выберите причину.' : reason === 'other' && !note ? 'Напишите причину в поле ниже.' : '';
  return { reason, note, error };
}

// Причина перевода, возврата и повторного обучения (26.12, Кирилл: «попросили добавить обязательным указание причин переводов и так далее»).
// Менеджер выбирает из списка, «Другое» только с пояснением (как checkLeave). SYSTEM — когда меняет не человек: в списке выбора их нет
export const MOVE = {
  time: 'Неудобное время', hard: 'Сложно: в группу помедленнее', easy: 'Легко: в группу быстрее', format: 'Переход в онлайн или очно',
  teacher: 'Не подошёл преподаватель', after: 'После заморозки или перерыва', regroup: 'Группа закрыта или объединена', mistake: 'Записан(а) не в ту группу', other: 'Другое',
};
export const BACK = { freeze: 'Заморозка закончилась', paid: 'Оплатил(а), продолжает', changed: 'Передумал(а) уходить', mistake: 'Убран(а) по ошибке', other: 'Другое' };
export const RESTUDY = { repeat: 'Повторить и закрепить', gaps: 'Остались пробелы', update: 'Курс обновился', other: 'Другое' };
export const SYSTEM = { crm: 'Изменено в CRM', link: 'Группа из CRM связана с прежней группой', swap: 'Исправлена связь групп с CRM', merge: 'Группы объединены', unmerge: 'Объединение групп отменено' };
export function checkWhy(list, input = {}) {
  const reason = Object.hasOwn(list, input.reason ?? '') ? input.reason : '';
  const note = String(input.note ?? '').replace(/\s+/g, ' ').trim().slice(0, 500);
  const error = !reason ? 'Выберите причину.' : reason === 'other' && !note ? 'Напишите причину в поле ниже.' : '';
  return { reason, note, error };
}

// Заморозка (24.12, Кирилл: «заморозка ( с причинами и со сроком )»): причина из списка, заметка и дата, до которой заморожен.
// until — начало этого дня по Бишкеку (мс); срок не дальше года. С этого дня менеджер видит «срок заморозки вышел»
export const FREEZE = { health: 'Здоровье', money: 'Деньги', time: 'Нет времени: работа, учёба', trip: 'Уезжает', family: 'Семья', other: 'Другое' };
export function checkFreeze(input = {}, now = Date.now()) {
  const why = FREEZE[input.why] ? input.why : '';
  const note = String(input.note ?? '').replace(/\s+/g, ' ').trim().slice(0, 500);
  const until = Number(input.until) || 0;
  const error = !why ? 'Выберите причину заморозки.' : why === 'other' && !note ? 'Напишите причину в поле ниже.'
    : !until ? 'Укажите, до какого числа заморозка.' : until <= now ? 'Дата окончания заморозки должна быть в будущем.'
    : until > now + 366 * 864e5 ? 'Заморозить можно не больше чем на год.' : '';
  return { why, note, until, error };
}
