/*
 * "Raporu indir": analizi 16:9 slayt sunumu olarak (PDF) indirir.
 * Her slaytta tek bir bulgu ve verideki sütunlara dayanan "neden" açıklaması var.
 * Hepsi tarayıcıda üretilir, hiçbir yere gönderilmez.
 */
import { logoTuvaleCiz, SP4_BOY, SP4_GEN } from "@/components/SP4Logo";
import type { Icgoru } from "./icgoru";
import { ortalama, regresyon, tKritik } from "./istatistik";
import {
  adSadele,
  birimAl,
  bulunma,
  cogul,
  degerYaz,
  farkYaz,
  guzelAdim,
  kucuk,
  nedenAnalizi,
  yaz,
  type Etken,
  type NedenAnalizi,
  type Satir,
  type SatirAciklama,
} from "./nedenler";
import { dosyaIndir, fontlariYukle, grafikResmi } from "./rapor";
import { sayiOku, type Tablo } from "./veri";
import type { MarkaBilgi } from "@/components/RaporAyarlari";
import { tahminMetinleri } from "@/components/GelecekTahmini";
import { DONEM_ADI, GELECEK_ADI, type GelecekSonuc } from "./gelecek";
import { KANIT_ADI, type Kanit } from "./icgoru";
import { birimCoz } from "./nedenler";

type PDF = import("jspdf").jsPDF;

export type SunumGirdi = {
  tablo: Tablo;
  satirlar: Satir[];
  xK: number;
  yK: number;
  grupK: number;
  etiketK: number;
  sayisalKolonlar: number[];
  icgoruler: Icgoru[];
  kaynak: string;
  svg: SVGSVGElement | null;
  /** Kapak için marka adı, logosu ve dönem (Raporu indir penceresinden). */
  marka?: MarkaBilgi;
  /** Zaman sütunu varsa gelecek tahmini. */
  gelecek?: GelecekSonuc;
};

type TahminTamam = Extract<GelecekSonuc, { durum: "tamam" }>;

/** Tahmin tutarları: sahte kesinlik olmasın diye 3 anlamlı basamak ya da "9,95 milyon ₺". */
function tutarYaz(v: number, birim: string): string {
  if (birim === "%") return `%${yaz(v, 1)}`;
  const { carpan, ek } = birimCoz(birim);
  const tam = v * carpan;
  const a = Math.abs(tam);
  const son = ek ? ` ${ek}` : "";
  if (a >= 1e9) return `${yaz(tam / 1e9, 2)} milyar${son}`;
  if (a >= 1e6) return `${yaz(tam / 1e6, 2)} milyon${son}`;
  if (a >= 1000) {
    const k = 10 ** (Math.floor(Math.log10(a)) - 2);
    return `${yaz(Math.round(tam / k) * k, 0)}${son}`;
  }
  return `${yaz(tam, a >= 100 ? 0 : 1)}${son}`;
}

/** Geçen raporla kıyas için tarayıcıda saklanan kısa özet (KVKK metninde yazıyor). */
const GECMIS = "sp4-rapor-gecmis";
type RaporOzeti = {
  tarih: string;
  n: number;
  toplam: number;
  ortalama: number;
  getiri: number | null;
  tahmin: { no: number; etiket: string; orta: number; alt: number; ust: number } | null;
  /** Aynı gün içinde tekrar indirilirse karşılaştırma, bir önceki günün raporuyla yapılır. */
  once?: RaporOzeti;
};
const BIR_GUN = 20 * 3600 * 1000;
const eski = (o: RaporOzeti) => Date.now() - new Date(o.tarih).getTime() > BIR_GUN;
function gecmisOku(anahtar: string): RaporOzeti | null {
  try {
    const t = JSON.parse(localStorage.getItem(GECMIS) ?? "{}") as Record<string, RaporOzeti>;
    const o = t[anahtar];
    if (!o) return null;
    return eski(o) ? o : (o.once ?? null);
  } catch {
    return null;
  }
}
function gecmisYaz(anahtar: string, o: RaporOzeti) {
  try {
    const t = JSON.parse(localStorage.getItem(GECMIS) ?? "{}") as Record<string, RaporOzeti>;
    const son = t[anahtar];
    if (son) {
      const once = eski(son) ? { ...son, once: undefined } : son.once;
      if (once) o.once = once;
    }
    t[anahtar] = o;
    // En fazla 30 analiz saklanır, en eskisi silinir.
    const anahtarlar = Object.keys(t).sort((a, b) => t[a].tarih.localeCompare(t[b].tarih));
    while (anahtarlar.length > 30) delete t[anahtarlar.shift()!];
    localStorage.setItem(GECMIS, JSON.stringify(t));
  } catch {
    /* depolama kapalıysa kıyas yapılmaz */
  }
}

// ---------- Görünüm ----------

const W = 960;
const H = 540;
const K = 56; // kenar boşluğu
const METIN = "#171a20";
const METIN_2 = "#5c5e62";
const METIN_3 = "#8e8e8e";
const AYRAC = "#e2e3e4";
const ZEMIN = "#f4f4f4";
const MAVI = "#3e6ae1";
const TURUNCU = "#e07b00";
const GECE = "#1c1c28";

type Tuval = { koyu: string; acik: string };

function logolar(): Tuval {
  const ciz = (renk: string) => {
    const c = document.createElement("canvas");
    c.width = SP4_GEN * 4 + 40;
    c.height = SP4_BOY * 4 + 40;
    logoTuvaleCiz(c.getContext("2d")!, 20, 20, SP4_BOY * 4, renk);
    return c.toDataURL("image/png");
  };
  return { koyu: ciz(METIN), acik: ciz("#ffffff") };
}

