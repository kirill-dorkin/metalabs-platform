// Начальные данные. Функцию seed пишем на шаге 2, описания товаров на шаге 3 (src/TASK.ts).
import { PrismaClient } from "@prisma/client";

const categories = [
  { id: 1, name: "Напитки", slug: "drinks" },
  { id: 2, name: "Снеки", slug: "snacks" },
  { id: 3, name: "Десерты", slug: "desserts" },
];
const products = [
  { id: 1, title: "Чай", price: 60, categoryId: 1 },
  { id: 2, title: "Кофе", price: 120, categoryId: 1 },
  { id: 3, title: "Какао", price: 90, categoryId: 1 },
  { id: 4, title: "Чипсы", price: 80, categoryId: 2 },
  { id: 5, title: "Орехи", price: 150, categoryId: 2 },
  { id: 6, title: "Торт", price: 300, categoryId: 3 },
];

export async function seed(prisma: PrismaClient) {
  // ШАГ 2
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).finally(() => prisma.$disconnect());
}
