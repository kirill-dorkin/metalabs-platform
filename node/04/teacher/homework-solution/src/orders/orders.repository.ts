// Слой данных заказов
export type Order = { id: number; productId: number; title: string; qty: number; total: number };

let orders: Order[] = [];
let lastId = 0;

export const ordersRepository = {
  findAll: async () => orders,
  findById: async (id: number) => orders.find((o) => o.id === id),
  async create(data: Omit<Order, "id">) {
    const order = { id: ++lastId, ...data };
    orders = [...orders, order];
    return order;
  },
  async remove(id: number) {
    orders = orders.filter((o) => o.id !== id);
  },
};
