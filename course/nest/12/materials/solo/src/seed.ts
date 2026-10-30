// Пользователей в сид не кладём: их создаёт регистрация (пароль должен пройти через хэш).
import { PrismaClient } from "@prisma/client";

export async function seed(_prisma: PrismaClient) {
  // пусто — так и задумано
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: пусто — пользователи регистрируются сами")).finally(() => prisma.$disconnect());
}
