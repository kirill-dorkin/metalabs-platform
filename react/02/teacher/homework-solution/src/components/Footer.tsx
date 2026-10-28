type FooterProps = { year?: number; shop?: string };

export default function Footer({ year = 2026, shop = "Магазин" }: FooterProps) {
  return (
    <footer>
      © {year} {shop}
    </footer>
  );
}
