// Начальные задачи. Повторный запуск не создаёт дублей (upsert).
import { PrismaClient } from "@prisma/client";

const tasks = [
  { title: "Купить хлеб", done: false, priority: 1 },
  { title: "Сделать ДЗ", done: false, priority: 3 },
  { title: "Позвонить маме", done: true, priority: 2 },
  { title: "Убрать комнату", done: false, priority: 2 },
];

export async function seed(prisma: PrismaClient) {
  for (const [i, t] of tasks.entries()) {
    await prisma.task.upsert({ where: { id: i + 1 }, update: t, create: { id: i + 1, ...t } });
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: " + tasks.length + " задачи")).finally(() => prisma.$disconnect());
}
