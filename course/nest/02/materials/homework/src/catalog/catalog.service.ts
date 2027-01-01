// Каталог: данные и то, что вы уже умеете с прошлого урока. Остальное пишем по ТЗ (src/TASK.ts)
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";

// visible: видна ли категория покупателям
export type Category = { id: number; name: string; slug: string; visible: boolean };
export type Product = { id: number; title: string; categoryId: number; price: number };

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
  findCategories() {
    return this.categories;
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
}
