// Каталог — заготовка: только данные. Методы пишем по ТЗ (src/TASK.ts).
import { Injectable } from "@nestjs/common";

export type Category = { id: number; name: string; slug: string };
export type Product = { id: number; title: string; categoryId: number; price: number };

@Injectable()
export class CatalogService {
  private categories: Category[] = [
    { id: 1, name: "Напитки", slug: "drinks" },
    { id: 2, name: "Снеки", slug: "snacks" },
    { id: 3, name: "Десерты", slug: "desserts" },
  ];
  private products: Product[] = [
    { id: 1, title: "Чай", categoryId: 1, price: 60 },
    { id: 2, title: "Кофе", categoryId: 1, price: 120 },
    { id: 3, title: "Сок", categoryId: 1, price: 90 },
    { id: 4, title: "Чипсы", categoryId: 2, price: 80 },
    { id: 5, title: "Орехи", categoryId: 2, price: 150 },
  ];
}
