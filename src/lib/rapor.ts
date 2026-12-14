/*
 * "Raporu indir" ve "Grafiği indir". Hepsi tarayıcıda üretilir, hiçbir yere gönderilmez.
 * Rapor, ekranda görünen kartların metninden kurulur; böylece ekranda ne yazıyorsa raporda o yazar.
 */
import { logoTuvaleCiz } from "@/components/SP4Logo";

const MAVI = "#0a66d8";

/** Açık temanın renkleriyle SVG'yi düz metne çevirir (odak modu açık olsa bile rapor beyaz kalır). */
function acikTemadaSvg(svg: SVGSVGElement): string {
  const kok = document.documentElement;
  const onceki = kok.dataset.tema;
  delete kok.dataset.tema;
  const stil = getComputedStyle(kok);
  const metin = new XMLSerializer()
    .serializeToString(svg)
    .replace(
      /var\((--[\w-]+)\)/g,
      (_, ad: string) => stil.getPropertyValue(ad).trim() || "#000",
    )
    .replace(
      /font-family="[^"]*"/g,
      'font-family="Inter, -apple-system, Segoe UI, Helvetica, Arial, sans-serif"',
    );
  if (onceki) kok.dataset.tema = onceki;
  return metin;
}

function resimYukle(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, hata) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = hata;
    img.src = src;
  });
}

async function svgTuvale(svg: SVGSVGElement, olcek: number) {
  const w = svg.width.baseVal.value;
  const h = svg.height.baseVal.value;
  const img = await resimYukle(
    "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(acikTemadaSvg(svg)),
  );
  return { img, w, h, olcek };
}

function logoCiz(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  yukseklik: number,
) {
  logoTuvaleCiz(g, x, y, yukseklik, "#1d1d1f");
}

export type GrafikBilgi = {
  baslik: string;
  altBaslik: string;
  efsane: { ad: string; renk: string; cizgi?: boolean }[];
  not: string;
};

