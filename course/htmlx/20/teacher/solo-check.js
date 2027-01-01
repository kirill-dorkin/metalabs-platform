// inset: 0 или край и размер 100%
const full = (sel) => ([['top', 'bottom', 'height'], ['left', 'right', 'width']].every(([a, b, size]) => { const k = [a, b].filter((s) => css(sel, s) === '0').length; return k === 2 || (k === 1 && /^100(%|vw|vh|dvh)$/.test(css(sel, size))); }) ? 'да' : 'нет');
const badge = () => log('метка «' + text('.badge') + '»: блок ' + css('aside', 'position') + ' · метка ' + css('.badge', 'position') + ' · top ' + css('.badge', 'top') + ' · right ' + css('.badge', 'right') + ' · скругление: ' + css('.badge', 'border-radius') + ' · фон: ' + css('.badge', 'background-color'));
const modal = () => log('окно: ' + css('.modal', 'position') + ' · на весь экран: ' + full('.modal') + ' · панель справа: ' + (/flex/.test(css('.modal', 'display')) && /^(flex-end|end|right)$/.test(css('.modal', 'justify-content')) ? 'да' : 'нет') + ' · от верха до низа: ' + (/^(—|normal|stretch)$/.test(css('.modal', 'align-items')) || /^100(%|vh|dvh)$/.test(css('.modal-card', 'height')) ? 'да' : 'нет'));
const z = () => log('окно: z-index ' + css('.modal', 'z-index') + ' · шапка: z-index ' + css('header', 'z-index'));
const counter = (btn) => log('кнопка: ' + css(btn, 'position') + ' · кружок: ' + css(btn + ' .count', 'position') + ' · top ' + css(btn + ' .count', 'top') + ' · right ' + css(btn + ' .count', 'right'));
step(1);
badge();
step(2);
counter('.call');
step(3);
modal();
step(4);
z();
