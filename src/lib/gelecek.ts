/*
 * Gelecek tahmini: tabloda bir zaman sütunu (ay, hafta, tarih) varsa seçili sayı
 * sütununun önümüzdeki dönemlerini tahmin eder.
 *
 * Analist gözü (TCMB, Bank of England, NRF, Deloitte, Gartner raporlarından):
 * - Tek sayı değil aralık verilir (%80 ve %95).
 * - Model, basit bir rakiple ("geçen yılın aynısı olur" ya da "son dönemin aynısı olur")
 *   geçmişte yarıştırılır; rakipten iyi değilse rakip kullanılır ve bu söylenir.
 * - Son dönem için "geçen raporun tahmini" ile gerçekleşen karşılaştırılır.
 * - Veri yetmiyorsa (mevsim için 2 tam yıl yok, çok az dönem) bu açıkça yazılır.
 * - Dış etkenler (2026-12-18): resmî tatil ve bayram günleri, iş günü sayısı (takvimden) ve
 *   Excel'deki kampanya, reklam, hava, fiyat gibi sütunlar ile seçili "ne veriyorsunuz" sütunu.
 *   Bir etken ancak geriye dönük denemede tahmini iyileştiriyorsa tutulur.
 * - Öğrenen model: LightGBM tarzı gradyan artırmalı karar ağaçları (lib/agac.ts).
 * - Geriye dönük deneme zamana göre kayan pencereyle yapılır: geçmişteki her ay için yalnızca o
 *   güne kadarki veriyle ileriye tahmin yapılır; yöntemler aynı denemede yarışır.
 * Hepsi tarayıcıda hesaplanır.
 */
import { artirmaliAgaclar } from "./agac";
import { ekk, tIkiKuyrukP, tKritik } from "./istatistik";
import { takvimSay } from "./takvim";
import { sayiOku, sayisalMi, type Tablo } from "./veri";

export type DonemTuru = "gun" | "hafta" | "ay" | "ceyrek" | "yil";

export const DONEM_ADI: Record<DonemTuru, string> = {
  gun: "gün",
  hafta: "hafta",
  ay: "ay",
  ceyrek: "çeyrek",
  yil: "yıl",
};

/** Dönem adının ekli halleri: yönelme (aya), bulunma (ayda), tamlayan (ayın). */
export const DONEM_EK: Record<DonemTuru, { yonelme: string; bulunma: string; tamlayan: string }> = {
  gun: { yonelme: "güne", bulunma: "günde", tamlayan: "günün" },
  hafta: { yonelme: "haftaya", bulunma: "haftada", tamlayan: "haftanın" },
  ay: { yonelme: "aya", bulunma: "ayda", tamlayan: "ayın" },
  ceyrek: { yonelme: "çeyreğe", bulunma: "çeyrekte", tamlayan: "çeyreğin" },
  yil: { yonelme: "yıla", bulunma: "yılda", tamlayan: "yılın" },
};
const IYELIK: Record<DonemTuru, string> = { gun: "günü", hafta: "haftası", ay: "ayı", ceyrek: "çeyreği", yil: "yılı" };
const TAMLAYAN: Record<DonemTuru, string> = { gun: "günün", hafta: "haftanın", ay: "ayın", ceyrek: "çeyreğin", yil: "yılın" };

/** Bir sonraki dönemin adı: "Gelecek ay", "Gelecek hafta"... */
export const GELECEK_ADI: Record<DonemTuru, string> = {
  gun: "Yarın",
  hafta: "Gelecek hafta",
  ay: "Gelecek ay",
  ceyrek: "Gelecek çeyrek",
  yil: "Gelecek yıl",
};

const AY_ADLARI: [string, number][] = [
  ["ocak", 1], ["oca", 1], ["jan", 1], ["january", 1],
  ["şubat", 2], ["şub", 2], ["subat", 2], ["feb", 2], ["february", 2],
  ["mart", 3], ["mar", 3], ["march", 3],
  ["nisan", 4], ["nis", 4], ["apr", 4], ["april", 4],
  ["mayıs", 5], ["may", 5], ["mayis", 5],
  ["haziran", 6], ["haz", 6], ["jun", 6], ["june", 6],
  ["temmuz", 7], ["tem", 7], ["jul", 7], ["july", 7],
  ["ağustos", 8], ["ağu", 8], ["agustos", 8], ["aug", 8], ["august", 8],
  ["eylül", 9], ["eyl", 9], ["eylul", 9], ["sep", 9], ["sept", 9], ["september", 9],
  ["ekim", 10], ["eki", 10], ["oct", 10], ["october", 10],
  ["kasım", 11], ["kas", 11], ["kasim", 11], ["nov", 11], ["november", 11],
  ["aralık", 12], ["ara", 12], ["aralik", 12], ["dec", 12], ["december", 12],
];
const AY_HARITA = new Map(AY_ADLARI);
const AY_KISA = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const AY_TAM = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

type Tarih = { y: number; m: number; d: number | null };

/** "2026-03-01", "2026-03", "01.03.2026", "03.2026", "Mart 2026", "Mar 2026", "2026 Mart" okur. */
export function tarihOku(ham: string): Tarih | null {
  const s = ham.trim().toLocaleLowerCase("tr");
  if (!s) return null;
  let m = s.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?(?:[ t].*)?$/);
  if (m) return gecerli(+m[1], +m[2], m[3] ? +m[3] : null);
  m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (m) return gecerli(+m[3], +m[2], +m[1]);
  m = s.match(/^(\d{1,2})[./-](\d{4})$/);
  if (m) return gecerli(+m[2], +m[1], null);
  m = s.match(/^([a-zçğıöşü]+)\.?[\s-]*'?(\d{4}|\d{2})$/);
  if (m && AY_HARITA.has(m[1])) return gecerli(yil(m[2]), AY_HARITA.get(m[1])!, null);
  m = s.match(/^(\d{4})[\s-]+([a-zçğıöşü]+)\.?$/);
  if (m && AY_HARITA.has(m[2])) return gecerli(+m[1], AY_HARITA.get(m[2])!, null);
  return null;
}
function yil(s: string) {
  return s.length === 2 ? 2000 + +s : +s;
}
function gecerli(y: number, m: number, d: number | null): Tarih | null {
  if (y < 1900 || y > 2200 || m < 1 || m > 12) return null;
  if (d !== null && (d < 1 || d > 31)) return null;
  return { y, m, d };
}

