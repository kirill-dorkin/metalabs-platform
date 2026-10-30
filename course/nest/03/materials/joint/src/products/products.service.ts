// Склад — заготовка. Дорабатываем по ТЗ (src/TASK.ts).
import { Injectable, NotFoundException } from "@nestjs/common";

export type Product = { id: number; title: string; price: number; stock: number };

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, title: "Чай", price: 60, stock: 40 },
    { id: 2, title: "Кофе", price: 120, stock: 0 },
    { id: 3, title: "Сок", price: 90, stock: 12 },
  ];

  findAll() { return this.products; }

  findOne(id: number) {
    const product = this.products.find((p) => p.id === id);
    if (!product) throw new NotFoundException("Нет товара " + id);
    return product;
  }
}
