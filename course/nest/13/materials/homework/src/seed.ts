// Сид: первый администратор. Обычные пользователи регистрируются сами — админом через API не стать
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

export async function seed(prisma: PrismaClient) {
  const passwordHash = await bcrypt.hash("admin12345", 10);
  await prisma.user.upsert({
    where: { email: "admin@metalabs.kg" },
    update: {},
    create: { email: "admin@metalabs.kg", name: "Админ", passwordHash, role: "admin" },
  });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: админ admin@metalabs.kg / admin12345")).finally(() => prisma.$disconnect());
}
