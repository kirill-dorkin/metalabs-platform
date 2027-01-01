// Что ученик видит на готовой странице — по шагам ТЗ
step(1);
log('заголовок: ' + text('h1'));
step(2);
const clean = (t) => t.replace(/[.,]$/, ''); // точка или запятая внутри или снаружи — не ошибка
log('жирным: ' + clean(text('strong')));
step(3);
log('переносов строки: ' + count('br'));
step(4);
log('линий: ' + count('hr'));
log('курсивом: ' + clean(text('em')));
step(5);
log('абзацев: ' + count('p'));
whole('дерево страницы', tree('body').join(' '));
