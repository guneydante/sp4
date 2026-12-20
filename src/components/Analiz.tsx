"use client";

import {
  grafikGorseli,
  tuvaliIndir,
  type GrafikBilgi,
} from "@/lib/rapor";
import { useEffect, useMemo, useRef, useState, useId } from "react";
import AcilirListe from "./AcilirListe";
import {
  aykiriDegerler,
  guvenilirlik,
  iliskiGucu,
  kategorikFrekans,
  MODEL_ADLARI,
  MODEL_TEKNIK,
  pearson,
  pYaz,
  regresyon,
  sayiBicim,
  sayisalFrekans,
  spearman,
  tanimlayici,
  verimlilik,
  type ModelTuru,
} from "@/lib/istatistik";
import { dosyalariOku, sayiOku, sayisalMi, type Tablo } from "@/lib/veri";
import type { Dosya } from "@/lib/baglanti";
import DosyaBaglantilari from "./DosyaBaglantilari";
import SacilimGrafigi, { type Nokta } from "./SacilimGrafigi";
import Histogram from "./Histogram";
import Baloncuk from "./Baloncuk";
import Pano from "./Pano";
import KartYigini from "./KartYigini";
import RaporAyarlari, { type MarkaBilgi } from "./RaporAyarlari";
import EkBirim, { adSade, birimAyikla } from "./EkBirim";
import { KANIT_ADI, oneCikanlar, type Icgoru } from "@/lib/icgoru";
import { GELECEK_ADI, gelecekTahmini } from "@/lib/gelecek";
import HyzerImza from "./Hyzer";
import GelecekTahmini, { tahminMetinleri, yuvarla } from "./GelecekTahmini";
import {
  AkisYazi,
  Belir,
  GirisSessiz,
  EGRI,
  SegmentliKontrol,
  SekmeGecisi,
} from "./Hareket";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import {
  CaretRightIcon,
  CheckIcon,
  DownloadSimpleIcon,
  MapPinIcon,
  QuestionIcon,
  StarIcon,
  TrendUpIcon,
  WarningCircleIcon,
  RankingIcon,
  ChartLineDownIcon,
  CalendarDotsIcon,
  XIcon,
} from "@phosphor-icons/react";

const SERI = ["var(--seri-1)", "var(--seri-2)", "var(--seri-3)"];
const DIGER = "var(--diger)";
const MODELLER: ModelTuru[] = [
  "dogrusal",
  "polinom2",
  "polinom3",
  "logaritmik",
  "ustel",
];

type Sekme = "ozet" | "iliski" | "dagilim" | "dikkat" | "verimlilik";
const SEKMELER: { id: Sekme; ad: string }[] = [
  { id: "ozet", ad: "Özet" },
  { id: "iliski", ad: "Bağ ve tahmin" },
  { id: "dagilim", ad: "Değer aralıkları" },
  { id: "dikkat", ad: "Sıra dışı olanlar" },
  { id: "verimlilik", ad: "Verimlilik" },
];

const yuzdeYaz = (v: number, b = 0) =>
  isFinite(v) ? `%${(v * 100).toFixed(b).replace(".", ",")}` : "-";

type KartAyar = {
  xK: number;
  yK: number;
  grupK: number;
  etiketK: number;
  dagilimK: number;
};

/** Bir dosya ilk açıldığında hangi sütunların seçili geleceği. */
function kartBaslangic(tablo: Tablo): KartAyar {
  const sayisal = tablo.kolonlar
    .map((_, i) => i)
    .filter((i) => sayisalMi(tablo, i));
  const metin = tablo.kolonlar
    .map((_, i) => i)
    .filter((i) => !sayisal.includes(i));
  const grup =
    metin.find((k) => {
      const farkli = new Set(tablo.satirlar.map((s) => s[k])).size;
      // Her satırda farklı olan kolon (ör. isim) grup değil, etikettir
      return farkli >= 2 && farkli <= Math.min(10, tablo.satirlar.length / 2);
    }) ?? -1;
  return {
    xK: sayisal[0] ?? 0,
    yK: sayisal[1] ?? sayisal[0] ?? 0,
    grupK: grup,
    etiketK: metin.find((k) => k !== grup) ?? metin[0] ?? -1,
    dagilimK: sayisal[1] ?? sayisal[0] ?? 0,
  };
}

/** Kart için noktalar: grup renkleri her dosyanın kendi gruplarından. */
function grupRenkleri(veri: { grup: string }[], grupVar: boolean) {
  const sira = grupVar ? kategorikFrekans(veri.map((v) => v.grup)) : [];
  const renk = new Map(sira.map((g, i) => [g.etiket, i < 3 ? SERI[i] : DIGER]));
  const ilk = sira.slice(0, 3).map((g, i) => ({ ad: g.etiket, renk: SERI[i] }));
  const efsane =
    sira.length > 3
      ? [...ilk, { ad: `Diğer (${sira.length - 3})`, renk: DIGER }]
      : ilk;
  return { sira, renk, efsane };
}

function satirlariAl(tablo: Tablo, a: KartAyar): VeriSatiri[] {
  const satirlar: VeriSatiri[] = [];
  tablo.satirlar.forEach((s, i) => {
    const x = sayiOku(s[a.xK]);
    const y = sayiOku(s[a.yK]);
    if (x === null || y === null) return;
    satirlar.push({
      x,
      y,
      etiket: a.etiketK >= 0 && s[a.etiketK] ? s[a.etiketK] : `Satır ${i + 1}`,
      grup: a.grupK >= 0 ? s[a.grupK] || "(boş)" : "",
      sira: i,
    });
  });
  return satirlar;
}

function sonucHesapla(xs: number[], ys: number[]): Sonuc {
  const p = pearson(xs, ys);
  const s = spearman(xs, ys);
  const regler = Object.fromEntries(
    MODELLER.map((m) => [m, regresyon(xs, ys, m)]),
  ) as Record<ModelTuru, ReturnType<typeof regresyon>>;
  const ay = aykiriDegerler(xs, ys, regler.dogrusal);
  const ver = verimlilik(xs, ys);
  return { p, s, regler, ay, ver, tx: tanimlayici(xs), ty: tanimlayici(ys) };
}

function enIyiModelBul(sonuc: Sonuc | null) {
  return sonuc
    ? MODELLER.filter((m) => !sonuc.regler[m].hata).sort(
        (a, b) => sonuc.regler[b].duzeltilmisR2 - sonuc.regler[a].duzeltilmisR2,
      )[0]
    : undefined;
}

// ---------- Ortak parçalar ----------

export function Kart({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-[12px] bg-yuzey shadow-kart ${className}`}>
      {children}
    </section>
  );
}

function Bolum({
  baslik,
  alt,
  hyzer = false,
  children,
}: {
  baslik: string;
  alt?: string;
  /** Bu bölümün yorumunu Hyzer yazıyorsa başlığın yanında imzası görünür. */
  hyzer?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[17px] font-semibold tracking-tight">{baslik}</h3>
        {hyzer && <HyzerImza />}
      </div>
      {alt && <p className="mt-0.5 text-[13px] text-metin-2">{alt}</p>}
      <div className="mt-3">{children}</div>
    </div>
  );
}

function Rozet({
  guvenli,
  children,
}: {
  guvenli: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ${
        guvenli ? "bg-vurgu-zemin text-vurgu" : "bg-dolgu text-metin-2"
      }`}
    >
      {children}
    </span>
  );
}

function Secim({
  etiket,
  deger,
  secenekler,
  onChange,
  bosEtiket,
}: {
  etiket: string;
  deger: number;
  secenekler: { deger: number; ad: string }[];
  onChange: (v: number) => void;
  bosEtiket?: string;
}) {
  const etiketId = useId();
  const liste = bosEtiket
    ? [{ deger: -1, ad: bosEtiket }, ...secenekler]
    : secenekler;
  return (
    <div data-rapor-satir className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span id={etiketId} className="px-1 text-[13px] text-metin-2">
        {etiket}
      </span>
      <AcilirListe
        deger={deger}
        secenekler={liste}
        onChange={onChange}
        etiketId={etiketId}
      />
    </div>
  );
}

const ICGORU_IKON: Record<Icgoru["tur"], React.ReactNode> = {
  tahmin: <CalendarDotsIcon size={18} weight="fill" />,
  getiri: <TrendUpIcon size={18} weight="bold" />,
  iyi: <StarIcon size={18} weight="fill" />,
  grup: <MapPinIcon size={18} weight="fill" />,
  dikkat: <WarningCircleIcon size={18} weight="fill" />,
  sira: <RankingIcon size={18} weight="fill" />,
  esik: <ChartLineDownIcon size={18} weight="bold" />,
};

/** İlk bakışta okunacak birkaç kısa bulgu. */
function OneCikanlar({
  liste,
  secili,
  onSec,
}: {
  liste: Icgoru[];
  secili: string | null;
  onSec: (baslik: string | null) => void;
}) {
  const azalt = useReducedMotion();
  return (
    <Belir className="rounded-[12px] bg-yuzey p-4 shadow-kart sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-[17px] font-semibold tracking-tight">
          Öne çıkanlar
        </h2>
        <HyzerImza />
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 2xl:grid-cols-4">
        {liste.map((o, sira) => {
          const tiklanir = !!o.noktalar?.length;
          const acik = secili === o.baslik;
          const Kap = tiklanir ? "button" : "div";
          return (
            <motion.li
              key={sira}
              className="flex"
              initial={azalt ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.8,
                ease: EGRI,
                delay: 0.25 + sira * 0.12,
              }}
            >
              <div
                className={`flex w-full flex-col rounded-[8px] transition-[background-color,box-shadow] duration-300 ${
                  acik ? "bg-vurgu-zemin ring-2 ring-vurgu/60" : "bg-dolgu-2"
                }`}
              >
                <Kap
                  {...(tiklanir
                    ? {
                        type: "button" as const,
                        "aria-pressed": acik,
                        title: acik
                          ? "Grafikteki vurguyu kaldır"
                          : "Grafikte göster",
                        onClick: () => onSec(acik ? null : o.baslik),
                      }
                    : {})}
                  className={`flex w-full gap-3 rounded-[8px] px-3.5 pb-1.5 pt-3 text-left ${
                    tiklanir ? "bas cursor-pointer hover:bg-dolgu" : ""
                  }`}
                >
                  <span
                    className="mt-0.5 shrink-0"
                    style={{
                      color:
                        o.tur === "dikkat"
                          ? "var(--kritik)"
                          : o.tur === "iyi"
                            ? "var(--seri-2)"
                            : "var(--vurgu)",
                    }}
                    aria-hidden
                  >
                    {ICGORU_IKON[o.tur]}
                  </span>
                  <span className="min-w-0">
                    <span
                      data-rapor-ara
                      className="block text-[15px] font-semibold leading-snug"
                    >
                      {o.baslik}
                    </span>
                    {o.kanit && (
                      <span
                        className={`mt-1 inline-block rounded-[4px] px-1.5 py-px text-[11px] font-medium ${
                          o.kanit === "guclu"
                            ? "bg-vurgu-zemin text-vurgu"
                            : o.kanit === "isaret"
                              ? "bg-dolgu text-metin-3"
                              : "bg-dolgu text-metin-2"
                        }`}
                      >
                        {KANIT_ADI[o.kanit]}
                      </span>
                    )}
                    {/* Kısa hâlde iki satır; tıklayınca açılır, tekrar tıklayınca kapanır. */}
                    <span
                      className={`mt-0.5 block text-[13px] leading-snug text-metin-2 ${
                        tiklanir && !acik ? "line-clamp-2" : ""
                      }`}
                    >
                      {o.metin}
                    </span>
                    {tiklanir && (
                      <span
                        data-rapor-gizle
                        className="mt-1 block text-[12px] font-medium text-vurgu"
                      >
                        {acik
                          ? "Grafikte gösteriliyor. Kapatmak için tıklayın"
                          : "Grafikte göster"}
                      </span>
                    )}
                  </span>
                </Kap>
                <details
                  className={`group mt-auto px-3.5 pb-2.5 pl-[42px] ${
                    tiklanir && !acik ? "hidden" : ""
                  }`}
                >
                  <summary className="cursor-pointer list-none text-[12px] text-metin-3 hover:text-metin-2 [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Nasıl hesaplandı?</span>
                    <span data-rapor-gizle className="hidden group-open:inline">
                      Kapat
                    </span>
                  </summary>
                  <p className="mt-1 text-[12px] leading-snug text-metin-2">
                    {o.nasil}
                  </p>
                </details>
              </div>
            </motion.li>
          );
        })}
      </ul>
    </Belir>
  );
}

