// Состояние группы с одного взгляда (22.11, docs/UX.md §5у): каждая строка — оценка цветом и словом (цвет не единственный признак, WCAG 1.4.1).
// state: ok — хорошо, warn — присмотреться, bad — надо действовать, none — данных нет.

// «Ходят»: ниже порога из настроек (presentPercent) — плохо; до 90% — присмотреться: пропуск каждого 10-го занятия —
// «хроническое отсутствие» (Balfanz, Byrnes, 2012; так считают 44 штата США)
export function presenceState(percent, threshold) {
  if (percent === null || percent === undefined) return { state: 'none', word: 'нет занятий' };
  if (percent < threshold) return { state: 'bad', word: 'ниже порога' };
  if (percent < 90) return { state: 'warn', word: 'пропускают' };
  return { state: 'ok', word: 'ходят' };
}

// «Учатся»: доля уроков, тест которых сдан (границы — те же, что у слабых тем и графиков кабинета: 60 и 80)
export function testsState(percent) {
  if (percent === null || percent === undefined) return { state: 'none', word: 'тестов ещё нет' };
  if (percent < 60) return { state: 'bad', word: 'не справляются' };
  if (percent < 80) return { state: 'warn', word: 'есть пробелы' };
  return { state: 'ok', word: 'справляются' };
}

// «По программе»: фактический темп медленнее расписания больше чем на четверть — присмотреться;
// данных меньше 2 недель (basis = schedule) — темп взят из расписания, оценивать нечего
export function paceState(pace) {
  if (!pace || !pace.planned) return { state: 'none', word: 'нет расписания' };
  if (pace.basis === 'fact' && pace.perWeek < pace.planned * 0.75) return { state: 'warn', word: 'медленнее расписания' };
  return { state: 'ok', word: 'по плану' };
}

export const careState = (n) => (n ? { state: 'bad', word: n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'ученик' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'ученика' : 'учеников') } : { state: 'ok', word: 'никого' });
