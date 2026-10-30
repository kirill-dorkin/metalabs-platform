// Эталонные решения практики блока 3. Видны только учителю и используются в автотестах.
export const SOLUTIONS = {
  'p1-cart': `const cart = [
  { id: 1, title: 'Чай', price: 50, qty: 2 },
  { id: 2, title: 'Торт', price: 200, qty: 1 },
];

function addItem(cart, product) {
  const found = cart.find((item) => item.id === product.id);
  if (found) return cart.map((item) => (item.id === product.id ? { ...item, qty: item.qty + 1 } : item));
  return [...cart, { ...product, qty: 1 }];
}

function removeItem(cart, id) {
  return cart.filter((item) => item.id !== id);
}

function changeQty(cart, id, delta) {
  return cart
    .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
    .filter((item) => item.qty >= 1);
}

function cartTotal(cart) {
  return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}
`,

  'p2-reducer': `const initialState = { items: [], promo: null };

function cartReducer(state = initialState, action) {
  switch (action.type) {
    case 'cart/added': {
      const p = action.payload;
      const found = state.items.find((i) => i.id === p.id);
      const items = found
        ? state.items.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i))
        : [...state.items, { ...p, qty: 1 }];
      return { ...state, items };
    }
    case 'cart/removed':
      return { ...state, items: state.items.filter((i) => i.id !== action.payload) };
    case 'cart/cleared':
      return { ...state, items: [], promo: null };
    case 'cart/promoSet':
      return { ...state, promo: action.payload };
    default:
      return state;
  }
}
`,

  'p3-selectors': `const products = [
  { id: 1, title: 'Зелёный чай', category: 'drinks', price: 60, inStock: true },
  { id: 2, title: 'Кофе', category: 'drinks', price: 120, inStock: false },
  { id: 3, title: 'Медовик', category: 'desserts', price: 250, inStock: true },
  { id: 4, title: 'Чизкейк', category: 'desserts', price: 300, inStock: true },
];

function selectVisible(products, { query, category, onlyInStock }) {
  const q = query.trim().toLowerCase();
  return products
    .filter((p) => p.title.toLowerCase().includes(q))
    .filter((p) => category === 'all' || p.category === category)
    .filter((p) => !onlyInStock || p.inStock);
}

function selectStats(list) {
  const total = list.reduce((sum, p) => sum + p.price, 0);
  return { count: list.length, total, avg: list.length ? Math.round(total / list.length) : 0 };
}

function sortBy(list, field) {
  return [...list].sort((a, b) => (a[field] > b[field] ? 1 : a[field] < b[field] ? -1 : 0));
}
`,

  'p4-list-fix': `import { useState } from 'react';

export default function ProductList({ products }) {
  const [cart, setCart] = useState([]);

  function add(product) {
    setCart((prev) => [...prev, product]);
  }

  return (
    <>
      <ul>
        {products.map((p) => (
          <li key={p.id}>
            {p.title} — {p.price} сом
            <button onClick={() => add(p)}>В корзину</button>
          </li>
        ))}
      </ul>
      <p>В корзине: {cart.length}</p>
    </>
  );
}
`,

  'p5-effect-fix': `import { useEffect, useState } from 'react';

export default function ProductPage({ id }) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const r = await fetch(\`/api/products/\${id}\`);
        if (!r.ok) throw new Error('Товар не найден');
        setProduct(await r.json());
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <p>Загрузка…</p>;
  if (error) return <p>{error}</p>;
  if (!product) return null;

  return (
    <article>
      <h1>{product.title}</h1>
      <p>{product.price} сом</p>
    </article>
  );
}
`,

  'p6-form-fix': `import { useState } from 'react';

export default function AddProduct({ onAdd }) {
  const [form, setForm] = useState({ title: '', price: '' });

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    onAdd({ ...form, price: Number(form.price) });
    setForm({ title: '', price: '' });
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="title" value={form.title} onChange={handleChange} />
      <input name="price" type="number" value={form.price} onChange={handleChange} />
      <button>Добавить</button>
    </form>
  );
}
`,
};
