// Что ученик видит на готовой странице — по шагам ТЗ
log('заголовок: ' + text('h1'));
log('жирным: ' + text('strong'));
log('переносов строки: ' + count('br'));
log('линий: ' + count('hr'));
log('курсивом: ' + text('em'));
log('абзацев: ' + count('p'));
tree('body').forEach((line) => log(line));
