// Сервис категорий
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";

export type Category = { id: number; name: string; slug: string };

// номера идут с пропуском: категории 3 и 4 удалили раньше
const start: Category[] = [
  { id: 1, name: "Звук", slug: "audio" },
  { id: 2, name: "Дом и сад", slug: "home" },
  { id: 5, name: "Подарки", slug: "gifts" },
];

@Injectable()
export class CategoriesService {
  private items = start;

  findAll(q?: string) {
    return q ? this.items.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())) : this.items;
  }

  findOne(id: number) {
    const item = this.items.find((c) => c.id === id);
    if (!item) throw new NotFoundException("Нет категории " + id);
    return item;
  }

  create(body: { name: string; slug: string }) {
    if (!body.name?.trim() || !body.slug?.trim()) throw new BadRequestException("Нужны name и slug");
    if (this.items.some((c) => c.slug === body.slug)) throw new ConflictException("Slug " + body.slug + " уже занят");
    const item = { id: Math.max(0, ...this.items.map((c) => c.id)) + 1, name: body.name.trim(), slug: body.slug.trim() };
    this.items.push(item);
    return item;
  }

  stats() {
    const longest = this.items.reduce((a, b) => (b.name.length > a.name.length ? b : a));
    return { total: this.items.length, longest: longest.name };
  }

  // БОНУС
  update(id: number, patch: Partial<Category>) {
    const updated = { ...this.findOne(id), ...patch, id };
    this.items = this.items.map((c) => (c.id === id ? updated : c));
    return updated;
  }

  remove(id: number) {
    this.findOne(id);
    this.items = this.items.filter((c) => c.id !== id);
  }
}
