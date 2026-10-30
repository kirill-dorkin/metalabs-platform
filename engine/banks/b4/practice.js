// Блок 4 (Node.js и NestJS): практика «найдите и исправьте» — серверный код не запускается.
// Критерии проверяют текст без комментариев (c.code): что исправлено и что убрано.

const has = (re) => (c) => re.test(c.code);
const lacks = (re) => (c) => !re.test(c.code);
const both = (...fs) => (c) => fs.every((f) => f(c));

// Декораторы, стоящие прямо над свойством класса: «@IsString()\n  @IsNotEmpty()\n  title: string;»
export function decoratorsOf(code, prop) {
  const m = new RegExp(`\\n([ \\t]*@[^\\n]*\\n(?:[ \\t]*@[^\\n]*\\n)*)[ \\t]*(?:readonly\\s+)?${prop}\\s*[?!]?\\s*:`).exec(code);
  return m ? m[1] : '';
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
      { id: 'json', topic: 'n2', label: 'app.use(express.json()) подключён до маршрутов', test: (c) => { const j = c.code.search(/app\.use\(\s*express\.json\(\s*\)\s*\)/); const r = c.code.search(/app\.(get|post|put|patch|delete)\(/); return j > -1 && j < r; } },
      { id: 'params', topic: 'n2', label: 'id из адреса переводится в число: Number(req.params.id)', test: both(lacks(/===\s*req\.params\.id\b/), has(/(Number|parseInt)\(\s*req\.params\.id/)) },
      { id: 'not-found', topic: 'n2', label: 'Нет заметки → 404: if (!note) return res.status(404)…', test: has(/if\s*\(\s*!\s*note\s*\)\s*(\{\s*)?return\s+res\.status\(\s*404\s*\)/) },
      { id: 'validate', topic: 'n3', label: 'POST без текста (пустая строка или нет поля) → 400', test: both(has(/res\.status\(\s*400\s*\)/), has(/if\s*\(\s*!\s*(req\.body\.text|text)\b|typeof\s+(req\.body\.text|text)\s*!==\s*['"]string['"]|\.trim\(\)\s*===?\s*['"]{2}/)) },
      { id: 'created', topic: 'n2', label: 'Созданная заметка — код 201', test: has(/res\.status\(\s*201\s*\)\s*\.json\(/) },
      { id: 'order', topic: 'n2', label: 'Обработчик 404 — последним, после всех маршрутов (DELETE снова доступен)', test: (c) => { const h = c.code.search(/app\.use\(\s*\(\s*req\s*,\s*res\s*(,\s*next\s*)?\)\s*=>\s*res\.status\(\s*404\s*\)/); const last = Math.max(...['get', 'post', 'put', 'patch', 'delete'].map((m) => c.code.lastIndexOf(`app.${m}(`))); return h > -1 && h > last; } },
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
      { id: 'di', topic: 's2', label: 'Сервис внедряется через конструктор: constructor(private readonly service: CategoriesService)', test: both(lacks(/new\s+CategoriesService\(/), has(/constructor\(\s*private\s+(readonly\s+)?\w+\s*:\s*CategoriesService\s*\)/)) },
      { id: 'parse', topic: 's1', label: "id проверяется и становится числом: @Param('id', ParseIntPipe)", test: has(/@Param\(\s*['"]id['"]\s*,\s*ParseIntPipe\s*\)/) },
      { id: 'not-found', topic: 's1', label: 'Нет категории → throw new NotFoundException(…) (код 404, а не 200)', test: both(has(/throw\s+new\s+NotFoundException\(/), lacks(/return\s*\{\s*error/)) },
      { id: 'dto', topic: 's3', label: 'Тело запроса типизировано DTO: @Body() dto: CreateCategoryDto', test: has(/@Body\(\)\s*\w+\s*:\s*CreateCategoryDto/) },
      { id: 'imports', topic: 's1', label: 'NotFoundException и ParseIntPipe импортированы из @nestjs/common', test: (c) => { const m = c.code.match(/import\s*\{([^}]*)\}\s*from\s*['"]@nestjs\/common['"]/); return !!m && /\bNotFoundException\b/.test(m[1]) && /\bParseIntPipe\b/.test(m[1]); } },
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
      { id: 'name', topic: 's3', label: 'customerName: @IsString, @IsNotEmpty, @MaxLength(100)', test: decorated('customerName', /@IsString\(\)/, /@IsNotEmpty\(\)/, /@MaxLength\(\s*100\s*\)/) },
      { id: 'phone', topic: 's3', label: 'phone: @Matches с шаблоном +996 и 9 цифр', test: decorated('phone', /@Matches\(\s*\/\^\\\+996\\d\{9\}\$\//) },
      { id: 'items', topic: 's3', label: 'items: @IsArray, @ArrayMinSize(1), @ValidateNested({ each: true }), @Type(() => OrderItemDto)', test: decorated('items', /@IsArray\(\)/, /@ArrayMinSize\(\s*1\s*\)/, /@ValidateNested\(\s*\{\s*each\s*:\s*true\s*\}\s*\)/, /@Type\(\s*\(\s*\)\s*=>\s*OrderItemDto\s*\)/) },
      { id: 'comment', topic: 's3', label: 'comment необязательный: @IsOptional, @IsString и comment?: string', test: both(decorated('comment', /@IsOptional\(\)/, /@IsString\(\)/), has(/comment\s*\?\s*:\s*string/)) },
      { id: 'item-rules', topic: 's3', label: 'OrderItemDto: productId — @IsInt, qty — @IsInt и @Min(1)', test: both(decorated('productId', /@IsInt\(\)/), decorated('qty', /@IsInt\(\)/, /@Min\(\s*1\s*\)/)) },
      { id: 'pipe', topic: 's3', label: 'new ValidationPipe({ whitelist: true }) — лишние поля отбрасываются', test: has(/new\s+ValidationPipe\(\s*\{[^}]*whitelist\s*:\s*true/) },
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
      { id: 'tx', topic: 's7', label: 'Всё оформление — в одной транзакции: this.prisma.$transaction(async (tx) => …)', test: has(/\$transaction\(\s*async\s*\(\s*\w+\s*\)\s*=>/) },
      { id: 'not-found', topic: 's6', label: 'Товара нет → NotFoundException (а не падение на product.stock)', test: both(has(/if\s*\(\s*!\s*product\s*\)/), has(/NotFoundException/)) },
      { id: 'atomic', topic: 's7', label: 'Атомарное списание: условие stock: { gte: qty } и decrement в одном запросе', test: both(has(/stock\s*:\s*\{\s*gte\s*:/), has(/decrement\s*:/), lacks(/stock\s*:\s*product\.stock\s*-/)) },
      { id: 'http-error', topic: 's4', label: 'Нехватка товара — понятный HTTP-код (BadRequestException или ConflictException), не new Error', test: both(lacks(/throw\s+new\s+Error\(/), has(/throw\s+new\s+(BadRequestException|ConflictException)\(/)) },
      { id: 'own', topic: 's9', label: 'findAll(userId: number) — только заказы пользователя: where: { userId }', test: both(has(/findAll\(\s*userId\s*:\s*number\s*\)/), has(/where\s*:\s*\{\s*userId(\s*:\s*userId)?\s*\}/)) },
      { id: 'include', topic: 's6', label: 'Заказы возвращаются с позициями: include: { items: true }', test: has(/include\s*:\s*\{\s*items\s*:\s*true/) },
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
      { id: 'hash', topic: 's8', label: 'При регистрации в базу пишется хэш: await bcrypt.hash(dto.password, 10)', test: both(has(/bcrypt\.hash\(\s*dto\.password\s*,\s*\d+\s*\)/), lacks(/password\s*:\s*dto\.password/)) },
      { id: 'compare', topic: 's8', label: 'При входе пароль сверяется через bcrypt.compare', test: both(has(/bcrypt\.compare\(\s*dto\.password\s*,\s*user\.\w+\s*\)/), lacks(/user\.password\s*!==?\s*dto\.password/)) },
      { id: 'one-error', topic: 's8', label: 'Одна ошибка входа для обоих случаев: «Неверный email или пароль»', test: (c) => { const msgs = [...c.code.matchAll(/UnauthorizedException\(\s*(['"`])(.*?)\1\s*\)/g)].map((m) => m[2]); return msgs.length >= 1 && new Set(msgs).size === 1 && !/не найден/i.test(msgs[0]); } },
      { id: 'no-hash-out', topic: 's8', label: 'register не возвращает хэш пароля (select без password или { password, ...rest })', test: (c) => /const\s*\{\s*(password|passwordHash)\s*(:\s*\w+)?\s*,\s*\.\.\.\s*\w+\s*\}\s*=\s*user/.test(c.code) || (/create\(\s*\{[\s\S]*select\s*:\s*\{/.test(c.code) && !/select\s*:\s*\{[^}]*password\w*\s*:\s*true/.test(c.code)) },
      { id: 'email', topic: 's8', label: 'email приводится к одному виду: trim().toLowerCase() — и при регистрации, и при входе', test: (c) => (c.code.match(/email\.trim\(\)\.toLowerCase\(\)|email\.toLowerCase\(\)\.trim\(\)/g) || []).length >= 2 },
      { id: 'payload', topic: 's9', label: 'В токене нет пароля: sign({ sub: user.id, role: user.role })', test: both(lacks(/sign\(\s*\{[^}]*password/), has(/sign\(\s*\{[^}]*\bsub\s*:\s*user\.id/)) },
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
      { id: 'user', topic: 's9', label: 'Текущий пользователь берётся из токена: @CurrentUser() user в findOne', test: (c) => { const i = c.code.search(/findOne\(\s*@Param/); const body = c.code.indexOf('{', c.code.indexOf(')', c.code.indexOf('@CurrentUser', i))); const u = c.code.indexOf('@CurrentUser()', i); return i > -1 && u > i && u < body && /@CurrentUser\(\)\s*\w+/.test(c.code.slice(u)); } },
      { id: 'not-found', topic: 's10', label: 'Заказа нет → throw new NotFoundException', test: has(/if\s*\(\s*!\s*order\s*\)\s*(\{\s*)?throw\s+new\s+NotFoundException/) },
      { id: 'owner', topic: 's10', label: "Чужой заказ и не admin → ForbiddenException: order.userId !== user.sub && user.role !== 'admin'", test: both(has(/order\.userId\s*!==\s*\w+\.(sub|id)/), has(/\w+\.role\s*!==\s*['"]admin['"]/), has(/throw\s+new\s+ForbiddenException/)) },
      { id: 'roles', topic: 's10', label: "Удаление — @Roles('admin') и RolesGuard", test: both(has(/@Roles\(\s*['"]admin['"]\s*\)/), has(/RolesGuard/)) },
      { id: 'no-header', topic: 's10', label: 'Роль не читается из заголовка клиента (x-role убран)', test: lacks(/x-role/) },
      { id: 'no-content', topic: 's1', label: 'Удаление отвечает 204: @HttpCode(204)', test: has(/@HttpCode\(\s*(204|HttpStatus\.NO_CONTENT)\s*\)/) },
    ],
  },
];
