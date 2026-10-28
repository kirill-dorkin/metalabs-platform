type FooterProps = { year?: number };

export default function Footer({ year = 2026 }: FooterProps) {
  return <footer>© {year} Кофейня</footer>;
}
