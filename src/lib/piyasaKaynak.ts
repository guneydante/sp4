/*
 * Açık kaynak piyasa verisi (yalnızca sunucuda çalışır, /api/piyasa kullanır).
 * - Frankfurter (Avrupa Merkez Bankası kurları): dolar ve euro kuru, anahtarsız.
 * - TCMB EVDS: TÜFE, fonlama faizi, tüketici güveni. Vercel'de EVDS_API_KEY varsa.
 * - Dünya Bankası: Türkiye'nin yıllık enflasyonu, büyümesi, işsizliği, anahtarsız.
 * - Haber gündemi: Google Haberler RSS (Türkçe, son 7 gün), yanıt vermezse GDELT; sektöre göre sıralanır.
 * Sonuçlar "use cache" ile saatlerce saklanır; kaynak çökerse o parça boş döner, diğerleri gelir.
 */
import { cacheLife } from "next/cache";

export type AylikSeri = {
  kod: string;
  ad: string;
  kaynak: string;
  /** "yuzde" olan seriler (faiz, güven endeksi) farkla, diğerleri yüzde değişimle yorumlanır. */
  tur: "fiyat" | "endeks" | "oran";
  nokta: { ay: string; y: number }[];
};
export type YillikDeger = { ad: string; kaynak: string; yil: string; deger: number };
export type Haber = { baslik: string; url: string; kaynak: string; tarih: string };
export type PiyasaYaniti = {
  seriler: AylikSeri[];
  yillik: YillikDeger[];
  haberler: Haber[];
  notlar: string[];
  zaman: string;
};

/** Sektör anahtarları: istemci yalnızca bunlardan birini isteyebilir (açık vekil olmasın diye). */
export const KONULAR: Record<string, string> = {
  genel: "",
  perakende: "perakende OR mağaza OR tüketici",
  lojistik: "kargo OR lojistik OR taşımacılık",
  restoran: "restoran OR turizm OR gıda",
  saglik: "sağlık OR hastane OR ilaç",
  sanayi: "sanayi OR üretim OR ihracat",
  reklam: "reklam OR pazarlama OR dijital",
  eticaret: "e-ticaret OR online alışveriş",
  yazilim: "yazılım OR teknoloji OR girişim",
  hizmet: "müşteri hizmetleri OR çağrı merkezi OR istihdam",
  satis: "satış OR tüketici OR talep",
};

const ZAMAN_ASIMI = 8000;

