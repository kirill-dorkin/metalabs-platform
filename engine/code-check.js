// Проверка кода без выполнения (Node, Nest): файлы ученика → синтаксическое дерево → ответы на вопросы проверки
// «есть ли маршрут GET /products/:id и бросает ли он NotFoundException». Код ученика здесь НИКОГДА не запускается.
// Проверка урока: course/<трек>/<урок>/teacher/<part>-static.js. Помощники и правила: docs/code/07b-proverki-i-pesochnica.md, 7б.7.
// Главное правило: сомнение в пользу ученика. Имена переменных, порядок, кавычки и раскладка по файлам не важны,
// вызванные функции и методы разбираются вместе с тем, кто их вызвал.
import path from 'node:path';

let ts = null;
// пакет большой (9 МБ): загружается при первой проверке, а не при старте сервера
export async function loadParser() { ts ||= (await import('typescript')).default; }

const P = path.posix;
const CODE = /\.(?:[cm]?[jt]s|[jt]sx)$/i;
// check.ts: готовая проверка урока, в ней те же пути и тексты, что в ТЗ
const SKIP_FILE = /(^|\/)(node_modules|dist|build|coverage|generated)\/|\.d\.ts$|(^|\/)check\.[jt]s$/i;
const HTTP = { OK: 200, CREATED: 201, ACCEPTED: 202, NO_CONTENT: 204, BAD_REQUEST: 400, UNAUTHORIZED: 401, FORBIDDEN: 403, NOT_FOUND: 404, METHOD_NOT_ALLOWED: 405, CONFLICT: 409, GONE: 410, PAYLOAD_TOO_LARGE: 413, UNPROCESSABLE_ENTITY: 422, TOO_MANY_REQUESTS: 429, INTERNAL_SERVER_ERROR: 500 };
const EXC = { BadRequestException: 400, UnauthorizedException: 401, ForbiddenException: 403, NotFoundException: 404, MethodNotAllowedException: 405, ConflictException: 409, GoneException: 410, PayloadTooLargeException: 413, UnprocessableEntityException: 422, InternalServerErrorException: 500 };
const VERBS = new Set(['get', 'post', 'put', 'patch', 'delete', 'all']);
// методы массивов, строк и ответа сервера: по одному такому имени чужой метод не ищем
const COMMON = new Set('get set has add delete map filter find findIndex some every reduce forEach push pop shift slice splice sort join split includes indexOf concat keys values entries from of parse stringify log error warn json send status end toString then catch finally trim test match replace use next call apply bind on emit is'.split(' '));
const HOLE = '\u0001';

// «Нет товара N» и «нет товара »: сравниваем только буквы и цифры
export const loose = (s) => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}\u0001]+/gu, ' ').trim();
const pathParts = (p) => String(p).replace(/\([^)]*\)/g, '').split('/').filter(Boolean).map((x) => (/^:|^\{:|^\u0001$/.test(x) ? ':' : x.toLowerCase()));
const samePath = (a, b) => { const x = pathParts(a), y = pathParts(b); return x.length === y.length && x.every((v, i) => v === y[i]); };

// Дерево всего проекта
export function codeProject(files) {
  const trees = [], notes = [];
  for (const [name, text] of Object.entries(files)) {
    if (!CODE.test(name) || SKIP_FILE.test(name) || typeof text !== 'string' || !text.trim()) continue;
    const kind = /x$/i.test(name) ? ts.ScriptKind.TSX : /ts$/i.test(name) ? ts.ScriptKind.TS : ts.ScriptKind.JSX;
    const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, kind);
    trees.push(sf);
    const e = sf.parseDiagnostics?.[0];
    if (e) notes.push(syntaxNote(sf, e));
  }
  return new Project(files, trees, notes);
}

// Синтаксическая ошибка → файл, строка и что проверить
function syntaxNote(sf, e) {
  const msg = ts.flattenDiagnosticMessageText(e.messageText, ' ');
  const line = sf.getLineAndCharacterOfPosition(e.start || 0).line + 1;
  const m = msg.match(/^'(.+)' expected/);
  const why = m ? `не хватает «${m[1]}»` : /Unterminated (string|template)/.test(msg) ? 'не закрыта кавычка' : /Unterminated/.test(msg) ? 'что-то не закрыто до конца' : 'лишний или пропущенный знак (скобка, кавычка, запятая)';
  return `${sf.fileName}, строка ${line}: ошибка в записи кода, ${why}. Ошибка бывает и строкой выше. Остальные файлы проверены.`;
}

const lastName = (n) => (!n ? '' : ts.isIdentifier(n) || ts.isPrivateIdentifier(n) ? n.text : ts.isPropertyAccessExpression(n) ? n.name.text : ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) ? n.argumentExpression.text
  : ts.isNonNullExpression(n) || ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isAwaitExpression(n) ? lastName(n.expression) : ts.isCallExpression(n) ? lastName(n.expression) : '');
