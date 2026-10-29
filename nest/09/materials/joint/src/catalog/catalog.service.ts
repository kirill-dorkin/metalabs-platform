// Каталог с урока 8 — дорабатываем по ТЗ (src/TASK.ts).
import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  categories() {
    return this.prisma.category.findMany({ orderBy: { id: "asc" }, include: { _count: { select: { products: true } } } });
  }

  products() {
    return this.prisma.product.findMany({ orderBy: { id: "asc" } });
  }

  async product(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id }, include: { category: true } });
    if (!product) throw new NotFoundException("Нет товара " + id);
    return product;
  }

  create(data: any) {
    return this.prisma.product.create({ data });
  }
}
