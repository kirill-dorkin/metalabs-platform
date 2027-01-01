// Каталог: категории и товары в них
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";

// visible: видна ли категория покупателям
export type Category = { id: number; name: string; slug: string; visible: boolean };
export type Product = { id: number; title: string; categoryId: number; price: number };

export enum Sort { Id = "id", Name = "name" }

// номер для новой записи: на единицу больше самого большого
const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((x) => x.id)) + 1;

@Injectable()
export class CatalogService {
  private categories: Category[] = [
    { id: 1, name: "Напитки", slug: "drinks", visible: true },
    { id: 2, name: "Снеки", slug: "snacks", visible: true },
    { id: 3, name: "Десерты", slug: "desserts", visible: true },
    { id: 4, name: "Фрукты", slug: "fruits", visible: true },
    { id: 5, name: "Подарки", slug: "gifts", visible: false },
  ];
  private products: Product[] = [
    { id: 1, title: "Чай", categoryId: 1, price: 60 },
    { id: 2, title: "Кофе", categoryId: 1, price: 120 },
    { id: 3, title: "Сок", categoryId: 1, price: 90 },
    { id: 4, title: "Чипсы", categoryId: 2, price: 80 },
    { id: 5, title: "Орехи", categoryId: 2, price: 100 },
  ];

  // ── готово
  findCategories(sort: Sort) {
    return [...this.categories].sort((a, b) => (sort === Sort.Name ? a.name.localeCompare(b.name) : a.id - b.id));
  }

  findCategory(id: number) {
    const category = this.categories.find((c) => c.id === id);
    if (!category) throw new NotFoundException("Нет категории " + id);
    return category;
  }

  createCategory(body: Partial<Category>) {
    if (!body.name || !body.slug) throw new BadRequestException("Нужны name и slug");
    this.slugFree(body.slug);
    const category = { id: nextId(this.categories), name: body.name, slug: body.slug, visible: true };
    this.categories.push(category);
    return category;
  }

  // slug есть у другой категории: ответ 409. Свой номер передают вторым: свой slug занятым не считается
  private slugFree(slug: string | undefined, ownId?: number) {
    if (this.categories.some((c) => c.slug === slug && c.id !== ownId)) {
      throw new ConflictException("Slug " + slug + " уже занят");
    }
  }

  addProduct(categoryId: number, body: Partial<Product>) {
    this.findCategory(categoryId);
    const { title, price } = body;
    if (!title || !price || price < 0) throw new BadRequestException("Нужны title и цена больше 0");
    const product = { id: nextId(this.products), title, categoryId, price };
    this.products.push(product);
    return product;
  }

  removeProduct(id: number) {
    if (!this.products.some((p) => p.id === id)) throw new NotFoundException("Нет товара " + id);
    this.products = this.products.filter((p) => p.id !== id);
  }

  // ── ваши методы
  replaceCategory(id: number, body: Partial<Category>) {
    const { name, slug, visible } = body;
    if (name === undefined || slug === undefined || visible === undefined) {
      throw new BadRequestException("PUT заменяет целиком: нужны name, slug и visible");
    }
    const category = this.findCategory(id);
    this.slugFree(slug, id);
    return Object.assign(category, { name, slug, visible });
  }

  updateCategory(id: number, body: Partial<Category>) {
    const { id: _skip, ...changes } = body;
    const category = this.findCategory(id);
    this.slugFree(changes.slug, id);
    return Object.assign(category, changes);
  }

  productsOf(categoryId: number, page: number, limit: number) {
    this.findCategory(categoryId);
    const list = this.products.filter((p) => p.categoryId === categoryId).sort((a, b) => a.price - b.price);
    const start = (page - 1) * limit;
    const pages = Math.max(1, Math.ceil(list.length / limit));
    return { items: list.slice(start, start + limit), total: list.length, page, pages };
  }

  removeCategory(id: number) {
    this.findCategory(id);
    const count = this.products.filter((p) => p.categoryId === id).length;
    if (count) throw new ConflictException("В категории есть товары: " + count);
    this.categories = this.categories.filter((c) => c.id !== id);
  }

  // БОНУС
  findProducts(cheap?: boolean) {
    return cheap === undefined ? this.products : this.products.filter((p) => (p.price <= 100) === cheap);
  }

  stats() {
    const empty = this.categories.filter((c) => !this.products.some((p) => p.categoryId === c.id));
    return { categories: this.categories.length, products: this.products.length, empty: empty.map((c) => c.name) };
  }
}
