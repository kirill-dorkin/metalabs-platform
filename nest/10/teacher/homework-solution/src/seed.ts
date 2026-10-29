// Товары и промокод. Повторный запуск — без дублей.
import { PrismaClient } from "@prisma/client";

const products = [
  { title: "Чай", price: 60, stock: 40 },
  { title: "Кофе", price: 120, stock: 5 },
  { title: "Сок", price: 90, stock: 12 },
];

export async function seed(prisma: PrismaClient) {
  for (const [i, p] of products.entries()) await prisma.product.upsert({ where: { id: i + 1 }, update: p, create: { id: i + 1, ...p } });
  await prisma.promo.upsert({ where: { code: "SALE10" }, update: { percent: 10, usesLeft: 1 }, create: { code: "SALE10", percent: 10, usesLeft: 1 } });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: " + products.length + " товара, промокод SALE10")).finally(() => prisma.$disconnect());
}
