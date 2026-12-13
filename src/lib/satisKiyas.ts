/*
 * "Satışçılar arasında neredesin?" testi için karşılaştırma verileri.
 * Her rakam herkese açık bir kaynaktan alınmıştır; kaynak sonuç ekranında gösterilir.
 * Kaynağı olmayan rakam eklenmez.
 */

export type Sektor = "yazilim" | "b2b" | "fmcg" | "otomotiv";

export const SEKTORLER: { id: Sektor; ad: string; not?: string }[] = [
  { id: "yazilim", ad: "B2B yazılım ve teknoloji" },
  { id: "b2b", ad: "Diğer B2B (sanayi, hizmet, toptan)" },
  {
    id: "fmcg",
    ad: "FMCG ve perakende",
    not: "Bu sektör için kaynaklı veri henüz yok; genel satış verileriyle karşılaştırılırsın.",
  },
  { id: "otomotiv", ad: "Otomotiv (bayi satışı)" },
];

export type Kaynak = { ad: string; url: string; aciklama: string };

export const KAYNAKLAR = {
  repvue: {
    ad: "RepVue Cloud Sales Index, 2025 3. çeyrek",
    url: "https://repvue.com/cloud-index/2025/Q3",
    aciklama: "249 B2B yazılım şirketi, yaklaşık 50.000 satışçı",
  },
  rain: {
    ad: "RAIN Group Center for Sales Research",
    url: "https://www.rainsalestraining.com/blog/average-sales-win-rates-how-do-you-compare",
    aciklama: "Farklı sektörlerden 472 satışçı ve yönetici",
  },
  ebsta: {
    ad: "Ebsta ve Pavilion, 2025 GTM Benchmarks",
    url: "https://www.ebsta.com/?p=20103",
    aciklama: "ABD ve İngiltere teknoloji şirketleri, 48 milyar $ fırsat",
  },
  nada: {
    ad: "NADA ve Roadster, Dealer Impact Study (2020)",
    url: "https://www.autoremarketing.com/ar/analysis/study-dealers-continue-gain-efficiency-through-digital-retail",
    aciklama: "ABD bayileri, yaklaşık 35 yıllık ortalama",
  },
} satisfies Record<string, Kaynak>;

export type SoruId = "hedef" | "kazanma" | "sure" | "arac";

export type Soru = {
  id: SoruId;
  soru: string;
  aciklama: string;
  birim: string;
  /** Hızlı seçim düğmeleri */
  oneriler: number[];
  min: number;
  max: number;
};

export const SORULAR: Record<SoruId, Soru> = {
  hedef: {
    id: "hedef",
    soru: "Geçen yıl satış hedefinin yüzde kaçını tutturdun?",
    aciklama: "Hedefin 1 milyon, satışın 900 bin ise 90 yaz.",
    birim: "%",
    oneriler: [60, 80, 100, 120],
    min: 0,
    max: 500,
  },
  kazanma: {
    id: "kazanma",
    soru: "Verdiğin 10 tekliften kaçı satışa dönüşüyor?",
    aciklama: "Kabaca tahmin etmen yeterli.",
    birim: "/ 10",
    oneriler: [2, 4, 5, 7],
    min: 0,
    max: 10,
  },
  sure: {
    id: "sure",
    soru: "Yeni bir müşteriyle ilk görüşmeden satışa kadar kaç gün geçiyor?",
    aciklama: "Ortalama bir satışı düşün.",
    birim: "gün",
    oneriler: [30, 60, 90, 180],
    min: 1,
    max: 1000,
  },
  arac: {
    id: "arac",
    soru: "Ayda ortalama kaç araç satıyorsun?",
    aciklama: "Sıfır ve ikinci el toplamı.",
    birim: "araç",
    oneriler: [6, 10, 14, 20],
    min: 0,
    max: 200,
  },
};

export function sorularFor(s: Sektor): SoruId[] {
  if (s === "yazilim") return ["hedef", "kazanma", "sure"];
  if (s === "otomotiv") return ["arac", "kazanma"];
  return ["hedef", "kazanma"];
}

