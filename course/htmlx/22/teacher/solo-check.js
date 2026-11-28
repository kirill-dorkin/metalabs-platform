// Кадры appear и pulse, заголовок, колонка три раза, кнопка без конца
const anim = (sel, ...keys) => ['name', 'duration', ...keys].map((k) => css(sel, 'animation-' + k)).join(' · ');
step(1);
log('кадры appear: ' + frames('appear'));
step(2);
log('заголовок: ' + anim('header h1'));
step(3);
log('кадры pulse: ' + frames('pulse'));
log('колонка: ' + anim('aside', 'iteration-count'));
step(4);
log('кнопка: ' + anim('.signup', 'iteration-count'));