/** Kapak zemini: SP4 vitrinindeki lacivert sıvı metale yakın, yumuşak ışıklı koyu zemin. */
function kapakZemini(): string {
  const c = document.createElement("canvas");
  c.width = W * 2;
  c.height = H * 2;
  const g = c.getContext("2d")!;
  g.scale(2, 2);
  g.fillStyle = GECE;
  g.fillRect(0, 0, W, H);
  const isik = (x: number, y: number, r: number, renk: string) => {
    const d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, renk);
    d.addColorStop(1, "rgba(28,28,40,0)");
    g.fillStyle = d;
    g.fillRect(0, 0, W, H);
  };
  isik(760, 120, 520, "rgba(62,106,225,0.38)");
  isik(880, 470, 360, "rgba(140,160,230,0.20)");
  isik(120, 520, 420, "rgba(62,106,225,0.16)");
  // Sıvı metaldeki gibi bükülmüş ince bantlar
  g.globalAlpha = 0.07;
  g.strokeStyle = "#ffffff";
  for (let k = 0; k < 14; k++) {
    g.lineWidth = 1 + (k % 3);
    g.beginPath();
    for (let x = 0; x <= W; x += 8) {
      const y =
        300 + k * 22 + Math.sin(x / 140 + k * 0.5) * 38 + Math.sin(x / 61 + k) * 9 - x * 0.18;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  return c.toDataURL("image/jpeg", 0.9);
}

/** Satır satır yazı; yazının üst kenarı y'dedir. Kapladığı yüksekliği döner. */
function yazi(
  pdf: PDF,
  metin: string,
  x: number,
  y: number,
  genislik: number,
  boy: number,
  renk: string,
  kalin = false,
  satirAra = 1.32,
  hiza: "left" | "right" | "center" = "left",
): number {
  pdf.setFont("Inter", kalin ? "bold" : "normal");
  pdf.setFontSize(boy);
  pdf.setTextColor(renk);
  const satirlar = pdf.splitTextToSize(metin, genislik) as string[];
  satirlar.forEach((s, i) =>
    pdf.text(s, hiza === "right" ? x + genislik : hiza === "center" ? x + genislik / 2 : x, y + i * boy * satirAra, {
      baseline: "top",
      align: hiza,
    }),
  );
  return satirlar.length * boy * satirAra;
}

function yaziYuksekligi(pdf: PDF, metin: string, genislik: number, boy: number, kalin = false, satirAra = 1.32) {
  pdf.setFont("Inter", kalin ? "bold" : "normal");
  pdf.setFontSize(boy);
  return (pdf.splitTextToSize(metin, genislik) as string[]).length * boy * satirAra;
}

type Cerceve = { no: number; etiket: string; baslik: string; alt?: string; kanit?: Kanit };

/** Beyaz slayt: üstte bölüm etiketi ve logo, büyük başlık, altta kaynak ve sayfa. Başlığın bittiği y'yi döner. */
function slayt(pdf: PDF, logo: Tuval, c: Cerceve, renk = MAVI): number {
  pdf.addPage([W, H], "landscape");
  pdf.setFillColor("#ffffff");
  pdf.rect(0, 0, W, H, "F");
  pdf.setFillColor(renk);
  pdf.rect(K, 40, 22, 3, "F");
  yazi(pdf, `${String(c.no).padStart(2, "0")}   ${baslikHarf(c.etiket)}`, K + 32, 35, 600, 11, renk, true);
  if (c.kanit) {
    // Kanıt gücü, bölüm etiketinin yanında küçük bir kutuda.
    pdf.setFont("Inter", "bold");
    pdf.setFontSize(11);
    const ex = K + 32 + pdf.getTextWidth(`${String(c.no).padStart(2, "0")}   ${baslikHarf(c.etiket)}`) + 14;
    const t = KANIT_ADI[c.kanit];
    pdf.setFontSize(9);
    const tw = pdf.getTextWidth(t) + 12;
    pdf.setFillColor(c.kanit === "guclu" ? "#e3e9fb" : ZEMIN);
    pdf.roundedRect(ex, 32, tw, 16, 3, 3, "F");
    yazi(pdf, t, ex, 35.5, tw, 9, c.kanit === "guclu" ? MAVI : METIN_2, true, 1, "center");
  }
  pdf.addImage(logo.koyu, "PNG", W - K - 62, 30, 62, (62 * (SP4_BOY * 4 + 40)) / (SP4_GEN * 4 + 40), "logo-koyu", "FAST");
  let y = 64;
  y += yazi(pdf, c.baslik, K, y, W - K * 2, 30, METIN, true, 1.18);
  if (c.alt) {
    y += 8;
    y += yazi(pdf, c.alt, K, y, W - K * 2, 14, METIN_2);
  }
  return y;
}

function altBilgi(pdf: PDF, kaynak: string) {
  const n = pdf.getNumberOfPages();
  for (let i = 2; i <= n; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(AYRAC);
    pdf.setLineWidth(0.6);
    pdf.line(K, H - 34, W - K, H - 34);
    pdf.setFont("Inter", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(METIN_3);
    pdf.text(`SP4 | sp4.live    Yorumlar: Hyzer, SP4 analisti    Kaynak: ${kaynak}`, K, H - 22, { baseline: "middle" });
    pdf.text(`${i} / ${n}`, W - K, H - 22, { baseline: "middle", align: "right" });
  }
}

/** Numaralı yuvarlak işaret. */
function isaret(pdf: PDF, x: number, y: number, metin: string, renk: string) {
  pdf.setFillColor(renk);
  pdf.circle(x + 11, y + 11, 11, "F");
  yazi(pdf, metin, x, y + 4.5, 22, 11, "#ffffff", true, 1, "center");
}

/** Ünlü uyumu: şubeler + e -> şubelere, mağazalar + a -> mağazalara. */
function uyum(s: string, on: string, arka: string): string {
  const u = s.toLocaleLowerCase("tr").match(/[aeıioöuü]/g);
  return s + ("aıou".includes(u?.[u.length - 1] ?? "e") ? arka : on);
}

/** Başlık yazımı: her kelime büyük harfle, bağlaçlar küçük ("Personel Sayısı ve Aylık Satış"). */
const BAGLAC = new Set(["ve", "ile", "ya", "da", "de", "ki", "veya", "için", "mi"]);
export function baslikHarf(s: string): string {
  return s
    .split(" ")
    .map((k, i) => {
      if (i > 0 && BAGLAC.has(k.toLocaleLowerCase("tr"))) return k.toLocaleLowerCase("tr");
      const ilk = k.search(/\p{L}/u);
      if (ilk < 0) return k;
      return k.slice(0, ilk) + k.charAt(ilk).toLocaleUpperCase("tr") + k.slice(ilk + 1);
    })
    .join(" ");
}

/** Grup renkleri: renk körlüğüne dikkat eden sıra, fazlası gri. */
const GRUP_RENK = ["#3e6ae1", "#f08c00", "#2aa6bd", "#8e5cd9", "#d6457a", "#5c8a2e"];

/** Genel saçılım grafiği: her noktanın yanında adı küçük bir baloncukta, renk gruba göre. */
function etiketliGrafik(
  pdf: PDF,
  a: NedenAnalizi,
  x0: number,
  y0: number,
  w: number,
  h: number,
  xTam: string,
  yTam: string,
  grupAdi: string | null,
) {
  const sat = a.satirlar;
  // Gruplar: kalabalıktan aza; ilk 6 renk alır.
  const sayac = new Map<string, number>();
  for (const r of sat) if (r.grup) sayac.set(r.grup, (sayac.get(r.grup) ?? 0) + 1);
  const gruplar = [...sayac.entries()].sort((p, q) => q[1] - p[1]).map(([g]) => g);
  const renk = (g: string) => {
    const i = gruplar.indexOf(g);
    return i >= 0 && i < GRUP_RENK.length ? GRUP_RENK[i] : "#9a9b9e";
  };
  // Açıklama satırı
  let lx = x0;
  pdf.setFontSize(10.5);
  if (grupAdi && gruplar.length) {
    pdf.setFont("Inter", "bold");
    pdf.setTextColor(METIN_2);
    pdf.text(`${grupAdi}:`, lx, y0 + 5, { baseline: "middle" });
    lx += pdf.getTextWidth(`${grupAdi}:`) + 10;
    pdf.setFont("Inter", "normal");
    const gosterilen = gruplar.slice(0, GRUP_RENK.length);
    for (const g of gosterilen) {
      pdf.setFillColor(renk(g));
      pdf.circle(lx + 4, y0 + 5, 4, "F");
      pdf.setTextColor(METIN);
      pdf.text(g, lx + 12, y0 + 5, { baseline: "middle" });
      lx += 12 + pdf.getTextWidth(g) + 16;
    }
    if (gruplar.length > gosterilen.length) {
      pdf.setFillColor("#9a9b9e");
      pdf.circle(lx + 4, y0 + 5, 4, "F");
      pdf.setTextColor(METIN);
      pdf.text("Diğer", lx + 12, y0 + 5, { baseline: "middle" });
      lx += 12 + pdf.getTextWidth("Diğer") + 16;
    }
  }
  pdf.setDrawColor(METIN);
  pdf.setLineWidth(1.4);
  pdf.line(lx, y0 + 5, lx + 18, y0 + 5);
  pdf.setTextColor(METIN);
  pdf.setFont("Inter", "normal");
  pdf.text("Beklenen (düz çizgi)", lx + 24, y0 + 5, { baseline: "middle" });

  // Çizim alanı
  const sol = x0 + 46;
  const ust = y0 + 26;
  const pw = w - 46;
  const ph = h - 26 - 34;
  const xs = sat.map((r) => r.x);
  const ys = sat.map((r) => r.y);
  const olcek = (min: number, max: number) => {
    const adim = guzelAdim((max - min) / 5 || 1);
    return { alt: Math.floor(min / adim) * adim, ust: Math.ceil(max / adim) * adim, adim };
  };
  const ox = olcek(Math.min(...xs), Math.max(...xs));
  const oy = olcek(Math.min(...ys), Math.max(...ys));
  const px = (v: number) => sol + ((v - ox.alt) / (ox.ust - ox.alt || 1)) * pw;
  const py = (v: number) => ust + ph - ((v - oy.alt) / (oy.ust - oy.alt || 1)) * ph;
  pdf.setLineWidth(0.5);
  pdf.setFontSize(9);
  pdf.setFont("Inter", "normal");
  pdf.setTextColor(METIN_3);
  for (let v = oy.alt; v <= oy.ust + 1e-9; v += oy.adim) {
    pdf.setDrawColor("#e6e6e6");
    pdf.line(sol, py(v), sol + pw, py(v));
    pdf.text(yaz(v), sol - 8, py(v), { baseline: "middle", align: "right" });
  }
  for (let v = ox.alt; v <= ox.ust + 1e-9; v += ox.adim)
    pdf.text(yaz(v), px(v), ust + ph + 8, { baseline: "top", align: "center" });
  pdf.setTextColor(METIN_2);
  pdf.setFontSize(10);
  pdf.text(`Yatay: ${xTam}`, sol + pw, ust + ph + 22, { baseline: "top", align: "right" });
  pdf.text(`Dikey: ${yTam}`, sol, ust + ph + 22, { baseline: "top" });
  // Çizgi, alan içinde kırpılarak
  pdf.setDrawColor(METIN);
  pdf.setLineWidth(1.3);
  const x1 = ox.alt;
  const x2 = ox.ust;
  const kirp = (v: number) => Math.max(oy.alt, Math.min(oy.ust, v));
  pdf.line(px(x1), py(kirp(a.egri(x1))), px(x2), py(kirp(a.egri(x2))));
  // Noktalar
  for (const r of sat) {
    pdf.setFillColor(renk(r.grup));
    pdf.circle(px(r.x), py(r.y), 4.2, "F");
  }
  // Baloncuklar: sağ, sol, üst, alt sırasıyla boş yer aranır; noktalar ve diğer baloncuklarla çakışmaz.
  const yazBoy = sat.length > 40 ? 7 : 8;
  pdf.setFontSize(yazBoy);
  type Kutu = { x: number; y: number; w: number; h: number };
  const dolu: Kutu[] = sat.map((r) => ({ x: px(r.x) - 4.5, y: py(r.y) - 4.5, w: 9, h: 9 }));
  const cakisir = (k: Kutu) =>
    k.x < sol - 40 ||
    k.x + k.w > sol + pw + 8 ||
    k.y < ust - 6 ||
    k.y + k.h > ust + ph + 4 ||
    dolu.some((d) => k.x < d.x + d.w && k.x + k.w > d.x && k.y < d.y + d.h && k.y + k.h > d.y);
  const sira = sat
    .map((r, i) => ({ r, i }))
    .sort((p, q) => Math.abs(a.fark[q.i]) - Math.abs(a.fark[p.i]));
  for (const { r } of sira) {
    const bw = pdf.getTextWidth(r.etiket) + 8;
    const bh = yazBoy + 5;
    const cx = px(r.x);
    const cy = py(r.y);
    const adaylar: Kutu[] = [
      { x: cx + 7, y: cy - bh / 2, w: bw, h: bh },
      { x: cx - 7 - bw, y: cy - bh / 2, w: bw, h: bh },
      { x: cx - bw / 2, y: cy - 7 - bh, w: bw, h: bh },
      { x: cx - bw / 2, y: cy + 7, w: bw, h: bh },
      { x: cx + 7, y: cy - bh - 3, w: bw, h: bh },
      { x: cx + 7, y: cy + 3, w: bw, h: bh },
      { x: cx - 7 - bw, y: cy - bh - 3, w: bw, h: bh },
      { x: cx - 7 - bw, y: cy + 3, w: bw, h: bh },
    ];
    const k = adaylar.find((c) => !cakisir(c));
    if (!k) continue; // sığmayan ad yazılmaz, nokta yine görünür
    dolu.push(k);
    pdf.setFillColor("#ffffff");
    pdf.setDrawColor(renk(r.grup));
    pdf.setLineWidth(0.6);
    pdf.roundedRect(k.x, k.y, k.w, k.h, 3, 3, "FD");
    pdf.setTextColor(METIN);
    pdf.text(r.etiket, k.x + 4, k.y + k.h / 2 + 0.3, { baseline: "middle" });
  }
}

// ---------- Küçük grafikler ----------

/** Seçili kaydı, çizgiyi ve beklenenle arasındaki farkı gösteren küçük saçılım grafiği. */
function farkGrafigi(
  pdf: PDF,
  a: NedenAnalizi,
  s: SatirAciklama,
  x0: number,
  y0: number,
  w: number,
  h: number,
  xAd: string,
  yAd: string,
  yBirim: string,
) {
  const xs = a.satirlar.map((r) => r.x);
  const ys = a.satirlar.map((r) => r.y).concat(a.beklenen);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const px = (v: number) => x0 + 8 + ((v - xMin) / (xMax - xMin || 1)) * (w - 16);
  const py = (v: number) => y0 + h - 8 - ((v - yMin) / (yMax - yMin || 1)) * (h - 16);
  pdf.setFillColor(ZEMIN);
  pdf.roundedRect(x0 - 14, y0 - 14, w + 28, h + 46, 8, 8, "F");
  // Izgara
  pdf.setDrawColor("#e4e4e4");
  pdf.setLineWidth(0.5);
  for (let k = 0; k <= 4; k++) {
    const yy = y0 + (h * k) / 4;
    pdf.line(x0, yy, x0 + w, yy);
  }
  // Çizgi
  pdf.setDrawColor(METIN);
  pdf.setLineWidth(1.4);
  pdf.line(px(xMin), py(a.egri(xMin)), px(xMax), py(a.egri(xMax)));
  // Diğer kayıtlar
  pdf.setFillColor("#b9babd");
  a.satirlar.forEach((r, i) => {
    if (i !== s.i) pdf.circle(px(r.x), py(r.y), 3.2, "F");
  });
  const renk = s.fark >= 0 ? MAVI : TURUNCU;
  // Beklenen ile gerçek arası
  pdf.setDrawColor(renk);
  pdf.setLineWidth(1.6);
  pdf.setLineDashPattern([4, 3], 0);
  pdf.line(px(s.x), py(s.beklenen), px(s.x), py(s.y));
  pdf.setLineDashPattern([], 0);
  pdf.setFillColor("#ffffff");
  pdf.setDrawColor(METIN);
  pdf.setLineWidth(1.4);
  pdf.circle(px(s.x), py(s.beklenen), 4.5, "FD");
  pdf.setFillColor(renk);
  pdf.circle(px(s.x), py(s.y), 7, "F");
  // Etiketler, noktanın boş tarafına
  const sag = px(s.x) < x0 + w * 0.62;
  const lx = sag ? px(s.x) + 13 : px(s.x) - 13;
  const hiza = sag ? "left" : "right";
  pdf.setFont("Inter", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(renk);
  // Altta kalan kayıtta ad noktanın altına, beklenen yazısı çizginin üstüne kayar ki çizgiyle çakışmasın.
  const kay = s.fark < 0 ? 12 : 0;
  pdf.text(`${s.etiket}: ${degerYaz(s.y, yBirim)}`, lx, py(s.y) + kay, { baseline: "middle", align: hiza });
  pdf.setFont("Inter", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(METIN_2);
  pdf.text(`Beklenen: ${degerYaz(s.beklenen, yBirim)}`, lx, py(s.beklenen) - kay, { baseline: "middle", align: hiza });
  // Eksen adları
  pdf.setFontSize(9);
  pdf.setTextColor(METIN_3);
  pdf.text(`Yatay: ${xAd}   Dikey: ${yAd}`, x0, y0 + h + 12, { baseline: "top", maxWidth: w });
  pdf.text("Siyah çizgi: aynı değerde beklenen sonuç", x0, y0 + h + 24, { baseline: "top" });
}

/** Yatay çubuklar: [ad, değer] listesi, vurgulananlar mavi. */
function cubuklar(
  pdf: PDF,
  liste: { ad: string; deger: number; yazi: string; vurgu?: boolean; renk?: string }[],
  x0: number,
  y0: number,
  w: number,
  satir = 26,
) {
  const enBuyuk = Math.max(...liste.map((l) => Math.abs(l.deger)), 1e-9);
  const adGen = 190;
  const yaziGen = 92;
  const cubukGen = w - adGen - yaziGen - 16;
  liste.forEach((l, i) => {
    const y = y0 + i * satir;
    pdf.setFont("Inter", l.vurgu ? "bold" : "normal");
    pdf.setFontSize(11);
    let ad = l.ad;
    while (ad.length > 4 && pdf.getTextWidth(ad) > adGen - 10) ad = ad.slice(0, -2);
    if (ad !== l.ad) ad = `${ad.trimEnd()}...`;
    yazi(pdf, ad, x0, y + 3, adGen + 40, 11, l.vurgu ? METIN : METIN_2, !!l.vurgu);
    pdf.setFillColor(ZEMIN);
    pdf.roundedRect(x0 + adGen, y + 2, cubukGen, 14, 3, 3, "F");
    pdf.setFillColor(l.renk ?? (l.vurgu ? MAVI : "#b9babd"));
    pdf.roundedRect(x0 + adGen, y + 2, Math.max(3, (cubukGen * Math.abs(l.deger)) / enBuyuk), 14, 3, 3, "F");
    yazi(pdf, l.yazi, x0 + adGen + cubukGen + 8, y + 3, yaziGen + 8, 11, l.vurgu ? METIN : METIN_2, !!l.vurgu, 1.32, "right");
  });
}

/** Gelecek tahmini grafiği: gerçekleşen çizgi, kesikli tahmin, %80 ve %95 bantlar. */
function tahminGrafigi(pdf: PDF, gel: TahminTamam, x0: number, y0: number, w: number, h: number, birim: string) {
  const gecmis = gel.seri.slice(-Math.max(12, Math.min(30, gel.seri.length)));
  const son = gecmis[gecmis.length - 1];
  const degerler = [...gecmis.map((p) => p.y), ...gel.tahmin.flatMap((t) => [t.alt95, t.ust95])];
  const adim = guzelAdim((Math.max(...degerler) - Math.min(...degerler)) / 4 || 1);
  const yAlt = Math.floor(Math.min(...degerler) / adim) * adim;
  const yUst = Math.ceil(Math.max(...degerler) / adim) * adim;
  const sol = x0 + 64;
  const pw = w - 64 - 8;
  const ph = h - 40;
  const n0 = gecmis[0].no;
  const n1 = gel.tahmin[gel.tahmin.length - 1].no;
  const px = (no: number) => sol + ((no - n0) / Math.max(1, n1 - n0)) * pw;
  const py = (v: number) => y0 + ph - ((v - yAlt) / (yUst - yAlt || 1)) * ph;
  pdf.setFont("Inter", "normal");
  pdf.setFontSize(9);
  for (let v = yAlt; v <= yUst + 1e-9; v += adim) {
    pdf.setDrawColor("#e6e6e6");
    pdf.setLineWidth(0.5);
    pdf.line(sol, py(v), sol + pw, py(v));
    pdf.setTextColor(METIN_3);
    pdf.text(tutarYaz(v, birim), sol - 8, py(v), { baseline: "middle", align: "right" });
  }
  const hepsi = [...gecmis.map((p) => ({ no: p.no, etiket: p.etiket })), ...gel.tahmin.map((t) => ({ no: t.no, etiket: t.etiket }))];
  const her = Math.ceil(hepsi.length / 9);
  hepsi.forEach((p, i) => {
    if (i % her && i !== hepsi.length - 1) return;
    pdf.setTextColor(METIN_3);
    pdf.text(p.etiket, px(p.no), y0 + ph + 8, { baseline: "top", align: "center" });
  });
  // Bantlar
  const bant = (alt: "alt80" | "alt95", ust: "ust80" | "ust95", renk: string) => {
    const nok: [number, number][] = [
      [px(son.no), py(son.y)],
      ...gel.tahmin.map((t): [number, number] => [px(t.no), py(t[ust])]),
      ...[...gel.tahmin].reverse().map((t): [number, number] => [px(t.no), py(t[alt])]),
    ];
    const adimlar = nok.slice(1).map((q, i) => [q[0] - nok[i][0], q[1] - nok[i][1]]);
    pdf.setFillColor(renk);
    pdf.lines(adimlar, nok[0][0], nok[0][1], [1, 1], "F", true);
  };
  bant("alt95", "ust95", "#e3e9fb");
  bant("alt80", "ust80", "#c3d1f6");
  // Ayırıcı
  pdf.setDrawColor(METIN_3);
  pdf.setLineWidth(0.6);
  pdf.setLineDashPattern([3, 3], 0);
  pdf.line(px(son.no), y0, px(son.no), y0 + ph);
  pdf.setLineDashPattern([], 0);
  pdf.setFontSize(9.5);
  pdf.setTextColor(METIN_2);
  pdf.text("Tahmin", px(son.no) + 6, y0 + ph - 4, { baseline: "bottom" });
  // Gerçekleşen
  pdf.setDrawColor(METIN);
  pdf.setLineWidth(1.6);
  for (let i = 1; i < gecmis.length; i++)
    pdf.line(px(gecmis[i - 1].no), py(gecmis[i - 1].y), px(gecmis[i].no), py(gecmis[i].y));
  // Tahmin
  pdf.setDrawColor(MAVI);
  pdf.setLineWidth(1.8);
  pdf.setLineDashPattern([5, 4], 0);
  let onceki = { no: son.no, y: son.y };
  for (const t of gel.tahmin) {
    pdf.line(px(onceki.no), py(onceki.y), px(t.no), py(t.orta));
    onceki = { no: t.no, y: t.orta };
  }
  pdf.setLineDashPattern([], 0);
  pdf.setFillColor(MAVI);
  for (const t of gel.tahmin) pdf.circle(px(t.no), py(t.orta), 3, "F");
  // İlk tahmin noktasının değeri
  const ilk = gel.tahmin[0];
  pdf.setFont("Inter", "bold");
  pdf.setFontSize(10);
  pdf.setTextColor(MAVI);
  pdf.text(tutarYaz(ilk.orta, birim), px(ilk.no) + 8, py(ilk.orta), { baseline: "middle" });
  // Açıklama
  let lx = sol;
  const ly = y0 + ph + 26;
  pdf.setFont("Inter", "normal");
  pdf.setFontSize(9.5);
  const anahtar = (renk: string, metin: string, cizgi: boolean) => {
    pdf.setFillColor(renk);
    pdf.setDrawColor(renk);
    if (cizgi) {
      pdf.setLineWidth(1.6);
      pdf.line(lx, ly, lx + 16, ly);
    } else pdf.rect(lx, ly - 4, 16, 8, "F");
    pdf.setTextColor(METIN_2);
    pdf.text(metin, lx + 22, ly, { baseline: "middle" });
    lx += 22 + pdf.getTextWidth(metin) + 18;
  };
  anahtar(METIN, "Gerçekleşen", true);
  anahtar(MAVI, "Tahmin (en olası)", true);
  anahtar("#c3d1f6", "10 dönemden 8'inde bu bantta", false);
  anahtar("#e3e9fb", "20 dönemden 19'unda", false);
}

/** Büyük rakam kutusu: etiket, rakam, alt açıklama. */
function rakamKutusu(pdf: PDF, x: number, y: number, w: number, h: number, etiket: string, deger: string, alt: string, renk = METIN) {
  pdf.setFillColor(ZEMIN);
  pdf.roundedRect(x, y, w, h, 8, 8, "F");
  yazi(pdf, etiket, x + 16, y + 14, w - 32, 11, METIN_2);
  yazi(pdf, deger, x + 16, y + 34, w - 32, 24, renk, true, 1.1);
  yazi(pdf, alt, x + 16, y + 68, w - 32, 10.5, METIN_2, false, 1.25);
}

// ---------- Cümleler ----------

function baginCumlesi(e: Etken, yAd: string, xAd: string) {
  return `Veride ${kucuk(e.ad)} yükseldikçe ${kucuk(yAd)}, aynı ${kucuk(xAd)} ile beklenenin ${
    e.b > 0 ? "üstüne çıkıyor" : "altına iniyor"
  }.`;
}

function satirBasligi(s: SatirAciklama) {
  return `${s.etiket} beklenenin %${yaz(Math.abs(s.oran) * 100, 0)} ${s.fark >= 0 ? "üstünde" : "altında"}`;
}

// ---------- Ana işlev ----------

export async function sunumIndir(g: SunumGirdi) {
  const [{ jsPDF }, [normal, kalin]] = await Promise.all([import("jspdf"), fontlariYukle()]);
  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: [W, H], compress: true });
  pdf.addFileToVFS("Inter-Regular.ttf", normal);
  pdf.addFont("Inter-Regular.ttf", "Inter", "normal");
  pdf.addFileToVFS("Inter-ExtraBold.ttf", kalin);
  pdf.addFont("Inter-ExtraBold.ttf", "Inter", "bold");
  pdf.setProperties({ title: "SP4 analiz sunumu" });

  const { tablo } = g;
  const xTam = tablo.kolonlar[g.xK];
  const yTam = tablo.kolonlar[g.yK];
  const xAd = adSadele(xTam);
  const yAd = adSadele(yTam);
  const yBirim = birimAl(yTam);
  // "Personel sayısı" -> "personel": "14 personel" diye yazmak için.
  const xTekil = kucuk(xAd).replace(/\s+(sayısı|adedi|miktarı)$/, "");
  const kayitAdi = g.etiketK >= 0 ? adSadele(tablo.kolonlar[g.etiketK]) : "Kayıt";
  const kayitlar = kucuk(cogul(kayitAdi));
  const grupAdi = g.grupK >= 0 ? adSadele(tablo.kolonlar[g.grupK]) : null;
  const n = g.satirlar.length;
  const a = nedenAnalizi(tablo, g.satirlar, g.xK, g.yK, g.sayisalKolonlar, kayitAdi, grupAdi ?? "yer");
  const logo = logolar();
  const tarih = new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });

  // Hangi kayıtlar kendi slaytını alır: öne çıkanlardaki kayıtlar, sonra en çok ayrışanlar.
  const satirSlaytlari: number[] = [];
  if (a) {
    for (const o of g.icgoruler)
      if ((o.tur === "iyi" || o.tur === "dikkat") && o.noktalar)
        for (const i of o.noktalar.slice(0, 3)) if (!satirSlaytlari.includes(i)) satirSlaytlari.push(i);
    // Mevsimli zaman verisinde en çok ayrışan dönemler çoğunlukla mevsimdir; ayrı slayt açılmaz.
    if (g.gelecek?.durum !== "tamam" || !g.gelecek.mevsimli)
    for (const i of a.sirali) {
      if (satirSlaytlari.length >= 4) break;
      if (Math.abs(a.fark[i]) < 1.25 * a.tipik || satirSlaytlari.includes(i)) continue;
      satirSlaytlari.push(i);
    }
    // Önce üstündekiler (en büyük fark önce), sonra altındakiler (en büyük fark önce)
    satirSlaytlari.sort((p, q) => {
      const fp = a.fark[p];
      const fq = a.fark[q];
      if (fp >= 0 !== fq >= 0) return fq - fp;
      return Math.abs(fq) - Math.abs(fp);
    });
  }
  const bilgiSlaytlari = g.icgoruler.filter((o) => o.tur !== "iyi" && o.tur !== "dikkat" && o.tur !== "tahmin");
  const gel: TahminTamam | null = g.gelecek?.durum === "tamam" ? g.gelecek : null;
  const tm = gel ? tahminMetinleri(gel, (v) => tutarYaz(v, birimAl(tablo.kolonlar[g.yK]))) : null;
  const etkenVar = !!a && a.etkenler.length > 0;
  const enGuclu = a?.etkenler.filter((e) => e.p < 0.2).sort((p, q) => Math.abs(q.r) - Math.abs(p.r))[0];

  // Grafik resmi bir kez üretilir, her yerde aynı adla (dosyaya bir kez girer) kullanılır.
  const grafik = g.svg ? (await grafikResmi(g.svg, 2)).toDataURL("image/png") : null;
  const grafikOran = g.svg ? g.svg.height.baseVal.value / g.svg.width.baseVal.value : 1;

  // ---- 1. Kapak ----
  pdf.addImage(kapakZemini(), "JPEG", 0, 0, W, H);
  const marka = g.marka;
  if (marka?.logo) {
    // Markanın logosu sağ altta beyaz zemin üstünde; SP4 logosu sol üstte küçük.
    const img = await new Promise<HTMLImageElement>((ok, hata) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = hata;
      i.src = marka.logo!;
    });
    const oran = img.naturalWidth / img.naturalHeight || 3;
    let lh = 44;
    let lw = lh * oran;
    if (lw > 170) {
      lw = 170;
      lh = lw / oran;
    }
    const kx = W - K - lw - 32;
    const ky = H - 48 - lh - 24;
    pdf.setFillColor("#ffffff");
    pdf.roundedRect(kx, ky, lw + 32, lh + 24, 6, 6, "F");
    pdf.addImage(marka.logo, "PNG", kx + 16, ky + 12, lw, lh);
    pdf.addImage(logo.acik, "PNG", K, 48, 70, (70 * (SP4_BOY * 4 + 40)) / (SP4_GEN * 4 + 40));
  } else {
    // Marka logosu yoksa SP4 logosu sağ altta
    const logoG = 120;
    const logoY = (logoG * (SP4_BOY * 4 + 40)) / (SP4_GEN * 4 + 40);
    pdf.addImage(logo.acik, "PNG", W - K - logoG + 6, H - 48 - logoY + 6, logoG, logoY);
  }
  yazi(pdf, "Analiz sunumu", K, 176, 600, 14, "#aeb6d6", true);
  const baslikH = yazi(pdf, baslikHarf(`${xAd} ve ${yAd}`), K, 202, 760, 46, "#ffffff", true, 1.12);
  const donem = marka?.donem ?? "Haftalık";
  yazi(
    pdf,
    marka?.ad ? `${marka.ad} için ${donem} SP4 Analizi` : `${donem} SP4 Analizi`,
    K,
    202 + baslikH + 18,
    620,
    22,
    "#c9cee3",
  );
  yazi(pdf, "Hyzer hazırladı. Hyzer, SP4 analisti: tablonuzu okur, sonucu sade dille yazar.", K, H - 78, 600, 11, "#c9cee3", true);
  yazi(pdf, `${g.kaynak}, ${n} kayıt. ${tarih}`, K, H - 60, 600, 11, "#8f96b5");

  // Geçen raporla kıyas için: aynı dosya ve aynı iki sütun.
  const gecmisAnahtar = `${g.kaynak}|${xTam}|${yTam}`;
  const onceki = gecmisOku(gecmisAnahtar);
  const toplamY = g.satirlar.reduce((t, r) => t + r.y, 0);
  const getiriIc = g.icgoruler.find((o) => o.tur === "getiri");
  const egimDegeri = a && !a.bagZayif ? (a.egri(1) - a.egri(0)) : null;
  const egimAraligi = (() => {
    const rg = regresyon(g.satirlar.map((r) => r.x), g.satirlar.map((r) => r.y), "dogrusal");
    if (rg.hata) return null;
    const k = rg.katsayilar[1];
    const q = tKritik(0.05, n - 2) * k.stdHata;
    return { alt: k.deger - q, ust: k.deger + q };
  })();
  // Düşük olması iyi olan sütunlar (iade, maliyet...): "geride kalan" potansiyeli bunlarda anlamsız.
  const azIyi = /iade|maliyet|gider|devir|şikâyet|şikayet|hata|kayıp|fire|süre|bekleme|borç/.test(yAd.toLocaleLowerCase("tr"));

  // ---- 2. Kısaca: bankaların raporlarındaki gibi önce sonuç, üç rakam ve ne yapmalı ----
  let no = 2;
  {
    const ilkBulgu = g.icgoruler.find((o) => o.tur !== "tahmin");
    const baslik = tm ? `${tm.baslik}.` : ilkBulgu ? `${ilkBulgu.baslik}.` : `${xAd} ve ${kucuk(yAd)}: ${n} ${kayitlar}`;
    let y = slayt(pdf, logo, {
      no,
      etiket: "Kısaca",
      baslik,
      alt: tm ? tm.ozet : ilkBulgu?.metin,
      kanit: tm ? g.icgoruler.find((o) => o.tur === "tahmin")?.kanit : ilkBulgu?.kanit,
    });
    y += 24;
    type Kutu = { etiket: string; deger: string; alt: string; renk?: string };
    const kutular: Kutu[] = [];
    if (gel && tm) {
      const ilk = gel.tahmin[0];
      kutular.push({
        etiket: `${GELECEK_ADI[gel.donem]} (${ilk.etiket})`,
        deger: tutarYaz(ilk.orta, yBirim),
        alt: `Büyük ihtimalle ${tutarYaz(ilk.alt80, yBirim)} ile ${tutarYaz(ilk.ust80, yBirim)} arası.`,
        renk: MAVI,
      });
      kutular.push({
        etiket: `Önümüzdeki ${gel.senaryo.adet} ${tm.adi}, ${gel.ortalamayla ? "ortalama" : "toplam"}`,
        deger: tutarYaz(gel.senaryo.orta, yBirim),
        alt: `Kötümser ${tutarYaz(gel.senaryo.kotu, yBirim)}, iyimser ${tutarYaz(gel.senaryo.iyi, yBirim)}.`,
      });
    }
    if (getiriIc && egimDegeri !== null)
      kutular.push({
        etiket: `1 ${xTekil} daha`,
        deger: farkYaz(egimDegeri, yBirim),
        alt: egimAraligi
          ? `Büyük ihtimalle ${farkYaz(egimAraligi.alt, yBirim)} ile ${farkYaz(egimAraligi.ust, yBirim)} arası.`
          : `${getiriIc.metin.split(".")[0]}.`,
        renk: MAVI,
      });
    if (a) {
      const geride = a.satirlar.map((_, i) => i).filter((i) => a.fark[i] < -a.tipik);
      const potansiyel = geride.reduce((t, i) => t - a.fark[i], 0);
      if (geride.length && !azIyi)
        kutular.push({
          etiket: `Belirgin geride kalan ${geride.length} ${kucuk(kayitAdi)}`,
          deger: farkYaz(potansiyel, yBirim),
          alt: `Hepsi kendi ${kucuk(xAd)} düzeyinde beklenene gelse ${kucuk(yAd)} bu kadar artardı.`,
          renk: TURUNCU,
        });
    }
    if (onceki && kutular.length < 3 && onceki.toplam) {
      const d = toplamY / onceki.toplam - 1;
      kutular.push({
        etiket: "Geçen rapordan bu yana",
        deger: `${d >= 0 ? "+" : "-"}%${yaz(Math.abs(d) * 100, 1)}`,
        alt: `Toplam ${kucuk(yAd)}, ${new Date(onceki.tarih).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })} raporuna göre.`,
      });
    }
    if (kutular.length < 3)
      kutular.push({ etiket: "Veri", deger: `${n} ${kucuk(kayitAdi)}`, alt: `${g.kaynak}. Eksik değerli ${tablo.satirlar.length - n} satır hesaba katılmadı.` });
    const kw = (W - K * 2 - 32) / 3;
    kutular.slice(0, 3).forEach((k, i) => rakamKutusu(pdf, K + i * (kw + 16), y, kw, 118, k.etiket, k.deger, k.alt, k.renk));
    y += 118 + 28;

    // Ne yapmalı: en fazla 3 madde, her biri bir sayıya bağlı.
    const maddeler: string[] = [];
    if (gel && tm) {
      const ilk = gel.tahmin[0];
      maddeler.push(
        `${tm.ilkUzun} planını ${tutarYaz(ilk.alt80, yBirim)} ile ${tutarYaz(ilk.ust80, yBirim)} aralığına göre yapın; stok ve kadro için alt ucu, hedef için en olası değeri (${tutarYaz(ilk.orta, yBirim)}) esas alın.`,
      );
    }
    if (a)
      for (const i of satirSlaytlari) {
        if (maddeler.length >= 3) break;
        const sa = a.aciklama(i);
        const ilkNeden = sa.nedenler.find((x) => x.lehine);
        if (sa.fark < 0)
          maddeler.push(
            ilkNeden
              ? `${sa.etiket}: ${kucuk(ilkNeden.etken.ad)} ${degerYaz(ilkNeden.deger, ilkNeden.etken.birim)}, diğerlerinin ortalaması ${degerYaz(ilkNeden.digerOrt, ilkNeden.etken.birim)}. Önce bunun nedenine bakın; fark ${farkYaz(sa.fark, yBirim)}.`
              : `${sa.etiket}: beklenenden ${farkYaz(sa.fark, yBirim)} geride ve verideki sütunlar nedenini açıklamıyor; kayıt ve yerindeki durum kontrol edilmeli.`,
          );
        else
          maddeler.push(
            ilkNeden
              ? `${sa.etiket}: beklenenden ${farkYaz(sa.fark, yBirim)} iyi; en belirgin farkı ${kucuk(ilkNeden.etken.ad)} (${degerYaz(ilkNeden.deger, ilkNeden.etken.birim)}). Bu yönün diğer ${uyum(kayitlar, "e", "a")} taşınıp taşınamayacağına bakın.`
              : `${sa.etiket}: beklenenden ${farkYaz(sa.fark, yBirim)} iyi; nasıl çalıştığı yerinde görülmeli.`,
          );
      }
    if (maddeler.length) {
      yazi(pdf, "Yapılacaklar", K, y, 400, 16, METIN, true);
      y += 26;
      const satirH = (H - 52 - y) / Math.max(3, maddeler.length);
      maddeler.slice(0, 3).forEach((m, i) => {
        isaret(pdf, K, y + i * satirH, String(i + 1), MAVI);
        yazi(pdf, m, K + 34, y + i * satirH + 3, W - K * 2 - 34, 12, METIN_2, false, 1.28);
      });
    }
  }

  // ---- 3. Sorular: bu sunum hangi sorulara cevap veriyor ----
  const sorular: { soru: string; cevap: string; renk: string }[] = [];
  if (gel && tm)
    sorular.push({
      soru: `${GELECEK_ADI[gel.donem]} ${kucuk(yAd)} ne olur?`,
      cevap: `${tm.baslik}. ${tm.ozet}`,
      renk: MAVI,
    });
  const ikinci = (b: string) => b.slice(b.indexOf(":") + 1).trim();
  for (const o of bilgiSlaytlari.filter((o) => o.tur === "getiri"))
    sorular.push({
      soru: `1 ${xTekil} daha eklersek ${kucuk(yAd)} ne kadar artar?`,
      cevap: `Ortalama ${ikinci(o.baslik)}.`,
      renk: MAVI,
    });
  if (a)
    for (const i of satirSlaytlari) {
      const s = a.aciklama(i);
      const ust = s.fark >= 0;
      const lehine = s.nedenler.filter((x) => x.lehine).slice(0, 2);
      sorular.push({
        soru: `${s.etiket} neden beklenenin %${yaz(Math.abs(s.oran) * 100, 0)} ${ust ? "üstünde" : "altında"}?`,
        cevap: lehine.length
          ? `En büyük ${lehine.length > 1 ? "etkenler" : "etken"}: ${lehine
              .map((x) => `${kucuk(x.etken.ad)} (${degerYaz(x.deger, x.etken.birim)}, diğerleri ${degerYaz(x.digerOrt, x.etken.birim)})`)
              .join(" ve ")}.`
          : "Verideki sütunlar bu farkı açıklamıyor; nedeni yerinde görülmeli.",
        renk: ust ? MAVI : TURUNCU,
      });
      if (ust) {
        const pay = Math.max(0, Math.min(1, 1 - s.kalan / s.fark));
        sorular.push({
          soru: `${s.etiket} gelecekte örnek ${kucuk(kayitAdi)} olabilir mi?`,
          cevap:
            lehine.length && pay >= 0.6
              ? `Farkın %${yaz(pay * 100, 0)} kadarı ölçülebilen etkenlerden (${lehine.map((x) => kucuk(x.etken.ad)).join(", ")}) geliyor. Bu yönlerin diğer ${uyum(kayitlar, "e", "a")} taşınıp taşınamayacağına bakılmalı.`
              : `Farkın çoğu verideki sütunlarla açıklanamıyor; örnek almadan önce nedeni yerinde görülmeli.`,
          renk: MAVI,
        });
      }
    }
  for (const o of bilgiSlaytlari.filter((o) => o.tur !== "getiri"))
    sorular.push({
      soru:
        o.tur === "sira"
          ? `${yAd} birkaç ${kucuk(kayitAdi)}de mi toplanıyor?`
          : o.tur === "esik"
            ? `Büyüdükçe her yeni ${xTekil} aynı getiriyi sağlıyor mu?`
            : o.tur === "grup" && grupAdi
              ? `Hangi ${bulunma(kucuk(grupAdi)).slice(0, -2)} ${xTekil} başına daha çok ${kucuk(yAd)} var?`
              : "Başka ne öne çıkıyor?",
      cevap: `${o.baslik}.`,
      renk: MAVI,
    });
  if (a && grupAdi) {
    const gr = new Map<string, number[]>();
    a.satirlar.forEach((s, i) => {
      if (s.grup && s.grup !== "(boş)" && a.beklenen[i] > 0)
        gr.set(s.grup, [...(gr.get(s.grup) ?? []), a.fark[i] / a.beklenen[i]]);
    });
    const l = [...gr.entries()]
      .filter(([, v]) => v.length >= 3)
      .map(([ad, v]) => ({ ad, o: ortalama(v) }))
      .sort((p, q) => q.o - p.o);
    if (l.length >= 2)
      sorular.push({
        soru: `Hangi ${bulunma(kucuk(grupAdi)).slice(0, -2)} iş daha iyi gidiyor?`,
        cevap: `${l[0].ad} beklenenin %${yaz(Math.abs(l[0].o) * 100, 0)} ${l[0].o >= 0 ? "üstünde" : "altında"}, ${l.at(-1)!.ad} %${yaz(Math.abs(l.at(-1)!.o) * 100, 0)} ${l.at(-1)!.o >= 0 ? "üstünde" : "altında"}.`,
        renk: MAVI,
      });
  }
  if (enGuclu)
    sorular.push({
      soru: `${kayitlar.charAt(0).toLocaleUpperCase("tr")}${kayitlar.slice(1)} arasındaki farkı en çok ne açıklıyor?`,
      cevap: `${enGuclu.ad}. Ayrıntısı "Nedenler, tüm veride" slaytında.`,
      renk: MAVI,
    });

  no++;
  {
    const liste = sorular.slice(0, 8);
    let y = slayt(pdf, logo, {
      no,
      etiket: "Sorular",
      baslik: `Bu sunum ${liste.length} soruya cevap veriyor`,
    });
    y += 22;
    const satir = (H - 52 - y) / Math.max(1, liste.length);
    liste.forEach((o, i) => {
      const yy = y + i * satir;
      isaret(pdf, K, yy, String(i + 1), o.renk);
      yazi(pdf, o.soru, K + 38, yy + 2, W - K * 2 - 40, 14, METIN, true, 1.2);
      yazi(pdf, o.cevap, K + 38, yy + 21, W - K * 2 - 40, 11.5, METIN_2, false, 1.25);
      pdf.setDrawColor(AYRAC);
      pdf.setLineWidth(0.5);
      if (i < liste.length - 1) pdf.line(K + 38, yy + satir - 6, W - K, yy + satir - 6);
    });
  }

  // ---- Gelecek tahmini ----
  if (gel && tm) {
    no++;
    const ilk = gel.tahmin[0];
    let y = slayt(pdf, logo, {
      no,
      etiket: "Gelecek tahmini",
      baslik: `${tm.baslik}`,
      alt: `${tm.ozet} ${tm.egilim}`,
      kanit: g.icgoruler.find((o) => o.tur === "tahmin")?.kanit,
    });
    y += 18;
    const solW = 580;
    tahminGrafigi(pdf, gel, K, y, solW, H - 52 - y - 30, yBirim);
    const sx = K + solW + 28;
    const sw = W - K - sx;
    let yy = y;
    const kutu = (etiket: string, deger: string, alt: string, renk = METIN) => {
      const altH = yaziYuksekligi(pdf, alt, sw - 32, 10.5, false, 1.25);
      const kh = 70 + altH;
      rakamKutusu(pdf, sx, yy, sw, kh, etiket, deger, alt, renk);
      yy += kh + 10;
    };
    kutu(`${GELECEK_ADI[gel.donem]} (${ilk.etiket})`, tutarYaz(ilk.orta, yBirim), `${tutarYaz(ilk.alt80, yBirim)} ile ${tutarYaz(ilk.ust80, yBirim)} arası`, MAVI);
    kutu(
      `${gel.senaryo.adet} ${tm.adi} ${gel.ortalamayla ? "ortalaması" : "toplamı"}`,
      tutarYaz(gel.senaryo.orta, yBirim),
      `Kötümser ${tutarYaz(gel.senaryo.kotu, yBirim)}, iyimser ${tutarYaz(gel.senaryo.iyi, yBirim)}`,
    );
    yy += 4;
    yazi(pdf, "Ne kadar güvenebiliriz?", sx, yy, sw, 12, METIN, true);
    yy += 18;
    yy += yazi(pdf, tm.guven, sx, yy, sw, 10, METIN_2, false, 1.28) + 8;
    const notlar = [...tm.etkenler.slice(0, 2), ...(tm.kontrol ? [tm.kontrol] : []), ...tm.uyarilar];
    for (const nt of notlar) {
      const hh = yaziYuksekligi(pdf, nt, sw, 9.5, false, 1.28);
      if (yy + hh > H - 50) break;
      yy += yazi(pdf, nt, sx, yy, sw, 9.5, METIN_3, false, 1.28) + 5;
    }
    yazi(
      pdf,
      "Tahmin yalnızca geçmişteki desene dayanır; yeni şube, fiyat değişikliği, kampanya ya da ekonomideki ani değişiklikleri bilemez.",
      K,
      H - 62,
      solW,
      9.5,
      METIN_3,
    );
  }

  // ---- Geçen rapordan bu yana (TCMB ve Bank of England her raporda önceki tahminiyle yüzleşir) ----
  if (onceki) {
    no++;
    const tarihYazi = new Date(onceki.tarih).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
    const d = onceki.toplam ? toplamY / onceki.toplam - 1 : 0;
    const tutan =
      onceki.tahmin && gel ? gel.seri.find((p) => p.no === onceki.tahmin!.no) ?? null : null;
    let y = slayt(pdf, logo, {
      no,
      etiket: "Geçen rapordan bu yana",
      baslik: tutan
        ? `${onceki.tahmin!.etiket} için ${tutarYaz(onceki.tahmin!.orta, yBirim)} demiştik, gerçekleşen ${tutarYaz(tutan.y, yBirim)}`
        : `Toplam ${kucuk(yAd)} geçen rapora göre %${yaz(Math.abs(d) * 100, 1)} ${d >= 0 ? "fazla" : "az"}`,
      alt: `Karşılaştırma ${tarihYazi} tarihli raporla. Aynı dosya adı ve aynı iki sütun.`,
    });
    y += 28;
    const satirlar: [string, string, string, string][] = [];
    const deg = (a: number, b: number) => (a ? `${b >= a ? "+" : "-"}%${yaz(Math.abs(b / a - 1) * 100, 1)}` : "-");
    satirlar.push(["Kayıt sayısı", yaz(onceki.n, 0), yaz(n, 0), deg(onceki.n, n)]);
    satirlar.push([`Toplam ${kucuk(yAd)}`, degerYaz(onceki.toplam, yBirim), degerYaz(toplamY, yBirim), deg(onceki.toplam, toplamY)]);
    satirlar.push([`${kayitAdi} başına ${kucuk(yAd)}`, degerYaz(onceki.ortalama, yBirim), degerYaz(toplamY / n, yBirim), deg(onceki.ortalama, toplamY / n)]);
    if (onceki.getiri !== null && egimDegeri !== null)
      satirlar.push([`1 ${xTekil} daha`, farkYaz(onceki.getiri, yBirim), farkYaz(egimDegeri, yBirim), deg(onceki.getiri, egimDegeri)]);
    const kol = [K, K + 330, K + 520, K + 710];
    pdf.setFont("Inter", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(METIN_3);
    ["Ölçü", `Geçen rapor (${new Date(onceki.tarih).toLocaleDateString("tr-TR")})`, "Bu rapor", "Değişim"].forEach((b, i) =>
      pdf.text(b, kol[i], y, { baseline: "top" }),
    );
    y += 22;
    for (const sa of satirlar) {
      pdf.setDrawColor(AYRAC);
      pdf.setLineWidth(0.5);
      pdf.line(K, y - 6, W - K, y - 6);
      yazi(pdf, sa[0], kol[0], y + 2, 320, 14, METIN, true);
      yazi(pdf, sa[1], kol[1], y + 2, 180, 14, METIN_2);
      yazi(pdf, sa[2], kol[2], y + 2, 180, 14, METIN, true);
      yazi(pdf, sa[3], kol[3], y + 2, 160, 14, sa[3].startsWith("-") ? TURUNCU : MAVI, true);
      y += 36;
    }
    if (onceki.tahmin) {
      y += 10;
      const t = onceki.tahmin;
      const metin = tutan
        ? `Geçen rapor ${t.etiket} için ${tutarYaz(t.alt, yBirim)} ile ${tutarYaz(t.ust, yBirim)} arası (en olası ${tutarYaz(t.orta, yBirim)}) demişti. Gerçekleşen ${tutarYaz(tutan.y, yBirim)}: ${
            tutan.y >= t.alt && tutan.y <= t.ust ? "aralığın içinde, tahmin tuttu." : "aralığın dışında. Bu dönemde beklenmedik bir şey olmuş olabilir; nedeni kontrol edilmeli."
          }`
        : `Geçen rapor ${t.etiket} için ${tutarYaz(t.orta, yBirim)} (büyük ihtimalle ${tutarYaz(t.alt, yBirim)} ile ${tutarYaz(t.ust, yBirim)} arası) tahmin etmişti. Bu dönemin verisi geldiğinde karşılaştırılacak.`;
      pdf.setFillColor(ZEMIN);
      const mh = yaziYuksekligi(pdf, metin, W - K * 2 - 32, 12.5);
      pdf.roundedRect(K, y, W - K * 2, mh + 24, 8, 8, "F");
      yazi(pdf, metin, K + 16, y + 12, W - K * 2 - 32, 12.5, METIN);
    }
  }

  // ---- 3. Genel tablo: her nokta adıyla ----
  if (a) {
    no++;
    const getiri = g.icgoruler.find((o) => o.tur === "getiri");
    let y = slayt(pdf, logo, {
      no,
      etiket: "Genel tablo",
      baslik: getiri ? getiri.baslik : `${xAd} ve ${kucuk(yAd)}`,
      alt: `Her nokta bir ${kucuk(kayitAdi)}${grupAdi ? `, rengi ${kucuk(grupAdi)}` : ""}. Düz çizgi, ${kucuk(xAd)} değerine göre beklenen ${kucuk(yAd)}: çizginin üstündekiler beklenenden iyi, altındakiler geride.`,
    });
    y += 14;
    etiketliGrafik(pdf, a, K, y, W - K * 2, H - 44 - y, xTam, yTam, grupAdi);
  }

  // ---- Kayıt slaytları: neden üstünde / altında ----
  if (a)
    for (const i of satirSlaytlari) {
      no++;
      const s = a.aciklama(i);
      const ust = s.fark >= 0;
      const renk = ust ? MAVI : TURUNCU;
      const y0 = slayt(
        pdf,
        logo,
        {
          no,
          etiket: ust ? "Beklenenin üstünde" : "Beklenenin altında",
          baslik: satirBasligi(s),
          alt: `${yaz(s.x, 1)} ${xTekil}, ${degerYaz(s.y, yBirim)} ${kucuk(yAd)}. Aynı ${kucuk(xAd)} ile beklenen ${degerYaz(s.beklenen, yBirim)}, fark ${farkYaz(s.fark, yBirim)}.`,
        },
        renk,
      );
      // Sol: küçük grafik
      const gy = y0 + 36;
      farkGrafigi(pdf, a, s, K + 14, gy, 330, H - 48 - gy - 46, xAd, yAd, yBirim);

      // Sağ: nedenler
      const sx = K + 400;
      const sw = W - K - sx;
      let y = y0 + 24;
      yazi(pdf, ust ? "Neden üstünde?" : "Neden altında?", sx, y, sw, 18, METIN, true);
      y += 24;
      yazi(pdf, "Verideki sütunlara göre, etkisi büyükten küçüğe.", sx, y, sw, 11, METIN_3);
      y += 22;
      const enBuyukKatki = Math.max(Math.abs(s.fark), ...s.nedenler.map((x) => Math.abs(x.katki)));
      const maddeler = s.nedenler.slice(0, 4);
      if (!a.etkenler.length) {
        y += yazi(
          pdf,
          `Veride ${kucuk(xAd)} ve ${kucuk(yAd)} dışında karşılaştırılacak sayı sütunu yok, bu yüzden neden gösterilemiyor. Nedeni görmek için veriye ${kayitlar} arasında değişen başka sütunlar eklenebilir.`,
          sx,
          y,
          sw,
          13,
          METIN_2,
        );
      } else if (!maddeler.length) {
        y += yazi(pdf, "Verideki sütunlar bu farkı açıklamıyor.", sx, y, sw, 15, METIN, true);
        y += 6;
        y += yazi(
          pdf,
          "Kontrol edilecek: kaydın doğruluğu ve veride olmayan bir etken. Nedeni görmek için veriye bu farkla ilgili olabilecek başka sütunlar eklenebilir.",
          sx,
          y,
          sw,
          11.5,
          METIN_2,
        );
        y += 12;
      }
      maddeler.forEach((m, k) => {
        const e = m.etken;
        const artiran = m.katki >= 0;
        const mRenk = artiran ? MAVI : TURUNCU;
        isaret(pdf, sx, y, String(k + 1), mRenk);
        const tx = sx + 34;
        const tw = sw - 34 - 110;
        const baslik = `${m.lehine ? "" : "Buna rağmen: "}${e.ad} ${degerYaz(m.deger, e.birim)}`;
        const bh = yazi(pdf, baslik, tx, y + 2, tw, 15, METIN, true, 1.2);
        yazi(pdf, farkYaz(m.katki, yBirim), tx + tw, y + 2, 110, 15, mRenk, true, 1.2, "right");
        let yy = y + 2 + bh + 4;
        const govde = `${n} ${kucuk(kayitAdi)} içinde ${m.siraYazi}; diğerlerinin ortalaması ${degerYaz(m.digerOrt, e.birim)}. ${baginCumlesi(e, yAd, xAd)}${m.guclu ? "" : " Bağ zayıf, dikkatli yorumlanmalı."}`;
        yy += yazi(pdf, govde, tx, yy, tw, 10.5, METIN_2);
        // Payın büyüklüğü
        pdf.setFillColor(ZEMIN);
        pdf.roundedRect(tx + tw + 20, y + 24, 90, 5, 2, 2, "F");
        pdf.setFillColor(mRenk);
        pdf.roundedRect(tx + tw + 20, y + 24, Math.max(3, (90 * Math.abs(m.katki)) / enBuyukKatki), 5, 2, 2, "F");
        y = yy + 9;
      });
      // Açıklanamayan kısım
      if (maddeler.length && Math.abs(s.kalan) >= Math.max(0.15 * Math.abs(s.fark), 0.25 * a.tipik)) {
        isaret(pdf, sx, y, "?", "#8e8e8e");
        const tx = sx + 34;
        const tw = sw - 34 - 110;
        yazi(pdf, "Açıklanamayan kısım", tx, y + 2, tw, 15, METIN, true, 1.2);
        yazi(pdf, farkYaz(s.kalan, yBirim), tx + tw, y + 2, 110, 15, METIN_3, true, 1.2, "right");
        y += 24;
        y += yazi(
          pdf,
          "Verideki sütunlar farkın bu kısmını açıklamıyor. Kontrol edilecek: kaydın doğruluğu ve veride olmayan bir etken.",
          tx,
          y,
          tw,
          10.5,
          METIN_2,
        );
        y += 12;
      }
      // Alt notlar
      const notlar: string[] = [];
      if (a.bagZayif)
        notlar.push(
          `Dikkat: ${kucuk(xAd)} ile ${kucuk(yAd)} arasındaki bağ zayıf, bu yüzden “beklenen” değer kaba bir tahmin.`,
        );
      if (s.grupNotu) notlar.push(s.grupNotu);
      const ilgisiz = a.etkenler.filter((e) => e.p >= 0.2).map((e) => e.ad);
      if (ilgisiz.length)
        notlar.push(`Bu farkla bağı görünmeyen sütunlar: ${ilgisiz.join(", ")}.`);
      notlar.push("Bunlar verideki birliktelikler; tek başına sebep olduklarını kanıtlamaz.");
      // Sığmayan notlar sondan atılır (birliktelik uyarısı son slaytta da var).
      const notH = () => notlar.reduce((t, x) => t + yaziYuksekligi(pdf, x, sw, 9.5) + 4, 0);
      while (notlar.length && y + 8 + notH() > H - 44) notlar.pop();
      let ny = Math.max(y + 8, H - 48 - notH());
      pdf.setDrawColor(AYRAC);
      pdf.setLineWidth(0.5);
      pdf.line(sx, ny - 8, W - K, ny - 8);
      for (const x of notlar) ny += yazi(pdf, x, sx, ny, sw, 9.5, METIN_3) + 4;

      // ---- Eylem slaytı: altındakiler için "Nasıl değiştirebiliriz?", üstündekiler için "Gelecekte neler yapılabilir?" ----
      const etkenler = s.nedenler.filter((x) => x.lehine).slice(0, 3);
      if (!etkenler.length) continue;
      no++;
      const ey0 = slayt(
        pdf,
        logo,
        {
          no,
          etiket: ust ? "Gelecek için fikirler" : "Nasıl değiştirebiliriz",
          baslik: ust ? `${s.etiket}: Gelecekte neler yapılabilir?` : `${s.etiket}: Nasıl değiştirebiliriz?`,
          alt: ust
            ? `${s.etiket} öne çıkaran yönleri korumalı; bu yönlerde geride kalan ${kayitlar} ondan örnek alabilir. Rakamlar veriye göre olası etkidir.`
            : `Her etken diğer ${uyum(kayitlar, "in", "ın")} ortalamasına gelirse veriye göre ne olabileceği. Bu yönde iyi olan ${kayitlar} örnek alınabilir.`,
        },
        renk,
      );
      let ey = ey0 + 26;
      const kolX = [K + 38, K + 260, K + 380, K + 500];
      pdf.setFont("Inter", "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(METIN_3);
      const basliklar = ust
        ? ["Etken", s.etiket, `Diğer ${kayitlar}`, "Fikir"]
        : ["Etken", "Şu an", "Hedef (ortalama)", "Olası etki ve fikir"];
      basliklar.forEach((b, k) => pdf.text(b, kolX[k], ey, { baseline: "top", maxWidth: k === 3 ? W - K - kolX[3] : 110 }));
      ey += 22;
      const satirH = (H - 92 - ey) / etkenler.length;
      etkenler.forEach((m, k) => {
        const e = m.etken;
        const yy = ey + k * satirH;
        pdf.setDrawColor(AYRAC);
        pdf.setLineWidth(0.5);
        pdf.line(K, yy - 8, W - K, yy - 8);
        isaret(pdf, K, yy, String(k + 1), renk);
        yazi(pdf, e.ad, kolX[0], yy + 2, 210, 15, METIN, true, 1.2);
        yazi(pdf, degerYaz(m.deger, e.birim), kolX[1], yy + 2, 110, 15, renk, true, 1.2);
        yazi(pdf, degerYaz(m.digerOrt, e.birim), kolX[2], yy + 2, 110, 15, METIN, true, 1.2);
        // Bu etkende en iyi ve en zayıf kayıtlar (kendisi hariç)
        const yukariIyi = e.bOrtak > 0;
        const digerleri = a.satirlar
          .map((r, j) => ({ ad: r.etiket, v: e.degerler[j], j }))
          .filter((d): d is { ad: string; v: number; j: number } => d.v !== null && d.j !== s.i)
          .sort((p, q) => (yukariIyi ? q.v - p.v : p.v - q.v));
        const fw = W - K - kolX[3];
        let fy = yy + 2;
        if (ust) {
          const zayif = digerleri.slice(-3).reverse();
          const kazanc = zayif.reduce((t, d) => t + Math.max(0, e.bOrtak * (m.digerOrt - d.v)), 0);
          fy += yazi(
            pdf,
            `Bu yön korunmalı. ${e.ad} en zayıf ${kayitlar}: ${zayif.map((d) => `${d.ad} (${degerYaz(d.v, e.birim)})`).join(", ")}.`,
            kolX[3],
            fy,
            fw,
            11,
            METIN,
          );
          fy += 3;
          yazi(
            pdf,
            `${s.etiket} bu konuda bu ${kayitlar} için örnek olabilir. Bunlar yalnızca ortalamaya gelse veriye göre toplam ${farkYaz(kazanc, yBirim)} ${kucuk(yAd)} artışı olası.`,
            kolX[3],
            fy,
            fw,
            10.5,
            METIN_2,
          );
        } else {
          const etki = e.bOrtak * (m.digerOrt - m.deger);
          const iyi = digerleri.slice(0, 2);
          fy += yazi(
            pdf,
            `${e.ad} ortalamaya gelirse veriye göre ${farkYaz(etki, yBirim)} ${kucuk(yAd)}.`,
            kolX[3],
            fy,
            fw,
            11,
            METIN,
            true,
          );
          fy += 3;
          yazi(
            pdf,
            `Bu konuda en iyi ${kayitlar}: ${iyi.map((d) => `${d.ad} (${degerYaz(d.v, e.birim)})`).join(", ")}. Onların nasıl çalıştığına bakılabilir.`,
            kolX[3],
            fy,
            fw,
            10.5,
            METIN_2,
          );
        }
      });
      const uyari =
        "Olası etkiler verideki birlikteliğe dayanır, kesin sonuç değildir. Neyin nasıl değişeceğine işletme karar verir; küçük bir denemeyle başlayıp sonraki raporda farka bakmak en sağlıklısı.";
      pdf.setFillColor(ZEMIN);
      const uh = yaziYuksekligi(pdf, uyari, W - K * 2 - 32, 10.5);
      pdf.roundedRect(K, H - 48 - uh - 20, W - K * 2, uh + 20, 8, 8, "F");
      yazi(pdf, uyari, K + 16, H - 48 - uh - 10, W - K * 2 - 32, 10.5, METIN_2);
    }

  // ---- Öne çıkanlardaki diğer bulgular ----
  for (const o of bilgiSlaytlari) {
    if (o.tur === "getiri" && g.svg) continue; // genel tablo slaytında anlatıldı
    no++;
    const y0 = slayt(pdf, logo, { no, etiket: "Öne çıkan", baslik: o.baslik, alt: o.metin });
    const y = y0 + 30;
    const solW = 330;
    pdf.setFillColor(ZEMIN);
    const nh = yaziYuksekligi(pdf, o.nasil, solW - 32, 12);
    pdf.roundedRect(K, y, solW, nh + 52, 8, 8, "F");
    yazi(pdf, "Nasıl hesaplandı?", K + 16, y + 16, solW - 32, 12, METIN, true);
    yazi(pdf, o.nasil, K + 16, y + 36, solW - 32, 12, METIN_2);
    const rx = K + solW + 40;
    const rw = W - K - rx;
    if (o.tur === "sira") {
      // İlk 3'ün ortak özellikleri: her sütunda ilk 3'ün ortalaması ve diğerlerinin ortalaması.
      const ust3 = new Set(o.noktalar ?? []);
      if (ust3.size) {
        let oy = y + nh + 52 + 22;
        yazi(pdf, "Ortak özellikleri", K, oy, solW, 14, METIN, true);
        oy += 22;
        type Oz = { metin: string; guc: number; hepsi: boolean };
        const ozler: Oz[] = [];
        for (const k of g.sayisalKolonlar) {
          if (k === g.yK) continue;
          const v = g.satirlar.map((r) => sayiOku(tablo.satirlar[r.sira]?.[k]));
          const ic = v.filter((x, i): x is number => x !== null && ust3.has(i));
          const dis = v.filter((x, i): x is number => x !== null && !ust3.has(i));
          if (ic.length < ust3.size || dis.length < 3) continue;
          const mi = ortalama(ic);
          const md = ortalama(dis);
          const sd = Math.sqrt(ortalama(dis.map((x) => (x - md) ** 2))) || 1;
          const yukari = mi >= md;
          const hepsi = ic.every((x) => (yukari ? x > md : x < md));
          const birim = birimAl(tablo.kolonlar[k]);
          ozler.push({
            metin: `${adSadele(tablo.kolonlar[k])}: ilk 3'te ${degerYaz(mi, birim)}, diğerlerinde ${degerYaz(md, birim)}${hepsi ? `. Üçü de ortalamanın ${yukari ? "üstünde" : "altında"}.` : "."}`,
            guc: Math.abs(mi - md) / sd,
            hepsi,
          });
        }
        ozler.sort((p, q) => Number(q.hepsi) - Number(p.hepsi) || q.guc - p.guc);
        if (grupAdi) {
          const gr = new Map<string, number>();
          g.satirlar.forEach((r, i) => ust3.has(i) && gr.set(r.grup, (gr.get(r.grup) ?? 0) + 1));
          const [enG, say] = [...gr.entries()].sort((p, q) => q[1] - p[1])[0] ?? ["", 0];
          if (say >= 2) ozler.unshift({ metin: `${grupAdi}: ${say === 3 ? "3'ü" : `${say}'si`} ${enG}.`, guc: 9, hepsi: true });
        }
        for (const oz of ozler.slice(0, 5)) {
          if (oy > H - 70) break;
          pdf.setFillColor(oz.hepsi ? MAVI : "#b9babd");
          pdf.circle(K + 4, oy + 6, 3, "F");
          oy += yazi(pdf, oz.metin, K + 14, oy, solW - 14, 11, oz.hepsi ? METIN : METIN_2) + 8;
        }
      }
      const ilk = [...g.satirlar]
        .map((s, i) => ({ s, i }))
        .sort((p, q) => q.s.y - p.s.y)
        .slice(0, 10);
      const vurgu = new Set(o.noktalar ?? []);
      cubuklar(
        pdf,
        ilk.map(({ s, i }) => ({ ad: s.etiket, deger: s.y, yazi: degerYaz(s.y, yBirim), vurgu: vurgu.has(i) })),
        rx,
        y,
        rw,
        Math.min(30, (H - 60 - y) / 10),
      );
    } else if (o.tur === "grup" && grupAdi && g.satirlar.every((s) => s.x > 0)) {
      const gruplar = new Map<string, number[]>();
      for (const s of g.satirlar) gruplar.set(s.grup, [...(gruplar.get(s.grup) ?? []), s.y / s.x]);
      const vurgu = new Set((o.noktalar ?? []).map((i) => g.satirlar[i].grup));
      const liste = [...gruplar.entries()]
        .map(([ad, l]) => ({ ad: `${ad} (${l.length})`, deger: ortalama(l), yazi: degerYaz(ortalama(l), yBirim), vurgu: vurgu.has(ad) }))
        .sort((p, q) => q.deger - p.deger)
        .slice(0, 10);
      yazi(pdf, `${xAd} başına ${kucuk(yAd)}, ${kucuk(grupAdi)} ortalaması`, rx, y - 22, rw, 11, METIN_3);
      cubuklar(pdf, liste, rx, y, rw, Math.min(30, (H - 60 - y) / liste.length));
    } else if (grafik) {
      const bosH = H - 52 - y;
      let gw = rw;
      let gh = gw * grafikOran;
      if (gh > bosH) {
        gh = bosH;
        gw = gh / grafikOran;
      }
      pdf.addImage(grafik, "PNG", rx, y, gw, gh, "grafik", "FAST");
    }
  }

  // ---- Hangi sütunlar farkla birlikte gidiyor? ----
  if (a && etkenVar) {
    no++;
    const liste = [...a.etkenler].sort((p, q) => p.p - q.p).slice(0, 6);
    let y = slayt(pdf, logo, {
      no,
      etiket: "Nedenler, tüm veride",
      baslik: enGuclu
        ? `Beklenenden farkı en çok ${kucuk(enGuclu.ad)} açıklıyor`
        : "Verideki sütunlar farkları açıklamıyor",
      alt: `Her sütun, ${kayitlar} arasındaki “beklenenden fark” ile karşılaştırıldı. Yukarıdaki slaytlardaki nedenler buradan geliyor.`,
    });
    y += 26;
    const satirH = Math.min(62, (H - 56 - y) / liste.length);
    for (const e of liste) {
      const bag = e.p < 0.05 ? "Net bağ" : e.p < 0.2 ? "Zayıf bağ" : "Bağ yok";
      const renk = e.p >= 0.2 ? "#8e8e8e" : e.b > 0 ? MAVI : TURUNCU;
      yazi(pdf, e.ad, K, y, 220, 15, METIN, true);
      // Bağ gücü çubuğu (|r|)
      pdf.setFillColor(ZEMIN);
      pdf.roundedRect(K, y + 26, 200, 6, 3, 3, "F");
      pdf.setFillColor(renk);
      pdf.roundedRect(K, y + 26, Math.max(3, 200 * Math.abs(e.r)), 6, 3, 3, "F");
      yazi(pdf, bag, K + 208, y + 22, 80, 10, renk, true);
      const adim = guzelAdim(e.sapma);
      // Kayıt slaytlarındaki paylarla tutarlı olsun diye seçilen sütunlarda ortak katsayı kullanılır.
      const etki = (e.secildi ? e.bOrtak : e.b) * adim;
      const cumle =
        e.p >= 0.2
          ? `${kayitlar.charAt(0).toLocaleUpperCase("tr")}${kayitlar.slice(1)} arasındaki farklarla bağı görünmüyor. Bu sütun farkları açıklamakta işe yaramıyor.`
          : `${e.birim === "%" ? `${yaz(adim)} puan` : `${yaz(adim)}${e.birim ? ` ${e.birim}` : ""}`} daha yüksek ${kucuk(e.ad)}, aynı ${kucuk(xAd)} ile yaklaşık ${farkYaz(etki, yBirim)} ${kucuk(yAd)} ile birlikte görülüyor. Ortalama ${degerYaz(e.ortalama, e.birim)}.`;
      yazi(pdf, cumle, K + 320, y + 2, W - K * 2 - 320, 12, METIN_2);
      pdf.setDrawColor(AYRAC);
      pdf.setLineWidth(0.5);
      pdf.line(K, y + satirH - 10, W - K, y + satirH - 10);
      y += satirH;
    }
  }

  // ---- Kalem kalem (Gartner tablolarındaki gibi: her grup için toplam, pay, verim ve beklenenden fark) ----
  if (a && grupAdi) {
    const gr = new Map<string, number[]>();
    a.satirlar.forEach((sa, i) => {
      if (!sa.grup || sa.grup === "(boş)") return;
      gr.set(sa.grup, [...(gr.get(sa.grup) ?? []), i]);
    });
    const liste = [...gr.entries()]
      .map(([ad, ix]) => {
        const yT = ix.reduce((t, i) => t + a.satirlar[i].y, 0);
        const xT = ix.reduce((t, i) => t + a.satirlar[i].x, 0);
        // "Grup bazında" slaytıyla aynı ölçü: kayıtların beklenenden farkının ortalaması.
        const oranlar = ix.filter((i) => a.beklenen[i] > 0).map((i) => a.fark[i] / a.beklenen[i]);
        return { ad, n: ix.length, yT, pay: toplamY ? yT / toplamY : 0, verim: xT ? yT / xT : NaN, fark: oranlar.length ? ortalama(oranlar) : 0 };
      })
      .sort((p, q) => q.yT - p.yT);
    if (liste.length >= 2 && liste.length <= 12) {
      no++;
      const enIyi = [...liste].filter((l) => l.n >= 3).sort((p, q) => q.fark - p.fark)[0] ?? liste[0];
      let y = slayt(pdf, logo, {
        no,
        etiket: "Kalem kalem",
        baslik: `En büyük pay ${liste[0].ad}: %${yaz(liste[0].pay * 100, 0)}. Beklenene göre en iyi ${enIyi.ad}`,
        alt: `Her ${bulunma(kucuk(grupAdi))} toplam ${kucuk(yAd)}, toplamdaki payı, 1 ${xTekil} başına ${kucuk(yAd)} ve aynı ${kucuk(xAd)} ile beklenene göre fark. Büyükten küçüğe.`,
      });
      y += 24;
      const kol = [K, K + 190, K + 260, K + 430, K + 540, K + 700];
      pdf.setFont("Inter", "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(METIN_3);
      [grupAdi, "Kayıt", `Toplam ${kucuk(yAd)}`, "Pay", `1 ${xTekil} başına`, "Beklenene göre"].forEach((b, i) =>
        pdf.text(b, kol[i], y, { baseline: "top" }),
      );
      y += 20;
      const satirH = Math.min(30, (H - 60 - y) / liste.length);
      for (const l of liste) {
        pdf.setDrawColor(AYRAC);
        pdf.setLineWidth(0.5);
        pdf.line(K, y - 5, W - K, y - 5);
        const soluk = l.n < 3;
        yazi(pdf, l.ad, kol[0], y + 2, 180, 12.5, soluk ? METIN_3 : METIN, !soluk);
        yazi(pdf, String(l.n), kol[1], y + 2, 60, 12.5, METIN_2);
        yazi(pdf, degerYaz(l.yT, yBirim), kol[2], y + 2, 160, 12.5, METIN);
        // Pay çubuğu
        pdf.setFillColor(ZEMIN);
        pdf.roundedRect(kol[3], y + 4, 60, 8, 2, 2, "F");
        pdf.setFillColor(MAVI);
        pdf.roundedRect(kol[3], y + 4, Math.max(2, 60 * l.pay), 8, 2, 2, "F");
        yazi(pdf, `%${yaz(l.pay * 100, 0)}`, kol[3] + 66, y + 2, 50, 12.5, METIN_2);
        yazi(pdf, isFinite(l.verim) ? degerYaz(l.verim, yBirim) : "-", kol[4], y + 2, 150, 12.5, METIN);
        yazi(
          pdf,
          `${l.fark >= 0 ? "+" : "-"}%${yaz(Math.abs(l.fark) * 100, 0)}`,
          kol[5],
          y + 2,
          120,
          12.5,
          soluk ? METIN_3 : l.fark >= 0 ? MAVI : TURUNCU,
          true,
        );
        y += satirH;
      }
      yazi(pdf, "Soluk satırlar 3'ten az kayıtlı; oradaki fark tesadüf olabilir.", K, Math.min(y + 6, H - 56), 600, 9.5, METIN_3);
    }
  }

  // ---- Yerlere göre (grup) ----
  if (a && grupAdi) {
    const gruplar = new Map<string, number[]>();
    a.satirlar.forEach((s, i) => {
      if (!s.grup || s.grup === "(boş)" || !(a.beklenen[i] > 0)) return;
      gruplar.set(s.grup, [...(gruplar.get(s.grup) ?? []), a.fark[i] / a.beklenen[i]]);
    });
    const liste = [...gruplar.entries()]
      .map(([ad, l]) => ({ ad, n: l.length, oran: ortalama(l) }))
      .sort((p, q) => q.oran - p.oran);
    if (liste.length >= 2 && liste.length <= 14) {
      no++;
      // Başlık, en az 3 kaydı olan yerlerden kurulur (2 kayıtlık yerde fark tesadüf olabilir).
      const guvenli = liste.filter((l) => l.n >= 3);
      const en = (guvenli.length >= 2 ? guvenli : liste)[0];
      const son = (guvenli.length >= 2 ? guvenli : liste).at(-1)!;
      let y = slayt(pdf, logo, {
        no,
        etiket: `${grupAdi} bazında`,
        baslik: `${en.ad} beklenenin %${yaz(Math.abs(en.oran) * 100, 0)} ${en.oran >= 0 ? "üstünde" : "altında"}, ${son.ad} %${yaz(Math.abs(son.oran) * 100, 0)} ${son.oran >= 0 ? "üstünde" : "altında"}`,
        alt: `Her ${bulunma(kucuk(grupAdi))} ${kayitlar} için beklenenden farkın ortalaması. Parantez içinde kayıt sayısı; 3'ten az kayıtlı yerlerde fark tesadüf olabilir.`,
      });
      y += 30;
      const satirH = Math.min(34, (H - 60 - y) / liste.length);
      const orta = K + 470;
      const yari = 300;
      const enB = Math.max(...liste.map((l) => Math.abs(l.oran)), 1e-9);
      pdf.setDrawColor(METIN_3);
      pdf.setLineWidth(0.8);
      pdf.line(orta, y - 6, orta, y + satirH * liste.length);
      liste.forEach((l, k) => {
        const yy = y + k * satirH;
        const renk = l.oran >= 0 ? MAVI : TURUNCU;
        yazi(pdf, `${l.ad} (${l.n})`, K, yy + 3, 200, 13, l.n < 3 ? METIN_3 : METIN, l.n >= 3);
        const uz = (yari * Math.abs(l.oran)) / enB;
        pdf.setFillColor(l.n < 3 ? "#c9cacd" : renk);
        if (l.oran >= 0) pdf.roundedRect(orta, yy + 2, Math.max(2, uz), 16, 3, 3, "F");
        else pdf.roundedRect(orta - Math.max(2, uz), yy + 2, Math.max(2, uz), 16, 3, 3, "F");
        const t = `${l.oran >= 0 ? "+" : "-"}%${yaz(Math.abs(l.oran) * 100, 0)}`;
        pdf.setFont("Inter", "bold");
        pdf.setFontSize(11);
        pdf.setTextColor(l.n < 3 ? METIN_3 : renk);
        if (l.oran >= 0) pdf.text(t, orta + Math.max(2, uz) + 8, yy + 10, { baseline: "middle" });
        else pdf.text(t, orta - Math.max(2, uz) - 8, yy + 10, { baseline: "middle", align: "right" });
      });
      yazi(pdf, "Beklenenin altında", orta - 150, y + satirH * liste.length + 6, 140, 10, METIN_3, false, 1.3, "right");
      yazi(pdf, "Beklenenin üstünde", orta + 10, y + satirH * liste.length + 6, 140, 10, METIN_3);
    }
  }

  // ---- Sonraki adımlar ----
  if (a && satirSlaytlari.length) {
    no++;
    let y = slayt(pdf, logo, {
      no,
      etiket: "Sonraki adımlar",
      baslik: "Nereye bakmalı?",
      alt: "Her madde, verideki en büyük etkene dayanıyor. Kesin sebebi görmek için yerinde kontrol gerekir.",
    });
    y += 28;
    for (const i of satirSlaytlari) {
      const s = a.aciklama(i);
      const ust = s.fark >= 0;
      const ilk = s.nedenler.find((x) => x.lehine);
      const kalanBuyuk = Math.abs(s.kalan) >= 0.5 * Math.abs(s.fark);
      const ilkPay = ilk ? Math.abs(ilk.katki) / Math.abs(s.fark) : 0;
      let cumle: string;
      if (ilk && ilkPay < 0.25) {
        const e = ilk.etken;
        cumle = `Verideki sütunlar farkın çoğunu açıklamıyor; kaydın doğruluğu ve veride olmayan etkenler kontrol edilmeli. En yakın işaret: ${kucuk(e.ad)} ${degerYaz(ilk.deger, e.birim)}, diğerlerinin ortalaması ${degerYaz(ilk.digerOrt, e.birim)}.`;
      } else if (ilk) {
        const e = ilk.etken;
        cumle = `${e.ad} ${degerYaz(ilk.deger, e.birim)}, diğerlerinin ortalaması ${degerYaz(ilk.digerOrt, e.birim)}. ${
          ust
            ? `Bu ${kucuk(kayitAdi)} nasıl çalışıyor, diğerlerine örnek olabilir mi bakılmalı.`
            : `Bu ${kucuk(e.ad)} farkının nedeni yerinde incelenmeli.`
        }${kalanBuyuk ? " Farkın önemli kısmı verideki sütunlarla açıklanamıyor." : ""}`;
      } else cumle = "Verideki sütunlar bu farkı açıklamıyor; kaydın doğruluğu ve veride olmayan etkenler kontrol edilmeli.";
      isaret(pdf, K, y, ust ? "+" : "-", ust ? MAVI : TURUNCU);
      yazi(pdf, `${s.etiket}: ${farkYaz(s.fark, yBirim)} (%${yaz(Math.abs(s.oran) * 100, 0)} ${ust ? "üstünde" : "altında"})`, K + 38, y + 2, W - K * 2 - 40, 16, METIN, true);
      y += 26;
      y += yazi(pdf, cumle, K + 38, y, W - K * 2 - 40, 12.5, METIN_2);
      y += 20;
    }
    y += 6;
    pdf.setFillColor(ZEMIN);
    const not =
      "Beklenen değer, aynı " +
      kucuk(xAd) +
      " ile tipik sonuçtur (tüm kayıtlara çizilen düz çizgi). Nedenler, verideki diğer sütunların bu farkla birlikte nasıl değiştiğine bakılarak hesaplandı. Bunlar birliktelik gösterir, tek başına sebep olduğunu kanıtlamaz. Veriler yalnızca tarayıcıda işlendi, hiçbir sunucuya gönderilmedi.";
    const nh = yaziYuksekligi(pdf, not, W - K * 2 - 32, 10.5);
    const ny = Math.max(y, H - 52 - nh - 24);
    // Sığmıyorsa not yazılmaz (aynı uyarı kayıt slaytlarında da var).
    if (ny + nh + 24 <= H - 44) {
      pdf.roundedRect(K, ny, W - K * 2, nh + 24, 8, 8, "F");
      yazi(pdf, not, K + 16, ny + 12, W - K * 2 - 32, 10.5, METIN_2);
    }
  }

  // ---- Kapsam (NRF'nin "tahmine neler dâhil" sayfası gibi): neyi kapsıyor, neyi kapsamıyor, kanıt dereceleri ----
  {
    no++;
    let y = slayt(pdf, logo, {
      no,
      etiket: "Kapsam",
      baslik: "Bu rapor neyi kapsıyor, neyi kapsamıyor?",
    });
    y += 26;
    const yarim = (W - K * 2 - 40) / 2;
    const kapsar = [
      `${g.kaynak}: ${n} ${kucuk(kayitAdi)}${tablo.satirlar.length > n ? `; eksik değerli ${tablo.satirlar.length - n} satır hesaba katılmadı` : ""}.`,
      `Karşılaştırılan iki sütun: ${xTam} ve ${yTam}.${grupAdi ? ` Gruplar: ${grupAdi}.` : ""}`,
      `Nedenler için kullanılan diğer sütunlar: ${a && a.etkenler.length ? a.etkenler.map((e) => e.ad).join(", ") : "yok"}.`,
      ...(gel
        ? [`Gelecek tahmini: ${gel.zamanAdi} sütununa göre ${gel.seri.length} ${DONEM_ADI[gel.donem]} veri, ${gel.tahmin.length} ${DONEM_ADI[gel.donem]} ileri.`]
        : []),
    ];
    const kapsamaz = [
      "Veride olmayan etkenler: fiyat, rakip, hava, ekonomi, kampanya takvimi. Bunlar bilinmeden sonuçlar okunmamalı.",
      gel
        ? "Tahmin geçmişteki desenin sürdüğünü varsayar; ani bir değişikliği önceden göremez."
        : "Veri tek bir dönemin fotoğrafı: zaman sütunu (ay, hafta, tarih) olmadığı için gelecek tahmini yapılmadı. Aylık veriyle yüklenirse rapora tahmin eklenir.",
      "Birlikte değişmek sebep olmak demek değildir. Nedenler verideki birlikteliklerdir; kesin sebep yerinde görülür.",
      "Rakamlar yuvarlanmıştır; aralıklar “büyük ihtimalle” demektir, kesin sınır değildir.",
    ];
    const liste = (baslik: string, maddeler: string[], x: number, renk: string) => {
      let yy = y;
      yazi(pdf, baslik, x, yy, yarim, 15, METIN, true);
      yy += 26;
      for (const m of maddeler) {
        pdf.setFillColor(renk);
        pdf.circle(x + 4, yy + 7, 3, "F");
        yy += yazi(pdf, m, x + 16, yy, yarim - 16, 11.5, METIN_2, false, 1.3) + 10;
      }
      return yy;
    };
    const y1 = liste("Kapsıyor", kapsar, K, MAVI);
    const y2 = liste("Kapsamıyor", kapsamaz, K + yarim + 40, TURUNCU);
    let yy = Math.max(y1, y2) + 10;
    const dereceler: [Kanit, string][] = [
      ["guclu", "Tesadüf ihtimali %1'in altında ya da fark olağan dalgalanmanın çok dışında."],
      ["orta", "Tesadüf ihtimali %5'in altında."],
      ["isaret", "Veri az ya da fark olağan dalgalanmaya yakın; sonraki raporda da sürüyor mu bakılmalı."],
      ["olcum", "Hesap değil, sayım (ör. pay, sıralama)."],
    ];
    if (yy + 30 + dereceler.length * 20 < H - 44) {
      yazi(pdf, "Kanıt dereceleri", K, yy, 400, 13, METIN, true);
      yy += 22;
      for (const [k, m] of dereceler) {
        yazi(pdf, KANIT_ADI[k], K, yy, 120, 11, k === "guclu" ? MAVI : METIN, true);
        yazi(pdf, m, K + 120, yy, W - K * 2 - 120, 11, METIN_2);
        yy += 20;
      }
    }
  }

  // Bu raporun özeti, sonraki raporda "geçen rapordan bu yana" kıyası için saklanır.
  gecmisYaz(gecmisAnahtar, {
    tarih: new Date().toISOString(),
    n,
    toplam: toplamY,
    ortalama: toplamY / Math.max(1, n),
    getiri: egimDegeri,
    tahmin: gel
      ? { no: gel.tahmin[0].no, etiket: gel.tahmin[0].etiket, orta: gel.tahmin[0].orta, alt: gel.tahmin[0].alt80, ust: gel.tahmin[0].ust80 }
      : null,
  });

  // İlk boş sayfa (jsPDF açılışta bir sayfa ekler) kapak oldu; sonraki slaytlar addPage ile geldi.
  altBilgi(pdf, `${g.kaynak}, ${n} kayıt`);
  dosyaIndir(`sp4-sunum-${xAd}-${yAd}.pdf`, pdf.output("blob"));
}
