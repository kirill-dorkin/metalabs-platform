import { PrismaClient } from "@prisma/client";

// кто живёт в парке: добавьте сюда своего динозавра с номером 6
const dinos = [
  { id: 1, icon: "🦖", name: "Рекс", kind: "тираннозавр", food: "мясо", gateCode: "1111" },
  { id: 2, icon: "🦕", name: "Дина", kind: "диплодок", food: "листья", gateCode: "2580" },
  { id: 3, icon: "🦏", name: "Трикси", kind: "трицератопс", food: "трава", gateCode: "0000" },
  { id: 4, icon: "🦎", name: "Шустрик", kind: "велоцираптор", food: "котлеты", gateCode: "1234" },
  { id: 5, icon: "🐉", name: "Плавник", kind: "спинозавр", food: "рыба", gateCode: "7777" },
];

async function seed(prisma: PrismaClient) {
  // ▸ 2
  for (const dino of dinos) {
    await prisma.dino.upsert({
      where: { id: dino.id },
      update: dino,
      create: dino,
    });
  }
  // ◂
}

const prisma = new PrismaClient();
seed(prisma).finally(() => prisma.$disconnect());
