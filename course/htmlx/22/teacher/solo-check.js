// Кадры appear и pulse, заголовок, колонка три раза, кнопка без конца, метка туда и обратно
const anim = (sel, ...keys) => ['name', 'duration', ...keys].map((k) => css(sel, 'animation-' + k)).join(' · ');
// from и 0%, to и 100% — одно и то же; кадр с обычным видом писать не обязательно
const frame = (name, at) => { const f = frames(name).split(' · ').find((x) => x.split(' (')[0].split(', ').some((s) => at.includes(s))); return f ? f.split(' (')[1].replace(/\)$/, '').split(', ').sort().join(', ') : '—'; };
step(1);
log('кадры appear: в начале ' + frame('appear', ['from', '0%']) + ' · в конце ' + frame('appear', ['to', '100%']));
step(2);
log('заголовок: ' + anim('header h1'));
step(3);
log('кадры pulse: в середине ' + frame('pulse', ['50%']));
log('колонка: ' + anim('aside', 'iteration-count'));
step(4);
log('кнопка: ' + anim('.call', 'iteration-count'));
log('кадры glow: в конце ' + frame('glow', ['to', '100%']));
log('метка: ' + anim('.badge', 'iteration-count', 'direction'));
