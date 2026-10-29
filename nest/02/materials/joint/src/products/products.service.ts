// Сервис склада — заготовка с урока 1. Дорабатываем по ТЗ (src/TASK.ts).
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

export type Product = { id: number; title: string; category: string; price: number; stock: number };

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, title: "Чай", category: "drinks", price: 60, stock: 40 },
    { id: 2, title: "Кофе", category: "drinks", price: 120, stock: 0 },
    { id: 3, title: "Сок", category: "drinks", price: 90, stock: 12 },
    { id: 4, title: "Чипсы", category: "snacks", price: 80, stock: 25 },
    { id: 5, title: "Орехи", category: "snacks", price: 150, stock: 0 },
    { id: 6, title: "Торт", category: "desserts", price: 300, stock: 3 },
  ];

  findAll() {
    return this.products;
  }

  findOne(id: number) {
    const product = this.products.find((p) => p.id === id);
    if (!product) throw new NotFoundException("Нет товара " + id);
    return product;
  }

  create(body: Partial<Product>) {
    if (!body.title || !body.price) throw new BadRequestException("Нужны title и price");
    const product: Product = {
      id: Math.max(0, ...this.products.map((p) => p.id)) + 1,
      title: body.title, category: body.category ?? "other", price: body.price, stock: body.stock ?? 0,
    };
    this.products.push(product);
    return product;
  }
}
