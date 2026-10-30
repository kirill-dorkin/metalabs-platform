// Склад: данные и правила. Проверку формы данных уже сделал DTO.
import { Injectable, NotFoundException } from "@nestjs/common";
import { Category, CreateProductDto } from "./dto/create-product.dto";
import { ListQueryDto } from "./dto/list-query.dto";
import { UpdateProductDto } from "./dto/update-product.dto";

export type Product = { id: number; title: string; price: number; category: Category; stock: number };

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, title: "Чай", price: 60, category: Category.Drinks, stock: 40 },
    { id: 2, title: "Кофе", price: 120, category: Category.Drinks, stock: 0 },
    { id: 3, title: "Чипсы", price: 80, category: Category.Snacks, stock: 25 },
    { id: 4, title: "Торт", price: 300, category: Category.Desserts, stock: 3 },
  ];

  findAll(q: ListQueryDto) {
    const list = q.category ? this.products.filter((p) => p.category === q.category) : this.products;
    const start = (q.page - 1) * q.limit;
    return { items: list.slice(start, start + q.limit), total: list.length, page: q.page, pages: Math.max(1, Math.ceil(list.length / q.limit)) };
  }

  findOne(id: number) {
    const product = this.products.find((p) => p.id === id);
    if (!product) throw new NotFoundException("Нет товара " + id);
    return product;
  }

  create(dto: CreateProductDto) {
    const product: Product = { id: Math.max(0, ...this.products.map((p) => p.id)) + 1, stock: 0, ...dto };
    this.products.push(product);
    return product;
  }

  update(id: number, dto: UpdateProductDto) {
    return Object.assign(this.findOne(id), dto);
  }
}
