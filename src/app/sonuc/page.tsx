import type { Metadata } from "next";
import UstCubuk from "@/components/UstCubuk";
import Bant from "@/components/Bant";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SonucEkrani } from "@/components/IsTesti";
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
  const aciklama = `${s.alanAdi}. ${tip.aciklama} Sen hangi profilsin? Güçlü yanlarını ve dünyadaki yerini gör.`;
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
      <UstCubuk vitrinUstunde />
      <Bant
        ust="Paylaşılan sonuç"
        baslik="İşinde ne kadar iyisin?"
        aciklama="Birinin sonucuna bakıyorsun. Kendi profilini görmek için testi çöz."
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
        <div className="mx-auto max-w-5xl">
          <Suspense fallback={null}>
            <SonucIcerik searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
