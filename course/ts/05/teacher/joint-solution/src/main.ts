// TypeScript #5 · Вместе · Корзина-класс — решение
class Product {
  id: number;
  title: string;
  price: number;

  constructor(id: number, title: string, price: number) {
    this.id = id;
    this.title = title;
    this.price = price;
  }

  priceWith(discount: number): number {
    return this.price - (this.price * discount) / 100;
  }
}

const tea = new Product(1, "Чай", 180);
console.log(tea.title, tea.price);
console.log(tea.priceWith(10));

class Cart {
  private items: Product[] = [];

  add(p: Product): void {
    this.items.push(p);
  }

  get count(): number {
    return this.items.length;
  }

  total(): number {
    return this.items.reduce((sum, p) => sum + p.price, 0);
  }

  remove(id: number): void {
    this.items = this.items.filter((p) => p.id !== id);
  }
}

const coffee = new Product(2, "Кофе", 250);
const cart = new Cart();
cart.add(tea);
cart.add(coffee);
console.log(cart.count);
console.log(cart.total());
cart.remove(1);
console.log(cart.total());

interface Logger {
  log(message: string): void;
}

class ConsoleLogger implements Logger {
  log(message: string): void {
    console.log("[LOG] " + message);
  }
}

new ConsoleLogger().log("Корзина готова");

class OrderService {
  constructor(private logger: Logger) {}

  checkout(total: number): void {
    this.logger.log("Заказ на " + total + " сом");
  }
}

new OrderService(new ConsoleLogger()).checkout(cart.total());

class MemoryLogger implements Logger {
  messages: string[] = [];
  log(message: string): void {
    this.messages.push(message);
  }
}

const memory = new MemoryLogger();
new OrderService(memory).checkout(cart.total());
console.log(memory.messages.length, memory.messages[0]);
