// Дом ученика (24.11, docs/UX.md §5ч, SPEC.md 7.11): по шагам ученика — этап стройки (из 200) и ступень дохода.
// Шаг — то, что ученик сделал сам: был на уроке (или догнал тестом), сдал тест урока, сдал ДЗ. Рисунок — web/app/house.js.
import * as practice from './practice.js';
import { isIntro } from './program.js';

export const STAGES = 200;
// картинки цели, из которых выбирает ученик (docs/UX.md §5э): рисунки и слова — web/app/goals.js, ключи те же
export const KINDS = ['house', 'car', 'peak'];
const START = 2;   // участок и табличка есть сразу: путь, начатый «не с нуля», доводят до конца чаще (Nunes, Drèze, 2006)
// дому хватает трёх шагов из четырёх: несколько несданных ДЗ не делают цель недостижимой. 27.12 проверку получили ДЗ React, Node и Nest,
// шагов в курсе стало 259 вместо 220; доля была 0.91, стала 0.77: шагов до цели нужно столько же (200), и шаг — это по-прежнему этап
const NEED = 0.77;

const here = (a) => a.status === 'present' || a.status === 'partial';

// Шаги одного урока. l — урок из программы группы, row — строка «ученик на уроке» (или её нет), hwTotal — шагов в ДЗ (0 — автопроверки нет).
// hw: доля сданных шагов ДЗ; null — у урока нет автопроверки, шаг не считается. test: null — вводное занятие, теста у него нет (27.12)
export function lessonSteps(l, row, hwTotal) {
  if (l.done && l.source === 'start') return { lesson: 1, test: isIntro(l.id) ? null : 1, hw: hwTotal ? 1 : null }; // пройдено до платформы — засчитано целиком
  const test = isIntro(l.id) ? null : row?.test?.passed ? 1 : 0;
  // был на уроке; не был — догнал тестом; записи о присутствии нет (вели без трансляции, пришёл в группу позже) — урок засчитан
  const lesson = row?.att ? (here(row.att) ? 1 : test || 0) : l.done ? 1 : 0;
  const hw = row?.practice?.homework; // total попытки: домашнее могли переделать, у сданного прежнего шагов было другое число (01.01)
  return { lesson, test, hw: hwTotal ? Math.min(1, (hw?.best || 0) / Math.min(hwTotal, hw?.total || hwTotal)) : null };
}

// Этап дома: доля сделанных шагов всего курса. p — программа группы, rows — уроки ученика (summary.studentLessons)
const stepsOf = (s) => 1 + (s.test !== null) + (s.hw !== null); // сколько шагов у урока
const stageAt = (earned, max) => Math.min(STAGES, START + Math.floor((STAGES - START) * earned / (NEED * max)));
export function houseOf(p, rows, hwTotalOf = (id) => practice.checkedOf(practice.available(id).homework)) {
  const by = new Map(rows.map((r) => [r.lessonId, r]));
  const steps = {};
  let earned = 0, max = 0;
  for (const t of p.tracks) for (const l of t.lessons) {
    const s = steps[l.id] = lessonSteps(l, by.get(l.id), hwTotalOf(l.id));
    if (t.id === 'plus') continue; // уроки по выбору сверх курса: цель собирают 88 уроков, от выбора группы картинка не меняется (02.01)
    earned += s.lesson + (s.test || 0) + (s.hw || 0);
    max += stepsOf(s);
  }
  // ends — этап, на котором картинка окажется, когда сделаны все шаги уроков по этот включительно (страница «Путь»: картинка на конец блока)
  let upTo = 0;
  const ends = {};
  for (const t of p.tracks) for (const l of t.lessons) { if (t.id !== 'plus') upTo += stepsOf(steps[l.id]); ends[l.id] = stageAt(upTo, max); }
  return { stage: stageAt(earned, max), of: STAGES, steps, ends };
}

// Сколько зарабатывают с такими навыками: ориентир по открытым вакансиям Бишкека (docs/UX.md §5ч, источники [67]–[70]), не обещание.
// after — блок курса, после которого ступень достигнута; exp — ступени после курса, с опытом работы.
// pay: null — цифру не показываем, вместо неё note: надёжной цифры нет (разовые заказы) или она ждёт проверки Кирилла
// (24.11 скрыты: стажёр — объявления прошлых лет, Junior Fullstack — допущение; docs/STATUS.md). Цифры утверждает Кирилл: это слова школы ученикам.
// В числах — неразрывные пробелы: «35 000 сом» не рвётся между строк.
export const INCOME = {
  asOf: 'ноябрь 2026',
  source: 'открытые вакансии dev.kg и hh.kg, Бишкек',
  rungs: [
    { after: 'b1', title: 'Вёрстка страниц на заказ', pay: null, note: 'первые разовые заказы' },
    { after: 'b2', title: 'Стажёр во frontend', pay: null, note: 'зарплату уточняем' },
    { after: 'b3', title: 'Junior Frontend-разработчик', pay: 'от 35 000 сом в месяц' },
    { after: 'b4', title: 'Junior Fullstack-разработчик', pay: null, note: 'зарплату уточняем' },
    { exp: '1–3 года работы', title: 'Разработчик с опытом', pay: '50 000–80 000 сом в месяц' },
    { exp: '3–5 лет работы', title: 'Опытный разработчик', pay: 'от 100 000 сом в месяц' },
  ],
};

// Ступень ученика — по блокам, которые его группа прошла целиком; у следующих — сколько уроков осталось
export function incomeOf(p) {
  let left = 0, now = -1;
  const rungs = INCOME.rungs.map((r, i) => {
    const b = r.after ? p.blocks.find((x) => x.id === r.after) : null;
    if (b) { left += b.total - b.done; if (!left) now = i; }
    return { title: r.title, pay: r.pay, note: r.note || '', when: b ? `после блока «${b.title}»` : 'после курса, ' + r.exp, left: b ? left : null, block: b ? b.id : null };
  });
  return { now, rungs, asOf: INCOME.asOf, source: INCOME.source };
}