function Dugme({
  onClick,
  children,
  title,
}: {
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="bas inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] bg-vurgu-zemin px-3.5 py-1.5 text-[13px] font-medium text-vurgu hover:brightness-95"
    >
      {children}
    </button>
  );
}

function Not({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3 text-[12px] leading-relaxed text-metin-3">{children}</p>
  );
}

function Ayrinti({
  baslik,
  children,
}: {
  baslik: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group rounded-[8px] bg-dolgu-2 px-4 py-3">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-[15px] font-medium text-vurgu">
        <CaretRightIcon
          size={13}
          weight="bold"
          className="transition group-open:rotate-90"
          aria-hidden
        />
        {baslik}
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}

const thSinif =
  "px-3 py-2 text-left text-[12px] font-medium text-metin-2 border-b border-ayrac";
const tdSinif = "sayi px-3 py-2.5 text-[15px] border-b border-ayrac/60";

// ---------- Ana bileşen ----------

export default function Analiz({
  dosyalar,
  onDosyaEkle,
  onYeni,
}: {
  dosyalar: Dosya[];
  onDosyaEkle: (yeni: Dosya[]) => void;
  onYeni: () => void;
}) {
  // Her yüklenen dosya karoselde bir kart. Öndeki kartın dosyası analiz edilir.
  const [onde, setOnde] = useState(0);
  const [gecis, setGecis] = useState(0);
  const aktifSira = Math.min(onde, dosyalar.length - 1);
  const { tablo, kaynak } = dosyalar[aktifSira];
  // Her kartın sütun seçimleri ayrı saklanır; dokunulmamışsa varsayılan kullanılır.
  const varsayilanlar = useMemo(
    () => dosyalar.map((d) => kartBaslangic(d.tablo)),
    [dosyalar],
  );
  const [degisiklik, setDegisiklik] = useState<
    Record<number, Partial<KartAyar>>
  >({});
  const ayarAl = (i: number): KartAyar => ({
    ...varsayilanlar[i],
    ...degisiklik[i],
  });
  const ayar = ayarAl(aktifSira);
  const ayarYaz = (k: keyof KartAyar) => (v: number) =>
    setDegisiklik((d) => ({ ...d, [aktifSira]: { ...d[aktifSira], [k]: v } }));
  const { xK, yK, grupK, etiketK, dagilimK } = ayar;
  const setXK = ayarYaz("xK");
  const setYK = ayarYaz("yK");
  const setGrupK = ayarYaz("grupK");
  const setEtiketK = ayarYaz("etiketK");
  const setDagilimK = ayarYaz("dagilimK");
  function kartSec(i: number) {
    if (i === aktifSira) return;
    setOnde(i);
    setGecis((g) => g + 1);
    setSeciliIcgoru(null);
    setFiltreGrup(null);
  }

  const sayisalKolonlar = useMemo(
    () => tablo.kolonlar.map((_, i) => i).filter((i) => sayisalMi(tablo, i)),
    [tablo],
  );
  const metinKolonlar = useMemo(
    () =>
      tablo.kolonlar
        .map((_, i) => i)
        .filter((i) => !sayisalKolonlar.includes(i)),
    [tablo, sayisalKolonlar],
  );

  // Karoselin "Excel ekle" kartı ve alttaki düğme için dosya seçici
  const ekleRef = useRef<HTMLInputElement>(null);
  const [ekleHata, setEkleHata] = useState<string | null>(null);
  async function dosyaEkle(liste: FileList | null) {
    const secilen = Array.from(liste ?? []);
    if (!secilen.length) return;
    setEkleHata(null);
    try {
      const yeni = await dosyalariOku(secilen);
      onDosyaEkle(yeni);
      kartSec(dosyalar.length);
    } catch (e) {
      setEkleHata(e instanceof Error ? e.message : "Dosya okunamadı.");
    }
  }
  const [model, setModel] = useState<ModelTuru>("dogrusal");
  const [sekme, setSekme] = useState<Sekme>("ozet");
  const [seciliIcgoru, setSeciliIcgoru] = useState<string | null>(null);
  const [filtreGrup, setFiltreGrup] = useState<string | null>(null);
  const grafikKartRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [hazirlaniyor, setHazirlaniyor] = useState<"rapor" | "grafik" | null>(
    null,
  );
  const grafikRef = useRef<HTMLDivElement>(null);
  // Veri yüklenince ilk iş grafiği göster: sayfa grafiğe kendiliğinden kayar.
  useEffect(() => {
    const azalt = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Sonuçlar zaten ekranın üst yarısındaysa (geniş ekran) kaydırma yok;
    // böylece giriş animasyonu kaymayla karışmadan görünür.
    const z = setTimeout(() => {
      const el = grafikRef.current;
      if (!el || el.getBoundingClientRect().top < window.innerHeight * 0.4)
        return;
      el.scrollIntoView({
        behavior: azalt ? "auto" : "smooth",
        block: "start",
      });
      // Üstteki vitrin önce kısalsın (1 sn), sonra karar verilsin
    }, 1100);
    return () => clearTimeout(z);
  }, []);

  const kolonSecenek = (liste: number[]) =>
    liste.map((i) => ({ deger: i, ad: tablo.kolonlar[i] }));

  const veri = useMemo(
    () => satirlariAl(tablo, { xK, yK, grupK, etiketK, dagilimK: 0 }),
    [tablo, xK, yK, grupK, etiketK],
  );

  const xs = useMemo(() => veri.map((v) => v.x), [veri]);
  const ys = useMemo(() => veri.map((v) => v.y), [veri]);
  const xAdi = tablo.kolonlar[xK];
  const yAdi = tablo.kolonlar[yK];
  const yeterli = veri.length >= 3;

  const sonuc = useMemo(
    () => (yeterli ? sonucHesapla(xs, ys) : null),
    [xs, ys, yeterli],
  );

  // Zaman sütunu (ay, tarih) varsa seçili "ne alıyorsunuz" sütununun gelecek tahmini.
  const gelecek = useMemo(() => gelecekTahmini(tablo, yK, undefined, xK), [tablo, yK, xK]);

  const icgorulerTemel = useMemo(
    () =>
      yeterli && xK !== yK
        ? oneCikanlar(
            veri,
            adSade(xAdi),
            adSade(yAdi),
            birimAyikla(yAdi),
            grupK >= 0 ? tablo.kolonlar[grupK] : null,
            etiketK >= 0 ? tablo.kolonlar[etiketK] : null,
          )
        : [],
    [veri, yeterli, xK, yK, xAdi, yAdi, grupK, etiketK, tablo],
  );
  // Gelecek tahmini varsa öne çıkanların başına geçer: okur önce "ne olacak?" sorusunun cevabını görür.
  const icgoruler = useMemo(() => {
    if (gelecek.durum !== "tamam") return icgorulerTemel;
    const m = tahminMetinleri(gelecek);
    const ilk = gelecek.tahmin[0];
    const iyiModel =
      gelecek.yontem === "model" && !!gelecek.deneme && gelecek.deneme.modelHata < gelecek.deneme.safHata;
    const o: Icgoru = {
      tur: "tahmin",
      kanit: !iyiModel || gelecek.seri.length < 12 ? "isaret" : gelecek.seri.length >= 24 ? "guclu" : "orta",
      baslik: `${GELECEK_ADI[gelecek.donem]} (${ilk.etiket}): ${yuvarla(ilk.orta)}${m.birim ? ` ${m.birim}` : ""} ${m.adK} bekleniyor`,
      metin: `Büyük ihtimalle ${yuvarla(ilk.alt80)} ile ${yuvarla(ilk.ust80)} arası.${
        gelecek.yillik
          ? ` Geçen yılın aynı dönemine göre %${Math.abs(gelecek.yillik.oran * 100).toLocaleString("tr-TR", { maximumFractionDigits: 0 })} ${gelecek.yillik.oran >= 0 ? "fazla" : "az"}.`
          : ""
      }`,
      nasil: m.guven,
    };
    // Mevsimli zaman verisinde "beklenenin üstünde/altında" kayıtlar çoğunlukla mevsimdir (ör. her aralık yüksek);
    // bunları ayrı bulgu gibi göstermek yanıltır, o yüzden çıkarılır. Mevsim, tahmin kartında anlatılıyor.
    const temel = gelecek.mevsimli
      ? icgorulerTemel.filter((x) => x.tur !== "iyi" && x.tur !== "dikkat")
      : icgorulerTemel;
    return [o, ...temel].slice(0, 5);
  }, [gelecek, icgorulerTemel]);

  // Seçili bulgu artık yoksa (ör. sütun değişti) vurgu kendiliğinden kalkar.
  const aktifIcgoru =
    icgoruler.find((o) => o.baslik === seciliIcgoru && o.noktalar?.length) ??
    null;
  const vurguKume = new Set(aktifIcgoru?.noktalar ?? []);

  useEffect(() => {
    if (!seciliIcgoru) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) setSeciliIcgoru(null);
    };
    document.addEventListener("keydown", tus);
    return () => document.removeEventListener("keydown", tus);
  }, [seciliIcgoru]);

  function icgoruSec(baslik: string | null) {
    setSeciliIcgoru(baslik);
    if (!baslik) return;
    // Grafik ekranda değilse (telefonda) grafiğe kaydır.
    const el = grafikKartRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.5) {
      const azalt = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      el.scrollIntoView({
        behavior: azalt ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  const { sira: grupSirasi, renk: grupRenk, efsane } = useMemo(
    () => grupRenkleri(veri, grupK >= 0),
    [veri, grupK],
  );
  // Seçili grup artık yoksa (ör. renk sütunu değişti) filtre kalkar.
  const aktifFiltre =
    filtreGrup && grupSirasi.some((g) => g.etiket === filtreGrup)
      ? filtreGrup
      : null;

  // Yandaki kartların verisi ve hesapları: kart tam haliyle çizilir ki
  // karosel kayarken ortaya gelen kart son haliyle aynı görünsün.
  const komsuAyarlar = [aktifSira - 1, aktifSira + 1]
    .filter((i) => i >= 0 && i < dosyalar.length)
    .map((i) => [i, ayarAl(i)] as const);
  const komsuAnahtar = JSON.stringify(komsuAyarlar);
  const komsular = useMemo(() => {
    const m = new Map<
      number,
      {
        veri: VeriSatiri[];
        xs: number[];
        ys: number[];
        xAdi: string;
        yAdi: string;
        sonuc: Sonuc;
        grup: ReturnType<typeof grupRenkleri>;
      }
    >();
    for (const [i, a] of JSON.parse(komsuAnahtar) as [number, KartAyar][]) {
      const t = dosyalar[i].tablo;
      const v = satirlariAl(t, a);
      if (v.length < 3 || a.xK === a.yK) continue;
      const kx = v.map((r) => r.x);
      const ky = v.map((r) => r.y);
      m.set(i, {
        veri: v,
        xs: kx,
        ys: ky,
        xAdi: t.kolonlar[a.xK],
        yAdi: t.kolonlar[a.yK],
        sonuc: sonucHesapla(kx, ky),
        grup: grupRenkleri(v, a.grupK >= 0),
      });
    }
    return m;
  }, [komsuAnahtar, dosyalar]);

  if (sayisalKolonlar.length < 2) {
    return (
      <Kart className="p-6">
        <p className="text-[17px] font-semibold">
          Bu veride karşılaştırılacak iki sayı sütunu bulunamadı.
        </p>
        <p className="mt-1 text-[15px] text-metin-2">
          Grafik için en az iki sütunda sayı olmalı. Bulunan sütunlar:{" "}
          {tablo.kolonlar.join(", ")}
        </p>
        <button
          onClick={onYeni}
          className="mt-4 rounded-[4px] bg-vurgu px-5 py-2 text-[15px] font-semibold text-white"
        >
          Başka veri yükle
        </button>
      </Kart>
    );
  }

  const reg = sonuc?.regler[model];
  const enIyiModel = enIyiModelBul(sonuc);
  const verimlilikGorunumu = sekme === "verimlilik";
  const dikkatKume = sonuc
    ? new Set([...sonuc.ay.iqr, ...sonuc.ay.etkili])
    : new Set<number>();

  function noktalarKur(
    satirlar: VeriSatiri[],
    s: Sonuc | null,
    aktif: boolean,
    renkler: Map<string, string>,
    grupVar: boolean,
  ): Nokta[] {
    const dikkat = s
      ? new Set([...s.ay.iqr, ...s.ay.etkili])
      : new Set<number>();
    const verHarita = new Map(s?.ver.satirlar.map((v) => [v.indeks, v]) ?? []);
    return satirlar.map((v, i) => {
      const vs = verHarita.get(i);
      const ek: string[] = [];
      if (verimlilikGorunumu && vs)
        ek.push(
          `Verimlilik puanı %${vs.goreliVerimlilik.toFixed(0)}, ${vs.bolge.toLocaleLowerCase("tr")}`,
        );
      if (sekme === "dikkat" && dikkat.has(i)) ek.push("Sıra dışı");
      return {
        id: i,
        x: v.x,
        y: v.y,
        etiket: v.etiket,
        grup: grupVar ? v.grup : undefined,
        renk: grupVar ? (renkler.get(v.grup) ?? DIGER) : SERI[0],
        isaretli: sekme === "dikkat" && dikkat.has(i),
        vurgu: aktif && vurguKume.has(i),
        gizli: aktif && !!aktifFiltre && v.grup !== aktifFiltre,
        ekBilgi: ek,
      };
    });
  }
  const noktalar = noktalarKur(veri, sonuc, true, grupRenk, grupK >= 0);

  function grafikBilgisi(): GrafikBilgi {
    const cizgi = reg && !reg.hata && !verimlilikGorunumu;
    return {
      baslik: `${xAdi} ve ${yAdi}`,
      altBaslik: `${kaynak}, ${veri.length} kayıt${aktifFiltre ? `. Gösterilen: ${aktifFiltre}` : ""}${
        aktifIcgoru ? `. Vurgulanan: ${aktifIcgoru.baslik}` : ""
      }`,
      efsane: [
        ...(grupK >= 0 ? efsane : []),
        ...(cizgi
          ? [
              {
                ad: `Çizgi: ${MODEL_ADLARI[model].toLocaleLowerCase("tr")}`,
                renk: "#1d1d1f",
                cizgi: true,
              },
            ]
          : []),
      ].map((e) => ({
        ...e,
        renk: e.renk.startsWith("var(")
          ? getComputedStyle(document.documentElement)
              .getPropertyValue(e.renk.slice(4, -1))
              .trim() || "#0a66d8"
          : e.renk,
      })),
      not: `Her nokta bir kayıt. Yatay: ${xAdi}, dikey: ${yAdi}.${
        sonuc
          ? ` Bağın gücü: ${guvenilirlik(sonuc.p.p).etiket.toLocaleLowerCase("tr")}.`
          : ""
      }`,
    };
  }

  async function grafigiIndir() {
    if (!svgRef.current || hazirlaniyor) return;
    setHazirlaniyor("grafik");
    try {
      const c = await grafikGorseli(svgRef.current, grafikBilgisi());
      tuvaliIndir(c, `sp4-grafik-${xAdi}-${yAdi}.png`);
    } finally {
      setHazirlaniyor(null);
    }
  }

  async function raporuIndir(marka: MarkaBilgi) {
    if (!grafikRef.current || hazirlaniyor) return;
    setHazirlaniyor("rapor");
    try {
      // Rapor artık slayt sunumu: her slaytta bir bulgu ve verideki sütunlardan nedenleri.
      const { sunumIndir } = await import("@/lib/sunum");
      await sunumIndir({
        tablo,
        satirlar: veri,
        xK,
        yK,
        grupK,
        etiketK,
        sayisalKolonlar,
        icgoruler,
        kaynak,
        svg: svgRef.current,
        marka,
        gelecek,
      });
    } finally {
      setHazirlaniyor(null);
    }
  }

  const guv = sonuc ? guvenilirlik(sonuc.p.p) : null;

  type KartVerisi = {
    kaynak: string;
    xAdi: string;
    yAdi: string;
    xs: number[];
    ys: number[];
    sonuc: Sonuc;
    reg: ReturnType<typeof regresyon>;
    enIyiModel: ModelTuru | undefined;
    noktalar: Nokta[];
    grupSirasi: typeof grupSirasi;
    grupRenk: Map<string, string>;
    efsane: typeof efsane;
    filtre: string | null;
  };
  const ondeKart: KartVerisi | null =
    sonuc && reg && yeterli
      ? {
          kaynak,
          xAdi,
          yAdi,
          xs,
          ys,
          sonuc,
          reg,
          enIyiModel,
          noktalar,
          grupSirasi,
          grupRenk,
          efsane,
          filtre: aktifFiltre,
        }
      : null;
  function komsuKart(i: number): KartVerisi | null {
    const k = komsular.get(i);
    if (!k) return null;
    return {
      kaynak: dosyalar[i].kaynak,
      xAdi: k.xAdi,
      yAdi: k.yAdi,
      xs: k.xs,
      ys: k.ys,
      sonuc: k.sonuc,
      reg: k.sonuc.regler[model],
      enIyiModel: enIyiModelBul(k.sonuc),
      noktalar: noktalarKur(
        k.veri,
        k.sonuc,
        false,
        k.grup.renk,
        k.grup.sira.length > 0,
      ),
      grupSirasi: k.grup.sira,
      grupRenk: k.grup.renk,
      efsane: k.grup.efsane,
      filtre: null,
    };
  }

  /** Grafik kartı; aktif olmayan kart karoselde yanda duran kopyadır. */
  function kartCiz(i: number, aktif: boolean) {
    const d = aktif ? ondeKart : komsuKart(i);
    if (!d)
      return (
        <Kart className="p-6 text-[15px]">
          <p className="text-[13px] text-metin-3">{dosyalar[i].kaynak}</p>
          <p className="mt-1">
            Seçilen sütunlarda en az 3 dolu satır gerekiyor. Sütun seçimlerini
            değiştirin.
          </p>
        </Kart>
      );
    const gorunenIcgoru = aktif ? aktifIcgoru : null;
    return (
              <Kart className="p-4 sm:p-6">
                <div className="mb-3 flex flex-wrap items-start gap-x-4 gap-y-3">
                  <div className="min-w-0">
                    {dosyalar.length > 1 && (
                      <p className="mb-0.5 truncate text-[12px] font-medium uppercase tracking-[0.06em] text-metin-3">
                        {d.kaynak}
                      </p>
                    )}
                    <h2 className="text-[20px] font-semibold leading-snug tracking-tight">
                      {d.xAdi} ve {d.yAdi}
                    </h2>
                    {d.grupSirasi.length > 1 && d.grupSirasi.length <= 12 && (
                      <p
                        data-rapor-gizle
                        className="mt-1 text-[12px] text-metin-3"
                      >
                        {d.filtre
                          ? `Sadece ${d.filtre} gösteriliyor. Hepsine dönmek için yeniden tıklayın.`
                          : "Birine tıklayın, grafikte sadece o görünsün."}
                      </p>
                    )}
                    <div
                      data-rapor-gizle
                      className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-metin-2"
                    >
                      {d.grupSirasi.length > 1 && d.grupSirasi.length <= 12
                        ? d.grupSirasi.map((g) => {
                            const acik = d.filtre === g.etiket;
                            const soluk = !!d.filtre && !acik;
                            return (
                              <button
                                key={g.etiket}
                                type="button"
                                aria-pressed={acik}
                                title={
                                  acik
                                    ? "Hepsini göster"
                                    : `Sadece ${g.etiket} göster`
                                }
                                onClick={() =>
                                  setFiltreGrup(acik ? null : g.etiket)
                                }
                                className={`bas -mx-1 flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-[background-color,opacity] duration-300 ${
                                  acik
                                    ? "bg-vurgu-zemin font-medium text-vurgu"
                                    : "hover:bg-dolgu-2"
                                } ${soluk ? "opacity-45" : ""}`}
                              >
                                <span
                                  className="inline-block h-2.5 w-2.5 rounded-full"
                                  style={{
                                    background: d.grupRenk.get(g.etiket) ?? DIGER,
                                  }}
                                />
                                {g.etiket}
                              </button>
                            );
                          })
                        : d.efsane.map((e) => (
                            <span
                              key={e.ad}
                              className="flex items-center gap-1.5"
                            >
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full"
                                style={{ background: e.renk }}
                              />
                              {e.ad}
                            </span>
                          ))}
                      {!d.reg.hata && !verimlilikGorunumu && (
                        <span className="flex items-center gap-1.5">
                          <span
                            className="inline-block h-[2px] w-4 rounded"
                            style={{ background: "var(--egri)" }}
                          />
                          Çizgi: {MODEL_ADLARI[model].toLocaleLowerCase("tr")}
                        </span>
                      )}
                      {verimlilikGorunumu && (
                        <>
                          <span className="flex items-center gap-1.5">
                            <span
                              className="inline-block w-4 border-t-2 border-dashed"
                              style={{ borderColor: "var(--seri-3)" }}
                            />
                            En iyiler çizgisi
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="inline-block w-4 border-t border-dotted border-metin-2" />
                            Ortalamalar
                          </span>
                        </>
                      )}
                      {sekme === "dikkat" && (
                        <span className="flex items-center gap-1.5">
                          <span
                            className="inline-block h-3 w-3 rounded-full border-2"
                            style={{ borderColor: "var(--kritik)" }}
                          />
                          Dikkat çeken
                        </span>
                      )}
                      {gorunenIcgoru && (
                        <button
                          type="button"
                          onClick={() => icgoruSec(null)}
                          className="bas flex items-center gap-1.5 rounded-[4px] bg-vurgu-zemin px-2.5 py-0.5 font-medium text-vurgu"
                        >
                          Gösterilen: {gorunenIcgoru.baslik}
                          <XIcon size={12} weight="bold" aria-hidden />
                          <span className="sr-only">Vurguyu kaldır</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div data-rapor-gizle className="ml-auto flex flex-wrap gap-2">
                    <Dugme onClick={grafigiIndir}>
                      <IndirIkonu />
                      {hazirlaniyor === "grafik"
                        ? "Hazırlanıyor"
                        : "Grafiği indir"}
                    </Dugme>
                    <RaporAyarlari
                      hazirlaniyor={hazirlaniyor === "rapor"}
                      onIndir={raporuIndir}
                    />
                  </div>
                </div>
                <div
                  data-rapor-blok
                  className={
                    verimlilikGorunumu
                      ? ""
                      : "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_290px]"
                  }
                >
                  <div data-rapor-gizle className="min-w-0">
                    <SacilimGrafigi
                      ref={aktif ? svgRef : undefined}
                      yukseklik={verimlilikGorunumu ? 420 : 460}
                      noktalar={d.noktalar}
                      xAdi={d.xAdi}
                      yAdi={d.yAdi}
                      egri={
                        !d.reg.hata && !verimlilikGorunumu
                          ? d.reg.tahmin
                          : undefined
                      }
                      sinir={
                        verimlilikGorunumu
                          ? d.sonuc.ver.sinirIndeksleri.map((i) => ({
                              x: d.xs[i],
                              y: d.ys[i],
                            }))
                          : undefined
                      }
                      ortalamaCizgileri={
                        verimlilikGorunumu
                          ? { x: d.sonuc.ver.xOrt, y: d.sonuc.ver.yOrt }
                          : undefined
                      }
                    />
                  </div>
                  {!verimlilikGorunumu && (
                    <ModelListesi
                      sonuc={d.sonuc}
                      model={model}
                      setModel={setModel}
                      enIyiModel={d.enIyiModel}
                      yAdi={d.yAdi}
                    />
                  )}
                </div>
                {!verimlilikGorunumu && (
                  <ModelKarsilastirma
                    sonuc={d.sonuc}
                    model={model}
                    enIyiModel={d.enIyiModel}
                  />
                )}
              </Kart>
    );
  }

  const baglarVar = dosyalar.length > 1;
  const ekBirimVar = !!(yeterli && sonuc && reg && guv && xK !== yK);

  return (
    <GirisSessiz.Provider value={gecis > 0}>
    <div
      ref={grafikRef}
      className="grid scroll-mt-20 grid-cols-1 gap-4 sm:gap-5"
    >
      {icgoruler.length > 0 && (
        <Degisim gecis={gecis} sira={0}>
          <OneCikanlar
            liste={icgoruler}
            secili={aktifIcgoru?.baslik ?? null}
            onSec={icgoruSec}
          />
        </Degisim>
      )}


      {/* Geniş ekran (2xl) düzeni, kullanıcının Figma iskeletine göre
          (2026-12-20): üç eşit sütunluk ızgara, her yerde aynı boşluk.
          1. sıra: solda dosyalar arası bağlar (1/3), sağda grafik ve
          karşılaştırma (2/3); sol kutu sağın boyunu doldurur, fazlası
          kutunun içinde kayar. 2. sıra: solda "bir birim daha" (1/3),
          sağda dört pano kartı 2x2 (her biri 1/3). */}
      <div
        className={`grid gap-4 sm:gap-5 ${baglarVar ? "2xl:grid-cols-3" : ""}`}
      >
        <div className="flex min-w-0 flex-col gap-4 sm:gap-5 2xl:order-2 2xl:col-span-2">
          {/* Grafik */}
          <div
            ref={grafikKartRef}
            className="scroll-mt-20"
          >
            <Belir sira={1}>
              <KartYigini
                adet={dosyalar.length}
                sira={aktifSira}
                onSec={kartSec}
                onEkle={() => ekleRef.current?.click()}
                basliklar={dosyalar.map((d) => d.kaynak)}
                kart={kartCiz}
              />
            </Belir>
          </div>
          {/* Neyi neyle karşılaştırıyoruz */}
          <Belir>
            <Kart className="p-4 sm:p-5 2xl:flex 2xl:items-end 2xl:gap-5">
              <div className="mb-3 flex flex-wrap items-baseline gap-x-2 px-1 2xl:mb-1 2xl:w-[220px] 2xl:shrink-0 2xl:flex-col 2xl:gap-0.5">
                <h2 className="text-[17px] font-semibold tracking-tight">
                  Karşılaştırma
                </h2>
                <span className="text-[13px] text-metin-2">
                  {kaynak}, {tablo.satirlar.length} kayıt
                  {veri.length < tablo.satirlar.length &&
                    `. ${tablo.satirlar.length - veri.length} kayıtta eksik değer var, hesaba katılmadı.`}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 2xl:flex-1">
                <Secim
                  etiket="Ne koyuyorsunuz? (ör. çalışan)"
                  deger={xK}
                  secenekler={kolonSecenek(sayisalKolonlar)}
                  onChange={setXK}
                />
                <Secim
                  etiket="Ne alıyorsunuz? (ör. ciro)"
                  deger={yK}
                  secenekler={kolonSecenek(sayisalKolonlar)}
                  onChange={setYK}
                />
                <Secim
                  etiket="Renkle ayır"
                  deger={grupK}
                  secenekler={kolonSecenek(metinKolonlar)}
                  onChange={setGrupK}
                  bosEtiket="Renk yok"
                />
                <Secim
                  etiket="Noktaların adı"
                  deger={etiketK}
                  secenekler={kolonSecenek(metinKolonlar)}
                  onChange={setEtiketK}
                  bosEtiket="Satır numarası"
                />
              </div>
            </Kart>
          </Belir>
        </div>
        {baglarVar && (
          <div className="relative min-w-0 2xl:order-1">
            <div className="2xl:absolute 2xl:inset-0">
              <DosyaBaglantilari dosyalar={dosyalar} onSec={kartSec} doldur />
            </div>
          </div>
        )}
      </div>

      {ekBirimVar && sonuc && (
        <div className="grid gap-4 sm:gap-5 2xl:grid-cols-3 2xl:[&:has(>:first-child:empty)]:grid-cols-2">
          <Degisim gecis={gecis} sira={1} className="min-w-0 empty:hidden">
            <EkBirim
              key={`${xK}-${yK}`}
              xs={xs}
              ys={ys}
              xAdi={xAdi}
              yAdi={yAdi}
            />
          </Degisim>
          <Degisim gecis={gecis} sira={2} className="min-w-0 2xl:col-span-2">
            <Pano
              veri={veri}
              xAdi={xAdi}
              yAdi={yAdi}
              grupAdi={grupK >= 0 ? tablo.kolonlar[grupK] : null}
              tahmin={sonuc.regler.dogrusal.tahmin}
              ikiSutun
            />
          </Degisim>
        </div>
      )}

      <input
        ref={ekleRef}
        type="file"
        accept=".xlsx,.csv,.txt,.tsv"
        multiple
        className="hidden"
        onChange={(e) => {
          dosyaEkle(e.target.files);
          e.target.value = "";
        }}
      />
      {ekleHata && (
        <p
          role="alert"
          className="rounded-[6px] bg-kritik-zemin px-3 py-2 text-[15px] text-kritik"
        >
          {ekleHata}
        </p>
      )}
      {gelecek.durum !== "yok" && (
        <Degisim gecis={gecis} sira={0}>
          <GelecekTahmini sonuc={gelecek} />
        </Degisim>
      )}

      {!yeterli || !sonuc || !reg || !guv ? null : (
        <>


          <Degisim gecis={gecis} sira={3} className="flex flex-col gap-4 sm:gap-5">
            <SegmentliKontrol
              secenekler={SEKMELER}
              deger={sekme}
              onChange={setSekme}
            />

            <Kart className="overflow-hidden p-4 sm:p-6">
              <SekmeGecisi anahtar={sekme}>
                {sekme === "ozet" && (
                  <OzetSekmesi
                    sonuc={sonuc}
                    xAdi={xAdi}
                    yAdi={yAdi}
                    model={model}
                    enIyiModel={enIyiModel}
                    dikkatSayisi={dikkatKume.size}
                    enVerimli={
                      sonuc.ver.satirlar[0]
                        ? veri[sonuc.ver.satirlar[0].indeks].etiket
                        : undefined
                    }
                  />
                )}
                {sekme === "iliski" && (
                  <IliskiSekmesi
                    sonuc={sonuc}
                    model={model}
                    tablo={tablo}
                    sayisalKolonlar={sayisalKolonlar}
                    xAdi={xAdi}
                    yAdi={yAdi}
                  />
                )}
                {sekme === "dagilim" && (
                  <DagilimSekmesi
                    tablo={tablo}
                    kolon={dagilimK}
                    setKolon={setDagilimK}
                    sayisalKolonlar={sayisalKolonlar}
                  />
                )}
                {sekme === "dikkat" && (
                  <DikkatSekmesi
                    sonuc={sonuc}
                    veri={veri}
                    xAdi={xAdi}
                    yAdi={yAdi}
                  />
                )}
                {sekme === "verimlilik" && (
                  <VerimlilikSekmesi
                    sonuc={sonuc}
                    veri={veri}
                    xAdi={xAdi}
                    yAdi={yAdi}
                    grupVar={grupK >= 0}
                  />
                )}
              </SekmeGecisi>
            </Kart>
          </Degisim>
        </>
      )}
    </div>
    </GirisSessiz.Provider>
  );
}

/**
 * Kartlar yer değiştirince alttaki bölümler yerinde kalır; içerik yeni
 * grafiğin bilgileriyle değişirken kısa bir soluklaşma ile tazelenir.
 */
function Degisim({
  gecis,
  sira,
  className,
  children,
}: {
  gecis: number;
  sira: number;
  className?: string;
  children: React.ReactNode;
}) {
  const [kap, animate] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (gecis === 0 || !kap.current) return;
    animate(
      kap.current,
      { opacity: [0.35, 1] },
      { duration: 0.35, ease: "easeOut", delay: sira * 0.04 },
    );
  }, [gecis, sira, animate, kap]);
  return (
    <div ref={kap} className={className}>
      {children}
    </div>
  );
}

function IndirIkonu() {
  return <DownloadSimpleIcon size={14} weight="bold" aria-hidden />;
}

type Sonuc = {
  p: ReturnType<typeof pearson>;
  s: ReturnType<typeof spearman>;
  regler: Record<ModelTuru, ReturnType<typeof regresyon>>;
  ay: ReturnType<typeof aykiriDegerler>;
  ver: ReturnType<typeof verimlilik>;
  tx: ReturnType<typeof tanimlayici>;
  ty: ReturnType<typeof tanimlayici>;
};
type VeriSatiri = {
  x: number;
  y: number;
  etiket: string;
  grup: string;
  sira: number;
};

// ---------- Özet ----------

function Bulgu({ children }: { children: React.ReactNode }) {
  return <li className="py-2.5 text-[15px] leading-relaxed">{children}</li>;
}

function OzetSekmesi({
  sonuc,
  xAdi,
  yAdi,
  model,
  enIyiModel,
  dikkatSayisi,
  enVerimli,
}: {
  sonuc: Sonuc;
  xAdi: string;
  yAdi: string;
  model: ModelTuru;
  enIyiModel?: ModelTuru;
  dikkatSayisi: number;
  enVerimli?: string;
}) {
  const { p, tx, ty } = sonuc;
  const reg = sonuc.regler[model];
  const guv = guvenilirlik(p.p);
  const egim = sonuc.regler.dogrusal.katsayilar[1]?.deger;
  const satirlar: [string, string, keyof typeof tx, number?][] = [
    ["Satır sayısı", "Hesaba giren, iki değeri de dolu satır sayısı.", "n", 0],
    [
      "Ortalama",
      "Tüm değerlerin toplamının kayıt sayısına bölümü. Birkaç uç değer onu kaydırabilir.",
      "ortalama",
    ],
    [
      "Ortadaki değer",
      "Değerler sıralanınca tam ortada kalan. Uç değerlerden etkilenmez; ortalamadan çok farklıysa veride uçlar var demektir.",
      "medyan",
    ],
    [
      "Ortalamadan uzaklık",
      "Değerler ortalamadan genelde bu kadar uzaklaşıyor. Büyükse kayıtlar birbirinden çok farklı.",
      "stdSapma",
    ],
    [
      "Dalgalanma (%)",
      "Değerlerin ne kadar inip çıktığı, yüzde olarak. %30'un üstü dalgalı sayılır.",
      "degiskenlikKatsayisi",
      1,
    ],
    ["En düşük", "Verideki en küçük değer.", "min"],
    ["Alt %25 sınırı", "Kayıtların %25'i bunun altında kalıyor.", "q1"],
    [
      "Üst %25 sınırı",
      "Kayıtların %25'i bunun üstünde kalıyor. İki sınırın arası, kayıtların ortadaki yarısıdır.",
      "q3",
    ],
    ["En yüksek", "Verideki en büyük değer.", "max"],
  ];
  const guvenSozu: Record<string, string> = {
    "Çok güvenilir": "sonuç çok güvenilir",
    Güvenilir: "sonuç güvenilir",
    "Zayıf işaret": "henüz kesin değil",
    "Tesadüf olabilir": "tesadüf olabilir",
  };
  const birim = birimAyikla(yAdi);
  const ozetCumle =
    egim !== undefined && isFinite(egim)
      ? `${adSade(xAdi)} 1 arttığında ${adSade(yAdi).toLocaleLowerCase("tr")} ortalama ${sayiBicim(Math.abs(egim), 1)}${birim ? " " + birim : ""} ${egim >= 0 ? "artıyor" : "azalıyor"}. Bu bağ ${iliskiGucu(p.r)}, ${guvenSozu[guv.etiket] ?? "henüz ölçülemiyor"}.`
      : `${xAdi} arttıkça ${yAdi} ${p.r >= 0 ? "de artma" : "azalma"} eğiliminde. Bu bağ ${iliskiGucu(p.r)}, ${guvenSozu[guv.etiket] ?? "henüz ölçülemiyor"}.`;
  return (
    <div>
      <p className="mb-8 max-w-3xl text-[22px] font-semibold leading-snug tracking-tight sm:text-[26px]">
        <AkisYazi>{ozetCumle}</AkisYazi>
      </p>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <Bolum baslik="Bulgular" hyzer>
          <ul className="divide-y divide-ayrac/60 border-t border-ayrac/60">
            <Bulgu>
              {xAdi} ile {yAdi} arasında{" "}
              <Baloncuk
                cizgi
                icerik={`İki değerin birlikte ne kadar düzenli hareket ettiğini anlatır. Puanı ${sayiBicim(p.r, 2)}; 0 ilgisiz, 1 kusursuz uyum demek.`}
              >
                <b>{iliskiGucu(p.r)}</b>
              </Baloncuk>{" "}
              bir bağ var:{" "}
              {p.r >= 0
                ? `${xAdi} arttıkça ${yAdi} de artma eğiliminde.`
                : `${xAdi} arttıkça ${yAdi} azalma eğiliminde.`}
            </Bulgu>
            <Bulgu>
              <Baloncuk
                cizgi
                icerik="Bu bağın şans eseri ortaya çıkmış olma ihtimali. İhtimal ne kadar düşükse sonuca o kadar güvenebilirsiniz."
              >
                <b>{guv.etiket}.</b>
              </Baloncuk>{" "}
              {guv.aciklama}
            </Bulgu>
            {egim !== undefined && isFinite(egim) && (
              <Bulgu>
                {xAdi} <b>1 birim</b> arttığında {yAdi} ortalama{" "}
                <Baloncuk
                  cizgi
                  icerik={`Grafikteki çizgiye göre: ${adSade(xAdi)} 1 arttığında ${adSade(yAdi).toLocaleLowerCase("tr")} ortalama bu kadar ${egim >= 0 ? "artıyor" : "azalıyor"}. Tek tek kayıtlarda daha az ya da daha çok olabilir.`}
                >
                  <b>{sayiBicim(Math.abs(egim))}</b>
                </Baloncuk>{" "}
                birim {egim >= 0 ? "artıyor" : "azalıyor"}.
              </Bulgu>
            )}
            {!reg.hata && (
              <Bulgu>
                {yAdi} değerlerindeki farkların{" "}
                <Baloncuk
                  cizgi
                  icerik={`Kayıtlar arasındaki ${adSade(yAdi).toLocaleLowerCase("tr")} farklarının bu kadarı ${adSade(xAdi).toLocaleLowerCase("tr")} ile açıklanıyor. Kalan ${yuzdeYaz(1 - reg.r2)} konum, talep gibi başka etkenlerden geliyor.`}
                >
                  <b>{yuzdeYaz(reg.r2)}</b>
                </Baloncuk>
                &apos;i {xAdi} ile açıklanabiliyor; gerisi başka etkenlerden
                kaynaklanıyor.
                {enIyiModel && enIyiModel !== model && (
                  <>
                    {" "}
                    Veriye en iyi uyan çizgi:{" "}
                    <b>{MODEL_ADLARI[enIyiModel].toLocaleLowerCase("tr")}</b>.
                  </>
                )}
              </Bulgu>
            )}
            <Bulgu>
              {dikkatSayisi
                ? `${dikkatSayisi} satır sıra dışı görünüyor; "Sıra dışı olanlar" bölümünden bakın.`
                : "Sıra dışı görünen satır yok."}
            </Bulgu>
            {enVerimli && (
              <Bulgu>
                Koyduğunun karşılığını en iyi alan:{" "}
                <Baloncuk
                  cizgi
                  icerik={`${adSade(yAdi)} / ${adSade(xAdi).toLocaleLowerCase("tr")} oranı en yüksek kayıt. Aynı girdiyle en çok sonucu alıyor; ayrıntısı Verimlilik sekmesinde.`}
                >
                  <b>{enVerimli}</b>
                </Baloncuk>
                .
              </Bulgu>
            )}
          </ul>
          <Not>
            İki rakamın birlikte artması, birinin ötekini artırdığını tek başına
            kanıtlamaz.
          </Not>
        </Bolum>
        <Bolum baslik="Temel rakamlar">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thSinif} />
                  <th className={`${thSinif} text-right`}>{xAdi}</th>
                  <th className={`${thSinif} text-right`}>{yAdi}</th>
                </tr>
              </thead>
              <tbody>
                {satirlar.map(([ad, aciklama, anahtar, b]) => (
                  <tr key={anahtar}>
                    <td className={tdSinif}>
                      <Baloncuk cizgi icerik={aciklama}>
                        {ad}
                      </Baloncuk>
                    </td>
                    {(
                      [
                        [xAdi, tx],
                        [yAdi, ty],
                      ] as const
                    ).map(([kolonAdi, t]) => (
                      <td key={kolonAdi} className={`${tdSinif} text-right`}>
                        <Baloncuk
                          icerik={`${adSade(kolonAdi)}: ${ad.toLocaleLowerCase("tr")} ${sayiBicim(t[anahtar], b ?? 3)}. ${aciklama}`}
                        >
                          {sayiBicim(t[anahtar], b ?? 3)}
                        </Baloncuk>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <Ayrinti baslik="Teknik ayrıntılar">
              <table className="w-full">
                <tbody>
                  {(
                    [
                      ["Çarpıklık", "carpiklik"],
                      ["Basıklık (fazla)", "basiklik"],
                    ] as const
                  ).map(([ad, k]) => (
                    <tr key={k}>
                      <td className={tdSinif}>{ad}</td>
                      <td className={`${tdSinif} text-right`}>
                        {sayiBicim(tx[k], 3)}
                      </td>
                      <td className={`${tdSinif} text-right`}>
                        {sayiBicim(ty[k], 3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Not>
                Tipik sapma = örneklem standart sapması (n−1). Oynaklık =
                değişkenlik katsayısı. Ortanca = medyan. Çarpıklık 0&apos;a
                yakınsa dağılım dengelidir; ±1&apos;in dışı belirgin
                dengesizliktir.
              </Not>
            </Ayrinti>
          </div>
        </Bolum>
      </div>
    </div>
  );
}

// ---------- İlişki ve tahmin ----------

const MODEL_OGRET: Record<
  ModelTuru,
  {
    varsayar: string;
    soyler: string;
    ne: string;
    ornek: string;
    f: (x: number) => number;
  }
> = {
  dogrusal: {
    varsayar: "Her ek birim aynı katkıyı yapar.",
    soyler: "1 birim artınca sonucun ortalama ne kadar arttığını.",
    ne: "İşler oturmuş, büyüme düzenli giden dönemler. Her yeni kişi bir öncekine yakın katkı yapıyorsa. Çoğu iş sorusu için ilk tercih.",
    ornek:
      "Örnek: her yeni çalışan ayda yaklaşık 27 bin ₺ ciro ekler. 10. kişi de 20. kişi de aynı katkıyı yapar.",
    f: (x) => x,
  },
  polinom2: {
    varsayar:
      "Katkı bir noktadan sonra azalır ya da artar; çizgi bir kez kıvrılır.",
    soyler: "Bir doyma ya da tepe noktası olup olmadığını.",
    ne: "Kapasite dolmaya başladığında: dükkân, depo ya da müşteri sayısı sınırlıysa, belli bir kadrodan sonra yeni kişi eskisi kadar katkı yapmaz.",
    ornek:
      "Örnek: 12 kişiye kadar her yeni çalışan ciroyu artırır, sonrasında dükkân dolar ve katkı düşer.",
    f: (x) => 1 - (1 - x) * (1 - x),
  },
  polinom3: {
    varsayar: "Katkı iniş çıkış yapar; çizgi iki kez kıvrılır.",
    soyler: "Dalgalı bir ilişkiyi.",
    ne: "Kadro büyürken bir dönem durgunluk (alışma, yatırım ya da düzen kurma dönemi) yaşanıp ardından yeniden büyüme geldiyse. Çok satırlı veride seçin; az veride yanıltır.",
    ornek:
      "Örnek: ciro önce artar, bir dönem durgunlaşır, kadro büyüyünce yeniden artar.",
    f: (x) =>
      0.5 +
      1.6 * (x - 0.5) * (x - 0.5) * (x - 0.5) * 4 * 0.5 +
      0.15 * (x - 0.5),
  },
  logaritmik: {
    varsayar: "İlk birimler çok, sonrakiler az katkı yapar; sonuç hiç düşmez.",
    soyler: "Büyüdükçe ek yatırımın getirisinin ne kadar azaldığını.",
    ne: "Pazar ya da bölge doymaya yakınsa: ilk kişiler çok iş getirir, sonrakiler daha az. Satış ekipleri ve reklam bütçeleri için sık görülür.",
    ornek:
      "Örnek: ilk 3 çalışan ciroyu çok artırır, 15. kişi ise sadece biraz ekler.",
    f: (x) => Math.log(1 + 9 * x) / Math.log(10),
  },
  ustel: {
    varsayar: "Her ek birim bir öncekinden daha çok katkı yapar.",
    soyler: "Kartopu gibi hızlanan bir büyümeyi.",
    ne: "Ekip büyüdükçe birbirini besliyorsa (ör. her yeni satışçı yeni müşteri ağı getiriyorsa). Mağaza ve şube verilerinde nadirdir.",
    ornek:
      "Örnek: her yeni satışçı bir öncekinden daha çok ciro getirir. Mağazada pek görülmez.",
    f: (x) => (Math.exp(2.5 * x) - 1) / (Math.exp(2.5) - 1),
  },
};

/** Çizginin şeklini gösteren minik resim (sadece şekil, veri değil). */
function SekilCizimi({ f }: { f: (x: number) => number }) {
  const g = 56;
  const y = 30;
  const n = 24;
  const d = Array.from({ length: n + 1 }, (_, i) => {
    const x = i / n;
    const v = Math.min(1, Math.max(0, f(x)));
    return `${i ? "L" : "M"}${(2 + x * (g - 4)).toFixed(1)},${(y - 3 - v * (y - 6)).toFixed(1)}`;
  }).join("");
  return (
    <svg
      width={g}
      height={y}
      viewBox={`0 0 ${g} ${y}`}
      aria-hidden
      className="shrink-0"
    >
      <path
        d={`M2,${y - 2}H${g - 2}M2,2V${y - 2}`}
        stroke="currentColor"
        strokeOpacity={0.25}
        fill="none"
      />
      <path
        d={d}
        stroke="var(--egri)"
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ModelOgretici({ tur }: { tur: ModelTuru }) {
  const o = MODEL_OGRET[tur];
  return (
    <span className="block space-y-1">
      <span className="block font-semibold">{MODEL_ADLARI[tur]}</span>
      <span className="block">
        <b className="font-medium">Ne varsayar:</b> {o.varsayar}
      </span>
      <span className="block">
        <b className="font-medium">Ne söyler:</b> {o.soyler}
      </span>
      <span className="block">
        <b className="font-medium">Ne zaman seçilir:</b> {o.ne}
      </span>
      <span className="mt-2 flex items-center gap-2.5 rounded-[10px] bg-dolgu-2 px-2.5 py-2">
        <SekilCizimi f={o.f} />
        <span className="block text-[12px] leading-snug">{o.ornek}</span>
      </span>
    </span>
  );
}

/** Grafiğin yanında duran çizgi seçici: tıkladıkça grafikteki çizgi değişir. */
function ModelListesi({
  sonuc,
  model,
  setModel,
  enIyiModel,
  yAdi,
}: {
  sonuc: Sonuc;
  model: ModelTuru;
  setModel: (m: ModelTuru) => void;
  enIyiModel?: ModelTuru;
  yAdi: string;
}) {
  return (
    <div>
      <h3 className="text-[17px] font-semibold tracking-tight">
        Çizginin şekli
      </h3>
      <p data-rapor-gizle className="mb-3 mt-0.5 text-[13px] text-metin-2">
        Birine dokunun, grafikteki çizgi değişsin.
      </p>
      <div className="overflow-hidden rounded-[8px] bg-dolgu-2">
        {MODELLER.map((m, i) => {
          const r = sonuc.regler[m];
          const g = guvenilirlik(r.fP);
          const secili = m === model;
          return (
            <button
              key={m}
              disabled={!!r.hata}
              onClick={() => setModel(m)}
              aria-pressed={secili}
              data-rapor-metin={`${MODEL_ADLARI[m]}${secili ? " (seçili)" : ""}${m === enIyiModel ? " (en uygun)" : ""}: ${r.hata ?? `uyum ${yuzdeYaz(r.duzeltilmisR2)}${g.guvenli ? "" : ", zayıf"}. ${MODEL_TEKNIK[m].aciklama}`}`}
              className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition ${i ? "border-t border-ayrac/60" : ""} ${
                r.hata ? "opacity-50" : "hover:bg-dolgu"
              }`}
            >
              <span
                className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full ${secili ? "bg-vurgu" : "border-[1.5px] border-metin-3"}`}
                aria-hidden
              >
                {secili && <CheckIcon size={12} weight="bold" color="#fff" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-medium">
                    {MODEL_ADLARI[m]}
                  </span>
                  <span onClick={(e) => e.stopPropagation()}>
                    <Baloncuk
                      icerik={<ModelOgretici tur={m} />}
                      className="rounded-full"
                    >
                      <QuestionIcon
                        size={15}
                        weight="bold"
                        className="text-metin-3 hover:text-vurgu"
                        aria-label="Bu çizgi ne anlatır?"
                      />
                    </Baloncuk>
                  </span>
                  {m === enIyiModel && <Rozet guvenli>En uygun</Rozet>}
                </span>
                <span className="block text-[13px] leading-snug text-metin-2">
                  {r.hata ?? MODEL_TEKNIK[m].aciklama}
                </span>
              </span>
              {!r.hata && (
                <span className="shrink-0 text-right">
                  <Baloncuk
                    icerik={`Bu çizgi, ${adSade(yAdi).toLocaleLowerCase("tr")} farklarının ${yuzdeYaz(r.duzeltilmisR2)} kadarını yakalıyor. Karmaşık eğilimlerin puanı biraz kırpılır ki haksız avantaj almasınlar. ${g.guvenli ? "Eğilim güvenilir." : "Eğilim tesadüf olabilir."}`}
                  >
                    <span className="sayi block text-[17px] font-semibold">
                      {yuzdeYaz(r.duzeltilmisR2)}
                    </span>
                  </Baloncuk>
                  <span className="block text-[12px] text-metin-3">
                    uyum{g.guvenli ? "" : ", zayıf"}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Seçili çizgiyi en uygun olanla kıyaslar ve çizgilerin farkını sade dille anlatır. */
function ModelKarsilastirma({
  sonuc,
  model,
  enIyiModel,
}: {
  sonuc: Sonuc;
  model: ModelTuru;
  enIyiModel?: ModelTuru;
}) {
  const secili = sonuc.regler[model];
  const enIyi = enIyiModel ? sonuc.regler[enIyiModel] : undefined;
  const duz = sonuc.regler.dogrusal;
  let kiyas = "";
  if (secili.hata) kiyas = "Bu çizgi bu veriye uygulanamıyor.";
  else if (!enIyi || enIyiModel === model)
    kiyas = `Seçtiğiniz çizgi bu veriye en iyi uyan çizgi (uyum ${yuzdeYaz(secili.duzeltilmisR2)}).`;
  else {
    const fark = (enIyi.duzeltilmisR2 - secili.duzeltilmisR2) * 100;
    kiyas =
      fark < 3
        ? `Seçtiğiniz çizgi, “${MODEL_ADLARI[enIyiModel!]}” çizgisiyle neredeyse aynı uyuyor. Aradaki fark önemsiz; anlatması kolay olanı seçin.`
        : `“${MODEL_ADLARI[enIyiModel!]}” çizgisi ${fark.toFixed(0)} puan daha iyi uyuyor; ona bakmanızı öneririz.`;
  }
  const duzYeter =
    !duz.hata &&
    enIyi &&
    !enIyi.hata &&
    (enIyi.duzeltilmisR2 - duz.duzeltilmisR2) * 100 < 3;
  return (
    <div className="mt-6 grid gap-4 border-t border-ayrac/70 pt-5 text-[13px] leading-relaxed md:grid-cols-2 md:gap-8">
      <div>
        <h4 className="text-[15px] font-semibold text-metin">
          Çizgileri karşılaştırma
        </h4>
        <p className="mt-1 text-[15px] text-metin">{kiyas}</p>
        {duzYeter && model !== "dogrusal" && (
          <p className="mt-1 text-metin-2">
            İstikrarlı büyüme çizgisi de neredeyse aynı uyuyor; anlatması en
            kolay olan o.
          </p>
        )}
      </div>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[15px] font-semibold text-metin">
          <CaretRightIcon
            size={12}
            weight="bold"
            className="text-metin-3 transition group-open:rotate-90"
            aria-hidden
          />
          Notlar
        </summary>
        <ul className="mt-1 list-disc space-y-1 pl-4 text-metin-2">
          <li>
            Uyum, çizginin farkların ne kadarını yakaladığını gösterir. Yüksek
            olan daha iyi.
          </li>
          <li>
            İstikrarlı büyüme: her ek birim aynı katkıyı yapar. Azalan getiri:
            ilk birimler çok, sonrakiler az katkı yapar.
          </li>
          <li>
            Doyum noktası ve durup yeniden büyüme çizgileri, belli bir
            noktadan sonra düşüş de gösterebilir; az veride yanıltabilir.
          </li>
          <li>
            Puanlar yakınsa basit çizgiyi seçin; karmaşık çizgi veriyi ezberler.
          </li>
        </ul>
      </details>
    </div>
  );
}

function NeOlurAraci({
  sonuc,
  model,
  xAdi,
  yAdi,
}: {
  sonuc: Sonuc;
  model: ModelTuru;
  xAdi: string;
  yAdi: string;
}) {
  const reg = sonuc.regler[model];
  const [girdi, setGirdi] = useState(() => sayiBicim(sonuc.tx.medyan, 2));
  const x = sayiOku(girdi);
  const tahmin = x !== null ? reg.tahmin(x) : NaN;
  const aralikDisi = x !== null && (x < sonuc.tx.min || x > sonuc.tx.max);
  return (
    <div className="rounded-[8px] bg-dolgu-2 p-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="px-1 text-[13px] text-metin-2">{xAdi}</span>
          <input
            value={girdi}
            onChange={(e) => setGirdi(e.target.value)}
            inputMode="decimal"
            className="sayi w-36 rounded-[10px] bg-yuzey px-3 py-2 text-[17px] outline-none"
          />
        </label>
        <div className="pb-2 text-[15px] text-metin-2">
          için beklenen {yAdi}:
        </div>
        <Baloncuk
          icerik={`Seçili çizgiye göre bu girdinin karşılığı. Gerçek kayıtlar bu tür tahminlerden genelde ±${sayiBicim(reg.rmse, 2)} sapıyor; tek bir tahmini kesin sonuç gibi okumayın.`}
        >
          <span className="sayi block pb-0.5 text-[28px] font-semibold tracking-tight">
            {reg.hata ? "-" : sayiBicim(tahmin, 2)}
          </span>
        </Baloncuk>
      </div>
      <p className="mt-2 text-[12px] text-metin-3">
        {aralikDisi
          ? "Dikkat: bu değer verinizdeki aralığın dışında; tahmin güvenilir olmayabilir."
          : `"${MODEL_ADLARI[model]}" çizgisine göre hesaplanır. Gerçek değerler bu tahminden ortalama ±${sayiBicim(reg.rmse, 2)} sapıyor.`}
      </p>
    </div>
  );
}

function IliskiSekmesi({
  sonuc,
  model,
  tablo,
  sayisalKolonlar,
  xAdi,
  yAdi,
}: {
  sonuc: Sonuc;
  model: ModelTuru;
  tablo: Tablo;
  sayisalKolonlar: number[];
  xAdi: string;
  yAdi: string;
}) {
  const reg = sonuc.regler[model];
  const artikNoktalar: Nokta[] = reg.hata
    ? []
    : reg.tahminler.map((t, j) => ({
        id: j,
        x: t,
        y: reg.artiklar[j],
        renk: "var(--seri-1)",
        etiket: `Satır ${reg.kullanilanIndeksler[j] + 1}`,
      }));

  return (
    <div className="flex flex-col gap-10">
      <Bolum
        baslik="Bağ ne kadar güçlü?"
        alt="Puan 0 ile 1 arasında: 0 hiç bağ yok, 1 tam bağ. Eksi işaret, biri artarken ötekinin azaldığını gösterir."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              [
                "Birlikte hareket",
                "İki rakam birlikte artıp azalıyor mu?",
                sonuc.p,
                "Pearson r",
              ],
              [
                "Sıralama",
                "Birinde öndekiler ötekinde de önde mi? Birkaç uç satırdan az etkilenir.",
                sonuc.s,
                "Spearman ρ",
              ],
            ] as const
          ).map(([ad, aciklama, k]) => {
            const g = guvenilirlik(k.p);
            return (
              <div key={ad} className="rounded-[8px] bg-dolgu-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold">{ad}</span>
                  <Baloncuk icerik={`${g.aciklama}`}>
                    <Rozet guvenli={g.guvenli}>{g.etiket}</Rozet>
                  </Baloncuk>
                </div>
                <div className="mt-1 text-[13px] leading-snug text-metin-2">
                  {aciklama}
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <Baloncuk
                    icerik={`Puan ${sayiBicim(k.r, 2)}: ${iliskiGucu(k.r)} ve ${k.r >= 0 ? "aynı yönde (biri artınca diğeri de artıyor)" : "ters yönde (biri artınca diğeri azalıyor)"}. Daha çok veriyle gerçek puan büyük ihtimalle ${sayiBicim(k.gaAlt, 2)} ile ${sayiBicim(k.gaUst, 2)} arasında çıkar.`}
                  >
                    <span className="sayi text-[28px] font-semibold tracking-tight">
                      {isFinite(k.r)
                        ? k.r.toLocaleString("tr-TR", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : "-"}
                    </span>
                  </Baloncuk>
                  <span className="text-[15px] text-metin-2">
                    {iliskiGucu(k.r)}
                  </span>
                </div>
                <div className="sayi mt-1 text-[12px] text-metin-3">
                  Daha çok veriyle büyük ihtimalle {sayiBicim(k.gaAlt, 2)} ile{" "}
                  {sayiBicim(k.gaUst, 2)} arası
                </div>
              </div>
            );
          })}
        </div>
        <Not>
          İki puan birbirinden çok farklıysa birkaç uç satır sonucu
          etkiliyordur.
        </Not>
      </Bolum>

      {!reg.hata && (
        <Bolum baslik="Tahmin" alt={`${xAdi} için bir değer girin.`}>
          <NeOlurAraci
            key={model}
            sonuc={sonuc}
            model={model}
            xAdi={xAdi}
            yAdi={yAdi}
          />
        </Bolum>
      )}

      {sayisalKolonlar.length > 2 && (
        <IliskiHaritasi tablo={tablo} kolonlar={sayisalKolonlar} />
      )}

      {!reg.hata && (
        <Ayrinti baslik="Teknik ayrıntılar (uzmanlar için)">
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h4 className="mb-1 text-[15px] font-semibold">
                Katsayılar: {MODEL_TEKNIK[model].ad}
              </h4>
              <p className="sayi mb-2 text-[13px] text-metin-2">
                {reg.denklem}
              </p>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className={thSinif}>Terim</th>
                      <th className={`${thSinif} text-right`}>Katsayı</th>
                      <th className={`${thSinif} text-right`}>Std. hata</th>
                      <th className={`${thSinif} text-right`}>t</th>
                      <th className={`${thSinif} text-right`}>p</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reg.katsayilar.map((k) => (
                      <tr key={k.ad}>
                        <td className={tdSinif}>{k.ad}</td>
                        <td className={`${tdSinif} text-right font-semibold`}>
                          {sayiBicim(k.deger, 4)}
                        </td>
                        <td className={`${tdSinif} text-right`}>
                          {sayiBicim(k.stdHata, 4)}
                        </td>
                        <td className={`${tdSinif} text-right`}>
                          {sayiBicim(k.t, 2)}
                        </td>
                        <td className={`${tdSinif} text-right`}>{pYaz(k.p)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Not>
                n = {reg.n}
                {reg.dislanan
                  ? ` (${reg.dislanan} kayıt bu model için uygun olmadığından dışarıda)`
                  : ""}
                . R² = {sayiBicim(reg.r2, 3)}, düzeltilmiş R² ={" "}
                {sayiBicim(reg.duzeltilmisR2, 3)}, F = {sayiBicim(reg.f, 2)}, p{" "}
                {reg.fP < 0.001 ? "< 0,001" : `= ${pYaz(reg.fP)}`}, RMSE ={" "}
                {sayiBicim(reg.rmse, 3)}. Logaritmik model yalnızca X &gt; 0,
                üstel model yalnızca Y &gt; 0 olan kayıtları kullanır; üstel
                model ln(Y) üzerinden kurulur, R² asıl Y ölçeğinde, p-değerleri
                ln(Y) ölçeğinde verilir. Korelasyon aralıkları Fisher z
                dönüşümüyle hesaplanır.
              </Not>
            </div>
            <div>
              <h4 className="mb-2 text-[15px] font-semibold">Artık grafiği</h4>
              <SacilimGrafigi
                noktalar={artikNoktalar}
                xAdi="Beklenen değer"
                yAdi="Fark (gerçek − beklenen)"
                sifirCizgisi
                yukseklik={260}
              />
              <Not>
                Noktalar sıfır çizgisi etrafında rastgele dağılmalı. Huni ya da
                eğri şekli varsa seçilen eğilim veriye tam uymuyor demektir.
              </Not>
            </div>
          </div>
        </Ayrinti>
      )}
    </div>
  );
}

function IliskiHaritasi({
  tablo,
  kolonlar,
}: {
  tablo: Tablo;
  kolonlar: number[];
}) {
  const matris = useMemo(
    () =>
      kolonlar.map((a) =>
        kolonlar.map((b) => {
          const xs: number[] = [];
          const ys: number[] = [];
          for (const s of tablo.satirlar) {
            const x = sayiOku(s[a]);
            const y = sayiOku(s[b]);
            if (x !== null && y !== null) {
              xs.push(x);
              ys.push(y);
            }
          }
          return xs.length >= 3 ? pearson(xs, ys) : null;
        }),
      ),
    [tablo, kolonlar],
  );
  return (
    <Bolum
      baslik="Diğer sütunlarla bağ"
      alt="Mavi: birlikte artıyor. Kırmızı: biri artarken öteki azalıyor. Renk koyulaştıkça bağ güçlenir."
    >
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-[3px]">
          <thead>
            <tr>
              <th />
              {kolonlar.map((k) => (
                <th
                  key={k}
                  className="max-w-28 px-2 pb-1 text-[12px] font-medium text-metin-2"
                >
                  {tablo.kolonlar[k]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {kolonlar.map((a, i) => (
              <tr key={a}>
                <th className="pr-2 text-right text-[12px] font-medium text-metin-2">
                  {tablo.kolonlar[a]}
                </th>
                {kolonlar.map((b, j) => {
                  const k = matris[i][j];
                  const r = k?.r ?? NaN;
                  const t = isFinite(r) ? Math.min(1, Math.abs(r)) * 100 : 0;
                  const uc = r >= 0 ? "var(--seri-1)" : "var(--kritik)";
                  return (
                    <td
                      key={b}
                      className="sayi h-12 min-w-16 rounded-[8px] p-0 text-center text-[13px] font-medium"
                      style={{
                        background: `color-mix(in srgb, ${uc} ${t}%, var(--notr))`,
                        color: Math.abs(r) > 0.6 ? "#ffffff" : "var(--metin)",
                      }}
                    >
                      <Baloncuk
                        blok
                        className="flex h-12 items-center justify-center"
                        icerik={
                          i === j
                            ? "Bir sütunun kendisiyle bağı her zaman tamdır."
                            : k
                              ? `${adSade(tablo.kolonlar[a])} ile ${adSade(tablo.kolonlar[b]).toLocaleLowerCase("tr")}: ${iliskiGucu(r)}, ${r >= 0 ? "aynı yönde" : "ters yönde"}. ${guvenilirlik(k.p).etiket}.`
                              : "Hesaplamak için yeterli ortak kayıt yok."
                        }
                      >
                        {sayiBicim(r, 2)}
                        {k && i !== j && k.p < 0.05 ? "*" : ""}
                      </Baloncuk>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Not>* işareti: bu bağ tesadüf değil.</Not>
    </Bolum>
  );
}

// ---------- Dağılım ----------

function DagilimSekmesi({
  tablo,
  kolon,
  setKolon,
  sayisalKolonlar,
}: {
  tablo: Tablo;
  kolon: number;
  setKolon: (k: number) => void;
  sayisalKolonlar: number[];
}) {
  const [sinif, setSinif] = useState<number | null>(null);
  const sayisal = sayisalKolonlar.includes(kolon);
  const satirlar = useMemo(() => {
    if (sayisal) {
      const v = tablo.satirlar
        .map((s) => sayiOku(s[kolon]))
        .filter((x): x is number => x !== null);
      return sayisalFrekans(v, sinif ?? undefined);
    }
    return kategorikFrekans(tablo.satirlar.map((s) => s[kolon] || "(boş)"));
  }, [tablo, kolon, sayisal, sinif]);
  const toplamN = satirlar.reduce((s, r) => s + r.sayi, 0);
  const varsayilanSinif = Math.max(
    3,
    Math.ceil(Math.log2(Math.max(toplamN, 1)) + 1),
  );
  const enKalabalik = [...satirlar].sort((a, b) => b.sayi - a.sayi)[0];

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Bolum
        baslik="Değerler nerede toplanıyor?"
        alt="Satırlar hangi aralıkta yoğunlaşıyor."
      >
        <div className="mb-4 flex flex-wrap items-end gap-4">
          <Secim
            etiket="Sütun"
            deger={kolon}
            secenekler={tablo.kolonlar.map((k, i) => ({ deger: i, ad: k }))}
            onChange={(k) => {
              setKolon(k);
              setSinif(null);
            }}
          />
          {sayisal && (
            <label className="flex flex-col gap-1.5">
              <span className="px-1 text-[13px] text-metin-2">
                Kaç parçaya bölünsün: {sinif ?? varsayilanSinif}
              </span>
              <input
                type="range"
                min={3}
                max={25}
                value={sinif ?? varsayilanSinif}
                onChange={(e) => setSinif(Number(e.target.value))}
                className="w-40"
              />
            </label>
          )}
        </div>
        {enKalabalik && (
          <p className="mb-3 text-[15px]">
            En kalabalık {sayisal ? "aralık" : "grup"}:{" "}
            <Baloncuk
              cizgi
              icerik={`Kayıtların en çok toplandığı ${sayisal ? "aralık" : "grup"}. Tipik bir kaydın nerede durduğunu gösterir.`}
            >
              <b>{enKalabalik.etiket}</b>
            </Baloncuk>{" "}
            ({enKalabalik.sayi} kayıt, %{enKalabalik.yuzde.toFixed(0)}).
          </p>
        )}
        <Histogram satirlar={satirlar.slice(0, 30)} />
        <Not>
          {sayisal
            ? "Değerler eşit genişlikte parçalara bölündü."
            : `Her farklı değer bir grup. ${satirlar.length > 30 ? "Grafikte en kalabalık 30 grup gösteriliyor." : ""}`}
        </Not>
      </Bolum>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className={thSinif}>{sayisal ? "Aralık" : "Grup"}</th>
              <th className={`${thSinif} text-right`}>Satır</th>
              <th className={`${thSinif} text-right`}>Oran</th>
              <th className={`${thSinif} text-right`}>Buraya kadar</th>
            </tr>
          </thead>
          <tbody>
            {satirlar.map((r) => (
              <tr key={r.etiket}>
                <td className={tdSinif}>
                  <Baloncuk
                    icerik={
                      sayisal
                        ? `${r.etiket.replace(" - ", " ile ")} arasındaki değerler. Alt sınır dâhil, üst sınır sonraki aralığa sayılır.`
                        : `"${r.etiket}" değerini taşıyan kayıtlar.`
                    }
                  >
                    {r.etiket}
                  </Baloncuk>
                </td>
                <td className={`${tdSinif} text-right`}>
                  <Baloncuk
                    icerik={`${toplamN} kaydın ${r.sayi} tanesi burada.`}
                  >
                    {r.sayi}
                  </Baloncuk>
                </td>
                <td className={`${tdSinif} text-right`}>
                  <Baloncuk
                    icerik={`Kayıtların %${r.yuzde.toFixed(1).replace(".", ",")}'i ${sayisal ? "bu aralıkta" : "bu grupta"}.`}
                  >
                    %{r.yuzde.toFixed(1).replace(".", ",")}
                  </Baloncuk>
                </td>
                <td className={`${tdSinif} text-right`}>
                  <Baloncuk
                    icerik={`Baştan buraya kadar toplanınca kayıtların %${r.kumulatifYuzde.toFixed(1).replace(".", ",")}'i ${sayisal ? `${r.etiket.split(" - ")[1] ?? r.etiket} ve altında` : "bu gruplarda"}.`}
                  >
                    %{r.kumulatifYuzde.toFixed(1).replace(".", ",")}
                  </Baloncuk>
                </td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="px-3 py-2.5 text-[15px]">Toplam</td>
              <td className="sayi px-3 py-2.5 text-right text-[15px]">
                {toplamN}
              </td>
              <td className="sayi px-3 py-2.5 text-right text-[15px]">%100</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Dikkat çekenler ----------

function DikkatSekmesi({
  sonuc,
  veri,
  xAdi,
  yAdi,
}: {
  sonuc: Sonuc;
  veri: VeriSatiri[];
  xAdi: string;
  yAdi: string;
}) {
  const { ay } = sonuc;
  const lin = sonuc.regler.dogrusal;
  const cookHarita = new Map(
    lin.kullanilanIndeksler.map((idx, j) => [idx, lin.cook[j]]),
  );
  const liste = [...new Set([...ay.iqr, ...ay.etkili])].sort(
    (a, b) => (cookHarita.get(b) ?? 0) - (cookHarita.get(a) ?? 0),
  );
  return (
    <Bolum
      baslik="Sıra dışı satırlar"
      alt="Yanlış girilmiş olabilir ya da gerçekten özel bir durum vardır. Her birine ayrıca bakın."
    >
      {liste.length === 0 ? (
        <p className="text-[15px]">Sıra dışı görünen satır yok.</p>
      ) : (
        <div className="overflow-hidden rounded-[8px] bg-dolgu-2">
          {liste.map((i, sira) => {
            const nedenler: string[] = [];
            const v = veri[i];
            if (v.x < ay.xSinir[0])
              nedenler.push(`${xAdi} alışılmışın çok altında`);
            if (v.x > ay.xSinir[1])
              nedenler.push(`${xAdi} alışılmışın çok üstünde`);
            if (v.y < ay.ySinir[0])
              nedenler.push(`${yAdi} alışılmışın çok altında`);
            if (v.y > ay.ySinir[1])
              nedenler.push(`${yAdi} alışılmışın çok üstünde`);
            if (ay.etkili.has(i))
              nedenler.push("Tek başına sonucu fazla etkiliyor");
            return (
              <div
                key={i}
                className={`flex items-start gap-3 px-4 py-3 ${sira ? "border-t border-ayrac/60" : ""}`}
              >
                <WarningCircleIcon
                  size={20}
                  weight="fill"
                  className="mt-0.5 shrink-0 text-kritik"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <Baloncuk
                    cizgi
                    className="text-[15px] font-semibold"
                    icerik={(() => {
                      const beklenen = lin.tahmin(v.x);
                      const fark = v.y - beklenen;
                      return `Bu kaydın ${adSade(xAdi).toLocaleLowerCase("tr")} değerine göre beklenen ${adSade(yAdi).toLocaleLowerCase("tr")} ${sayiBicim(beklenen, 1)}, gerçekte ${sayiBicim(v.y, 1)}. Fark ${fark >= 0 ? "+" : "-"}${sayiBicim(Math.abs(fark), 1)}. Veri girişini kontrol edin; doğruysa bu kaydı özel kılan nedeni araştırın.`;
                    })()}
                  >
                    {v.etiket}
                  </Baloncuk>
                  <div className="text-[13px] text-metin-2">
                    {nedenler.join(". ")}.
                  </div>
                </div>
                <div className="sayi shrink-0 text-right text-[13px] text-metin-2">
                  <div>
                    {xAdi}: <span className="text-metin">{sayiBicim(v.x)}</span>
                  </div>
                  <div>
                    {yAdi}: <span className="text-metin">{sayiBicim(v.y)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Not>
        Normal aralık: {xAdi} için {sayiBicim(ay.xSinir[0])} ile{" "}
        {sayiBicim(ay.xSinir[1])}, {yAdi} için {sayiBicim(ay.ySinir[0])} ile{" "}
        {sayiBicim(ay.ySinir[1])}.
      </Not>
    </Bolum>
  );
}

// ---------- Verimlilik ----------

function VerimlilikSekmesi({
  sonuc,
  veri,
  xAdi,
  yAdi,
  grupVar,
}: {
  sonuc: Sonuc;
  veri: VeriSatiri[];
  xAdi: string;
  yAdi: string;
  grupVar: boolean;
}) {
  const { ver } = sonuc;
  const bolgeSayilari = new Map(
    kategorikFrekans(ver.satirlar.map((s) => s.bolge)).map((b) => [
      b.etiket,
      b.sayi,
    ]),
  );
  const bolgeler: { ad: string; aciklama: string }[] = [
    { ad: "Yıldız", aciklama: `Az ${xAdi}, çok ${yAdi}` },
    { ad: "Büyük ölçek", aciklama: `Çok ${xAdi}, çok ${yAdi}` },
    { ad: "Küçük ölçek", aciklama: `Az ${xAdi}, az ${yAdi}` },
    { ad: "Geliştirilmeli", aciklama: `Çok ${xAdi}, az ${yAdi}` },
  ];
  return (
    <div className="flex flex-col gap-6">
      <Bolum
        baslik="Verimlilik sıralaması"
        alt={`Kim koyduğunun karşılığını en iyi alıyor? Grafikteki kesikli çizgi en iyileri birleştirir: bunlardan daha azıyla daha fazlasını yapan yok.`}
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {bolgeler.map((b) => (
            <div key={b.ad} className="rounded-[8px] bg-dolgu-2 p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[15px] font-semibold">{b.ad}</span>
                <span className="sayi text-[20px] font-semibold">
                  {bolgeSayilari.get(b.ad) ?? 0}
                </span>
              </div>
              <div className="text-[12px] text-metin-2">{b.aciklama}</div>
            </div>
          ))}
        </div>
        {ver.dislanan > 0 && (
          <p className="mt-2 text-[13px] text-metin-2">
            {xAdi} değeri 0 ya da negatif olan {ver.dislanan} kayıt hesaba
            katılmadı.
          </p>
        )}
      </Bolum>
      <div className="max-h-[30rem] overflow-auto">
        <table className="w-full">
          <thead className="sticky top-0 z-[1] bg-yuzey">
            <tr>
              <th className={thSinif}>#</th>
              <th className={thSinif}>Kayıt</th>
              {grupVar && <th className={thSinif}>Grup</th>}
              <th className={`${thSinif} text-right`}>Birim başına sonuç</th>
              <th className={`${thSinif} text-right`}>Verimlilik puanı</th>
              <th className={thSinif}>Bölge</th>
            </tr>
          </thead>
          <tbody>
            {ver.satirlar.map((s) => (
              <tr key={s.indeks}>
                <td className={`${tdSinif} text-metin-2`}>{s.sira}</td>
                <td className={tdSinif}>
                  <span className="font-medium">{veri[s.indeks].etiket}</span>
                  {s.sinirda && (
                    <span className="ml-2 text-[12px] text-vurgu">
                      en iyiler çizgisinde
                    </span>
                  )}
                </td>
                {grupVar && (
                  <td className={`${tdSinif} text-metin-2`}>
                    {veri[s.indeks].grup}
                  </td>
                )}
                <td className={`${tdSinif} text-right`}>
                  <Baloncuk
                    icerik={`Girdinin her 1 birimine ${sayiBicim(s.oran, 2)} ${adSade(yAdi).toLocaleLowerCase("tr")} düşüyor.`}
                  >
                    {sayiBicim(s.oran, 2)}
                  </Baloncuk>
                </td>
                <td className={`${tdSinif} text-right`}>
                  <div className="flex items-center justify-end gap-2">
                    <div className="h-1.5 w-16">
                      <div
                        className="h-full rounded-full bg-vurgu"
                        style={{ width: `${s.goreliVerimlilik}%` }}
                      />
                    </div>
                    <Baloncuk
                      className="w-11"
                      icerik={
                        s.goreliVerimlilik >= 99.95
                          ? "En verimli kayıt; diğerleri buna göre puanlanır."
                          : `En verimli kaydın %${s.goreliVerimlilik.toFixed(0)}'i kadar sonuç alıyor. Aynı verimlilikte olsa ${adSade(yAdi).toLocaleLowerCase("tr")} ${sayiBicim(veri[s.indeks].y * (100 / s.goreliVerimlilik), 1)} olurdu.`
                      }
                    >
                      %{s.goreliVerimlilik.toFixed(0)}
                    </Baloncuk>
                  </div>
                </td>
                <td className={tdSinif}>
                  <Baloncuk
                    icerik={
                      bolgeler.find((b) => b.ad === s.bolge)?.aciklama ??
                      s.bolge
                    }
                  >
                    {s.bolge}
                  </Baloncuk>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Not>
        Birim başına sonuç = {yAdi} ÷ {xAdi}. Verimlilik puanı, en verimli
        satıra göre yüzdedir (en iyi = %100). Bölgeler iki ortalamaya göre
        ayrılır (grafikteki noktalı çizgiler).
      </Not>
    </div>
  );
}
