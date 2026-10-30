// Сид: админ и Айпери с двумя заметками
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

export async function seed(prisma: PrismaClient) {
  await prisma.user.deleteMany();
  await prisma.user.create({ data: { email: "admin@metalabs.kg", name: "Админ", role: "admin", passwordHash: await bcrypt.hash("admin12345", 10) } });
  const aiperi = await prisma.user.create({ data: { email: "aiperi@mail.kg", name: "Айпери", passwordHash: await bcrypt.hash("secret123", 10) } });
  await prisma.note.createMany({ data: [{ text: "Купить хлеб", userId: aiperi.id }, { text: "Сделать ДЗ", userId: aiperi.id }] });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: admin@metalabs.kg / admin12345 и aiperi@mail.kg / secret123")).finally(() => prisma.$disconnect());
}