export type Sonuc = {
  id: SoruId;
  baslik: string;
  sen: number;
  senYazi: string;
  ortalama: number;
  ortalamaYazi: string;
  /** Varsa en iyilerin seviyesi */
  enIyi?: { deger: number; yazi: string };
  /** Grafikte eksenin üst sınırı */
  ust: number;
  /** Düşük değer daha iyiyse true (satış süresi) */
  azIyi?: boolean;
  ustunde: boolean;
  cumle: string;
  kaynak: Kaynak;
  not?: string;
};

export function degerlendir(
  sektor: Sektor,
  cevap: Partial<Record<SoruId, number>>,
): Sonuc[] {
  const s: Sonuc[] = [];
  const genelNot =
    sektor === "yazilim"
      ? undefined
      : "Kaynak B2B yazılım satışçıları; sektörün için yaklaşık bir karşılaştırma.";

  if (cevap.hedef !== undefined) {
    const v = cevap.hedef;
    s.push({
      id: "hedef",
      baslik: "Hedefi tutturma",
      sen: v,
      senYazi: `%${v}`,
      ortalama: 100,
      ortalamaYazi: "Hedef (%100)",
      ust: Math.max(150, v * 1.1),
      ustunde: v >= 100,
      cumle:
        v >= 100
          ? "Hedefini tutturdun. Satışçıların sadece %43'ü bunu başarabiliyor."
          : "Hedefin altında kaldın, ama yalnız değilsin: satışçıların %57'si hedefini tutturamıyor.",
      kaynak: KAYNAKLAR.repvue,
      not: genelNot,
    });
  }
  if (cevap.kazanma !== undefined) {
    const v = cevap.kazanma * 10;
    s.push({
      id: "kazanma",
      baslik: "Teklifi satışa çevirme",
      sen: v,
      senYazi: `%${v}`,
      ortalama: 47,
      ortalamaYazi: "Ortalama %47",
      enIyi: { deger: 75, yazi: "En iyi %7: yaklaşık %75" },
      ust: 100,
      ustunde: v >= 47,
      cumle:
        v >= 75
          ? "Satışçıların en iyi %7'lik dilimiyle aynı seviyedesin."
          : v >= 47
            ? "Ortalamanın üstündesin. En iyi %7'lik dilim 10 teklifin yaklaşık 7-8'ini kazanıyor."
            : "Ortalamanın altındasın. Ortalama satışçı 10 teklifin yaklaşık 5'ini kazanıyor.",
      kaynak: KAYNAKLAR.rain,
    });
  }
  if (cevap.sure !== undefined) {
    const v = cevap.sure;
    s.push({
      id: "sure",
      baslik: "Satış süresi (yeni müşteri)",
      sen: v,
      senYazi: `${v} gün`,
      ortalama: 91,
      ortalamaYazi: "Ortalama 91 gün",
      ust: Math.max(180, v * 1.1),
      azIyi: true,
      ustunde: v <= 91,
      cumle:
        v <= 91
          ? `Satışlarını ortalamadan ${91 - v} gün daha hızlı kapatıyorsun.`
          : `Satışların ortalamadan ${v - 91} gün daha uzun sürüyor.`,
      kaynak: KAYNAKLAR.ebsta,
    });
  }
  if (cevap.arac !== undefined) {
    const v = cevap.arac;
    s.push({
      id: "arac",
      baslik: "Aylık araç satışı",
      sen: v,
      senYazi: `${v} araç`,
      ortalama: 10,
      ortalamaYazi: "Ortalama 10 araç",
      ust: Math.max(25, v * 1.1),
      ustunde: v >= 10,
      cumle:
        v >= 10
          ? `Bir satışçının aylık ortalamasının ${v - 10 > 0 ? `${v - 10} araç üstündesin` : "tam üstündesin"}.`
          : `Bir satışçının aylık ortalamasının ${10 - v} araç altındasın.`,
      kaynak: KAYNAKLAR.nada,
      not: "Kaynak ABD bayileri; Türkiye için yaklaşık bir karşılaştırma.",
    });
  }
  return s;
}

export function baslikCumlesi(sonuclar: Sonuc[]): string {
  const n = sonuclar.length;
  const m = sonuclar.filter((s) => s.ustunde).length;
  if (m === n) return `${n} ölçünün hepsinde ortalamanın üstündesin`;
  if (m === 0) return `${n} ölçünün hiçbirinde henüz ortalamaya ulaşmadın`;
  return `${n} ölçüden ${m} tanesinde ortalamanın üstündesin`;
}
