type SummaryProps = {
  count: number;
  unit?: string;
};

export default function Summary({ count, unit = "шт." }: SummaryProps) {
  return (
    <footer>
      В наличии: {count} {unit}
    </footer>
  );
}
