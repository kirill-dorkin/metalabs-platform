// Значки приложения из логотипа сайта (web/app/logo.svg): жёлтые скобки на тёмном фоне компании, как логотип в шапке сайта.
// Рисует браузер (Playwright из playwright-cli); запуск: node scripts/icons.mjs (из mobile/). Результат — assets/images/*.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '/Users/morfi/.nvm/versions/node/v24.9.0/lib/node_modules/@playwright/cli/node_modules/playwright/index.mjs';
import { resolve } from './colors.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const svg = fs.readFileSync(path.join(here, '../../web/app/logo.svg'), 'utf8');
const bg = resolve(fs.readFileSync(path.join(here, '../../web/app/colors.css'), 'utf8'))['ml-bg-dark'];
const OUT = path.join(here, '../assets/images');
const uri = (s) => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64');
const white = svg.replace(/stroke="#[0-9A-Fa-f]{6}"/, 'stroke="#FFFFFF"');

// size: сторона картинки; logo: доля под логотип (Android обрезает края круглой маской: безопасная зона 66%)
const jobs = [
  { file: 'icon.png', size: 1024, back: bg, logo: 0.56, src: svg },
  { file: 'android-icon-foreground.png', size: 1024, back: 'transparent', logo: 0.42, src: svg },
  { file: 'android-icon-background.png', size: 1024, back: bg, logo: 0, src: svg },
  { file: 'android-icon-monochrome.png', size: 1024, back: 'transparent', logo: 0.42, src: white },
  { file: 'splash-icon.png', size: 512, back: 'transparent', logo: 0.9, src: svg },
  { file: 'favicon.png', size: 96, back: bg, logo: 0.62, src: svg },
];

const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await b.newPage();
for (const j of jobs) {
  await page.setViewportSize({ width: j.size, height: j.size });
  const img = j.logo ? `<img src="${uri(j.src)}" style="width:${j.logo * 100}%;height:${j.logo * 100}%;object-fit:contain">` : '';
  await page.setContent(`<html><body style="margin:0;width:${j.size}px;height:${j.size}px;display:grid;place-items:center;background:${j.back}">${img}</body></html>`);
  await page.screenshot({ path: path.join(OUT, j.file), omitBackground: j.back === 'transparent' });
  console.log('ok', j.file);
}
await b.close();
