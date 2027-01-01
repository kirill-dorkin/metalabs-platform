// Версия урока для ученика во время объяснения: те же слайды, но без ответов и пояснений.
// Меняются только значения в исходном тексте lesson.js (функции и всё остальное — как было):
//   слайды: self, notes → ""; quiz: correct → -1, explain → ""; try: answer, answerNotes, pageOpen, say[1] → "", lines → null
//   guess.*.items: ответ (2-й элемент), его тип-подсказка (3-й) и «почему» (5-й) → ""
//   bugs[]: good, why → ""
// Ответ на конкретный вопрос ученик получает вместе с нажатием преподавателя (снимок трансляции, поле ans).
// Разбор — acorn (маленький, без зависимостей), чтобы сервер на Vercel делал это сам, без копий уроков в git.
import { parse } from 'acorn';

const isObj = (n) => n?.type === 'ObjectExpression';
const isArr = (n) => n?.type === 'ArrayExpression';
const keyName = (p) => (p.computed ? null : p.key.type === 'Identifier' ? p.key.name : typeof p.key.value === 'string' ? p.key.value : null);
const propOf = (obj, name) => obj.properties.find((p) => p.type === 'Property' && p.kind === 'init' && !p.method && !p.shorthand && keyName(p) === name);
const strVal = (p) => {
  const v = p?.value;
  if (v?.type === 'Literal' && typeof v.value === 'string') return v.value;
  if (v?.type === 'TemplateLiteral' && !v.expressions.length) return v.quasis[0].value.cooked;
  return null;
};

export function stripAnswers(src) {
  const ast = parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true });
  const cuts = []; // [начало, конец, замена]
  const blank = (node, to = '""') => { if (node) cuts.push([node.start, node.end, to]); };
  const blankProp = (obj, name, to) => { const p = propOf(obj, name); if (p) blank(p.value, to); };

  // корень: window.LESSON = { … }
  let root = null;
  (function find(n) {
    if (root || !n || typeof n.type !== 'string') return;
    if (n.type === 'AssignmentExpression' && n.operator === '=' && src.slice(n.left.start, n.left.end) === 'window.LESSON' && isObj(n.right)) { root = n.right; return; }
    for (const k in n) {
      if (k === 'start' || k === 'end') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(find); else if (v && typeof v === 'object') find(v);
    }
  })(ast);
  if (!root) throw new Error('нет window.LESSON = { … }');

  const slides = propOf(root, 'slides');
  if (slides && isArr(slides.value)) {
    for (const el of slides.value.elements) {
      if (!isObj(el)) continue;
      blankProp(el, 'self'); blankProp(el, 'notes');
      const type = strVal(propOf(el, 'type'));
      if (type === 'quiz') { blankProp(el, 'correct', '-1'); blankProp(el, 'explain'); }
      if (type === 'try') { blankProp(el, 'answer'); blankProp(el, 'answerNotes'); blankProp(el, 'lines', 'null'); // 27.12: решение с пометками и разбор по строкам
        blankProp(el, 'pageOpen'); const say = propOf(el, 'say'); if (say && isArr(say.value)) blank(say.value.elements[1]); } // 02.01: страница с решением и «Почему так»
    }
  }
  const guess = propOf(root, 'guess');
  if (guess && isObj(guess.value)) {
    for (const demo of guess.value.properties) {
      if (demo.type !== 'Property' || !isObj(demo.value)) continue;
      const items = propOf(demo.value, 'items');
      if (!items || !isArr(items.value)) continue;
      for (const it of items.value.elements) if (isArr(it)) { blank(it.elements[1]); blank(it.elements[2]); blank(it.elements[4]); }
    }
  }
  const bugs = propOf(root, 'bugs');
  if (bugs && isArr(bugs.value)) {
    for (const b of bugs.value.elements) if (isObj(b)) { blankProp(b, 'good'); blankProp(b, 'why'); }
  }

  cuts.sort((a, b) => b[0] - a[0]);
  let out = src;
  for (const [a, b, to] of cuts) out = out.slice(0, a) + to + out.slice(b);
  return out;
}