/** Değerlerinin en az %80'i tarih olan ve en az 4 farklı tarih içeren ilk sayı olmayan sütun. */
export function zamanKolonu(t: Tablo): number {
  for (let k = 0; k < t.kolonlar.length; k++) {
    if (sayisalMi(t, k)) continue;
    let dolu = 0;
    let tarih = 0;
    const farkli = new Set<string>();
    for (const s of t.satirlar) {
      const h = (s[k] ?? "").trim();
      if (!h) continue;
      dolu++;
      if (tarihOku(h)) {
        tarih++;
        farkli.add(h);
      }
    }
    if (dolu && tarih / dolu >= 0.8 && farkli.size >= 4) return k;
  }
  return -1;
}

const GUN = 86400000;
function gunNo(t: Tarih) {
  return Math.floor(Date.UTC(t.y, t.m - 1, t.d ?? 1) / GUN);
}

/** Dönem sırası: aylıkta yıl*12+ay, haftalıkta pazartesiden sayılan hafta... */
function donemNo(t: Tarih, d: DonemTuru): number {
  switch (d) {
    case "yil":
      return t.y;
    case "ceyrek":
      return t.y * 4 + Math.floor((t.m - 1) / 3);
    case "ay":
      return t.y * 12 + t.m - 1;
    case "hafta":
      return Math.floor((gunNo(t) + 3) / 7); // 1970-01-05 pazartesi
    case "gun":
      return gunNo(t);
  }
}

export function donemEtiketi(no: number, d: DonemTuru, uzun = false): string {
  switch (d) {
    case "yil":
      return String(no);
    case "ceyrek":
      return `${Math.floor(no / 4)} ${(no % 4) + 1}. çeyrek`;
    case "ay":
      return `${(uzun ? AY_TAM : AY_KISA)[no % 12]} ${Math.floor(no / 12)}`;
    case "hafta": {
      const g = new Date((no * 7 - 3) * GUN);
      return `${g.getUTCDate()} ${AY_KISA[g.getUTCMonth()]} ${uzun ? `${g.getUTCFullYear()} haftası` : ""}`.trim();
    }
    case "gun": {
      const g = new Date(no * GUN);
      return `${g.getUTCDate()} ${AY_KISA[g.getUTCMonth()]}${uzun ? ` ${g.getUTCFullYear()}` : ""}`;
    }
  }
}

/** Bir yılda kaç dönem var (yıllık kıyas ve mevsim için). */
const YIL_BOYU: Record<DonemTuru, number> = { gun: 365, hafta: 52, ay: 12, ceyrek: 4, yil: 1 };
/** Mevsim döngüsü: ayda 12, çeyrekte 4, haftada 52, günde haftanın günleri (7). */
const DONGU: Record<DonemTuru, number> = { gun: 7, hafta: 52, ay: 12, ceyrek: 4, yil: 0 };
/** Varsayılan ufuk. */
const UFUK: Record<DonemTuru, number> = { gun: 14, hafta: 8, ay: 6, ceyrek: 4, yil: 2 };

/** Ortalama ile özetlenmesi gereken sütunlar (yüzde, puan, fiyat...). Diğerleri toplanır. */
export function ortalamaMi(ad: string): boolean {
  return /%|ortalama|oran|puan|üzerinden|memnuniyet|fiyat|sepet|skor|endeks|yüzde/i.test(ad);
}

export type SeriNokta = { no: number; etiket: string; y: number };
export type TahminNokta = {
  no: number;
  etiket: string;
  orta: number;
  alt80: number;
  ust80: number;
  alt95: number;
  ust95: number;
};

export type YontemAdi = "saf" | "egilim" | "etkenli" | "agac" | "analog";

/** Tahmine giren bir dış etkenin özeti (metinler bileşende kurulur). */
export type EtkenOzet = {
  ad: string;
  tur: "tatil" | "isgunu" | "kolon";
  ikili: boolean;
  /** Tam veriyle kurulan modeldeki katsayı (log ölçekteyse yüzde etkiye çevrilir). */
  b: number;
  p: number;
  log: boolean;
  /** Sürekli sütunlarda düşük (alt çeyrek) ve yüksek (üst çeyrek) tipik değerler. */
  q1: number;
  q3: number;
  /** Gelecek dönemler için değer nereden geldi. */
  varsayim: "takvim" | "plan" | "gecenYil" | "son" | "ortalama" | "sifir";
  sonDeger: number;
};

export type GelecekSonuc =
  | { durum: "yok" }
  | { durum: "yetersiz"; kolonAdi: string; neden: string }
  | {
      durum: "tamam";
      kolonAdi: string;
      zamanAdi: string;
      donem: DonemTuru;
      ortalamayla: boolean;
      /** Aynı dönemde birden çok satır vardı (ör. şubeler) ve birleştirildi. */
      birlesti: boolean;
      seri: SeriNokta[];
      tahmin: TahminNokta[];
      mevsimli: boolean;
      /** Mevsim için veri yetmediği için mevsim varsayılmadı. */
      mevsimYetmedi: boolean;
      /** Dönem başına eğilim (% ya da birim) ve güvenilirliği. */
      egilim: { donemde: number; yilda: number | null; yuzdeMi: boolean; p: number };
      yontem: "model" | "saf";
      /** Kazanan yöntem. */
      modelAdi: YontemAdi;
      safAd: string;
      /** Kayan pencereyle geriye dönük deneme: k geçmiş başlangıç noktası, toplam adet tahmin. */
      deneme: { k: number; adet: number; modelHata: number; safHata: number; icinde: number } | null;
      /** Aynı denemede yöntemlerin ortalama yüzde hatası. */
      yarisma: { ad: YontemAdi; hata: number; secildi: boolean }[];
      /** Tahmine giren dış etkenler. */
      etkenler: EtkenOzet[];
      /** Denenen ama tahmini iyileştirmediği için kullanılmayan etkenlerin adları. */
      elenenEtkenler: string[];
      /** Hafıza: son dönemlerin gidişatına en çok benzeyen geçmiş dönemler ve sonrasında olan. */
      benzer: Benzerlik | null;
      sonKontrol: { etiket: string; gercek: number; tahmin: number; alt: number; ust: number } | null;
      yillik: { etiket: string; gecenYil: number; oran: number } | null;
      senaryo: { kotu: number; orta: number; iyi: number; adet: number };
      eksikDonem: number;
    };

