import type { Metadata } from "next";
import UstCubuk from "@/components/UstCubuk";
import Bant from "@/components/Bant";
import IsTesti from "@/components/IsTesti";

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
      <UstCubuk vitrinUstunde />
      <Bant
        ust="3 dakikalık test"
        baslik="İşinde ne kadar iyisin?"
        aciklama="17 kısa soru, yaklaşık 3 dakika. Sonunda çalışma profilini, güçlü yanlarını ve dünyadaki yerini göreceksin."
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
        <IsTesti />
      </main>
    </>
  );
}
