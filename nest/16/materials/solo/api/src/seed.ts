// Сид «Кинотеки»: админ, обычный пользователь и пять фильмов
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

export async function seed(prisma: PrismaClient) {
  await prisma.user.deleteMany();
  await prisma.movie.deleteMany();
  await prisma.user.create({ data: { email: "admin@kino.kg", name: "Админ", role: "admin", passwordHash: await bcrypt.hash("admin12345", 10) } });
  await prisma.user.create({ data: { email: "aiperi@mail.kg", name: "Айпери", passwordHash: await bcrypt.hash("secret123", 10) } });
  await prisma.movie.createMany({
    data: [
      { title: "Белый пароход", year: 1976, genre: "drama" },
      { title: "Мульти-пульти", year: 2015, genre: "cartoon" },
      { title: "Звёздный путь", year: 2009, genre: "scifi" },
      { title: "Бишкек, я люблю тебя", year: 2016, genre: "comedy" },
      { title: "Джамиля", year: 1969, genre: "drama" },
    ],
  });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: admin@kino.kg / admin12345, aiperi@mail.kg / secret123, 5 фильмов")).finally(() => prisma.$disconnect());
}
