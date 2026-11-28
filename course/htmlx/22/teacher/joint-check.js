// Кадры rise и pulse, заголовок, кнопка, плашка, сердечко туда-обратно
const anim = (sel, ...keys) => ['name', 'duration', ...keys].map((k) => css(sel, 'animation-' + k)).join(' · ');
step(1);
log('кадры rise: ' + frames('rise'));
step(2);
log('заголовок: ' + anim('header h1'));
step(3);
log('кадры pulse: ' + frames('pulse'));
step(4);
log('кнопка: ' + anim('.book', 'iteration-count'));
step(5);
log('плашка: ' + anim('.badge', 'iteration-count'));
step(6);
log('кадры float: ' + frames('float'));
log('сердечко: ' + anim('.fav', 'iteration-count', 'direction'));
