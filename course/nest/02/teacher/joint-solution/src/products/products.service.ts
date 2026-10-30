// Сервис склада: данные, страницы, сортировка и правила
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

export type Product = { id: number; title: string; category: string; price: number; stock: number };
export enum Sort { Id = "id", Price = "price", PriceDesc = "-price", Title = "title" }
export type ListQuery = { page: number; limit: number; sort: Sort; category?: string; inStock?: boolean };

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

  findAll(q: ListQuery) {
    let list = this.products;
    if (q.category) list = list.filter((p) => p.category === q.category);
    if (q.inStock !== undefined) list = list.filter((p) => (p.stock > 0) === q.inStock);
    const sorted = [...list].sort((a, b) =>
      q.sort === Sort.Price ? a.price - b.price
      : q.sort === Sort.PriceDesc ? b.price - a.price
      : q.sort === Sort.Title ? a.title.localeCompare(b.title)
      : a.id - b.id);
    const start = (q.page - 1) * q.limit;
    return {
      items: sorted.slice(start, start + q.limit),
      total: sorted.length,
      page: q.page,
      pages: Math.max(1, Math.ceil(sorted.length / q.limit)),
    };
  }

  findOne(id: number) {
    const product = this.products.find((p) => p.id === id);
    if (!product) throw new NotFoundException("Нет товара " + id);
    return product;
  }

  create(body: Partial<Product>) {
    if (!body.title || !body.category || !body.price) throw new BadRequestException("Нужны title, category, price");
    const product: Product = {
      id: Math.max(0, ...this.products.map((p) => p.id)) + 1,
      title: body.title, category: body.category, price: body.price, stock: body.stock ?? 0,
    };
    this.products.push(product);
    return product;
  }

  replace(id: number, body: Partial<Product>) {
    const product = this.findOne(id);
    if (!body.title || !body.category || !body.price || body.stock === undefined) {
      throw new BadRequestException("PUT заменяет целиком: нужны title, category, price, stock");
    }
    Object.assign(product, { title: body.title, category: body.category, price: body.price, stock: body.stock });
    return product;
  }

  update(id: number, body: Partial<Product>) {
    const product = this.findOne(id);
    const { id: _ignored, ...changes } = body;
    Object.assign(product, changes);
    return product;
  }

  remove(id: number) {
    this.findOne(id);
    this.products = this.products.filter((p) => p.id !== id);
  }
}
