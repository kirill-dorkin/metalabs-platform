// Начальные данные: пишем на шаге 1, приоритеты добавляем на шаге 2 (src/TASK.ts).
import { PrismaClient } from "@prisma/client";

export async function seed(prisma: PrismaClient) {
  // ШАГ 1
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).finally(() => prisma.$disconnect());
}
