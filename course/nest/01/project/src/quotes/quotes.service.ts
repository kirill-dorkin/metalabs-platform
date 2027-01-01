import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";

export type Quote = { id: number; text: string; author: string; likes: string[] };

@Injectable()
export class QuotesService {
  // сюда впишите цитаты своих друзей
  private quotes: Quote[] = [
    { id: 1, text: "Я не опоздал, я загружался", author: "Тимур", likes: ["Айдай", "Нурлан"] },
    { id: 2, text: "Выключи компьютер, пусть он тоже поест", author: "Бабушка", likes: ["Тимур", "Айдай"] },
    { id: 3, text: "Ошибка 404: будильник не найден", author: "Тимур", likes: ["Нурлан"] },
    { id: 4, text: "Сейчас допишу одну строчку и спать", author: "Айдай", likes: [] },
  ];

  findAll(author?: string) {
    return author ? this.quotes.filter((q) => q.author === author) : this.quotes;
  }

  // лайк: кто и какой цитате
  like(id: number, name: string) {
    if (!name) throw new BadRequestException("Напишите имя: кто ставит лайк?");
    const quote = this.quotes.find((q) => q.id === id);
    // ▸ 4
    if (!quote) throw new NotFoundException("Нет цитаты " + id);
    // ◂
    // ▸ 5
    if (quote.likes.includes(name)) {
      throw new ConflictException(name + " уже ставил лайк");
    }
    // ◂
    quote?.likes.push(name);
    return quote;
  }

  // цитата, у которой больше всего лайков
  top() {
    return this.quotes.reduce((best, q) => (q.likes.length > best.likes.length ? q : best));
  }
}
