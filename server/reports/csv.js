import { examBank } from '../../engine/banks/index.js';
import { REASONS } from './stats.js';
import { parseJson as parse } from '../http.js';

const TZ = process.env.TZ_REPORT || process.env.APP_TZ || 'Asia/Bishkek';
const fmt = (ms) => (ms ? new Intl.DateTimeFormat('ru-RU', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }).format(new Date(ms)) : '');
const num = (x) => (x === null || x === undefined || x === '' ? '' : String(x).replace('.', ','));
const cell = (v) => {
  const s = String(v ?? '');
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// CSV для Excel (разделитель «;», UTF-8 с BOM — открывается двойным щелчком без «кракозябр»).
export function renderCsv(stats, attempts) {
  const bank = examBank(stats.exam.id);
  const TOPICS = bank.topics;
  // с вариантами у учеников бывают и запасные вопросы — колонки по всем
  const ALL_ITEMS = stats.session.variants ? [...bank.questions, ...bank.practice] : bank.items;
  const byId = Object.fromEntries(attempts.map((a) => [a.id, a]));
  const head = [
    'ФИО', 'В списке группы', 'Статус', 'Балл, %', 'Баллы', 'Из', 'Оценка', 'Уровень', 'Ответов', 'Всего заданий',
    'Начал', 'Завершил', 'Время, мин', 'Как завершён', 'Уходов со вкладки', 'Вне вкладки, мин', 'Вставок текста', 'Ручных правок',
    ...TOPICS.map((t) => `Урок ${t.lesson}: ${t.title}, %`),
    'База, %', 'Чтение кода, %', 'Анализ, %', 'Практика, %', 'Слабые темы',
    ...ALL_ITEMS.map((q) => `${q.id} (из ${q.points ?? (q.level === 4 ? 10 : q.level)})`), // свои баллы у заданий тестирования из тестов уроков
  ];
  const rows = [head];
  const pushStudent = (s, status, rosterName) => {
    const a = byId[s.id];
    const res = parse(a?.result, { items: {}, byLevel: {} });
    rows.push([
      s.fullName, rosterName || (s.inRoster ? 'да' : 'нет'), status, num(s.percent), num(s.points), num(s.maxPoints), s.grade.label, s.grade.level,
      s.answered, s.total, fmt(s.startedAt), fmt(s.finishedAt), s.minutes, REASONS[s.reason] || '', s.blurCount, Math.round((s.blurMs || 0) / 60000), s.pasteCount, s.overrides,
      ...TOPICS.map((t) => s.topics.find((x) => x.id === t.id)?.percent ?? ''),
      res.byLevel?.[1]?.percent ?? '', res.byLevel?.[2]?.percent ?? '', res.byLevel?.[3]?.percent ?? '', res.byLevel?.[4]?.percent ?? '',
      s.weak.map((t) => `урок ${t.lesson}`).join(', '),
      ...ALL_ITEMS.map((q) => num(res.items?.[q.id]?.points ?? '')),
    ]);
  };
  const listed = new Set();
  if (stats.rosterCount) {
    for (const r of stats.rosterRows) {
      if (r.student) { pushStudent(r.student, 'сдал', r.name); listed.add(r.student.id); }
      else rows.push([r.name, 'да', r.status === 'in_progress' ? 'проходит сейчас' : r.status === 'not_started' ? 'не сдавал (вошёл, но не начал)' : 'не сдавал', '0', '0', String(stats.bank.points), 'Не сдавал']);
    }
  }
  for (const s of stats.students) if (!listed.has(s.id)) pushStudent(s, 'сдал', stats.rosterCount ? 'нет в списке' : '');
  return '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
}
