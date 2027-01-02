import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Приют «Лапа»</h1>
      <Link href="/cats">Посмотреть котов</Link>
    </main>
  );
}
