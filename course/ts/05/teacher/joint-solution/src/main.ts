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

  count(): number {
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
console.log(cart.count());
console.log(cart.total());
cart.remove(1);
console.log(cart.total());

interface CartStorage {
  save(items: Product[]): void;
  load(): Product[];
}

class MemoryStorage implements CartStorage {
  private data: Product[] = [];
  save(items: Product[]): void {
    this.data = [...items];
  }
  load(): Product[] {
    return [...this.data];
  }
}

const memory = new MemoryStorage();
memory.save([tea, coffee]);
console.log(memory.load().length);

class StoredCart {
  constructor(private storage: CartStorage) {}

  add(p: Product): void {
    this.storage.save([...this.storage.load(), p]);
  }

  count(): number {
    return this.storage.load().length;
  }
}

const shared = new MemoryStorage();
const first = new StoredCart(shared);
const second = new StoredCart(shared);
first.add(tea);
console.log(second.count());

class ConsoleStorage implements CartStorage {
  private data: Product[] = [];
  save(items: Product[]): void {
    this.data = [...items];
    console.log("Сохранено: " + items.length);
  }
  load(): Product[] {
    return [...this.data];
  }
}

new StoredCart(new ConsoleStorage()).add(coffee);
