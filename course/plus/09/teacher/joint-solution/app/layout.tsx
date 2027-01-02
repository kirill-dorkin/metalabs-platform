import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "Турклуб «Ала-Тоо»" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <header>
          <Link href="/">Главная</Link>
          <Link href="/tours">Маршруты</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
