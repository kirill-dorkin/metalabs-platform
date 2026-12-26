// Что ученик видит на готовой странице — по шагам ТЗ
step(1);
log('заголовок: ' + text('h1'));
step(2);
log('жирным: ' + text('strong'));
step(3);
log('переносов строки: ' + count('br'));
step(4);
log('линий: ' + count('hr'));
log('курсивом: ' + text('em'));
step(5);
log('абзацев: ' + count('p'));
tree('body').forEach((line) => log(line));
