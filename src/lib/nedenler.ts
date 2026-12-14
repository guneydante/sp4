/*
 * "Neden beklenenin üstünde / altında?" açıklamaları.
 * Yalnızca yüklenen verideki sütunlardan hesaplanır; veride olmayan bir sebep yazılmaz.
 *
 * Yöntem:
 * 1) Ana sonuç (Y) ana girdiye (X) düz çizgiyle oturtulur; her kaydın beklenenden farkı bulunur.
 * 2) Diğer sayı sütunlarının her biri bu farkla tek tek karşılaştırılır (basit regresyon).
 *    Bağı olanlar (p < 0,2) aday olur, en fazla birkaç tanesi birlikte farka oturtulur.
 * 3) Her kayıt için her sütunun payı = katsayı x (kaydın değeri - ortalama).
 *    Paylar ve açıklanamayan kalan toplanınca kaydın farkını verir.
 * Bunlar verideki birlikteliklerdir; tek başına sebep olduklarını kanıtlamaz.
 */
import { ekk, ortalama, pearson, regresyon, stdSapma, tIkiKuyrukP } from "./istatistik";
import { sayiOku, type Tablo } from "./veri";

export type Satir = {
  x: number;
  y: number;
  etiket: string;
  grup: string;
  sira: number;
};

export type Etken = {
  kolon: number;
  ad: string;
  birim: string;
  /** Kayıt başına değer (veri dizisiyle aynı sırada), boşsa null. */
  degerler: (number | null)[];
  /** Basit bağ: fark = a + b * değer */
  b: number;
  r: number;
  p: number;
  /** Birlikte oturtulan modeldeki katsayı (seçilmediyse 0). */
  bOrtak: number;
  secildi: boolean;
  ortalama: number;
  sapma: number;
};

export type Neden = {
  etken: Etken;
  deger: number;
  digerOrt: number;
  siraYazi: string;
  katki: number;
  lehine: boolean;
  guclu: boolean;
};

export type SatirAciklama = {
  i: number;
  etiket: string;
  grup: string;
  x: number;
  y: number;
  beklenen: number;
  fark: number;
  oran: number;
  nedenler: Neden[];
  /** Verideki sütunların açıklamadığı kısım. */
  kalan: number;
  grupNotu: string | null;
};

export type BirimBilgi = { carpan: number; ek: string };

export function birimCoz(birim: string): BirimBilgi {
  const m = birim.match(/^(bin|milyon|milyar)\s*(.*)$/i);
  if (!m) return { carpan: 1, ek: birim };
  const c =
    m[1].toLocaleLowerCase("tr") === "bin"
      ? 1e3
      : m[1].toLocaleLowerCase("tr") === "milyon"
        ? 1e6
        : 1e9;
  return { carpan: c, ek: m[2].trim() };
}

export function yaz(v: number, basamak = 1): string {
  if (!isFinite(v)) return "-";
  return v.toLocaleString("tr-TR", { maximumFractionDigits: basamak });
}

/** Birimli değer: "bin ₺" ise tam tutara çevrilir (600 -> 600.000 ₺), "%" önde yazılır. */
export function degerYaz(v: number, birim: string, basamak?: number): string {
  if (birim === "%") return `%${yaz(v, basamak ?? 1)}`;
  const { carpan, ek } = birimCoz(birim);
  const tam = v * carpan;
  const b = basamak ?? (carpan > 1 || Math.abs(tam) >= 1000 ? 0 : 1);
  // Tam tutara çevrilen değerler 100'e yuvarlanır ki "9.878" gibi sahte kesinlik görünmesin.
  const yuvarla = carpan > 1 && Math.abs(tam) >= 1000 ? Math.round(tam / 100) * 100 : tam;
  return ek ? `${yaz(yuvarla, b)} ${ek}` : yaz(yuvarla, b);
}

/** İşaretli tutar: +176.500 ₺ */
export function farkYaz(v: number, birim: string): string {
  return `${v >= 0 ? "+" : "-"}${degerYaz(Math.abs(v), birim)}`;
}

export function birimAl(ad: string): string {
  const m = ad.match(/\(([^)]+)\)\s*$/);
  return m ? m[1].trim() : "";
}

export function adSadele(ad: string): string {
  return ad.replace(/\s*\([^)]*\)\s*$/, "").trim() || ad;
}

export function kucuk(s: string): string {
  return s.toLocaleLowerCase("tr");
}

