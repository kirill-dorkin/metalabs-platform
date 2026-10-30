// Сид: три книги на полке
import { PrismaClient } from "@prisma/client";

export async function seed(prisma: PrismaClient) {
  await prisma.book.deleteMany();
  await prisma.book.createMany({
    data: [
      { title: "Белый пароход", author: "Чингиз Айтматов", rating: 5 },
      { title: "Джамиля", author: "Чингиз Айтматов", rating: 5 },
      { title: "Мастер и Маргарита", author: "Михаил Булгаков", rating: 4 },
    ],
  });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: 3 книги")).finally(() => prisma.$disconnect());
}
