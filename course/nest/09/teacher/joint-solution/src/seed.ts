// Начальные данные. npm run seed — можно запускать сколько угодно раз: upsert не создаёт дубли.
import { PrismaClient } from "@prisma/client";

const categories = [
  { id: 1, name: "Напитки", slug: "drinks" },
  { id: 2, name: "Снеки", slug: "snacks" },
  { id: 3, name: "Десерты", slug: "desserts" },
];
const products = [
  { id: 1, title: "Чай", price: 60, categoryId: 1, description: "Чёрный, 100 пакетиков" },
  { id: 2, title: "Кофе", price: 120, categoryId: 1, description: "Молотый, 250 г" },
  { id: 3, title: "Какао", price: 90, categoryId: 1 },
  { id: 4, title: "Чипсы", price: 80, categoryId: 2 },
  { id: 5, title: "Орехи", price: 150, categoryId: 2, description: "Миндаль" },
  { id: 6, title: "Торт", price: 300, categoryId: 3, description: "Медовик" },
];

export async function seed(prisma: PrismaClient) {
  for (const c of categories) {
    // есть — обновить, нет — создать
    await prisma.category.upsert({ where: { slug: c.slug }, update: { name: c.name }, create: c });
  }
  for (const p of products) {
    await prisma.product.upsert({ where: { id: p.id }, update: p, create: p });
  }
}

// запуск файла напрямую: node dist/seed.js
if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma)
    .then(() => console.log("Сид: " + categories.length + " категории, " + products.length + " товаров"))
    .finally(() => prisma.$disconnect());
}
