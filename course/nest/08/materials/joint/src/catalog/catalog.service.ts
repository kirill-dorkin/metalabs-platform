// Каталог — заготовка. Пишем запросы Prisma по ТЗ (src/TASK.ts).
import { Injectable, NotImplementedException } from "@nestjs/common";

@Injectable()
export class CatalogService {
  async categories(): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async createCategory(data: { name: string; slug: string }): Promise<unknown> { throw new NotImplementedException("Шаг 3"); }
  async products(categoryId?: number): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async product(id: number): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async createProduct(data: { title: string; price: number; categoryId: number }): Promise<unknown> { throw new NotImplementedException("Шаг 3"); }
}