type Model = {
  tahmin: (no: number) => { m: number; se: number };
  q80: number;
  q95: number;
  log: boolean;
  egim: { b: number; se: number; df: number };
  /** Ek (etken) sütunlarının katsayıları. */
  ekKatsayi: { b: number; p: number }[];
};

/** Log ölçekte (sayılar pozitifse) eğilim + mevsim etkisi + varsa dış etkenler. */
function modelKur(
  seri: SeriNokta[],
  dongu: number,
  mevsimli: boolean,
  ek?: (no: number) => number[],
): Model | null {
  const n = seri.length;
  const log = seri.every((s) => s.y > 0);
  const t0 = seri[0].no;
  const satir = (no: number) => {
    const r = [1, no - t0];
    if (mevsimli) for (let k = 1; k < dongu; k++) r.push(((no % dongu) + dongu) % dongu === k ? 1 : 0);
    if (ek) r.push(...ek(no));
    return r;
  };
  const X = seri.map((s) => satir(s.no));
  const p = X[0].length;
  if (n - p < 3) return null;
  const y = seri.map((s) => (log ? Math.log(s.y) : s.y));
  const e = ekk(X, y);
  if (!e || e.beta.some((b) => !isFinite(b))) return null;
  const df = n - p;
  const s2 = e.sse / df;
  const ekSay = ek ? ek(seri[0].no).length : 0;
  const ekKatsayi = Array.from({ length: ekSay }, (_, j) => {
    const i = p - ekSay + j;
    const se = Math.sqrt(Math.max(0, s2 * e.xtxTers[i][i]));
    return { b: e.beta[i], p: se > 0 ? tIkiKuyrukP(e.beta[i] / se, df) : 1 };
  });
  return {
    log,
    q80: tKritik(0.2, df),
    q95: tKritik(0.05, df),
    egim: { b: e.beta[1], se: Math.sqrt(s2 * e.xtxTers[1][1]), df },
    ekKatsayi,
    tahmin: (no) => {
      const x = satir(no);
      const m = x.reduce((t, v, j) => t + v * e.beta[j], 0);
      let q = 0;
      for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) q += x[a] * e.xtxTers[a][b] * x[b];
      return { m, se: Math.sqrt(Math.max(0, s2 * (1 + q))) };
    },
  };
}

function noktaYap(md: Model, no: number, d: DonemTuru): TahminNokta {
  const { m, se } = md.tahmin(no);
  const c = (v: number) => (md.log ? Math.exp(v) : v);
  return {
    no,
    etiket: donemEtiketi(no, d),
    orta: c(m),
    alt80: c(m - md.q80 * se),
    ust80: c(m + md.q80 * se),
    alt95: c(m - md.q95 * se),
    ust95: c(m + md.q95 * se),
  };
}

/** Basit rakip: mevsim varsa "geçen yılın aynı dönemi", yoksa "son dönemin aynısı". */
function safTahmin(seri: SeriNokta[], no: number, dongu: number, mevsimli: boolean): number {
  const harita = new Map(seri.map((s) => [s.no, s.y]));
  if (mevsimli) {
    for (let geri = no - dongu; geri >= seri[0].no; geri -= dongu) if (harita.has(geri)) return harita.get(geri)!;
  }
  return seri[seri.length - 1].y;
}

function hata(gercek: number, tahmin: number) {
  return Math.abs(gercek - tahmin) / Math.max(Math.abs(gercek), 1e-9);
}

// ---------------------------------------------------------------- Hafıza (analog tahmin)

export type Benzerlik = {
  /** Karşılaştırılan son dönem sayısı. */
  pencere: number;
  /** Mevsim ayrıldıysa yıllık değişimin gidişatı karşılaştırıldı. */
  yillikla: boolean;
  eslesmeler: {
    bas: string;
    son: string;
    benzerlik: number;
    /** Mevsimsizse: sonraki dönemlerde düzeyin değişimi (oran). */
    sonraki: number | null;
    sonrakiAdet: number;
    /** Mevsimliyse: dönem sonunda ve sonrasında yıllık büyüme (oran). */
    yillikOnce: number | null;
    yillikSonra: number | null;
  }[];
  /** Şu anki yıllık büyüme (mevsimliyse). */
  yillikSimdi: number | null;
};

/**
 * Analog arama: dizinin son `pencere` noktasının şekline (son noktaya göre farklar) en çok benzeyen geçmiş
 * pencereler. Uzaklık, farkların ortalama karesel sapmasıdır. Kendi kendine çakışmayı önlemek için
 * pencere en az yarısı kadar geride bitmeli.
 */
export function analogBul(
  s: number[],
  pencere: number,
  k: number,
  ufuk: number,
): { son: number; uzaklik: number }[] {
  const n = s.length;
  if (n < pencere + 4) return [];
  const sekil = (e: number) => Array.from({ length: pencere }, (_, i) => s[e - pencere + 1 + i] - s[e]);
  const simdi = sekil(n - 1);
  const adaylar: { son: number; uzaklik: number }[] = [];
  for (let e = pencere - 1; e <= n - 1 - Math.max(1, Math.ceil(pencere / 2)); e++) {
    if (e + 1 > n - 1) continue;
    const w = sekil(e);
    const u = Math.sqrt(w.reduce((t, v, i) => t + (v - simdi[i]) ** 2, 0) / pencere);
    adaylar.push({ son: e, uzaklik: u });
  }
  adaylar.sort((a, b) => a.uzaklik - b.uzaklik);
  // Birbirine çok yakın pencerelerden yalnızca en iyisi alınır (aynı olayı üç kez saymamak için).
  const secilen: { son: number; uzaklik: number }[] = [];
  for (const a of adaylar) {
    if (secilen.some((x) => Math.abs(x.son - a.son) < Math.max(2, Math.floor(pencere / 2)))) continue;
    secilen.push(a);
    if (secilen.length === k) break;
  }
  void ufuk;
  return secilen;
}