async function getir(url: string, basliklar?: Record<string, string>): Promise<unknown> {
  const c = new AbortController();
  const z = setTimeout(() => c.abort(), ZAMAN_ASIMI);
  try {
    const r = await fetch(url, { headers: { Accept: "application/json", ...basliklar }, signal: c.signal });
    if (!r.ok) throw new Error(`${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(z);
  }
}

/** Günlük değerlerden aylık ortalama. */
function ayliga(gunluk: [string, number][]): { ay: string; y: number }[] {
  const k = new Map<string, number[]>();
  for (const [t, v] of gunluk) {
    const ay = t.slice(0, 7);
    k.set(ay, [...(k.get(ay) ?? []), v]);
  }
  return [...k.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([ay, l]) => ({ ay, y: l.reduce((a, b) => a + b, 0) / l.length }));
}

/** Tek kur serisi. Hata fırlatır; böylece başarısız yanıt önbelleğe girmez. */
async function kurSeri(para: "USD" | "EUR", bas: string, bugun: string): Promise<AylikSeri> {
  "use cache";
  cacheLife("hours");
  const j = (await getir(`https://api.frankfurter.dev/v1/${bas}..${bugun}?base=${para}&symbols=TRY`)) as {
    rates: Record<string, { TRY?: number }>;
  };
  const gunluk = Object.entries(j.rates ?? {})
    .filter(([, v]) => typeof v.TRY === "number")
    .map(([t, v]) => [t, v.TRY!] as [string, number]);
  if (!gunluk.length) throw new Error("bos");
  return {
    kod: `${para}TRY`,
    ad: para === "USD" ? "Dolar kuru" : "Euro kuru",
    kaynak: "Avrupa Merkez Bankası (Frankfurter)",
    tur: "fiyat",
    nokta: ayliga(gunluk),
  };
}

export async function kurlar(bas: string, bugun: string): Promise<AylikSeri[]> {
  const l = await Promise.allSettled([kurSeri("USD", bas, bugun), kurSeri("EUR", bas, bugun)]);
  return l.flatMap((x) => (x.status === "fulfilled" ? [x.value] : []));
}

// TÜİK 2026'da TÜFE'yi 2025=100 bazına geçirdi: eski seri (TP.FG.J0, 2003=100) Ocak 2026'da durdu,
// yenisi TP.TUKFIY2025.GENEL. İkisi ortak aylarda oranlanıp tek seri ("TUFE") yapılır.
const TUFE_ESKI = { kod: "TP.FG.J0", ad: "Tüketici fiyatları (TÜFE)", tur: "endeks" as const };
const TUFE_YENI = { kod: "TP.TUKFIY2025.GENEL", ad: "Tüketici fiyatları (TÜFE)", tur: "endeks" as const };

const EVDS_SERILER: { kod: string; ad: string; tur: AylikSeri["tur"] }[] = [
  { kod: "TP.APIFON4", ad: "TCMB fonlama faizi", tur: "oran" },
  { kod: "TP.TG2.Y01", ad: "Tüketici güveni", tur: "endeks" },
];

/** EVDS tarihleri: "2024-1", "2024-01", "01-01-2024". */
function evdsAy(t: string): string | null {
  let m = t.match(/^(\d{4})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}`;
  m = t.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}`;
  return null;
}

async function evdsSeri(
  s: (typeof EVDS_SERILER)[number],
  bas: string,
  bitis: string,
  anahtar: string,
): Promise<AylikSeri> {
  "use cache";
  cacheLife("hours");
  const [y, a, g] = bas.split("-");
  const url = `https://evds3.tcmb.gov.tr/igmevdsms-dis/series=${s.kod}&frequency=5&aggregationTypes=avg&startDate=${g}-${a}-${y}&endDate=${bitis}&type=json`;
  const j = (await getir(url, { key: anahtar })) as { items?: Record<string, string | number | null>[] };
  const alan = s.kod.replace(/\./g, "_");
  const nokta = (j.items ?? [])
    .map((it) => ({ ay: evdsAy(String(it.Tarih ?? "")), y: Number(it[alan]) }))
    .filter((p): p is { ay: string; y: number } => !!p.ay && isFinite(p.y) && p.y !== 0);
  if (nokta.length < 6) throw new Error("bos");
  return { kod: s.kod, ad: s.ad, kaynak: "TCMB EVDS", tur: s.tur, nokta };
}

export async function evds(bas: string, bugun: string, anahtar: string): Promise<AylikSeri[]> {
  const [y, a, g] = bugun.split("-");
  const bitis = `${g}-${a}-${y}`;
  const [eski, yeni, ...digerleri] = await Promise.allSettled(
    [TUFE_ESKI, TUFE_YENI, ...EVDS_SERILER].map((s) => evdsSeri(s, bas, bitis, anahtar)),
  );
  const l = digerleri.flatMap((x) => (x.status === "fulfilled" ? [x.value] : []));
  const tufe = tufeBirlestir(
    eski.status === "fulfilled" ? eski.value : null,
    yeni.status === "fulfilled" ? yeni.value : null,
  );
  return tufe ? [tufe, ...l] : l;
}

/** Eski ve yeni bazlı TÜFE'yi en son ortak ayda oranlayarak birleştirir. */
function tufeBirlestir(eski: AylikSeri | null, yeni: AylikSeri | null): AylikSeri | null {
  const sonuc = (nokta: { ay: string; y: number }[], kaynak = "TCMB EVDS"): AylikSeri => ({
    kod: "TUFE",
    ad: "Tüketici fiyatları (TÜFE)",
    kaynak,
    tur: "endeks",
    nokta,
  });
  if (!yeni) return eski ? sonuc(eski.nokta) : null;
  if (!eski) return sonuc(yeni.nokta);
  const yh = new Map(yeni.nokta.map((p) => [p.ay, p.y]));
  const ortak = eski.nokta.filter((p) => yh.has(p.ay));
  if (!ortak.length) return sonuc(yeni.nokta);
  const bag = ortak[ortak.length - 1];
  const k = yh.get(bag.ay)! / bag.y;
  const ilkYeni = yeni.nokta[0].ay;
  return sonuc([...eski.nokta.filter((p) => p.ay < ilkYeni).map((p) => ({ ay: p.ay, y: p.y * k })), ...yeni.nokta]);
}

const DB_GOSTERGE: [string, string][] = [
  ["FP.CPI.TOTL.ZG", "Yıllık enflasyon (%)"],
  ["NY.GDP.MKTP.KD.ZG", "Ekonomik büyüme (%)"],
  ["SL.UEM.TOTL.ZS", "İşsizlik oranı (%)"],
];

async function dbGosterge(kod: string, ad: string): Promise<YillikDeger> {
  "use cache";
  cacheLife("days");
  const j = (await getir(`https://api.worldbank.org/v2/country/TUR/indicator/${kod}?format=json&mrnev=1`)) as [
    unknown,
    { date: string; value: number | null }[] | null,
  ];
  const d = j?.[1]?.[0];
  if (!d || typeof d.value !== "number") throw new Error("bos");
  return { ad, kaynak: "Dünya Bankası", yil: d.date, deger: d.value };
}

export async function dunyaBankasi(): Promise<YillikDeger[]> {
  const l = await Promise.allSettled(DB_GOSTERGE.map(([k, a]) => dbGosterge(k, a)));
  return l.flatMap((x) => (x.status === "fulfilled" ? [x.value] : []));
}

export async function gundem(konu: string): Promise<Haber[]> {
  // Önce Google Haberler RSS (Türkçe kaynaklarda daha dolu), yanıt yoksa GDELT.
  try {
    return await gundemRss(konu);
  } catch {
    try {
      return await gundemCek(konu);
    } catch {
      return [];
    }
  }
}

const varlik = (t: string) =>
  t
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

/** Google Haberler RSS (Türkçe, son 7 gün). */
async function gundemRss(konu: string): Promise<Haber[]> {
  "use cache";
  cacheLife("hours");
  const ek = KONULAR[konu] ?? "";
  const sorgu = `(ekonomi OR enflasyon OR faiz OR kur${ek ? ` OR ${ek}` : ""}) when:7d`;
  const c = new AbortController();
  const z = setTimeout(() => c.abort(), ZAMAN_ASIMI);
  let xml: string;
  try {
    const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(sorgu)}&hl=tr&gl=TR&ceid=TR:tr`, {
      signal: c.signal,
    });
    if (!r.ok) throw new Error(`${r.status}`);
    xml = await r.text();
  } finally {
    clearTimeout(z);
  }
  const sektor = ek ? new RegExp(ek.split(" OR ").map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "")).join("|"), "i") : null;
  const l: Haber[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const al = (etiket: string) => varlik(m[1].match(new RegExp(`<${etiket}[^>]*>([\\s\\S]*?)</${etiket}>`))?.[1] ?? "");
    const kaynak = al("source");
    let baslik = al("title");
    if (kaynak && baslik.endsWith(` - ${kaynak}`)) baslik = baslik.slice(0, -(kaynak.length + 3));
    const url = al("link");
    const t = new Date(al("pubDate"));
    if (!baslik || !url.startsWith("https://")) continue;
    l.push({ baslik, url, kaynak: kaynak || "Google Haberler", tarih: isNaN(+t) ? "" : t.toISOString().slice(0, 10) });
  }
  if (sektor) l.sort((a, b) => Number(sektor.test(b.baslik)) - Number(sektor.test(a.baslik)));
  if (!l.length) throw new Error("bos");
  return l.slice(0, 8);
}

async function gundemCek(konu: string): Promise<Haber[]> {
  "use cache";
  cacheLife("hours");
  const ek = KONULAR[konu] ?? "";
  const sorgu = `(ekonomi OR enflasyon OR faiz OR kur${ek ? ` OR ${ek}` : ""}) sourcelang:turkish`;
  {
    const j = (await getir(
      `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(sorgu)}&mode=artlist&maxrecords=40&format=json&timespan=7d&sort=datedesc`,
    )) as { articles?: { title: string; url: string; domain: string; seendate: string }[] };
    const gorulen = new Set<string>();
    const sektor = ek ? new RegExp(ek.split(" OR ").map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "")).join("|"), "i") : null;
    const l = (j.articles ?? [])
      .filter((a) => a.title && a.url.startsWith("https://"))
      .filter((a) => {
        const k = a.title.toLocaleLowerCase("tr").slice(0, 60);
        if (gorulen.has(k)) return false;
        gorulen.add(k);
        return true;
      })
      .map((a) => ({
        baslik: a.title.trim(),
        url: a.url,
        kaynak: a.domain,
        tarih: `${a.seendate.slice(0, 4)}-${a.seendate.slice(4, 6)}-${a.seendate.slice(6, 8)}`,
      }));
    // Sektörle ilgili başlıklar öne.
    if (sektor) l.sort((a, b) => Number(sektor.test(b.baslik)) - Number(sektor.test(a.baslik)));
    if (!l.length) throw new Error("bos");
    return l.slice(0, 8);
  }
}
