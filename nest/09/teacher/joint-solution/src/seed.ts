// Начальные данные. npm run seed — можно запускать сколько угодно раз: upsert не создаёт дубли.
import { PrismaClient } from "@prisma/client";

const categories = [
  { name: "Напитки", slug: "drinks" },
  { name: "Снеки", slug: "snacks" },
  { name: "Десерты", slug: "desserts" },
];
const products = [
  { title: "Чай", price: 60, slug: "drinks", description: "Чёрный, 100 пакетиков" },
  { title: "Кофе", price: 120, slug: "drinks", description: "Молотый, 250 г" },
  { title: "Какао", price: 90, slug: "drinks", description: null },
  { title: "Чипсы", price: 80, slug: "snacks", description: null },
  { title: "Орехи", price: 150, slug: "snacks", description: "Миндаль" },
  { title: "Торт", price: 300, slug: "desserts", description: "Медовик" },
];

export async function seed(prisma: PrismaClient) {
  for (const c of categories) {
    // есть — обновить, нет — создать
    await prisma.category.upsert({ where: { slug: c.slug }, update: { name: c.name }, create: c });
  }
  for (const [i, p] of products.entries()) {
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: p.slug } });
    const data = { title: p.title, price: p.price, description: p.description, categoryId: category.id };
    await prisma.product.upsert({ where: { id: i + 1 }, update: data, create: { id: i + 1, ...data } });
  }
}

// запуск файла напрямую: node dist/seed.js
if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma)
    .then(() => console.log("Сид: " + categories.length + " категории, " + products.length + " товаров"))
    .finally(() => prisma.$disconnect());
}
