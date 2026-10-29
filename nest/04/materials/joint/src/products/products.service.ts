// Склад — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Injectable, NotFoundException } from "@nestjs/common";

export type Product = { id: number; title: string; price: number; category: string; stock: number };

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, title: "Чай", price: 60, category: "drinks", stock: 40 },
    { id: 2, title: "Кофе", price: 120, category: "drinks", stock: 0 },
    { id: 3, title: "Чипсы", price: 80, category: "snacks", stock: 25 },
    { id: 4, title: "Торт", price: 300, category: "desserts", stock: 3 },
  ];

  findAll(q: { page: number; limit: number; category?: string }) {
    const list = q.category ? this.products.filter((p) => p.category === q.category) : this.products;
    const start = (q.page - 1) * q.limit;
    return { items: list.slice(start, start + q.limit), total: list.length, page: q.page, pages: Math.max(1, Math.ceil(list.length / q.limit)) };
  }

  findOne(id: number) {
    const product = this.products.find((p) => p.id === id);
    if (!product) throw new NotFoundException("Нет товара " + id);
    return product;
  }

  // body: any — проверки нет, сохранится что угодно. Это и исправляем.
  create(body: any) {
    const product: Product = { id: Math.max(0, ...this.products.map((p) => p.id)) + 1, stock: 0, ...body };
    this.products.push(product);
    return product;
  }

  update(id: number, body: any) {
    return Object.assign(this.findOne(id), body);
  }
}
