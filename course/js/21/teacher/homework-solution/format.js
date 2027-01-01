export default function formatPrice(price) {
  if (price === 0) {
    return "бесплатно";
  }
  return price + " сом";
}
