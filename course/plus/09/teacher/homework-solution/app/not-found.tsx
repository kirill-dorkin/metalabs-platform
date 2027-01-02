import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Такой пиццы ещё не придумали</h1>
      <Link href="/menu">Открыть меню</Link>
    </>
  );
}