// ---------------------------------------------------------------- Dış etkenler

type Etken = {
  ad: string;
  tur: "tatil" | "isgunu" | "kolon";
  ikili: boolean;
  /** Gerçekleşen dönemlerdeki değerler (takvimde hepsi). */
  gecmis: Map<number, number>;
  /** Excel'de hedef sütunu boş, tarihi ileride olan satırlardaki plan değerleri. */
  plan: Map<number, number>;
  /** Gelecekte geçen yılın aynı dönemi varsayılır (kampanya, hava gibi yıla bağlı etkenler). */
  mevsimlik: boolean;
};

/** Tahmini etkileyebilecek sütunlar: kampanya, indirim, reklam, hava, fiyat, tatil... */
const ETKEN_ADI = /kampanya|indirim|promosyon|reklam|ilan|bütçe|butce|harcama|tatil|bayram|hava|sıcaklık|sicaklik|derece|yağış|yagis|yağmur|yagmur|etkinlik|fuar|maç|okul|fiyat|zam|kupon|black friday|efsane/i;
const YILLIK_ETKEN = /kampanya|indirim|promosyon|reklam|ilan|tatil|bayram|hava|sıcaklık|sicaklik|derece|yağış|yagis|yağmur|yagmur|etkinlik|fuar|okul|black friday|efsane/i;

function ikiliOku(h: string): number | null {
  const s = h.trim().toLocaleLowerCase("tr");
  if (/^(var|evet|yes|true|x|✓|✔|açık|acik|1)$/.test(s)) return 1;
  if (/^(yok|hayır|hayir|no|false|kapalı|kapali|-|0)$/.test(s)) return 0;
  return null;
}

/** Dönemin kapsadığı günler [ilk, son). */
function donemGunleri(no: number, d: DonemTuru): [number, number] | null {
  switch (d) {
    case "gun":
      return [no, no + 1];
    case "hafta":
      return [no * 7 - 3, no * 7 + 4];
    case "ay": {
      const y = Math.floor(no / 12);
      const m = no % 12;
      return [Date.UTC(y, m, 1) / GUN, Date.UTC(y, m + 1, 1) / GUN];
    }
    case "ceyrek": {
      const y = Math.floor(no / 4);
      const c = no % 4;
      return [Date.UTC(y, c * 3, 1) / GUN, Date.UTC(y, c * 3 + 3, 1) / GUN];
    }
    case "yil":
      return null;
  }
}

function takvimEtkenleri(nolar: number[], d: DonemTuru): Etken[] {
  if (d === "yil") return [];
  const tatil = new Map<number, number>();
  const isg = new Map<number, number>();
  for (const no of nolar) {
    const a = donemGunleri(no, d);
    const s = a && takvimSay(a[0], a[1]);
    if (!s) return [];
    tatil.set(no, s.tatil);
    isg.set(no, s.isGunu);
  }
  const l: Etken[] = [
    { ad: "Resmî tatil ve bayram günleri", tur: "tatil", ikili: d === "gun", gecmis: tatil, plan: new Map(), mevsimlik: false },
  ];
  // Günlükte iş günü, haftanın günü etkisiyle aynı şeydir; ayrıca eklenmez.
  if (d !== "gun") l.push({ ad: "İş günü sayısı", tur: "isgunu", ikili: false, gecmis: isg, plan: new Map(), mevsimlik: false });
  // Hiç değişmeyen etken (ör. hiç tatil yok) işe yaramaz.
  return l.filter((e) => new Set(e.gecmis.values()).size > 1);
}

function kolonEtkenleri(
  tablo: Tablo,
  yK: number,
  zK: number,
  girdiK: number | undefined,
  donem: DonemTuru,
  sonNo: number,
): Etken[] {
  const l: Etken[] = [];
  for (let k = 0; k < tablo.kolonlar.length; k++) {
    if (k === yK || k === zK) continue;
    const ad = tablo.kolonlar[k];
    if (k !== girdiK && !ETKEN_ADI.test(ad)) continue;
    const sayisal = sayisalMi(tablo, k);
    // Sayı değilse "var/yok", "evet/hayır" gibi iki değerli bir sütun olmalı.
    let ikiliMetin = false;
    if (!sayisal) {
      let dolu = 0;
      let iyi = 0;
      for (const s of tablo.satirlar) {
        const h = (s[k] ?? "").trim();
        if (!h) continue;
        dolu++;
        if (ikiliOku(h) !== null) iyi++;
      }
      if (!dolu || iyi / dolu < 0.8) continue;
      ikiliMetin = true;
    }
    const kume = new Map<number, number[]>();
    for (const s of tablo.satirlar) {
      const t = tarihOku(s[zK] ?? "");
      const h = (s[k] ?? "").trim();
      const v = ikiliMetin ? ikiliOku(h) : sayiOku(h);
      if (!t || v === null) continue;
      const no = donemNo(t, donem);
      kume.set(no, [...(kume.get(no) ?? []), v]);
    }
    const hepsi = [...kume.values()].flat();
    const ikili = ikiliMetin || hepsi.every((v) => v === 0 || v === 1);
    const ortala = ikili || ortalamaMi(ad) || /hava|sıcaklık|sicaklik|derece|yağış|yagis|yağmur|yagmur|fiyat/i.test(ad);
    const gecmis = new Map<number, number>();
    const plan = new Map<number, number>();
    for (const [no, v] of kume) {
      const deger = ortala ? v.reduce((a, b) => a + b, 0) / v.length : v.reduce((a, b) => a + b, 0);
      (no > sonNo ? plan : gecmis).set(no, deger);
    }
    if (new Set(gecmis.values()).size < 2) continue;
    l.push({ ad, tur: "kolon", ikili, gecmis, plan, mevsimlik: ikili || YILLIK_ETKEN.test(ad) });
  }
  return l.slice(0, 5);
}

