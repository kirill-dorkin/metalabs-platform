#!/usr/bin/env node
// Хук Claude Code (SessionStart): в начало каждой сессии — docs/STATUS.md и текущая ветка/незакоммиченное.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sh = (args) => { try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
let status = '';
try { status = fs.readFileSync(path.join(ROOT, 'docs', 'STATUS.md'), 'utf8'); } catch { status = '(docs/STATUS.md не найден)'; }
const git = `Ветка: ${sh(['rev-parse', '--abbrev-ref', 'HEAD'])}. Последний коммит: ${sh(['log', '-1', '--format=%h %s (%cr)'])}.\nНезакоммичено:\n${sh(['status', '--short']) || '— ничего'}`;
const text = `Состояние проекта (docs/STATUS.md) — сверяйся с ним, а не с памятью:\n\n${status}\n\n${git}`;
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text.slice(0, 9500) } }));
