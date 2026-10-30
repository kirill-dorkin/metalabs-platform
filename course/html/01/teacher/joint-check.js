// Что ученик видит на готовой странице — по шагам ТЗ (сверяется с «Проверкой»)
log('заголовок: ' + text('h1'));
log('первый абзац: ' + text('p'));
log('жирным: ' + text('strong'));
log('переносов строки: ' + count('br'));
log('линий: ' + count('hr'));
log('жирным: ' + $$('strong').map((el) => el.textContent.trim()).join(' · '));
log('курсивом: ' + text('em'));
log('комментарий: ' + notes().join(' · '));
log('абзацев: ' + count('p'));
tree('body').forEach((line) => log(line));
