// Новые вопросы теста Git (20.11). Остальные — уроки Git из старого общего теста (engine/banks/b1/questions.js).
// Формат — как в b1: correct — индекс в исходном списке, ученику варианты перемешиваются.
export const QUESTIONS = [
  // ───────────────────────── Git #2. GitHub и Pages
  {
    id: 'g15-clone', topic: 't15', level: 1, type: 'single',
    text: 'Напарник хочет получить ваш репозиторий с GitHub на свой компьютер — вместе с историей коммитов. Какая команда?',
    options: [
      'git clone https://github.com/aigul/site.git',
      'git init https://github.com/aigul/site.git',
      'git push https://github.com/aigul/site.git',
      'git commit https://github.com/aigul/site.git',
    ],
    correct: 0,
  },
  {
    id: 'g15-pages-path', topic: 't15', level: 3, type: 'single',
    text: 'На компьютере сайт со стилями, а на GitHub Pages (адрес aigul.github.io/site/) — без стилей. Почему?',
    code: '<link rel="stylesheet" href="/style.css">',
    options: [
      'Путь от корня /style.css ведёт на aigul.github.io/style.css — нужен относительный ./style.css',
      'GitHub Pages не поддерживает CSS',
      'Нужно переименовать style.css в index.css',
      'Стили появятся только после git pull',
    ],
    correct: 0,
  },

  // ───────────────────────── Git #3. Работа в команде
  {
    id: 'g16-switch-c', topic: 't16', level: 1, type: 'text',
    text: 'Какой командой создать новую ветку feature/menu и сразу перейти в неё?',
    accept: ['git switch -c feature/menu', 'git checkout -b feature/menu', 'git switch --create feature/menu'],
    placeholder: 'команда целиком',
  },
  {
    id: 'g16-current', topic: 't16', level: 2, type: 'single',
    text: 'В какой ветке вы сейчас работаете?',
    code: '$ git branch\n* feature/contacts\n  main',
    options: ['feature/contacts', 'main', 'В обеих сразу', 'Ни в какой — нужен git init'],
    correct: 0,
  },

  // ───────────────────────── Git #4. Проект в паре
  {
    id: 'g17-split', topic: 't17', level: 1, type: 'single',
    text: 'Как двоим делать сайт из трёх страниц, чтобы почти не было конфликтов?',
    options: [
      'Заранее поделить файлы: каждый правит свои страницы',
      'Оба правят все файлы — кто быстрее',
      'Каждый делает свой сайт, потом склеить',
      'Работать в одной ветке main без веток',
    ],
    correct: 0,
  },
  {
    id: 'g17-invite', topic: 't17', level: 2, type: 'single',
    text: 'Напарник склонировал репозиторий капитана, но git push выдаёт «Permission denied». Почему?',
    options: [
      'Капитан не добавил его в Collaborators или он не принял приглашение',
      'Нужно использовать git push --force',
      'Нужен второй репозиторий',
      'Сначала нужно сделать git init',
    ],
    correct: 0,
  },
  {
    id: 'g17-fresh', topic: 't17', level: 2, type: 'single',
    text: 'Ваш Pull Request слили. Вы начинаете новую задачу. Что сделать сначала?',
    options: [
      'git switch main и git pull, потом новая ветка',
      'Продолжить в старой ветке',
      'git switch -c от старой ветки',
      'git push --force',
    ],
    correct: 0,
  },
  {
    id: 'g17-review', topic: 't17', level: 2, type: 'multi',
    text: 'Что проверяем на ревью страницы напарника? Выберите все.',
    options: [
      'Пути и регистр букв в ссылках и картинках',
      'alt у картинок и уровни заголовков',
      'Как страница выглядит на телефоне',
      'Сколько коммитов сделал напарник',
    ],
    correct: [0, 1, 2],
  },
  {
    id: 'g17-pages-branch', topic: 't17', level: 3, type: 'single',
    text: 'На GitHub Pages видна только половина страниц. В Settings → Pages выбрана ветка feature/home. Что исправить?',
    options: [
      'Выбрать ветку main — туда слито готовое',
      'Удалить репозиторий и создать заново',
      'Переименовать index.html',
      'Сделать git push --force в feature/home',
    ],
    correct: 0,
  },
  {
    id: 'g17-rejected', reserve: true, topic: 't17', level: 3, type: 'single',
    text: 'Вы делаете git push в общий main, а он отклонён (rejected): напарник уже отправил свои коммиты. Что правильно?',
    options: [
      'git pull, при конфликте решить его, затем git push',
      'git push --force — ваши изменения важнее',
      'Удалить папку и склонировать заново, свои правки потерять',
      'Подождать — push пройдёт сам',
    ],
    correct: 0,
  },
];

export const SKILLS = {
  'team-split': { topic: 't17', title: 'Деление работы в паре', advice: 'Каждый — свои файлы; общее (шапка, стили) — по договорённости заранее.' },
  'team-flow': { topic: 't17', title: 'Collaborators, свежий main, ревью', advice: 'Пригласить напарника; новая ветка — от свежего main; ревью по чек-листу.' },
  'team-release': { topic: 't17', title: 'Публикация общего сайта', advice: 'Pages — из main; при rejected — pull, не --force.' },
};

export const QUESTION_SKILLS = {
  'g15-clone': 'github-sync', 'g15-pages-path': 'github-pages',
  'g16-switch-c': 'git-branches', 'g16-current': 'git-branches',
  'g17-split': 'team-split', 'g17-invite': 'team-flow', 'g17-fresh': 'team-flow', 'g17-review': 'team-flow',
  'g17-pages-branch': 'team-release', 'g17-rejected': 'team-release',
};