function etkenDeger(e: Etken, no: number, kesim: number, planKullan: boolean, yb: number): number {
  if (e.tur !== "kolon") return e.gecmis.get(no) ?? 0;
  const once = [...e.gecmis.entries()].filter(([n]) => n < kesim);
  const ort = once.length ? once.reduce((t, [, v]) => t + v, 0) / once.length : 0;
  if (no < kesim) return e.gecmis.get(no) ?? ort;
  // Excel'de gelecek için plan girilmişse, geriye dönük denemede de o günkü plan biliniyormuş gibi
  // gerçekleşen değer kullanılır. Plan yoksa deneme dürüst kalır: gelecekteki varsayımın aynısı yapılır.
  if (e.plan.size && e.gecmis.has(no)) return e.gecmis.get(no)!;
  if (planKullan && e.plan.has(no)) return e.plan.get(no)!;
  if (e.mevsimlik) {
    for (let g = no - yb; g >= no - 3 * yb; g -= yb) if (g < kesim && e.gecmis.has(g)) return e.gecmis.get(g)!;
    return e.ikili ? 0 : ort;
  }
  let son = -Infinity;
  let deger = ort;
  for (const [n, v] of once) if (n > son) [son, deger] = [n, v];
  return deger;
}

// ---------------------------------------------------------------- Yöntemler

/** Eğitim verisiyle istenen dönemleri tahmin eder; kurulamazsa null. */
type Tahminci = (egitim: SeriNokta[], nolar: number[], planKullan: boolean) => TahminNokta[] | null;

const Z80 = 1.2816;
const Z95 = 1.96;

