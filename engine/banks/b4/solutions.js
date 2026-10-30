// Эталонные решения практики блока 4. Видны только учителю и используются в автотестах.
export const SOLUTIONS = {
  'p1-express': `const express = require('express');
const app = express();
app.use(express.json());

let notes = [{ id: 1, text: 'Купить чай' }];
let nextId = 2;

app.get('/notes/:id', (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: 'Заметка не найдена' });
  res.json(note);
});

app.post('/notes', (req, res) => {
  const text = req.body.text;
  if (typeof text !== 'string' || text.trim() === '') {
    return res.status(400).json({ error: 'Нужен текст заметки' });
  }
  const note = { id: nextId++, text: text.trim() };
  notes.push(note);
  res.status(201).json(note);
});

app.delete('/notes/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!notes.some((n) => n.id === id)) return res.status(404).json({ error: 'Заметка не найдена' });
  notes = notes.filter((n) => n.id !== id);
  res.status(204).end();
});

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(3000);
`,

  'p2-controller': `import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Post } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly service: CategoriesService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    const category = this.service.findOne(id);
    if (!category) throw new NotFoundException('Категория не найдена');
    return category;
  }

  @Post()
  create(@Body() dto: CreateCategoryDto) {
    return this.service.create(dto);
  }
}
`,

  'p3-dto': `import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min, ValidateNested } from 'class-validator';

export class OrderItemDto {
  @IsInt()
  productId: number;

  @IsInt()
  @Min(1)
  qty: number;
}

export class CreateOrderDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  customerName: string;

  @Matches(/^\\+996\\d{9}$/)
  phone: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @IsOptional()
  @IsString()
  comment?: string;
}

// main.ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
`,

  'p4-prisma': `@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  create(userId: number, items: { productId: number; qty: number }[]) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({ data: { userId, status: 'new' } });
      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) throw new NotFoundException(\`Товар \${item.productId} не найден\`);
        const taken = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.qty } },
          data: { stock: { decrement: item.qty } },
        });
        if (taken.count === 0) throw new ConflictException(\`Недостаточно товара «\${product.title}»\`);
        await tx.orderItem.create({
          data: { orderId: order.id, productId: item.productId, qty: item.qty, price: product.price },
        });
      }
      return order;
    });
  }

  findAll(userId: number) {
    return this.prisma.order.findMany({
      where: { userId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
`,

  'p5-auth': `import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(dto: RegisterDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: { email: dto.email.trim().toLowerCase(), passwordHash, name: dto.name },
    });
    const { passwordHash: _hash, ...safe } = user;
    return safe;
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.trim().toLowerCase() } });
    const ok = user ? await bcrypt.compare(dto.password, user.passwordHash) : false;
    if (!user || !ok) throw new UnauthorizedException('Неверный email или пароль');
    const token = this.jwt.sign({ sub: user.id, role: user.role });
    return { token };
  }
}
`,

  'p6-access': `@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private orders: OrdersService) {}

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtUser) {
    const order = await this.orders.findOne(id);
    if (!order) throw new NotFoundException('Заказ не найден');
    if (order.userId !== user.sub && user.role !== 'admin') {
      throw new ForbiddenException('Это чужой заказ');
    }
    return order;
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.orders.remove(id);
  }
}
`,
};
