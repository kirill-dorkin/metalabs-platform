// Сид: две задачи, чтобы фронтенду было что показать
import { PrismaClient } from "@prisma/client";

export async function seed(prisma: PrismaClient) {
  await prisma.task.deleteMany();
  await prisma.task.createMany({ data: [{ title: "Сверстать главную" }, { title: "Подключить API" }] });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: 2 задачи")).finally(() => prisma.$disconnect());
}
