import type { Metadata } from "next";
import Link from "next/link";
import IsTesti from "@/components/IsTesti";
import SP4Logo from "@/components/SP4Logo";
import TemaDugmesi from "@/components/TemaDugmesi";
import KvkkMetni from "@/components/KvkkMetni";

export const metadata: Metadata = {
  title: "SP4 | İşinde ne kadar iyisin?",
  description:
    "17 kısa soru. Çalışma profilini, güçlü yanlarını ve gelişim alanlarını gör, kendini dünyadaki meslektaşlarınla karşılaştır.",
  openGraph: {
    title: "İşinde ne kadar iyisin?",
    description:
      "17 kısa soru. Çalışma profilini gör, kendini dünyadaki meslektaşlarınla karşılaştır.",
    url: "https://sp4.live/test",
    siteName: "SP4",
    locale: "tr_TR",
    type: "website",
  },
};

export default function TestSayfasi() {
  return (
    <>
      <nav className="sticky top-0 z-20 border-b border-ayrac/70 bg-[var(--yuzey-ust)] backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2"
            aria-label="Ana sayfa"
          >
            <SP4Logo yukseklik={28} />
          </Link>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <KvkkMetni />
            <TemaDugmesi />
          </div>
        </div>
      </nav>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-8 sm:px-6 sm:pt-12">
        <div className="mx-auto mb-7 max-w-2xl">
          <h1 className="text-[32px] font-bold leading-tight tracking-[-0.02em] sm:text-[40px]">
            İşinde ne kadar iyisin?
          </h1>
          <p className="mt-2 text-[17px] leading-snug text-metin-2">
            17 kısa soru, yaklaşık 3 dakika. Sonunda çalışma profilini, güçlü
            yanlarını ve dünyadaki yerini göreceksin.
          </p>
        </div>
        <IsTesti />
      </main>
    </>
  );
}
