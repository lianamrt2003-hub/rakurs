import type { Metadata } from "next";
import { Onest } from "next/font/google";
import { AuthProvider } from "@/lib/auth";
import "./globals.css";

// Шрифт Onest из UI-кита. next/font встроен в Next.js — новый пакет не нужен.
const onest = Onest({ subsets: ["latin", "cyrillic"], variable: "--font-onest" });

export const metadata: Metadata = {
  title: "Ракурс",
  description: "Бронь мест на концерт с видом на сцену",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" className={onest.variable}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
