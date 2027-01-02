import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "Музей мемов" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        // ▸ 3
        <header>
          <Link href="/">Музей мемов</Link>
          <Link href="/rules">Правила</Link>
        </header>
        // ◂
        <main>{children}</main>
      </body>
    </html>
  );
}