const isName = (want, got) => (want instanceof RegExp ? want.test(got) : want === got);
const propName = (n) => (n.name && (ts.isIdentifier(n.name) || ts.isStringLiteralLike(n.name) || ts.isPrivateIdentifier(n.name) || ts.isNumericLiteral(n.name)) ? n.name.text : '');
const decoratorsOf = (n) => (ts.canHaveDecorators(n) && ts.getDecorators(n)) || [];
const typeName = (t) => (t && ts.isTypeReferenceNode(t) ? lastName(ts.isQualifiedName(t.typeName) ? t.typeName.right : t.typeName) : '');
// пустая заглушка: { } или одно «throw new NotImplementedException(…)» из заготовки
const fnOf = (n) => (!n ? null : ts.isFunctionLike(n) ? n : n.initializer && ts.isFunctionLike(n.initializer) ? n.initializer : null);
const isStub = (n) => {
  const b = fnOf(n)?.body, s = b && ts.isBlock(b) ? b.statements : null;
  return !!s && (!s.length || (s.length === 1 && ts.isThrowStatement(s[0]) && /^NotImplemented/.test(s[0].expression && ts.isNewExpression(s[0].expression) ? lastName(s[0].expression.expression) : '')));
};
const isFn = (n) => ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n);

// Строка с дырками: "Нет товара " + id и `Нет товара ${id}` → «Нет товара ␁»
function flat(n) {
  if (ts.isStringLiteralLike(n) || ts.isJsxText(n)) return n.text;
  if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => (ts.isStringLiteralLike(s.expression) ? s.expression.text : HOLE) + s.literal.text).join('');
  if (ts.isParenthesizedExpression(n)) return flat(n.expression);
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) return flat(n.left) + flat(n.right);
  return HOLE;
}

