// Цвета приложения из единственного места, где записан цвет компании: web/app/colors.css.
// React Native не понимает var() и color-mix(), поэтому здесь значения вычисляются и пишутся в src/theme/colors.ts.
// Запуск: node scripts/colors.mjs (из mobile/). Совпадение с colors.css проверяет tests/platform.test.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(here, '../../web/app/colors.css');
const OUT = path.join(here, '../src/theme/colors.ts');

const hex = (s) => { const h = s.replace('#', ''); const f = h.length === 3 ? h.replace(/./g, '$&$&') : h; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export function resolve(css) {
  const raw = {};
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) raw[m[1]] = m[2].trim();
  const val = (expr) => {
    expr = expr.trim();
    const v = expr.match(/^var\(--([\w-]+)\)$/); if (v) return val(raw[v[1]]);
    if (/^#[0-9a-f]{3,8}$/i.test(expr)) return hex(expr.slice(0, 7));
    // color-mix(in srgb, A P%, B): смешение по каналам sRGB, как делает браузер
    const m = expr.match(/^color-mix\(in srgb,\s*(.+?)\s+([\d.]+)%,\s*(.+)\)$/);
    if (m) { const a = val(m[1]), b = val(m[3]), p = Number(m[2]) / 100; return a.map((x, i) => x * p + b[i] * (1 - p)); }
    throw new Error('не умею цвет: ' + expr);
  };
  const out = {};
  for (const k of Object.keys(raw)) out[k] = toHex(val(raw[k]));
  return out;
}

export function render(c) {
  const pick = (t) => ({
    brand: c['ml-brand'], onBrand: c['ml-on-brand'], brandText: c[`ml-brand-text-${t}`], brandSoft: c[`ml-brand-soft-${t}`],
    outer: c[`ml-outer-${t}`], bg: c[`ml-bg-${t}`], surface: c[`ml-surface-${t}`], surface2: c[`ml-surface-2-${t}`],
    line: c[`ml-line-${t}`], line2: c[`ml-line-2-${t}`], ink: c[`ml-ink-${t}`], soft: c[`ml-soft-${t}`], muted: c[`ml-muted-${t}`],
    onSoft: c[`ml-on-soft-${t}`], good: c[`ml-good-${t}`], goodSoft: c[`ml-good-soft-${t}`], bad: c[`ml-bad-${t}`], badSoft: c[`ml-bad-soft-${t}`],
    code: c[`ml-code-${t}`] || c['ml-code-dark'], chip: c[`ml-chip-${t}`] || c['ml-chip-dark'],
  });
  const body = JSON.stringify({ light: pick('light'), dark: pick('dark') }, null, 2);
  return `// Создано scripts/colors.mjs из web/app/colors.css. Руками не править: поменяйте colors.css и запустите скрипт.\nexport const Colors = ${body} as const;\n\nexport type Palette = (typeof Colors)['light'];\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, render(resolve(fs.readFileSync(SRC, 'utf8'))));
  console.log('ok', path.relative(process.cwd(), OUT));
}
