// Что ученик видит на готовой странице — по шагам ТЗ (сверяется с «Проверкой»)
step(1);
log('заголовок: ' + text('h1'));
step(2);
log('первый абзац: ' + text('p'));
step(3);
log('жирным: ' + text('strong'));
step(4);
log('переносов строки: ' + count('br'));
step(5);
log('линий: ' + count('hr'));
log('жирным: ' + $$('strong').map((el) => el.textContent.trim()).join(' · '));
log('курсивом: ' + text('em'));
step(6);
const note = 'добавить фото до пятницы'; // другие комментарии и большая буква — не ошибка
log('комментарий: ' + (notes().some((n) => n.toLowerCase().replace(/[.!]$/, '') === note) ? note : notes().join(' · ')));
log('абзацев: ' + count('p'));
whole('дерево страницы', tree('body').join(' '));
