// Небольшой CSS-движок для автопроверки практики.
// Разбирает правила (включая @media), раскрывает шорткаты и считает «победившее» значение
// свойства для конкретного элемента с учётом специфичности, порядка, !important и ширины экрана.

import { plain } from './plain.js';

const BORDER_STYLES = new Set(['none', 'hidden', 'dotted', 'dashed', 'solid', 'double', 'groove', 'ridge', 'inset', 'outset']);
const BORDER_WIDTHS = new Set(['thin', 'medium', 'thick']);
const EDGES = ['top', 'right', 'bottom', 'left'];
const CORNERS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((x) => `border-${x}-radius`);

export function normValue(v) {
  return String(v ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/(^|[\s(,])0(?:px|em|rem)(?=$|[\s),])/g, '$10')
    .trim();
}

export function px(v) {
  const s = normValue(v);
  if (s === '0') return 0;
  const m = s.match(/^(-?\d*\.?\d+)px$/);
  return m ? Number(m[1]) : NaN;
}

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, ' ');
}

// Делит строку по разделителю на верхнем уровне (вне скобок и кавычек).
function splitTop(str, sep) {
  const out = [];
  let depth = 0;
  let quote = null;
  let cur = '';
  for (const ch of str) {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === sep && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}

// Вложенные блоки «селектор { … }» вынимаются из тела правила в out, остаются обычные объявления
function takeNested(body, out) {
  let rest = '', i = 0;
  while (true) {
    const open = body.indexOf('{', i);
    if (open === -1) return rest + body.slice(i);
    const from = Math.max(i, body.lastIndexOf(';', open) + 1);
    let depth = 1, j = open + 1;
    while (j < body.length && depth) { if (body[j] === '{') depth++; else if (body[j] === '}') depth--; j++; }
    if (depth) return rest + body.slice(i); // скобка не закрыта: об этом уже сказано
    out.push(body.slice(from, j).trim());
    rest += body.slice(i, from);
    i = j;
  }
}

function parseMedia(prelude) {
  const q = prelude.replace(/^@media/i, '').trim().toLowerCase().replace(/(\d*\.?\d+)r?em\b/g, (m, v) => v * 16 + 'px'); // в @media em и rem это всегда 16px
  const conds = [];
  const re = /\(\s*(min|max)-width\s*:\s*(\d*\.?\d+)px\s*\)/g;
  let m;
  while ((m = re.exec(q))) conds.push({ kind: m[1], value: Number(m[2]) });
  // новая запись: (width >= 600px), (600px <= width <= 900px)
  for (const [, op, v] of q.matchAll(/width\s*([<>]=?)\s*(\d*\.?\d+)px/g)) conds.push({ kind: op[0] === '>' ? 'min' : 'max', value: Number(v) + (op.length > 1 ? 0 : op === '>' ? 0.02 : -0.02) });
  for (const [, v, op] of q.matchAll(/(\d*\.?\d+)px\s*([<>]=?)\s*width/g)) conds.push({ kind: op[0] === '<' ? 'min' : 'max', value: Number(v) + (op.length > 1 ? 0 : op === '<' ? 0.02 : -0.02) });
  if (!conds.length) return { conds: [], unknown: !/^(screen|all)?$/.test(q.trim()) };
  return { conds, unknown: false };
}

function mediaMatches(media, width) {
  if (!media) return true;
  if (media.unknown) return false;
  return media.conds.every((c) => (c.kind === 'min' ? width >= c.value : width <= c.value));
}

// Возвращает список правил: { selectors, decls, media, order }
export function parseCss(source) {
  const css = stripComments(String(source || ''));
  const rules = [];
  const keyframes = {}; // @keyframes имя → [{ sel: 'from', props: ['opacity'] }] (HTML&CSS #22: кадры анимации)
  let order = 0;
  const errors = [];

  function parseBlock(text, media, parents = null) {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i);
      const semi = text.indexOf(';', i);
      if (open === -1) {
        if (text.slice(i).trim()) errors.push('Лишний текст без фигурных скобок');
        break;
      }
      // @import и прочие at-rules без блока; «;» внутри адреса ('…wght@400;700') правило не заканчивает
      if (semi !== -1 && semi < open && text.slice(i, semi).trim().startsWith('@')) {
        i += (/^(?:"[^"]*"|'[^']*'|\([^)]*\)|[^;"'(])*;/.exec(text.slice(i)) || [text.slice(i, semi + 1)])[0].length;
        continue;
      }
      const prelude = text.slice(i, open).trim();
      // Ищем парную закрывающую скобку
      let depth = 1;
      let j = open + 1;
      while (j < text.length && depth > 0) {
        if (text[j] === '{') depth++;
        else if (text[j] === '}') depth--;
        j++;
      }
      if (depth !== 0) errors.push('Не закрыта фигурная скобка');
      const body = text.slice(open + 1, depth === 0 ? j - 1 : j);
      if (/^@media/i.test(prelude)) {
        parseBlock(body, parseMedia(prelude));
      } else if (/^@(-webkit-)?keyframes\s/i.test(prelude)) {
        const name = normValue(prelude.replace(/^@(-webkit-)?keyframes\s+/i, ''));
        // свойства кадра без раскрытых из шортката (animation-name из animation и т.п.)
        keyframes[name] = parseCss(body).rules.map((r) => ({ sel: r.selectors.map(normValue).join(', '), props: [...new Set(r.decls.map((d) => d.prop).filter((p) => !r.decls.some((d) => d.prop !== p && p.startsWith(d.prop + '-'))))] }));
      } else if (prelude.startsWith('@')) {
        // @keyframes, @font-face и т.п. — пропускаем
      } else if (prelude) {
        const own = splitTop(prelude, ',').map((s) => s.trim()).filter(Boolean);
        // вложенные правила: .card { &:hover { … } } — «&» это селектор снаружи, без него — потомок
        const selectors = !parents ? own : own.flatMap((s) => parents.map((p) => (s.includes('&') ? s.replaceAll('&', p) : p + ' ' + s)));
        const decls = [];
        let idxOf = 0; // номер объявления в правиле: что ниже, то сильнее
        const nested = [];
        for (const raw of splitTop(takeNested(body, nested), ';')) {
          const idx = raw.indexOf(':');
          if (idx === -1) {
            if (raw.trim()) errors.push(`Непонятное объявление: «${raw.trim().slice(0, 40)}»`);
            continue;
          }
          const prop = raw.slice(0, idx).trim().toLowerCase();
          let value = raw.slice(idx + 1).trim();
          let important = false;
          if (/!\s*important\s*$/i.test(value)) {
            important = true;
            value = value.replace(/!\s*important\s*$/i, '').trim();
          }
          if (!prop || !value) continue;
          idxOf++;
          for (const [p, v] of expand(prop, value)) decls.push({ prop: p, value: normValue(v), important, at: idxOf });
        }
        rules.push({ selectors, decls, media, order: order++ });
        for (const b of nested) {
          const at = b.indexOf('{'), head = b.slice(0, at).trim();
          if (/^@media/i.test(head)) parseBlock(selectors.join(', ') + ' {' + b.slice(at + 1, -1) + '}', parseMedia(head));
          else parseBlock(b, media, selectors);
        }
      }
      i = depth === 0 ? j : text.length;
    }
  }

  parseBlock(css, null);
  return { rules, errors, keyframes };
}

