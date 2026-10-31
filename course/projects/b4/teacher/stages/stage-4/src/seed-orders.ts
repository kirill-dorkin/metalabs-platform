// ═══ Готовый файл ═══ Заказы «на сегодня» для доски: новые, готовятся, готовы, выданные.
// На этапе 2 (после моделей Order и OrderItem) перенесите его из extra/ в src/
// и вызовите в seed.ts: await seedOrders(prisma, PRODUCTS)
import { PrismaClient } from "@prisma/client";

// [статус, минут назад, имя, телефон, доставка?, комментарий, [id позиции, количество]…]
const ORDERS: [string, number, string, string, string | null, string, [number, number][]][] = [
  ["done", 95, "Бакыт", "+996 701 909 808", null, "", [[2, 2], [10, 1]]],
  ["done", 80, "Алина", "+996 550 111 222", "пр. Чуй, 155, офис 302", "", [[3, 1], [11, 1]]],
  ["canceled", 70, "Нурлан", "+996 708 333 444", null, "", [[5, 1]]],
  ["done", 55, "Жанара", "+996 772 765 432", null, "Без сахара, пожалуйста", [[1, 2], [12, 1]]],
  ["ready", 18, "Эмир", "+996 500 246 810", "ул. Токтогула, 125, кв. 14", "", [[10, 2], [4, 1]]],
  ["cooking", 11, "Нурлан", "+996 708 333 444", null, "", [[12, 2], [8, 1]]],
  ["cooking", 7, "Мээрим", "+996 777 450 120", null, "На овсяном молоке", [[10, 1]]],
  ["new", 4, "Мээрим", "+996 777 450 120", null, "На овсяном молоке", [[2, 2]]],
  ["new", 2, "Айпери", "+996 700 123 456", null, "", [[11, 2], [1, 1], [8, 1]]],
  ["new", 1, "Тимур", "+996 555 210 330", "ул. Ахунбаева, 90", "Позвоните, как будет готово", [[2, 1]]],
];

export async function seedOrders(prisma: PrismaClient, products: { id: number; title: string; price: number }[]) {
  if ((await prisma.order.count()) > 0) return;
  let number = 2501;
  for (const [status, ago, name, phone, address, comment, lines] of ORDERS) {
    const items = lines.map(([productId, qty]) => {
      const p = products.find((x) => x.id === productId)!;
      return { productId, title: p.title, qty, price: p.price };
    });
    await prisma.order.create({
      data: {
        number: number++, name, phone, status, comment, address,
        delivery: address ? "delivery" : "pickup",
        total: items.reduce((s, i) => s + i.qty * i.price, 0),
        createdAt: new Date(Date.now() - ago * 60_000),
        items: { create: items },
      },
    });
  }
}
