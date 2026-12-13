import type { Metadata, Viewport } from "next";
import "./globals.css";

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
  themeColor: "#f7f7f8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Kaydedilmiş tema tercihini sayfa çizilmeden uygula (beyaz/koyu yanıp sönmesin) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("sp4-tema")==="koyu")document.documentElement.dataset.tema="koyu"}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
