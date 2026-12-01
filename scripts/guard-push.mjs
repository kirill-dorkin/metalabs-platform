#!/usr/bin/env node
// Хук Claude Code (PreToolUse, Bash): перед выкладкой в main — четыре проверки. Не прошло — команда не выполняется, причина видна.
//  1) не во время урока (docs/schedule.json; разрешение Кирилла — ALLOW_LESSON_DEPLOY=1 в начале команды);
//  2) у выкладываемого коммита на GitHub статус success (preview Vercel собрался);
//  3) код поменялся — docs/STATUS.md обновлён в тех же коммитах;
//  4) код поменялся — в тех же коммитах есть запись журнала работ docs/journal/ГГГГ-ММ-ДД-….md.
// Запуск вручную: echo '{"tool_input":{"command":"git push origin main"}}' | node scripts/guard-push.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let cwd = ROOT; // папка, откуда отправляют (рабочая копия), — её ветка и коммиты; расписание уроков — общее, из ROOT
const sh = (cmd, args) => { try { return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const deny = (reason) => { process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } })); process.exit(0); };

let input = '';
try { input = fs.readFileSync(0, 'utf8'); } catch { /* нет ввода */ }
let cmd = '';
try { const j = JSON.parse(input || '{}'); cmd = j.tool_input?.command || ''; cwd = j.cwd || ROOT; } catch { process.exit(0); }
// git push — командой (в начале строки или после && ; | ( ), а не словами внутри текста: заметки, письма, поиска (28.11)
const pushAt = cmd.search(/(?:^|[;&|(\n])\s*(?:[A-Z_]+=\S*\s+)*git\s+push\b/);
if (pushAt < 0) process.exit(0);
const pushCmd = cmd.slice(pushAt).split(/&&|\|\||[;\n]/).find((x) => /\bgit\s+push\b/.test(x)) || '';
// 28.11: раньше — всегда папка скрипта (основная), и выкладка из рабочей копии проверялась по чужим коммитам
const cdTo = /^\s*cd\s+("[^"]+"|'[^']+'|[^\s;&|]+)\s*&&/.exec(cmd);
if (cdTo) cwd = path.resolve(cwd, cdTo[1].replace(/^["']|["']$/g, ''));

// выкладка в main: «git push … main» или push из ветки main
const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
const toMain = /\bmain\b/.test(pushCmd) || (branch === 'main' && !/\bgit\s+push\s+(-\S+\s+)*\S+\s+\S+/.test(pushCmd));
if (!toMain) process.exit(0);

// 1) урок
const lessonOk = /(^|\s)ALLOW_LESSON_DEPLOY=1\s/.test(cmd);
if (!lessonOk) {
  try {
    const s = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'schedule.json'), 'utf8'));
    const now = new Date((Number(process.env.GUARD_NOW) || Date.now()) + s.tz * 3600_000); // GUARD_NOW — только для проверки скрипта
    const day = now.getUTCDay() || 7, min = now.getUTCHours() * 60 + now.getUTCMinutes();
    const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const hit = s.lessons.find((l) => l.days.includes(day) && min >= toMin(l.start) - s.before && min <= toMin(l.end));
    if (hit) deny(`Сейчас урок (группа ${hit.groups}, ${hit.start}–${hit.end}, docs/schedule.json) — выкладка в main запрещена. После урока — снова; если Кирилл прямо попросил выложить сейчас: ALLOW_LESSON_DEPLOY=1 git push …`);
  } catch { /* нет расписания — не мешаем */ }
}

// какие коммиты уйдут: main на GitHub .. то, что выкладываем (HEAD)
sh('git', ['fetch', '-q', 'origin', 'main']);
const head = sh('git', ['rev-parse', 'HEAD']);
const range = 'origin/main..HEAD';
const files = sh('git', ['diff', '--name-only', range]).split('\n').filter(Boolean);
if (!files.length) process.exit(0);

// 2) preview собрался
const state = process.env.GUARD_STATE || sh('gh', ['api', `repos/kirill-dorkin/metalabs-platform/commits/${head}/status`, '--jq', '.state']);
if (state !== 'success') deny(`У коммита ${head.slice(0, 8)} статус на GitHub «${state || 'нет'}», а нужен success: сначала push ветки и дождаться сборки preview (CLAUDE.md, «Выкладка»).`);

// 3) STATUS.md
const code = files.filter((f) => /^(server|web|engine|course\/engine|scripts)\//.test(f));
if (code.length && !files.includes('docs/STATUS.md')) deny(`Меняется код (${code.slice(0, 4).join(', ')}${code.length > 4 ? '…' : ''}), а docs/STATUS.md — нет. Запишите, что сделано и как проверено (на уроке или только тестами), и закоммитьте.`);

// 4) журнал работ (01.12, Кирилл: «чтобы впредь велись логи всего, что делаем»): запись — отдельный файл, чтобы две сессии не правили одни строки
if (code.length && !files.some((f) => /^docs\/journal\/\d{4}-\d{2}-\d{2}[^/]*\.md$/.test(f))) deny('Меняется код, а записи в журнале работ нет. Добавьте файл docs/journal/ГГГГ-ММ-ДД-что-сделано.md (образец и правила: docs/journal/README.md) и закоммитьте.');
process.exit(0);
