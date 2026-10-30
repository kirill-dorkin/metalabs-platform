// TypeScript #5 · Домашнее задание · Корзина и заказ — решение
class Product {
  constructor(
    public readonly id: number,
    public title: string,
    public price: number,
    private discount = 0,
  ) {}

  getPriceWithDiscount(): number {
    return this.price - (this.price * this.discount) / 100;
  }
}

const headphones = new Product(1, "Наушники", 2500, 10);
console.log(headphones.getPriceWithDiscount());
const lamp = new Product(2, "Лампа", 900);
console.log(lamp.getPriceWithDiscount());

class Cart {
  private items: { product: Product; qty: number }[] = [];

  add(product: Product, qty = 1): void {
    const line = this.items.find((l) => l.product.id === product.id);
    if (line) line.qty += qty;
    else this.items.push({ product, qty });
  }

  get count(): number {
    return this.items.reduce((s, l) => s + l.qty, 0);
  }

  total(): number {
    return this.items.reduce((s, l) => s + l.product.getPriceWithDiscount() * l.qty, 0);
  }

  lines(): string[] {
    return this.items.map((l) => l.product.title + " × " + l.qty);
  }

  remove(id: number): void {
    this.items = this.items.filter((l) => l.product.id !== id);
  }
}

const cart = new Cart();
cart.add(headphones);
cart.add(lamp, 2);
cart.add(headphones);
console.log(cart.count);
console.log(cart.total());
console.log(cart.lines().join(", "));
cart.remove(2);
console.log(cart.total());

interface Logger {
  log(message: string): void;
}

class ConsoleLogger implements Logger {
  log(message: string): void {
    console.log("[LOG] " + message);
  }
}

class MemoryLogger implements Logger {
  messages: string[] = [];
  log(message: string): void {
    this.messages.push(message);
  }
}

new ConsoleLogger().log("старт");

class OrderService {
  constructor(private logger: Logger) {}

  checkout(cart: Cart): number {
    const sum = cart.total();
    this.logger.log("Заказ на " + sum + " сом");
    return sum;
  }
}

new OrderService(new ConsoleLogger()).checkout(cart);

const memory = new MemoryLogger();
new OrderService(memory).checkout(cart);
console.log(memory.messages.length, memory.messages[0]);

console.log(headphones instanceof Product, memory instanceof ConsoleLogger);

// ОТВЕТЫ
// 1) Класс — чертёж: по нему через new создаётся сколько угодно объектов с одинаковыми полями и методами.
// 2) Чтобы список меняли только методы корзины — никто не положит туда неправильные данные в обход add.
// 3) Сервис зависит только от интерфейса: в приложении даём ConsoleLogger, в тестах — MemoryLogger. Это внедрение зависимостей.
