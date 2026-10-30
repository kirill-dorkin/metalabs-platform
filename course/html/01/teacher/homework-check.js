// Что ученик видит на готовой странице — по шагам ТЗ
const strong = $$('strong').map((el) => el.textContent.trim());
log('заголовок: ' + text('h1'));
log('жирным: ' + strong[0]);
log('переносов строки: ' + count('br'));
log('курсивом: ' + text('em'));
log('жирным: ' + strong.slice(0, 2).join(' · '));
log('линий: ' + count('hr'));
log('комментарий: ' + notes().join(' · '));
log('абзацев: ' + count('p'));
tree('body').forEach((line) => log(line));
