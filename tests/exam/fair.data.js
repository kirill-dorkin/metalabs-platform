// Варианты решений итоговых задач (27.12): good — верное, записанное иначе, bad — неверное. Проверяет fair.test.js.
// v(задача, название, [было, стало, во всех местах?], …) — правка верного ответа из ANSWERS; строка вместо правок — ответ целиком.
export const ANSWERS = {
 "l1-delivery": "// 1. deliveryPrice(sum) — цена доставки: заказ от 1000 сом — 0, от 500 до 999 — 100, меньше 500 — 200\n// 2. toPay(sum, isStudent) — к оплате: сумма + доставка. Студенту скидка 10% на сумму (не на доставку),\n//    доставка считается по сумме до скидки, итог округлён до целого\n// 3. status(minutes) — «скоро», если меньше 15 минут; «в пути» — от 15 до 44; «задерживается» — 45 и больше\n\nfunction deliveryPrice(sum) {\n  if (sum >= 1000) return 0;\n  if (sum >= 500) return 100;\n  return 200;\n}\nfunction toPay(sum, isStudent) {\n  const delivery = deliveryPrice(sum);\n  if (isStudent) sum = sum * 0.9;\n  return Math.round(sum + delivery);\n}\nfunction status(minutes) {\n  if (minutes < 15) return 'скоро';\n  if (minutes < 45) return 'в пути';\n  return 'задерживается';\n}\n",
 "l2-guests": "const guests = ['  айжан ', 'БЕКЗАТ', 'нурлан', 'айжан'];\n\n// 1. cleanName(name) — без пробелов по краям, первая буква заглавная, остальные строчные: '  айжан ' → 'Айжан'\n// 2. countLong(list, min) — сколько имён (после cleanName) длиннее min букв\n// 3. unique(list) — НОВЫЙ массив очищенных имён без повторов, в порядке появления; guests не меняется\n// 4. badge(name, n) — строка «Гость №3: Айжан» (шаблонная строка)\n\nfunction cleanName(name) {\n  const n = name.trim().toLowerCase();\n  return n[0].toUpperCase() + n.slice(1);\n}\nfunction countLong(list, min) {\n  let count = 0;\n  for (const name of list) {\n    if (cleanName(name).length > min) count++;\n  }\n  return count;\n}\nfunction unique(list) {\n  const result = [];\n  for (const name of list) {\n    const clean = cleanName(name);\n    if (!result.includes(clean)) result.push(clean);\n  }\n  return result;\n}\nfunction badge(name, n) {\n  return `Гость №${n}: ${name}`;\n}\n",
 "l3-stock": "const products = [\n  { name: 'Ручка', price: 30, stock: 120 },\n  { name: 'Тетрадь', price: 45, stock: 0 },\n  { name: 'Рюкзак', price: 1800, stock: 7 },\n];\n\n// 1. inStock(list) — массив названий товаров, которые есть на складе (stock больше 0)\n// 2. stockValue(list) — сколько стоит весь склад: сумма price × stock (для пустого списка — 0)\n// 3. findByName(list, name) — объект товара с таким названием или null, если такого нет\n// 4. restock(product, n) — увеличивает stock товара на n и возвращает новое количество\n\nfunction inStock(list) {\n  return list.filter((p) => p.stock > 0).map((p) => p.name);\n}\nfunction stockValue(list) {\n  let sum = 0;\n  for (const p of list) sum += p.price * p.stock;\n  return sum;\n}\nfunction findByName(list, name) {\n  return list.find((p) => p.name === name) || null;\n}\nfunction restock(product, n) {\n  product.stock += n;\n  return product.stock;\n}\n",
 "p1-cart": "const cart = [\n  { id: 1, title: 'Чай', price: 50, qty: 2 },\n  { id: 2, title: 'Торт', price: 200, qty: 1 },\n];\n\n// 1. addItem(cart, product) — товар уже есть: qty + 1; нет — добавить с qty: 1\n// 2. removeItem(cart, id) — убрать строку\n// 3. changeQty(cart, id, delta) — qty + delta; если стало меньше 1 — строку убрать\n// 4. cartTotal(cart) — сумма: price × qty\n\nfunction addItem(cart, product) {\n  if (cart.some((i) => i.id === product.id)) {\n    return cart.map((i) => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);\n  }\n  return [...cart, { ...product, qty: 1 }];\n}\nfunction removeItem(cart, id) {\n  return cart.filter((i) => i.id !== id);\n}\nfunction changeQty(cart, id, delta) {\n  return cart.map((i) => i.id === id ? { ...i, qty: i.qty + delta } : i).filter((i) => i.qty >= 1);\n}\nfunction cartTotal(cart) {\n  return cart.reduce((s, i) => s + i.price * i.qty, 0);\n}\n",
 "p1-express": "const express = require('express');\nconst app = express();\napp.use(express.json());\n\nlet notes = [{ id: 1, text: 'Купить чай' }];\nlet nextId = 2;\n\napp.get('/notes/:id', (req, res) => {\n  const note = notes.find((n) => n.id === Number(req.params.id));\n  if (!note) return res.status(404).json({ error: 'Not found' });\n  res.json(note);\n});\n\napp.post('/notes', (req, res) => {\n  if (!req.body.text) return res.status(400).json({ error: 'Нужен text' });\n  const note = { id: nextId++, text: req.body.text };\n  notes.push(note);\n  res.status(201).json(note);\n});\n\napp.delete('/notes/:id', (req, res) => {\n  notes = notes.filter((n) => n.id !== Number(req.params.id));\n  res.json({ ok: true });\n});\n\napp.use((req, res) => res.status(404).json({ error: 'Not found' }));\n\napp.listen(3000);\n",
 "p1-profile": "<!DOCTYPE html>\n<html lang=\"ru\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>Мой профиль</title>\n  <link rel=\"stylesheet\" href=\"styles.css\">\n</head>\n<body>\n  <header>\n    <h1>Айжан Асанова</h1>\n    <nav>\n      <a href=\"#about\">Обо мне</a>\n      <a href=\"#skills\">Навыки</a>\n    </nav>\n  </header>\n  <main>\n    <section id=\"about\">\n      <h2>Обо мне</h2>\n      <p>Учусь на фронтенд-разработчика.</p>\n      <img src=\"photo.jpg\" alt=\"Моё фото\">\n    </section>\n    <section id=\"skills\">\n      <h2>Навыки</h2>\n      <ul>\n        <li>HTML</li>\n        <li>CSS</li>\n        <li>Git</li>\n      </ul>\n      <a href=\"https://github.com\" target=\"_blank\">Мой GitHub</a>\n    </section>\n  </main>\n  <footer>\n    <p>© 2026 Айжан</p>\n  </footer>\n</body>\n</html>\n",
 "p1-receipt": "const order = [\n  { name: 'Лагман', price: 350, qty: 2 },\n  { name: 'Чай', price: 60, qty: 3 },\n  { name: 'Самса', price: 90, qty: 1 },\n];\n\n// 1. lineTotal(item) — сумма позиции: цена × количество\n// 2. orderTotal(items) — сумма всего заказа (для пустого массива — 0)\n// 3. withService(sum, percent = 10) — сумма с обслуживанием, округлённая до целого\n// 4. receiptLine(item) — строка «Лагман × 2 = 700 сом»\n\nfunction lineTotal(item) {\n  return item.price * item.qty;\n}\nfunction orderTotal(items) {\n  return items.reduce((sum, item) => sum + lineTotal(item), 0);\n}\nfunction withService(sum, percent = 10) {\n  return Math.round(sum + sum * percent / 100);\n}\nfunction receiptLine(item) {\n  return `${item.name} × ${item.qty} = ${lineTotal(item)} сом`;\n}\n",
 "p2-card": "* {\n  box-sizing: border-box;\n}\n.card {\n  width: 320px;\n  padding: 24px;\n  border: 1px solid #ccc;\n  border-radius: 16px;\n  margin-bottom: 20px;\n}\n.card-title {\n  font-size: 24px;\n}\n.card-price {\n  color: green;\n  font-weight: 700;\n}\n.card-badge {\n  display: inline-block;\n  padding: 4px 12px;\n}\n",
 "p2-controller": "import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Post } from '@nestjs/common';\nimport { CategoriesService } from './categories.service';\nimport { CreateCategoryDto } from './dto/create-category.dto';\n\n@Controller('categories')\nexport class CategoriesController {\n  constructor(private readonly service: CategoriesService) {}\n\n  @Get()\n  findAll() {\n    return this.service.findAll();\n  }\n\n  @Get(':id')\n  findOne(@Param('id', ParseIntPipe) id: number) {\n    const category = this.service.findOne(id);\n    if (!category) throw new NotFoundException('Категория не найдена');\n    return category;\n  }\n\n  @Post()\n  create(@Body() dto: CreateCategoryDto) {\n    return this.service.create(dto);\n  }\n}\n",
 "p2-grades": "const students = [\n  { name: 'Айжан', grades: [5, 4, 5] },\n  { name: 'Бекзат', grades: [3, 3, 4] },\n  { name: 'Нурлан', grades: [2, 3, 2] },\n];\n\n// 1. average(grades) — средний балл, округлённый до десятых (число): [5, 4, 5] → 4.7\n// 2. best(list) — имя ученика с лучшим средним\n// 3. failing(list) — массив имён, у кого средний ниже 3\n// 4. withAverage(list) — НОВЫЙ массив объектов { name, avg }; исходный не меняется\n\nfunction average(grades) {\n  const sum = grades.reduce((a, b) => a + b, 0);\n  return Math.round(sum / grades.length * 10) / 10;\n}\nfunction best(list) {\n  return list.reduce((a, b) => average(b.grades) > average(a.grades) ? b : a).name;\n}\nfunction failing(list) {\n  return list.filter((s) => average(s.grades) < 3).map((s) => s.name);\n}\nfunction withAverage(list) {\n  return list.map((s) => ({ name: s.name, avg: average(s.grades) }));\n}\n",
 "p2-reducer": "const initialState = { items: [], promo: null };\n\n// cartReducer(state = initialState, action):\n//   'cart/added'      payload: { id, title, price } — добавить (или qty + 1, если уже есть)\n//   'cart/removed'    payload: id — убрать строку\n//   'cart/cleared'    — пустая корзина, промокод тоже сбросить\n//   'cart/promoSet'   payload: строка — сохранить промокод\n//   любой другой action — вернуть ТОТ ЖЕ объект state\n\nfunction cartReducer(state = initialState, action) {\n  switch (action.type) {\n    case 'cart/added': {\n      const exists = state.items.find((i) => i.id === action.payload.id);\n      if (exists) {\n        return { ...state, items: state.items.map((i) => i.id === action.payload.id ? { ...i, qty: i.qty + 1 } : i) };\n      }\n      return { ...state, items: [...state.items, { ...action.payload, qty: 1 }] };\n    }\n    case 'cart/removed':\n      return { ...state, items: state.items.filter((i) => i.id !== action.payload) };\n    case 'cart/cleared':\n      return initialState;\n    case 'cart/promoSet':\n      return { ...state, promo: action.payload };\n    default:\n      return state;\n  }\n}\n",
 "p3-counter": "const PRICE = 3500;\n\n// Найдите элементы и повесьте обработчики:\n// «+» — количество +1, «−» — −1, но не меньше 1; сумма в .total — «10500 сом»\n// ♡ — переключает класс active и текст: в избранном «♥», иначе «♡»\n\nconst minus = document.querySelector('.minus');\nconst plus = document.querySelector('.plus');\nconst countEl = document.querySelector('.count');\nconst total = document.querySelector('.total');\nconst fav = document.querySelector('.fav');\nlet count = 1;\nfunction render() {\n  countEl.textContent = count;\n  total.textContent = `${count * PRICE} сом`;\n}\nplus.addEventListener('click', () => {\n  count++;\n  render();\n});\nminus.addEventListener('click', () => {\n  if (count > 1) count--;\n  render();\n});\nfav.addEventListener('click', () => {\n  fav.classList.toggle('active');\n  fav.textContent = fav.classList.contains('active') ? '♥' : '♡';\n});\n",
 "p3-dto": "import { Type } from 'class-transformer';\nimport { ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min, ValidateNested } from 'class-validator';\n\nexport class OrderItemDto {\n  @IsInt()\n  productId: number;\n\n  @IsInt()\n  @Min(1)\n  qty: number;\n}\n\nexport class CreateOrderDto {\n  @IsString()\n  @IsNotEmpty()\n  @MaxLength(100)\n  customerName: string;\n\n  @Matches(/^\\+996\\d{9}$/)\n  phone: string;\n\n  @IsArray()\n  @ArrayMinSize(1)\n  @ValidateNested({ each: true })\n  @Type(() => OrderItemDto)\n  items: OrderItemDto[];\n\n  @IsOptional()\n  @IsString()\n  comment?: string;\n}\n\n// main.ts\napp.useGlobalPipes(new ValidationPipe({ whitelist: true }));\n",
 "p3-header": ".header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 16px 24px;\n}\n.menu {\n  display: flex;\n  gap: 16px;\n}\n.menu a {\n  text-decoration: none;\n}\n.login {\n  padding: 10px 20px;\n  border: 2px solid black;\n  border-radius: 999px;\n}\n",
 "p3-selectors": "const products = [\n  { id: 1, title: 'Зелёный чай', category: 'drinks', price: 60, inStock: true },\n  { id: 2, title: 'Кофе', category: 'drinks', price: 120, inStock: false },\n  { id: 3, title: 'Медовик', category: 'desserts', price: 250, inStock: true },\n  { id: 4, title: 'Чизкейк', category: 'desserts', price: 300, inStock: true },\n];\n\n// 1. selectVisible(products, filters) — filters: { query, category, onlyInStock }\n//    query — без учёта регистра по title ('' — все); category: 'all' или категория; onlyInStock — только в наличии\n// 2. selectStats(list) — { count, total, avg }: число, сумма цен, средняя цена (целое; для пустого — 0)\n// 3. sortBy(list, field) — НОВЫЙ массив по возрастанию поля ('price' или 'title')\n\nfunction selectVisible(products, filters) {\n  const { query, category, onlyInStock } = filters;\n  return products.filter((p) =>\n    p.title.toLowerCase().includes(query.toLowerCase()) &&\n    (category === 'all' || p.category === category) &&\n    (!onlyInStock || p.inStock));\n}\nfunction selectStats(list) {\n  const total = list.reduce((s, p) => s + p.price, 0);\n  return { count: list.length, total, avg: list.length ? Math.round(total / list.length) : 0 };\n}\nfunction sortBy(list, field) {\n  return [...list].sort((a, b) => {\n    if (a[field] > b[field]) return 1;\n    if (a[field] < b[field]) return -1;\n    return 0;\n  });\n}\n",
 "p4-catalog": ".catalog {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 16px;\n}\n.product {\n  display: flex;\n  flex-direction: column;\n}\n.product-button {\n  margin-top: auto;\n}\n@media (min-width: 760px) {\n  .catalog {\n    grid-template-columns: repeat(3, 1fr);\n  }\n  .product--featured {\n    grid-column: span 2;\n  }\n}\n",
 "p4-list-fix": "import { useState } from 'react';\n\nexport default function ProductList({ products }) {\n  const [cart, setCart] = useState([]);\n\n  function add(product) {\n    setCart([...cart, product]);\n  }\n\n  return (\n    <div>\n      <ul>\n        {products.map((p) => (\n          <li key={p.id}>\n            {p.title} — {p.price} сом\n            <button onClick={() => add(p)}>В корзину</button>\n          </li>\n        ))}\n      </ul>\n      <p>В корзине: {cart.length}</p>\n    </div>\n  );\n}\n",
 "p4-order-form": "const form = document.querySelector('.order');\n\n// По submit:\n// — страница не перезагружается\n// — пустое имя или количество меньше 1 → текст ошибки в .error, заказ не добавляется\n// — иначе: в .orders новый li «Айжан × 2», ошибка стирается, форма очищается\n\nconst errorEl = document.querySelector('.error');\nconst orders = document.querySelector('.orders');\nform.addEventListener('submit', (e) => {\n  e.preventDefault();\n  const name = form.elements.name.value.trim();\n  const qty = Number(form.elements.qty.value);\n  if (!name) {\n    errorEl.textContent = 'Введите имя';\n    return;\n  }\n  if (qty < 1) {\n    errorEl.textContent = 'Количество должно быть не меньше 1';\n    return;\n  }\n  const li = document.createElement('li');\n  li.textContent = `${name} × ${qty}`;\n  orders.append(li);\n  errorEl.textContent = '';\n  form.reset();\n});\n",
 "p4-prisma": "@Injectable()\nexport class OrdersService {\n  constructor(private prisma: PrismaService) {}\n\n  async create(userId: number, items: { productId: number; qty: number }[]) {\n    return this.prisma.$transaction(async (tx) => {\n      const order = await tx.order.create({ data: { userId, status: 'new' } });\n      for (const item of items) {\n        const product = await tx.product.findUnique({ where: { id: item.productId } });\n        if (!product) throw new NotFoundException('Товар не найден');\n        const updated = await tx.product.updateMany({\n          where: { id: item.productId, stock: { gte: item.qty } },\n          data: { stock: { decrement: item.qty } },\n        });\n        if (updated.count === 0) throw new BadRequestException('Мало товара');\n        await tx.orderItem.create({\n          data: { orderId: order.id, productId: item.productId, qty: item.qty, price: product.price },\n        });\n      }\n      return tx.order.findUnique({ where: { id: order.id }, include: { items: true } });\n    });\n  }\n\n  findAll(userId: number) {\n    return this.prisma.order.findMany({ where: { userId }, include: { items: true } });\n  }\n}\n",
 "p5-auth": "@Injectable()\nexport class AuthService {\n  constructor(private prisma: PrismaService, private jwt: JwtService) {}\n\n  async register(dto: RegisterDto) {\n    const email = dto.email.trim().toLowerCase();\n    const hash = await bcrypt.hash(dto.password, 10);\n    const user = await this.prisma.user.create({\n      data: { email, password: hash, name: dto.name },\n    });\n    const { password, ...rest } = user;\n    return rest;\n  }\n\n  async login(dto: LoginDto) {\n    const email = dto.email.trim().toLowerCase();\n    const user = await this.prisma.user.findUnique({ where: { email } });\n    if (!user) throw new UnauthorizedException('Неверный email или пароль');\n    const ok = await bcrypt.compare(dto.password, user.password);\n    if (!ok) throw new UnauthorizedException('Неверный email или пароль');\n    const token = this.jwt.sign({ sub: user.id, role: user.role });\n    return { token };\n  }\n}\n",
 "p5-catalog": "// 1. async getProducts(url) — fetch + проверка res.ok (иначе throw) + res.json()\n// 2. inStock(products) — только товары в наличии\n// 3. async showCatalog(url) — пока грузится, в .status «Загрузка…»;\n//    успех: .status пустой, в .catalog по li «Чай — 50 сом» на каждый товар в наличии (без повторов при повторном вызове);\n//    ошибка: в .status «Не удалось загрузить»\n// 4. При запуске: showCatalog('/api/products')\n\nconst statusEl = document.querySelector('.status');\nconst catalog = document.querySelector('.catalog');\nasync function getProducts(url) {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error('Ошибка ' + res.status);\n  return res.json();\n}\nfunction inStock(products) {\n  return products.filter((p) => p.inStock);\n}\nasync function showCatalog(url) {\n  statusEl.textContent = 'Загрузка…';\n  try {\n    const products = await getProducts(url);\n    catalog.innerHTML = '';\n    inStock(products).forEach((p) => {\n      const li = document.createElement('li');\n      li.textContent = `${p.title} — ${p.price} сом`;\n      catalog.append(li);\n    });\n    statusEl.textContent = '';\n  } catch (e) {\n    statusEl.textContent = 'Не удалось загрузить';\n  }\n}\nshowCatalog('/api/products');\n",
 "p5-effect-fix": "import { useEffect, useState } from 'react';\n\nexport default function ProductPage({ id }) {\n  const [product, setProduct] = useState(null);\n  const [loading, setLoading] = useState(true);\n  const [error, setError] = useState(null);\n\n  useEffect(() => {\n    async function load() {\n      setLoading(true);\n      setError(null);\n      try {\n        const r = await fetch(`/api/products/${id}`);\n        if (!r.ok) throw new Error('Ошибка сервера');\n        const data = await r.json();\n        setProduct(data);\n      } catch (e) {\n        setError(e.message);\n      } finally {\n        setLoading(false);\n      }\n    }\n    load();\n  }, [id]);\n\n  if (error) return <p>{error}</p>;\n  if (loading || !product) return <p>Загрузка…</p>;\n\n  return (\n    <article>\n      <h1>{product.title}</h1>\n      <p>{product.price} сом</p>\n    </article>\n  );\n}\n",
 "p5-position": "/* Ваш CSS */\n.photo {\n  height: 160px;\n  background: #e5e7eb;\n}\n\n.product {\n  position: relative;\n}\n.sale {\n  position: absolute;\n  top: 12px;\n  right: 12px;\n}\n.chat {\n  position: fixed;\n  right: 24px;\n  bottom: 24px;\n  z-index: 10;\n}\n",
 "p6-access": "@Controller('orders')\n@UseGuards(JwtAuthGuard)\nexport class OrdersController {\n  constructor(private orders: OrdersService) {}\n\n  @Get(':id')\n  async findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user) {\n    const order = await this.orders.findOne(id);\n    if (!order) throw new NotFoundException('Заказ не найден');\n    if (order.userId !== user.sub && user.role !== 'admin') {\n      throw new ForbiddenException('Нет доступа');\n    }\n    return order;\n  }\n\n  @Delete(':id')\n  @Roles('admin')\n  @UseGuards(RolesGuard)\n  @HttpCode(204)\n  remove(@Param('id', ParseIntPipe) id: number) {\n    return this.orders.remove(id);\n  }\n}\n",
 "p6-form-fix": "import { useState } from 'react';\n\nexport default function AddProduct({ onAdd }) {\n  const [form, setForm] = useState({ title: '', price: '' });\n\n  function handleChange(e) {\n    setForm({ ...form, [e.target.name]: e.target.value });\n  }\n\n  function handleSubmit(e) {\n    e.preventDefault();\n    if (!form.title.trim()) return;\n    onAdd({ ...form, price: Number(form.price) });\n    setForm({ title: '', price: '' });\n  }\n\n  return (\n    <form onSubmit={handleSubmit}>\n      <input name=\"title\" value={form.title} onChange={handleChange} />\n      <input name=\"price\" type=\"number\" value={form.price} onChange={handleChange} />\n      <button>Добавить</button>\n    </form>\n  );\n}\n",
 "p6-form": "<form>\n  <label for=\"name\">Имя</label>\n  <input type=\"text\" id=\"name\" name=\"name\" required>\n  <label for=\"email\">Email</label>\n  <input type=\"email\" id=\"email\" name=\"email\" required>\n  <label for=\"phone\">Телефон</label>\n  <input type=\"tel\" id=\"phone\" name=\"phone\">\n  <label for=\"direction\">Направление</label>\n  <select id=\"direction\" name=\"direction\">\n    <option value=\"\">Выберите направление</option>\n    <option value=\"frontend\">Frontend</option>\n    <option value=\"backend\">Backend</option>\n  </select>\n  <label for=\"message\">Сообщение</label>\n  <textarea id=\"message\" name=\"message\" minlength=\"10\"></textarea>\n  <button type=\"submit\">Отправить</button>\n</form>\n",
 "p6-orders-ts": "type OrderStatus = 'new' | 'paid' | 'shipped' | 'cancelled';\ninterface Order {\n  readonly id: number;\n  customer: string;\n  total: number;\n  status: OrderStatus;\n  comment?: string;\n}\n// 1. type OrderStatus — одна из строк: 'new' | 'paid' | 'shipped' | 'cancelled'\n// 2. interface Order: id — число только для чтения, customer — строка, total — число,\n//    status — OrderStatus, comment — необязательная строка\n// 3. nextStatus(status: OrderStatus): OrderStatus — new → paid → shipped; shipped и cancelled не меняются\n// 4. sumByStatus(orders: Order[], status: OrderStatus): number — сумма total заказов с этим статусом\n// 5. class OrderBook: приватный список заказов, add(order), count(), paidTotal()\n\nconst orders: Order[] = [\n  { id: 1, customer: 'Айжан', total: 1200, status: 'paid' },\n  { id: 2, customer: 'Бекзат', total: 800, status: 'new' },\n  { id: 3, customer: 'Нурлан', total: 500, status: 'paid', comment: 'без лука' },\n];\n\nfunction nextStatus(status: OrderStatus): OrderStatus {\n  if (status === 'new') return 'paid';\n  if (status === 'paid') return 'shipped';\n  return status;\n}\nfunction sumByStatus(orders: Order[], status: OrderStatus): number {\n  return orders.filter((o) => o.status === status).reduce((s, o) => s + o.total, 0);\n}\nclass OrderBook {\n  private orders: Order[] = [];\n  add(order: Order): void {\n    this.orders.push(order);\n  }\n  count(): number {\n    return this.orders.length;\n  }\n  paidTotal(): number {\n    return sumByStatus(this.orders, 'paid');\n  }\n}\n",
 "p7-conflict": "<header class=\"header\">\n  <h1>Кофейня Утро ☕ — с 8:00</h1>\n  <nav>\n    <a href=\"menu.html\">Меню</a>\n    <a href=\"contacts.html\">Контакты</a>\n  </nav>\n</header>\n"
};

