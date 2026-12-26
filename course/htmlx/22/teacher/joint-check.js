// Кадры rise и pulse, заголовок, кнопка, плашка, сердечко туда-обратно
const anim = (sel, ...keys) => ['name', 'duration', ...keys].map((k) => css(sel, 'animation-' + k)).join(' · ');
// from и 0%, to и 100% — одно и то же; кадр с обычным видом писать не обязательно
const frame = (name, at) => { const f = frames(name).split(' · ').find((x) => x.split(' (')[0].split(', ').some((s) => at.includes(s))); return f ? f.split(' (')[1].replace(/\)$/, '').split(', ').sort().join(', ') : '—'; };
step(1);
log('кадры rise: в начале ' + frame('rise', ['from', '0%']) + ' · в конце ' + frame('rise', ['to', '100%']));
step(2);
log('заголовок: ' + anim('header h1'));
step(3);
log('кадры pulse: в середине ' + frame('pulse', ['50%']));
step(4);
log('кнопка: ' + anim('.book', 'iteration-count'));
step(5);
log('плашка: ' + anim('.badge', 'iteration-count'));
step(6);
log('кадры float: в конце ' + frame('float', ['to', '100%']));
log('сердечко: ' + anim('.fav', 'iteration-count', 'direction'));
