// React #2 · Домашнее задание · Карточки товаров: решение
import ProductCard from "./components/ProductCard";
import Summary from "./components/Summary";
import { products, Product } from "./products";

export default function App() {
  const handleAdd = (product: Product) =>
    console.log("В корзину: " + product.title + " (" + product.price + ")");

  return (
    <main>
      <h1>Магазин</h1>
      <ProductCard product={products[0]} onAdd={handleAdd} />
      <ProductCard product={products[1]} onAdd={handleAdd} />
      <ProductCard product={products[2]} onAdd={handleAdd} />
      <Summary count={products.filter((p) => p.inStock).length} />
    </main>
  );
}

// ОТВЕТЫ
// 1) Компонент это функция, props её параметры: с типами, обязательные и со значениями по умолчанию.
// 2) children позволяет передать любую разметку (несколько элементов, другие компоненты), а не только строку.
// 3) Родитель передаёт функцию в props (onAdd), ребёнок вызывает её при событии.
