// Занятия для разработки. Повторный запуск не создаёт дублей.
import { PrismaClient } from "@prisma/client";

const events = [
  { title: "Йога", seats: 2 },
  { title: "Шахматы", seats: 5 },
];

export async function seed(prisma: PrismaClient) {
  for (const [i, e] of events.entries()) await prisma.event.upsert({ where: { id: i + 1 }, update: e, create: { id: i + 1, ...e } });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).then(() => console.log("Сид: " + events.length + " занятия")).finally(() => prisma.$disconnect());
}
