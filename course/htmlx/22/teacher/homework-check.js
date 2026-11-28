// Кадры rise, spin, pulse, hop; заголовок, круг, колонка, метка
const anim = (sel, ...keys) => ['name', 'duration', ...keys].map((k) => css(sel, 'animation-' + k)).join(' · ');
step(1);
log('кадры rise: ' + frames('rise'));
step(2);
log('заголовок: ' + anim('header h1'));
step(3);
log('кадры spin: ' + frames('spin'));
log('круг: ' + anim('.wheel', 'iteration-count', 'timing-function'));
step(4);
log('кадры pulse: ' + frames('pulse'));
log('колонка: ' + anim('aside', 'iteration-count'));
step(5);
log('кадры hop: ' + frames('hop'));
log('метка: ' + anim('.badge', 'iteration-count', 'direction'));
