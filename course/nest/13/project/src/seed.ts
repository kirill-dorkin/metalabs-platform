// Сид: главные люди на корабле. Запускается при каждом npm start
import { PrismaClient } from "@prisma/client";
import { TEAM } from "./ship/ship";

export async function seed(prisma: PrismaClient) {
  // ▸ 2
  for (const person of TEAM) {
    const { name, role, loot } = person;
    await prisma.pirate.upsert({
      where: { name },
      update: {},
      create: { name, role, chest: { create: { loot } } },
    });
  }
  // ◂
}

const prisma = new PrismaClient();
seed(prisma).finally(() => prisma.$disconnect());
