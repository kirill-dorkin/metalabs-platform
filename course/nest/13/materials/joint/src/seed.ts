// Сид: ШАГ 1 — создать первого администратора (upsert: admin@metalabs.kg, «Админ», пароль admin12345 через bcrypt, role "admin")
import { PrismaClient } from "@prisma/client";

export async function seed(_prisma: PrismaClient) {
  // ШАГ 1
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: админ admin@metalabs.kg / admin12345")).finally(() => prisma.$disconnect());
}
