/*
 * Hyzer piyasa okuması (tarayıcıda): /api/piyasa'dan gelen açık kaynak serileri kullanıcının
 * zaman serisiyle karşılaştırır. Kullanıcının verisi sunucuya gitmez.
 * - Şu an: her serinin son değeri, son 3 ay ve son 1 yıldaki değişimi.
 * - Bağ: kullanıcının değişimiyle piyasanın değişimi arasında 0-3 dönem gecikmeli ilişki (değişimler
 *   karşılaştırılır; ikisi de enflasyonla yükseldiği için düzeyler karşılaştırılmaz).
 * - Piyasa hafızası: piyasa serisinin son 6 ayına en çok benzeyen geçmiş dönemler ve sonrasında
 *   hem piyasada hem kullanıcının verisinde ne olduğu.
 */
import { analogBul, type DonemTuru, type SeriNokta } from "./gelecek";
import { tIkiKuyrukP } from "./istatistik";
import type { AylikSeri, PiyasaYaniti } from "./piyasaKaynak";

const AY_KISA = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

export type PiyasaDurum = {
  kod: string;
  ad: string;
  kaynak: string;
  tur: AylikSeri["tur"];
  son: number;
  sonEtiket: string;
  /** Son 3 dönemdeki değişim: fiyat/endekste oran, faizde puan. */
  ucDonem: number | null;
  /** Son 12 aydaki değişim. */
  yillik: number | null;
};
export type PiyasaBag = {
  ad: string;
  tur: AylikSeri["tur"];
  gecikme: number;
  r: number;
  adet: number;
  /** Piyasada %10 (faizde 1 puan) değişime karşılık kullanıcının değişimi (oran). */
  etki: number;
  /** Son dönemde piyasada olan değişim ve bunun bağa göre kullanıcıya olası etkisi. */
  sonDegisim: number;
  olasiEtki: number;
};
export type PiyasaAnalog = {
  ad: string;
  eslesmeler: { bas: string; son: string; piyasaSonra: number; bizimOnce: number | null; bizimSonra: number | null }[];
  /** bizim* değerleri yıllık büyüme mü (mevsimli), yoksa düzey değişimi mi. */
  yillikla: boolean;
};
export type PiyasaOkuma = {
  durum: PiyasaDurum[];
  baglar: PiyasaBag[];
  analog: PiyasaAnalog | null;
  /** Kullanıcının son yıllık büyümesi ve aynı dönemin yıllık enflasyonu. */
  reel: { buyume: number; enflasyon: number; kaynak: string; donem: string } | null;
  yillik: PiyasaYaniti["yillik"];
  haberler: PiyasaYaniti["haberler"];
  notlar: string[];
};

/** Sütun adından sektör anahtarı (sunucudaki KONULAR ile aynı adlar). */
export function konuBul(ad: string): string {
  const s = ad.toLocaleLowerCase("tr");
  if (/kargo|paket|teslim|lojistik|araç|rota|depo/.test(s)) return "lojistik";
  if (/restoran|misafir|masa|rezervasyon|otel|konuk/.test(s)) return "restoran";
  if (/hasta|klinik|doktor|muayene|randevu/.test(s)) return "saglik";
  if (/üretim|fabrika|vardiya|arıza|adet/.test(s)) return "sanayi";
  if (/reklam|tıklama|aday|kampanya|gösterim/.test(s)) return "reklam";
  if (/sipariş|e-ticaret|iade|sepet/.test(s)) return "eticaret";
  if (/abonelik|yinelenen|mrr|arr|demo|lisans/.test(s)) return "yazilim";
  if (/çağrı|arama|destek/.test(s)) return "hizmet";
  if (/satış|ciro|gelir|hasılat/.test(s)) return "perakende";
  return "genel";
}

const ayNo = (ay: string) => +ay.slice(0, 4) * 12 + +ay.slice(5, 7) - 1;
const ayEtiket = (no: number) => `${AY_KISA[((no % 12) + 12) % 12]} ${Math.floor(no / 12)}`;

