#!/usr/bin/env node
// Рассылка анкеты «в одно нажатие» (запрос преподавателя 15.11): запускается файлом «MetaLabs — рассылка анкеты.command» на рабочем столе.
//   1. Пароль кабинета — вводит преподаватель (не сохраняется, не выводится).
//   2. Группы 15 / 16 / 17 на платформе — по номеру в названии; ссылки анкеты — из списков data/invites-<номер>.txt
//      (повторно не создаются: сервер пропускает уже созданные).
//   3. Очередь «не отправлено» по всем группам → scripts/wa-send.mjs: приложение WhatsApp на этом Mac, по одному, пауза 20–40 с;
//      первое сообщение — проверяет преподаватель. Нечего отправлять — предлагает напомнить тем, кто не заполнил.
//   4. Итог: по группам — отправлено / открыли / заполнили.
// Тесты: METALABS_URL — другой сервер, WA_PASSWORD — пароль без вопроса, WA_DATA — папка со списками, WA_YES=1 — без вопросов.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.METALABS_URL || 'https://metalabs-platform.vercel.app').replace(/\/$/, '');
const DATA = process.env.WA_DATA || path.join(ROOT, 'data');
const YES = process.env.WA_YES === '1';
let cookie = '';

async function ask(q, { hidden = false } = {}) {
  process.stdout.write(q);
  if (YES) { process.stdout.write(hidden ? '\n' : '(да)\n'); return ''; }
  return new Promise((ok) => {
    const stdin = process.stdin;
    let s = '';
    if (hidden && stdin.isTTY) stdin.setRawMode(true);
    stdin.resume(); stdin.setEncoding('utf8');
    const on = (ch) => {
      for (const c of ch) {
        if (c === '\u0003') { process.stdout.write('\n'); process.exit(0); }
        if (c === '\r' || c === '\n') { stdin.removeListener('data', on); if (hidden && stdin.isTTY) stdin.setRawMode(false); stdin.pause(); process.stdout.write('\n'); ok(s); return; }
        if (c === '\u007f') { s = s.slice(0, -1); continue; }
        s += c; if (!hidden) process.stdout.write(c);
      }
    };
    stdin.on('data', on);
  });
}
async function api(method, p, body) {
  const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc && /ml_teacher/.test(sc)) cookie = sc.split(';')[0];
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Ошибка ' + r.status), { status: r.status });
  return d;
}
const line = (s = '') => console.log(s);

