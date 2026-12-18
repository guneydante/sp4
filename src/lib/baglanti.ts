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
  /** Hyzer önerisi: hangi sütun değiştirilirse sonuç iyileşebilir ve en çok hangi yerlerde. */
  oneri?: Oneri;
};

export type Oneri = {
  /** Değiştirilebilecek sütun (kaldıraç) ve sonuç sütunu */
  kaldirac: string;
  sonuc: string;
  /** Kaldıraç artırılmalı mı (1) azaltılmalı mı (-1) */
  yon: 1 | -1;
  /** Sonuçta yüksek mi iyi (1) düşük mü (-1) */
  sonucIyi: 1 | -1;
  /** Sonucu en zayıf ve kaldıracı da zayıf tarafta olan yerler (en kötüden) */
  yerler: string[];
  /** Kaldıraçla birlikte değişen diğer sütunlar: kaldıracı oynatmak için bakılacak yerler. */
  etkenler: { ad: string; r: number }[];
  /** iç kullanım: kaldıracın hangi dosyada, hangi sütunda olduğu */
  kalDosya: "a" | "b";
};

// Düşük olması iyi olan sütunlar (iade, devir, bekleme...).
export const AZ_IYI = /iade|maliyet|gider|devir|devri|devamsızlık|şikâyet|şikayet|hata|kayıp|fire|arıza|bekleme|borç|kaybı/;
// Sonuç gibi görünen sütunlar: işin çıktısı.
const SONUC = /memnuniyet|satış|ciro|gelir|sipariş|iade|şikâyet|şikayet|kâr|puan|dönüş|hasta|misafir|paket|üretim|teslim|çağrı|müşteri adayı|kayıp|kaybı|hata|fire/;
// Yönetimin değiştirebileceği sütunlar: kaynak ve uygulama.
const KALDIRAC = /kıdem|personel sayısı|çalışan|temsilci|bütçe|harcama|eğitim|alan|araç|doktor|hemşire|garson|vardiya|kampanya|devir|devri|devamsızlık|bakım|otomasyon|ziyaret|deneyim|rota|servis süresi/;

function oneriKur(
  aAd: string,
  bAd: string,
  r: number,
  adlar: string[],
  xs: number[],
  ys: number[],
): Oneri | undefined {
  const k = (s: string) => s.toLocaleLowerCase("tr");
  const aSonuc = SONUC.test(k(aAd)) && !KALDIRAC.test(k(aAd));
  const bSonuc = SONUC.test(k(bAd)) && !KALDIRAC.test(k(bAd));
  // Sonuç gibi duran taraf sonuçtur; ikisi de ya da hiçbiri öyleyse kaldıraca benzeyen taraf
  // değiştirilecek olandır; o da belirsizse cümledeki sıra korunur (A arttıkça B).
  let kal: "a" | "b";
  if (bSonuc && !aSonuc) kal = "a";
  else if (aSonuc && !bSonuc) kal = "b";
  else if (!aSonuc && !bSonuc) return undefined; // iyileştirilecek bir sonuç yok
  else kal = "a";
  const kv = kal === "a" ? xs : ys;
  const sv = kal === "a" ? ys : xs;
  const sonucAd = kal === "a" ? bAd : aAd;
  const sonucIyi: 1 | -1 = AZ_IYI.test(k(sonucAd)) ? -1 : 1;
  const yon = (Math.sign(r) * sonucIyi) as 1 | -1;
  // Sonucun en kötü üçte biri, kaldıracın da ortancanın "kötü" tarafında olduğu yerler.
  const sirali = [...sv].sort((x, y) => x - y);
  const esik = sonucIyi === 1 ? sirali[Math.floor(sv.length / 3)] : sirali[Math.ceil((2 * sv.length) / 3) - 1];
  const ks = [...kv].sort((x, y) => x - y);
  const orta = ks[Math.floor(ks.length / 2)];
  const aday = sv
    .map((v, i) => i)
    .filter((i) => (sonucIyi === 1 ? sv[i] <= esik : sv[i] >= esik))
    .filter((i) => (yon === 1 ? kv[i] < orta : kv[i] > orta))
    .sort((i, j) => (sv[i] - sv[j]) * sonucIyi)
    .slice(0, 3)
    .map((i) => adlar[i]);
  if (!aday.length) return undefined;
  return { kaldirac: kal === "a" ? aAd : bAd, sonuc: sonucAd, yon, sonucIyi, yerler: aday, etkenler: [], kalDosya: kal };
}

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
      const adlar: string[] = [];
      for (const [sa, sb] of ciftler) {
        const x = sayiOku(sa[i]);
        const y = sayiOku(sb[j]);
        if (x === null || y === null) continue;
        xs.push(x);
        ys.push(y);
        adlar.push((sa[an.ak] ?? "").trim());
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
        oneri: k.p < 0.05 ? oneriKur(A.kolonlar[i], B.kolonlar[j], k.r, adlar, xs, ys) : undefined,
      });
    }
  sonuc.baglar.sort((x, y) => Math.abs(y.r) - Math.abs(x.r));

  // Her önerinin kaldıracıyla birlikte değişen diğer sütunlar (iki dosyadan da, eşleşen kayıtlarda).
  const tumSutunlar = [
    ...aSayi.map((i) => ({ ad: A.kolonlar[i], deger: (c: [string[], string[]]) => sayiOku(c[0][i]) })),
    ...bSayi.map((j) => ({ ad: B.kolonlar[j], deger: (c: [string[], string[]]) => sayiOku(c[1][j]) })),
  ];
  for (const bag of sonuc.baglar) {
    const o = bag.oneri;
    if (!o) continue;
    const kalS = tumSutunlar.find((t) => t.ad === o.kaldirac);
    if (!kalS) continue;
    const adaylar: { ad: string; r: number }[] = [];
    const gorulenAd = new Set([sade(o.kaldirac), sade(o.sonuc)]);
    for (const t of tumSutunlar) {
      // Başka bir sonuç sütunu etken sayılmaz (ör. iade, sepeti artıran şey değildir).
      if (gorulenAd.has(sade(t.ad)) || SONUC.test(sade(t.ad))) continue;
      const xs: number[] = [];
      const ys: number[] = [];
      for (const c of ciftler) {
        const x = kalS.deger(c);
        const y = t.deger(c);
        if (x === null || y === null) continue;
        xs.push(x);
        ys.push(y);
      }
      if (xs.length < 8) continue;
      const k = pearson(xs, ys);
      if (isFinite(k.r) && k.p < 0.05 && Math.abs(k.r) >= 0.4) {
        adaylar.push({ ad: t.ad, r: k.r });
        gorulenAd.add(sade(t.ad));
      }
    }
    o.etkenler = adaylar.sort((x, y) => Math.abs(y.r) - Math.abs(x.r)).slice(0, 3);
  }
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
