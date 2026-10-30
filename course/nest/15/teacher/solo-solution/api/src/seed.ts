// Сид пустой: пользователи регистрируются сами — со страницы /register
import { PrismaClient } from "@prisma/client";

export async function seed(prisma: PrismaClient) {
  await prisma.user.deleteMany();
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: пусто — регистрируйтесь на странице")).finally(() => prisma.$disconnect());
}
