/* React #17. Командный хакатон: старт */
(() => {
  // доска: карточка → [колонка, кто]; колонки: todo, doing, review, done, later
  const TASKS = ['Каркас', 'Данные', 'Список', 'Форма', 'Отметка', 'Страница', 'Статистика', 'Тема'];
  const B = [
    { at: '0:00', cards: { 'Каркас': ['todo', 'К'], 'Данные': ['todo', 'Д'], 'Список': ['todo', 'С'], 'Форма': ['todo', 'Ф'], 'Отметка': ['todo', 'Д'], 'Страница': ['todo', 'С'], 'Статистика': ['todo', 'С'], 'Тема': ['todo', 'Ф'] }, git: [],
      say: 'План: все задачи — в «Нужно сделать». У каждой — хозяин. Капитан (К) делает каркас, остальные пока читают ТЗ и рисуют экраны.', term: 'backlog — список задач' },
    { at: '0:30', cards: { 'Каркас': ['done', 'К'], 'Данные': ['todo', 'Д'], 'Список': ['todo', 'С'], 'Форма': ['todo', 'Ф'], 'Отметка': ['todo', 'Д'], 'Страница': ['todo', 'С'], 'Статистика': ['todo', 'С'], 'Тема': ['todo', 'Ф'] }, git: ['каркас'],
      say: 'Каркас в main: маршруты, папки pages / features / shared, сервер. Теперь все могут работать параллельно — каждый в своей ветке.', term: 'skeleton — каркас' },
    { at: '1:00', cards: { 'Каркас': ['done', 'К'], 'Данные': ['doing', 'Д'], 'Список': ['doing', 'С'], 'Форма': ['doing', 'Ф'], 'Отметка': ['todo', 'Д'], 'Страница': ['todo', 'С'], 'Статистика': ['todo', 'С'], 'Тема': ['todo', 'Ф'] }, git: ['каркас'],
      say: 'Три ветки сразу: feature/data, feature/list, feature/form. Правило: у человека одна задача «в работе» — доделай, потом бери новую.', term: 'WIP limit — лимит' },
    { at: '1:30', cards: { 'Каркас': ['done', 'К'], 'Данные': ['done', 'Д'], 'Список': ['review', 'С'], 'Форма': ['review', 'Ф'], 'Отметка': ['doing', 'Д'], 'Страница': ['todo', 'С'], 'Статистика': ['todo', 'С'], 'Тема': ['todo', 'Ф'] }, git: ['каркас', 'данные'],
      say: 'Данные слиты. Список и Форма — на ревью: товарищ смотрит Pull Request, проверяет npm run check и пробует в браузере.', term: 'code review — ревью' },
    { at: '2:00', cards: { 'Каркас': ['done', 'К'], 'Данные': ['done', 'Д'], 'Список': ['done', 'С'], 'Форма': ['done', 'Ф'], 'Отметка': ['done', 'Д'], 'Страница': ['doing', 'С'], 'Статистика': ['doing', 'С'], 'Тема': ['doing', 'Ф'] }, git: ['каркас', 'данные', 'список', 'форма ⚠', 'отметка'], conflict: true,
      say: 'Форма и Список правили один файл — конфликт при слиянии. Решили вместе за 5 минут. Поэтому страницы — в разных файлах.', term: 'merge conflict' },
    { at: '2:30', cards: { 'Каркас': ['done', 'К'], 'Данные': ['done', 'Д'], 'Список': ['done', 'С'], 'Форма': ['done', 'Ф'], 'Отметка': ['done', 'Д'], 'Страница': ['done', 'С'], 'Статистика': ['done', 'С'], 'Тема': ['later', 'Ф'] }, git: ['каркас', 'данные', 'список', 'форма', 'отметка', 'страница', 'статистика'],
      say: 'За 30 минут до конца — стоп новым задачам. Тему не успели — в «Потом», это нормально. Путь пользователя работает целиком — это MVP.', term: 'scope cut — урезать объём' },
  ];
  const COLS = [['todo', 'Нужно сделать'], ['doing', 'В работе'], ['review', 'Ревью'], ['done', 'Готово'], ['later', 'Потом']];

  window.LESSON = {
    track: 'react', n: 17, title: 'Командный хакатон: старт',
    methods: ['useQuery', 'useMutation', 'useParams', 'useSearchParams', 'useNavigate', 'useHabits', 'useAddHabit', 'useCheckIn', 'useTitle', 'useDebounce', 'useTheme'],
    materials: {
      joint: { title: 'Старт проекта: каркас «Привычки»', files: ['src/App.tsx', 'src/shared/server.ts', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Фича по шаблону: управление привычкой', files: ['src/TASK.ts', 'src/features/habits/api.ts', 'src/pages/HabitPage.tsx', 'src/shared/server.ts'] },
      homework: { title: 'Домашнее задание: проект команды', files: ['src/TASK.ts', 'PROJECT.md', 'src/pages/Layout.tsx', 'src/shared/server.ts'] },
    },
    platform: {
      homework: `«Проект команды»

Команда доводит свой проект до MVP к Demo Day. Пример в ТЗ — трекер «Привычки» после слияния веток: заголовки вкладок, счётчик «сегодня» в шапке, поиск с задержкой, сортировка в адресе, полоски прогресса, «Новая неделя» с подтверждением, тема через контекст. Команды с другой темой делают те же пункты по чек-листу PROJECT.md.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. ТЗ — в src/TASK.ts, код — в файлах проекта (pages, features, shared).
5. Проверка типов: npm run check — 0 ошибок.
6. Заполните PROJECT.md: команда, роли, готово / потом, путь пользователя.

Что нужно сделать (10 шагов):
• хуки useTitle и useDebounce в shared/hooks;
• счётчик «сегодня» в шапке из общего кэша;
• поиск, сортировка и фильтр в адресе вместе;
• статистика с полосками и «Новая неделя» (мутация + диалог);
• тема через контекст, проверка после F5, PROJECT.md.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентации React #1–16 или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Проект<br><span>командой</span>',
      sub: 'Всё из React #1–16 в одном приложении: страницы, данные с сервера, мутации, формы, контекст. Работаем как в настоящей команде — ветки, ревью, доска задач.',
      pills: ['структура', 'ветки', 'ревью', 'Definition of Done', 'доска задач', 'MVP'],
      console: [['npm run check', '0 ошибок', 'boolean'], ['git checkout -b', 'feature/form', 'string'], ['PR', 'ревью ✓', 'element'], ['до демо', '1 урок', 'number']],
      input: 'git checkout -b feature/list',
      caption: 'team project',
    },
    end: {
      h1: 'Работает путь —<br><em>готов к демо.</em>',
      p: 'Одинаковая структура у всех, хуки данных в features, страницы только собирают. Каждый — в своей ветке, в main — после ревью. За полчаса до конца — стоп новым задачам. Дома — довести MVP по PROJECT.md.',
      tags: ['pages / features / shared', 'feature/<имя>', 'Pull Request + ревью', 'Definition of Done', 'стоп за 30 минут'],
      next: 'Demo Day — защита Frontend MVP.',
    },

    views: {
      // Доска задач команды и ветка main
      sprint(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, B.length - 1)), t = B[i];
        const col = ([k, label]) => '<div class="sp-col ' + k + '"><span class="caps">' + label + '</span>' + TASKS.filter((n) => t.cards[n][0] === k).map((n) => '<div class="sp-card"><b>' + n + '</b><i>' + t.cards[n][1] + '</i></div>').join('') + '</div>';
        const git = '<div class="sp-git"><span class="caps">main</span><div class="sp-line">' + (t.git.length ? t.git.map((g) => '<div class="sp-commit' + (g.includes('⚠') ? ' bad' : '') + '"><i></i><span>' + h.esc(g) + '</span></div>').join('') : '<em>пусто</em>') + '</div></div>';
        const steps = B.map((b, k) => '<span class="' + (k === i ? 'on' : k < i ? 'past' : '') + '">' + b.at + '</span>').join('');
        return '<div class="sp-wrap"><div class="sp-top"><div class="sp-time">' + steps + '</div>' + h.stepButtons(i, B.length) + '</div>'
          + '<div class="sp-board">' + COLS.map(col).join('') + '</div>' + git
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что делать?', cols: 4,
        items: [['двое правят App.tsx', 'страницы — в разные файлы', 'string'], ['PR без проверки', '✗ сначала npm run check', 'error'], ['фича «почти готова» за 20 минут', 'в «Потом»', 'string'], ['конфликт при merge', 'решать вместе, вслух', 'boolean'],
          ['все ждут каркас', 'читать ТЗ, рисовать экраны', 'string'], ['ключи запросов разные у всех', 'habitKeys в одном месте', 'element'], ['красное в консоли на демо', '✗ показываем без ошибок', 'error'], ['задача без хозяина', 'не сделается', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Старт', minutes: 2, notes: 'React #17 — командный хакатон. На React #8 был MVP на хуках. Теперь — всё: Router, React Query, мутации, контекст. Сегодня: 20 минут каркас вместе, потом команды. React #18 — защита.' },
      { type: 'cards', tag: 'темы', section: 'Старт', title: 'Темы <em>проекта</em>', lead: 'Одна тема на команду. Требования одинаковые — чек-лист в PROJECT.md.', minutes: 3,
        cards: [
          ['✅ Привычки', 'пример в ТЗ', 'список · отметки · статистика', 'Цели на неделю, отметка «сегодня», прогресс.', 'весь код — в материалах', '#2caf8b'],
          ['🍽 Столики', 'бронирование', 'столики · время · мои брони', 'Свободные слоты, бронь, отмена брони.', 'конфликт времени — ошибка сервера', '#f2a33a'],
          ['📚 Библиотека', 'выдача книг', 'книги · выдать · вернуть', 'Каталог, «мои книги», статистика чтения.', 'нельзя выдать дважды', '#7956f7'],
          ['🛍 Маркет', 'мини-магазин', 'товары · корзина · заказы', 'Каталог, корзина, оформление, админка товаров.', 'остатки на складе', '#61dafb'],
        ],
        notes: 'Сервер у каждой темы — такой же server.ts: задержка, localStorage, лог запросов.' },
      { type: 'theory', tag: 'структура', section: 'Архитектура', title: 'Структура — <em>одна на всех</em>', lead: 'Открыл чужой код — сразу знаешь, где что лежит.', minutes: 5,
        code: 'src/\n  App.tsx                маршруты — и всё\n  pages/                 страницы: собирают компоненты\n    HabitsPage.tsx\n    StatsPage.tsx\n  features/              фичи: данные + компоненты\n    habits/\n      api.ts             useHabits, useAddHabit, useCheckIn\n      AddHabitForm.tsx\n    theme/\n      ThemeContext.tsx\n  shared/                общее: server, ErrorBoundary, hooks\n    hooks/useTitle.ts',
        items: [['pages', 'Тонкие: берут хуки и компоненты фич, ничего не грузят сами.', 'pages'], ['features', 'Одна фича — одна папка. Её хозяин — один человек.', 'feature folders'], ['shared', 'То, что нужно всем: сервер, ловушка, хуки.', 'shared kernel']],
        notes: 'Это упрощённый Feature-Sliced Design — так организуют большие React-проекты.' },
      { type: 'theory', tag: 'данные', section: 'Архитектура', title: 'Данные фичи — <em>в одном файле</em>', lead: 'Ключи, запросы и мутации рядом — меньше ошибок у команды.', minutes: 4,
        code: '// features/habits/api.ts\nexport const habitKeys = { all: ["habits"] as const };\n\nexport function useHabits<T = Habit[]>(select?: (l: Habit[]) => T) {\n  return useQuery({ queryKey: habitKeys.all, queryFn: getHabits,\n    select });\n}\n\nexport function useAddHabit() {\n  const qc = useQueryClient();\n  return useMutation({ mutationFn: addHabit,\n    onSuccess: () => qc.invalidateQueries({ queryKey: habitKeys.all }),\n  });\n}\n// страница:\nconst today = useHabits((l) => l.filter((h) => h.doneToday).length);',
        items: [['Ключи', 'Один объект habitKeys — ни у кого не будет опечатки.', 'query key factory'], ['select', 'Шапка, статистика, страница — один кэш, разные срезы.', 'select'], ['Хук на действие', 'useAddHabit, useCheckIn — страница не знает про кэш.', 'encapsulation']],
        notes: 'Покажите: отметка на списке сразу меняет счётчик в шапке — без props и контекста.' },
      { type: 'sprint', tag: 'доска', section: 'Как работаем', title: 'Доска <em>команды</em>', lead: 'Нажимайте «Следующий шаг»: день хакатона по часам.', minutes: 5, steps: B.length, notes: 'Главное: каркас первым, одна задача в работе на человека, ревью перед main, стоп за 30 минут.' },
      { type: 'theory', tag: 'git', section: 'Как работаем', title: 'Ветка → PR → <em>ревью</em>', lead: 'В main попадает только то, что посмотрел второй человек.', minutes: 4,
        code: 'git checkout main && git pull           // свежий main\ngit checkout -b feature/stats           // своя ветка\n// …работа, маленькие коммиты…\ngit add . && git commit -m "Статистика: полоски прогресса"\ngit push -u origin feature/stats\n// GitHub → Pull Request → ревьюер:\n//   ✓ npm run check — 0 ошибок\n//   ✓ в браузере работает путь пользователя\n//   ✓ в консоли нет красного\n// → Merge → все делают git pull',
        items: [['Маленькие PR', 'Одна фича — один PR. Легко смотреть.', 'small PRs'], ['Ревью', 'Не «найти виноватого», а второй взгляд.', 'code review'], ['Конфликт', 'git показывает обе версии — выбрать вместе.', 'merge conflict']],
        notes: 'Если команда ещё боится git — капитан сливает вручную, но ветки всё равно у каждого.' },
      { type: 'cards', tag: 'готово', section: 'Как работаем', title: 'Definition of <em>Done</em>', lead: 'Задача «готова», только если выполнено всё.', minutes: 2,
        cards: [
          ['Работает', 'в браузере', 'путь пользователя', 'Кликнули по шагам — всё отвечает, ничего не висит.', 'не «у меня работало»', '#2caf8b'],
          ['Без ошибок', 'чисто', 'npm run check · Console', '0 ошибок TypeScript, ни одной красной строки.', 'warning — тоже повод', '#61dafb'],
          ['Все состояния', 'UX', 'загрузка · ошибка · пусто', 'Пользователь понимает, что происходит.', 'React #5', '#f2a33a'],
          ['Посмотрели', 'ревью', 'Pull Request', 'Второй человек проверил и одобрил.', 'потом — в main', '#7956f7'],
        ],
        notes: 'Распечатайте и повесьте — на демо будем проверять по этим пунктам.' },
      { type: 'guess', tag: 'ситуации', section: 'Закрепление', title: 'Что <em>делать</em>, если…', lead: 'Ситуации сегодняшнего дня. Кликните — ответ.', minutes: 3, notes: 'Главное: стоп новым задачам за 30 минут.' },
      { type: 'bugs', tag: 'сборка', section: 'Закрепление', title: 'Ошибки <em>командной</em> работы', lead: 'Что ломается, когда части собирают вместе.', minutes: 4, notes: 'Первая красная строка в консоли называет файл и строку.' },
      { type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Хакатон', title: 'Старт проекта: <em>каркас</em>', lead: 'Маршруты, api.ts, список, форма, отметка, страница, статистика, 404.', minutes: 25, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий — teacher/JOINT-GUIDE.md. Это общий скелет для всех команд.' },
      { type: 'practice', practice: 'solo', tag: 'команды', section: 'Хакатон', title: 'Фича <em>по шаблону</em>', lead: 'Пример фичи в чужом проекте: свои хуки, свой компонент, страница подключает.', minutes: 100, notes: 'Для тех, кто сделал практику урока раньше. Команды с другой темой делают свою фичу по образцу. Обходите столы каждые 15 минут.' },
      { type: 'summary', part: 'concepts', tag: 'чек-лист', section: 'Итог', title: 'Чек-лист <em>проекта</em>', lead: 'По нему — демо и домашка.', minutes: 2, notes: 'Пусть капитан сфотографирует.' },
      { type: 'summary', part: 'exceptions', tag: 'ловушки', section: 'Итог', title: 'Ловушки <em>командной работы</em>', lead: 'На этом теряют больше всего времени.', minutes: 2, notes: 'Спросите: «что из этого случилось у вас сегодня?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>команды</em>', lead: 'Так говорят на работе в продуктовой команде.', minutes: 2, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: проект команды по PROJECT.md. Следующий урок — Demo Day.' },
    ],

    bugs: [
      { title: 'Конфликт в App.tsx', problem: 'После слияния веток в App.tsx — маркеры конфликта.', ask: 'Какие строки нужны в итоге?', bad: '<<<<<<< HEAD\n<Route path="stats" … />\n=======\n<Route path="habits/:id" … />\n>>>>>>> feature/page', good: '// оставить ОБА маршрута\n<Route path="stats" … />\n<Route path="habits/:id" … />', why: 'git не знает, что нужны обе строки. Решайте вместе, проверьте в браузере.' },
      { title: 'Разные ключи', problem: 'Отметили привычку, а страница статистики показывает старое.', ask: 'Почему у двух частей разные кэши?', bad: '// у Данных: ["habits"]\n// у Статистики: ["habit-list"]\n// после отметки статистика старая', good: 'import { habitKeys } from "../features/habits/api";\nuseQuery({ queryKey: habitKeys.all, … })', why: 'Два ключа — два кэша. Ключи — в одном месте.' },
      { title: 'Страница грузит сама', problem: 'Страница статистики сама грузит данные — и показывает устаревшее после изменений.', ask: 'Чем плохо идти мимо кэша?', bad: 'function StatsPage() {\n  const [list, setList] = useState([]);\n  useEffect(() => { getHabits().then(setList); }, []);\n}', good: 'function StatsPage() {\n  const stats = useHabits((l) => …);\n}', why: 'Мимо кэша: лишний запрос и устаревшие данные после мутаций.' },
      { title: 'Импорт пропал', problem: 'После слияния сборка пишет «Failed to resolve import RenameForm».', ask: 'Что забыли сделать с файлом?', bad: '// после merge\nimport { RenameForm } from "../features/habits/RenameForm";\n// Failed to resolve import', good: 'git status   // какие файлы не добавлены\ngit add src/features/habits/RenameForm.tsx', why: 'Файл создали, но не закоммитили. Перед PR — git status.' },
      { title: 'Хук после return', problem: 'Страница привычки иногда ломается: React ругается на порядок хуков.', ask: 'Где должен стоять хук относительно return?', bad: 'if (!habit.data) return <p>Не найдено</p>;\nuseTitle(habit.data.title);', good: 'useTitle(habit.data?.title ?? "Привычка");\nif (!habit.data) return <p>Не найдено</p>;', why: 'Хуки — до раннего return, иначе порядок хуков меняется.' },
      { title: 'Фильтр стёр сортировку', problem: 'Выбрали фильтр — и сортировка пропала из адреса.', ask: 'Что делает setParams с остальными параметрами?', bad: 'setParams({ show: "done" });\n// ?sort=progress пропал', good: 'const next = new URLSearchParams(params);\nnext.set("show", "done");\nsetParams(next);', why: 'setParams заменяет все параметры (React #8).' },
    ],

    practice: {
      joint: {
        title: 'Каркас «Привычки»', files: 'src/App.tsx',
        tasks: [
          ['Каркас', 'Layout · маршруты', 'React #7'],
          ['Данные', 'api.ts · habitKeys', 'React #15'],
          ['Список', 'useHabits', 'страница'],
          ['Новая', 'useAddHabit', 'React #16'],
          ['Отметка', 'оптимистично', 'React #16'],
          ['Привычка', ':id + select', 'кэш'],
          ['Статистика', 'select', 'вычисления'],
          ['404 и ловушка', 'ErrorBoundary', 'React #14'],
        ],
      },
      solo: {
        title: 'Управление привычкой', files: 'src/TASK.ts',
        tasks: [
          ['Фильтр', '?show=', 'адрес'],
          ['Хук', 'useUpdateHabit', 'setQueryData'],
          ['Название', 'RenameForm', 'форма'],
          ['Цель', '− / +', 'мутация'],
          ['Удаление', 'useDeleteHabit', 'invalidate'],
          ['Диалог', 'ConfirmDialog', 'портал'],
          ['Уйти', 'navigate("/")', 'после успеха'],
          ['Пусто', 'empty state', 'UX'],
        ],
      },
    },

    glossary: [
      ['Структура проекта', 'project structure', '«структура»', 'pages · features · shared'],
      ['Папка фичи', 'feature folder', '«фича»', 'features/habits'],
      ['Фабрика ключей', 'query key factory', '«ключи»', 'habitKeys'],
      ['Доска задач', 'kanban board', '«канбан»', 'todo → done'],
      ['Лимит задач в работе', 'WIP limit', '«вип лимит»', 'одна на человека'],
      ['Ветка фичи', 'feature branch', '«фича-бранч»', 'feature/stats'],
      ['Запрос на слияние', 'pull request', '«пул реквест»', 'PR'],
      ['Ревью кода', 'code review', '«ревью»', 'второй взгляд'],
      ['Конфликт слияния', 'merge conflict', '«конфликт»', '<<<<<<< HEAD'],
      ['Критерии готовности', 'Definition of Done', '«ди-о-ди»', 'работает · чисто · ревью'],
      ['Урезать объём', 'scope cut', '«порезать скоуп»', 'в «Потом»'],
      ['Отложенные задачи', 'backlog', '«бэклог»', 'нужно сделать'],
      ['Интеграция', 'integration', '«интеграция»', 'слить ветки'],
      ['Владелец задачи', 'owner', '«оунер»', 'у каждой задачи'],
    ],

    summary: [
      ['Структура', 'folders', ['App — маршруты.', 'pages — собирают, features — делают.', 'shared — общее.']],
      ['Данные', 'api.ts', ['Ключи — в одном объекте.', 'Хук на запрос и на действие.', 'Страницы не трогают кэш.']],
      ['Страницы', 'Router', ['Список, :id, статистика, 404.', 'Фильтры — в адресе.', 'Ловушка вокруг Outlet.']],
      ['Изменения', 'mutations', ['Добавить — invalidate.', 'Изменить — setQueryData.', 'Отметить — оптимистично.']],
      ['Команда', 'git', ['Ветка на фичу.', 'PR + ревью перед main.', 'git pull перед новой задачей.']],
      ['Готово', 'DoD', ['Путь пользователя работает.', 'check — 0, консоль — чисто.', 'Загрузка, ошибка, пусто.']],
    ],
    exceptions: [
      'Каркас — первым, иначе все мешают друг другу.',
      'Одна задача «в работе» на человека.',
      'Разные ключи запросов — разные кэши и устаревшие данные.',
      'Страницы в разных файлах — меньше конфликтов.',
      'Перед PR: git status, npm run check, браузер.',
      'Конфликт — решать вместе и проверять в браузере.',
      'Хуки — до раннего return.',
      'setParams стирает другие параметры — копия URLSearchParams.',
      'За 30 минут до конца — только сборка и исправления.',
      'Не успели — в «Потом». Демо — того, что работает.',
    ],
  };
})();
