// Фильмы и отзывы для разработки. Повторный запуск не создаёт дублей.
import { PrismaClient } from "@prisma/client";

const movies = [
  { id: 1, title: "Белый пароход", year: 1976, genre: "drama", description: "Мальчик и белый пароход" },
  { id: 2, title: "Мульти-пульти", year: 2015, genre: "cartoon" },
  { id: 3, title: "Звёздный путь", year: 2009, genre: "scifi" },
  { id: 4, title: "Бишкек, я люблю тебя", year: 2016, genre: "comedy", description: "Четыре истории" },
  { id: 5, title: "Джамиля", year: 1969, genre: "drama" },
];
const reviews = [
  { id: 1, movieId: 1, author: "Айпери", rating: 5, text: "Классика!" },
  { id: 2, movieId: 1, author: "Бекзат", rating: 4, text: "Красиво" },
  { id: 3, movieId: 2, author: "Айпери", rating: 5, text: "Смеялись всей семьёй" },
];

export async function seed(prisma: PrismaClient) {
  for (const movie of movies) {
    await prisma.movie.upsert({
      where: { id: movie.id },
      update: { ...movie, deletedAt: null }, // вернуть и то, что лежит в корзине
      create: movie,
    });
  }
  for (const review of reviews) {
    await prisma.review.upsert({ where: { id: review.id }, update: review, create: review });
  }
}

// запуск файла напрямую: node dist/seed.js. Готово, НЕ трогаем
if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).finally(() => prisma.$disconnect());
}
