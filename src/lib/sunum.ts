/*
 * "Raporu indir": analizi 16:9 slayt sunumu olarak (PDF) indirir.
 * Her slaytta tek bir bulgu ve verideki sütunlara dayanan "neden" açıklaması var.
 * Hepsi tarayıcıda üretilir, hiçbir yere gönderilmez.
 */
import { logoTuvaleCiz, SP4_BOY, SP4_GEN } from "@/components/SP4Logo";
import type { Icgoru } from "./icgoru";
import { ortalama } from "./istatistik";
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
import type { Tablo } from "./veri";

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
};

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

type Cerceve = { no: number; etiket: string; baslik: string; alt?: string };

/** Beyaz slayt: üstte bölüm etiketi ve logo, büyük başlık, altta kaynak ve sayfa. Başlığın bittiği y'yi döner. */
function slayt(pdf: PDF, logo: Tuval, c: Cerceve, renk = MAVI): number {
  pdf.addPage([W, H], "landscape");
  pdf.setFillColor("#ffffff");
  pdf.rect(0, 0, W, H, "F");
  pdf.setFillColor(renk);
  pdf.rect(K, 40, 22, 3, "F");
  yazi(pdf, `${String(c.no).padStart(2, "0")}   ${c.etiket}`, K + 32, 35, 600, 11, renk, true);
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
    pdf.text(`SP4 | sp4.live    Kaynak: ${kaynak}`, K, H - 22, { baseline: "middle" });
    pdf.text(`${i} / ${n}`, W - K, H - 22, { baseline: "middle", align: "right" });
  }
}

/** Numaralı yuvarlak işaret. */
function isaret(pdf: PDF, x: number, y: number, metin: string, renk: string) {
  pdf.setFillColor(renk);
  pdf.circle(x + 11, y + 11, 11, "F");
  yazi(pdf, metin, x, y + 4.5, 22, 11, "#ffffff", true, 1, "center");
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
  const bilgiSlaytlari = g.icgoruler.filter((o) => o.tur !== "iyi" && o.tur !== "dikkat");
  const etkenVar = !!a && a.etkenler.length > 0;
  const enGuclu = a?.etkenler.filter((e) => e.p < 0.2).sort((p, q) => Math.abs(q.r) - Math.abs(p.r))[0];

  // Grafik resmi bir kez üretilir, her yerde aynı adla (dosyaya bir kez girer) kullanılır.
  const grafik = g.svg ? (await grafikResmi(g.svg, 2)).toDataURL("image/png") : null;
  const grafikOran = g.svg ? g.svg.height.baseVal.value / g.svg.width.baseVal.value : 1;

  // ---- 1. Kapak ----
  pdf.addImage(kapakZemini(), "JPEG", 0, 0, W, H);
  pdf.addImage(logo.acik, "PNG", K, 48, 92, (92 * (SP4_BOY * 4 + 40)) / (SP4_GEN * 4 + 40));
  yazi(pdf, "Analiz sunumu", K, 196, 600, 14, "#aeb6d6", true);
  yazi(pdf, `${xAd} ve ${kucuk(yAd)}`, K, 222, 700, 46, "#ffffff", true, 1.12);
  yazi(
    pdf,
    `${n} ${kucuk(kayitAdi)} için öne çıkanlar ve nedenleri. Nedenler yalnızca yüklenen verideki sütunlardan hesaplandı.`,
    K,
    330,
    560,
    15,
    "#c9cee3",
  );
  yazi(pdf, `${g.kaynak}, ${n} kayıt. ${tarih}`, K, H - 62, 600, 11, "#8f96b5");

  // ---- 2. Kısaca ----
  const ozet: { baslik: string; renk: string }[] = [];
  for (const o of bilgiSlaytlari.filter((o) => o.tur === "getiri")) ozet.push({ baslik: o.baslik, renk: MAVI });
  if (a) for (const i of satirSlaytlari) {
    const s = a.aciklama(i);
    const ilk = s.nedenler.find((x) => x.lehine);
    ozet.push({
      baslik: `${satirBasligi(s)}${ilk ? `. En büyük etken: ${kucuk(ilk.etken.ad)}` : ""}`,
      renk: s.fark >= 0 ? MAVI : TURUNCU,
    });
  }
  for (const o of bilgiSlaytlari.filter((o) => o.tur !== "getiri")) ozet.push({ baslik: o.baslik, renk: MAVI });
  if (enGuclu) ozet.push({ baslik: `Beklenenden farkı en iyi açıklayan sütun: ${kucuk(enGuclu.ad)}`, renk: MAVI });

  let no = 2;
  {
    let y = slayt(pdf, logo, { no, etiket: "Kısaca", baslik: `Bu sunumda ${ozet.length} bulgu var` });
    y += 28;
    const satir = Math.min(52, (H - 70 - y) / Math.max(1, ozet.length));
    ozet.slice(0, 8).forEach((o, i) => {
      isaret(pdf, K, y + i * satir, String(i + 1), o.renk);
      yazi(pdf, o.baslik, K + 38, y + i * satir + 3, W - K * 2 - 40, 17, METIN, i === 0);
      pdf.setDrawColor(AYRAC);
      pdf.setLineWidth(0.5);
      if (i < ozet.length - 1) pdf.line(K + 38, y + i * satir + satir - 12, W - K, y + i * satir + satir - 12);
    });
  }

  // ---- 3. Genel tablo: grafik ----
  if (g.svg) {
    no++;
    const getiri = g.icgoruler.find((o) => o.tur === "getiri");
    let y = slayt(pdf, logo, {
      no,
      etiket: "Genel tablo",
      baslik: getiri ? getiri.baslik : `${xAd} ve ${kucuk(yAd)}`,
      alt: getiri ? `${getiri.metin} ${getiri.nasil}` : `Her nokta bir ${kucuk(kayitAdi)}. Çizgi, ${kucuk(xAd)} değerine göre beklenen ${kucuk(yAd)} değerini gösterir.`,
    });
    y += 16;
    const bosH = H - 48 - y;
    let gw = W - K * 2;
    let gh = gw * grafikOran;
    if (gh > bosH) {
      gh = bosH;
      gw = gh / grafikOran;
    }
    pdf.addImage(grafik!, "PNG", (W - gw) / 2, y, gw, gh, "grafik", "FAST");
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
          `Dikkat: ${kucuk(xAd)} ile ${kucuk(yAd)} arasındaki bağ zayıf, bu yüzden "beklenen" değer kaba bir tahmin.`,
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
      alt: `Her sütun, ${kayitlar} arasındaki "beklenenden fark" ile karşılaştırıldı. Yukarıdaki slaytlardaki nedenler buradan geliyor.`,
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

  // İlk boş sayfa (jsPDF açılışta bir sayfa ekler) kapak oldu; sonraki slaytlar addPage ile geldi.
  altBilgi(pdf, `${g.kaynak}, ${n} kayıt`);
  dosyaIndir(`sp4-sunum-${xAd}-${yAd}.pdf`, pdf.output("blob"));
}
