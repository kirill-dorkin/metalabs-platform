// Заказы — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Injectable } from "@nestjs/common";

export type Order = { id: number; title: string; qty: number; total: number };

@Injectable()
export class OrdersService {
  private orders: Order[] = [];

  findAll() { return this.orders; }

  create(productId: number, qty: number): Order {
    // ШАГ 1: взять товар со склада и создать заказ
    throw new Error("Ещё не сделано");
  }
}
