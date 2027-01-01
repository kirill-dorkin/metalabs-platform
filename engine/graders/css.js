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
          for (const [p, v] of expand(prop, value)) decls.push({ prop: p, value: normValue(v), important });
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

// Раскрывает шорткаты в длинные свойства, чтобы проверки не зависели от формы записи.
export function expand(prop, value) {
  const parts = splitTop(normValue(value), ' ').filter(Boolean); // rgb(200 200 200) — одно значение
  if (/^grid-(row-|column-)?gap$/.test(prop)) return [[prop, value], ...expand(prop.slice(5), value)]; // прежнее имя gap
  if (/^grid-(column|row|area)$/.test(prop)) value = value.replace(/\s*\/\s*/g, ' / ');
  const out = [[prop, value]];
  if (prop === 'margin' || prop === 'padding') {
    const [t, r, b, l] = sides(parts);
    out.push([`${prop}-top`, t], [`${prop}-right`, r], [`${prop}-bottom`, b], [`${prop}-left`, l]);
  } else if (/^(margin|padding)-(block|inline)$/.test(prop)) {
    const [box, axis] = prop.split('-'), [a, b] = axis === 'block' ? ['top', 'bottom'] : ['left', 'right'];
    out.push([`${box}-${a}`, parts[0]], [`${box}-${b}`, parts[1] || parts[0]]);
  } else if (/^grid-(column|row)$/.test(prop)) {
    const [a, b] = value.split(' / ');
    out.push([prop + '-start', a], [prop + '-end', b || 'auto']);
  } else if (/^place-(items|content)$/.test(prop)) {
    out.push([prop.replace('place', 'align'), parts[0]], [prop.replace('place', 'justify'), parts[1] || parts[0]]);
  } else if (prop === 'font') {
    const size = parts.find((p) => /^\d*\.?\d+(px|rem|em|%)/.test(p));
    if (size) out.push(['font-size', size.split('/')[0]], ['font-weight', parts.find((p) => /^(bold|bolder|lighter|[1-9]00)$/.test(p)) || '400']);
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
  } else if (prop === 'flex-flow') {
    for (const p of parts) {
      if (['row', 'row-reverse', 'column', 'column-reverse'].includes(p)) out.push(['flex-direction', p]);
      if (['wrap', 'nowrap', 'wrap-reverse'].includes(p)) out.push(['flex-wrap', p]);
    }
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
    out.push(['background-color', value]);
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
const PARTS = { ...Object.fromEntries(['padding', 'margin'].map((p) => [p, EDGES.map((x) => p + '-' + x)])), ...Object.fromEntries(['width', 'style', 'color'].map((k) => ['border-' + k, EDGES.map((x) => `border-${x}-${k}`)])), 'border-radius': CORNERS, gap: ['row-gap', 'column-gap'] };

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
  candidates(el, prop, width = 1200, { dynamic = null } = {}) {
    const list = [];
    for (const rule of this.rules) {
      if (!mediaMatches(rule.media, width)) continue;
      for (const sel of rule.selectors) {
        let ok;
        if (dynamic) {
          // проверка состояний вида .button:hover — сравниваем без псевдокласса
          if (!sel.includes(`:${dynamic}`)) continue;
          ok = safeMatches(el, sel.replaceAll(`:${dynamic}`, ''));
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
    if (inline && !dynamic) {
      for (const raw of splitTop(inline, ';')) {
        const idx = raw.indexOf(':');
        if (idx === -1) continue;
        const p = raw.slice(0, idx).trim().toLowerCase();
        for (const [pp, v] of expand(p, raw.slice(idx + 1).trim())) {
          if (pp === prop) list.push({ prop: pp, value: normValue(v), important: false, selector: '[style]', spec: 1000000, order: 1e9 });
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
    const c = this.candidates(el, prop, width, opts);
    const value = c.length ? c[c.length - 1].value : undefined;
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
  computed(el, prop, width = 1200, opts) {
    let v = this.get(el, prop, width, opts);
    for (let i = 0; v && v.includes('var(') && i < 5; i++) v = v.replace(/var\((--[\w-]+)(?:, ([^()]*))?\)/g, (m, name, other) => this.inherited(el, name, width) ?? other ?? m);
    return v && v.replace(/(^|[\s(,])(-?\d*\.?\d+)(rem|em)\b/g, (m, a, n, unit) => {
      const base = unit === 'rem' ? this.fontSize(el.ownerDocument.documentElement, width) : this.fontSize(prop === 'font-size' ? el.parentElement : el, width);
      return Number.isNaN(base) ? m : a + Number((n * base).toFixed(3)) + 'px';
    });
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
