import type { Metadata } from "next";
import Link from "next/link";
import { tours } from "../data";

export const metadata: Metadata = { title: "Маршруты" };

export default function Tours() {
  return (
    <>
      <h1>Маршруты</h1>
      <ul className="tours">
        {tours.map((tour) => (
          <li key={tour.id}>
            <Link href={`/tours/${tour.id}`}>{tour.title}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
