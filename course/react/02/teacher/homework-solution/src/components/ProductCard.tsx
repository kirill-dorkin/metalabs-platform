import { Product } from "../products";
import PriceTag from "./PriceTag";
import Notice from "./Notice";
import Rating from "./Rating";
import styles from "./ProductCard.module.css";

type ProductCardProps = {
  product: Product;
  onAdd: (product: Product) => void;
};

export default function ProductCard({ product, onAdd }: ProductCardProps) {
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>{product.title}</h3>
      <PriceTag price={product.price} oldPrice={product.oldPrice} />
      {!product.inStock && <Notice title="Нет в наличии">Ждём в пятницу</Notice>}
      <button disabled={!product.inStock} onClick={() => onAdd(product)}>
        В корзину
      </button>
      {/* БОНУС: рейтинг */}
      <Rating value={product.rating} />
    </article>
  );
}
