import ProductCard from "./components/ProductCard";
import Summary from "./components/Summary";
import { products, Product } from "./products";

export default function App() {
  const handleAdd = (product: Product) =>
    console.log("В корзину: " + product.title + " (" + product.price + ")");

  return (
    <main>
      <h1>Магазин</h1>
      <ProductCard product={products[0]} />
      <Summary count={0} />
    </main>
  );
}