/** Başlıklı, açıklamalı, yüksek çözünürlüklü grafik görseli. */
export async function grafikGorseli(
  svg: SVGSVGElement,
  b: GrafikBilgi,
): Promise<HTMLCanvasElement> {
  const { img, w, h } = await svgTuvale(svg, 3);
  const O = 3;
  const kenar = 40;
  const ust = 118;
  const alt = 64;
  const W = Math.max(w + kenar * 2, 900);
  const H = ust + h + alt;
  const c = document.createElement("canvas");
  c.width = W * O;
  c.height = H * O;
  const g = c.getContext("2d")!;
  g.scale(O, O);
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);
  const yazi = "Inter, -apple-system, Segoe UI, Helvetica, Arial, sans-serif";
  g.fillStyle = "#1d1d1f";
  g.font = `700 24px ${yazi}`;
  g.fillText(b.baslik, kenar, 46);
  g.fillStyle = "#6e6e73";
  g.font = `400 14px ${yazi}`;
  g.fillText(b.altBaslik, kenar, 70);
  // Efsane
  let ex = kenar;
  g.font = `500 13px ${yazi}`;
  for (const e of b.efsane) {
    g.fillStyle = e.renk;
    if (e.cizgi) g.fillRect(ex, 95, 16, 2.5);
    else {
      g.beginPath();
      g.arc(ex + 5, 96, 5, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#1d1d1f";
    const bx = ex + (e.cizgi ? 22 : 15);
    g.fillText(e.ad, bx, 100);
    ex = bx + g.measureText(e.ad).width + 22;
  }
  logoCiz(g, W - kenar - 99, 24, 35);
  g.drawImage(img, (W - w) / 2, ust, w, h);
  g.fillStyle = "#86868b";
  g.font = `400 12px ${yazi}`;
  g.fillText(b.not, kenar, H - 26);
  g.textAlign = "right";
  g.fillText("sp4.live", W - kenar, H - 26);
  return c;
}

/** Ekrandaki grafiğin yalnızca kendisi, açık temada, beyaz zeminde. */
export async function grafikResmi(
  svg: SVGSVGElement,
  olcek = 3,
): Promise<HTMLCanvasElement> {
  const { img, w, h } = await svgTuvale(svg, olcek);
  const c = document.createElement("canvas");
  c.width = w * olcek;
  c.height = h * olcek;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export function tuvaliIndir(c: HTMLCanvasElement, ad: string) {
  c.toBlob((blob) => blob && dosyaIndir(ad, blob), "image/png");
}

/** Dosya adını her tarayıcıda sorunsuz olacak şekilde sadeleştirir (Türkçe harfler düz harfe). */
export function dosyaAdi(ad: string): string {
  const harf: Record<string, string> = {
    ç: "c",
    ğ: "g",
    ı: "i",
    ö: "o",
    ş: "s",
    ü: "u",
  };
  const [kok, uzanti] = ad.match(/^(.*?)(\.[a-z0-9]+)?$/i)!.slice(1);
  const sade = kok
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (h) => harf[h])
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${sade || "sp4"}${uzanti ?? ""}`;
}

export function dosyaIndir(ad: string, icerik: Blob) {
  const url = URL.createObjectURL(icerik);
  const a = document.createElement("a");
  a.href = url;
  a.download = dosyaAdi(ad);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- Ekrandaki kartlardan metin ----------

type Blok = { tur: "baslik" | "ara" | "metin"; yazi: string };

const ATLA =
  /^(Nasıl hesaplandı\?|Grafikte göster|Grafiği indir|Raporu indir|En kârlı sayıyı bul|Yeni veri|Teste başla|Hazırlanıyor)$/;

/** Bir öğenin görünen metnini parçalara böler. */
function parcalar(e: HTMLElement): string[] {
  return e.innerText
    .split("\n")
    .map((x) => x.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** Bir kartı rapora uygun satırlara çevirir. */
function kartMetni(kart: HTMLElement, genislik: number): Blok[] {
  const kopya = kart.cloneNode(true) as HTMLElement;
  // Kutulara yazılan değerler (ör. şu anki personel) metin olarak görünsün.
  const asil = kart.querySelectorAll("input");
  kopya.querySelectorAll("input").forEach((inp, i) => {
    const deger = (asil[i] as HTMLInputElement | undefined)?.value ?? "";
    const s = document.createElement("span");
    s.textContent = deger || "(boş)";
    inp.replaceWith(s);
  });

  const kap = document.createElement("div");
  kap.style.cssText = `position:fixed;left:-10000px;top:0;width:${genislik}px;`;
  kap.appendChild(kopya);
  document.body.appendChild(kap);

  // Yan yana duran parçalar (ör. sayı ve birimi) birbirine yapışmasın.
  kopya
    .querySelectorAll('[class*="ml-"]')
    .forEach((e) => e.before(document.createTextNode(" ")));
  kopya.querySelectorAll<HTMLElement>("[data-rapor-metin]").forEach((e) => {
    e.textContent = e.dataset.raporMetin ?? "";
  });
  kopya
    .querySelectorAll("svg, [data-rapor-gizle], .sr-only")
    .forEach((e) => e.remove());
  kopya.querySelectorAll("details").forEach((d) => d.setAttribute("open", ""));
  kopya.querySelectorAll("button").forEach((b) => {
    const t = b.textContent?.trim() ?? "";
    if (!t || ATLA.test(t)) b.remove();
  });
  // Tablolar: her satır "Satır adı: sütun değer, sütun değer".
  kopya.querySelectorAll("table").forEach((t) => {
    const satirlar = Array.from(t.querySelectorAll("tr")).map((tr) =>
      Array.from(tr.children).map((c) =>
        (c as HTMLElement).innerText.replace(/\s+/g, " ").trim(),
      ),
    );
    const baslik = t.querySelector("thead") ? satirlar.shift() : undefined;
    const kutu = document.createElement("div");
    for (const r of satirlar) {
      if (!r.some(Boolean)) continue;
      const [ad, ...degerler] = r;
      const yazi = degerler
        .map((v, k) => (baslik?.[k + 1] ? `${baslik[k + 1]} ${v}` : v))
        .filter(Boolean)
        .join(", ");
      const d = document.createElement("div");
      d.textContent = yazi ? `${ad}: ${yazi}` : ad;
      kutu.appendChild(d);
    }
    t.replaceWith(kutu);
  });
  // Etiket ve değeri tek satırda: "Ne koyuyorsunuz?: Personel sayısı".
  kopya.querySelectorAll<HTMLElement>("[data-rapor-satir]").forEach((e) => {
    const [ilk, ...kalan] = parcalar(e);
    e.textContent = kalan.length
      ? `${ilk.replace(/[:?]$/, (m) => (m === "?" ? "?" : ""))}: ${kalan.join(", ")}`
      : (ilk ?? "");
    e.style.display = "block";
  });
  kopya
    .querySelectorAll("[data-rapor-ara]")
    .forEach((h) => (h.textContent = `§A§${h.textContent?.trim()}`));
  kopya
    .querySelectorAll("h1, h2")
    .forEach((h) => (h.textContent = `§B§${h.textContent?.trim()}`));
  kopya
    .querySelectorAll("h3, h4, summary")
    .forEach((h) => (h.textContent = `§A§${h.textContent?.trim()}`));

  const ham = kopya.innerText;
  kap.remove();

  const bloklar: Blok[] = [];
  for (const satir of ham
    .split("\n")
    .map((s) => s.replace(/\s+/g, " ").trim())) {
    if (!satir) continue;
    if (satir.startsWith("§B§"))
      bloklar.push({ tur: "baslik", yazi: satir.slice(3) });
    else if (satir.startsWith("§A§"))
      bloklar.push({ tur: "ara", yazi: satir.slice(3) });
    else bloklar.push({ tur: "metin", yazi: satir });
  }
  return bloklar;
}

/** Kartları ekrandaki sıralarıyla bulur (iç içe kartlar tek sayılır). */
function kartlar(kok: HTMLElement): HTMLElement[] {
  const hepsi = Array.from(kok.querySelectorAll<HTMLElement>(".shadow-kart"));
  return hepsi.filter((k) => !hepsi.some((u) => u !== k && u.contains(k)));
}

const OLCEK = 2;
const KART_GENISLIK = 760;

/** Raporda kartların sırası: önce kısa sonuçlar, sonra ayrıntı. */
function kartSirasi(k: HTMLElement): number {
  const b = k.querySelector("h2")?.textContent ?? "";
  if (b.startsWith("Öne çıkanlar")) return 0;
  if (b.startsWith("Bir birim daha")) return 1;
  if (b.startsWith("Karşılaştırma")) return 3;
  if (k.querySelector("svg[data-ana-grafik]")) return 2;
  return 4;
}

/** Her kartın ekrandaki görünümünü, açık temada ve açıklamaları açık olarak resme çevirir. */
async function kartResimleri(kok: HTMLElement, svg: SVGSVGElement | null) {
  const { toCanvas } = await import("html-to-image");
  const html = document.documentElement;
  const onceki = html.dataset.tema;
  delete html.dataset.tema;
  const kapaliDetay = Array.from(kok.querySelectorAll("details")).filter(
    (d) => !d.open,
  );
  kapaliDetay.forEach((d) => (d.open = true));
  // Boş kutulardaki örnek yazı (ör. "ör. 90.000") girilmiş değer sanılmasın.
  const bosKutular = Array.from(kok.querySelectorAll("input")).filter(
    (i) => !i.value && i.placeholder,
  );
  const ipuclari = bosKutular.map((i) => i.placeholder);
  bosKutular.forEach((i) => (i.placeholder = "Girilmedi"));
  // Grafik kartında grafik çıkınca yanındaki liste tüm genişliği kullansın.
  const bloklar = Array.from(
    kok.querySelectorAll<HTMLElement>("[data-rapor-blok]"),
  );
  bloklar.forEach((e) => (e.style.display = "block"));
  // Yeni açılan bölümlerin giriş animasyonu bitsin.
  await new Promise((r) => setTimeout(r, 1100));
  // Henüz ekrana girmediği için görünmez duran (animasyonu bekleyen) parçalar da görünsün.
  const soluk = Array.from(kok.querySelectorAll<HTMLElement>("[style]")).filter(
    (e) => e.style.opacity !== "" || e.style.transform !== "",
  );
  const eskiler = soluk.map((e) => [e.style.opacity, e.style.transform]);
  soluk.forEach((e) => {
    e.style.opacity = "1";
    e.style.transform = "none";
  });
  try {
    await new Promise((r) => setTimeout(r, 60));
    const sirali = kartlar(kok)
      .filter((k) => k.offsetHeight > 40)
      .sort((a, b) => kartSirasi(a) - kartSirasi(b));
    const sonuc: { kart: HTMLElement; c: HTMLCanvasElement }[] = [];
    for (const kart of sirali) {
      // Her kart aynı genişlikte çizilsin ki raporda yazılar aynı boyda dursun.
      const eskiStil = kart.getAttribute("style");
      kart.style.width = `${KART_GENISLIK}px`;
      kart.style.maxWidth = "none";
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const c = await toCanvas(kart, {
        pixelRatio: OLCEK,
        backgroundColor: "#ffffff",
        cacheBust: false,
        filter: (n) =>
          !(n instanceof Element && n.hasAttribute("data-rapor-gizle")) &&
          (n as Node) !== svg,
      });
      if (eskiStil === null) kart.removeAttribute("style");
      else kart.setAttribute("style", eskiStil);
      sonuc.push({ kart, c });
    }
    return sonuc;
  } finally {
    kapaliDetay.forEach((d) => (d.open = false));
    bloklar.forEach((e) => (e.style.display = ""));
    bosKutular.forEach((inp, i) => (inp.placeholder = ipuclari[i]));
    soluk.forEach((e, i) => {
      e.style.opacity = eskiler[i][0];
      e.style.transform = eskiler[i][1];
    });
    if (onceki) html.dataset.tema = onceki;
  }
}

let fontlar: Promise<[string, string]> | null = null;
export function fontlariYukle() {
  const oku = async (yol: string) => {
    const b = new Uint8Array(await (await fetch(yol)).arrayBuffer());
    let s = "";
    for (let i = 0; i < b.length; i += 0x8000)
      s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return btoa(s);
  };
  fontlar ??= Promise.all([
    oku("/fonts/Inter-Regular.ttf"),
    oku("/fonts/Inter-ExtraBold.ttf"),
  ]);
  return fontlar;
}

export type RaporBilgi = {
  kaynak: string;
  kayit: number;
  xAdi: string;
  yAdi: string;
  grafik: GrafikBilgi;
};

/** Ekrandaki her şeyi tek bir PDF raporunda toplar. */
export async function raporIndir(
  kok: HTMLElement,
  svg: SVGSVGElement | null,
  b: RaporBilgi,
) {
  const [{ jsPDF }, [normal, kalin]] = await Promise.all([
    import("jspdf"),
    fontlariYukle(),
  ]);
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  pdf.addFileToVFS("Inter-Regular.ttf", normal);
  pdf.addFont("Inter-Regular.ttf", "Inter", "normal");
  pdf.addFileToVFS("Inter-ExtraBold.ttf", kalin);
  pdf.addFont("Inter-ExtraBold.ttf", "Inter", "bold");

  const SW = 210;
  const SH = 297;
  const K = 16;
  const GEN = SW - K * 2;
  let y = K;

  const yeniSayfa = () => {
    pdf.addPage();
    y = K;
  };
  const yerVar = (h: number) => {
    if (y + h > SH - 18) yeniSayfa();
  };

  // Logo
  const lc = document.createElement("canvas");
  lc.width = 460;
  lc.height = 170;
  logoCiz(lc.getContext("2d")!, 0, 5, 160);
  pdf.addImage(lc.toDataURL("image/png"), "PNG", K, y, 27.1, 10);
  pdf.setFont("Inter", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor("#86868b");
  const tarih = new Date().toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  pdf.text(tarih, SW - K, y + 6, { align: "right" });
  y += 20;

  pdf.setFont("Inter", "bold");
  pdf.setFontSize(20);
  pdf.setTextColor("#1d1d1f");
  pdf.text(`${b.xAdi} ve ${b.yAdi}`, K, y);
  y += 7;
  pdf.setFont("Inter", "normal");
  pdf.setFontSize(10.5);
  pdf.setTextColor("#6e6e73");
  pdf.text(`Analiz raporu. Kaynak: ${b.kaynak}, ${b.kayit} kayıt.`, K, y);
  y += 8;

  // Grafik
  if (svg) {
    const c = await grafikGorseli(svg, b.grafik);
    const h = (GEN * c.height) / c.width;
    pdf.addImage(c.toDataURL("image/png"), "PNG", K, y, GEN, h);
    y += h + 6;
  }

  const metinYaz = (
    yazi: string,
    boy: number,
    renk: string,
    kalinMi = false,
    girinti = 0,
  ) => {
    pdf.setFont("Inter", kalinMi ? "bold" : "normal");
    pdf.setFontSize(boy);
    pdf.setTextColor(renk);
    const satirlar = pdf.splitTextToSize(yazi, GEN - girinti) as string[];
    const sh = boy * 0.42;
    for (const s of satirlar) {
      yerVar(sh);
      pdf.text(s, K + girinti, y + sh * 0.8);
      y += sh;
    }
  };

  // Kartlar ekrandaki görünümleriyle (çubuklar, büyük rakamlar) resim olarak eklenir.
  // Resim alınamazsa metin olarak yazılır.
  let resimler: { kart: HTMLElement; c: HTMLCanvasElement }[] = [];
  try {
    resimler = await kartResimleri(kok, svg);
  } catch {
    resimler = [];
  }

  if (resimler.length) {
    const ARA = 5;
    let satir: { c: HTMLCanvasElement; w: number; h: number }[] = [];
    const satiriBas = () => {
      if (!satir.length) return;
      const h = Math.max(...satir.map((r) => r.h));
      yerVar(h);
      let x = K;
      for (const r of satir) {
        pdf.addImage(r.c.toDataURL("image/png"), "PNG", x, y, r.w, r.h);
        x += r.w + ARA;
      }
      y += h + ARA;
      satir = [];
    };
    const alt = SH - 18;
    for (const { c } of resimler) {
      const w = GEN;
      const h = (w * c.height) / c.width;
      const dolu = satir.reduce((a, r) => a + r.w + ARA, 0);
      if (w < GEN && dolu + w <= GEN && h <= alt - K) {
        satir.push({ c, w, h });
        continue;
      }
      satiriBas();
      if (h <= alt - y) {
        pdf.addImage(c.toDataURL("image/png"), "PNG", K, y, w, h);
        y += h + ARA;
        continue;
      }
      // Sayfaya sığmayan uzun kart: parça parça bölünür.
      const mmBasinaPx = c.width / w;
      let kaynakY = 0;
      while (kaynakY < c.height) {
        let bos = alt - y;
        if (bos < 40) {
          yeniSayfa();
          bos = alt - y;
        }
        const parcaPx = Math.min(
          c.height - kaynakY,
          Math.floor(bos * mmBasinaPx),
        );
        const p = document.createElement("canvas");
        p.width = c.width;
        p.height = parcaPx;
        p.getContext("2d")!.drawImage(
          c,
          0,
          kaynakY,
          c.width,
          parcaPx,
          0,
          0,
          c.width,
          parcaPx,
        );
        const ph = parcaPx / mmBasinaPx;
        pdf.addImage(p.toDataURL("image/png"), "PNG", K, y, w, ph);
        y += ph;
        kaynakY += parcaPx;
        if (kaynakY < c.height) yeniSayfa();
      }
      y += ARA;
    }
    satiriBas();
  } else
    for (const kart of kartlar(kok)) {
      const bloklar = kartMetni(kart, Math.min(kart.offsetWidth || 700, 760));
      if (!bloklar.some((x) => x.tur === "metin")) continue;
      let ilk = true;
      for (const bl of bloklar) {
        if (bl.tur === "baslik") {
          yerVar(16);
          y += ilk ? 4 : 3;
          pdf.setDrawColor(MAVI);
          pdf.setLineWidth(0.6);
          pdf.line(K, y, K + 10, y);
          y += 3;
          metinYaz(bl.yazi, 14, "#1d1d1f", true);
          y += 1.5;
        } else if (bl.tur === "ara") {
          yerVar(10);
          y += 2;
          metinYaz(bl.yazi, 11, "#1d1d1f", true);
          y += 0.5;
        } else {
          metinYaz(bl.yazi, 10, "#333336");
          y += 1;
        }
        ilk = false;
      }
      y += 3;
    }

  yerVar(14);
  y += 4;
  metinYaz(
    "Bu rapordaki rakamlar yüklenen kayıtlardan hesaplandı. Kayıtlar arasındaki farklara dayanır, kesin bir garanti değildir. Veriler yalnızca tarayıcıda işlendi, hiçbir sunucuya gönderilmedi.",
    8.5,
    "#86868b",
  );

  const n = pdf.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i);
    pdf.setFont("Inter", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor("#86868b");
    pdf.text("SP4 | sp4.live", K, SH - 9);
    pdf.text(`${i} / ${n}`, SW - K, SH - 9, { align: "right" });
  }

  dosyaIndir(`sp4-rapor-${b.xAdi}-${b.yAdi}.pdf`, pdf.output("blob"));
}
