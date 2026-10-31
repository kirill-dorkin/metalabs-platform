// ═══ Сид — готовый файл ═══ Меню кофейни и два сотрудника (заказы — в seed-orders.ts с этапа 2).
// Запускается сам после npm run db:reset и npm run check:api. Вручную: npm run seed
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";
// ═══ ЭТАП 2 · ЗАКАЗЫ
import { seedOrders } from "./seed-orders";
// ═══ /2

const PRODUCTS = [
  { id: 1, title: "Эспрессо", category: "coffee", price: 120, size: "30 мл", image: "/img/espresso.svg" },
  { id: 2, title: "Капучино", category: "coffee", price: 190, size: "300 мл", image: "/img/cappuccino.svg" },
  { id: 3, title: "Флэт уайт", category: "coffee", price: 210, size: "200 мл", image: "/img/flat-white.svg" },
  { id: 4, title: "Латте", category: "coffee", price: 200, size: "350 мл", image: "/img/latte.svg" },
  { id: 5, title: "Раф карамельный", category: "coffee", price: 240, size: "350 мл", image: "/img/raf.svg" },
  { id: 6, title: "Айс-латте", category: "coffee", price: 220, size: "400 мл", image: "/img/iced-latte.svg", available: false },
  { id: 7, title: "Матча-латте", category: "notcoffee", price: 260, size: "350 мл", image: "/img/matcha.svg" },
  { id: 8, title: "Какао с маршмеллоу", category: "notcoffee", price: 200, size: "300 мл", image: "/img/cocoa.svg" },
  { id: 9, title: "Облепиховый чай", category: "notcoffee", price: 180, size: "400 мл", image: "/img/sea-buckthorn.svg" },
  { id: 10, title: "Круассан", category: "desserts", price: 150, size: "80 г", image: "/img/croissant.svg" },
  { id: 11, title: "Чизкейк «Вишня»", category: "desserts", price: 260, size: "140 г", image: "/img/cheesecake.svg" },
  { id: 12, title: "Печенье с шоколадом", category: "desserts", price: 120, size: "2 шт", image: "/img/cookies.svg" },
  { id: 13, title: "Зерно «Эфиопия»", category: "beans", price: 890, size: "250 г", image: "/img/beans-ethiopia.svg" },
  { id: 14, title: "Зерно «Колумбия»", category: "beans", price: 850, size: "250 г", image: "/img/beans-colombia.svg" },
];

// Учебные сотрудники. В настоящей кофейне пароли выдаёт администратор, и они длиннее
const STAFF = [
  { email: "barista@zerno.kg", name: "Айпери", role: "barista", password: "zerno123" },
  { email: "admin@zerno.kg", name: "Тимур", role: "admin", password: "admin123" },
];

export async function seed(prisma: PrismaClient) {
  for (const p of PRODUCTS) await prisma.product.upsert({ where: { id: p.id }, update: {}, create: p });
  for (const { password, ...u } of STAFF) {
    await prisma.user.upsert({ where: { email: u.email }, update: {}, create: { ...u, passwordHash: await bcrypt.hash(password, 10) } });
  }
  // ═══ ЭТАП 2 · ЗАКАЗЫ
  await seedOrders(prisma, PRODUCTS);
  // ═══ /2
}

if (require.main === module) {
  try { process.loadEnvFile?.(".env"); } catch { /* нет файла */ }
  const prisma = new PrismaClient();
  seed(prisma)
    .then(() => console.log("Сид: 14 позиций меню, сотрудники barista@zerno.kg и admin@zerno.kg"))
    .finally(() => prisma.$disconnect());
}
