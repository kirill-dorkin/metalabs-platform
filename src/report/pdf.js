import PDFDocument from 'pdfkit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REASONS } from './stats.js';
import { LEVELS } from '../bank/topics.js';

const FONT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'fonts');
const TZ = process.env.TZ_REPORT || process.env.APP_TZ || 'Asia/Bishkek';
const ORG = process.env.ORG_NAME || 'MetaLabs · FullStack + AI';

const C = {
  ink: '#111827', muted: '#6b7280', faint: '#9ca3af', line: '#e5e7eb', soft: '#f3f4f6',
  accent: '#4338ca', good: '#15803d', mid: '#b45309', bad: '#b91c1c',
};
const colorFor = (p) => (p >= 80 ? C.good : p >= 60 ? C.mid : C.bad);
const gradeColor = (short) => ({ 5: C.good, 4: '#2563eb', 3: C.mid, 2: C.bad }[short] || C.muted);

const fmtDate = (ms, withTime = true) => (ms ? new Intl.DateTimeFormat('ru-RU', {
  timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
}).format(new Date(ms)) : '—');
const fmtMin = (ms) => `${Math.round((ms || 0) / 60000)} мин`;

export function renderPdf(stats) {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 46, bottom: 50, left: 44, right: 44 }, bufferPages: true, info: { Title: `Отчёт: ${stats.session.title}`, Author: ORG } });
  doc.registerFont('R', path.join(FONT_DIR, 'DejaVuSans.ttf'));
  doc.registerFont('B', path.join(FONT_DIR, 'DejaVuSans-Bold.ttf'));
  doc.registerFont('M', path.join(FONT_DIR, 'DejaVuSansMono.ttf'));
  doc.font('R');

  const L = doc.page.margins.left;
  const W = doc.page.width - L - doc.page.margins.right;
  const bottom = () => doc.page.height - doc.page.margins.bottom;
  const ensure = (h) => { if (doc.y + h > bottom()) doc.addPage(); };

  const h1 = (t) => { doc.font('B').fontSize(20).fillColor(C.ink).text(t, L, doc.y, { width: W }); doc.moveDown(0.3); };
  const h2 = (t, sub) => {
    ensure(60);
    doc.moveDown(0.6);
    doc.font('B').fontSize(13).fillColor(C.ink).text(t, L, doc.y, { width: W });
    if (sub) doc.font('R').fontSize(8.5).fillColor(C.muted).text(sub, L, doc.y + 1, { width: W });
    doc.moveDown(0.5);
  };
  const para = (t, opts = {}) => { doc.font(opts.bold ? 'B' : 'R').fontSize(opts.size || 9.5).fillColor(opts.color || C.ink).text(t, L + (opts.indent || 0), doc.y, { width: W - (opts.indent || 0), lineGap: 1.5 }); };

  const bar = (x, y, w, h, percent, color) => {
    doc.save();
    doc.roundedRect(x, y, w, h, h / 2).fill(C.soft);
    const fw = Math.max(0, Math.min(1, percent / 100)) * w;
    if (fw > 0.5) doc.roundedRect(x, y, Math.max(fw, h), h, h / 2).fill(color || colorFor(percent));
    doc.restore();
  };

  // ── Шапка
  doc.font('B').fontSize(8).fillColor(C.accent).text(ORG.toUpperCase(), L, doc.y, { characterSpacing: 1 });
  doc.moveDown(0.4);
  h1('Отчёт о результатах тестирования');
  para(`${stats.session.title}`, { bold: true, size: 11 });
  para(`Итоговый тест 15-го урока: HTML, CSS, Git (уроки 1–14). ${stats.bank.questions} вопросов + ${stats.bank.practice} практических заданий, ${stats.bank.points} баллов, лимит ${stats.session.durationMin} мин.`, { color: C.muted, size: 9 });
  const firstStart = Math.min(...stats.students.map((s) => s.startedAt).filter(Boolean));
  para(`Дата проведения: ${Number.isFinite(firstStart) ? fmtDate(firstStart, false) : fmtDate(stats.session.createdAt, false)} · отчёт сформирован ${fmtDate(Date.now())} (${TZ})`, { color: C.muted, size: 9 });
  if (stats.inProgressCount) para(`Внимание: ${stats.inProgressCount} учеников ещё проходят тест — данные предварительные.`, { color: C.bad, bold: true, size: 9 });
  doc.moveDown(0.8);

  // ── Ключевые цифры
  const tiles = [
    [stats.rosterCount ? 'В списке группы' : 'Участников', String(stats.rosterCount || stats.finishedCount)],
    ['Прошли тест', stats.rosterCount ? `${stats.finishedInRoster}${stats.outsideRoster ? ` (+${stats.outsideRoster})` : ''}` : String(stats.finishedCount)],
    ['Не сдавали', stats.rosterCount ? String(stats.absentCount) : '—'],
    ['Средний балл', `${stats.average}%`],
    ['Медиана', `${stats.median}%`],
    ['Набрали ≥ 50%', `${stats.passed} из ${stats.finishedCount}`],
  ];
  const tw = (W - 2 * 10) / 3, th = 48;
  const ty = doc.y;
  tiles.forEach(([label, value], i) => {
    const x = L + (i % 3) * (tw + 10), y = ty + Math.floor(i / 3) * (th + 10);
    doc.roundedRect(x, y, tw, th, 8).fillAndStroke('#fafafa', C.line);
    doc.font('R').fontSize(8).fillColor(C.muted).text(label, x + 12, y + 9, { width: tw - 24 });
    doc.font('B').fontSize(16).fillColor(C.ink).text(value, x + 12, y + 22, { width: tw - 24 });
  });
  doc.y = ty + 2 * (th + 10);
  if (stats.rosterCount && stats.absentCount) para(`«+N» — прошли тест с ФИО не из списка. С учётом не сдававших (0%) средний балл по группе — ${stats.averageWithAbsent}%. Среднее время выполнения — ${stats.avgMinutes} мин, по таймеру закрыто попыток: ${stats.timeouts}.`, { color: C.muted, size: 8.5 });
  else para(`Среднее время выполнения — ${stats.avgMinutes} мин, по таймеру закрыто попыток: ${stats.timeouts}.`, { color: C.muted, size: 8.5 });

  // ── Выводы
  h2('Главные выводы');
  if (!stats.conclusions.length) para('Пока нет завершённых попыток.', { color: C.muted });
  for (const c of stats.conclusions) {
    ensure(30);
    const y = doc.y;
    doc.circle(L + 4, y + 5.5, 2).fill(C.accent);
    para(c, { indent: 14 });
    doc.moveDown(0.25);
  }

  // ── Распределение оценок
  h2('Распределение оценок', 'Отлично ≥ 85% · Хорошо 70–84% · Удовлетворительно 50–69% · Не сдал < 50%');
  {
    const total = stats.finishedCount || 1;
    const y = doc.y;
    let x = L;
    for (const g of stats.distribution) {
      const w = (g.count / total) * W;
      if (w > 0) { doc.rect(x, y, w, 16).fill(gradeColor(g.short)); x += w; }
    }
    if (!stats.finishedCount) doc.rect(L, y, W, 16).fill(C.soft);
    doc.y = y + 24;
    const ly = doc.y;
    stats.distribution.forEach((g, i) => {
      const lx = L + i * (W / 4);
      doc.rect(lx, ly + 2, 8, 8).fill(gradeColor(g.short));
      doc.font('R').fontSize(9).fillColor(C.ink).text(`${g.label}: ${g.count}`, lx + 13, ly, { width: W / 4 - 14 });
    });
    doc.y = ly + 18;
  }

  // ── Усвоение тем
  h2('Усвоение тем по урокам', 'Средний процент баллов по теме среди сдавших. Зелёный ≥ 80% — усвоено, жёлтый 60–79% — частично, красный < 60% — слабо.');
  {
    const labelW = 205, pctW = 40, noteW = 92;
    const barW = W - labelW - pctW - noteW - 12;
    for (const t of stats.topicStats) {
      ensure(20);
      const y = doc.y;
      doc.font('R').fontSize(8.5).fillColor(C.ink).text(`${t.lesson}. ${t.title}`, L, y, { width: labelW, height: 12, ellipsis: true });
      bar(L + labelW + 4, y + 2, barW, 8, t.percent);
      doc.font('B').fontSize(8.5).fillColor(colorFor(t.percent)).text(`${t.percent}%`, L + labelW + barW + 10, y, { width: pctW, align: 'right' });
      doc.font('R').fontSize(7.5).fillColor(C.muted).text(t.n ? `слабо у ${t.weakCount} из ${t.n}` : 'нет данных', L + W - noteW, y + 1, { width: noteW, align: 'right' });
      doc.y = y + 16;
    }
  }

  h2('Результат по типам заданий', 'Показывает, где «проседает» ученик: знает определения, читает код, находит ошибки или пишет код сам.');
  for (const l of stats.levelStats) {
    ensure(18);
    const y = doc.y;
    doc.font('R').fontSize(8.5).fillColor(C.ink).text(l.title, L, y, { width: 205 });
    bar(L + 209, y + 2, W - 209 - 50, 8, l.percent);
    doc.font('B').fontSize(8.5).fillColor(colorFor(l.percent)).text(`${l.percent}%`, L + W - 44, y, { width: 44, align: 'right' });
    doc.y = y + 16;
  }

  // ── Таблица учеников
  ensure(140);
  h2('Результаты учеников', 'Отсортировано по баллу. «Слабые темы» — уроки, где ученик набрал меньше 60%.');
  const cols = [
    { k: '№', w: 20 }, { k: 'ФИО', w: 140 }, { k: 'Балл', w: 44, align: 'right' }, { k: 'Оценка', w: 70 },
    { k: 'Время', w: 40, align: 'right' }, { k: 'Вне вкладки', w: 50, align: 'right' }, { k: 'Слабые темы (уроки)', w: 0 },
  ];
  cols[cols.length - 1].w = W - cols.slice(0, -1).reduce((a, c) => a + c.w, 0);
  const tableHeader = () => {
    const y = doc.y;
    doc.rect(L, y, W, 16).fill(C.soft);
    let x = L;
    for (const c of cols) { doc.font('B').fontSize(7.5).fillColor(C.muted).text(c.k, x + 3, y + 4, { width: c.w - 6, align: c.align || 'left' }); x += c.w; }
    doc.y = y + 18;
  };
  tableHeader();
  stats.students.forEach((s, i) => {
    const cells = [
      String(i + 1), s.fullName + (s.inRoster ? '' : ' *'), `${s.percent}%`, s.grade.label, `${s.minutes} м`,
      s.blurCount ? `${s.blurCount} / ${fmtMin(s.blurMs)}` : '0',
      s.weak.length ? s.weak.slice(0, 5).map((t) => `${t.lesson} (${t.percent}%)`).join(', ') + (s.weak.length > 5 ? ` и ещё ${s.weak.length - 5}` : '') : '—',
    ];
    doc.font('R').fontSize(8);
    const h = Math.max(...cells.map((c, j) => doc.heightOfString(c, { width: cols[j].w - 6 }))) + 8;
    if (doc.y + h > bottom()) { doc.addPage(); tableHeader(); }
    const y = doc.y;
    let x = L;
    cells.forEach((c, j) => {
      const color = j === 2 ? colorFor(s.percent) : j === 3 ? gradeColor(s.grade.short) : j === 5 && s.flags.length ? C.bad : C.ink;
      doc.font(j === 2 || j === 1 ? 'B' : 'R').fontSize(8).fillColor(color).text(c, x + 3, y + 4, { width: cols[j].w - 6, align: cols[j].align || 'left' });
      x += cols[j].w;
    });
    doc.moveTo(L, y + h).lineTo(L + W, y + h).lineWidth(0.5).strokeColor(C.line).stroke();
    doc.y = y + h + 1;
  });
  if (!stats.students.length) para('Нет завершённых попыток.', { color: C.muted });
  if (stats.students.some((s) => !s.inRoster)) { doc.moveDown(0.3); para('* — ФИО не найдено в списке группы (возможна опечатка при вводе).', { color: C.muted, size: 8 }); }
  if (stats.students.some((s) => s.flags.length)) para('Красным в колонке «Вне вкладки» отмечены частые уходы со страницы теста (≥ 5 раз или ≥ 3 мин). Это повод перепроверить знания устно, а не доказательство списывания.', { color: C.muted, size: 8 });

  if (stats.rosterCount) {
    h2(`Не сдавали тестирование: ${stats.absentCount}`, 'Ученики из списка группы, которые не вошли в тест по своему ФИО или вошли, но не начали. Результат — «не сдавал».');
    if (!stats.absent.length) para('Все ученики из списка прошли тестирование.', { color: C.good });
    stats.absent.forEach((r, i) => { ensure(14); para(`${i + 1}. ${r.name}${r.status === 'not_started' ? ' — вошёл, но не начал' : ''}`, { size: 9 }); });
  }

  // ── Сложные вопросы
  h2('Самые сложные задания', 'Процент — средняя доля баллов, набранная группой. Частый неверный ответ помогает понять, в чём именно ошибка.');
  const hard = stats.questionStats.slice(0, 15);
  for (const q of hard) {
    doc.font('R').fontSize(8.5);
    const sub = q.type === 'code'
      ? `Чаще всего не выполнено: ${(q.checks || []).filter((c) => c.rate < 60).map((c) => `${c.label} (${c.rate}%)`).slice(0, 3).join('; ') || '—'}`
      : `Правильно: ${q.expected}${q.commonWrong ? `\nЧастый неверный ответ (${q.commonWrong.count}): ${q.commonWrong.answer}` : ''}`;
    const textH = doc.heightOfString(q.text, { width: W - 60 }) + doc.font('R').fontSize(7.5).heightOfString(sub, { width: W - 60 }) + 12;
    ensure(textH);
    const y = doc.y;
    doc.font('B').fontSize(13).fillColor(colorFor(q.rate)).text(`${q.rate}%`, L, y, { width: 50 });
    doc.font('R').fontSize(7).fillColor(C.muted).text(`урок ${q.lesson} · ${LEVELS[q.level].short.toLowerCase()}`, L, y + 16, { width: 52 });
    doc.font('B').fontSize(8.5).fillColor(C.ink).text(q.text, L + 60, y, { width: W - 60 });
    doc.font('R').fontSize(7.5).fillColor(C.muted).text(sub, L + 60, doc.y + 1, { width: W - 60 });
    doc.y = Math.max(doc.y, y + 26) + 6;
  }
  if (!hard.length) para('Нет данных.', { color: C.muted });

  // ── Карточки учеников
  if (stats.students.length) {
    ensure(260);
    h2('Индивидуальные результаты', 'Для каждого ученика: процент по каждому уроку и невыполненные требования практики — готовый план, что повторить.');
  }
  for (const s of stats.students) {
    const failedLines = s.failedChecks.reduce((n, f) => n + Math.min(f.missed.length, 4) + 1, 0);
    const need = 34 + Math.ceil(13 / 2) * 14 + 16 + failedLines * 11;
    ensure(Math.min(need, 420));
    const y0 = doc.y;
    doc.roundedRect(L, y0, W, 26, 6).fill(C.soft);
    doc.font('B').fontSize(10.5).fillColor(C.ink).text(s.fullName, L + 10, y0 + 7, { width: W - 210 });
    doc.font('B').fontSize(10.5).fillColor(colorFor(s.percent)).text(`${s.percent}% · ${s.grade.label}`, L + W - 200, y0 + 7, { width: 190, align: 'right' });
    doc.y = y0 + 32;
    doc.font('R').fontSize(7.5).fillColor(C.muted).text(
      `Баллы: ${s.points} из ${s.maxPoints} · ответов: ${s.answered} из ${s.total} · время: ${s.minutes} мин (${REASONS[s.reason] || '—'}) · уходов со вкладки: ${s.blurCount} (${fmtMin(s.blurMs)})${s.overrides ? ` · ручных правок оценки: ${s.overrides}` : ''}`,
      L, doc.y, { width: W },
    );
    doc.moveDown(0.4);
    const colW = (W - 16) / 2;
    const top = doc.y;
    s.topics.forEach((t, i) => {
      const x = L + (i % 2) * (colW + 16);
      const y = top + Math.floor(i / 2) * 14;
      doc.font('R').fontSize(7.5).fillColor(C.ink).text(`${t.lesson}. ${t.title}`, x, y, { width: colW - 90, height: 10, ellipsis: true });
      bar(x + colW - 86, y + 2, 52, 6, t.percent);
      doc.font('B').fontSize(7.5).fillColor(colorFor(t.percent)).text(`${t.percent}%`, x + colW - 30, y, { width: 30, align: 'right' });
    });
    doc.y = top + Math.ceil(s.topics.length / 2) * 14 + 4;
    const lv = s.byLevel || {};
    doc.font('R').fontSize(7.5).fillColor(C.muted).text(`База ${lv[1]?.percent ?? 0}% · Чтение кода ${lv[2]?.percent ?? 0}% · Анализ ${lv[3]?.percent ?? 0}% · Практика ${lv[4]?.percent ?? 0}%`, L, doc.y, { width: W });
    if (s.failedChecks.length) {
      doc.moveDown(0.3);
      for (const f of s.failedChecks) {
        ensure(24);
        doc.font('B').fontSize(7.5).fillColor(C.ink).text(`${f.title} — ${f.points} из ${f.max}${f.empty ? ' (не приступал)' : ''}`, L, doc.y, { width: W });
        if (!f.empty) for (const m of f.missed.slice(0, 4)) doc.font('R').fontSize(7.2).fillColor(C.muted).text(`— ${m}`, L + 8, doc.y, { width: W - 8 });
        if (!f.empty && f.missed.length > 4) doc.font('R').fontSize(7.2).fillColor(C.muted).text(`… и ещё ${f.missed.length - 4}`, L + 8, doc.y, { width: W - 8 });
      }
    }
    doc.moveDown(0.9);
  }

  // ── Методика
  h2('Как считались результаты');
  const method = [
    `Тест построен от простого к сложному: ${stats.bank.perLevel[1]} вопросов на базовые понятия (1 балл), ${stats.bank.perLevel[2]} — на чтение кода (2 балла), ${stats.bank.perLevel[3]} — на анализ и поиск ошибок (3 балла), ${stats.bank.perLevel[4]} практических заданий с написанием HTML/CSS-кода (по 10 баллов). Всего ${stats.bank.points} баллов, охвачены все уроки 1–14.`,
    'Проверка автоматическая и одинаковая для всех. В вопросах с несколькими ответами каждый лишний выбранный вариант снимает столько же, сколько даёт верный, — угадывание «всё подряд» не приносит баллов. В заданиях на порядок случайная расстановка оценивается в 0.',
    'Практические задания проверяются по списку критериев (каждый — равная доля 10 баллов): разбирается написанный учеником HTML и CSS, вычисляется итоговое значение свойств с учётом специфичности, порядка правил и @media.',
    `Каждому ученику вопросы внутри части и варианты ответов перемешаны, правильные ответы не передаются в браузер. Время ограничено таймером на сервере (${stats.session.durationMin} мин): по его истечении тест закрывается автоматически, засчитываются сохранённые ответы.`,
    'Вход — по общему коду группы и ФИО ученика как в паспорте. Ученики из списка группы, не прошедшие тест, получают статус «не сдавал». Повторная попытка невозможна.',
    `Фиксируются уходы со вкладки теста и вставка больших фрагментов текста. Ручных корректировок оценок преподавателем: ${stats.overridesTotal}.`,
  ];
  for (const m of method) { ensure(30); para(m, { size: 8.5 }); doc.moveDown(0.35); }

  // ── Нумерация страниц
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const oldBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.font('R').fontSize(7.5).fillColor(C.faint)
      .text(`${stats.session.title} · стр. ${i + 1} из ${range.count}`, L, doc.page.height - 32, { width: W, align: 'center', lineBreak: false });
    doc.page.margins.bottom = oldBottom;
  }
  doc.end();
  return doc;
}
