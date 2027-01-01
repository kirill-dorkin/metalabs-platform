// TypeScript #5 · Домашнее задание · Корзина и заказ: решение
// Шаги 1 и 2
class Product {
  constructor(
    public readonly id: number,
    public title: string,
    public price: number,
    private discount = 0,
  ) {}

  get finalPrice(): number {
    return this.price - (this.price * this.discount) / 100;
  }
}

const headphones = new Product(1, "Наушники", 2500, 10);
console.log(headphones.title, headphones.price);

const lamp = new Product(2, "Лампа", 900);
console.log(headphones.finalPrice, lamp.finalPrice);

// Шаги 3 и 4
class Cart {
  private items: { product: Product; qty: number }[] = [];

  add(product: Product, qty = 1): void {
    const item = this.items.find((i) => i.product.id === product.id);
    if (item) item.qty += qty;
    else this.items.push({ product, qty });
  }

  get count(): number {
    return this.items.reduce((sum, i) => sum + i.qty, 0);
  }

  lines(): string[] {
    return this.items.map((i) => i.product.title + ": " + i.qty + " шт");
  }

  get total(): number {
    return this.items.reduce((sum, i) => sum + i.product.finalPrice * i.qty, 0);
  }
}

const cart = new Cart();
cart.add(headphones);
cart.add(lamp, 2);
cart.add(headphones, 2);
console.log(cart.count);

console.log(cart.lines().join(", "));
console.log(cart.total);

// Шаг 5
interface Delivery {
  cost(total: number): number;
}

class Courier implements Delivery {
  cost(total: number): number {
    return total >= 3000 ? 0 : 200;
  }
}

class Pickup implements Delivery {
  cost(total: number): number {
    return 0;
  }
}

const courier = new Courier();
console.log(courier.cost(2999), courier.cost(3000), new Pickup().cost(500));

// Шаги 6 и 7
class Order {
  constructor(private cart: Cart, private delivery: Delivery) {}

  get sum(): number {
    return this.cart.total + this.delivery.cost(this.cart.total);
  }

  receipt(): string[] {
    const cost = this.delivery.cost(this.cart.total);
    return [
      ...this.cart.lines(),
      "Доставка: " + (cost === 0 ? "бесплатно" : cost + " сом"),
      "Итого: " + this.sum + " сом",
    ];
  }
}

const order = new Order(cart, courier);
console.log(order.sum);

const small = new Cart();
small.add(lamp);
const smallOrder = new Order(small, courier);
console.log(smallOrder.sum, new Order(small, new Pickup()).sum);

smallOrder.receipt().forEach((line) => console.log(line));
order.receipt().forEach((line) => console.log(line));

// БОНУС
class Express implements Delivery {
  constructor(private price: number) {}

  cost(total: number): number {
    return this.price;
  }
}
console.log(new Order(cart, new Express(350)).sum);

class TestDelivery implements Delivery {
  asked: number[] = [];

  cost(total: number): number {
    this.asked.push(total);
    return 0;
  }
}
const test = new TestDelivery();
console.log(new Order(cart, test).sum === cart.total ? test.asked[0] : "сумма не та");

console.log(headphones instanceof Product, new Pickup() instanceof Courier);

// ОТВЕТЫ
// 1) Класс это чертёж: по нему через new создают сколько угодно объектов с одинаковыми полями и методами.
// 2) Чтобы список меняли только методы корзины: никто не положит туда лишнее в обход add.
// 3) Заказ знает только интерфейс: курьера, самовывоз или доставку для проверки подставляют снаружи, а код Order не меняется. Это внедрение зависимостей.
