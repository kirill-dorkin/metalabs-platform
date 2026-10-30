// Эталонные решения практики блока 2. Видны только учителю и используются в автотестах.
export const SOLUTIONS = {
  'p1-receipt': `const order = [
  { name: 'Лагман', price: 350, qty: 2 },
  { name: 'Чай', price: 60, qty: 3 },
  { name: 'Самса', price: 90, qty: 1 },
];

function lineTotal(item) {
  return item.price * item.qty;
}

function orderTotal(items) {
  return items.reduce((sum, item) => sum + lineTotal(item), 0);
}

function withService(sum, percent = 10) {
  return Math.round(sum * (1 + percent / 100));
}

function receiptLine(item) {
  return \`\${item.name} × \${item.qty} = \${lineTotal(item)} сом\`;
}

order.forEach((item) => console.log(receiptLine(item)));
console.log('Итого:', withService(orderTotal(order)));
`,

  'p2-grades': `const students = [
  { name: 'Айжан', grades: [5, 4, 5] },
  { name: 'Бекзат', grades: [3, 3, 4] },
  { name: 'Нурлан', grades: [2, 3, 2] },
];

const average = (grades) => Math.round((grades.reduce((s, g) => s + g, 0) / grades.length) * 10) / 10;

const withAverage = (list) => list.map((s) => ({ name: s.name, avg: average(s.grades) }));

const best = (list) => withAverage(list).reduce((top, s) => (s.avg > top.avg ? s : top)).name;

const failing = (list) => withAverage(list).filter((s) => s.avg < 3).map((s) => s.name);

console.log(withAverage(students), best(students), failing(students));
`,

  'p3-counter': `const PRICE = 3500;

const countEl = document.querySelector('.count');
const totalEl = document.querySelector('.total');
const fav = document.querySelector('.fav');
let count = 1;

function render() {
  countEl.textContent = count;
  totalEl.textContent = count * PRICE + ' сом';
}

document.querySelector('.plus').addEventListener('click', () => {
  count++;
  render();
});

document.querySelector('.minus').addEventListener('click', () => {
  if (count > 1) count--;
  render();
});

fav.addEventListener('click', () => {
  const active = fav.classList.toggle('active');
  fav.textContent = active ? '♥' : '♡';
});
`,

  'p4-order-form': `const form = document.querySelector('.order');
const error = document.querySelector('.error');
const list = document.querySelector('.orders');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = form.elements.name.value.trim();
  const qty = Number(form.elements.qty.value);

  if (!name) {
    error.textContent = 'Введите имя';
    return;
  }
  if (qty < 1) {
    error.textContent = 'Количество — от 1';
    return;
  }

  const li = document.createElement('li');
  li.textContent = \`\${name} × \${qty}\`;
  list.append(li);
  error.textContent = '';
  form.reset();
});
`,

  'p5-catalog': `const status = document.querySelector('.status');
const catalog = document.querySelector('.catalog');

async function getProducts(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Статус ' + res.status);
  return res.json();
}

const inStock = (products) => products.filter((p) => p.inStock);

async function showCatalog(url) {
  status.textContent = 'Загрузка…';
  try {
    const products = inStock(await getProducts(url));
    catalog.innerHTML = '';
    products.forEach((p) => {
      const li = document.createElement('li');
      li.textContent = \`\${p.title} — \${p.price} сом\`;
      catalog.append(li);
    });
    status.textContent = '';
  } catch (err) {
    status.textContent = 'Не удалось загрузить';
  }
}

showCatalog('/api/products');
`,

  'p6-orders-ts': `type OrderStatus = 'new' | 'paid' | 'shipped' | 'cancelled';

interface Order {
  readonly id: number;
  customer: string;
  total: number;
  status: OrderStatus;
  comment?: string;
}

function nextStatus(status: OrderStatus): OrderStatus {
  if (status === 'new') return 'paid';
  if (status === 'paid') return 'shipped';
  return status;
}

function sumByStatus(orders: Order[], status: OrderStatus): number {
  return orders.filter((o) => o.status === status).reduce((sum, o) => sum + o.total, 0);
}

class OrderBook {
  private orders: Order[] = [];

  add(order: Order): void {
    this.orders.push(order);
  }

  count(): number {
    return this.orders.length;
  }

  paidTotal(): number {
    return sumByStatus(this.orders, 'paid');
  }
}

const orders: Order[] = [
  { id: 1, customer: 'Айжан', total: 1200, status: 'paid' },
  { id: 2, customer: 'Бекзат', total: 800, status: 'new' },
  { id: 3, customer: 'Нурлан', total: 500, status: 'paid', comment: 'без лука' },
];
`,
};
