// Учебный мини-курс для тестов движка: два урока, тестирование, урок повторения и резерв. Тема: чай (движку всё равно, про что курс).
export function mini() {
  const scene = (id, skill, role, minutes, must = true, more = {}) => ({ id, skills: [skill], role, type: role === 'check' ? 'quiz' : 'theory', minutes, must, title: 'Экран ' + id, ...more });
  const choice = (id, skill) => ({ id, skill, type: 'choice', text: 'Вопрос ' + id, options: ['да', 'нет', 'иногда'], correct: 0, explain: 'Потому что да.' });
  return {
    course: {
      id: 'tea', title: 'Чай с нуля',
      lesson: { minutes: 90, test: 10, break: 10, practiceMin: 30 },
      week: 3, total: 5,
      memory: { days: [7, 21, 63, 189] },
      daily: { minutes: 10 },
      tracks: [{ id: 'tea', name: 'Чай' }],
      blocks: [{ n: 1, title: 'Чай', tracks: ['tea'] }],
      roadmap: ['tea/01..02', 'exam t1', 'review t1', 'reserve 1'],
      exams: { t1: { title: 'Тестирование 1. Чай', lessons: ['tea/01..02'] } },
    },
    skills: [
      { id: 'tea.water', title: 'Вода для чая', can: 'Называет температуру воды для зелёного чая', kind: 'fact', needs: [] },
      { id: 'tea.pot', title: 'Заварник', can: 'Выбирает заварник по объёму', kind: 'rule', needs: ['tea.water'] },
      { id: 'tea.brew', title: 'Заваривание', can: 'Пишет порядок заваривания по шагам', kind: 'do', needs: ['tea.pot'] },
    ],
    lessons: [
      {
        id: 'tea/01', name: 'Чай #1', title: 'Вода и заварник', skills: ['tea.water', 'tea.pot'],
        scenes: [
          scene('hook', 'tea.water', 'hook', 2, false), scene('water', 'tea.water', 'model', 6), scene('water-check', 'tea.water', 'check', 3, false),
          scene('pot', 'tea.pot', 'model', 8), scene('pot-demo', 'tea.pot', 'demo', 6), scene('pot-check', 'tea.pot', 'check', 4, false), scene('sum', 'tea.pot', 'sum', 3, false),
        ],
        items: [choice('w1', 'tea.water'), choice('w2', 'tea.water'), choice('p1', 'tea.pot'), choice('p2', 'tea.pot')],
        practice: [{ id: 'guided', step: 'guided', minutes: 15, title: 'Завариваем вместе с подсказками' }, { id: 'solo', step: 'solo', minutes: 20, title: 'Чай для гостей' }],
      },
      {
        id: 'tea/02', name: 'Чай #2', title: 'Заваривание', skills: ['tea.brew'],
        scenes: [scene('brew', 'tea.brew', 'model', 10), scene('brew-check', 'tea.brew', 'check', 4, false)],
        items: [
          { id: 'b1', skill: 'tea.brew', type: 'order', text: 'Соберите порядок', lines: ['Вскипятить воду', 'Прогреть заварник', 'Залить чай'], explain: 'Сначала вода.' },
          { id: 'b2', skill: 'tea.brew', type: 'write', text: 'Напишите первый шаг', accept: ['Вскипятить воду'], reject: ['Залить чай'], explain: 'Без воды чая нет.' },
        ],
        practice: [{ id: 'solo', step: 'solo', minutes: 30, title: 'Свой рецепт' }],
      },
    ],
  };
}

// Тот же курс с третьим уроком и сборным тестированием: t2 проверяет новый урок 3 и повторяет уроки 1–2
export function mini2() {
  const s = mini();
  s.course.total = 8;
  s.course.roadmap = ['tea/01..02', 'exam t1', 'review t1', 'tea/03', 'exam t2', 'review t2', 'reserve 1'];
  s.course.exams.t2 = { title: 'Тестирование 2. Подача + чай', lessons: ['tea/03'], again: ['tea/01..02'] };
  s.skills.push({ id: 'tea.serve', title: 'Подача', can: 'Подаёт чай гостям по порядку', kind: 'rule', needs: ['tea.brew'] });
  const q = (id) => ({ id, skill: 'tea.serve', type: 'choice', text: 'Вопрос ' + id, options: ['да', 'нет', 'иногда'], correct: 0, explain: 'Потому что да.' });
  s.lessons.push({
    id: 'tea/03', name: 'Чай #3', title: 'Подача', skills: ['tea.serve'],
    scenes: [{ id: 'serve', skills: ['tea.serve'], role: 'model', type: 'theory', minutes: 9, must: true, title: 'Подача' }],
    items: [q('s1'), q('s2'), q('s3')],
    practice: [{ id: 'solo', step: 'solo', minutes: 30, title: 'Чай для гостей' }],
  });
  return s;
}