function sides(values) {
  const v = values;
  if (v.length === 1) return [v[0], v[0], v[0], v[0]];
  if (v.length === 2) return [v[0], v[1], v[0], v[1]];
  if (v.length === 3) return [v[0], v[1], v[2], v[1]];
  return [v[0], v[1], v[2], v[3]];
}

// Короткое свойство → его части, значение части по умолчанию. Для inherit в короткой записи и чтобы собрать её из длинных (02.01)
const BORDER = ['width', 'style', 'color'];
const SHORT = {
  ...Object.fromEntries(['padding', 'margin'].map((p) => [p, EDGES.map((x) => p + '-' + x)])), ...Object.fromEntries(BORDER.map((k) => ['border-' + k, EDGES.map((x) => `border-${x}-${k}`)])),
  'border-radius': CORNERS, gap: ['row-gap', 'column-gap'], inset: EDGES, border: EDGES.flatMap((x) => BORDER.map((k) => `border-${x}-${k}`)), ...Object.fromEntries(EDGES.map((x) => ['border-' + x, BORDER.map((k) => `border-${x}-${k}`)])),
  outline: BORDER.map((k) => 'outline-' + k), transition: ['property', 'duration', 'timing-function', 'delay'].map((k) => 'transition-' + k), overflow: ['overflow-x', 'overflow-y'],
  'grid-column': ['grid-column-start', 'grid-column-end'], 'grid-row': ['grid-row-start', 'grid-row-end'], flex: ['flex-grow', 'flex-shrink', 'flex-basis'], 'flex-flow': ['flex-direction', 'flex-wrap'],
  ...Object.fromEntries(['items', 'content', 'self'].map((k) => ['place-' + k, ['align-' + k, 'justify-' + k]])), font: ['font-style', 'font-weight', 'font-size', 'line-height', 'font-family'],
};
const INITIAL = {
  'outline-width': 'medium', 'outline-style': 'none', 'outline-color': 'currentcolor', 'transition-property': 'all', 'transition-duration': '0s', 'transition-timing-function': 'ease', 'transition-delay': '0s',
  'overflow-x': 'visible', 'overflow-y': 'visible', 'grid-column-start': 'auto', 'grid-column-end': 'auto', 'grid-row-start': 'auto', 'grid-row-end': 'auto', 'flex-grow': '0', 'flex-shrink': '1', 'flex-basis': 'auto',
  'flex-direction': 'row', 'flex-wrap': 'nowrap', 'align-items': 'normal', 'justify-items': 'normal', 'align-content': 'normal', 'justify-content': 'normal', 'align-self': 'auto', 'justify-self': 'auto',
  'background-position': '0% 0%', ...Object.fromEntries(EDGES.flatMap((x) => [[`border-${x}-width`, 'medium'], [`border-${x}-style`, 'none'], [`border-${x}-color`, 'currentcolor'], [x, 'auto']])),
};
// Короткая запись из частей v. Списки у transition раскладываются по свойствам: длительность повторяется по кругу
const JOIN = {
  outline: (v) => (v[1] === 'none' ? 'none' : v.join(' ')), overflow: ([x, y]) => (x === y ? x : x + ' ' + y), flex: (v) => v.join(' '), 'flex-flow': (v) => v.join(' '), inset: (v) => v.join(' '),
  transition: (v) => { const [prop, ...rest] = v.map((x) => splitTop(x, ',').map((y) => y.trim())); return prop.map((p, i) => [p, ...rest.map((l) => l[i % l.length])].filter((x, k) => k < 2 || x !== ['ease', '0s'][k - 2]).join(' ')).join(', '); },
  ...Object.fromEntries(['grid-column', 'grid-row'].map((k) => [k, ([a, b]) => (b === 'auto' ? a : a === 'auto' ? b : a + ' / ' + b)])), ...Object.fromEntries(['items', 'content', 'self'].map((k) => ['place-' + k, ([a, b]) => (a === b ? a : a + ' ' + b)])),
  ...Object.fromEntries(EDGES.map((x) => ['border-' + x, (v) => (v[1] === 'none' ? 'none' : v.join(' '))])),
  border: (v) => (EDGES.every((x, i) => [0, 1, 2].every((k) => v[i * 3 + k] === v[k])) ? (v[1] === 'none' ? 'none' : v.slice(0, 3).join(' ')) : undefined),
};