// намеренно строго или вне проверки: пропускаем
export const STRICT = ["styles.css?v=1", "rem", "#0d9488", "47.5rem", "лишний чекбокс", "export", "innerText", "await на верхнем", "хвостовая запятая", "#orders", "вместо №", "нет «Загрузка", "лишний new ValidationPipe"];

export function variants({ v, A, good, bad }) {
  (() => { good();
const P='p1-profile';
v(P,'doctype мелко, ru-RU',['<!DOCTYPE','<!doctype'],['lang="ru"',"lang='ru-RU'"]);
v(P,'utf-8, ./styles.css, br/',['UTF-8','utf-8'],['"styles.css"','"./styles.css"'],['<h2>Обо мне</h2>','<h2>Обо мне</h2><br/><hr>']);
v(P,'css/styles.css, h1 и nav в div',['"styles.css"','"css/styles.css"'],['<header>','<header><div class="container">'],['</header>','</div></header>']);
v(P,'nav через ul',['<a href="#about">Обо мне</a>','<ul><li><a href="#about">Обо мне</a></li>'],['<a href="#skills">Навыки</a>','<li><a href="#skills">Навыки</a></li></ul>']);
v(P,'&copy;, time',['© 2026 Айжан','&copy; <time datetime="2026">2026</time>г. Айжан']);
v(P,'карточка со своим footer раньше общего',['<h2>Навыки</h2>','<h2>Навыки</h2><article><h3>Проект</h3><footer>GitHub</footer></article>']);
v(P,'карточка со своим header и img в header',['<h2>Обо мне</h2>','<header><h2>Обо мне</h2></header>']);
v(P,'svg и iframe, > в alt',['alt="Моё фото"','alt="Я > всех"'],['<ul>','<svg viewBox="0 0 1 1"><path d="M0 0"/></svg><ul>']);
v(P,'без кавычек у href со слешем',['href="https://github.com"','href=https://github.com/']);
v(P,'styles.css?v=1',['styles.css','styles.css?v=1']);
v(P,'ЗАГЛАВНЫЕ теги',['<header>','<HEADER>'],['</header>','</HEADER>'],['<ul>','<UL>'],['</ul>','</UL>']);
const C='p2-card';
v(C,'before/after',['* {','*, *::before, *::after {']);
v(C,'inherit',['* {\n  box-sizing: border-box;\n}','html { box-sizing: border-box; }\n*, *::before, *::after { box-sizing: inherit; }']);
v(C,'раздельная рамка, bold, #16a34a',['border: 1px solid #ccc','border-width:1px;border-style:solid;border-color:#ddd'],['700','bold'],['green','#16a34a']);
v(C,'rgb через пробел в рамке',['#ccc','rgb(0 0 0 / 10%)']);
v(C,'rgb(200 200 200) в рамке',['#ccc','rgb(200 200 200)']);
v(C,'rgba с запятыми',['#ccc','rgba(0, 0, 0, 0.1)']);
v(C,'var цвет',['* {',':root { --green: #16a34a; }\n* {'],['color: green','color: var(--green)']);
v(C,'padding-inline/block',['padding: 4px 12px','padding-block: 4px; padding-inline: 12px']);
v(C,'margin 0 0 20px, вложенность',['margin-bottom: 20px;\n}','margin: 0 0 20px;\n  & .card-title { color: #111 }\n}'],['.card-title {','.card .card-title {']);
v(C,'rem',['padding: 24px','padding: 1.5rem'],['font-size: 24px','font-size: 1.5rem']);
v(C,'font шорткат',['font-size: 24px','font: 700 24px/1.2 Arial, sans-serif']);
v(C,'font шорткат цена',['font-weight: 700','font: 700 20px Arial']);
v(C,'import гугл-шрифт',['* {',"@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap');\n* {"]);
v(C,'hsl deg',['color: green','color: hsl(120deg 100% 25%)']);
v(C,'зелёный #4caf50',['color: green','color: #4CAF50']);v(C,'#006400',['color: green','color: #006400']);v(C,'#065f46',['color: green','color: #065f46']);v(C,'#059669',['color: green','color: #059669']);v(C,'#0d9488',['color: green','color: #0d9488']);v(C,'#004d00',['color: green','color: #004d00']);v(C,'#14532d',['color: green','color: #14532d']);
v(C,'последняя без ; и слитно',['font-weight: 700;','font-weight:700']);
v(C,'статья.card, h3.card-title',['.card {','article.card{'],['.card-title {','h3.card-title{'],['.card-price {','p.card-price{']);
const H='p3-header';
v(H,'padding-inline/block',['padding: 16px 24px','padding-block: 16px; padding-inline: 24px']);
v(H,'по сторонам, column-gap',['padding: 16px 24px','padding-top:16px;padding-bottom:16px;padding-left:24px;padding-right:24px'],['gap: 16px','column-gap: 16px']);
v(H,'.menu > a, text-decoration-line',['.menu a','.menu > a'],['text-decoration:','text-decoration-line:']);
v(H,'header .menu a:hover',['.menu a {','.header .menu a:hover { text-decoration: underline }\n.menu a, .login, .logo {']);
v(H,'.menu a:link',['.menu a {','.menu a:link {']);
v(H,'place-items',['align-items','place-items']);
v(H,'grid-gap/flex-flow',['gap: 16px','grid-gap: 16px'],['justify-content: space-between','justify-content:space-between;flex-flow:row nowrap']);
v(H,'рамка currentColor',['2px solid black','solid 2px currentColor']);
const K='p4-catalog';
v(K,'grid-column 1/3',['span 2','1/3']);v(K,'1 / 3',['span 2','1 / 3']);v(K,'1/span 2',['span 2','1/span 2']);
v(K,'start/end',['grid-column: span 2','grid-column-start: 1; grid-column-end: 3']);
v(K,'end span 2',['grid-column: span 2','grid-column-end: span 2']);
v(K,'auto / span 2',['span 2','auto / span 2']);
v(K,'minmax(0,1fr)',['repeat(3, 1fr)','repeat(3, minmax(0, 1fr))']);
v(K,'repeat(3,1fr) grid-gap',['repeat(3, 1fr)','repeat(3,1fr)'],['gap','grid-gap']);
v(K,'screen and',['@media (min-width','@media screen and (min-width']);
v(K,'only screen and',['@media (min-width','@media only screen and (min-width']);
v(K,'width >=',['(min-width: 760px)','(width >= 760px)']);
v(K,'вложенный медиа',['  gap: 16px;\n}','  gap: 16px;\n  @media (min-width: 760px) { grid-template-columns: repeat(3, 1fr); }\n}']);
v(K,'margin auto 0 0, flex-flow',['margin-top: auto','margin: auto 0 0'],['flex-direction: column','flex-flow: column']);
v(K,'47.5rem',['760px','47.5rem']);
v(K,'медиа в начале, 1fr после выше',['grid-template-columns: 1fr','grid-template-columns: repeat(1,1fr)']);
const S='p5-position';
v(S,'inset',['top: 12px;\n  right: 12px','inset: 12px 12px auto auto'],['right: 24px;\n  bottom: 24px','inset: auto 24px 24px auto']);
v(S,'.product .sale, 9999',['.sale {','.product .sale {'],['z-index: 10','z-index: 9999']);
v(S,'button.chat, порядок',['.chat {','button.chat {']);
const F='p6-form';
v(F,'одинарные, label вокруг',['<label for="name">Имя</label>\n  <input type="text" id="name" name="name" required>',"<label for='name'>Имя <input name='name' id='name' type='text' required='required' /></label>"]);
v(F,'поля в div, fieldset',['<form>','<form action="#" method="post"><fieldset><legend>Запись</legend>'],['</form>','</fieldset></form>']);
v(F,'disabled selected',['<option value="">','<option value="" disabled selected hidden>'],['</option>\n    <option value="front','\n    <option value="front']);
v(F,'без кавычек',['type="submit"','type=submit'],['type="tel" id="phone" name="phone"','type=tel id=phone name=phone']);
v(F,'value без кавычек пуст',['<option value="">','<option value>']);
v(F,'id другие, br',['for="name"','for="user-name"'],['id="name"','id="user-name"'],['name="name" required>','name="name" required><br>']);
v(F,'form как div обёртка + h2',['<form>','<section><h2>Запись</h2><form>'],['</form>','</form></section>']);
v(F,'лишний чекбокс в label',['<button','<label><input type="checkbox" name="agree"> Согласен</label>\n  <button']);
const G='p7-conflict';
v(G,'br, nbsp',['☕ — с 8:00','☕<br>с&nbsp;8:00']);v(G,'ul, другой порядок',['☕ — с 8:00','— с 8:00 ☕️'],['<nav>','<nav><ul><li>'],['Меню</a>','Меню</a></li><li>'],['</nav>','</li></ul></nav>']);
v(G,'span',['☕ — с 8:00','☕ <span>с 8:00</span>']);v(G,'с 8:00 через (с 8:00)',['— с 8:00','(с 8:00)']);
bad();
v(K,'НЕВЕРНО: span 2 и на телефоне',['  .product--featured {\n    grid-column: span 2;\n  }\n',''],['.product-button {','.product--featured { grid-column: span 2; }\n.product-button {']);
v(P,'НЕВЕРНО: ul только в меню, списка навыков нет',['<a href="#about">Обо мне</a>','<ul><li><a href="#about">Обо мне</a></li><li><a href="#s">С</a></li>'],['<a href="#skills">Навыки</a>','<li><a href="#skills">Навыки</a></li></ul>'],['<ul>\n        <li>HTML</li>\n        <li>CSS</li>\n        <li>Git</li>\n      </ul>','']);
v(P,'НЕВЕРНО: h1 вне header',['<h1>Айжан Асанова</h1>',''],['<main>','<main><h1>Я</h1>']);
v(C,'НЕВЕРНО: стили через теги',['.card-title {','h3 {'],['.card-price {','p {']);
v(H,'НЕВЕРНО: нет flex у меню',['.menu {\n  display: flex;','.menu {']);
v(S,'НЕВЕРНО: sticky, нет relative',['position: fixed','position: sticky'],['position: relative','']);
v(F,'НЕВЕРНО: пустые label, name обязателен у phone',['name="phone">','name="phone" required>'],['>Имя<','><']);
v(G,'НЕВЕРНО: остался маркер',['<nav>','=======\n<nav>']);
  })();
  (() => { good();
const starter=(id)=>{const s=A(id);return s};
let P='p1-receipt';
v(P,'стрелки, деструктуризация',['function lineTotal(item) {\n  return item.price * item.qty;\n}','const lineTotal = ({ price, qty }) => price * qty;'],['Math.round(sum + sum * percent / 100)','Math.round(sum * (1 + percent / 100))']);
v(P,'for, toFixed+Number',['return items.reduce((sum, item) => sum + lineTotal(item), 0)','let s = 0; for (const i of items) s += lineTotal(i); return s'],['Math.round(sum + sum * percent / 100)','Number((sum + sum / 100 * percent).toFixed(0))']);
v(P,'конкатенация',['`${item.name} × ${item.qty} = ${lineTotal(item)} сом`','item.name + " × " + item.qty + " = " + lineTotal(item) + " сом"']);
v(P,'x латинская вместо ×',['} × ${','} x ${']);v(P,'х русская',['} × ${','} х ${']);
v(P,'export',['function lineTotal','export function lineTotal']);
P='p2-grades';
v(P,'toFixed',['Math.round(sum / grades.length * 10) / 10','Number((sum / grades.length).toFixed(1))']);
v(P,'best через sort копии',['return list.reduce((a, b) => average(b.grades) > average(a.grades) ? b : a).name','return [...list].sort((a, b) => average(b.grades) - average(a.grades))[0].name']);
v(P,'forEach + max',['return list.reduce((a, b) => average(b.grades) > average(a.grades) ? b : a).name','const m = Math.max(...list.map(s => average(s.grades))); return list.find(s => average(s.grades) === m).name']);
v(P,'reduce с новой строки, avg первым',['{ name: s.name, avg: average(s.grades) }','{ avg: average(s.grades), name: s.name }'],['.reduce((a, b) => a + b','\n    .reduce((a, b) => a + b']);
v(P,'комментарий про for (',['function best','// без for (так просили)\nfunction best']);
P='p3-counter';
v(P,'innerText, onclick нет',['textContent','innerText',true]);
v(P,'count из страницы',['let count = 1;\n',''],['count++;\n  render()','countEl.textContent = Number(countEl.textContent) + 1; total.textContent = countEl.textContent * PRICE + " сом"'],['if (count > 1) count--;\n  render()','if (+countEl.textContent > 1) countEl.textContent -= 1; total.textContent = countEl.textContent * PRICE + " сом"'],['function render() {\n  countEl.textContent = count;\n  total.textContent = `${count * PRICE} сом`;\n}\n','']);
v(P,'делегирование',["plus.addEventListener('click', () => {\n  count++;\n  render();\n});\nminus.addEventListener('click', () => {\n  if (count > 1) count--;\n  render();\n});","document.querySelector('.qty').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.matches('.plus')) count++; else count = Math.max(1, count - 1); render(); });"]);
v(P,'именованные функции, getElementsByClassName',["document.querySelector('.plus')","document.getElementsByClassName('plus')[0]"],["minus.addEventListener('click', () => {\n  if (count > 1) count--;\n  render();\n});","function dec() { if (count === 1) return; count -= 1; render(); }\nminus.addEventListener(\"click\", dec);"]);
v(P,'fav через toggle-результат, innerHTML',["fav.classList.toggle('active');\n  fav.textContent = fav.classList.contains('active') ? '♥' : '♡'","const on = fav.classList.toggle('active'); fav.innerHTML = on ? '♥' : '♡'"]);
v(P,'DOMContentLoaded',["const minus","document.addEventListener('DOMContentLoaded', () => {\nconst minus"],["'♥' : '♡';\n});","'♥' : '♡';\n});\n});"]);
v(P,'минус disabled при 1',["  countEl.textContent = count;","  countEl.textContent = count; minus.disabled = count === 1;"],["let count = 1;","let count = 1; minus.disabled = true;"]);
P='p4-order-form';
v(P,'form.name.value',['form.elements.name.value','form.name.value'],['form.elements.qty.value','form.qty.value']);
v(P,'FormData',["const name = form.elements.name.value.trim();\n  const qty = Number(form.elements.qty.value);","const data = new FormData(form); const name = data.get('name').trim(); const qty = +data.get('qty');"]);
v(P,'fromEntries(FormData(e.target))',["const name = form.elements.name.value.trim();\n  const qty = Number(form.elements.qty.value);","let { name, qty } = Object.fromEntries(new FormData(e.target)); name = name.trim(); qty = parseInt(qty, 10);"]);
v(P,'селекторы, одно условие, else',["form.elements.name","document.querySelector('input[name=\"name\"]')"],["form.elements.qty","form.querySelector('[name=\"qty\"]')"],["if (!name) {\n    errorEl.textContent = 'Введите имя';\n    return;\n  }\n  if (qty < 1)","if (name === '' || qty < 1)"],["orders.append(li)","orders.appendChild(li)"]);
v(P,'onsubmit, value=""',["form.addEventListener('submit', (e) => {","form.onsubmit = function (e) {"],["form.reset();\n});","form.elements.name.value = ''; form.elements.qty.value = 1;\n};"]);
v(P,'innerText',["li.textContent","li.innerText"],["errorEl.textContent","errorEl.innerText",true]);
v(P,'x вместо ×',['} × ${','} x ${']);
v(P,'valueAsNumber, isNaN',["Number(form.elements.qty.value)","form.elements.qty.valueAsNumber"]);
v(P,'const {name, qty} = form.elements',["const name = form.elements.name.value.trim();\n  const qty = Number(form.elements.qty.value);","const { name: n, qty: q } = form.elements; const name = n.value.trim(), qty = Number(q.value);"]);
v(P,'стирание ошибки таймером',["errorEl.textContent = 'Введите имя';","errorEl.textContent = 'Введите имя'; setTimeout(() => { errorEl.textContent = ''; }, 2000);"]);
P='p5-catalog';
v(P,'const status',['statusEl','status',true]);
v(P,'- вместо —',['} — ${','} - ${']);
v(P,'then-цепочка',["async function getProducts(url) {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error('Ошибка ' + res.status);\n  return res.json();\n}","const getProducts = (url) => fetch(url).then((r) => { if (!r.ok) throw Error('bad'); return r.json(); });"]);
v(P,'innerHTML map join',["catalog.innerHTML = '';\n    inStock(products).forEach((p) => {\n      const li = document.createElement('li');\n      li.textContent = `${p.title} — ${p.price} сом`;\n      catalog.append(li);\n    });","catalog.innerHTML = inStock(products).map(({title, price}) => `<li>${title} — ${price} сом</li>`).join('');"]);
v(P,'replaceChildren, finally',["catalog.innerHTML = ''","catalog.replaceChildren()"]);
v(P,'в try проверка res.ok через if ok',["if (!res.ok) throw new Error('Ошибка ' + res.status);\n  return res.json();","if (res.ok) { const data = await res.json(); return data; }\n  throw new Error('нет');"]);
v(P,'await на верхнем уровне',["showCatalog('/api/products');\n","await showCatalog('/api/products');\n"]);
v(P,'li с кнопкой/span',["li.textContent = `${p.title} — ${p.price} сом`","li.innerHTML = `<b>${p.title}</b> — <span>${p.price} сом</span>`"]);
P='p6-orders-ts';
v(P,'|-столбик, запятые, без ;',["'new' | 'paid' | 'shipped' | 'cancelled';","\n  | 'new'\n  | 'paid'\n  | 'shipped'\n  | 'cancelled'"],['customer: string;\n  total: number;','customer: string,\n  total: number,']);
v(P,'стрелки',['function nextStatus(status: OrderStatus): OrderStatus {','const nextStatus = (status: OrderStatus): OrderStatus => {']);
v(P,'constructor(private …)',['private orders: Order[] = [];','constructor(private orders: Order[] = []) {}']);
v(P,'enum? switch',["if (status === 'new') return 'paid';\n  if (status === 'paid') return 'shipped';\n  return status;","switch (status) { case 'new': return 'paid'; case 'paid': return 'shipped'; default: return status; }"]);
v(P,'Record',["if (status === 'new') return 'paid';\n  if (status === 'paid') return 'shipped';\n  return status;","const m: Record<OrderStatus, OrderStatus> = { new: 'paid', paid: 'shipped', shipped: 'shipped', cancelled: 'cancelled' };\n  return m[status];"]);
v(P,'export class',['class OrderBook','export class OrderBook']);
v(P,'export везде',['type OrderStatus','export type OrderStatus'],['interface Order','export interface Order']);
v(P,'хвостовая запятая',['(orders: Order[], status: OrderStatus): number','(\n  orders: Order[],\n  status: OrderStatus,\n): number']);
v(P,'Array<Order>',['private orders: Order[] = []','private orders: Array<Order> = []']);
v(P,'Array<Order> в функции',['(orders: Order[],','(orders: Array<Order>,']);
v(P,'private без типа + as',['private orders: Order[] = []','private orders = [] as Order[]']);
v(P,'private объявление + конструктор',['private orders: Order[] = [];','private orders: Order[];\n  constructor() { this.orders = []; }']);
v(P,'#orders',['private orders: Order[] = []','#orders: Order[] = []'],['this.orders','this.#orders',true]);
P='p1-cart';
v(P,'structuredClone',["if (cart.some((i) => i.id === product.id)) {\n    return cart.map((i) => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);\n  }\n  return [...cart, { ...product, qty: 1 }];","const c = structuredClone(cart); const f = c.find((x) => x.id === product.id); if (f) f.qty++; else c.push({ ...product, qty: 1 }); return c;"]);
v(P,'JSON-копия, concat, assign',["return [...cart, { ...product, qty: 1 }]","return cart.concat(Object.assign({}, product, { qty: 1 }))"]);
v(P,'findIndex',["if (cart.some((i) => i.id === product.id)) {\n    return cart.map((i) => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);\n  }","const k = cart.findIndex((i) => i.id === product.id); if (k !== -1) { const c = [...cart]; c[k] = { ...c[k], qty: c[k].qty + 1 }; return c; }"]);
v(P,'flatMap, for',["return cart.map((i) => i.id === id ? { ...i, qty: i.qty + delta } : i).filter((i) => i.qty >= 1)","return cart.flatMap((i) => i.id !== id ? [i] : i.qty + delta < 1 ? [] : [{ ...i, qty: i.qty + delta }])"]);
v(P,'copy.with/toSpliced',["return cart.filter((i) => i.id !== id)","return cart.toSpliced(cart.findIndex((i) => i.id === id), 1)"]);
P='p2-reducer';
v(P,'cleared в другом порядке',['return initialState;','return { promo: null, items: [] };']);
v(P,'cleared явно',['return initialState;','return { ...state, items: [], promo: null };']);
v(P,'promo с копией items',['return { ...state, promo: action.payload };','return { items: [...state.items], promo: action.payload };']);
v(P,'if и деструктуризация',['switch (action.type) {','const { type, payload } = action;\n  switch (type) {'],['action.payload','payload',true]);
v(P,'стрелка const',['function cartReducer(state = initialState, action) {','const cartReducer = (state = initialState, action) => {']);
v(P,'state без default, ??',['function cartReducer(state = initialState, action) {','function cartReducer(state, action) {\n  state = state ?? initialState;']);
P='p3-selectors';
v(P,'stats другой порядок',['{ count: list.length, total, avg:','{ total, count: list.length, avg:']);
v(P,'typeof + localeCompare',["if (a[field] > b[field]) return 1;\n    if (a[field] < b[field]) return -1;\n    return 0;","return typeof a[field] === 'string' ? a[field].localeCompare(b[field]) : a[field] - b[field];"]);
v(P,'toSorted, slice',['[...list].sort','list.slice().sort'],["return products.filter((p) =>","let r = products.slice(); return r.filter((p) =>"]);
v(P,'toSorted',['[...list].sort','list.toSorted']);
v(P,'localeCompare для обоих numeric',["if (a[field] > b[field]) return 1;\n    if (a[field] < b[field]) return -1;\n    return 0;","return String(a[field]).localeCompare(String(b[field]), 'ru', { numeric: true });"]);
v(P,'поэтапно if',["return products.filter((p) =>\n    p.title.toLowerCase().includes(query.toLowerCase()) &&\n    (category === 'all' || p.category === category) &&\n    (!onlyInStock || p.inStock));","let r = products; if (query !== '') r = r.filter(p => p.title.toUpperCase().includes(query.toUpperCase())); if (category !== 'all') r = r.filter(p => p.category === category); if (onlyInStock) r = r.filter(p => p.inStock); return r;"]);
v(P,'avg || 0',["list.length ? Math.round(total / list.length) : 0","Math.round(total / list.length) || 0"]);
P='l1-delivery';
v(P,'тернарный, 0.1',["if (sum >= 1000) return 0;\n  if (sum >= 500) return 100;\n  return 200;","return sum >= 1000 ? 0 : sum >= 500 ? 100 : 200;"],["sum = sum * 0.9","sum -= sum * 10 / 100"]);
v(P,'let+else if, switch(true)',["if (minutes < 15) return 'скоро';\n  if (minutes < 45) return 'в пути';\n  return 'задерживается';","switch (true) { case minutes < 15: return \"скоро\"; case minutes >= 15 && minutes <= 44: return \"в пути\"; default: return \"задерживается\"; }"]);
v(P,'const status = стрелка',["function status(minutes) {","const status = (minutes) => {"]);
v(P,'var/let внутри',["function toPay(sum, isStudent) {","const toPay = function (sum, isStudent = false) {"]);
P='l2-guests';
v(P,'charAt/substring',["n[0].toUpperCase() + n.slice(1)","n.charAt(0).toUpperCase() + n.substring(1)"]);
v(P,'Set',["const result = [];\n  for (const name of list) {\n    const clean = cleanName(name);\n    if (!result.includes(clean)) result.push(clean);\n  }\n  return result;","return [...new Set(list.map(cleanName))];"]);
v(P,'Array.from, filter',["const result = [];\n  for (const name of list) {\n    const clean = cleanName(name);\n    if (!result.includes(clean)) result.push(clean);\n  }\n  return result;","return list.map((x) => cleanName(x)).filter((x, i, a) => a.indexOf(x) === i);"]);
v(P,'N вместо №',["№${n}","No${n}"]);
P='l3-stock';
v(P,'for/if',["return list.find((p) => p.name === name) || null;","for (let i = 0; i < list.length; i++) { if (list[i].name === name) return list[i]; } return null;"],["product.stock += n;\n  return product.stock;","return product.stock += n;"]);
v(P,'??, reduce',["|| null","?? null"],["let sum = 0;\n  for (const p of list) sum += p.price * p.stock;\n  return sum;","return list.reduce((a, { price, stock }) => a + price * stock, 0);"]);
v(P,'деструктуризация push',["return list.filter((p) => p.stock > 0).map((p) => p.name);","const r = []; for (const { name, stock } of list) { if (stock) r.push(name); } return r;"]);
bad();
v('p1-receipt','НЕВЕРНО: без округления',['Math.round(sum + sum * percent / 100)','sum + sum * percent / 100']);
v('p2-grades','НЕВЕРНО: avg строка',['Math.round(sum / grades.length * 10) / 10','(sum / grades.length).toFixed(1)']);
v('p2-grades','НЕВЕРНО: for...of без скобки / while',["return list.map((s) => ({ name: s.name, avg: average(s.grades) }));","const r = []; let i = 0; while (i < list.length) { r.push({ name: list[i].name, avg: average(list[i].grades) }); i++; } return r;"]);
v('p3-counter','НЕВЕРНО: минус до 0',['if (count > 1) count--','count--']);
v('p4-order-form','НЕВЕРНО: qty не проверяется, имя без trim',['.value.trim()','.value'],['if (qty < 1)','if (qty < 0)']);
v('p5-catalog','НЕВЕРНО: без ok, без очистки',["if (!res.ok) throw new Error('Ошибка ' + res.status);\n",""],["catalog.innerHTML = '';\n",""]);
v('p5-catalog','НЕВЕРНО: нет «Загрузка…»',["statusEl.textContent = 'Загрузка…';\n",""]);
v('p6-orders-ts','НЕВЕРНО: any',['add(order: Order)','add(order: any)'],['readonly id','id']);
v('p1-cart','НЕВЕРНО: мутация',['{ ...i, qty: i.qty + 1 }','(i.qty++, i)']);
v('p1-cart','НЕВЕРНО: changeQty мутирует',['cart.map((i) => i.id === id ? { ...i, qty: i.qty + delta } : i)','cart.map((i) => { if (i.id === id) i.qty += delta; return i; })']);
v('p2-reducer','НЕВЕРНО: мутация push при новом товаре',["return { ...state, items: [...state.items, { ...action.payload, qty: 1 }] };","state.items.push({ ...action.payload, qty: 1 }); return { ...state };"]);
v('p3-selectors','НЕВЕРНО: sort только по числу',["if (a[field] > b[field]) return 1;\n    if (a[field] < b[field]) return -1;\n    return 0;","return a[field] - b[field];"]);
v('l3-stock','НЕВЕРНО: undefined вместо null',[' || null','']);
  })();
  (() => { good();
let P='p4-list-fix';
v(P,'li className, key вторым',['<li key={p.id}>','<li className="item" key={p.id}>']);
v(P,'product вместо p',['(p) => (','(product) => ('],['p.id','product.id'],['{p.title} — {p.price}','{product.title} — {product.price}'],['add(p)','add(product)']);
v(P,'деструктуризация/key шаблоном',['key={p.id}','key={`product-${p.id}`}']);
v(P,'onClick с блоком',['() => add(p)','() => { add(p); }']);
v(P,'onClick (e)=>',['() => add(p)','(e) => add(p)']);
v(P,'onClick function',['() => add(p)','function () { add(p); }']);
v(P,'handleAdd',['function add(','function handleAdd('],['() => add(p)','() => handleAdd(p)']);
v(P,'setCart(prev => …)',['[...cart, product]','(prev) => [...prev, product]']);
v(P,'prev => { return }',['[...cart, product]','prev => { return [...prev, product]; }']);
v(P,'const newCart',['setCart([...cart, product])','const newCart = [...cart, product];\n    setCart(newCart)']);
v(P,'concat',['[...cart, product]','cart.concat(product)']);
v(P,'параметр item',['add(product)','add(item)'],['[...cart, product]','[...cart, item]']);
v(P,'стрелка add',['function add(product) {\n    setCart([...cart, product]);\n  }','const add = (product) => setCart([...cart, product]);']);
v(P,'const count = cart.length',['  return (\n    <div>','  const count = cart.length;\n\n  return (\n    <div>'],['В корзине: {cart.length}','В корзине: {count}']);
v(P,'шаблонная строка',['В корзине: {cart.length}','{`В корзине: ${cart.length}`}']);
v(P,'абзац над списком',['      <p>В корзине: {cart.length}</p>\n',''],['      <ul>','      <p>В корзине: {cart.length}</p>\n      <ul>']);
v(P,'<>',['<div>','<>'],['</div>','</>']);
v(P,'<main>',['<div>','<main>'],['</div>','</main>']);
v(P,'<article>',['<div>','<article>'],['</div>','</article>']);
v(P,'<Fragment>',['<div>','<Fragment>'],['</div>','</Fragment>']);
v(P,'return <div> без скобок',['return (\n    <div>','return <div>'],['</div>\n  );','</div>;']);
P='p5-effect-fix';
v(P,'if (!product) return',['if (loading || !product) return','if (!product) return']);
v(P,'if (!product) { return }',['if (loading || !product) return <p>Загрузка…</p>;','if (!product) {\n    return <p>Загрузка…</p>;\n  }']);
v(P,'if (loading) return',['if (loading || !product) return','if (loading) return']);
v(P,'if (loading) {return} + error',['if (loading || !product) return <p>Загрузка…</p>;','if (loading) {\n    return <p>Загрузка…</p>;\n  }']);
v(P,'product === null',['if (loading || !product) return','if (product === null) return']);
v(P,'тернарный',['if (loading || !product) return <p>Загрузка…</p>;\n',''],['return (\n    <article>','return !product ? <p>Загрузка…</p> : (\n    <article>']);
v(P,'тернарный product ?',['if (loading || !product) return <p>Загрузка…</p>;\n',''],['return (\n    <article>\n      <h1>{product.title}</h1>\n      <p>{product.price} сом</p>\n    </article>\n  );','return product ? (\n    <article>\n      <h1>{product.title}</h1>\n      <p>{product.price} сом</p>\n    </article>\n  ) : <p>Загрузка…</p>;']);
const G=['if (loading || !product) return','if (!product) return'];
v(P,'IIFE',G,['async function load() {','(async () => {'],['    }\n    load();','    })();']);
v(P,'const load = async () =>',G,['async function load() {','const load = async () => {']);
v(P,'load снаружи',G,['  useEffect(() => {\n    async function load() {','    async function load() {'],['    load();\n  }, [id]);','  useEffect(() => {\n    load();\n  }, [id]);']);
v(P,'const load = async (productId)',G,['async function load() {','const load = async (productId) => {'],['load();','load(id);']);
v(P,'then',`import { useEffect, useState } from 'react';

export default function ProductPage({ id }) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetch(\`/api/products/\${id}\`)
      .then((r) => {
        if (!r.ok) throw new Error('Ошибка');
        return r.json();
      })
      .then((data) => setProduct(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (error) return <p>{error}</p>;
  if (!product) return <p>Загрузка…</p>;

  return (
    <article>
      <h1>{product.title}</h1>
      <p>{product.price} сом</p>
    </article>
  );
}
`);
v(P,'res вместо r',G,['const r =','const res ='],['!r.ok','!res.ok'],['r.json()','res.json()']);
v(P,'if (r.ok) else',G,["if (!r.ok) throw new Error('Ошибка сервера');\n        const data = await r.json();\n        setProduct(data);","if (r.ok) {\n          setProduct(await r.json());\n        } else {\n          setError('Ошибка сервера');\n        }"]);
v(P,'isError / isLoading',G,['[error, setError]','[isError, setIsError]'],['setError(null)','setIsError(false)'],['setError(e.message)','setIsError(true)'],['if (error) return <p>{error}</p>','if (isError) return <p>Ошибка</p>']);
v(P,'err state',G,['[error, setError]','[err, setErr]'],['setError(null)','setErr(null)'],['setError(e.message)','setErr(e.message)'],['if (error) return <p>{error}</p>','if (err) return <p>{err}</p>']);
v(P,'status одним состоянием',G,["  const [loading, setLoading] = useState(true);\n  const [error, setError] = useState(null);","  const [status, setStatus] = useState('loading');"],["setLoading(true);\n      setError(null);","setStatus('loading');"],["setError(e.message);\n      } finally {\n        setLoading(false);","setStatus('error');"],["setProduct(data);","setProduct(data);\n        setStatus('ok');"],['if (error) return <p>{error}</p>',"if (status === 'error') return <p>Ошибка</p>"]);
v(P,'useEffect(function',G,['useEffect(() => {','useEffect(function () {']);
P='p6-form-fix';
v(P,'const {name,value}',['setForm({ ...form, [e.target.name]: e.target.value })','const { name, value } = e.target;\n    setForm({ ...form, [name]: value })']);
v(P,'event',['handleChange(e)','handleChange(event)'],['[e.target.name]: e.target.value','[event.target.name]: event.target.value']);
v(P,'prev',['setForm({ ...form, [e.target.name]: e.target.value })','setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))']);
v(P,'prevForm',['setForm({ ...form, [e.target.name]: e.target.value })','setForm((prevForm) => ({ ...prevForm, [e.target.name]: e.target.value }))']);
v(P,'onChange (e)=>handleChange(e)',['onChange={handleChange}','onChange={(e) => handleChange(e)}',true]);
v(P,'handleSubmit = e =>',['function handleSubmit(e) {','const handleSubmit = e => {']);
v(P,'handleSubmit = (e) =>',['function handleSubmit(e) {','const handleSubmit = (e) => {']);
v(P,'event в submit',['function handleSubmit(e) {\n    e.','function handleSubmit(event) {\n    event.']);
v(P,'+form.price',['Number(form.price)','+form.price']);
v(P,'const price = Number',["onAdd({ ...form, price: Number(form.price) })","const price = Number(form.price);\n    onAdd({ title: form.title, price })"]);
v(P,'const title = trim',["if (!form.title.trim()) return;\n    onAdd({ ...form, price","const title = form.title.trim();\n    if (!title) return;\n    onAdd({ title, price"]);
v(P,'title || price',['if (!form.title.trim()) return','if (!form.title.trim() || !form.price) return']);
v(P,'length === 0',['!form.title.trim()','form.title.trim().length === 0']);
v(P,'блок + return',['if (!form.title.trim()) return;',"if (form.title.trim() === '') {\n      alert('Введите название');\n      return;\n    }"]);
v(P,'if (title) {…}',["if (!form.title.trim()) return;\n    onAdd({ ...form, price: Number(form.price) });\n    setForm({ title: '', price: '' });","if (form.title.trim()) {\n      onAdd({ ...form, price: Number(form.price) });\n      setForm({ title: '', price: '' });\n    }"]);
v(P,'initialForm',["export default function","const emptyForm = { title: '', price: '' };\n\nexport default function"],["useState({ title: '', price: '' })","useState(emptyForm)"],["setForm({ title: '', price: '' })","setForm(emptyForm)"]);
v(P,'reset порядок/столбик',["setForm({ title: '', price: '' })","setForm({\n      title: \"\",\n      price: \"\",\n    })"]);
v(P,'reset price, title',["setForm({ title: '', price: '' })","setForm({ price: '', title: '' })"]);
v(P,'const {title, price} = form',['  function handleChange','  const { title, price } = form;\n\n  function handleChange'],['value={form.title}','value={title}'],['value={form.price}','value={price}']);
v(P,'input многострочный, required',['<input name="title" value={form.title} onChange={handleChange} />','<input\n        type="text"\n        name="title"\n        value={form.title}\n        onChange={handleChange}\n        placeholder="Название"\n      />']);
bad();
v('p4-list-fix','НЕВЕРНО: key={i}, add без вызова',['(p) =>','(p, i) =>'],['key={p.id}','key={i}'],['() => add(p)','() => add']);
v('p4-list-fix','НЕВЕРНО: мутация unshift + копия',['setCart([...cart, product])','cart.unshift(product);\n    setCart([...cart, product])']);
v('p5-effect-fix','НЕВЕРНО: падает на первом рендере, product && не там',['if (loading || !product) return <p>Загрузка…</p>;\n',''],['load();\n','load();\n    if (product && product.id === id) return;\n']);
v('p5-effect-fix','НЕВЕРНО: load не вызвана',G,['    load();\n','']);
v('p6-form-fix','НЕВЕРНО: return до preventDefault, submit не вызывает onAdd',["    e.preventDefault();\n    if (!form.title.trim()) return;\n    onAdd({ ...form, price: Number(form.price) });","    if (!form.title.trim()) return;\n    e.preventDefault();\n    const x = { ...form, price: Number(form.price) };\n    onAdd(form);"]);
  })();
  (() => { good();
let P='p1-express';
v(P,'const id = Number',["const note = notes.find((n) => n.id === Number(req.params.id));","const id = Number(req.params.id);\n  const note = notes.find((n) => n.id === id);"]);
v(P,'+req.params.id (обе)',["Number(req.params.id)","+req.params.id",true]);
v(P,'const {id}=req.params',["const note = notes.find((n) => n.id === Number(req.params.id));","const { id } = req.params;\n  const note = notes.find((n) => n.id === Number(id));"]);
v(P,'{id} в обоих',["const note = notes.find((n) => n.id === Number(req.params.id));","const { id } = req.params;\n  const note = notes.find((n) => n.id === Number(id));"],["notes = notes.filter((n) => n.id !== Number(req.params.id));","const { id } = req.params;\n  notes = notes.filter((n) => n.id !== Number(id));"]);
v(P,'404 блок, return отдельно',["if (!note) return res.status(404).json({ error: 'Not found' });","if (!note) {\n    res.status(404).json({ error: 'Not found' });\n    return;\n  }"]);
v(P,'404 блок с return',["if (!note) return res.status(404).json({ error: 'Not found' });","if (!note) {\n    return res.status(404).json({ error: 'Not found' });\n  }"]);
v(P,'if/else',["if (!note) return res.status(404).json({ error: 'Not found' });\n  res.json(note);","if (note) {\n    res.json(note);\n  } else {\n    res.status(404).json({ error: 'Not found' });\n  }"]);
v(P,'if(!note) … else',["if (!note) return res.status(404).json({ error: 'Not found' });\n  res.json(note);","if (!note) {\n    res.status(404).json({ error: 'Not found' });\n  } else {\n    res.json(note);\n  }"]);
v(P,'sendStatus(404)',["res.status(404).json({ error: 'Not found' });\n  res.json(note)","res.sendStatus(404);\n  res.json(note)"]);
v(P,'const {text}=req.body',["if (!req.body.text) return","const { text } = req.body;\n  if (!text || !text.trim()) {\n    return"],["'Нужен text' });","'Нужен text' });\n  }"],["text: req.body.text }","text }"]);
v(P,'req.body?.text',["!req.body.text","!req.body?.text"]);
v(P,'!req.body || !req.body.text',["!req.body.text","!req.body || !req.body.text"]);
v(P,"=== undefined || === ''",["!req.body.text","req.body.text === undefined || req.body.text === ''"]);
v(P,'const text = (…||"").trim()',["if (!req.body.text) return","const text = (req.body.text || '').trim();\n  if (text === '') return"]);
v(P,'text.length === 0',["if (!req.body.text) return","const text = String(req.body.text ?? '').trim();\n  if (text.length === 0) return"]);
v(P,'201 .send',["res.status(201).json(note)","res.status(201).send(note)"]);
v(P,'201 отдельно',["res.status(201).json(note)","res.status(201);\n  res.json(note)"]);
v(P,'404 обработчик с блоком',["app.use((req, res) => res.status(404).json({ error: 'Not found' }));","app.use((req, res) => {\n  res.status(404).json({ error: 'Not found' });\n});"]);
v(P,'404 function',["app.use((req, res) => res.status(404).json({ error: 'Not found' }));","app.use(function (req, res) {\n  res.status(404).json({ error: 'Not found' });\n});"]);
v(P,'json после const, limit',["express.json()","express.json({ limit: '1mb' })"]);
P='p2-controller';
v(P,'два импорта',["NotFoundException, Param, ParseIntPipe, Post } from '@nestjs/common';","Param, Post } from '@nestjs/common';\nimport { NotFoundException, ParseIntPipe } from '@nestjs/common';"]);
v(P,'categoriesService, "…"',["private readonly service:","private categoriesService:"],["this.service","this.categoriesService",true],["@Param('id',",'@Param("id",']);
v(P,'new ParseIntPipe()',["'id', ParseIntPipe","'id', new ParseIntPipe()"]);
v(P,'throw в блоке, async',["findOne(@","async findOne(@"],["= this.service.findOne","= await this.service.findOne"],["throw new NotFoundException('Категория не найдена');","{\n      throw new NotFoundException(`Категория ${id} не найдена`);\n    }"]);
v(P,'public readonly',["private readonly","public readonly"]);
v(P,'конструктор столбиком с запятой',["constructor(private readonly service: CategoriesService) {}","constructor(\n    private readonly service: CategoriesService,\n  ) {}"]);
v(P,'поле + присваивание',["constructor(private readonly service: CategoriesService) {}","private readonly service: CategoriesService;\n  constructor(service: CategoriesService) {\n    this.service = service;\n  }"]);
v(P,'body: Dto',["@Body() dto: CreateCategoryDto","@Body() body: CreateCategoryDto"],["create(dto)","create(body)"]);
v(P,'@Body(ValidationPipe)',["@Body() dto","@Body(new ValidationPipe()) dto"]);
v(P,'?? throw / NotFound в catch',["if (!category) throw","if (category === undefined) throw"]);
P='p3-dto';
v(P,'в одну строку с полем',["@IsInt()\n  productId","@IsInt() productId"],["@IsInt()\n  @Min(1)\n  qty","@IsInt() @Min(1) qty"]);
v(P,'декораторы в одну строку над полем',["@IsString()\n  @IsNotEmpty()\n  @MaxLength(100)","@IsString() @IsNotEmpty() @MaxLength(100)"]);
v(P,'message в одну строку',["@IsNotEmpty()","@IsNotEmpty({ message: 'Имя обязательно' })"]);
v(P,'MaxLength message',["@MaxLength(100)","@MaxLength(100, { message: 'до 100' })"]);
v(P,'Matches с message',["$/)","$/, { message: 'Телефон +996' })"]);
v(P,'Matches многострочно',["$/)","$/, {\n    message: 'Телефон в формате +996XXXXXXXXX',\n  })"]);
v(P,'комментарий между',["@Matches","// телефон\n  @Matches"],["  customerName","  // имя\n  customerName"]);
v(P,'пустая строка',["@MaxLength(100)\n","@MaxLength(100)\n\n"]);
v(P,'[0-9]',["\\d{9}","[0-9]{9}"]);
v(P,'другой порядок, IsString у phone',["@IsArray()\n  @ArrayMinSize(1)\n  @ValidateNested({ each: true })\n  @Type(() => OrderItemDto)","@Type(() => OrderItemDto)\n  @ValidateNested({each: true})\n  @ArrayMinSize(1)\n  @IsArray()"],["@Matches","@IsString()\n  @Matches"]);
v(P,'whitelist не первый, столбик',["{ whitelist: true }","{\n    transform: true,\n    whitelist: true,\n    forbidNonWhitelisted: true,\n  }"]);
v(P,'transformOptions раньше',["{ whitelist: true }","{ transform: true, transformOptions: { enableImplicitConversion: true }, whitelist: true }"]);
v(P,'Type return',["() => OrderItemDto","type => OrderItemDto"]);
P='p4-prisma';
v(P,'tx типизирован',["async (tx) =>","async (tx: Prisma.TransactionClient) =>"]);
v(P,'async tx =>',["async (tx) =>","async tx =>"]);
v(P,'prisma вместо tx, const result',["return this.prisma.$transaction(async (tx) =>","return await this.prisma.$transaction(async (prisma) =>"],["tx.","prisma.",true]);
v(P,'product === null',["if (!product)","if (product === null)"]);
v(P,'findUniqueOrThrow нет; {throw}',["if (!product) throw new NotFoundException('Товар не найден');","if (!product) {\n          throw new NotFoundException(`Товар ${item.productId} не найден`);\n        }"]);
v(P,'HttpException 409',["new BadRequestException('Мало товара')","new HttpException('Мало товара', HttpStatus.CONFLICT)"]);
v(P,'{count} Conflict',["const updated = await","const { count } = await"],["if (updated.count === 0) throw new BadRequestException","if (!count) throw new ConflictException"]);
v(P,'include глубже',["include: { items: true }","include: { items: { include: { product: true } } }",true]);
v(P,'where столбиком, orderBy',["{ where: { userId }, include: { items: true } }","{\n      where: { userId: userId },\n      include: { items: true },\n      orderBy: { id: 'desc' },\n    }"]);
v(P,'where столбиком с запятой',["{ where: { userId }, include","{ where: {\n        userId,\n      }, include"]);
v(P,'items с select',["include: { items: true }","select: { id: true, status: true, items: true }",true]);
P='p5-auth';
v(P,'const payload',["const token = this.jwt.sign({ sub: user.id, role: user.role });","const payload = { sub: user.id, role: user.role };\n    const token = this.jwt.sign(payload);"]);
v(P,'signAsync',["this.jwt.sign(","await this.jwt.signAsync("]);
v(P,'return token сразу',["const token = this.jwt.sign({ sub: user.id, role: user.role });\n    return { token };","return { token: this.jwt.sign({ sub: user.id, role: user.role }) };"]);
v(P,'SALT_ROUNDS',["@Injectable()","const SALT_ROUNDS = 10;\n\n@Injectable()"],["dto.password, 10","dto.password, SALT_ROUNDS"]);
v(P,'genSalt',["const hash = await bcrypt.hash(dto.password, 10);","const salt = await bcrypt.genSalt(10);\n    const hash = await bcrypt.hash(dto.password, salt);"]);
v(P,'const {password}=dto (register)',["const hash = await bcrypt.hash(dto.password, 10);","const { password: plain } = dto;\n    const hash = await bcrypt.hash(plain, 10);"]);
v(P,'{email,password}=dto login',["const ok = await bcrypt.compare(dto.password, user.password);","const { password } = dto;\n    const ok = await bcrypt.compare(password, user.password);"]);
v(P,'return {id,email,name}',["const { password, ...rest } = user;\n    return rest;","return { id: user.id, email: user.email, name: user.name };"]);
v(P,'delete user.password',["const { password, ...rest } = user;\n    return rest;","delete user.password;\n    return user;"]);
v(P,'{password: _, ...}',["{ password, ...rest } = user","{ password: _, ...rest } = user"]);
v(P,'деструктуризация create',["const user = await this.prisma.user.create({","const { password, ...rest } = await this.prisma.user.create({"],["    const { password, ...rest } = user;\n",""]);
v(P,'const created',["const user = await this.prisma.user.create","const created = await this.prisma.user.create"],["...rest } = user","...rest } = created"]);
v(P,'select',["name: dto.name },","name: dto.name },\n      select: { id: true, email: true, name: true },"],["const { password, ...rest } = user;\n    return rest;","return user;"]);
v(P,'omit',["name: dto.name },","name: dto.name },\n      omit: { password: true },"],["const { password, ...rest } = user;\n    return rest;","return user;"]);
v(P,'одно условие',["if (!user) throw new UnauthorizedException('Неверный email или пароль');\n    const ok = await bcrypt.compare(dto.password, user.password);\n    if (!ok)","if (!user || !(await bcrypt.compare(dto.password, user.password)))"]);
v(P,'сообщение в константе',["@Injectable()","const LOGIN_ERROR = 'Неверный email или пароль';\n\n@Injectable()"],["'Неверный email или пароль');\n    const ok","LOGIN_ERROR);\n    const ok"],["(!ok) throw new UnauthorizedException('Неверный email или пароль')","(!ok) throw new UnauthorizedException(LOGIN_ERROR)"]);
v(P,'normalizeEmail',["@Injectable()","const normalizeEmail = (email: string) => email.trim().toLowerCase();\n\n@Injectable()"],["dto.email.trim().toLowerCase()","normalizeEmail(dto.email)",true]);
v(P,'compare с user?.',["compare(dto.password, user.password)","compare(dto.password, user?.password ?? '')"]);
P='p6-access';
v(P,'user первым',["@Param('id', ParseIntPipe) id: number, @CurrentUser() user","@CurrentUser() user, @Param('id', ParseIntPipe) id: number"]);
v(P,'user типизирован столбиком',["@Param('id', ParseIntPipe) id: number, @CurrentUser() user","\n    @Param('id', ParseIntPipe) id: number,\n    @CurrentUser() user: { sub: number; role: string },\n  "]);
v(P,'isOwner/isAdmin',["if (order.userId !== user.sub && user.role !== 'admin') {","const isOwner = order.userId === user.sub;\n    const isAdmin = user.role === 'admin';\n    if (!isOwner && !isAdmin) {"]);
v(P,'user.sub !== order.userId',["order.userId !== user.sub","user.sub !== order.userId"]);
v(P,'роль первой',["order.userId !== user.sub && user.role !== 'admin'","user.role !== 'admin' && order.userId !== user.sub"]);
v(P,'разрешающее условие',["if (order.userId !== user.sub && user.role !== 'admin') {\n      throw new ForbiddenException('Нет доступа');\n    }\n    return order;","if (order.userId === user.sub || user.role === 'admin') {\n      return order;\n    }\n    throw new ForbiddenException('Нет доступа');"]);
v(P,'!(a || b)',["order.userId !== user.sub && user.role !== 'admin'","!(order.userId === user.sub || user.role === 'admin')"]);
v(P,'user.id',["user.sub","user.id"]);v(P,'user.userId',["user.sub","user.userId"]);
v(P,'гарды на классе',["@UseGuards(JwtAuthGuard)","@UseGuards(JwtAuthGuard, RolesGuard)"],["  @UseGuards(RolesGuard)\n",""]);
v(P,'Role.Admin',["@Roles('admin')","@Roles(Role.Admin)"]);
v(P,'HttpStatus, порядок, async',["@HttpCode(204)","@HttpCode(HttpStatus.NO_CONTENT)"],["remove(@","async remove(@"],["return this.orders.remove","await this.orders.remove"]);
v(P,'const o',["const order =","const found ="],["if (!order)","if (!found)"],["order.userId","found.userId"],["return order","return found"]);
bad();
v('p1-express','НЕВЕРНО: id строкой через const',["const note = notes.find((n) => n.id === Number(req.params.id));","const id = req.params.id;\n  const note = notes.find((n) => n.id === id);"]);
v('p1-express','НЕВЕРНО: trim без проверки поля (500)',["!req.body.text","req.body.text.trim() === ''"]);
v('p1-express','НЕВЕРНО: 400 без return',["return res.status(400)","res.status(400)"]);
v('p2-controller','НЕВЕРНО: throw без условия',["if (!category) throw","throw"]);
v('p3-dto','НЕВЕРНО: лишний IsOptional у имени, qty Min(0)',["@Min(1)","@Min(0)"],["@IsString()\n  @IsNotEmpty()","@IsOptional()\n  @IsString()\n  @IsNotEmpty()"]);
v('p4-prisma','НЕВЕРНО: внутри транзакции this.prisma',["tx.","this.prisma.",true]);
v('p4-prisma','НЕВЕРНО: count не проверяется',["if (updated.count === 0) throw","if (product.stock < 0) throw"]);
v('p4-prisma','НЕВЕРНО: include только в create',["{ where: { userId }, include: { items: true } }","{ where: { userId } }"]);
v('p5-auth','НЕВЕРНО: return user после rest',["return rest","return user"]);
v('p5-auth','НЕВЕРНО: compare без await',["await bcrypt.compare","bcrypt.compare"]);
v('p5-auth','НЕВЕРНО: hash без await',["await bcrypt.hash","bcrypt.hash"]);
v('p6-access','НЕВЕРНО: || вместо &&',["user.sub && user","user.sub || user"]);
v('p6-access','НЕВЕРНО: Roles на findOne, delete открыт',["  @Roles('admin')\n  @UseGuards(RolesGuard)\n",""],["@Get(':id')","@Get(':id')\n  @Roles('admin')\n  @UseGuards(RolesGuard)"]);
v('p6-access','НЕВЕРНО: Roles без RolesGuard в UseGuards',["  @UseGuards(RolesGuard)\n",""]);
  })();
  (() => { good();
let P='p6-orders-ts';
v(P,'хвостовая запятая',['function sumByStatus(orders: Order[], status: OrderStatus): number','function sumByStatus(\n  orders: Order[],\n  status: OrderStatus,\n): number']);
v(P,'Array<Order> в функции',['function sumByStatus(orders: Order[],','function sumByStatus(orders: Array<Order>,']);
v(P,'const f: type =',['function nextStatus(status: OrderStatus): OrderStatus {','const nextStatus: (s: OrderStatus) => OrderStatus = (status) => {']);
v(P,'private static/_orders',['private orders','private _orders'],['this.orders','this._orders',true]);
v('p1-cart','return после map без фильтра — порядок ключей',['{ ...product, qty: 1 }','{ qty: 1, ...product }']);
v('p5-auth','user: имя newUser + rest',["const user = await this.prisma.user.create","const newUser = await this.prisma.user.create"],["...rest } = user","...result } = newUser"],["return rest","return result"]);
v('p5-auth','data.email = ... в dto',["const email = dto.email.trim().toLowerCase();\n    const hash","dto.email = dto.email.trim().toLowerCase();\n    const hash"],["data: { email,","data: { email: dto.email,"]);
v('p5-auth','свой {password,name}',["const hash = await bcrypt.hash(dto.password, 10);","const passwordHash = await bcrypt.hash(dto.password, 12);"],["password: hash","password: passwordHash"]);
v('p6-form-fix','const {title,price}=form в submit',["if (!form.title.trim()) return;","const { title, price } = form;\n    if (!title.trim()) return;"],["{ ...form, price: Number(form.price) }","{ title, price: Number(price) }"]);
v('p6-access','user?: any, throw в блоке',["@CurrentUser() user)","@CurrentUser() user: any)"],["if (!order) throw new NotFoundException('Заказ не найден');","if (!order) {\n      throw new NotFoundException();\n    }"]);
v('p5-effect-fix','abort',["if (loading || !product) return","if (!product) return"],["async function load() {","let active = true;\n    async function load() {"],["load();\n","load();\n    return () => { active = false; };\n"]);
bad();
v('p2-reducer','НЕВЕРНО: push нового товара, cleared новый объект',["return { ...state, items: [...state.items, { ...action.payload, qty: 1 }] };","state.items.push({ ...action.payload, qty: 1 }); return { ...state };"],["return initialState;","return { items: [], promo: null };"]);
v('p3-selectors','НЕВЕРНО: поиск только по строчному запросу',["p.title.toLowerCase().includes(query.toLowerCase())","p.title.includes(query.toLowerCase())"]);
  })();
  (() => { good();
v('p3-dto','productId в строку, qty над полем',["@IsInt()\n  productId","@IsInt() productId"]);
v('p3-dto','customerName всё в строку',["@IsString()\n  @IsNotEmpty()\n  @MaxLength(100)\n  customerName","@IsString() @IsNotEmpty() @MaxLength(100) customerName"]);
v('p4-prisma','include глубже только в create',["include: { items: true } });\n    });","include: { items: { include: { product: true } } } });\n    });"]);
v('p5-auth','signAsync без await внутри return',["const token = this.jwt.sign({ sub: user.id, role: user.role });\n    return { token };","return { token: await this.jwt.signAsync({ sub: user.id, role: user.role }) };"]);
v('p1-express','text ?? {}, typeof',["if (!req.body.text) return","const { text } = req.body ?? {};\n  if (typeof text !== 'string' || !text.trim()) return"]);
v('p5-effect-fix','product && разметка',["if (loading || !product) return <p>Загрузка…</p>;\n",""],["<h1>{product.title}</h1>\n      <p>{product.price} сом</p>","{!product && <p>Загрузка…</p>}\n      {product && <h1>{product.title}</h1>}\n      {product && <p>{product.price} сом</p>}"]);
v('p5-effect-fix','r.ok + status + блоки как в курсе',["if (loading || !product) return <p>Загрузка…</p>;","if (loading) return <p>Загрузка…</p>;\n  if (!product) return null;"]);
bad();
v('p5-auth','НЕВЕРНО: signAsync с паролем',["this.jwt.sign({ sub: user.id, role: user.role })","await this.jwt.signAsync({ sub: user.id, password: user.password })"]);
v('p5-auth','НЕВЕРНО: пароль через payload + sign({sub})',["const token = this.jwt.sign({ sub: user.id, role: user.role });","const payload = { id: user.id, password: user.password };\n    const token = this.jwt.sign({ sub: user.id, ...payload });"]);
v('p3-counter','НЕВЕРНО: заготовка — какие зачтены',"const PRICE = 3500;\n// ничего\n");
  })();
}