// Набор узлов дерева; все вопросы задаются внутри него. Пустой набор = «нет такого»
class Scope {
  constructor(project, roots) { this.p = project; this.roots = [...new Set(roots.filter(Boolean))]; }
  get size() { return this.roots.length; }
  get ok() { return this.size > 0; }
  nodes() {
    if (this._n) return this._n;
    const seen = new Set();
    const walk = (n) => { if (seen.has(n)) return; seen.add(n); if (!ts.isImportDeclaration(n)) ts.forEachChild(n, walk); };
    this.roots.forEach(walk);
    return (this._n = [...seen]);
  }
  pick(fn) { return new Scope(this.p, this.nodes().filter(fn)); }
  // вместе с функциями, методами, классами и константами, на которые код ссылается (в других файлах тоже)
  deep() {
    if (this._d) return this._d;
    const seen = new Set(this.roots), queue = [...this.roots];
    while (queue.length && seen.size < 400) {
      const root = queue.shift();
      for (const n of new Scope(this.p, [root]).nodes()) for (const t of this.p.resolve(n)) if (!seen.has(t)) { seen.add(t); queue.push(t); }
    }
    this._d = new Scope(this.p, [...seen]);
    this._d._d = this._d;
    return this._d;
  }
  strings() {
    if (this._s) return this._s;
    const out = [];
    for (const n of this.nodes()) {
      if (ts.isStringLiteralLike(n) || ts.isTemplateExpression(n) || ts.isJsxText(n)) out.push(flat(n));
      else if (ts.isRegularExpressionLiteral(n)) out.push(n.text.replace(/\\\//g, '/'));
      else if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) out.push(flat(n));
    }
    return (this._s = out);
  }
  // все тексты есть в коде; строка: без учёта регистра, знаков и пробелов; RegExp: как написано
  says(...texts) {
    const raw = this.strings();
    const soft = this._soft ||= raw.map(loose);
    return texts.every((t) => (t instanceof RegExp ? raw.some((s) => t.test(s)) : soft.some((s) => s.includes(loose(t)))));
  }
  // все имена встречаются (переменная, свойство, ключ объекта, функция); импорт без использования не считается
  uses(...names) {
    const ids = this._ids ||= new Set(this.nodes().filter((n) => ts.isIdentifier(n) || ts.isPrivateIdentifier(n)).map((n) => n.text));
    return names.every((w) => (w instanceof RegExp ? [...ids].some((x) => w.test(x)) : ids.has(w)));
  }
  // слово-значение: "list" в сравнении, case "list", ключ { list: … } или метод list()
  word(...names) {
    const got = this._w ||= new Set(this.nodes().flatMap((n) => (ts.isStringLiteralLike(n) ? [n.text] : ts.isPropertyAssignment(n) || ts.isMethodDeclaration(n) || ts.isShorthandPropertyAssignment(n) ? [propName(n)] : [])));
    return names.every((w) => got.has(w));
  }
  // вызовы: calls('json'), calls('writeFile', (c) => c.arg(0).says('report.txt'))
  calls(name, test = null) {
    const s = this.pick((n) => ts.isCallExpression(n) && isName(name, lastName(n.expression)));
    return test ? new Scope(this.p, s.roots.filter((n) => test(new Scope(this.p, [n])))) : s;
  }
  // запрос Prisma: db('product', 'findMany', (x) => x.prop('where').uses('isActive'))
  db(model, op, test = null) {
    return this.calls(op, (x) => { const on = x.roots[0].expression.expression; return !!on && lastName(on) === model && (!test || test(x)); });
  }
  // new Имя(…); new ForbiddenException("…") и new HttpException("…", 403) клиент получает одинаково (02.01)
  news(name, test = null) {
    const s = this.pick((n) => ts.isNewExpression(n) && (isName(name, lastName(n.expression)) || (EXC[name] && lastName(n.expression) === 'HttpException' && new Scope(this.p, [n.arguments?.[1]]).code(EXC[name]))));
    return test ? new Scope(this.p, s.roots.filter((n) => test(new Scope(this.p, [n])) || this.passed(n).some((a) => test(new Scope(this.p, [n, ...a]))))) : s;
  }
  // new X(message) в помощнике: текст стоит в месте вызова помощника → аргументы таких вызовов (27.12)
  passed(n) {
    let f = n.parent;
    while (f && !ts.isFunctionLike(f)) f = f.parent;
    if (!f) return [];
    const ids = new Set(new Scope(this.p, [...(n.arguments || [])]).nodes().filter(ts.isIdentifier).map((x) => x.text));
    const at = f.parameters.flatMap((x, i) => (ts.isIdentifier(x.name) && ids.has(x.name.text) ? [i] : []));
    return at.length ? this.nodes().filter((x) => ts.isCallExpression(x) && this.p.resolve(x.expression).some((d) => fnOf(d) === f)).map((x) => at.map((i) => x.arguments[i]).filter(Boolean)) : [];
  }
  // аргумент вызова (у нескольких вызовов: у каждого)
  arg(i) { return new Scope(this.p, this.roots.map((n) => n.arguments?.[i])); }
  // значение поля объекта или класса: prop('limit').num(3)
  prop(...names) {
    const out = [];
    for (const n of this.nodes()) {
      if (ts.isShorthandPropertyAssignment(n) && names.includes(n.name.text)) out.push(n);
      else if ((ts.isPropertyAssignment(n) || ts.isPropertyDeclaration(n) || ts.isJsxAttribute(n)) && names.includes(propName(n))) out.push(n.initializer || n);
      else if (ts.isMethodDeclaration(n) && names.includes(propName(n))) out.push(n);
    }
    return new Scope(this.p, out);
  }
  // число в коде (1_000 и 1000 одно и то же); 60 * 1000 тоже считается за 60000
  num(...want) {
    const got = this._num ||= new Set(this.nodes().flatMap((n) => (ts.isNumericLiteral(n) ? [Number(n.text)] : ts.isBinaryExpression(n) ? [product(n)] : [])));
    return want.every((x) => got.has(x));
  }
  // код ответа: 404, HttpStatus.NOT_FOUND или NotFoundException
  code(c) {
    return this.num(c) || this.nodes().some((n) => (ts.isPropertyAccessExpression(n) && HTTP[n.name.text] === c && lastName(n.expression) === 'HttpStatus') || (ts.isIdentifier(n) && EXC[n.text] === c));
  }
  has(kind) { return this.nodes().some((n) => n.kind === ts.SyntaxKind[kind]); }
  // запись в поле: note.text = …, this.items = …
  assigns(name = /./) { return this.nodes().some((n) => ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment && ts.isPropertyAccessExpression(n.left) && isName(name, n.left.name.text)); }
  // меняются только переданные поля: { ...старое, ...новое }, Object.assign или по одному полю
  merges() { return this.has('SpreadAssignment') || this.calls('assign').ok || this.assigns(); }
  // разбор ошибки: try/catch или .catch(…)
  catches() { return this.has('CatchClause') || this.calls('catch').ok || this.calls('then', (x) => x.arg(1).ok).ok; }
  // декораторы: decorated('Get'), decorated('HttpCode', (d) => d.code(204))
  decorated(name, test = null) {
    const list = this.nodes().filter((n) => ts.isDecorator(n) && isName(name, lastName(n.expression))).map((n) => new Scope(this.p, [n.expression]));
    return new Scope(this.p, list.filter((d) => !test || test(d)).flatMap((d) => d.roots));
  }
  // поле класса (DTO) вместе с декораторами и типом; поля родителя (extends, PartialType) тоже
  field(name) { return new Scope(this.p, this.roots.flatMap((c) => this.p.fieldsOf(c, name))); }
  // метод класса или объекта
  method(name) { return new Scope(this.p, this.roots.flatMap((c) => this.p.membersOf(c, name).filter((n) => !ts.isPropertyDeclaration(n) || n.initializer))); }
  // нужный класс просит сервис: constructor(private x: Имя), @Inject(Имя), inject(Имя)
  injects(name) {
    return this.nodes().some((n) => (ts.isParameter(n) && ts.isConstructorDeclaration(n.parent) && (isName(name, typeName(n.type)) || decoratorsOf(n).some((d) => new Scope(this.p, [d]).uses(name))))
      || (ts.isPropertyDeclaration(n) && isName(name, typeName(n.type)) && decoratorsOf(n).length > 0)
      || (ts.isCallExpression(n) && lastName(n.expression) === 'inject' && isName(name, lastName(n.arguments[0]))));
  }
  tag(name) { return this.pick((n) => (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && isName(name, n.tagName.getText())).roots.reduce((s, n) => new Scope(this.p, [...s.roots, ts.isJsxOpeningElement(n) ? n.parent : n]), new Scope(this.p, [])); }
}

function product(n) {
  if (ts.isNumericLiteral(n)) return Number(n.text);
  if (ts.isParenthesizedExpression(n)) return product(n.expression);
  return ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.AsteriskToken ? product(n.left) * product(n.right) : NaN;
}

class Project extends Scope {
  constructor(files, trees, notes) {
    super(null, trees);
    this.p = this; this.files = files; this.trees = trees; this.notes = notes;
    this.info = new Map(trees.map((sf) => [sf, this.scan(sf)]));
    this.classes = this.nodes().filter((n) => ts.isClassLike(n));
  }
  // что объявлено в файле и что откуда импортировано
  scan(sf) {
    const decls = new Map(), imports = new Map(), from = [];
    let def = null;
    const add = (name, n) => (decls.get(name) || decls.set(name, []).get(name)).push(n);
    const walk = (n) => {
      if (ts.isImportDeclaration(n) && ts.isStringLiteralLike(n.moduleSpecifier)) {
        const src = n.moduleSpecifier.text, c = n.importClause;
        from.push(src);
        if (c?.name) imports.set(c.name.text, { name: 'default', src });
        const b = c?.namedBindings;
        if (b && ts.isNamespaceImport(b)) imports.set(b.name.text, { name: '*', src });
        if (b && ts.isNamedImports(b)) for (const e of b.elements) imports.set(e.name.text, { name: (e.propertyName || e.name).text, src });
        return;
      }
      if (ts.isExportDeclaration(n) && n.moduleSpecifier) from.push(n.moduleSpecifier.text);
      if (ts.isCallExpression(n) && (lastName(n.expression) === 'require' || n.expression.kind === ts.SyntaxKind.ImportKeyword) && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) from.push(n.arguments[0].text);
      if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n) || ts.isEnumDeclaration(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n))) {
        if (n.name) add(n.name.text, n);
        if (n.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) def = n;
      }
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name)) add(n.name.text, n);
      if (ts.isExportAssignment(n)) def = n.expression;
      ts.forEachChild(n, walk);
    };
    ts.forEachChild(sf, walk);
    return { decls, imports, from, def };
  }
  imports(...names) {
    const all = this._from ||= new Set([...this.info.values()].flatMap((i) => i.from.map((x) => x.replace(/^node:/, ''))));
    return names.some((w) => [...all].some((x) => isName(w instanceof RegExp ? w : w.replace(/^node:/, ''), x)));
  }
  fileOf(src, sf) {
    if (!src.startsWith('.')) return null;
    const base = P.normalize(P.join(P.dirname(sf.fileName), src)).replace(/\.[cm]?js$/, '');
    return this.trees.find((t) => { const n = t.fileName.replace(CODE, ''); return n === base || n === base + '/index' || t.fileName === P.normalize(P.join(P.dirname(sf.fileName), src)); }) || null;
  }
  // имя в файле → его объявления (в этом файле, в импортированном, иначе в любом с таким именем)
  lookup(name, sf) {
    const own = this.info.get(sf);
    if (!own) return [];
    if (own.decls.has(name)) return own.decls.get(name);
    const im = own.imports.get(name);
    if (!im || !/^[.@~]|^src\//.test(im.src)) return [];
    const file = this.fileOf(im.src, sf);
    if (im.name === 'default') return file ? [this.info.get(file).def].filter(Boolean).flatMap((d) => (ts.isIdentifier(d) ? this.lookup(d.text, file) : [d])) : [];
    if (im.name === '*') return file ? [file] : [];
    const there = file && this.info.get(file).decls.get(im.name);
    return there || [...this.info.values()].flatMap((i) => i.decls.get(im.name) || []);
  }
  membersOf(owner, name, depth = 0) {
    if (!owner || depth > 4) return [];
    if (ts.isSourceFile(owner)) return this.info.get(owner).decls.get(name) || []; // import * as service
    if (ts.isVariableDeclaration(owner)) {
      const t = typeName(owner.type);
      const viaType = t ? this.lookup(t, owner.getSourceFile()).flatMap((o) => (ts.isClassLike(o) ? this.membersOf(o, name, depth + 1) : [])) : [];
      return owner.initializer ? [...this.membersOf(owner.initializer, name, depth + 1), ...viaType] : viaType;
    }
    if (ts.isAsExpression(owner) || ts.isSatisfiesExpression?.(owner) || ts.isParenthesizedExpression(owner) || ts.isAwaitExpression(owner)) return this.membersOf(owner.expression, name, depth + 1);
    if (ts.isNewExpression(owner) || ts.isIdentifier(owner)) return this.lookup(lastName(ts.isIdentifier(owner) ? owner : owner.expression), owner.getSourceFile()).flatMap((o) => this.membersOf(o, name, depth + 1));
    if (ts.isObjectLiteralExpression(owner)) return owner.properties.filter((m) => propName(m) === name);
    if (!ts.isClassLike(owner)) return [];
    const mine = owner.members.filter((m) => propName(m) === name);
    if (mine.length) return mine;
    const base = owner.heritageClauses?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)?.types[0]?.expression;
    if (!base) return [];
    // class A extends PartialType(B): поля B
    const ids = ts.isCallExpression(base) ? new Scope(this, [...base.arguments]).nodes().filter(ts.isIdentifier).map((i) => i.text) : [lastName(base)];
    return ids.flatMap((x) => this.lookup(x, owner.getSourceFile()).filter(ts.isClassLike)).flatMap((c) => this.membersOf(c, name, depth + 1));
  }
  fieldsOf(cls, name) {
    const own = this.membersOf(cls, name);
    if (own.length || !ts.isClassLike(cls)) return own;
    const ctor = cls.members.find(ts.isConstructorDeclaration);
    return ctor ? ctor.parameters.filter((x) => ts.isIdentifier(x.name) && x.name.text === name && x.modifiers?.length) : [];
  }
  // ссылка в коде → то, на что она указывает
  resolve(n) {
    const sf = n.getSourceFile();
    if (ts.isPropertyAccessExpression(n)) {
      const name = n.name.text, x = n.expression;
      let owners = [], known = false;
      const typed = (t) => { const o = typeName(t) ? this.lookup(typeName(t), sf) : []; known ||= o.some((c) => ts.isClassLike(c)); return o; };
      if (x.kind === ts.SyntaxKind.ThisKeyword) { for (let q = n.parent; q; q = q.parent) if (ts.isClassLike(q) || ts.isObjectLiteralExpression(q)) { owners = [q]; if (ts.isClassLike(q) || this.membersOf(q, name).length) break; } }
      else if (ts.isPropertyAccessExpression(x) && x.expression.kind === ts.SyntaxKind.ThisKeyword) {
        let q = n.parent; while (q && !ts.isClassLike(q)) q = q.parent;
        for (const f of q ? this.fieldsOf(q, x.name.text) : []) {
          owners.push(...typed(f.type), ...(f.initializer ? [ts.isCallExpression(f.initializer) && lastName(f.initializer.expression) === 'inject' ? f.initializer.arguments[0] : f.initializer] : []));
        }
      } else if (ts.isIdentifier(x)) {
        owners = this.lookup(x.text, sf);
        for (let q = n.parent; q; q = q.parent) { const a = q.parameters?.find?.((y) => ts.isIdentifier(y.name) && y.name.text === x.text); if (a) { owners = typed(a.type); break; } }
      }
      const found = owners.flatMap((o) => this.membersOf(o, name));
      if (found.length) return found;
      if (known && !owners.some((o) => ts.isClassLike(o) && o.modifiers?.some((m) => m.kind === ts.SyntaxKind.AbstractKeyword))) return [];
      // владельца не нашли (интерфейс, деструктуризация): любой метод с таким именем, если имя не из стандартных
      return COMMON.has(name) || /^(req|res|request|response|app|router|console|Math|JSON|Object)$/.test(lastName(x)) ? [] : this.memberIndex().get(name) || [];
    }
    if (!ts.isIdentifier(n)) return [];
    const q = n.parent;
    // не ссылка: имя объявления, ключ объекта, свойство после точки, параметр
    if ((q.name === n && !ts.isShorthandPropertyAssignment(q)) || (ts.isQualifiedName(q) && q.right === n) || (ts.isBindingElement(q) && q.propertyName === n)) return [];
    const found = this.lookup(n.text, sf);
    return found.filter((d) => !ts.isSourceFile(d) && !(ts.isVariableDeclaration(d) && !d.initializer));
  }
  memberIndex() {
    if (this._mi) return this._mi;
    const m = this._mi = new Map();
    for (const n of this.nodes()) if (ts.isMethodDeclaration(n) || ((ts.isPropertyAssignment(n) || ts.isPropertyDeclaration(n)) && n.initializer && isFn(n.initializer))) (m.get(propName(n)) || m.set(propName(n), []).get(propName(n))).push(n);
    return m;
  }

  // ── вопросы проверки ──
  // функция, стрелка, метод или класс с этим именем (вместе с тем, что они вызывают)
  fn(...names) { return new Scope(this, this.nodes().filter((n) => names.some((w) => isName(w, propName(n))) && (isFn(n) || ((ts.isVariableDeclaration(n) || ts.isPropertyAssignment(n) || ts.isPropertyDeclaration(n)) && n.initializer)))).deep(); }
  // компонент страницы по имени: page('LoginPage'); функция внутри файла LoginPage.tsx может называться иначе
  page(name) {
    const def = this.trees.flatMap((sf) => [...(this.info.get(sf).imports.has(name) ? this.lookup(name, sf) : []), ...(P.basename(sf.fileName).replace(CODE, '') === name ? [this.info.get(sf).def] : [])]);
    return new Scope(this, [...this.fn(name).roots, ...def]).deep();
  }
  cls(...names) { return new Scope(this, this.classes.filter((c) => names.some((w) => isName(w, c.name?.text || '')))); }
  // есть ли у сервиса методы: const menuService = { … }, class MenuService, import * as menuService
  hasMethods(name, ...methods) {
    const own = [...this.info.values()].flatMap((i) => i.decls.get(name) || []);
    const ns = this.trees.flatMap((sf) => (this.info.get(sf).imports.get(name)?.name === '*' ? this.lookup(name, sf) : []));
    const all = [...own, ...ns, ...this.classes.filter((k) => k.name?.text.toLowerCase() === name.toLowerCase())];
    return methods.every((m) => all.some((o) => this.membersOf(o, m).some((x) => !isStub(x))));
  }
  // сервис с этими методами под любым именем: класс, объект или функции одного файла (контроллер не считается)
  service(...methods) {
    const owners = [...this.classes.filter((k) => !decoratorsOf(k).some((d) => lastName(d.expression) === 'Controller')), ...this.nodes().filter(ts.isObjectLiteralExpression), ...this.trees].filter((o) => !/controller|route/i.test(o.getSourceFile().fileName));
    return owners.some((o) => methods.every((m) => this.membersOf(o, m).some((x) => !isStub(x))));
  }
  // классы с декоратором: withDec('Catch'), withDec('Controller', (d) => d.says('products'))
  withDec(name, test = null) { return new Scope(this, this.classes.filter((c) => decoratorsOf(c).some((d) => isName(name, lastName(d.expression)) && (!test || test(new Scope(this, [d.expression])))))); }
  // классы с этим методом: having('canActivate') это guard, 'intercept' interceptor, 'transform' pipe (implements писать не обязательно)
  having(method) { return new Scope(this, this.classes.filter((k) => k.members.some((m) => propName(m) === method))); }
  // класс, который реализует интерфейс или наследует (PassportStrategy(…))
  kin(name) { return new Scope(this, this.classes.filter((c) => c.heritageClauses?.some((h) => new Scope(this, [h]).uses(name)))); }
  // тип, интерфейс, enum или класс; без имени проверки нет
  type(name) { return new Scope(this, this.nodes().filter((n) => (ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) || ts.isEnumDeclaration(n) || ts.isClassLike(n)) && isName(name, propName(n)))); }
  // функции с этим числом параметров: обработчик ошибок express: 4
  params(n) { return new Scope(this, this.nodes().filter((x) => isFn(x) && x.parameters.length === n)).deep(); }
  // @Module: moduleHas('imports', 'MenuModule'); modulesWith('AppModule', 'imports', …): у модуля с этим именем
  moduleHas(key, ...names) { return this.modulesWith(/./, key, ...names); }
  modulesWith(module, key, ...names) {
    return this.withDec('Module').roots.some((k) => {
      if (!isName(module, k.name?.text || '')) return false;
      const d = new Scope(this, decoratorsOf(k).map((x) => x.expression)).prop(key);
      // список вынесен в переменную: providers: PROVIDERS, exports: [...PROVIDERS]
      const near = new Scope(this, [...d.roots, ...d.nodes().filter(ts.isIdentifier).flatMap((i) => this.resolve(i)).filter(ts.isVariableDeclaration)]);
      return names.every((w) => near.uses(w));
    });
  }
  // общая проверка DTO: new ValidationPipe({ whitelist: true, … }) через APP_PIPE или app.useGlobalPipes
  validation(...opts) { return this.news('ValidationPipe', (x) => opts.every((o) => x.deep().prop(o).has('TrueKeyword'))).ok && (this.uses('APP_PIPE') || this.calls('useGlobalPipes').ok); }
  // провайдер по токену: { provide: TOKEN, useClass: … }
  provides(token, key, value = null) { return this.pick((n) => ts.isObjectLiteralExpression(n) && n.properties.some((x) => propName(x) === 'provide')).roots.some((n) => { const o = new Scope(this, [n]); return o.prop('provide').uses(token) && o.prop(key).ok && (!value || o.prop(key).uses(value)); }); }
  // маршруты Nest и express: { method, path, nodes }
  routes() {
    if (this._r) return this._r;
    const out = [], mounts = [];
    const text = (n) => {
      if (!n) return [''];
      if (ts.isArrayLiteralExpression(n)) return n.elements.flatMap(text);
      if (ts.isObjectLiteralExpression(n)) { const q = n.properties.find((x) => propName(x) === 'path'); return q ? text(q.initializer) : ['']; }
      if (ts.isIdentifier(n) || ts.isPropertyAccessExpression(n)) { const d = this.resolve(n)[0]; return d?.initializer ? text(d.initializer) : [HOLE]; }
      return [flat(n)];
    };
    for (const c of this.classes) {
      const ctl = decoratorsOf(c).find((d) => lastName(d.expression) === 'Controller');
      if (!ctl) continue;
      const args = ctl.expression.arguments;
      for (const m of c.members) for (const d of decoratorsOf(m)) {
        const verb = lastName(d.expression).toLowerCase();
        if (!VERBS.has(verb) && verb !== 'sse') continue;
        for (const a of text(args?.[0])) for (const b of text(d.expression.arguments?.[0])) out.push({ method: verb === 'sse' ? 'get' : verb, path: a + '/' + b, nodes: [m, ...decoratorsOf(c)], at: m });
      }
    }
    // где объявлен роутер: по нему маршрут связан со своим app.use("/адрес", роутер)
    const ownerOf = (n) => (ts.isIdentifier(n) ? this.lookup(n.text, n.getSourceFile()) : ts.isPropertyAccessExpression(n) ? this.resolve(n) : []);
    const isApp = (n) => {
      if (/(app|router|routes|server|api)$/i.test(lastName(n)) && !/^(api|axios)$/i.test(lastName(n))) return true;
      return ts.isIdentifier(n) && this.lookup(n.text, n.getSourceFile()).some((d) => ts.isVariableDeclaration(d) && d.initializer && ts.isCallExpression(d.initializer) && /^(express|Router)$/.test(lastName(d.initializer.expression)));
    };
    for (const n of this.nodes()) {
      if (!ts.isCallExpression(n) || !ts.isPropertyAccessExpression(n.expression)) continue;
      const verb = n.expression.name.text;
      let on = n.expression.expression;
      if (verb === 'use' && isApp(on) && n.arguments.length) {
        const [a, ...rest] = n.arguments, at = ts.isStringLiteralLike(a) || ts.isTemplateExpression(a) || ts.isArrayLiteralExpression(a) || (rest.length && ts.isIdentifier(a) && this.resolve(a).some((d) => d.initializer && ts.isStringLiteralLike(d.initializer)));
        const to = new Scope(this, at ? rest : [a, ...rest]).nodes().filter((x) => ts.isIdentifier(x) || ts.isPropertyAccessExpression(x)).flatMap((x) => this.resolve(x));
        for (const path of at ? text(a) : ['']) mounts.push({ path, on: ownerOf(on), to, at: n });
      }
      if (!VERBS.has(verb)) continue;
      // router.route("/x").get(…).post(…)
      let q = on;
      while (ts.isCallExpression(q) && ts.isPropertyAccessExpression(q.expression) && VERBS.has(q.expression.name.text)) q = q.expression.expression;
      if (ts.isCallExpression(q) && lastName(q.expression) === 'route') { for (const a of text(q.arguments[0])) out.push({ method: verb, path: a, nodes: [...n.arguments], at: n, owner: ownerOf(q.expression.expression) }); continue; }
      if (n.arguments.length > 1 && isApp(q)) for (const a of text(n.arguments[0])) out.push({ method: verb, path: a, nodes: n.arguments.slice(1), at: n, owner: ownerOf(q) });
    }
    this.mounts = mounts;
    return (this._r = out);
  }
  // обработчик пустой или зовёт пустой метод (сервиса, репозитория): маршрут ещё не написан
  stub(n, depth = 0) {
    if (ts.isIdentifier(n) || ts.isPropertyAccessExpression(n)) { const d = this.resolve(n); return d.length > 0 && d.every((x) => this.stub(x, depth)); }
    if (ts.isCallExpression(n)) return n.arguments.length > 0 && this.stub(n.arguments[n.arguments.length - 1], depth); // asyncHandler(async (req, res) => …)
    const f = fnOf(n);
    if (!f || depth > 3) return false;
    if (isStub(f)) return true;
    const calls = new Scope(this, [f.body]).nodes().filter((x) => ts.isCallExpression(x) && ts.isPropertyAccessExpression(x.expression));
    return calls.some((x) => { const d = this.resolve(x.expression).filter(fnOf); return d.length > 0 && d.every((y) => y !== n && this.stub(y, depth + 1)); });
  }
  findRoutes(method, want) {
    const all = this.routes(), pre = [...new Set(this.mounts.map((x) => x.path))];
    const any = ['', ...pre, ...pre.flatMap((a) => pre.map((b) => a + '/' + b))];
    const inside = (a, b) => a === b || (a.getSourceFile() === b.getSourceFile() && a.pos <= b.pos && b.end <= a.end);
    // адреса, по которым подключён роутер; не нашли, где подключён: подходит любой из app.use
    const bases = (owner, depth = 0) => {
      const m = depth > 3 ? [] : this.mounts.filter((x) => x.to.some((t) => owner?.some((o) => inside(t, o))));
      return m.length ? m.flatMap((x) => (this.mounts.some((y) => y !== x && y.to.some((t) => x.on.some((o) => inside(t, o)))) ? bases(x.on, depth + 1) : ['']).map((b) => b + '/' + x.path)) : depth ? [''] : any;
    };
    const m = method.toLowerCase();
    // общий префикс api у Nest (setGlobalPrefix) можно не писать
    const bare = (x) => String(x).replace(/^\/?api(?=\/|$)/, '');
    return all.filter((r) => (r.method === m || r.method === 'all') && !this.stub(r.at && ts.isMethodDeclaration(r.at) ? r.at : r.nodes[r.nodes.length - 1]) && (ts.isDecorator(r.nodes[r.nodes.length - 1]) ? samePath(bare(r.path), bare(want)) : bases(r.owner).some((f) => samePath(f + '/' + r.path, want))));
  }
  // маршрут вместе со всем, что он вызывает; own: только сам обработчик
  route(method, want) { return new Scope(this, this.findRoutes(method, want).flatMap((r) => r.nodes)).deep(); }
  own(method, want) { return new Scope(this, this.findRoutes(method, want).flatMap((r) => r.nodes)); }
  // класс DTO по маршруту: dto('POST', '/movies', 'Body') это тип параметра с @Body(), как бы он ни назывался
  dto(method, want, dec) {
    const ps = this.own(method, want).nodes().filter((n) => ts.isParameter(n) && decoratorsOf(n).some((d) => lastName(d.expression) === dec));
    return new Scope(this, ps.flatMap((n) => this.lookup(typeName(n.type), n.getSourceFile())).filter(ts.isClassLike));
  }
  // первый маршрут объявлен раньше второго (в одном файле; в разных: не судим)
  routeBefore(a, b) {
    const x = this.findRoutes(...a), y = this.findRoutes(...b);
    if (!x.length) return false;
    return !y.length || x.some((i) => y.every((j) => i.at.getSourceFile() !== j.at.getSourceFile() || i.at.pos < j.at.pos));
  }
  // разбор тела запроса до маршрутов: express.json(), json() из express, bodyParser.json(); res.json(…) не считается
  bodyJson() {
    const json = (n) => ts.isIdentifier(n.expression) || /^(express|body_?parser)$/i.test(lastName(n.expression.expression));
    const uses = this.mw((a) => a.calls('json').roots.some(json));
    return uses.ok ? this.placed(uses, false, true) : this.calls('json').roots.some(json);
  }
  // порядок подключения (02.01: notFound до маршрутов отвечает 404 на всё, а шаг засчитывался). Сравниваем только строки одной функции:
  // маршруты, вынесенные в другую функцию, подключаются там, где её вызвали
  // body: только маршруты, которым нужно тело запроса (GET до express.json() работает)
  placed(uses, late, body = false) {
    const home = (n) => { let f = n.parent; while (f && !ts.isFunctionLike(f) && !ts.isSourceFile(f)) f = f.parent; return f; };
    const router = (d) => ts.isVariableDeclaration(d) && d.initializer && ts.isCallExpression(d.initializer) && lastName(d.initializer.expression) === 'Router';
    const routes = this.routes().filter((r) => !/\*/.test(r.path) && (!body || /^(post|put|patch)$/.test(r.method)));
    const mounts = this.mounts.filter((m) => (body ? routes.some((r) => r.owner?.some((o) => m.to.includes(o))) : m.path || m.to.some(router)));
    const all = [...routes, ...mounts].map((r) => r.at);
    return uses.roots.some((u) => !all.some((r) => r !== u && home(r) === home(u) && (late ? r.end > u.end : r.end < u.end)));
  }
  // app.use(имя) стоит до всех маршрутов, после всех маршрутов
  useFirst(name) { return this.placed(this.mw((a) => a.uses(name)), false); }
  useLast(name) { return this.placed(this.mw((a) => a.uses(name)), true); }
  // функция сама возвращает значение: return app
  returns(name) {
    const own = (n) => (ts.isReturnStatement(n) ? !!n.expression : !ts.isFunctionLike(n) && !!ts.forEachChild(n, own));
    return this.nodes().some((n) => propName(n) === name && fnOf(n)?.body && (ts.isBlock(fnOf(n).body) ? own(fnOf(n).body) : true));
  }
  // последний app.use отвечает 404 (или маршрут на все адреса)
  end404() { return this.placed(this.mw((a) => a.size === 1 && a.deep().num(404)), true) || this.calls(/^(all|get)$/, (x) => x.arg(0).says(/\*/) && x.deep().num(404)).ok; }
  // app.use(…)
  mw(test) { return this.calls(/^(use|useGlobalPipes|useGlobalFilters|useGlobalGuards|useGlobalInterceptors)$/, (c) => test(new Scope(this, [...c.roots[0].arguments]))); }

  // ── не код: prisma, package.json, прочие файлы ──
  // папок миграций Prisma не меньше n. Файлы прислали без папок: миграции не видны, проверка не засчитывается ни туда, ни сюда
  migrations(n) {
    const names = Object.keys(this.files);
    const has = names.filter((f) => /(^|\/)migrations\/[^/]+\/migration\.sql$/.test(f)).length;
    if (has < n && names.includes('schema.prisma')) throw new Error('файлы без папок');
    return has >= n;
  }
  text(re) { return Object.entries(this.files).filter(([f, x]) => re.test(f) && !/(^|\/)node_modules\//.test(f) && typeof x === 'string').map(([, x]) => x).join('\n'); }
  prisma() { return this._pr ||= this.text(/\.prisma$/i).replace(/\/\/.*$/gm, ''); }
  // строка поля модели без лишних пробелов («price Int @default(0)») или ''; без поля: тело модели
  model(name, field = null) {
    const m = this.prisma().match(new RegExp('(?:^|\\n)\\s*(?:model|enum)\\s+' + name + '\\s*\\{([\\s\\S]*?)\\n\\s*\\}'));
    if (!m) return '';
    const lines = m[1].split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).filter(Boolean);
    return field ? lines.find((l) => l.split(' ')[0] === field) || '' : lines.join('\n');
  }
  pkg(name) { return new RegExp('"' + name.replace(/[/@.-]/g, '\\$&') + '"\\s*:').test(this.text(/(^|\/)package\.json$/)); }
}

