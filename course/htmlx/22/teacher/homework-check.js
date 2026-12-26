// Кадры rise, spin, pulse, hop; заголовок, круг, колонка, метка
const anim = (sel, ...keys) => ['name', 'duration', ...keys].map((k) => css(sel, 'animation-' + k)).join(' · ');
// from и 0%, to и 100% — одно и то же; кадр с обычным видом писать не обязательно
const frame = (name, at) => { const f = frames(name).split(' · ').find((x) => x.split(' (')[0].split(', ').some((s) => at.includes(s))); return f ? f.split(' (')[1].replace(/\)$/, '').split(', ').sort().join(', ') : '—'; };
step(1);
log('кадры rise: в начале ' + frame('rise', ['from', '0%']) + ' · в конце ' + frame('rise', ['to', '100%']));
step(2);
log('заголовок: ' + anim('header h1'));
step(3);
log('кадры spin: в конце ' + frame('spin', ['to', '100%']));
log('круг: ' + anim('.wheel', 'iteration-count', 'timing-function'));
step(4);
log('кадры pulse: в середине ' + frame('pulse', ['50%']));
log('колонка: ' + anim('aside', 'iteration-count'));
step(5);
log('кадры hop: в конце ' + frame('hop', ['to', '100%']));
log('метка: ' + anim('.badge', 'iteration-count', 'direction'));
