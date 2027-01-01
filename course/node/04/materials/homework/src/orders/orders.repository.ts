// Хранилище заказов: готовый файл, не меняйте. Асинхронное, как база данных:
// каждый метод возвращает Promise, результата ждут через await.
export type Order = { id: number; productId: number; title: string; qty: number; total: number };

let orders: Order[] = [];
let lastId = 0;

export const ordersRepository = {
  findAll: async () => orders,
  findById: async (id: number) => orders.find((o) => o.id === id),
  // номер id заказ получает здесь, остальное передаёте вы
  create: async (data: Omit<Order, "id">) => {
    const order = { id: ++lastId, ...data };
    orders = [...orders, order];
    return order;
  },
  remove: async (id: number) => {
    orders = orders.filter((o) => o.id !== id);
  },
};
