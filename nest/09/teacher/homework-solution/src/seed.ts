// Фильмы и отзывы для разработки. Повторный запуск не создаёт дублей.
import { PrismaClient } from "@prisma/client";

const movies = [
  { title: "Белый пароход", year: 1976, genre: "drama", description: "Мальчик и белый пароход" },
  { title: "Мульти-пульти", year: 2015, genre: "cartoon", description: null },
  { title: "Звёздный путь", year: 2009, genre: "scifi", description: null },
  { title: "Бишкек, я люблю тебя", year: 2016, genre: "comedy", description: "Четыре истории" },
  { title: "Джамиля", year: 1969, genre: "drama", description: null },
];
const reviews = [
  { id: 1, movieId: 1, author: "Айпери", rating: 5, text: "Классика!" },
  { id: 2, movieId: 1, author: "Бекзат", rating: 4, text: "Красиво" },
  { id: 3, movieId: 2, author: "Айпери", rating: 5, text: "Смеялись всей семьёй" },
];

export async function seed(prisma: PrismaClient) {
  for (const [i, m] of movies.entries()) {
    await prisma.movie.upsert({ where: { id: i + 1 }, update: { ...m, deletedAt: null }, create: { id: i + 1, ...m } });
  }
  for (const r of reviews) await prisma.review.upsert({ where: { id: r.id }, update: r, create: r });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: " + movies.length + " фильмов, " + reviews.length + " отзыва")).finally(() => prisma.$disconnect());
}
