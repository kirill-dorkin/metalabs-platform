export default function Rating({ value }: { value: number }) {
  return <span className="rating">★ {value}</span>;
}
