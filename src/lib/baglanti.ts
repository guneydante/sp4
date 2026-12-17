import { pearson } from "./istatistik";
import { sayiOku, sayisalMi, type Tablo } from "./veri";

/*
 * Yüklenen dosyaların birbirleriyle bağı. İki dosya, aynı kayıtları gösteren
 * bir metin sütunu (ör. Şube) üzerinden eşleştirilir; eşleşen kayıtlarda bir
 * dosyadaki sayılarla öbür dosyadaki sayıların birlikte değişip değişmediğine
 * bakılır. Birliktelik kanıt değildir; ekranda da böyle söylenir.
 */

export type Dosya = { tablo: Tablo; kaynak: string };

export type CaprazBag = {
  aKolon: string;
  bKolon: string;
  r: number;
  p: number;
  n: number;
};

export type DosyaBagi = {
  a: number;
  b: number;
  /** İki dosyada aynı adla geçen sütunlar */
  ortakSutunlar: string[];
  /** Kayıtları eşleştiren sütunlar (a'daki ad, b'deki ad) */
  anahtar: { a: string; b: string } | null;
  eslesen: number;
  aToplam: number;
  bToplam: number;
  baglar: CaprazBag[];
};

const sade = (s: string) => s.trim().toLocaleLowerCase("tr");

function metinKolonlari(t: Tablo) {
  return t.kolonlar.map((_, i) => i).filter((i) => !sayisalMi(t, i));
}

/** İki dosyada değerleri en çok örtüşen metin sütunu çifti. */
function anahtarBul(a: Tablo, b: Tablo) {
  let en: { ak: number; bk: number; oran: number } | null = null;
  for (const ak of metinKolonlari(a)) {
    const aDeger = new Set(a.satirlar.map((s) => sade(s[ak] ?? "")).filter(Boolean));
    // Her satırda farklı değil de az sayıda tekrar eden sütun (ör. bölge) anahtar olamaz
    if (aDeger.size < Math.max(3, a.satirlar.length * 0.6)) continue;
    for (const bk of metinKolonlari(b)) {
      const bDeger = new Set(b.satirlar.map((s) => sade(s[bk] ?? "")).filter(Boolean));
      if (bDeger.size < Math.max(3, b.satirlar.length * 0.6)) continue;
      let ortak = 0;
      for (const v of aDeger) if (bDeger.has(v)) ortak++;
      const oran = ortak / Math.min(aDeger.size, bDeger.size);
      const ayniAd = sade(a.kolonlar[ak]) === sade(b.kolonlar[bk]) ? 0.01 : 0;
      if (oran >= 0.3 && (!en || oran + ayniAd > en.oran)) en = { ak, bk, oran: oran + ayniAd };
    }
  }
  return en;
}

export function dosyaBagi(dosyalar: Dosya[], a: number, b: number): DosyaBagi {
  const A = dosyalar[a].tablo;
  const B = dosyalar[b].tablo;
  const bAdlar = new Set(B.kolonlar.map(sade));
  const ortakSutunlar = A.kolonlar.filter((k) => bAdlar.has(sade(k)));
  const sonuc: DosyaBagi = {
    a,
    b,
    ortakSutunlar,
    anahtar: null,
    eslesen: 0,
    aToplam: A.satirlar.length,
    bToplam: B.satirlar.length,
    baglar: [],
  };
  const an = anahtarBul(A, B);
  if (!an) return sonuc;
  sonuc.anahtar = { a: A.kolonlar[an.ak], b: B.kolonlar[an.bk] };

  // b'deki her anahtarın ilk satırı
  const bSatir = new Map<string, string[]>();
  for (const s of B.satirlar) {
    const k = sade(s[an.bk] ?? "");
    if (k && !bSatir.has(k)) bSatir.set(k, s);
  }
  const ciftler: [string[], string[]][] = [];
  const gorulen = new Set<string>();
  for (const s of A.satirlar) {
    const k = sade(s[an.ak] ?? "");
    if (!k || gorulen.has(k)) continue;
    const e = bSatir.get(k);
    if (e) {
      ciftler.push([s, e]);
      gorulen.add(k);
    }
  }
  sonuc.eslesen = ciftler.length;
  if (ciftler.length < 5) return sonuc;

  const aSayi = A.kolonlar.map((_, i) => i).filter((i) => sayisalMi(A, i));
  const bSayi = B.kolonlar.map((_, i) => i).filter((i) => sayisalMi(B, i));
  for (const i of aSayi)
    for (const j of bSayi) {
      const xs: number[] = [];
      const ys: number[] = [];
      for (const [sa, sb] of ciftler) {
        const x = sayiOku(sa[i]);
        const y = sayiOku(sb[j]);
        if (x === null || y === null) continue;
        xs.push(x);
        ys.push(y);
      }
      if (xs.length < 5) continue;
      // Aynı sütun iki dosyada da varsa ve değerler aynıysa bağ sayılmaz
      if (xs.every((v, k) => v === ys[k])) continue;
      const k = pearson(xs, ys);
      if (!isFinite(k.r)) continue;
      sonuc.baglar.push({
        aKolon: A.kolonlar[i],
        bKolon: B.kolonlar[j],
        r: k.r,
        p: k.p,
        n: xs.length,
      });
    }
  sonuc.baglar.sort((x, y) => Math.abs(y.r) - Math.abs(x.r));
  return sonuc;
}

/** Tüm dosya çiftleri. */
export function dosyaBaglari(dosyalar: Dosya[]): DosyaBagi[] {
  const liste: DosyaBagi[] = [];
  for (let a = 0; a < dosyalar.length; a++)
    for (let b = a + 1; b < dosyalar.length; b++)
      liste.push(dosyaBagi(dosyalar, a, b));
  return liste;
}
