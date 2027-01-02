import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Такой тропы нет</h1>
      <Link href="/tours">Все маршруты</Link>
    </>
  );
}
