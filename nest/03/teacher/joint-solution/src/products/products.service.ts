// Склад: товары и остатки
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { LoggerService } from "../common/logger.service";

export type Product = { id: number; title: string; price: number; stock: number };

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, title: "Чай", price: 60, stock: 40 },
    { id: 2, title: "Кофе", price: 120, stock: 0 },
    { id: 3, title: "Сок", price: 90, stock: 12 },
  ];

  constructor(private readonly logger: LoggerService) {}

  findAll() { return this.products; }

  findOne(id: number) {
    const product = this.products.find((p) => p.id === id);
    if (!product) throw new NotFoundException("Нет товара " + id);
    return product;
  }

  take(id: number, qty: number) {
    const product = this.findOne(id);
    if (product.stock < qty) throw new ConflictException("Мало на складе: " + product.title + ", есть " + product.stock);
    product.stock -= qty;
    this.logger.log("склад: " + product.title + " −" + qty);
    return product;
  }
}
