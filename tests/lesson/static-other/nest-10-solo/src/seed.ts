import { PrismaClient } from '@prisma/client'

export async function seed(prisma: PrismaClient) {
  await prisma.event.upsert({ where: { id: 1 }, update: { title: 'Йога', seats: 2 }, create: { id: 1, title: 'Йога', seats: 2 } })
  await prisma.event.upsert({ where: { id: 2 }, update: { title: 'Шахматы', seats: 5 }, create: { id: 2, title: 'Шахматы', seats: 5 } })
}

if (require.main === module) {
  const client = new PrismaClient()
  seed(client).finally(() => client.$disconnect())
}
