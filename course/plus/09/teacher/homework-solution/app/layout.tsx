import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "Пиццерия «Дом»" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <header>
          <Link href="/">Главная</Link>
          <Link href="/menu">Меню</Link>
          <Link href="/contacts">Контакты</Link>
        </header>
        <main>{children}</main>
        <footer>Бишкек, с 10 до 23</footer>
      </body>
    </html>
  );
}
