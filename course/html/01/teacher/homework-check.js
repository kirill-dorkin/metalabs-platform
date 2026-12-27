// Что ученик видит на готовой странице — по шагам ТЗ
const strong = $$('strong').map((el) => el.textContent.trim().replace(/[.,]$/, '')); // точка внутри или снаружи — не ошибка
step(1);
log('заголовок: ' + text('h1'));
step(2);
log('жирным: ' + (strong[0] || '—'));
step(3);
log('переносов строки: ' + count('br'));
step(4);
log('курсивом: ' + text('em'));
log('жирным: ' + strong.slice(0, 2).join(' · '));
step(5);
log('линий: ' + count('hr'));
step(6);
const note = 'афиша для субботы'; // другие комментарии и большая буква — не ошибка
log('комментарий: ' + (notes().some((n) => n.toLowerCase().replace(/[.!]$/, '') === note) ? note : notes().join(' · ')));
log('абзацев: ' + count('p'));
tree('body').forEach((line) => log(line));
