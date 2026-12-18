"use client";

import Baloncuk from "./Baloncuk";

/*
 * Hyzer: SP4'ün analisti (2026-12-18, kullanıcı kararı: "ana ürünümüz").
 * Sitedeki yorumların hepsini (öne çıkanlar, gelecek tahmini, dosyalar arası bağlar,
 * bulgular, indirilen sunum) Hyzer yazar. İşareti bir göz: logodaki mavi noktayla aynı renkte bebek.
 */
export const HYZER_ACIKLAMA =
  "Hyzer, SP4'ün analisti. Tablonuzu okur, sonucu çok basit ve açık dille yazar. Tek sayı yerine aralık verir, her bulgunun ne kadar sağlam olduğunu söyler ve verinizde olmayan bir sebebi uydurmaz.";

export function HyzerGoz({ boyut = 16, className = "" }: { boyut?: number; className?: string }) {
  return (
    <svg
      width={boyut}
      height={boyut}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={className}
    >
      <path
        d="M2 12C4.6 7.4 8 5 12 5s7.4 2.4 10 7c-2.6 4.6-6 7-10 7s-7.4-2.4-10-7Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3.6" fill="#3e6ae1" />
      <circle cx="13.3" cy="10.7" r="1" fill="#ffffff" />
    </svg>
  );
}

/** Bölüm başlıklarının yanında duran küçük imza: "Hyzer yazdı". Üzerine gelince Hyzer'i anlatır. */
export default function HyzerImza({
  metin = "yazdı",
  className = "",
}: {
  metin?: string;
  className?: string;
}) {
  return (
    <Baloncuk icerik={HYZER_ACIKLAMA}>
      <span
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/[0.06] px-2.5 py-1 text-[12px] leading-none text-metin-2 ${className}`}
      >
        <HyzerGoz boyut={15} className="text-metin" />
        <span className="font-semibold text-metin">Hyzer</span>
        {metin}
      </span>
    </Baloncuk>
  );
}
