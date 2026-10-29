import { Controller, Get, Injectable, Module, NotFoundException } from "@nestjs/common";

export type Product = { id: number; title: string; price: number; stock: number };

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, title: "Чай", price: 60, stock: 40 },
    { id: 2, title: "Кофе", price: 120, stock: 3 },
    { id: 3, title: "Сок", price: 90, stock: 12 },
    { id: 4, title: "Чипсы", price: 80, stock: 2 },
    { id: 5, title: "Орехи", price: 150, stock: 0 },
  ];
  findAll() { return this.products; }
  findOne(id: number) {
    const p = this.products.find((x) => x.id === id);
    if (!p) throw new NotFoundException("Нет товара " + id);
    return p;
  }
}

@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() findAll() { return this.products.findAll(); }
}

@Module({ controllers: [ProductsController], providers: [ProductsService], exports: [ProductsService] })
export class ProductsModule {}
