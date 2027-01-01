// Читателей в сид не кладём: их создаёт запись в библиотеку (PIN должен пройти через хэш).
import { PrismaClient } from "@prisma/client";

export async function seed(_prisma: PrismaClient) {
  // пусто, так и задумано
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид пуст: читатели записываются сами")).finally(() => prisma.$disconnect());
}