/** Türkçe çoğul: şube -> şubeler, mağaza -> mağazalar. */
/** Bulunma eki: bölge -> bölgedeki, şehir -> şehirdeki, ülke -> ülkedeki. */
export function bulunma(s: string): string {
  const k = s.toLocaleLowerCase("tr");
  const unluler = k.match(/[aeıioöuü]/g);
  const son = unluler?.[unluler.length - 1] ?? "e";
  const sert = /[çfhkpsşt]$/.test(k) ? "t" : "d";
  return s + sert + ("aıou".includes(son) ? "aki" : "eki");
}

export function cogul(s: string): string {
  const unluler = s.toLocaleLowerCase("tr").match(/[aeıioöuü]/g);
  const son = unluler?.[unluler.length - 1] ?? "e";
  return s + ("aıou".includes(son) ? "lar" : "ler");
}

/** Okunaklı adım: 18,3 -> 20, 0,74 -> 0,5 */
export function guzelAdim(v: number): number {
  if (!(v > 0)) return 1;
  const us = 10 ** Math.floor(Math.log10(v));
  const k = v / us;
  return (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * us;
}

const ADAY_P = 0.2;
const GUCLU_P = 0.05;

export type NedenAnalizi = {
  satirlar: Satir[];
  beklenen: number[];
  fark: number[];
  /** Farkların tipik büyüklüğü (artık standart sapması). */
  tipik: number;
  /** Ana iki sütun arasındaki bağ zayıf mı (eğim p >= 0,05)? */
  bagZayif: boolean;
  etkenler: Etken[];
  /** Düz çizgi: verilen X için beklenen Y. */
  egri: (x: number) => number;
  aciklama: (i: number) => SatirAciklama;
  /** Beklenenden en çok ayrışan kayıtlar, büyükten küçüğe. */
  sirali: number[];
};

export function nedenAnalizi(
  tablo: Tablo,
  satirlar: Satir[],
  xK: number,
  yK: number,
  sayisalKolonlar: number[],
  kayitAdi = "kayıt",
  grupAdi = "yer",
): NedenAnalizi | null {
  const n = satirlar.length;
  if (n < 5) return null;
  const reg = regresyon(
    satirlar.map((s) => s.x),
    satirlar.map((s) => s.y),
    "dogrusal",
  );
  if (reg.hata || reg.kullanilanIndeksler.length !== n) return null;
  const beklenen = reg.tahminler;
  const fark = reg.artiklar;
  const tipik = Math.sqrt(fark.reduce((t, a) => t + a * a, 0) / Math.max(1, n - 2));

  // 1) Aday sütunlar ve tek tek bağları
  const etkenler: Etken[] = [];
  for (const k of sayisalKolonlar) {
    if (k === xK || k === yK) continue;
    const degerler = satirlar.map((s) => sayiOku(tablo.satirlar[s.sira]?.[k]));
    const dolu = degerler.flatMap((v, i) => (v === null ? [] : [i]));
    if (dolu.length < Math.max(8, 0.7 * n)) continue;
    const z = dolu.map((i) => degerler[i]!);
    const e = dolu.map((i) => fark[i]);
    const sz = stdSapma(z);
    if (!(sz > 0)) continue;
    const kor = pearson(z, e);
    if (!isFinite(kor.r)) continue;
    etkenler.push({
      kolon: k,
      ad: adSadele(tablo.kolonlar[k]),
      birim: birimAl(tablo.kolonlar[k]),
      degerler,
      b: (kor.r * stdSapma(e)) / sz,
      r: kor.r,
      p: kor.p,
      bOrtak: 0,
      secildi: false,
      ortalama: ortalama(z),
      sapma: sz,
    });
  }

  // 2) Birlikte oturtma: az veride çok sütun seçilmez (her sütun için en az 6 kayıt).
  const enFazla = Math.max(1, Math.min(4, Math.floor((n - 2) / 6)));
  let secim = etkenler
    .filter((e) => e.p < ADAY_P)
    .sort((a, b) => a.p - b.p)
    .slice(0, enFazla);
  for (let tur = 0; tur < 4 && secim.length; tur++) {
    const tam = satirlar
      .map((_, i) => i)
      .filter((i) => secim.every((e) => e.degerler[i] !== null));
    if (tam.length < secim.length + 4) {
      secim = secim.slice(0, -1);
      continue;
    }
    const X = tam.map((i) => [1, ...secim.map((e) => e.degerler[i]! - e.ortalama)]);
    const sonuc = ekk(
      X,
      tam.map((i) => fark[i]),
    );
    if (!sonuc) {
      secim = secim.slice(0, -1);
      continue;
    }
    // Birbirine çok benzeyen sütunlarda katsayının yönü dönebilir; tek başına bağıyla
    // ters yöne dönen sütun çıkarılır (yoksa "sepet yükseldikçe düşüyor" gibi yanıltıcı cümle çıkar).
    const sd = tam.length - X[0].length;
    const s2 = sonuc.sse / Math.max(1, sd);
    const ters = secim.findIndex(
      (e, j) =>
        Math.sign(sonuc.beta[j + 1]) !== Math.sign(e.b) ||
        tIkiKuyrukP(sonuc.beta[j + 1] / Math.sqrt(s2 * sonuc.xtxTers[j + 1][j + 1]), sd) > 0.5,
    );
    if (ters >= 0 && secim.length > 1) {
      secim = secim.filter((_, j) => j !== ters);
      continue;
    }
    secim.forEach((e, j) => {
      e.bOrtak = sonuc.beta[j + 1];
      e.secildi = true;
    });
    break;
  }

  const sirali = fark
    .map((_, i) => i)
    .sort((a, b) => Math.abs(fark[b]) - Math.abs(fark[a]));

  function aciklama(i: number): SatirAciklama {
    const s = satirlar[i];
    const e = fark[i];
    let toplamKatki = 0;
    const nedenler: Neden[] = [];
    for (const et of etkenler) {
      if (!et.secildi) continue;
      const z = et.degerler[i];
      if (z === null) continue;
      const katki = et.bOrtak * (z - et.ortalama);
      toplamKatki += katki;
      if (Math.abs(katki) < Math.max(0.05 * Math.abs(e), 0.05 * tipik)) continue;
      const digerleri = et.degerler.filter((v, j): v is number => v !== null && j !== i);
      const buyuk = 1 + digerleri.filter((v) => v > z).length;
      const kucukSira = 1 + digerleri.filter((v) => v < z).length;
      const siraYazi =
        buyuk <= kucukSira
          ? buyuk === 1
            ? "en yüksek"
            : `en yüksek ${buyuk}.`
          : kucukSira === 1
            ? "en düşük"
            : `en düşük ${kucukSira}.`;
      nedenler.push({
        etken: et,
        deger: z,
        digerOrt: ortalama(digerleri),
        siraYazi,
        katki,
        lehine: Math.sign(katki) === Math.sign(e),
        guclu: et.p < GUCLU_P,
      });
    }
    nedenler.sort((a, b) => Math.abs(b.katki) - Math.abs(a.katki));

    let grupNotu: string | null = null;
    if (s.grup) {
      const ayni = satirlar
        .map((t, j) => ({ t, j }))
        .filter(({ t, j }) => j !== i && t.grup === s.grup);
      if (ayni.length) {
        const oran =
          ortalama(ayni.map(({ j }) => fark[j] / beklenen[j]).filter(isFinite));
        const yon = oran >= 0 ? "üstünde" : "altında";
        const kendi = e >= 0;
        const ayniYon = oran >= 0 === kendi && Math.abs(oran) >= 0.05;
        grupNotu = `${s.grup}: aynı ${bulunma(kucuk(grupAdi))} diğer ${ayni.length} ${kucuk(kayitAdi)} ortalamada beklenenin %${yaz(Math.abs(oran) * 100, 0)} ${yon}. ${
          ayniYon
            ? `Fark bu ${kucuk(grupAdi)} genelinde de görülüyor.`
            : `Yani fark ${kucuk(grupAdi)} genelinden gelmiyor, bu ${kucuk(kayitAdi)} özelinde.`
        }`;
      }
    }

    return {
      i,
      etiket: s.etiket,
      grup: s.grup,
      x: s.x,
      y: s.y,
      beklenen: beklenen[i],
      fark: e,
      oran: beklenen[i] > 0 ? e / beklenen[i] : NaN,
      nedenler,
      kalan: e - toplamKatki,
      grupNotu,
    };
  }

  return {
    satirlar,
    beklenen,
    fark,
    tipik,
    bagZayif: !(reg.katsayilar[1]?.p < 0.05),
    etkenler,
    egri: reg.tahmin,
    aciklama,
    sirali,
  };
}