// Прислали не все файлы: на которые код ссылается через import, берём из заготовки (base), начиная с main.ts (02.01). own: файлы, которые
// по заданию правит ученик. Такой файл заготовкой не заменить → { files, lack: [чего не хватает] }
export function fillIn(files, { base = {}, own = [] } = {}) {
  const at = Object.keys(files).flatMap((f) => Object.keys(base).filter((b) => f === b || f.endsWith('/' + b)).map((b) => f.slice(0, -b.length)))[0];
  const has = (b) => Object.keys(files).some((f) => P.basename(f) === P.basename(b));
  // ни одного файла из заготовки: прислали только свои новые классы или назвали файлы иначе
  if (at === undefined) return { files, lack: own.some(has) ? [] : own };
  const out = { ...files }, lack = [], ext = ['', '.ts', '.tsx', '/index.ts'];
  for (const b of Object.keys(base)) if (/(^|\/)main\.ts$/.test(b) && !(at + b in out)) out[at + b] = base[b];
  const queue = Object.keys(out).filter((f) => CODE.test(f) && !SKIP_FILE.test(f));
  while (queue.length) {
    const f = queue.shift();
    for (const [, spec] of String(out[f]).matchAll(/(?:from|import)\s*["'](\.[^"']+)["']/g)) {
      const to = P.normalize(P.join(P.dirname(f), spec)).replace(/\.js$/, '');
      if (ext.some((e) => to + e in out)) continue;
      const have = ext.map((e) => to + e).find((x) => x.startsWith(at) && x.slice(at.length) in base);
      if (!have || (own.includes(have.slice(at.length)) && has(have))) continue;
      out[have] = base[have.slice(at.length)];
      queue.push(have);
      if (own.includes(have.slice(at.length))) lack.push(have.slice(at.length));
    }
  }
  return { files: out, lack };
}

// Проверка урока: step(n); need('что должно быть', () => условие); skip(n, 'почему не проверяем')
const compiled = new Map();
export function runStatic(files, checkSrc) {
  const c = codeProject(files);
  const steps = new Map(), skipped = new Map();
  let cur = null;
  const step = (n) => { cur = steps.get(n) || steps.set(n, []).get(n); };
  const skip = (n, why) => { skipped.set(n, why); };
  const need = (label, cond) => {
    let ok, error = null;
    // сбой самой проверки на необычном коде: не вина ученика, пункт не засчитываем против него
    try { const r = cond(); ok = r instanceof Scope ? r.ok : !!r; } catch (e) { ok = null; error = e; }
    cur.push({ label, ok, error });
  };
  let fn = compiled.get(checkSrc);
  if (!fn) compiled.set(checkSrc, fn = new Function('c', 'step', 'need', 'skip', '"use strict";\n' + checkSrc));
  fn(c, step, need, skip);
  return { steps, skipped, notes: c.notes, files: c.trees.map((t) => t.fileName) };
}