export function gelecekTahmini(tablo: Tablo, yK: number, zK = zamanKolonu(tablo), girdiK?: number): GelecekSonuc {
  if (zK < 0) return { durum: "yok" };
  const kolonAdi = tablo.kolonlar[yK];
  const ham: { t: Tarih; y: number }[] = [];
  for (const s of tablo.satirlar) {
    const t = tarihOku(s[zK] ?? "");
    const y = sayiOku(s[yK]);
    if (t && y !== null) ham.push({ t, y });
  }
  if (ham.length < 4) return { durum: "yetersiz", kolonAdi, neden: "Tarihli satır sayısı tahmin için çok az." };

  // Dönem türü: günler arasındaki tipik aralıktan.
  const gunler = [...new Set(ham.map((h) => gunNo(h.t)))].sort((a, b) => a - b);
  const aralar = gunler.slice(1).map((g, i) => g - gunler[i]).sort((a, b) => a - b);
  const tipik = aralar.length ? aralar[Math.floor(aralar.length / 2)] : 30;
  const gunsuz = ham.every((h) => h.t.d === null);
  const donem: DonemTuru = gunsuz
    ? tipik >= 300
      ? "yil"
      : tipik >= 80
        ? "ceyrek"
        : "ay"
    : tipik >= 300
      ? "yil"
      : tipik >= 80
        ? "ceyrek"
        : tipik >= 25
          ? "ay"
          : tipik >= 6
            ? "hafta"
            : "gun";

  // Aynı döneme düşen satırlar birleşir: satış gibi tutarlar toplanır, yüzde/puan gibi değerlerin ortalaması alınır.
  const ortalamayla = ortalamaMi(kolonAdi);
  const kume = new Map<number, number[]>();
  for (const h of ham) {
    const no = donemNo(h.t, donem);
    kume.set(no, [...(kume.get(no) ?? []), h.y]);
  }
  const birlesti = [...kume.values()].some((l) => l.length > 1);
  const seri: SeriNokta[] = [...kume.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([no, l]) => ({
      no,
      etiket: donemEtiketi(no, donem),
      y: ortalamayla ? l.reduce((t, v) => t + v, 0) / l.length : l.reduce((t, v) => t + v, 0),
    }));
  const n = seri.length;
  const eksikDonem = seri[n - 1].no - seri[0].no + 1 - n;
  const adi = DONEM_ADI[donem];
  if (n < 6)
    return {
      durum: "yetersiz",
      kolonAdi,
      neden: `Veride ${n} ${adi} var. Güvenilir bir tahmin için en az 6 ${adi}, mevsim etkisini görmek için 2 tam yıl gerekir.`,
    };

  const dongu = DONGU[donem];
  const yb = YIL_BOYU[donem];
  const mevsimOlabilir = dongu > 1 && n >= 2 * dongu && n - (dongu + 1) >= 6;
  const mevsimYetmedi = dongu > 1 && !mevsimOlabilir && donem !== "gun";
  const ufuk = Math.max(1, Math.min(UFUK[donem], Math.floor(n / 2)));
  const sonNo = seri[n - 1].no;
  const ileri = Array.from({ length: ufuk }, (_, i) => sonNo + i + 1);

  // Mevsimli dene; kurulamazsa sadece eğilim.
  let mevsimli = mevsimOlabilir;
  let md = modelKur(seri, dongu, mevsimli);
  if (!md && mevsimli) {
    mevsimli = false;
    md = modelKur(seri, dongu, false);
  }
  if (!md) return { durum: "yetersiz", kolonAdi, neden: "Veriye tahmin çizgisi oturtulamadı." };

  // ---- Adaylar
  const tumNolar = Array.from({ length: ileri[ileri.length - 1] - seri[0].no + 1 + yb }, (_, i) => seri[0].no - yb + i);
  const etkenAday: Etken[] = [
    ...takvimEtkenleri(tumNolar, donem),
    ...kolonEtkenleri(tablo, yK, zK, girdiK, donem, sonNo),
  ];

  const egilimT: Tahminci = (eg, nolar) => {
    let m = eg.length >= 6 ? modelKur(eg, dongu, mevsimli) : null;
    if (!m && mevsimli && eg.length >= 6) m = modelKur(eg, dongu, false);
    return m ? nolar.map((no) => noktaYap(m!, no, donem)) : null;
  };

  const etkenliT =
    (S: Etken[]): Tahminci =>
    (eg, nolar, planKullan) => {
      if (eg.length < 6) return null;
      const kesim = eg[eg.length - 1].no + 1;
      const ek = (no: number) => S.map((e) => etkenDeger(e, no, kesim, planKullan, yb));
      let m = modelKur(eg, dongu, mevsimli, ek);
      if (!m && mevsimli) m = modelKur(eg, dongu, false, ek);
      return m ? nolar.map((no) => noktaYap(m!, no, donem)) : egilimT(eg, nolar, planKullan);
    };

  // Öğrenen model: hedef, geçen yılın aynı dönemine (mevsim yoksa bir önceki döneme) göre değişim.
  // Özellikler: son iki dönemin değişimi, dönemin yıl içindeki yeri, zaman, etkenler ve etkenlerin değişimi.
  // Çok adımlı tahmin, her adımın tahmini bir sonrakine girdi olarak verilerek yapılır.
  const agacT =
    (S: Etken[]): Tahminci =>
    (eg, nolar, planKullan) => {
      const log = eg.every((s) => s.y > 0);
      const f = (v: number) => (log ? Math.log(v) : v);
      const L = mevsimli ? dongu : 1;
      const kesim = eg[eg.length - 1].no + 1;
      const t0 = eg[0].no;
      const d = new Map(eg.map((s) => [s.no, f(s.y)]));
      const fark = (no: number) => (d.has(no) && d.has(no - L) ? d.get(no)! - d.get(no - L)! : null);
      const oz = (no: number) => {
        const x = [fark(no - 1) ?? 0, fark(no - 2) ?? 0, no - t0];
        if (dongu > 1) x.push(((no % dongu) + dongu) % dongu);
        for (const e of S) {
          const v = etkenDeger(e, no, kesim, planKullan, yb);
          x.push(v, v - etkenDeger(e, no - L, kesim, planKullan, yb));
        }
        return x;
      };
      const X: number[][] = [];
      const Y: number[] = [];
      for (const s of eg.slice(-300)) {
        const z = fark(s.no);
        if (z === null) continue;
        X.push(oz(s.no));
        Y.push(z);
      }
      if (X.length < 10) return null;
      const tahmin = artirmaliAgaclar(X, Y, { minYaprak: Math.max(3, Math.floor(X.length / 12)) });
      const son = Math.max(...nolar);
      for (let no = kesim; no <= son; no++) {
        const taban = d.get(no - L) ?? d.get(no - 1) ?? f(eg[eg.length - 1].y);
        d.set(no, taban + tahmin(oz(no)));
      }
      const c = (v: number) => (log ? Math.exp(v) : v);
      return nolar.map((no) => {
        const v = c(d.get(no)!);
        return { no, etiket: donemEtiketi(no, donem), orta: v, alt80: v, ust80: v, alt95: v, ust95: v };
      });
    };

  // Hafıza: son dönemlerin gidişatı geçmişte hangi dönemlere benziyor, o dönemlerden sonra ne oldu?
  // Mevsim varsa yıllık değişim dizisi, yoksa düzeyin kendisi (log) karşılaştırılır.
  const PENCERE = Math.min(6, Math.max(3, Math.floor(n / 6)));
  const analogDizi = (eg: SeriNokta[]) => {
    const log = eg.every((x) => x.y > 0);
    const f = (v: number) => (log ? Math.log(v) : v);
    const harita = new Map(eg.map((x) => [x.no, f(x.y)]));
    const L = mevsimli ? dongu : 0;
    const noktalar = eg.filter((x) => !L || harita.has(x.no - L));
    return { log, f, harita, L, noktalar, s: noktalar.map((x) => harita.get(x.no)! - (L ? harita.get(x.no - L)! : 0)) };
  };
  const analogT: Tahminci = (eg, nolar) => {
    const a = analogDizi(eg);
    const len = a.s.length;
    const es = analogBul(a.s, PENCERE, 3, ufuk);
    if (es.length < 2) return null;
    const agirlik = es.map((e) => 1 / (e.uzaklik + 1e-6));
    const toplamA = agirlik.reduce((t, v) => t + v, 0);
    const kesim = eg[eg.length - 1].no;
    const d = new Map(a.harita);
    const son = Math.max(...nolar);
    for (let no = kesim + 1; no <= son; no++) {
      const h = no - kesim;
      const delta =
        es.reduce((t, e, i) => t + agirlik[i] * (a.s[Math.min(len - 1, e.son + h)] - a.s[e.son]), 0) / toplamA;
      const sTahmin = a.s[len - 1] + delta;
      const taban = a.L ? (d.get(no - a.L) ?? d.get(no - 1)!) : 0;
      d.set(no, taban + sTahmin);
    }
    const c = (v: number) => (a.log ? Math.exp(v) : v);
    return nolar.map((no) => {
      const v = c(d.get(no)!);
      return { no, etiket: donemEtiketi(no, donem), orta: v, alt80: v, ust80: v, alt95: v, ust95: v };
    });
  };

  const safT: Tahminci = (eg, nolar) => {
    const log = eg.every((s) => s.y > 0);
    const hatalar: number[] = [];
    for (let i = 1; i < eg.length; i++) {
      const p = safTahmin(eg.slice(0, i), eg[i].no, dongu, mevsimli);
      if (log && p > 0) hatalar.push(Math.log(eg[i].y / p));
      else if (!log) hatalar.push(eg[i].y - p);
    }
    const sd = Math.sqrt(hatalar.reduce((t, v) => t + v * v, 0) / Math.max(1, hatalar.length - 1));
    const kesim = eg[eg.length - 1].no;
    return nolar.map((no) => {
      const orta = safTahmin(eg, no, dongu, mevsimli);
      const h = no - kesim;
      const s = sd * Math.sqrt(mevsimli ? Math.ceil(h / dongu) : h);
      const c = (z: number) => (log ? orta * Math.exp(z * s) : orta + z * s);
      return { no, etiket: donemEtiketi(no, donem), orta, alt80: c(-Z80), ust80: c(Z80), alt95: c(-Z95), ust95: c(Z95) };
    });
  };

  // ---- Zamana göre kayan geriye dönük deneme
  // Son R dönemin her biri bir başlangıç noktasıdır: yalnızca o güne kadarki veriyle ufuk kadar ileri tahmin yapılır.
  const R = Math.min(6, Math.max(2, Math.floor(n / 4)));
  const logSeri = seri.every((s) => s.y > 0);
  type Deneme = { hata: number; adet: number; icinde: number; adimHata: number[][] };
  const dene = (t: Tahminci): Deneme | null => {
    let toplam = 0;
    let adet = 0;
    let icinde = 0;
    const adimHata: number[][] = Array.from({ length: ufuk }, () => []);
    for (let o = n - R; o < n; o++) {
      const eg = seri.slice(0, o);
      if (eg.length < 6) continue;
      const test = seri.slice(o, o + ufuk);
      const p = t(eg, test.map((s) => s.no), false);
      if (!p) return null;
      test.forEach((s, j) => {
        toplam += hata(s.y, p[j].orta);
        adet++;
        if (s.y >= p[j].alt80 && s.y <= p[j].ust80) icinde++;
        const h = Math.min(ufuk, s.no - eg[eg.length - 1].no) - 1;
        adimHata[h].push(logSeri && p[j].orta > 0 ? Math.log(s.y / p[j].orta) : s.y - p[j].orta);
      });
    }
    return adet ? { hata: (toplam / adet) * 100, adet, icinde, adimHata } : null;
  };

  const sonuclar = new Map<YontemAdi, { t: Tahminci; d: Deneme }>();
  const safD = dene(safT);
  if (safD) sonuclar.set("saf", { t: safT, d: safD });
  const egD = dene(egilimT);
  if (egD) sonuclar.set("egilim", { t: egilimT, d: egD });

  // Etkenler tek tek eklenir; ancak hatayı en az %5 azaltan etken tutulur (en fazla 3).
  const ESIK = 0.95;
  let secili: Etken[] = [];
  let enIyi = egD?.hata ?? Infinity;
  let etkenliD: Deneme | null = null;
  for (let tur = 0; tur < 3 && egD; tur++) {
    let aday: { e: Etken; d: Deneme } | null = null;
    for (const e of etkenAday) {
      if (secili.includes(e)) continue;
      const d = dene(etkenliT([...secili, e]));
      if (d && (!aday || d.hata < aday.d.hata)) aday = { e, d };
    }
    if (!aday || aday.d.hata >= enIyi * ESIK) break;
    secili = [...secili, aday.e];
    enIyi = aday.d.hata;
    etkenliD = aday.d;
  }
  if (etkenliD) sonuclar.set("etkenli", { t: etkenliT(secili), d: etkenliD });

  const agacEtken = [...secili, ...etkenAday.filter((e) => e.tur !== "kolon" && !secili.includes(e))];
  const agacD = n >= 16 ? dene(agacT(agacEtken)) : null;
  if (agacD) sonuclar.set("agac", { t: agacT(agacEtken), d: agacD });
  const analogD = dene(analogT);
  if (analogD) sonuclar.set("analog", { t: analogT, d: analogD });

  // Kazanan: daha karmaşık yöntem ancak bir öncekinden en az %5 iyiyse seçilir.
  let modelAdi: YontemAdi = "egilim";
  for (const ad of ["etkenli", "agac", "analog"] as YontemAdi[]) {
    const s = sonuclar.get(ad);
    const simdiki = sonuclar.get(modelAdi);
    if (s && (!simdiki || s.d.hata < simdiki.d.hata * ESIK)) modelAdi = ad;
  }
  const modelD = sonuclar.get(modelAdi)?.d ?? null;
  // Model basit tahminden %10'dan fazla kötüyse basit tahmin gösterilir.
  const yontem: "model" | "saf" = modelD && safD && modelD.hata > safD.hata * 1.1 ? "saf" : "model";
  if (yontem === "saf") modelAdi = "saf";
  const kazanan = sonuclar.get(modelAdi);
  const safAd = mevsimli ? `“geçen yılın aynı ${IYELIK[donem]} olur”` : `“son ${TAMLAYAN[donem]} aynısı olur”`;

  // Öğrenen modelin aralığı, kendi geriye dönük hatalarından (adım adım).
  const agacAralik = (p: TahminNokta[], d: Deneme, kesim: number): TahminNokta[] => {
    const rms = (l: number[]) => Math.sqrt(l.reduce((t, v) => t + v * v, 0) / Math.max(1, l.length));
    const hepsi = d.adimHata.flat();
    const s1 = rms(d.adimHata[0].length >= 3 ? d.adimHata[0] : hepsi);
    return p.map((t) => {
      const h = Math.min(ufuk, t.no - kesim);
      const l = d.adimHata[h - 1];
      const s = l && l.length >= 3 ? Math.max(rms(l), s1) : s1 * Math.sqrt(h);
      const c = (z: number) => (logSeri ? t.orta * Math.exp(z * s) : t.orta + z * s);
      return { ...t, alt80: c(-Z80), ust80: c(Z80), alt95: c(-Z95), ust95: c(Z95) };
    });
  };
  // Nokta tahmin yapan yöntemlerde (öğrenen model, benzer dönemler) "aralığın içinde" sayısı, aynı hatalardan
  // kurulan aralıkla yeniden sayılır.
  for (const ad of ["agac", "analog"] as YontemAdi[]) {
    const s = sonuclar.get(ad);
    if (!s) continue;
    const rms = (l: number[]) => Math.sqrt(l.reduce((t, v) => t + v * v, 0) / Math.max(1, l.length));
    const s1 = rms(s.d.adimHata[0].length >= 3 ? s.d.adimHata[0] : s.d.adimHata.flat());
    let ic = 0;
    s.d.adimHata.forEach((l, i) => {
      const sd = l.length >= 3 ? Math.max(rms(l), s1) : s1 * Math.sqrt(i + 1);
      ic += l.filter((e) => Math.abs(e) <= Z80 * sd).length;
    });
    s.d.icinde = ic;
  }
  const tahminEt = (ad: YontemAdi, eg: SeriNokta[], nolar: number[], planKullan: boolean) => {
    const s = sonuclar.get(ad);
    const p = s ? s.t(eg, nolar, planKullan) : null;
    if (!p) return null;
    return (ad === "agac" || ad === "analog") && s ? agacAralik(p, s.d, eg[eg.length - 1].no) : p;
  };

  let tahmin = tahminEt(modelAdi, seri, ileri, true);
  if (!tahmin) {
    modelAdi = "egilim";
    tahmin = ileri.map((no) => noktaYap(md!, no, donem));
  }

  const deneme =
    kazanan && safD
      ? {
          k: R,
          adet: kazanan.d.adet,
          modelHata: (modelD ?? kazanan.d).hata,
          safHata: safD.hata,
          icinde: kazanan.d.icinde,
        }
      : null;
  const yarisma = (["saf", "egilim", "etkenli", "agac", "analog"] as YontemAdi[])
    .filter((a) => sonuclar.has(a))
    .map((a) => ({ ad: a, hata: sonuclar.get(a)!.d.hata, secildi: a === modelAdi }));

  // Etkenlerin tam veriyle etkisi (yalnızca dış etkenli model seçildiyse ya da öğrenen model onları kullandıysa).
  const kullanilan = modelAdi === "etkenli" ? secili : modelAdi === "agac" ? secili : [];
  let etkenler: EtkenOzet[] = [];
  if (kullanilan.length) {
    const kesim = sonNo + 1;
    const ek = (no: number) => kullanilan.map((e) => etkenDeger(e, no, kesim, true, yb));
    const tam = modelKur(seri, dongu, mevsimli, ek) ?? modelKur(seri, dongu, false, ek);
    etkenler = kullanilan.map((e, j) => {
      const deger = seri.map((s) => e.gecmis.get(s.no) ?? 0).sort((a, b) => a - b);
      const q = (p: number) => deger[Math.min(deger.length - 1, Math.floor(p * deger.length))];
      const varsayim: EtkenOzet["varsayim"] =
        e.tur !== "kolon"
          ? "takvim"
          : ileri.some((no) => e.plan.has(no))
            ? "plan"
            : e.mevsimlik
              ? ileri.every((no) => [1, 2, 3].some((k) => e.gecmis.has(no - k * yb)))
                ? "gecenYil"
                : e.ikili
                  ? "sifir"
                  : "ortalama"
              : "son";
      return {
        ad: e.ad,
        tur: e.tur,
        ikili: e.ikili,
        b: tam?.ekKatsayi[j]?.b ?? 0,
        p: tam?.ekKatsayi[j]?.p ?? 1,
        log: tam?.log ?? false,
        q1: q(0.25),
        q3: q(0.75),
        varsayim,
        sonDeger: etkenDeger(e, ileri[0], kesim, true, yb),
      };
    });
  }
  const elenenEtkenler =
    modelAdi === "egilim" || modelAdi === "etkenli"
      ? etkenAday.filter((e) => !kullanilan.includes(e)).map((e) => e.ad)
      : [];

  // Hafıza özeti: tam veriyle en benzer geçmiş dönemler ve sonraki (en çok 3) dönemde ne oldu.
  let benzer: Benzerlik | null = null;
  {
    const a = analogDizi(seri);
    const es = analogBul(a.s, PENCERE, 3, ufuk);
    if (es.length) {
      const len = a.s.length;
      const buyume = (v: number) => (a.log ? Math.exp(v) - 1 : null);
      benzer = {
        pencere: PENCERE,
        yillikla: !!a.L,
        yillikSimdi: a.L ? buyume(a.s[len - 1]) : null,
        eslesmeler: es.map((e) => {
          const adim = Math.min(3, len - 1 - e.son);
          const once = a.noktalar[e.son];
          const sonra = a.noktalar[e.son + adim];
          return {
            bas: a.noktalar[e.son - PENCERE + 1].etiket,
            son: once.etiket,
            benzerlik: e.uzaklik,
            sonraki: !a.L && adim > 0 && once.y !== 0 ? sonra.y / once.y - 1 : null,
            sonrakiAdet: adim,
            yillikOnce: a.L ? buyume(a.s[e.son]) : null,
            yillikSonra: a.L && adim > 0 ? buyume(a.s[e.son + adim]) : null,
          };
        }),
      };
    }
  }

  // Geçen dönemin tahmini tuttu mu? Son dönem hariç veriyle, kazanan yöntemle son dönem tahmin edilir.
  let sonKontrol = null;
  if (yontem === "model" && n - 1 >= 6) {
    const p = tahminEt(modelAdi, seri.slice(0, n - 1), [sonNo], false)?.[0];
    if (p) sonKontrol = { etiket: seri[n - 1].etiket, gercek: seri[n - 1].y, tahmin: p.orta, alt: p.alt80, ust: p.ust80 };
  }

  // Gelecek dönem, geçen yılın aynı dönemiyle.
  const gecen = seri.find((s) => s.no === ileri[0] - yb);
  const yillik = gecen && gecen.y !== 0 ? { etiket: gecen.etiket, gecenYil: gecen.y, oran: tahmin[0].orta / gecen.y - 1 } : null;

  const egim = md.egim;
  const tDeger = egim.se > 0 ? egim.b / egim.se : 0;
  const egilim = {
    donemde: md.log ? (Math.exp(egim.b) - 1) * 100 : egim.b,
    yilda: md.log && yb > 1 ? (Math.exp(egim.b * yb) - 1) * 100 : null,
    yuzdeMi: md.log,
    p: tIkiKuyrukP(tDeger, egim.df),
  };

  const senaryo = {
    kotu: tahmin.reduce((t, p) => t + p.alt80, 0),
    orta: tahmin.reduce((t, p) => t + p.orta, 0),
    iyi: tahmin.reduce((t, p) => t + p.ust80, 0),
    adet: tahmin.length,
  };
  if (ortalamayla) {
    senaryo.kotu /= tahmin.length;
    senaryo.orta /= tahmin.length;
    senaryo.iyi /= tahmin.length;
  }

  return {
    durum: "tamam",
    kolonAdi,
    zamanAdi: tablo.kolonlar[zK],
    donem,
    ortalamayla,
    birlesti,
    seri,
    tahmin,
    mevsimli,
    mevsimYetmedi,
    egilim,
    yontem,
    modelAdi,
    safAd,
    deneme,
    yarisma,
    etkenler,
    elenenEtkenler,
    benzer,
    sonKontrol,
    yillik,
    senaryo,
    eksikDonem,
  };
}
