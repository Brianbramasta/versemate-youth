import type { Metadata } from "next";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next"

export const metadata: Metadata = {
  title: "VerseMate Youth — Pencari Ayat Sehari-hari",
  description: "Ceritakan pergumulanmu dan temukan ayat Alkitab yang menguatkan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full">{children} <Analytics /></body>
      
    </html>
  );
}
