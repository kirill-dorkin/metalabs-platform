// Товары для разработки: файл готов. Повторный запуск не создаёт дублей.
import { PrismaClient } from "@prisma/client";

const products = [
  { title: "Чай", price: 60, stock: 40 },
  { title: "Кофе", price: 120, stock: 5 },
  { title: "Сок", price: 90, stock: 12 },
];

export async function seed(prisma: PrismaClient) {
  for (const [i, p] of products.entries()) {
    await prisma.product.upsert({ where: { id: i + 1 }, update: p, create: { id: i + 1, ...p } });
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: " + products.length + " товара")).finally(() => prisma.$disconnect());
}
