#!/usr/bin/env node
// Помощник рассылки на ноутбуке (решение преподавателя 15.11): отправляет сообщения из очереди (файл из кабинета: «Скачать очередь»)
// через приложение WhatsApp на этом Mac — по одному, с паузой 20–40 секунд. Ваш WhatsApp никуда не передаётся: всё на этом ноутбуке.
//
//   node scripts/wa-send.mjs ~/Downloads/рассылка*.json          — отправить
//   node scripts/wa-send.mjs ~/Downloads/рассылка*.json --dry    — только показать, кому и что уйдёт (WhatsApp не трогает:
//                                                               открытый, но не отправленный текст остался бы черновиком)
//   --pause 30-60   — другая пауза между сообщениями (секунды)
//
// Как: открывает whatsapp://send?phone=…&text=… (чат с готовым текстом), затем нажимает Enter в приложении WhatsApp
// (System Events — нужен «Универсальный доступ» для Терминала). Отправленного отмечает на платформе (кабинет видит «отправлено»).
// Прогресс — в файле рядом с очередью (*.done): при повторном запуске уже отправленным не пишет.
// Перед первой отправкой — пауза: проверьте чат в WhatsApp и нажмите Enter в Терминале (или Ctrl+C — стоп).
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import readline from 'node:readline/promises';

const args = process.argv.slice(2);
const files = args.filter((a) => !a.startsWith('--') && !/^\d+-\d+$/.test(a));
const DRY = args.includes('--dry');
const FAKE = process.env.WA_FAKE === '1'; // тесты: без приложения WhatsApp и без нажатий
const pauseArg = args[args.indexOf('--pause') + 1];
const [P1, P2] = args.includes('--pause') && /^\d+-\d+$/.test(pauseArg || '') ? pauseArg.split('-').map(Number) : [20, 40];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (cmd, a) => new Promise((ok, no) => execFile(cmd, a, (e, out, err) => (e ? no(new Error(String(err || e.message).trim())) : ok(out))));
const nice = (p) => (String(p).startsWith('996') ? '+996 ' + p.slice(3, 6) + ' ' + p.slice(6, 9) + ' ' + p.slice(9) : '+' + p);

if (!files.length) { console.log('Укажите файл очереди из кабинета: node scripts/wa-send.mjs ~/Downloads/рассылка*.json'); process.exit(1); }
if (process.platform !== 'darwin' && !FAKE) { console.log('Помощник работает на Mac с приложением WhatsApp.'); process.exit(1); }

async function openChat(phone, text) {
  if (FAKE) return;
  await run('open', [`whatsapp://send?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}`]);
}
async function pressSend() {
  if (FAKE) return;
  // приложение WhatsApp — на переднем плане, курсор в поле сообщения: Enter отправляет
  await run('osascript', ['-e', 'tell application "WhatsApp" to activate', '-e', 'delay 0.6', '-e', 'tell application "System Events" to key code 36']);
}
async function markSent(origin, token, what) {
  try { await fetch(origin + '/api/anketa/' + encodeURIComponent(token) + '/sent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ what }) }); return true; } catch { return false; }
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let confirmed = DRY || FAKE;
let sentChecked = false; // после первой отправки — спросить, ушло ли (если Enter не сработал, не рассылать вхолостую)
let stop = false;
process.on('SIGINT', () => { stop = true; console.log('\nОстанавливаюсь — при следующем запуске продолжу с этого места.'); rl.close(); process.exit(0); });

// до первой отправки: разрешено ли Терминалу нажимать кнопки (Универсальный доступ) — иначе сразу настройки, ничего не отправляя
if (!FAKE && !DRY) {
  let ok = false;
  try { ok = /true/.test(await run('osascript', ['-e', 'tell application "System Events" to UI elements enabled'])); } catch { ok = false; }
  if (!ok) {
    console.log('\n  Нужно один раз разрешить Терминалу нажимать «Отправить» в WhatsApp.\n  Сейчас откроются настройки: «Универсальный доступ» → включите «Терминал» (если его нет — «+» и выберите Программы → Утилиты → Терминал).\n  Потом закройте это окно и запустите рассылку ещё раз. Ничего не отправлено.');
    try { await run('open', ['x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility']); } catch { /* откроют сами */ }
    rl.close(); process.exit(1);
  }
}

for (const file of files) {
  const q = JSON.parse(fs.readFileSync(file, 'utf8'));
  const doneFile = file + '.done';
  const done = new Set(fs.existsSync(doneFile) ? fs.readFileSync(doneFile, 'utf8').split('\n').filter(Boolean) : []);
  const todo = q.items.filter((x) => !done.has(x.token));
  console.log(`\n${q.group} · ${q.what === 'remind' ? 'напоминание' : 'анкета'} · отправить: ${todo.length}${done.size ? ` (уже отправлено раньше: ${done.size})` : ''}${DRY ? ' · ПРОБА: без отправки' : ''}`);
  for (const [k, x] of todo.entries()) {
    if (stop) break;
    process.stdout.write(`  ${k + 1}/${todo.length} ${x.name} ${nice(x.phone)} … `);
    if (DRY) { console.log('проба — уйдёт:\n    ' + x.text.replace(/\n/g, '\n    ')); continue; }
    try { await openChat(x.phone, x.text); } catch (e) { console.log('не открылся чат: ' + e.message); continue; }
    await sleep(FAKE ? 0 : 4500); // приложение открывает чат и вставляет текст
    if (!confirmed) {
      const a = await rl.question('\n  Проверьте чат в WhatsApp: верный ли человек и текст? Enter — отправить и продолжить сам, «нет» — стоп: ');
      if (/^н/i.test(a.trim())) { console.log('Стоп. Ничего не отправлено.'); rl.close(); process.exit(0); }
      confirmed = true;
    }
    try { await pressSend(); } catch (e) {
      console.log('\n  macOS не разрешил нажать «Отправить» (' + e.message + ').\n  Сейчас откроются настройки: «Универсальный доступ» → включите «Терминал». Потом запустите рассылку ещё раз — продолжит с этого ученика.');
      try { await run('open', ['x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility']); } catch { /* откроют сами */ }
      rl.close(); process.exit(1);
    }
    if (!sentChecked && !FAKE) {
      await sleep(1500);
      const a = await rl.question('\n  Сообщение ушло в WhatsApp (видно в чате)? Enter — да, дальше отправляю сам; «нет» — стоп: ');
      if (/^н/i.test(a.trim())) { console.log('Стоп. Это сообщение не засчитано — пришлите снимок экрана WhatsApp, разберёмся.'); rl.close(); process.exit(1); }
      sentChecked = true;
    }
    fs.appendFileSync(doneFile, x.token + '\n');
    const marked = await markSent(q.origin, x.token, q.what);
    console.log('отправлено' + (marked ? '' : ' (отметка на платформе не дошла — нет сети)'));
    if (k < todo.length - 1) await sleep(FAKE ? 0 : (P1 + Math.random() * (P2 - P1)) * 1000);
  }
}
console.log('\nГотово. В кабинете у отправленных — «отправлено»; кто заполнит — «заполнил».');
rl.close();
