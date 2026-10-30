// Правила проверки, общие для браузера и сервера (сервер импортирует этот же файл).

const LETTERS = 'A-Za-zА-Яа-яЁёӨөҮүҢңІіЇїЄєҒғҚқҺһ';
const VOWELS = /[аеёиоуыэюяөүіїєaeiouy]/i;
const CYR = /[А-Яа-яЁёӨөҮүҢңІіЇїЄєҒғҚқҺһ]/;
const LAT = /[A-Za-z]/;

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
