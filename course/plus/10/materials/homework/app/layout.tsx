import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "Прокат самокатов" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <header>
          <Link href="/">Самокаты</Link>
          <Link href="/tariff">Цены</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
