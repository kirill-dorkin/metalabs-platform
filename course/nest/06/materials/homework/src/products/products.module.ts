// Товары, заготовка. Дописывайте по ТЗ (src/TASK.ts): шаги с 3 по 6
import { Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe } from "@nestjs/common";
// понадобятся для файлов: имя, запись, удаление, путь
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { IMAGES } from "../setup";
import { imageExt } from "./images";

type Product = { id: number; title: string; image: string | null; gallery: string[] };

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, title: "Чай", image: null, gallery: [] },
    { id: 2, title: "Кофе", image: null, gallery: [] },
  ];

  find(id: number) {
    const p = this.products.find((x) => x.id === id);
    if (!p) throw new NotFoundException("Нет товара " + id);
    return p;
  }
}

@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get(":id") one(@Param("id", ParseIntPipe) id: number) { return this.products.find(id); }
}

@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}