line('\n  MetaLabs — рассылка анкеты учеников\n  ─────────────────────────────────────');
// 1. вход: ключ из кабинета («Скопировать ключ для помощника» → Cmd+V) или пароль
const RU = /[А-Яа-яЁё]/;
line('  Вставьте ключ из кабинета (группа → «Ученики» → «Скопировать ключ для помощника»): Cmd+V и Enter.');
line('  Или введите пароль кабинета — на английской раскладке.');
for (let i = 0; ; i++) {
  const v = (process.env.WA_KEY || process.env.WA_PASSWORD || (await ask('  Ключ или пароль: ', { hidden: true }))).trim();
  if (/^\d{13}\.[A-Za-z0-9_~-]+\.[A-Za-z0-9_-]{20,}$/.test(v)) { // ключ помощника: «срок.кто.подпись»
    cookie = 'ml_teacher=' + v;
    const me = await api('GET', '/api/teacher/me').catch(() => ({}));
    if (me.teacher) { line('  Вход по ключу — готово.'); break; }
    cookie = ''; line('  Ключ не подошёл (истёк — он действует 6 часов). Скопируйте новый в кабинете.');
  } else if (RU.test(v) && !process.env.WA_PASSWORD) {
    line('  В пароле русские буквы — похоже, включена русская раскладка. Переключите на английскую (Ctrl+Пробел) и введите снова. Попытка не потрачена.');
    i--; continue;
  } else {
    try { await api('POST', '/api/teacher/login', { password: v }); line('  Вход — готово.'); break; } catch (e) {
      line('  ' + (e.status === 401 ? 'Пароль не подошёл (сайт ответил: «Неверный пароль»). Проще — вставьте ключ из кабинета.' : 'Сайт ответил: ' + e.message));
      if (e.status === 429) process.exit(1);
    }
  }
  if (process.env.WA_KEY || process.env.WA_PASSWORD || i >= 2) process.exit(1);
}
// 2. группы и ссылки
const files = fs.readdirSync(DATA).filter((f) => /^invites-\d+\.txt$/.test(f)).sort();
if (!files.length) { line('  Нет списков data/invites-<номер>.txt.'); process.exit(1); }
const groups = await api('GET', '/api/teacher/groups');
const plan = [];
for (const f of files) {
  const num = f.match(/\d+/)[0];
  const g = groups.filter((x) => new RegExp(`(^|\\D)${num}(\\D|$)`).test(x.title));
  if (g.length !== 1) { line(`  ${num}: на платформе ${g.length ? 'несколько групп с номером ' + num + ' — ' + g.map((x) => '«' + x.title + '»').join(', ') : 'нет группы с номером ' + num} — пропускаю`); continue; }
  const r = await api('POST', `/api/teacher/groups/${g[0].id}/invites`, { list: fs.readFileSync(path.join(DATA, f), 'utf8') });
  line(`  ${g[0].title}: ссылок ${r.invites.length}${r.added ? ` (новых ${r.added})` : ''}`);
  plan.push(g[0]);
}
// 3. очередь
const qdir = path.join(DATA, 'queues'); fs.mkdirSync(qdir, { recursive: true });
const stamp = new Date().toISOString().slice(0, 10);
const build = async (what) => {
  const out = [];
  for (const g of plan) {
    const q = await api('GET', `/api/teacher/groups/${g.id}/invites/queue?what=${what}`);
    if (!q.items.length) continue;
    const f = path.join(qdir, `${what}-${g.id}-${stamp}.json`);
    fs.writeFileSync(f, JSON.stringify(q, null, 1));
    out.push({ f, n: q.items.length, title: g.title });
  }
  return out;
};
let what = 'send', queue = await build('send');
if (!queue.length) {
  const rem = await build('remind');
  if (!rem.length) { line('\n  Всем уже отправлено, и все, кому отправили, заполнили анкету. Отправлять некому.'); }
  else {
    const a = await ask(`\n  Анкету уже разослали. Напомнить тем, кто не заполнил (${rem.reduce((n, x) => n + x.n, 0)})? Enter — да, «нет» — выйти: `);
    if (/^н/i.test(a.trim())) process.exit(0);
    what = 'remind'; queue = rem;
  }
}
if (queue.length) {
  const total = queue.reduce((n, x) => n + x.n, 0);
  line(`\n  ${what === 'remind' ? 'Напоминание' : 'Анкета'}: ${queue.map((x) => `${x.title} — ${x.n}`).join(', ')}. Всего ${total}, примерно ${Math.ceil((total * 35) / 60)} мин.`);
  line('  Не закрывайте это окно и не трогайте WhatsApp, пока идёт рассылка. Остановить — Ctrl+C (потом можно продолжить).');
  const a = await ask('  Enter — начать: ');
  if (/^н/i.test(a.trim())) process.exit(0);
  // 4. отправка — помощник (первое сообщение проверяете вы)
  const code = await new Promise((ok) => spawn(process.execPath, [path.join(ROOT, 'scripts', 'wa-send.mjs'), ...queue.map((x) => x.f)], { stdio: 'inherit', env: process.env }).on('exit', ok));
  if (code) process.exit(code);
}
// 5. итог
line('\n  Итог по группам:');
for (const g of plan) {
  const inv = await api('GET', `/api/teacher/groups/${g.id}/invites`);
  const c = (f) => inv.filter(f).length;
  // каждый ученик — в одной строке итога: заполнил / открыл, но не заполнил / не открывал (как в карточке анкеты в кабинете)
  line(`  ${g.title}: отправлено ${c((i) => i.sentAt)} из ${inv.length} · заполнили ${c((i) => i.student)} · открыли, но не заполнили ${c((i) => !i.student && i.openedAt)} · ещё не открывали ${c((i) => !i.student && !i.openedAt)}`);
}
line('\n  Кто заполнил — сразу в группе и с кодом ученика: кабинет → группа → «Ученики».');
line('  Через день-два запустите этот файл ещё раз — он предложит напомнить тем, кто не заполнил.\n');
