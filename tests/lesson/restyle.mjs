// тот же эталон другим почерком: имена не из ТЗ и не из заготовки другие, склейка строк шаблоном, методы и свойства в обратном порядке, стрелка → function
import ts from 'typescript';
export function restyle(files, keepText) {
  const keep = new Set([...(keepText.match(/[A-Za-z_$][\w$]*/g) || []), 'revalidate', 'dynamic', 'metadata', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE']); // имена, которые задаёт сам Next.js
  for (const m of Object.values(files).join('\n').matchAll(/^model (\w+)/gm)) keep.add(m[1][0].toLowerCase() + m[1].slice(1)); // prisma.favorite это имя модели
  const src = Object.entries(files).filter(([f, x]) => /\.tsx?$/.test(f) && x && !/check\.ts$|\.d\.ts$/.test(f));
  const sfs = src.map(([f, x]) => ts.createSourceFile(f, x, ts.ScriptTarget.Latest, true, /x$/.test(f) ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
  const decl = new Set(), members = new Set(), other = new Set(), imported = new Set();
  const walk = (n) => {
    if ((ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) && n.name && ts.isIdentifier(n.name)) decl.add(n.name.text);
    if (ts.isBindingElement(n)) { const e = n.propertyName || n.name; if (ts.isIdentifier(e)) imported.add(e.text); }
    if (ts.isPropertyAssignment(n) || ts.isShorthandPropertyAssignment(n) || ts.isPropertySignature(n) || ts.isPropertyDeclaration(n) || ts.isJsxAttribute(n)) other.add(n.name.getText());
    if (ts.isImportDeclaration(n) && !n.moduleSpecifier.text.startsWith('.')) (function w(m) { if (ts.isIdentifier(m)) imported.add(m.text); ts.forEachChild(m, w); })(n);
    if (ts.isMethodDeclaration(n) && ts.isIdentifier(n.name) && ts.isClassLike(n.parent)) members.add(n.name.text);
    ts.forEachChild(n, walk);
  };
  sfs.forEach(walk);
  const LIB = new Set('canActivate intercept transform catch use configure onModuleInit create update delete list find findOne findAll count log remove get set add push map filter handleRequest validate handleConnection handleDisconnect afterInit'.split(' '));
  const ren = new Map([...decl].filter((x) => !keep.has(x) && !imported.has(x) && !other.has(x) && !members.has(x)).map((x) => [x, x[0] === x[0].toUpperCase() ? 'My' + x : x + 'Mine']));
  for (const m of members) if (!keep.has(m) && !LIB.has(m) && !other.has(m) && !decl.has(m)) ren.set(m, m + 'Mine');
  const out = { ...files }, pr = ts.createPrinter();
  for (const sf of sfs) {
    const r = ts.transform(sf, [(ctx) => (root) => {
      const f = ctx.factory;
      const str = (n) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n);
      const parts = (n) => (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken ? [...parts(n.left), ...parts(n.right)] : [n]);
      const v = (n) => {
        if (ts.isImportDeclaration(n) && !n.moduleSpecifier.text.startsWith('.')) return n;
        if (ts.isShorthandPropertyAssignment(n) && ren.has(n.name.text)) return f.createPropertyAssignment(n.name.text, f.createIdentifier(ren.get(n.name.text)));
        if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) {
          const p = parts(n);
          if (str(p[0]) && p.length > 1) {
            let head = '', spans = [], cur = null;
            for (const x of p) if (str(x)) { if (cur) cur.t += x.text; else head += x.text; } else { cur = { e: ts.visitNode(x, v), t: '' }; spans.push(cur); }
            if (spans.length) return f.createTemplateExpression(f.createTemplateHead(head), spans.map((s, i) => f.createTemplateSpan(s.e, i === spans.length - 1 ? f.createTemplateTail(s.t) : f.createTemplateMiddle(s.t))));
          }
        }
        if (ts.isIdentifier(n) && ren.has(n.text)) return f.createIdentifier(ren.get(n.text));
        if (ts.isArrowFunction(n) && !ts.isPropertyDeclaration(n.parent) && !n.getText().includes('this') && !/x$/.test(sf.fileName)) {
          const b = ts.visitNode(n.body, v);
          return f.createFunctionExpression(n.modifiers, undefined, undefined, n.typeParameters, n.parameters.map((x) => ts.visitNode(x, v)), undefined, ts.isBlock(b) ? b : f.createBlock([f.createReturnStatement(b)], true));
        }
        if (ts.isClassDeclaration(n) && !n.members.some((m) => /get|patch|delete|post|put/i.test((ts.getDecorators(m) || []).map((d) => d.getText()).join()))) {
          const m = ts.visitEachChild(n, v, ctx);
          return f.updateClassDeclaration(m, m.modifiers, m.name, m.typeParameters, m.heritageClauses, [...m.members].reverse());
        }
        if (ts.isObjectLiteralExpression(n) && !n.properties.some(ts.isSpreadAssignment)) { const m = ts.visitEachChild(n, v, ctx); return f.updateObjectLiteralExpression(m, [...m.properties].reverse()); }
        return ts.visitEachChild(n, v, ctx);
      };
      return ts.visitNode(root, v);
    }]);
    out[sf.fileName] = pr.printFile(r.transformed[0]);
  }
  return out;
}
