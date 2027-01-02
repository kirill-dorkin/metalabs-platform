import type { ReactNode } from "react";
import Link from "next/link";
import { cats } from "../data";

export default function CatsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="cats">
      <nav>
        {cats.map((cat) => (
          <Link key={cat.name} href={`/cats/${cat.name}`}>{cat.title}</Link>
        ))}
      </nav>
      <section>{children}</section>
    </div>
  );
}
