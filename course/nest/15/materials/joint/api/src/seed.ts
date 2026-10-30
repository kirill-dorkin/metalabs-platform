// Сид: два пользователя (пароли — через bcrypt) и две заметки Айпери
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

export async function seed(prisma: PrismaClient) {
  await prisma.user.deleteMany();
  const aiperi = await prisma.user.create({ data: { email: "aiperi@mail.kg", name: "Айпери", passwordHash: await bcrypt.hash("secret123", 10) } });
  await prisma.user.create({ data: { email: "bek@mail.kg", name: "Бекзат", passwordHash: await bcrypt.hash("qwerty789", 10) } });
  await prisma.note.createMany({ data: [{ text: "Купить хлеб", userId: aiperi.id }, { text: "Сделать ДЗ", userId: aiperi.id }] });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: aiperi@mail.kg / secret123 и bek@mail.kg / qwerty789")).finally(() => prisma.$disconnect());
}
