import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "Аэропорт Манас" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <header>
          <Link href="/">Вылеты</Link>
          <Link href="/baggage">Багаж</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
