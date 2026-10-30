import type { Product } from "../types";
import PriceTag from "./PriceTag";
import Rating from "./Rating";
import Badge from "./Badge";
import styles from "./ProductCard.module.css";

type ProductCardProps = {
  product: Product;
  onAdd: (product: Product) => void;
};

export default function ProductCard({ product, onAdd }: ProductCardProps) {
  return (
    <article className={styles.card}>
      <h3>{product.title}</h3>
      <PriceTag price={product.price} oldPrice={product.oldPrice} />
      <Rating value={product.rating} />
      {!product.inStock && <Badge>Нет в наличии</Badge>}
      <button disabled={!product.inStock} onClick={() => onAdd(product)}>
        В корзину
      </button>
    </article>
  );
}
