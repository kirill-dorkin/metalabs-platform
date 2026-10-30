// Каталог через Prisma: полный CRUD
import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateProductDto, ListQueryDto, UpdateProductDto } from "./dto/product.dto";

const isCode = (e: unknown, code: string) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  categories() {
    // считаем только активные товары
    return this.prisma.category.findMany({
      orderBy: { id: "asc" },
      include: { _count: { select: { products: { where: { isActive: true } } } } },
    });
  }

  async products(q: ListQueryDto) {
    const where: Prisma.ProductWhereInput = { isActive: true, ...(q.q ? { title: { contains: q.q } } : {}) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where, orderBy: { id: "asc" }, skip: (q.page - 1) * q.limit, take: q.limit,
        select: { id: true, title: true, price: true }, // в списке — только нужное
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items, total, page: q.page, pages: Math.max(1, Math.ceil(total / q.limit)) };
  }

  async product(id: number) {
    const product = await this.prisma.product.findFirst({ where: { id, isActive: true }, include: { category: true } });
    if (!product) throw new NotFoundException("Нет товара " + id);
    return product;
  }

  async create(dto: CreateProductDto) {
    try {
      return await this.prisma.product.create({ data: dto });
    } catch (e) {
      if (isCode(e, "P2003")) throw new NotFoundException("Нет категории " + dto.categoryId);
      throw e;
    }
  }

  async createMany(list: CreateProductDto[]) {
    return this.prisma.product.createMany({ data: list });
  }

  async update(id: number, dto: UpdateProductDto) {
    try {
      return await this.prisma.product.update({ where: { id, isActive: true }, data: dto });
    } catch (e) {
      if (isCode(e, "P2025")) throw new NotFoundException("Нет товара " + id);
      throw e;
    }
  }

  // «мягкое» удаление: запись остаётся, но не показывается
  async remove(id: number) {
    await this.update(id, {});
    await this.prisma.product.update({ where: { id }, data: { isActive: false } });
  }
}
