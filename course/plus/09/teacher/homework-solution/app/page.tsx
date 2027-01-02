import Link from "next/link";

export default function Home() {
  return (
    <>
      <h1>Пицца как дома</h1>
      <Link href="/menu">Смотреть меню</Link>
    </>
  );
}
