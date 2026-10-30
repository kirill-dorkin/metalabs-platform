// Каталог: категории и товары в них
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";

export type Category = { id: number; name: string; slug: string };
export type Product = { id: number; title: string; categoryId: number; price: number };
export enum Sort { Id = "id", Name = "name" }

const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((x) => x.id)) + 1;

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

  // ── категории
  findCategories(sort: Sort) {
    return [...this.categories].sort((a, b) => (sort === Sort.Name ? a.name.localeCompare(b.name) : a.id - b.id));
  }

  findCategory(id: number) {
    const category = this.categories.find((c) => c.id === id);
    if (!category) throw new NotFoundException("Нет категории " + id);
    return category;
  }

  private slugFree(slug: string, exceptId?: number) {
    if (this.categories.some((c) => c.slug === slug && c.id !== exceptId)) throw new ConflictException("Slug " + slug + " уже занят");
  }

  createCategory(body: Partial<Category>) {
    if (!body.name || !body.slug) throw new BadRequestException("Нужны name и slug");
    this.slugFree(body.slug);
    const category = { id: nextId(this.categories), name: body.name, slug: body.slug };
    this.categories.push(category);
    return category;
  }

  replaceCategory(id: number, body: Partial<Category>) {
    const category = this.findCategory(id);
    if (!body.name || !body.slug) throw new BadRequestException("PUT заменяет целиком: нужны name и slug");
    this.slugFree(body.slug, id);
    Object.assign(category, { name: body.name, slug: body.slug });
    return category;
  }

  updateCategory(id: number, body: Partial<Category>) {
    const category = this.findCategory(id);
    if (body.slug) this.slugFree(body.slug, id);
    if (body.name) category.name = body.name;
    if (body.slug) category.slug = body.slug;
    return category;
  }

  removeCategory(id: number) {
    this.findCategory(id);
    const count = this.products.filter((p) => p.categoryId === id).length;
    if (count) throw new ConflictException("В категории " + count + " товара — сначала удалите их");
    this.categories = this.categories.filter((c) => c.id !== id);
  }

  stats() {
    const used = new Set(this.products.map((p) => p.categoryId));
    return { categories: this.categories.length, products: this.products.length, empty: this.categories.filter((c) => !used.has(c.id)).length };
  }

  // ── товары категории
  productsOf(categoryId: number, page: number, limit: number) {
    this.findCategory(categoryId);
    const list = this.products.filter((p) => p.categoryId === categoryId);
    const start = (page - 1) * limit;
    return { items: list.slice(start, start + limit), total: list.length, page, pages: Math.max(1, Math.ceil(list.length / limit)) };
  }

  addProduct(categoryId: number, body: Partial<Product>) {
    this.findCategory(categoryId);
    if (!body.title || !body.price || body.price <= 0) throw new BadRequestException("Нужны title и цена больше 0");
    const product = { id: nextId(this.products), title: body.title, categoryId, price: body.price };
    this.products.push(product);
    return product;
  }

  removeProduct(id: number) {
    if (!this.products.some((p) => p.id === id)) throw new NotFoundException("Нет товара " + id);
    this.products = this.products.filter((p) => p.id !== id);
  }
}
