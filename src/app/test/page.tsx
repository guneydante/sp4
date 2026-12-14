import type { Metadata } from "next";
import UstCubuk from "@/components/UstCubuk";
import Bant from "@/components/Bant";
import IsTesti from "@/components/IsTesti";

export const metadata: Metadata = {
  title: "SP4 | İşinde ne kadar iyisin?",
  description:
    "Durumlar, iş bilgisi ve geçmiş işlerinle çalışan karneni çıkar. 12 profilden hangisi olduğunu, güçlü yanlarını ve dünyadaki yerini gör.",
  openGraph: {
    title: "İşinde ne kadar iyisin?",
    description:
      "Çalışan karneni çıkar. Güçlü yanlarını ve dünyadaki yerini gör.",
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
        ust="Çalışan karnesi"
        baslik="İşinde ne kadar iyisin?"
        aciklama="Durumlar, iş bilgisi, alanına özel sorular ve bugüne kadar yaptığın işler. Güçlü yanlarını ve dünyadaki yerini gör."
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
        <IsTesti />
      </main>
    </>
  );
}
