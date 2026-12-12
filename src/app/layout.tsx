import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SP4 · Saçılım Grafiği Analizi",
  description:
    "Verinizi yükleyin ya da girin; iki gösterge arasındaki ilişkiyi, gidişatı, olağandışı kayıtları ve verimliliği tarayıcınızda anında görün.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
