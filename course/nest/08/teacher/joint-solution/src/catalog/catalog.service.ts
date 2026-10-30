// Каталог в базе: вместо массивов — запросы Prisma
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  categories() {
    return this.prisma.category.findMany({ orderBy: { id: "asc" }, include: { _count: { select: { products: true } } } });
  }

  async createCategory(data: { name: string; slug: string }) {
    try {
      return await this.prisma.category.create({ data });
    } catch (e) {
      // P2002 — нарушено @unique
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Slug " + data.slug + " уже занят");
      throw e;
    }
  }

  products(categoryId?: number) {
    return this.prisma.product.findMany({ where: categoryId ? { categoryId } : {}, orderBy: { id: "asc" } });
  }

  async product(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id }, include: { category: true } });
    if (!product) throw new NotFoundException("Нет товара " + id);
    return product;
  }

  async createProduct(data: { title: string; price: number; categoryId: number }) {
    const category = await this.prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) throw new NotFoundException("Нет категории " + data.categoryId);
    return this.prisma.product.create({ data });
  }
}
