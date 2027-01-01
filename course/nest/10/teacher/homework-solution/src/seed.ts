// Начальные данные: npm run seed. Файл готов. Повторный запуск не создаёт дублей.
import { PrismaClient } from "@prisma/client";

const wallets = [
  { name: "Айпери", balance: 500 },
  { name: "Бек", balance: 300 },
  { name: "Мира", balance: 120 },
  { name: "Нурлан", balance: 50 },
];

export async function seed(prisma: PrismaClient) {
  for (const [i, w] of wallets.entries()) {
    await prisma.wallet.upsert({ where: { id: i + 1 }, update: w, create: { id: i + 1, ...w } });
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma).finally(() => prisma.$disconnect());
}
