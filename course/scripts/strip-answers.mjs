// Версия урока для ученика во время объяснения: те же слайды, но без ответов и пояснений.
// Меняются только значения в исходном тексте lesson.js (функции и всё остальное — как было):
//   слайды: self, notes → ""; quiz: correct → -1, explain → ""; try: answer → ""
//   guess.*.items: ответ (2-й элемент), его тип-подсказка (3-й) и «почему» (5-й) → ""
//   bugs[]: good, why → ""
// Ответ на конкретный вопрос ученик получает вместе с нажатием преподавателя (снимок трансляции, поле ans).
import { createRequire } from 'node:module';

const ts = createRequire(import.meta.url)('typescript');

const propName = (p) => (p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : null);
const propOf = (obj, name) => obj.properties.find((p) => ts.isPropertyAssignment(p) && propName(p) === name);
const strVal = (p) => (p && (ts.isStringLiteral(p.initializer) || ts.isNoSubstitutionTemplateLiteral(p.initializer)) ? p.initializer.text : null);

export function stripAnswers(src) {
  const sf = ts.createSourceFile('lesson.js', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const cuts = []; // [начало, конец, замена]
  const blank = (node, to = '""') => { if (node) cuts.push([node.getStart(sf), node.getEnd(), to]); };
  const blankProp = (obj, name, to) => { const p = propOf(obj, name); if (p) blank(p.initializer, to); };

  // корень: window.LESSON = { … }
  let root = null;
  (function find(n) {
    if (!root && ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && n.left.getText(sf) === 'window.LESSON' && ts.isObjectLiteralExpression(n.right)) root = n.right;
    ts.forEachChild(n, find);
  })(sf);
  if (!root) throw new Error('нет window.LESSON = { … }');

  const slides = propOf(root, 'slides');
  if (slides && ts.isArrayLiteralExpression(slides.initializer)) {
    for (const el of slides.initializer.elements) {
      if (!ts.isObjectLiteralExpression(el)) continue;
      blankProp(el, 'self'); blankProp(el, 'notes');
      const type = strVal(propOf(el, 'type'));
      if (type === 'quiz') { blankProp(el, 'correct', '-1'); blankProp(el, 'explain'); }
      if (type === 'try') blankProp(el, 'answer');
    }
  }
  const guess = propOf(root, 'guess');
  if (guess && ts.isObjectLiteralExpression(guess.initializer)) {
    for (const demo of guess.initializer.properties) {
      if (!ts.isPropertyAssignment(demo) || !ts.isObjectLiteralExpression(demo.initializer)) continue;
      const items = propOf(demo.initializer, 'items');
      if (!items || !ts.isArrayLiteralExpression(items.initializer)) continue;
      for (const it of items.initializer.elements) if (ts.isArrayLiteralExpression(it)) { blank(it.elements[1]); blank(it.elements[2]); blank(it.elements[4]); }
    }
  }
  const bugs = propOf(root, 'bugs');
  if (bugs && ts.isArrayLiteralExpression(bugs.initializer)) {
    for (const b of bugs.initializer.elements) if (ts.isObjectLiteralExpression(b)) { blankProp(b, 'good'); blankProp(b, 'why'); }
  }

  cuts.sort((a, b) => b[0] - a[0]);
  let out = src;
  for (const [a, b, to] of cuts) out = out.slice(0, a) + to + out.slice(b);
  return out;
}
