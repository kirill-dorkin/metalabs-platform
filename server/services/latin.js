// Имена латиницей → русское написание (16.11): с 16.11 фамилию и имя вписывают только по-русски, а записанные раньше латиницей
// остались. Нужно, чтобы узнать «похожего ученика» у гостя, вписавшего имя латиницей (server/services/attendance.js, similarStudent).
import { capitalize } from './lesson.js';
import { fixTwins } from '../../web/app/validate.js';

const LAT = /[A-Za-z]/;
const VOW = 'aeiouyüö';
const MULTI = [['shch', 'щ'], ['sch', 'щ'], ['zh', 'ж'], ['kh', 'х'], ['ch', 'ч'], ['sh', 'ш'], ['ts', 'ц'], ['yu', 'ю'], ['ju', 'ю'], ['ya', 'я'], ['ja', 'я'], ['yo', 'ё'], ['jo', 'ё'], ['ye', 'е'], ['gh', 'г'], ['ph', 'ф'], ['ck', 'к']];
const ONE = { a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'ы', z: 'з', 'ü': 'ү', 'ö': 'ө', 'ñ': 'ң' };
const SMALL = new Set(['уулу', 'кызы', 'улы']);

function word(w) {
  const s = w.toLowerCase();
  let out = '';
  for (let i = 0; i < s.length;) {
    const multi = MULTI.find(([k]) => s.startsWith(k, i));
    if (multi) { out += multi[1]; i += multi[0].length; continue; }
    const ch = s[i], prev = s[i - 1], next = s[i + 1];
    const vPrev = prev !== undefined && VOW.includes(prev), vNext = next !== undefined && VOW.includes(next);
    if (ch === 'y') out += i === 0 || vPrev ? 'й' : 'ы';                       // Yusup — й; Kydyr — ы; Nurbey — й
    else if (ch === 'i' && next === 'a' && i + 2 === s.length) { out += 'ия'; i += 2; continue; } // Maria → Мария
    else if (ch === 'i' && vPrev && !vNext) out += 'й';                         // Aibek → Айбек, Tsoi → Цой
    else if (ch === 'e' && i === 0) out += 'э';                                 // Erlan → Эрлан
    else out += ONE[ch] ?? ch;
    i++;
  }
  return out;
}

// Предложение русского написания: латинские двойники в русском слове — по раскладке, иначе — по звучанию
export function toRussian(name) {
  const fixed = fixTwins(String(name ?? '').replace(/\s+/g, ' ').trim());
  if (!LAT.test(fixed)) return capitalize(fixed).replace(/(^|\s)(Уулу|Кызы|Улы)(?=\s|$)/g, (m, sp, x) => sp + x.toLowerCase());
  return fixed.split(' ').map((w) => {
    const ru = w.split('-').map(word).join('-');
    return SMALL.has(ru) ? ru : ru.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('-');
  }).join(' ');
}
