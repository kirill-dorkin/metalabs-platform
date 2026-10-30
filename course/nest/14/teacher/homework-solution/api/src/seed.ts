// Сид: 7 товаров — на две страницы по 5
import { PrismaClient } from "@prisma/client";

export async function seed(prisma: PrismaClient) {
  await prisma.product.deleteMany();
  await prisma.product.createMany({
    data: [
      { name: "MacBook Air", price: 120000 }, { name: "Lenovo ThinkPad", price: 90000 }, { name: "ASUS Zenbook", price: 85000 },
      { name: "iPhone 15", price: 95000 }, { name: "Samsung Galaxy S24", price: 80000 }, { name: "Xiaomi 14", price: 60000 },
      { name: "Acer Aspire", price: 45000 },
    ],
  });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: 7 товаров")).finally(() => prisma.$disconnect());
}
