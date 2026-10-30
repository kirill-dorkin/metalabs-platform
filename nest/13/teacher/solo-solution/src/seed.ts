// Сид: админ и модератор. Остальные регистрируются сами
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

export async function seed(prisma: PrismaClient) {
  const staff = [
    { email: "admin@blog.kg", name: "Админ", role: "admin", password: "admin12345" },
    { email: "moder@blog.kg", name: "Модератор", role: "moderator", password: "moder12345" },
  ];
  for (const { password, ...u } of staff) {
    await prisma.user.upsert({ where: { email: u.email }, update: {}, create: { ...u, passwordHash: await bcrypt.hash(password, 10) } });
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: admin@blog.kg и moder@blog.kg")).finally(() => prisma.$disconnect());
}
