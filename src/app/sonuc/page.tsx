import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SonucEkrani } from "@/components/IsTesti";
import SP4Logo from "@/components/SP4Logo";
import TemaDugmesi from "@/components/TemaDugmesi";
import KvkkMetni from "@/components/KvkkMetni";
import { paylasilanSonuc } from "@/lib/paylasim";
import { tipBul } from "@/lib/isTesti";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const q = await searchParams;
  const s = paylasilanSonuc(q.p, q.a);
  if (!s) return { title: "SP4 | İşinde ne kadar iyisin?" };
  const tip = tipBul(s.profil);
  const p = Array.isArray(q.p) ? q.p[0] : q.p;
  const a = Array.isArray(q.a) ? q.a[0] : q.a;
  const gorsel = `/sonuc/og?p=${encodeURIComponent(p ?? "")}${
    a ? `&a=${encodeURIComponent(a)}` : ""
  }`;
  const baslik = `Profilim: ${tip.ad} | İşinde ne kadar iyisin?`;
  const aciklama = `${s.alanAdi}. ${tip.aciklama} Sen hangi profilsin? 17 soru, 3 dakika.`;
  return {
    title: `SP4 | ${baslik}`,
    description: aciklama,
    openGraph: {
      title: baslik,
      description: aciklama,
      siteName: "SP4",
      locale: "tr_TR",
      type: "website",
      images: [{ url: gorsel, width: 1200, height: 627, alt: baslik }],
    },
    twitter: {
      card: "summary_large_image",
      title: baslik,
      description: aciklama,
      images: [gorsel],
    },
  };
}

async function SonucIcerik({ searchParams }: Props) {
  const q = await searchParams;
  const s = paylasilanSonuc(q.p, q.a);
  if (!s) redirect("/test");
  return (
    <SonucEkrani profil={s.profil} alan={s.alan} alanAdi={s.alanAdi} paylasim />
  );
}

export default function SonucSayfasi({ searchParams }: Props) {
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
        <div className="mx-auto mb-7 max-w-5xl">
          <h1 className="text-[32px] font-bold leading-tight tracking-[-0.02em] sm:text-[40px]">
            İşinde ne kadar iyisin?
          </h1>
          <p className="mt-2 text-[17px] leading-snug text-metin-2">
            Birinin sonucuna bakıyorsun. Kendi profilini görmek için testi çöz.
          </p>
        </div>
        <div className="mx-auto max-w-5xl">
          <Suspense fallback={null}>
            <SonucIcerik searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