/** Piyasa serisini kullanıcının dönemine (ay ya da çeyrek) çevirir. */
function donemle(s: AylikSeri, donem: DonemTuru): Map<number, number> {
  const ay = new Map(s.nokta.map((p) => [ayNo(p.ay), p.y]));
  if (donem === "ay") return ay;
  const k = new Map<number, number[]>();
  for (const [no, v] of ay) {
    const c = Math.floor(no / 12) * 4 + Math.floor((no % 12) / 3);
    k.set(c, [...(k.get(c) ?? []), v]);
  }
  return new Map([...k].map(([c, l]) => [c, l.reduce((a, b) => a + b, 0) / l.length]));
}

const logMu = (t: AylikSeri["tur"]) => t !== "oran";

function korelasyon(a: number[], b: number[]) {
  const n = a.length;
  const ma = a.reduce((t, v) => t + v, 0) / n;
  const mb = b.reduce((t, v) => t + v, 0) / n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    sab += (a[i] - ma) * (b[i] - mb);
    saa += (a[i] - ma) ** 2;
    sbb += (b[i] - mb) ** 2;
  }
  if (!saa || !sbb) return null;
  return { r: sab / Math.sqrt(saa * sbb), egim: sab / sbb };
}

export function piyasaOku(
  yanit: PiyasaYaniti,
  seri: SeriNokta[],
  donem: DonemTuru,
  mevsimli: boolean,
): PiyasaOkuma {
  const yb = donem === "ceyrek" ? 4 : 12;
  const uygun = donem === "ay" || donem === "ceyrek";

  // ---- Şu an
  const durum: PiyasaDurum[] = yanit.seriler
    .filter((s) => s.nokta.length >= 2)
    .map((s) => {
      const l = s.nokta;
      const son = l[l.length - 1];
      const n = ayNo(son.ay);
      const bul = (k: number) => l.find((p) => ayNo(p.ay) === n - k)?.y;
      const fark = (o?: number) => (o === undefined ? null : s.tur === "oran" ? son.y - o : son.y / o - 1);
      return {
        kod: s.kod,
        ad: s.ad,
        kaynak: s.kaynak,
        tur: s.tur,
        son: son.y,
        sonEtiket: ayEtiket(n),
        ucDonem: fark(bul(3)),
        yillik: fark(bul(12)),
      };
    });

  // ---- Kullanıcının dizisi: log (pozitifse), mevsimliyse yıllık değişim, sonra değişimin değişimi.
  const log = seri.every((p) => p.y > 0);
  const f = (v: number) => (log ? Math.log(v) : v);
  const bizim = new Map(seri.map((p) => [p.no, f(p.y)]));
  const donustur = (m: Map<number, number>, L: number) => {
    const d = new Map<number, number>();
    for (const [no, v] of m) if (m.has(no - L)) d.set(no, v - m.get(no - L)!);
    return d;
  };
  const L = mevsimli ? yb : 1;
  const bizimD = donustur(bizim, L);
  const bizimDD = mevsimli ? donustur(bizimD, 1) : bizimD;

  // ---- Bağlar
  const baglar: PiyasaBag[] = [];
  if (uygun && log) {
    const maxGecikme = donem === "ay" ? 3 : 1;
    for (const s of yanit.seriler) {
      const m = donemle(s, donem);
      const mf = new Map([...m].map(([k, v]) => [k, logMu(s.tur) ? Math.log(v) : v]));
      const pD = donustur(mf, L);
      const pDD = mevsimli ? donustur(pD, 1) : pD;
      let enIyi: { lag: number; r: number; egim: number; n: number; p: number } | null = null;
      for (let lag = 0; lag <= maxGecikme; lag++) {
        const a: number[] = [];
        const b: number[] = [];
        for (const [no, v] of bizimDD)
          if (pDD.has(no - lag)) {
            a.push(v);
            b.push(pDD.get(no - lag)!);
          }
        if (a.length < 15) continue;
        const k = korelasyon(a, b);
        if (!k) continue;
        const t = k.r * Math.sqrt((a.length - 2) / Math.max(1e-12, 1 - k.r * k.r));
        const p = tIkiKuyrukP(t, a.length - 2);
        if (!enIyi || p < enIyi.p) enIyi = { lag, r: k.r, egim: k.egim, n: a.length, p };
      }
      // Birden çok gecikme denendiği için eşik sıkılaştırılır.
      if (!enIyi || enIyi.p >= 0.05 / (maxGecikme + 1)) continue;
      const birim = logMu(s.tur) ? Math.log(1.1) : 1;
      // Son değişim: piyasanın son 3 dönemdeki değişimi (log ya da puan).
      const anahtarlar = [...mf.keys()].sort((x, y) => x - y);
      const sonNo = anahtarlar[anahtarlar.length - 1];
      const ucOnce = mf.get(sonNo - (donem === "ay" ? 3 : 1));
      const sonDeg = ucOnce === undefined ? 0 : mf.get(sonNo)! - ucOnce;
      baglar.push({
        ad: s.ad,
        tur: s.tur,
        gecikme: enIyi.lag,
        r: enIyi.r,
        adet: enIyi.n,
        etki: Math.exp(enIyi.egim * birim) - 1,
        sonDegisim: logMu(s.tur) ? Math.exp(sonDeg) - 1 : sonDeg,
        olasiEtki: Math.exp(enIyi.egim * sonDeg) - 1,
      });
    }
    baglar.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
  }

  // ---- Piyasa hafızası: en uzun fiyat serisi (genelde dolar kuru).
  let analog: PiyasaAnalog | null = null;
  const ana = yanit.seriler.filter((s) => s.tur === "fiyat").sort((a, b) => b.nokta.length - a.nokta.length)[0];
  if (ana && ana.nokta.length >= 24) {
    const sira = ana.nokta.map((p) => ({ no: ayNo(p.ay), v: Math.log(p.y) }));
    // Kur gibi serilerde ana eğilim enflasyondur; benzerlik aylık değişimlerin şekline göre aranır.
    const s = sira.map((p) => p.v);
    const es = analogBul(s, 6, 3, 3);
    const bizimDeger = (ayNoV: number) => {
      const no = donem === "ay" ? ayNoV : Math.floor(ayNoV / 12) * 4 + Math.floor((ayNoV % 12) / 3);
      return mevsimli ? bizimD.get(no) : bizim.get(no);
    };
    const adim = 3;
    const eslesmeler = es
      .filter((e) => e.son + adim < s.length)
      .map((e) => {
        const once = bizimDeger(sira[e.son].no);
        const sonra = bizimDeger(sira[e.son + adim].no);
        const cevir = (v?: number) => (v === undefined ? null : log ? Math.exp(v) - 1 : v);
        return {
          bas: ayEtiket(sira[e.son - 5].no),
          son: ayEtiket(sira[e.son].no),
          piyasaSonra: Math.exp(s[e.son + adim] - s[e.son]) - 1,
          bizimOnce: mevsimli ? cevir(once) : null,
          bizimSonra:
            once === undefined || sonra === undefined
              ? null
              : mevsimli
                ? cevir(sonra)
                : log
                  ? Math.exp(sonra - once) - 1
                  : sonra - once,
        };
      });
    if (eslesmeler.length) analog = { ad: ana.ad, eslesmeler, yillikla: mevsimli };
  }

  // ---- Reel büyüme: kullanıcının son yıllık büyümesi ile aynı ayın yıllık enflasyonu.
  let reel: PiyasaOkuma["reel"] = null;
  const sonBiz = seri[seri.length - 1];
  const gecenYil = seri.find((p) => p.no === sonBiz.no - yb);
  if (uygun && gecenYil && gecenYil.y > 0 && sonBiz.y > 0) {
    const buyume = sonBiz.y / gecenYil.y - 1;
    const tufe = yanit.seriler.find((s) => s.kod === "TP.FG.J0");
    if (tufe) {
      const m = donemle(tufe, donem);
      const a = m.get(sonBiz.no);
      const b = m.get(sonBiz.no - yb);
      if (a && b) reel = { buyume, enflasyon: a / b - 1, kaynak: "TCMB EVDS", donem: sonBiz.etiket };
    }
    if (!reel) {
      const db = yanit.yillik.find((y) => y.ad.startsWith("Yıllık enflasyon"));
      if (db) reel = { buyume, enflasyon: db.deger / 100, kaynak: `Dünya Bankası, ${db.yil}`, donem: sonBiz.etiket };
    }
  }

  return { durum, baglar: baglar.slice(0, 3), analog, reel, yillik: yanit.yillik, haberler: yanit.haberler, notlar: yanit.notlar };
}
