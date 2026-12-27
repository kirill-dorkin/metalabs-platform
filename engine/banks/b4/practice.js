// Блок 4 (Node.js и NestJS): практика «найдите и исправьте» — серверный код не запускается.
// Критерии проверяют текст без комментариев (c.code): что исправлено и что убрано.

const has = (re) => (c) => re.test(c.code);
const lacks = (re) => (c) => !re.test(c.code);
const both = (...fs) => (c) => fs.every((f) => f(c));

// 27.12: проверяем, что делает код, а не как названы переменные и где скобки (варианты: tests/exam/fair.test.js)
// Кусок кода от найденного места до парной закрывающей скобки: маршрут, вызов, объект
function call(code, re) {
  const m = re.exec(code);
  if (!m) return '';
  for (let i = m.index, d = 0; i < code.length; i++) {
    if ('([{'.includes(code[i])) d++;
    else if (')]}'.includes(code[i]) && --d <= 0) return code.slice(m.index, i + 1);
  }
  return code.slice(m.index);
}
// Тело метода класса: от первой «{» после параметров
function method(code, name) {
  const m = new RegExp(`\\b${name}\\(\\s*[@\\w]`).exec(code);
  if (!m) return '';
  const rest = code.slice(m.index + call(code.slice(m.index), /\(/).length + name.length);
  return call(rest, /\{/);
}

const NOTE = /app\.get\(\s*['"`]\/notes\/:id/;
// Ответ с кодом ошибки, после которого обработчик не идёт дальше: return, else или тернарный оператор
const stops = (code, n) => new RegExp([
  `return\\s+res\\.(status|sendStatus)\\(\\s*${n}\\b`, `res\\.(status|sendStatus)\\(\\s*${n}\\b[^;]*;?\\s*(return\\b|\\}\\s*else\\b)`,
  `(else\\s*\\{?|:)\\s*res\\.(status|sendStatus)\\(\\s*${n}\\b`].join('|')).test(code) && /\bif\s*\(|\?/.test(code);

// register: наружу уходит объект без пароля (select, omit, { password, ...rest }, delete или перечисление полей)
const noHashOut = ({ code }) => {
  const body = method(code, 'register'), created = call(body, /user\.create\(/), user = /(\w+)\s*=\s*await\s+[\w.]*user\.create\(/.exec(body)?.[1] || 'user';
  if (/\bselect\s*:/.test(created)) return !/password\w*\s*:\s*true/.test(created);
  if (/\bomit\s*:\s*\{\s*password\w*\s*:\s*true/.test(created) || new RegExp(`delete\\s+${user}\\.password|\\b${user}\\.password\\w*\\s*=\\s*(undefined|null|'')`).test(body)) return true;
  if (new RegExp(`return\\s+${user}\\s*[;}]|\\.\\.\\.\\s*${user}\\b`).test(body)) return false;
  return /\bpassword\w*\b[^}]*\.\.\.\s*\w+\s*\}\s*=/.test(body) || /return\s*\{(?![^}]*password)[^}]*\bid\b/.test(body);
};
// email в одном виде и при регистрации, и при входе: дважды на месте или одной функцией, вызванной дважды
const LOWER = /email\??\.trim\(\)\.toLowerCase\(\)|email\.toLowerCase\(\)\.trim\(\)/gi;
const sameEmail = ({ code }) => {
  if ((code.match(LOWER) || []).length >= 2) return true;
  const fn = /(\w+)\s*(?:=\s*)?\(\s*\w+\s*(?::\s*string\s*)?\)\s*(?::\s*string\s*)?(?:=>|\{)[^;}]*\.(?:trim|toLowerCase)\(\)\.(?:toLowerCase|trim)\(\)/.exec(code)?.[1];
  return !!fn && (code.match(new RegExp(`\\b${fn}\\(\\s*dto\\.email`, 'g')) || []).length >= 2;
};
// Правило «владелец или admin» в любой записи: O — свой заказ, A — admin; const isOwner = … подставляем на место имени
const ownerOrAdmin = ({ code }) => {
  const ID = '\\w+\\.(?:sub|id|userId)';
  let s = method(code, 'findOne')
    .replace(new RegExp(`\\w+\\.userId\\s*(!|=)==?\\s*${ID}|${ID}\\s*(!|=)==?\\s*\\w+\\.userId`, 'g'), (_, a, b) => ((a || b) === '!' ? '!O' : 'O'))
    .replace(/\w+\.role\s*(!|=)==?\s*(?:['"`]admin['"`]|\w+\.\w*admin\b)/gi, (_, a) => (a === '!' ? '!A' : 'A'));
  for (const [, name, value] of s.matchAll(/const\s+(\w+)\s*=\s*([OA!|&()\s]+);/g)) s = s.replace(new RegExp(`\\b${name}\\b`, 'g'), value.length > 2 ? `(${value})` : value);
  s = s.replace(/\s+/g, '').replace(/!!/g, '').replace(/\(\((!?[OA](?:&&|\|\|)!?[OA])\)\)/g, '($1)');
  const deny = '\\{?thrownewForbiddenException';
  return new RegExp(`if\\((!O&&!A|!A&&!O|!\\((O\\|\\|A|A\\|\\|O)\\))\\)${deny}|if\\(!O\\)\\{?if\\(!A\\)${deny}|if\\((O\\|\\|A|A\\|\\|O)\\)\\{?return[^;]*;?\\}?(else)?${deny}`).test(s);
};

// Декораторы свойства класса: всё от конца предыдущего поля до имени (в строку, столбиком, с message, с пустыми строками)
export function decoratorsOf(code, prop) {
  const m = new RegExp(`(^|[\\s;{)])(?:readonly\\s+)?${prop}\\s*[?!]?\\s*:`).exec(code);
  if (!m) return '';
  let i = m.index, d = 0;
  for (; i >= 0; i--) {
    const c = code[i];
    if (c === ')') d++;
    else if (c === '(') d--;
    else if (d === 0 && i < m.index && (c === ';' || c === '{' || c === ':')) break;
  }
  return code.slice(i + 1, m.index + m[0].length);
}
const decorated = (prop, ...res) => (c) => { const d = decoratorsOf(c.code, prop); return res.every((re) => re.test(d)); };

export const PRACTICE = [
  {
    id: 'p1-express', topic: 'n2', level: 4, type: 'code', mode: 'read', lang: 'js', minutes: 9,
    title: 'Исправьте API заметок на Express',
    text: 'API заметок работает с ошибками: тело не читается, заметка не находится, коды ответа неверные, удаление недоступно. Исправьте код.',
    starter: `const express = require('express');
const app = express();

let notes = [{ id: 1, text: 'Купить чай' }];
let nextId = 2;

app.get('/notes/:id', (req, res) => {
  const note = notes.find((n) => n.id === req.params.id);
  res.json(note);
});

app.post('/notes', (req, res) => {
  const note = { id: nextId++, text: req.body.text };
  notes.push(note);
  res.json(note);
});

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.delete('/notes/:id', (req, res) => {
  notes = notes.filter((n) => n.id !== Number(req.params.id));
  res.json({ ok: true });
});

app.listen(3000);
`,
    checks: [
      { id: 'json', topic: 'n2', label: 'app.use(express.json()) подключён до маршрутов', test: (c) => { const j = c.code.search(/app\.use\(\s*(express|bodyParser)\.json\([^)]*\)\s*\)/); const r = c.code.search(/app\.(get|post|put|patch|delete)\(/); return j > -1 && j < r; } },
      { id: 'params', topic: 'n2', label: 'id из адреса переводится в число: Number(req.params.id)', test: both(lacks(/===\s*req\.params\.id\b/), (c) => /(Number|parseInt|parseFloat)\(\s*(req\.params\.)?id\b|\+\s*(req\.params\.)?id\b/.test(call(c.code, NOTE))) },
      { id: 'not-found', topic: 'n2', label: 'Нет заметки → 404: if (!note) return res.status(404)…', test: (c) => stops(call(c.code, NOTE), 404) },
      { id: 'validate', topic: 'n3', label: 'POST без текста (пустая строка или нет поля) → 400', test: (c) => {
        const post = call(c.code, /app\.post\(/);
        const missing = /!\s*(req\.body\??\.)?text\s*(\)|\|\|)|!\s*\(\s*(req\.body\??\.)?text\s*&&|typeof\s+(req\.body\??\.)?text\b|text\s*={2,3}\s*(undefined|null)|text\?\.|(\?\?|\|\|)\s*(''|"")/.test(post); // нет поля: без этого .trim() уронит сервер
        const empty = /!\s*\(?\s*(req\.body\??\.)?text\b|typeof\s|''|""|\.length/.test(post);
        return missing && empty && stops(post, 400);
      } },
      { id: 'created', topic: 'n2', label: 'Созданная заметка — код 201', test: has(/\.status\(\s*201\s*\)/) },
      { id: 'order', topic: 'n2', label: 'Обработчик 404 — последним, после всех маршрутов (DELETE снова доступен)', test: (c) => { const h = c.code.search(/app\.use\(\s*(?:\(\s*\w+\s*,\s*res\s*(,\s*\w+\s*)?\)\s*=>|function\s*\w*\s*\(\s*\w+\s*,\s*res\b[^)]*\))\s*\{?\s*(return\s+)?res\.(status|sendStatus)\(\s*404\s*\)/); const last = Math.max(...['get', 'post', 'put', 'patch', 'delete'].map((m) => c.code.lastIndexOf(`app.${m}(`))); return h > -1 && h > last; } },
    ],
  },
  {
    id: 'p2-controller', topic: 's1', level: 4, type: 'code', mode: 'read', lang: 'ts', minutes: 9,
    title: 'Исправьте контроллер категорий',
    text: 'Контроллер NestJS написан «как в Express»: сервис создаётся вручную, id не проверяется, ошибки возвращаются с кодом 200, тело без DTO. Исправьте.',
    starter: `import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';

@Controller('categories')
export class CategoriesController {
  private service = new CategoriesService();

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: number) {
    const category = this.service.findOne(id);
    if (!category) return { error: 'Not found' };
    return category;
  }

  @Post()
  create(@Body() body) {
    return this.service.create(body);
  }
}
`,
    checks: [
      { id: 'di', topic: 's2', label: 'Сервис внедряется через конструктор: constructor(private readonly service: CategoriesService)', test: both(lacks(/new\s+CategoriesService\(/), has(/constructor\(\s*(?:(?:private|public|protected|readonly)\s+)+\w+\s*:\s*CategoriesService\s*,?\s*\)|constructor\(\s*\w+\s*:\s*CategoriesService\s*,?\s*\)\s*\{[^}]*this\.\w+\s*=/)) },
      { id: 'parse', topic: 's1', label: "id проверяется и становится числом: @Param('id', ParseIntPipe)", test: has(/@Param\(\s*['"]id['"]\s*,\s*(new\s+)?ParseIntPipe\b/) },
      { id: 'not-found', topic: 's1', label: 'Нет категории → throw new NotFoundException(…) (код 404, а не 200)', test: both(has(/if\s*\([^{;]*\)\s*(\{[^}]*)?throw\s+new\s+NotFoundException\(|if\s*\(\s*\w+\s*\)\s*\{?\s*return\s+\w+\s*;?\s*\}?\s*(else\s*\{?\s*)?throw\s+new\s+NotFoundException\(/), lacks(/return\s*\{\s*error/)) },
      { id: 'dto', topic: 's3', label: 'Тело запроса типизировано DTO: @Body() dto: CreateCategoryDto', test: has(/@Body\(\s*(new\s+\w+\([^)]*\)|\w+)?\s*\)\s*\w+\s*:\s*CreateCategoryDto/) },
      { id: 'imports', topic: 's1', label: 'NotFoundException и ParseIntPipe импортированы из @nestjs/common', test: (c) => { const names = [...c.code.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]@nestjs\/common['"]/g)].map((m) => m[1]).join(); return /\bNotFoundException\b/.test(names) && /\bParseIntPipe\b/.test(names); } },
    ],
  },
  {
    id: 'p3-dto', topic: 's3', level: 4, type: 'code', mode: 'read', lang: 'ts', minutes: 9,
    title: 'Правила для DTO заказа',
    text: 'DTO заказа без проверок: в сервис попадает что угодно. Добавьте декораторы class-validator и настройте ValidationPipe.',
    starter: `import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min, ValidateNested } from 'class-validator';

export class OrderItemDto {
  productId: number;
  qty: number;
}

export class CreateOrderDto {
  customerName: string;
  phone: string;
  items: OrderItemDto[];
  comment: string;
}

// main.ts
app.useGlobalPipes(new ValidationPipe());

// Правила:
// customerName — непустая строка до 100 символов
// phone — строка вида +996XXXXXXXXX (@Matches(/^\\+996\\d{9}$/))
// items — массив хотя бы из одного товара, каждый проверяется как OrderItemDto
// comment — необязательная строка
// productId и qty — целые; qty не меньше 1
// ValidationPipe отбрасывает лишние поля
`,
    checks: [
      { id: 'name', topic: 's3', label: 'customerName: @IsString, @IsNotEmpty, @MaxLength(100)', test: decorated('customerName', /@IsString\(/, /@IsNotEmpty\(/, /@MaxLength\(\s*100\b/) },
      { id: 'phone', topic: 's3', label: 'phone: @Matches с шаблоном +996 и 9 цифр', test: decorated('phone', /@Matches\(\s*\/\^\\\+996(\\d|\[0-9\])\{9\}\$\//) },
      { id: 'items', topic: 's3', label: 'items: @IsArray, @ArrayMinSize(1), @ValidateNested({ each: true }), @Type(() => OrderItemDto)', test: decorated('items', /@IsArray\(/, /@ArrayMinSize\(\s*1\b/, /@ValidateNested\(\s*\{\s*each\s*:\s*true\b/, /@Type\(\s*(\(\s*\w*\s*\)|\w+)\s*=>\s*OrderItemDto\s*\)/) },
      { id: 'comment', topic: 's3', label: 'comment необязательный: @IsOptional, @IsString и comment?: string', test: both(decorated('comment', /@IsOptional\(/, /@IsString\(/), has(/comment\s*\?\s*:\s*string/)) },
      { id: 'item-rules', topic: 's3', label: 'OrderItemDto: productId — @IsInt, qty — @IsInt и @Min(1)', test: both(decorated('productId', /@IsInt\(/), decorated('qty', /@IsInt\(/, /@Min\(\s*1\b/)) },
      { id: 'pipe', topic: 's3', label: 'new ValidationPipe({ whitelist: true }) — лишние поля отбрасываются', test: (c) => /whitelist\s*:\s*true/.test(call(c.code, /new\s+ValidationPipe\(/)) },
    ],
  },
  {
    id: 'p4-prisma', topic: 's7', level: 4, type: 'code', mode: 'read', lang: 'ts', minutes: 10,
    title: 'Исправьте сервис заказов на Prisma',
    text: 'Оформление заказа ломает данные: без транзакции, с гонкой при списании, с ошибкой 500 и чужими заказами в списке. Исправьте сервис.',
    starter: `@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, items: { productId: number; qty: number }[]) {
    const order = await this.prisma.order.create({ data: { userId, status: 'new' } });
    for (const item of items) {
      const product = await this.prisma.product.findUnique({ where: { id: item.productId } });
      if (product.stock < item.qty) throw new Error('Мало товара');
      await this.prisma.product.update({
        where: { id: item.productId },
        data: { stock: product.stock - item.qty },
      });
      await this.prisma.orderItem.create({
        data: { orderId: order.id, productId: item.productId, qty: item.qty, price: product.price },
      });
    }
    return order;
  }

  findAll() {
    return this.prisma.order.findMany();
  }
}
`,
    checks: [
      { id: 'tx', topic: 's7', label: 'Всё оформление — в одной транзакции: this.prisma.$transaction(async (tx) => …)', test: (c) => { const tx = call(c.code, /\$transaction\(/); return /^\$transaction\(\s*async\s*(\([^)]*\)|\w+)\s*(:[^=]+)?=>/.test(tx) && !/this\.prisma\.\w/.test(tx); } },
      { id: 'not-found', topic: 's6', label: 'Товара нет → NotFoundException (а не падение на product.stock)', test: both(has(/if\s*\([^{;]*(!\s*product\b(?!\.)|product\s*={2,3}\s*(null|undefined))/), has(/NotFoundException/)) },
      { id: 'atomic', topic: 's7', label: 'Атомарное списание: условие stock: { gte: qty } и decrement в одном запросе', test: both(has(/stock\s*:\s*\{\s*gte\s*:/), has(/decrement\s*:/), lacks(/stock\s*:\s*product\.stock\s*-/)) },
      { id: 'http-error', topic: 's4', label: 'Нехватка товара — понятный HTTP-код (BadRequestException или ConflictException), не new Error', test: both(lacks(/throw\s+new\s+Error\(/), has(/throw\s+new\s+(BadRequest|Conflict|UnprocessableEntity)Exception\(|new\s+HttpException\([^;]*(CONFLICT|BAD_REQUEST|UNPROCESSABLE_ENTITY|\b4(00|09|22)\b)/), (c) => !/updateMany\(/.test(c.code) || /\bcount\b/.test(c.code)) },
      { id: 'own', topic: 's9', label: 'findAll(userId: number) — только заказы пользователя: where: { userId }', test: both(has(/findAll\(\s*userId\s*:\s*number\b/), has(/where\s*:\s*\{\s*userId(\s*:\s*userId)?\s*[,}]/)) },
      { id: 'include', topic: 's6', label: 'Заказы возвращаются с позициями: include: { items: true }', test: (c) => /\b(include|select)\s*:\s*\{[\s\S]*\bitems\s*:\s*(true|\{)/.test(call(c.code, /order\.findMany\(/)) },
    ],
  },
  {
    id: 'p5-auth', topic: 's8', level: 4, type: 'code', mode: 'read', lang: 'ts', minutes: 10,
    title: 'Исправьте регистрацию и вход',
    text: 'AuthService хранит пароли как есть, выдаёт лишнее в ответе и в токене, подсказывает, какие email зарегистрированы. Исправьте.',
    starter: `@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(dto: RegisterDto) {
    const user = await this.prisma.user.create({
      data: { email: dto.email, password: dto.password, name: dto.name },
    });
    return user;
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Пользователь не найден');
    if (user.password !== dto.password) throw new UnauthorizedException('Неверный пароль');
    const token = this.jwt.sign({ id: user.id, email: user.email, password: user.password });
    return { token };
  }
}
`,
    checks: [
      { id: 'hash', topic: 's8', label: 'При регистрации в базу пишется хэш: await bcrypt.hash(dto.password, 10)', test: both(has(/await\s+bcrypt\w*\.hash\(\s*(dto\.)?\w+\s*,\s*[\w.]+\s*\)|bcrypt\w*\.hashSync\(\s*(dto\.)?\w+\s*,/), lacks(/password\s*:\s*dto\.password/)) },
      { id: 'compare', topic: 's8', label: 'При входе пароль сверяется через bcrypt.compare', test: both(has(/(await\s+bcrypt\w*\.compare|bcrypt\w*\.compareSync)\(\s*(dto\.)?\w+\s*,\s*\w+\??\.\w+/), lacks(/user\.password\s*!==?\s*dto\.password/)) },
      { id: 'one-error', topic: 's8', label: 'Одна ошибка входа для обоих случаев: «Неверный email или пароль»', test: (c) => { const msgs = [...c.code.matchAll(/UnauthorizedException\(\s*(?:(['"`])(.*?)\1|([A-Za-z_][\w.]*))\s*\)/g)].map((m) => m[2] ?? m[3]); return msgs.length >= 1 && new Set(msgs).size === 1 && !/не найден/i.test(c.code); } },
      { id: 'no-hash-out', topic: 's8', label: 'register не возвращает хэш пароля (select без password или { password, ...rest })', test: noHashOut },
      { id: 'email', topic: 's8', label: 'email приводится к одному виду: trim().toLowerCase() — и при регистрации, и при входе', test: sameEmail },
      { id: 'payload', topic: 's9', label: 'В токене нет пароля: sign({ sub: user.id, role: user.role })', test: (c) => {
        const arg = call(c.code, /\.sign(?:Async)?\(/);
        const parts = [arg, ...[...arg.matchAll(/(?:\(\s*|\.\.\.\s*)([a-z]\w*)\b/gi)].map((m) => call(c.code, new RegExp(`\\b${m[1]}\\s*(?::\\s*[\\w<>]+\\s*)?=\\s*\\{`)))].join(); // sign(payload), sign({ …payload })
        return /\bsub\s*:\s*\w+\.id\b/.test(parts) && !/password/i.test(parts);
      } },
    ],
  },
  {
    id: 'p6-access', topic: 's10', level: 4, type: 'code', mode: 'read', lang: 'ts', minutes: 9,
    title: 'Права доступа к заказам',
    text: 'Любой вошедший видит чужие заказы, а удаление «защищено» заголовком от клиента. Сделайте правильные проверки на сервере.',
    starter: `@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private orders: OrdersService) {}

  // Правило: заказ видит владелец или admin; нет заказа — 404, чужой — 403
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.orders.findOne(id);
  }

  // Правило: удалять может только admin; ответ — 204 без тела
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req) {
    if (req.headers['x-role'] === 'admin') {
      return this.orders.remove(id);
    }
  }
}
`,
    checks: [
      { id: 'user', topic: 's9', label: 'Текущий пользователь берётся из токена: @CurrentUser() user в findOne', test: (c) => /@CurrentUser\([^)]*\)\s*\w+/.test(call(c.code, /findOne\(\s*@/)) },
      { id: 'not-found', topic: 's10', label: 'Заказа нет → throw new NotFoundException', test: has(/if\s*\(\s*(!\s*\w+|\w+\s*={2,3}\s*(null|undefined))\s*\)\s*(\{\s*)?throw\s+new\s+NotFoundException/) },
      { id: 'owner', topic: 's10', label: "Чужой заказ и не admin → ForbiddenException: order.userId !== user.sub && user.role !== 'admin'", test: ownerOrAdmin },
      { id: 'roles', topic: 's10', label: "Удаление — @Roles('admin') и RolesGuard", test: (c) => {
        const i = c.code.indexOf('@Delete('), top = c.code.slice(0, c.code.indexOf('export class'));
        const own = c.code.slice(c.code.lastIndexOf('}', i), c.code.indexOf('remove(', i));
        return i > -1 && /@Roles\(\s*(['"`]admin['"`]|\w+\.\w*admin)\s*\)/i.test(own) && /RolesGuard/.test(own + top.replace(/import[^;]*;/g, ''));
      } },
      { id: 'no-header', topic: 's10', label: 'Роль не читается из заголовка клиента (x-role убран)', test: lacks(/x-role/) },
      { id: 'no-content', topic: 's1', label: 'Удаление отвечает 204: @HttpCode(204)', test: has(/@HttpCode\(\s*(204|HttpStatus\.NO_CONTENT)\s*\)/) },
    ],
  },
];
