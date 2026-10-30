// Типы — как отвечает API (Prisma: Task). Дата по сети приходит строкой
export type Task = { id: number; title: string; done: boolean; createdAt: string };