// Раскрывает шорткаты в длинные свойства, чтобы проверки не зависели от формы записи.
export function expand(prop, value) {
  const parts = splitTop(normValue(value), ' ').filter(Boolean); // rgb(200 200 200) — одно значение
  if (/^grid-(row-|column-)?gap$/.test(prop)) return [[prop, value], ...expand(prop.slice(5), value)]; // прежнее имя gap
  if (/^grid-(column|row|area)$/.test(prop)) value = value.replace(/\s*\/\s*/g, ' / ');
  // margin-inline-start, inset-block, border-inline…: те же стороны другим именем (02.01)
  const logical = /^(margin|padding|inset|border)-(block|inline)(-start|-end)?(-(?:width|style|color))?$/.exec(prop);
  if (logical) {
    const [, box, axis, end, kind = ''] = logical, pair = axis === 'block' ? ['top', 'bottom'] : ['left', 'right'], at = (x) => (box === 'inset' ? x : `${box}-${x}${kind}`);
    const two = !end && !(box === 'border' && !kind) ? [parts[0], parts[1] || parts[0]] : [value, value];
    return [[prop, value], ...pair.flatMap((x, i) => (end && end !== ['-start', '-end'][i] ? [] : expand(at(x), two[i])))];
  }
  if (/^(inherit|initial|unset|revert)$/.test(parts[0]) && parts.length === 1 && SHORT[prop]) return [[prop, value], ...SHORT[prop].map((x) => [x, parts[0]])];
  const out = [[prop, value]];
  if (prop === 'margin' || prop === 'padding') {
    const [t, r, b, l] = sides(parts);
    out.push([`${prop}-top`, t], [`${prop}-right`, r], [`${prop}-bottom`, b], [`${prop}-left`, l]);
  } else if (/^grid-(column|row)$/.test(prop)) {
    const [a, b] = value.split(' / ');
    out.push([prop + '-start', a], [prop + '-end', b || (/^[a-z_-][\w-]*$/.test(a) && a !== 'auto' ? a : 'auto')]);
  } else if (prop === 'grid-area' && value.includes('/')) {
    const [a, b = 'auto', c = 'auto', d = 'auto'] = value.split(' / ');
    out.push(['grid-row-start', a], ['grid-column-start', b], ['grid-row-end', c], ['grid-column-end', d]);
  } else if (/^place-(items|content|self)$/.test(prop)) {
    out.push([prop.replace('place', 'align'), parts[0]], [prop.replace('place', 'justify'), parts[1] || parts[0]]);
  } else if (prop === 'font') {
    const size = parts.find((p) => /^\d*\.?\d+(px|rem|em|%)/.test(p));
    if (size) {
      const at = parts.indexOf(size), slash = parts.slice(at).join(' ').replace(/ ?\/ ?/, '/').split(' ');
      out.push(['font-size', size.split('/')[0]], ['font-weight', parts.find((p) => /^(bold|bolder|lighter|[1-9]00)$/.test(p)) || '400'],
        ['font-style', parts.find((p) => /^(italic|oblique)$/.test(p)) || 'normal'], ['line-height', slash[0].split('/')[1] || 'normal'], ['font-family', slash.slice(1).join(' ')]);
    }
  } else if (prop === 'inset') {
    const [t, r, b, l] = sides(parts);
    out.push(['top', t], ['right', r], ['bottom', b], ['left', l]);
  } else if (/^border-(width|style|color)$/.test(prop)) {
    sides(parts).forEach((v, i) => out.push([`border-${EDGES[i]}-${prop.slice(7)}`, v]));
  } else if (prop === 'border-radius') {
    (value.includes('/') ? CORNERS.map(() => value) : sides(parts)).forEach((v, i) => out.push([CORNERS[i], v]));
  } else if (/^border(-(top|right|bottom|left))?$/.test(prop)) {
    let width = 'medium';
    let style = 'none';
    const color = [];
    for (const p of parts) {
      if (BORDER_STYLES.has(p)) style = p;
      else if (BORDER_WIDTHS.has(p) || /^\d*\.?\d+(px|em|rem)?$/.test(p)) width = p;
      else color.push(p);
    }
    const all = [['width', width], ['style', style], ['color', color.join(' ') || 'currentcolor']];
    for (const edge of prop === 'border' ? EDGES.map((x) => 'border-' + x) : [prop]) for (const [k, v] of all) out.push([`${edge}-${k}`, v]);
  } else if (prop === 'outline') {
    const style = parts.find((p) => BORDER_STYLES.has(p) || p === 'auto') || 'none', width = parts.find((p) => BORDER_WIDTHS.has(p) || /^\d*\.?\d+(px|em|rem)?$/.test(p)) || 'medium';
    out.push(['outline-width', width], ['outline-style', style], ['outline-color', parts.filter((p) => p !== style && p !== width).join(' ') || 'currentcolor']);
  } else if (prop === 'transition') {
    const rows = splitTop(normValue(value), ',').map((x) => {
      const t = { property: 'all', duration: '0s', 'timing-function': 'ease', delay: '0s' };
      let times = 0;
      for (const p of splitTop(x.trim(), ' ')) {
        if (/^-?\d*\.?\d+m?s$/.test(p)) t[times++ ? 'delay' : 'duration'] = p;
        else if (/^(ease|linear|ease-in|ease-out|ease-in-out|step-start|step-end)$|^(steps|cubic-bezier|linear)\(/.test(p)) t['timing-function'] = p;
        else if (p) t.property = p;
      }
      return t;
    });
    for (const k of Object.keys(rows[0])) out.push(['transition-' + k, rows.map((t) => t[k]).join(', ')]);
  } else if (prop === 'overflow') {
    out.push(['overflow-x', parts[0]], ['overflow-y', parts[1] || parts[0]]);
  } else if (prop === 'list-style') {
    const type = parts.find((p) => !/^(inside|outside)$|^url\(/.test(p));
    if (type) out.push(['list-style-type', type]);
  } else if (prop === 'gap') {
    out.push(['row-gap', parts[0]], ['column-gap', parts[1] || parts[0]]);
  } else if (prop === 'flex') {
    let grow = '0', shrink = '1', basis = 'auto';
    if (parts.length === 1 && parts[0] === 'none') { grow = '0'; shrink = '0'; basis = 'auto'; }
    else if (parts.length === 1 && parts[0] === 'auto') { grow = '1'; shrink = '1'; basis = 'auto'; }
    else if (parts.length === 1 && /^\d*\.?\d+$/.test(parts[0])) { grow = parts[0]; shrink = '1'; basis = '0%'; }
    else if (parts.length === 1) { grow = '1'; shrink = '1'; basis = parts[0]; }
    else if (parts.length === 2) {
      grow = parts[0];
      if (/^\d*\.?\d+$/.test(parts[1])) { shrink = parts[1]; basis = '0%'; } else { shrink = '1'; basis = parts[1]; }
    } else { [grow, shrink, basis] = parts; }
    out.push(['flex-grow', grow], ['flex-shrink', shrink], ['flex-basis', basis]);
  } else if (prop === 'text-decoration') {
    const line = parts.find((p) => ['none', 'underline', 'overline', 'line-through'].includes(p));
    if (line) out.push(['text-decoration-line', line]);
    const style = parts.find((p) => /^(solid|double|dotted|dashed|wavy)$/.test(p));
    if (style) out.push(['text-decoration-style', style]);
  } else if (prop === 'flex-flow') {
    for (const p of parts) {
      if (['row', 'row-reverse', 'column', 'column-reverse'].includes(p)) out.push(['flex-direction', p]);
      if (['wrap', 'nowrap', 'wrap-reverse'].includes(p)) out.push(['flex-wrap', p]);
    }
    for (const k of SHORT['flex-flow']) if (!out.some(([x]) => x === k)) out.push([k, INITIAL[k]]);
  } else if (prop === 'animation') {
    // первое время — длительность, второе — задержка; число или infinite — повтор; остальное слово — имя кадров
    const a = { name: 'none', duration: '0s', delay: '0s', 'iteration-count': '1', direction: 'normal', 'timing-function': 'ease', 'fill-mode': 'none' };
    let times = 0;
    for (const p of parts) {
      if (/^-?\d*\.?\d+m?s$/.test(p)) a[times++ ? 'delay' : 'duration'] = p;
      else if (p === 'infinite' || /^\d*\.?\d+$/.test(p)) a['iteration-count'] = p;
      else if (/^(normal|reverse|alternate|alternate-reverse)$/.test(p)) a.direction = p;
      else if (/^(forwards|backwards|both)$/.test(p)) a['fill-mode'] = p;
      else if (/^(ease|linear|ease-in|ease-out|ease-in-out|step-start|step-end)$|^(steps|cubic-bezier)\(/.test(p)) a['timing-function'] = p;
      else if (!/^(running|paused|none)$/.test(p)) a.name = p;
    }
    for (const [k, v] of Object.entries(a)) out.push(['animation-' + k, v]);
  } else if (prop === 'background') {
    // последний слой: картинка, место / размер, повтор, цвет (02.01). Цвета нет — background-color остаётся целой записью, как раньше
    const layer = splitTop(splitTop(normValue(value), ',').pop().trim().replace(/ ?\/ ?/g, ' / '), ' ').filter(Boolean);
    const image = layer.find((p) => /^(url|[\w-]*gradient|image-set)\(/.test(p)), repeat = layer.find((p) => /^(no-repeat|repeat(-[xy])?|space|round)$/.test(p));
    const rest = layer.filter((p) => p !== image && p !== repeat && !/^(scroll|fixed|local|(border|padding|content)-box)$/.test(p)), cut = rest.indexOf('/');
    const WHERE = /^(center|top|right|bottom|left|-?\d*\.?\d+(px|%|rem|em|vh|vw)?)$/, place = (cut < 0 ? rest : rest.slice(0, cut)).filter((p) => WHERE.test(p));
    const size = cut < 0 ? [] : rest.slice(cut + 1).filter((p) => /^(cover|contain|auto)$/.test(p) || WHERE.test(p)).slice(0, 2), color = rest.find((p) => p !== '/' && !place.includes(p) && !size.includes(p));
    out.push(['background-color', color || (image ? value : parts.length === 1 && value === 'none' ? 'transparent' : value)]);
    if (image) out.push(['background-image', image], ['background-position', place.join(' ') || INITIAL['background-position']], ['background-size', size.join(' ') || 'auto'], ['background-repeat', repeat || 'repeat']);
    else out.push(['background-image', 'none']);
  }
  return out;
}

export function specificity(selector) {
  let s = selector.replace(/"[^"]*"|'[^']*'/g, '');
  const pseudoEl = (s.match(/::[\w-]+/g) || []).length;
  s = s.replace(/::[\w-]+/g, ' ');
  const ids = (s.match(/#[\w-]+/g) || []).length;
  const classes = (s.match(/\.[\w-]+/g) || []).length
    + (s.match(/\[[^\]]*\]/g) || []).length
    + (s.match(/:[\w-]+/g) || []).length;
  const stripped = s.replace(/#[\w-]+|\.[\w-]+|\[[^\]]*\]|:[\w-]+(\([^)]*\))?/g, ' ');
  const elements = (stripped.match(/(^|[\s>+~])[a-zA-Z][\w-]*/g) || []).length + pseudoEl;
  return ids * 10000 + classes * 100 + elements;
}

const DYNAMIC_PSEUDO = /:(hover|focus|focus-visible|focus-within|active|visited|target|checked)\b/;

function safeMatches(el, selector) {
  if (DYNAMIC_PSEUDO.test(selector) || selector.includes('::')) return false;
  try {
    return el.matches(selector);
  } catch {
    return false;
  }
}

// свойства, которые собираются из частей: «padding: 8px 16px» и padding-top + padding-left… одно и то же (27.12), так же рамка и углы (02.01)
const PARTS = Object.fromEntries(['padding', 'margin', 'border-width', 'border-style', 'border-color', 'border-radius', 'gap'].map((k) => [k, SHORT[k]]));

// Одинаковое для браузера — одинаковой записью: #fff и white, .2s и 200ms, bold и 700, 0px и 0, 1fr 1fr и repeat(2, 1fr).
// Для сравнения строк проверки (markup-check.js compareSteps): сами значения остаются такими, как написал ученик.
const NAMES = { white: '#ffffff', black: '#000000', red: '#ff0000', green: '#008000', blue: '#0000ff', gray: '#808080', grey: '#808080', yellow: '#ffff00', orange: '#ffa500', silver: '#c0c0c0', navy: '#000080', purple: '#800080' };
export function sameValue(line) {
  if (String(line ?? '').length > 3000) return String(line); // картинка, вставленная в src текстом: разбор такой строки останавливал сервер на секунды (27.12), а в «Проверке» таких нет
  let s = String(line ?? '').replace(/\s+/g, ' ').replace(/'/g, '"').replace(/"([^",]+)"(?=,)/g, '$1').replace(/ ?\/ ?/g, ' / '); // кавычки у шрифта и областей, 1/-1; и неразрывный пробел, и перенос строки внутри текста
  s = s.replace(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/]\s*(\d*\.?\d+)(%?)\s*)?\)/gi, (m, r, g, b, a = 1, pc = '') => '#' + [r, g, b, Math.round(Math.min(1, pc ? a / 100 : a) * 255)].map((x) => Number(x).toString(16).padStart(2, '0')).join(''))
    .replace(/#([0-9a-f])([0-9a-f])([0-9a-f])([0-9a-f]?)(?![0-9a-z])/gi, '#$1$1$2$2$3$3$4$4')
    .replace(/#([0-9a-f]{6})([0-9a-f]{2})?\b/gi, (h, c, a = '') => '#' + c.toLowerCase() + (/^ff$/i.test(a) ? '' : a.toLowerCase())) // прозрачность: rgba(…, 0.8), #ffffffcc и #fffc (02.01)
    .replace(/(^|[\s:·,(])(\d*\.?\d+)ms\b/g, (m, a, v) => a + Number(v) / 1000 + 's')
    .replace(/(^|[\s:·,(-])\.(\d)/g, '$10.$2')
    .replace(/(\d\.\d*?)0+(?=(px|em|rem|s|%|fr)\b)/g, '$1').replace(/(\d)\.(?=(px|em|rem|s|%|fr)\b)/g, '$1')
    .replace(/(^|[\s:·,(])0(?:(?:px|em|rem)\b|%)/g, '$10')
    .replace(/([^:·,]+)(?:, [^:·,]+)+, (sans-serif|serif|monospace)\b/g, '$1, $2') // запасные шрифты между первым и последним: VS Code подставляет их сам
    .replace(/repeat\((\d+),\s*((?:[^()]|\([^()]*\))+)\)/g, (m, n, x) => (n <= 24 ? Array(Number(n)).fill(x.trim()).join(' ') : m));
  // слова-значения — только там, где стоит значение целиком: «шрифт: bold». Точка в конце фразы (alt, подсказка) не ошибка (02.01)
  return plain(s.replace(/\.(?= ·|$)/g, '').replace(/(^|:\s|·\s|\s)(bold|normal)(?=$|\s·|,|;)/g, (m, a, w) => a + (w === 'bold' ? 700 : w))
    .replace(/(^|:\s|·\s|\s)([a-z]+)(?=$|\s·|,|;|\s)/g, (m, a, w) => (NAMES[w] ? a + NAMES[w] : m)));
}

// #00000026, #0003 и hsl(…) → rgba(…) или #rrggbb: проверки уроков читают эти две записи
const rgba = (v) => v && v.replace(/#(?:[0-9a-f]{8}|[0-9a-f]{4})\b/g, (h) => { const x = h.length === 5 ? [...h.slice(1)].map((c) => c + c).join('') : h.slice(1), [r, g, b, a] = x.match(/../g).map((y) => parseInt(y, 16)); return `rgba(${r}, ${g}, ${b}, ${Number((a / 255).toFixed(2))})`; })
  .replace(/hsla?\(\s*(\d*\.?\d+)(?:deg)?[\s,]+(\d*\.?\d+)%[\s,]+(\d*\.?\d+)%\s*(?:[,/]\s*(\d*\.?\d+)(%?)\s*)?\)/g, (m, h, s, l, a, pc) => {
    const c = [0, 8, 4].map((n) => { const k = (n + h / 30) % 12, L = l / 100; return Math.round(255 * (L - (s / 100) * Math.min(L, 1 - L) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); });
    return a === undefined ? '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('') : `rgba(${c.join(', ')}, ${pc ? a / 100 : Number(a)})`;
  });
const INHERITED = /^(color|font-(family|size|weight|style)|line-height|text-(align|transform)|letter-spacing|visibility|list-style-type|cursor)$/;
// у этих тегов браузер ставит своё: от родителя оно не приходит
const FIELD = /./, OWN = { button: FIELD, input: FIELD, select: FIELD, textarea: FIELD, a: /^color$/, strong: /^font-weight$/, b: /^font-weight$/, em: /^font-style$/, i: /^font-style$/, small: /^font-size$/, th: /^(font-weight|text-align)$/,
  ...Object.fromEntries(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((t) => [t, /^font-(size|weight)$/])), code: /^font-/, pre: /^font-/, ul: /^list/, ol: /^list/ };

// Таблица стилей, привязанная к документу.
export class StyleSheet {
  constructor(cssText) {
    const { rules, errors, keyframes } = parseCss(cssText);
    this.keyframes = keyframes;
    this.rules = rules;
    this.errors = errors;
  }

  // кадры @keyframes по имени: «from (opacity, transform) · to (opacity, transform)»; нет таких кадров — «—»
  frames(name) {
    const k = this.keyframes[normValue(name)];
    return k && k.length ? k.map((f) => f.sel + ' (' + f.props.join(', ') + ')').join(' · ') : '—';
  }

  // Все объявления свойства для элемента, отсортированные по силе (последнее — победитель).
  // dynamic — правила состояния (:hover), live — они же вместе с обычными, как видит браузер: «outline: none» из общего правила работает и в фокусе
  candidates(el, prop, width = 1200, { dynamic = null, live = false } = {}) {
    const STATE = dynamic && (live && dynamic === 'focus' ? /:focus(-visible|-within)?(?![\w-])/ : new RegExp(`:${dynamic}(?![\\w-])`)), off = dynamic && new RegExp(`(^|[\\s>+~(,])${STATE.source}`, 'g'), cut = dynamic && new RegExp(STATE.source, 'g');
    const list = [];
    for (const rule of this.rules) {
      if (!mediaMatches(rule.media, width)) continue;
      for (const sel of rule.selectors) {
        let ok;
        if (dynamic) {
          // проверка состояний вида .button:hover — сравниваем без псевдокласса
          // «.form__row :focus» без имени тега значит любой элемент внутри (02.01)
          if (STATE.test(sel)) ok = safeMatches(el, sel.replace(off, '$1*').replace(cut, ''));
          else if (live) ok = safeMatches(el, sel);
          else continue;
        } else {
          ok = safeMatches(el, sel);
        }
        if (!ok) continue;
        for (const d of rule.decls) {
          if (d.prop !== prop) continue;
          list.push({ ...d, selector: sel, spec: specificity(sel), order: rule.order });
        }
      }
    }
    const inline = el.getAttribute && el.getAttribute('style');
    if (inline && (!dynamic || live)) {
      let at = 0;
      for (const raw of splitTop(inline, ';')) {
        const idx = raw.indexOf(':');
        if (idx === -1) continue;
        const p = raw.slice(0, idx).trim().toLowerCase();
        at++;
        for (const [pp, v] of expand(p, raw.slice(idx + 1).trim())) {
          if (pp === prop) list.push({ prop: pp, value: normValue(v), important: false, selector: '[style]', spec: 1000000, order: 1e9, at });
        }
      }
    }
    list.sort((a, b) => (a.important - b.important) || (a.spec - b.spec) || (a.order - b.order));
    return list;
  }

  get(el, prop, width = 1200, opts) {
    if (!el) return undefined;
    const parts = PARTS[prop];
    if (prop === 'gap' && /flex/.test(this.get(el, 'display', width)) && !/^wrap/.test(this.get(el, 'flex-wrap', width))) {
      return this.get(el, /^column/.test(this.get(el, 'flex-direction', width)) ? 'row-gap' : 'column-gap', width, opts); // один ряд: второй промежуток не виден
    }
    if (parts) {
      const v = parts.map((s) => this.get(el, s, width, opts));
      if (v.every((x) => x !== undefined)) {
        if (prop === 'gap') return v[0] === v[1] ? v[0] : v.join(' ');
        const [t, r, b, l] = v;
        return (r !== l ? [t, r, b, l] : t !== b ? [t, r, b] : t !== r ? [t, r] : [t]).join(' ');
      }
    }
    const top = (p) => this.candidates(el, p, width, opts).at(-1);
    const own = top(prop);
    let value = own?.value;
    // написано длинными свойствами (transition-duration, grid-column-start) или они перебили короткое: собираем короткую запись (02.01)
    if (JOIN[prop]) {
      const list = SHORT[prop].map(top), over = (c) => c && (!own || (c.important - own.important || c.spec - own.spec || c.order - own.order || c.at - own.at) > 0);
      if (list.some(over) && (prop !== 'border' || list.every(Boolean))) value = JOIN[prop](list.map((c, i) => c?.value ?? INITIAL[SHORT[prop][i]])) ?? value;
    }
    const edge = value !== undefined && /^border-(top|right|bottom|left)-(width|style|color)$/.exec(prop);
    if (!edge) return value;
    // рамки нет: border: none, border: 0 и border-width: 0 одно и то же. Цвет не назван: рамка цветом текста
    const [style, size] = ['style', 'width'].map((k) => this.candidates(el, `border-${edge[1]}-${k}`, width, opts).at(-1)?.value);
    if (/^(none|hidden)$/.test(style) || size === '0') return { width: '0', style: 'none', color: 'currentcolor' }[edge[2]];
    return value === 'currentcolor' ? this.get(el, 'color', width, opts) || this.inherited(el, 'color', width) || value : value;
  }

  // значение у самого элемента или у ближайшего родителя, где оно задано (color, font-size, переменные)
  inherited(el, prop, width = 1200) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const v = this.get(e, prop, width); if (v !== undefined) return v; }
    return undefined;
  }

  // размер шрифта элемента в px: от него считается em. NaN, если не узнать (у кнопок и полей браузер ставит свой)
  fontSize(el, width = 1200) {
    if (!el || el.nodeType !== 1) return 16;
    const v = this.get(el, 'font-size', width), up = () => this.fontSize(el.parentElement, width), tag = el.tagName.toLowerCase();
    if (v === undefined || v === 'inherit') return v === undefined && /^(button|input|select|textarea|small|code|pre)$/.test(tag) ? NaN : up() * ({ h1: 2, h2: 1.5, h3: 1.17, h5: 0.83, h6: 0.67 }[v === undefined ? tag : ''] || 1);
    const m = /^(\d*\.?\d+)(px|rem|em|%)$/.exec(v);
    if (!m) return NaN;
    return m[2] === 'px' ? Number(m[1]) : m[2] === 'rem' ? m[1] * (el.parentElement ? this.fontSize(el.ownerDocument.documentElement, width) : 16) : m[1] * up() / (m[2] === '%' ? 100 : 1);
  }

  // то же значение, каким его считает браузер: переменные подставлены, rem и em переведены в px (02.01)
  computed(el, prop, width = 1200, opts) { return this.units(el, prop, this.get(el, prop, width, opts), width); }
  units(el, prop, v, width = 1200) {
    for (let i = 0; v && v.includes('var(') && i < 5; i++) v = v.replace(/var\((--[\w-]+)(?:, ([^()]*))?\)/g, (m, name, other) => this.inherited(el, name, width) ?? other ?? m);
    return v && v.replace(/(^|[\s(,])(-?\d*\.?\d+)(rem|em)\b/g, (m, a, n, unit) => {
      const base = unit === 'rem' ? this.fontSize(el.ownerDocument.documentElement, width) : this.fontSize(prop === 'font-size' ? el.parentElement : el, width);
      return Number.isNaN(base) ? m : a + Number((n * base).toFixed(3)) + 'px';
    });
  }

  // Итог, а не запись (02.01): что увидит человек на странице, одной формой для всех равных записей. Обёртка над computed:
  // inherit и общее правило дают значение родителя, обводку в фокусе убирает и обычное правило, тень без лишнего нуля,
  // scale: 1.05 и transform: scale(1.05) одно и то же, «по краям» бывает и от margin: auto
  real(el, prop, width = 1200, opts) {
    const live = opts?.dynamic === 'focus' && /^outline/.test(prop) ? { ...opts, live: true } : opts, at = (p, e = el) => this.computed(e, p, width, live);
    let v = rgba(at(prop));
    if (opts?.dynamic && v === undefined && !/^(transform|outline)/.test(prop)) return v;
    if (INHERITED.test(prop) && !opts && (/^(inherit|unset)$/.test(v) || (v === undefined && !OWN[el.tagName.toLowerCase()]?.test(prop)))) return el.parentElement ? this.real(el.parentElement, prop, width) : undefined;
    if (v === 'inherit' && el.parentElement) return this.real(el.parentElement, prop, width);
    if (prop === 'font-family') return v && v.replace(/["']/g, '');
    if (prop === 'outline' && v !== undefined && (/^(0|none)$/.test(at('outline-width')) || /transparent|^#0{8}$|, 0\)$/.test(at('outline-color')) || at('outline-style') === 'none')) return 'none';
    if (prop === 'box-shadow' && v) return splitTop(v, ',').map((one) => {
      const p = splitTop(one.trim(), ' ').filter(Boolean), len = p.filter((x) => /^-?\d*\.?\d+(px)?$/.test(x));
      if (len.length < 2) return one.trim();
      while (len.length < 3) len.push('0');
      if (len[3] === '0') len.pop();
      return [...len, ...p.filter((x) => !/^-?\d*\.?\d+(px)?$/.test(x) && x !== 'inset'), ...p.filter((x) => x === 'inset')].join(' ');
    }).join(', ');
    if (prop === 'transform') {
      const own = ['translate', 'rotate', 'scale'].map((f) => [f, at(f)]).filter(([, x]) => x && x !== 'none').map(([f, x]) => `${f}(${x.split(' ').join(', ')})`);
      const all = [...own, ...(v && v !== 'none' ? [v] : [])].join(' ');
      return all ? all.replace(/translate\(0, ([^(),]+)\)/g, 'translatey($1)').replace(/translate\(([^(),]+)(?:, 0)?\)/g, 'translatex($1)').replace(/scale\(([^(),]+), \1\)/g, 'scale($1)') : v;
    }
    if (prop === 'justify-content' && !opts && /flex$/.test(at('display')) && /^(row)?$/.test(at('flex-direction') ?? '') && /^(flex-start|start|normal|left)?$/.test(v ?? '')) {
      const kids = [...el.children].filter((k) => at('display', k) !== 'none' && !/^(absolute|fixed)$/.test(at('position', k)));
      const auto = (k, side) => Number(at('margin-' + side, k) === 'auto'), grow = (k) => Number(at('flex-grow', k)) > 0;
      const between = kids.slice(1).map((k, i) => auto(kids[i], 'right') + auto(k, 'left'));
      if (between.length && !auto(kids[0], 'left') && !auto(kids.at(-1), 'right') && (between.every((x) => x && x === between[0]) ? !kids.some(grow) : kids.length === 2 && grow(kids[0]) && !grow(kids[1]))) return 'space-between';
    }
    return v;
  }

  winner(el, prop, width = 1200, opts) {
    if (!el) return undefined;
    const c = this.candidates(el, prop, width, opts);
    return c.length ? c[c.length - 1] : undefined;
  }
}

// Цвет «зелёный»: именованный или HEX/RGB, где зелёный канал заметно сильнее.
const GREEN_NAMES = new Set(['green', 'darkgreen', 'forestgreen', 'seagreen', 'mediumseagreen', 'limegreen', 'lime', 'lightgreen', 'olivedrab', 'darkolivegreen', 'springgreen', 'mediumspringgreen', 'lawngreen', 'chartreuse', 'yellowgreen', 'palegreen', 'darkseagreen', 'teal', 'olive', 'lightseagreen']);

export function parseColor(v) {
  const s = normValue(v);
  let m = s.match(/^#([0-9a-f]{3})$/);
  if (m) return m[1].split('').map((c) => parseInt(c + c, 16));
  m = s.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = s.match(/^rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}

export function isGreen(v) {
  const s = normValue(v);
  if (GREEN_NAMES.has(s)) return true;
  const rgb = parseColor(s);
  if (!rgb) {
    const h = s.match(/^hsla?\((\d+)/);
    return h ? Number(h[1]) >= 75 && Number(h[1]) <= 170 : false;
  }
  const [r, g, b] = rgb;
  return g >= 60 && g > r + 25 && g > b + 15;
}
