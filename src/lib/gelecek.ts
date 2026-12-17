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
 * Hepsi tarayıcıda hesaplanır.
 */
import { ekk, tIkiKuyrukP, tKritik } from "./istatistik";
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
      safAd: string;
      deneme: { k: number; modelHata: number; safHata: number; icinde: number } | null;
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
};

/** Log ölçekte (sayılar pozitifse) eğilim + mevsim etkisi. */
function modelKur(seri: SeriNokta[], dongu: number, mevsimli: boolean): Model | null {
  const n = seri.length;
  const log = seri.every((s) => s.y > 0);
  const t0 = seri[0].no;
  const satir = (no: number) => {
    const r = [1, no - t0];
    if (mevsimli) for (let k = 1; k < dongu; k++) r.push(((no % dongu) + dongu) % dongu === k ? 1 : 0);
    return r;
  };
  const X = seri.map((s) => satir(s.no));
  const p = X[0].length;
  if (n - p < 3) return null;
  const y = seri.map((s) => (log ? Math.log(s.y) : s.y));
  const e = ekk(X, y);
  if (!e) return null;
  const df = n - p;
  const s2 = e.sse / df;
  return {
    log,
    q80: tKritik(0.2, df),
    q95: tKritik(0.05, df),
    egim: { b: e.beta[1], se: Math.sqrt(s2 * e.xtxTers[1][1]), df },
    tahmin: (no) => {
      const x = satir(no);
      const m = x.reduce((t, v, j) => t + v * e.beta[j], 0);
      let q = 0;
      for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) q += x[a] * e.xtxTers[a][b] * x[b];
      return { m, se: Math.sqrt(s2 * (1 + q)) };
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

export function gelecekTahmini(tablo: Tablo, yK: number, zK = zamanKolonu(tablo)): GelecekSonuc {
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
  const mevsimOlabilir = dongu > 1 && n >= 2 * dongu && n - (dongu + 1) >= 6;
  const mevsimYetmedi = dongu > 1 && !mevsimOlabilir && donem !== "gun";
  const ufuk = Math.max(1, Math.min(UFUK[donem], Math.floor(n / 2)));

  // Hangi model? Mevsimli dene; kurulamazsa sadece eğilim.
  let mevsimli = mevsimOlabilir;
  let md = modelKur(seri, dongu, mevsimli);
  if (!md && mevsimli) {
    mevsimli = false;
    md = modelKur(seri, dongu, false);
  }
  if (!md) return { durum: "yetersiz", kolonAdi, neden: "Veriye tahmin çizgisi oturtulamadı." };

  // Geriye dönük deneme: son k dönem saklanır, öncesiyle tahmin edilip gerçekle karşılaştırılır.
  let deneme: { k: number; modelHata: number; safHata: number; icinde: number } | null = null;
  const k = Math.min(ufuk, Math.max(2, Math.floor(n / 4)));
  const egitim = seri.slice(0, n - k);
  const test = seri.slice(n - k);
  const dMd = egitim.length >= 6 ? modelKur(egitim, dongu, mevsimli) : null;
  if (dMd) {
    let mh = 0;
    let sh = 0;
    let icinde = 0;
    for (const s of test) {
      const p = noktaYap(dMd, s.no, donem);
      mh += hata(s.y, p.orta);
      sh += hata(s.y, safTahmin(egitim, s.no, dongu, mevsimli));
      if (s.y >= p.alt80 && s.y <= p.ust80) icinde++;
    }
    deneme = { k, modelHata: (mh / k) * 100, safHata: (sh / k) * 100, icinde };
  }
  const yontem: "model" | "saf" = deneme && deneme.modelHata > deneme.safHata * 1.1 ? "saf" : "model";
  const safAd = mevsimli ? `“geçen yılın aynı ${IYELIK[donem]} olur”` : `“son ${TAMLAYAN[donem]} aynısı olur”`;

  const sonNo = seri[n - 1].no;
  const ileri = Array.from({ length: ufuk }, (_, i) => sonNo + i + 1);
  let tahmin: TahminNokta[];
  if (yontem === "model") tahmin = ileri.map((no) => noktaYap(md!, no, donem));
  else {
    // Saf tahminin aralığı, geçmişte aynı saf tahminin yaptığı hatalardan.
    const log = seri.every((s) => s.y > 0);
    const hatalar: number[] = [];
    for (let i = 1; i < n; i++) {
      const p = safTahmin(seri.slice(0, i), seri[i].no, dongu, mevsimli);
      if (log && p > 0) hatalar.push(Math.log(seri[i].y / p));
      else if (!log) hatalar.push(seri[i].y - p);
    }
    const sd = Math.sqrt(hatalar.reduce((t, v) => t + v * v, 0) / Math.max(1, hatalar.length - 1));
    tahmin = ileri.map((no, i) => {
      const orta = safTahmin(seri, no, dongu, mevsimli);
      const s = sd * Math.sqrt(mevsimli ? Math.ceil((i + 1) / dongu) : i + 1);
      const c = (z: number) => (log ? orta * Math.exp(z * s) : orta + z * s);
      return { no, etiket: donemEtiketi(no, donem), orta, alt80: c(-1.2816), ust80: c(1.2816), alt95: c(-1.96), ust95: c(1.96) };
    });
  }

  // Geçen dönemin tahmini tuttu mu? Son dönem hariç veriyle son dönem tahmin edilir.
  let sonKontrol = null;
  const oncekiMd = n - 1 >= 6 ? modelKur(seri.slice(0, n - 1), dongu, mevsimli) : null;
  if (oncekiMd && yontem === "model") {
    const p = noktaYap(oncekiMd, sonNo, donem);
    sonKontrol = { etiket: seri[n - 1].etiket, gercek: seri[n - 1].y, tahmin: p.orta, alt: p.alt80, ust: p.ust80 };
  }

  // Gelecek dönem, geçen yılın aynı dönemiyle.
  const yb = YIL_BOYU[donem];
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
    safAd,
    deneme,
    sonKontrol,
    yillik,
    senaryo,
    eksikDonem,
  };
}
