import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import PerdeKaldir from "@/components/Perde";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://sp4.live"),
  title: "SP4 | Personel Verimlilik ve Büyüme Analizi",
  description:
    "Ekibinize bir kişi daha almak satışa ne katar? Excel dosyanızı yükleyin; en verimli şubeyi, geride kalanı ve kişi başı getiriyi hemen görün.",
  openGraph: {
    title: "SP4 | Personel Verimlilik ve Büyüme Analizi",
    description:
      "Ekibinize bir kişi daha almak satışa ne katar? Excel dosyanızı yükleyin, hemen görün.",
    url: "https://sp4.live",
    siteName: "SP4",
    locale: "tr_TR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#1c1c28",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Kaydedilmiş tema tercihini sayfa çizilmeden uygula (beyaz/koyu yanıp sönmesin) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("sp4-tema")==="koyu")document.documentElement.dataset.tema="koyu"}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <PerdeKaldir />
      </body>
    </html>
  );
}
