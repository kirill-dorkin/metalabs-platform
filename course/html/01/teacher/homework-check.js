// Что ученик видит на готовой странице, по шагам ТЗ
const bold = $$('p strong').map((el) => el.textContent.replace(/\s+/g, ' ').trim().replace(/[.,]$/, '')); // точка внутри или снаружи: не ошибка
step(1);
log('заголовок: ' + text('h1'));
step(2);
log('жирным в описании: ' + (bold[0] || '—'));
step(3);
log('строк в абзаце с адресом: ' + (Math.max(0, ...$$('p').map((p) => p.querySelectorAll('br').length)) + 1));
step(4);
log('жирным в цене: ' + (bold[1] || '—'));
log('курсивом: ' + text('p strong em'));
step(5);
log('линий: ' + count('hr'));
log('жирным под линией: ' + (bold[2] || '—'));
step(6);
log('вкладка: ' + text('title'));
const note = 'афиша для субботы'; // другие комментарии и большая буква: не ошибка
log('комментарий: ' + (notes().some((n) => n.toLowerCase().replace(/[.!]$/, '') === note) ? note : notes().join(' · ')));
whole('дерево страницы', tree('body').join(' '));
