"use client";

import { useEffect, useRef, useState } from "react";
import {
  DONEM_ADI,
  DONEM_EK,
  GELECEK_ADI,
  donemEtiketi,
  type EtkenOzet,
  type GelecekSonuc,
  type YontemAdi,
} from "@/lib/gelecek";
import { adSade, birimAyikla } from "./EkBirim";
import { Belir } from "./Hareket";
import HyzerImza from "./Hyzer";
import PiyasaGundemi from "./PiyasaGundemi";

/**
 * Gelecek tahmini kartı: tabloda zaman sütunu (ay, hafta, tarih) varsa görünür.
 * Önce tek cümlelik sonuç, sonra üç rakam, aralıklı grafik, "ne kadar güvenebiliriz"
 * ve katlanır bölümlerde "neyi bilemez" ile "nasıl hesaplandı".
 */

type Tamam = Extract<GelecekSonuc, { durum: "tamam" }>;

const yaz = (v: number, b = 0) =>
  isFinite(v) ? v.toLocaleString("tr-TR", { maximumFractionDigits: b }) : "-";

/** Okunur yuvarlama: 3 anlamlı basamak (9.946 -> 9.950), küçük sayılarda ondalık. */
export function yuvarla(v: number): string {
  const a = Math.abs(v);
  if (a >= 1000) {
    const k = 10 ** (Math.floor(Math.log10(a)) - 2);
    return yaz(Math.round(v / k) * k);
  }
  return yaz(v, a >= 100 ? 0 : a >= 10 ? 1 : 2);
}

const yuvarlaYaz = (v: number) => yuvarla(v);
function birimliYaz(v: number, birim: string) {
  return birimli(v, birim);
}
function birimli(v: number, birim: string) {
  return `${yuvarla(v)}${birim ? ` ${birim}` : ""}`;
}

const yuzde = (v: number, b = 0) => `%${yaz(Math.abs(v), b)}`;

const COGUL: Record<string, { yalin: string; bulunma: string; yonelme: string; cikma: string }> = {
  gun: { yalin: "günler", bulunma: "günlerde", yonelme: "günlere", cikma: "günlerden" },
  hafta: { yalin: "haftalar", bulunma: "haftalarda", yonelme: "haftalara", cikma: "haftalardan" },
  ay: { yalin: "aylar", bulunma: "aylarda", yonelme: "aylara", cikma: "aylardan" },
  ceyrek: { yalin: "çeyrekler", bulunma: "çeyreklerde", yonelme: "çeyreklere", cikma: "çeyreklerden" },
  yil: { yalin: "yıllar", bulunma: "yıllarda", yonelme: "yıllara", cikma: "yıllardan" },
};

const AYNI: Record<string, string> = { gun: "günleri", hafta: "haftaları", ay: "ayları", ceyrek: "çeyrekleri", yil: "yılı" };

const KAZANAN: Record<YontemAdi, string> = {
  saf: "basit tahminle",
  egilim: "eğilim ve mevsim çizgisiyle",
  etkenli: "dış etkenleri de hesaba katan modelle",
  agac: "öğrenen modelle",
  analog: "geçmişteki benzer dönemlere bakarak",
};

/** Yöntemlerin ekranda görünen sade adları. */
export function yontemAdi(a: YontemAdi, mevsimli: boolean): string {
  switch (a) {
    case "saf":
      return "Basit tahmin";
    case "egilim":
      return mevsimli ? "Eğilim ve mevsim" : "Eğilim";
    case "etkenli":
      return "Dış etkenlerle";
    case "agac":
      return "Öğrenen model";
    case "analog":
      return "Benzer dönemler";
  }
}

/** Bir dış etkenin etkisini ve gelecekte ne varsayıldığını sade cümlelerle yazar. */
function etkenCumlesi(e: EtkenOzet, g: Tamam, adK: string, birimli: (v: number) => string): string {
  const c = COGUL[g.donem];
  const etki = (b: number) => (e.log ? (Math.exp(b) - 1) * 100 : b);
  const olcu = (b: number, artan: string, azalan: string) =>
    e.log
      ? `ortalama ${yuzde(etki(b), 1)} ${b >= 0 ? artan : azalan}`
      : `ortalama ${birimli(Math.abs(b))} ${b >= 0 ? artan : azalan}`;
  const adKucuk = e.ad.toLocaleLowerCase("tr");
  let cumle: string;
  if (e.tur === "tatil")
    cumle = e.ikili
      ? `Resmî tatil ve bayram günlerinde ${adK} ${olcu(e.b, "daha yüksek", "daha düşük")}.`
      : `Bir ${DONEM_EK[g.donem].bulunma} her resmî tatil ya da bayram günü ${adK} ${olcu(e.b, "daha yüksek oluyor", "daha düşük oluyor")}.`;
  else if (e.tur === "isgunu") cumle = `Her fazladan iş günüyle ${adK} ${olcu(e.b, "daha yüksek oluyor", "daha düşük oluyor")}.`;
  else if (e.ikili) cumle = `${e.ad} olan ${c.bulunma} ${adK} ${olcu(e.b, "daha yüksek", "daha düşük")}.`;
  else
    cumle = `${e.ad} düşük olan ${c.cikma} (yaklaşık ${yuvarla(e.q1)}) yüksek olan ${c.yonelme} (yaklaşık ${yuvarla(e.q3)}) geçince ${adK} ${olcu(e.b * (e.q3 - e.q1), "artıyor", "azalıyor")}.`;
  if (e.p >= 0.05) cumle += " Bu etki kesin değil, ama geçmişte tahmini iyileştirdiği için hesaba katıldı.";
  else if (e.tur === "kolon") cumle += " Bu, birlikte değiştiklerini gösterir; tek başına sebep olduğunu kanıtlamaz.";
  const gelecek = `Gelecek ${c.yalin} için`;
  switch (e.varsayim) {
    case "plan":
      cumle += ` ${gelecek} Excel'deki plan kullanıldı.`;
      break;
    case "gecenYil":
      cumle += ` ${gelecek} ${adKucuk} Excel'de yok; geçen yılın aynı ${AYNI[g.donem]} varsayıldı.`;
      break;
    case "son":
      cumle += ` ${gelecek} ${adKucuk} son değerinde (${yuvarla(e.sonDeger)}) kalır varsayıldı.`;
      break;
    case "ortalama":
      cumle += ` ${gelecek} ${adKucuk} geçmiş ortalamasında kalır varsayıldı.`;
      break;
    case "sifir":
      cumle += ` ${gelecek} Excel'de plan yok; olmayacağı varsayıldı.`;
      break;
  }
  return cumle;
}

/** Kartta ve sunumda aynı cümleler kullanılsın diye metinler burada kurulur. */
export function tahminMetinleri(g: Tamam, bicim?: (v: number) => string) {
  const birim = birimAyikla(g.kolonAdi);
  // Sunum kendi tutar biçimini verir (ör. "9,95 milyon ₺"); verilmezse ekrandaki biçim.
  const birimli = bicim ?? ((v: number) => birimliYaz(v, birim));
  const yuvarla = bicim ?? yuvarlaYaz;
  const ad = adSade(g.kolonAdi);
  const adK = ad.toLocaleLowerCase("tr");
  const adi = DONEM_ADI[g.donem];
  const ilk = g.tahmin[0];
  const ilkUzun = donemEtiketi(ilk.no, g.donem, true);
  const baslik = `${ilkUzun} için ${adK} büyük ihtimalle ${yuvarla(ilk.alt80)} ile ${birimli(ilk.ust80)} arasında`;
  const yillikCumle = g.yillik
    ? `Bu, geçen yılın aynı ${g.donem === "ay" ? "ayından" : "döneminden"} (${g.yillik.etiket}, ${birimli(g.yillik.gecenYil)}) ${yuzde(g.yillik.oran * 100)} ${g.yillik.oran >= 0 ? "fazla" : "az"}.`
    : "";
  const ozet = `En olası değer ${birimli(ilk.orta)}. ${yillikCumle}`.trim();
  const egilim =
    g.egilim.p < 0.05
      ? g.egilim.yuzdeMi
        ? `${g.mevsimli ? "Mevsim etkisi ayrıldığında " : ""}${adK} her ${adi} ortalama ${yuzde(g.egilim.donemde, 1)} ${g.egilim.donemde >= 0 ? "artıyor" : "azalıyor"}${g.egilim.yilda !== null ? `, yılda ${yuzde(g.egilim.yilda)}` : ""}.`
        : `${adK} her ${adi} ortalama ${birimli(Math.abs(g.egilim.donemde))} ${g.egilim.donemde >= 0 ? "artıyor" : "azalıyor"}.`
      : `${g.mevsimli ? "Mevsim etkisi ayrıldığında " : ""}belirgin bir artış ya da azalış yok; iniş çıkışlar dalgalanma sınırında.`;
  const guven = g.deneme
    ? g.yontem === "model"
      ? `Geçmişteki son ${g.deneme.k} ${adi}, her seferinde yalnızca o güne kadarki veriyle yeniden tahmin edildi (${g.deneme.adet} deneme). Seçilen yöntem ortalama ${yuzde(g.deneme.modelHata, 1)} yanıldı, basit tahmin (${g.safAd}) ${yuzde(g.deneme.safHata, 1)}. ${g.deneme.adet} denemenin ${g.deneme.icinde} tanesinde gerçek, verilen aralığın içinde kaldı.`
      : `Bu veride hiçbir yöntem basit tahminden (${g.safAd}) iyi sonuç vermedi (geçmiş ${g.deneme.adet} denemede ${yuzde(g.deneme.modelHata, 1)} ile ${yuzde(g.deneme.safHata, 1)} hata). Bu yüzden tahmin olarak basit tahmin gösteriliyor ve aralık geniş tutuldu.`
    : "Geçmişte deneyecek kadar veri yok; aralıklar kaba bir ölçü.";
  const etkenler = g.etkenler.map((e) => etkenCumlesi(e, g, adK, birimli));
  if (g.etkenler.some((e) => e.tur === "kolon" && e.varsayim !== "plan"))
    etkenler.push(
      `Gelecek ${COGUL[g.donem].yalin} için planınız (ör. kampanya) belliyse, Excel'e tarihli bir satır olarak ekleyip ${adK} hücresini boş bırakın; tahmin o plana göre yapılır.`,
    );
  let hafiza: string | null = null;
  const bz = g.benzer;
  if (bz && bz.eslesmeler.length) {
    const e = bz.eslesmeler[0];
    const digerleri = bz.eslesmeler.slice(1).map((x) => `${x.bas} ile ${x.son}`);
    if (bz.yillikla && e.yillikOnce !== null && bz.yillikSimdi !== null)
      hafiza = `Son ${bz.pencere} ${DONEM_EK[g.donem].bulunma} yıllık büyümenin seyri en çok ${e.bas} ile ${e.son} arasına benziyor (o zaman yıllık büyüme ${yuzde(e.yillikOnce * 100)}, şimdi ${yuzde(bz.yillikSimdi * 100)}).${
        e.yillikSonra !== null ? ` O dönemden ${e.sonrakiAdet} ${adi} sonra yıllık büyüme ${yuzde(e.yillikSonra * 100)} oldu.` : ""
      }`;
    else if (e.sonraki !== null)
      hafiza = `Son ${bz.pencere} ${DONEM_EK[g.donem].bulunma} gidişat en çok ${e.bas} ile ${e.son} arasına benziyor. O dönemden sonraki ${e.sonrakiAdet} ${adi} ${adK} ${yuzde(e.sonraki * 100, 1)} ${e.sonraki >= 0 ? "arttı" : "azaldı"}.`;
    else hafiza = `Son ${bz.pencere} ${DONEM_EK[g.donem].bulunma} gidişat en çok ${e.bas} ile ${e.son} arasına benziyor.`;
    if (digerleri.length) hafiza += ` Benzeyen diğer dönemler: ${digerleri.join(", ")}.`;
  }
  const elenen = g.elenenEtkenler.length
    ? `Denenen ama tahmini iyileştirmediği için kullanılmayan etkenler: ${g.elenenEtkenler.join(", ")}.`
    : null;
  const kontrol = g.sonKontrol
    ? (() => {
        const s = g.sonKontrol;
        const fark = s.gercek / s.tahmin - 1;
        const icinde = s.gercek >= s.alt && s.gercek <= s.ust;
        return `${s.etiket} için bir önceki veriyle tahmin ${birimli(s.tahmin)} olurdu, gerçekleşen ${birimli(s.gercek)} (${yuzde(fark * 100, 1)} ${fark >= 0 ? "fazla" : "az"}). ${icinde ? "Gerçek, aralığın içinde kaldı." : "Gerçek, aralığın dışına çıktı; bu dönemde beklenmedik bir şey olmuş olabilir, kontrol edilmeli."}`;
      })()
    : null;
  const uyarilar: string[] = [];
  if (g.mevsimYetmedi)
    uyarilar.push(
      `Veride 2 tam yıl yok, bu yüzden mevsim etkisi (ör. yılbaşı artışı) hesaba katılmadı. Veri uzadıkça tahmin keskinleşir.`,
    );
  if (g.eksikDonem > 0) uyarilar.push(`Arada ${g.eksikDonem} ${adi} eksik; o dönemler atlanarak hesaplandı.`);
  if (g.birlesti)
    uyarilar.push(
      `Aynı ${DONEM_EK[g.donem].yonelme} düşen satırlar ${g.ortalamayla ? "ortalanarak" : "toplanarak"} tek değer yapıldı (ör. şubelerin toplamı).`,
    );
  if (g.seri.length < 12) uyarilar.push(`Sadece ${g.seri.length} ${adi} veri var; bu bir ilk işaret, kesin tahmin değil.`);
  return { birim, ad, adK, adi, ilkUzun, baslik, ozet, egilim, guven, kontrol, uyarilar, etkenler, elenen, hafiza };
}


function Grafik({ g, birim }: { g: Tamam; birim: string }) {
  const kutu = useRef<HTMLDivElement>(null);
  const [gen, setGen] = useState(720);
  const [isaret, setIsaret] = useState<number | null>(null);
  useEffect(() => {
    const el = kutu.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setGen(Math.max(280, el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const gecmis = g.seri.slice(-Math.max(12, Math.min(36, g.seri.length)));
  const hepsi = [
    ...gecmis.map((s) => ({ no: s.no, etiket: s.etiket, y: s.y, tahmin: null as null | (typeof g.tahmin)[number] })),
    ...g.tahmin.map((t) => ({ no: t.no, etiket: t.etiket, y: t.orta, tahmin: t })),
  ];
  const H = 260;
  const sol = 56;
  const sag = 16;
  const ust = 14;
  const alt = 30;
  const degerler = [...gecmis.map((s) => s.y), ...g.tahmin.flatMap((t) => [t.alt95, t.ust95])];
  // Yuvarlak eksen değerleri (1, 2, 2,5, 5 x 10^k adımlarla)
  const ham = (Math.max(...degerler) - Math.min(...degerler)) / 4 || 1;
  const us = 10 ** Math.floor(Math.log10(ham));
  const adim = [1, 2, 2.5, 5, 10].map((k) => k * us).find((k) => k >= ham) ?? 10 * us;
  const yMin = Math.floor(Math.min(...degerler) / adim) * adim;
  const yMax = Math.ceil(Math.max(...degerler) / adim) * adim;
  const n0 = hepsi[0].no;
  const n1 = hepsi[hepsi.length - 1].no;
  const px = (no: number) => sol + ((no - n0) / Math.max(1, n1 - n0)) * (gen - sol - sag);
  const py = (v: number) => ust + (1 - (v - yMin) / (yMax - yMin)) * (H - ust - alt);
  const yol = (l: { no: number; y: number }[]) => l.map((p, i) => `${i ? "L" : "M"}${px(p.no)},${py(p.y)}`).join("");
  const son = gecmis[gecmis.length - 1];
  const bant = (a: "alt80" | "alt95", u: "ust80" | "ust95") =>
    `M${px(son.no)},${py(son.y)}` +
    g.tahmin.map((t) => `L${px(t.no)},${py(t[u])}`).join("") +
    [...g.tahmin].reverse().map((t) => `L${px(t.no)},${py(t[a])}`).join("") +
    "Z";
  const ticks = Array.from({ length: Math.round((yMax - yMin) / adim) + 1 }, (_, i) => yMin + adim * i);
  const etiketAdim = Math.ceil(hepsi.length / Math.max(3, Math.floor((gen - sol) / 70)));
  const sec = isaret !== null ? hepsi[isaret] : null;
  return (
    <div ref={kutu} className="relative w-full" data-rapor-blok>
      <svg
        width={gen}
        height={H}
        viewBox={`0 0 ${gen} ${H}`}
        role="img"
        aria-label={`Geçmiş ${g.seri.length} dönem ve önümüzdeki ${g.tahmin.length} dönemin tahmini, aralıklarıyla`}
        className="block select-none"
        onMouseLeave={() => setIsaret(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - r.left;
          let en = 0;
          hepsi.forEach((p, i) => {
            if (Math.abs(px(p.no) - x) < Math.abs(px(hepsi[en].no) - x)) en = i;
          });
          setIsaret(en);
        }}
      >
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={sol} x2={gen - sag} y1={py(t)} y2={py(t)} stroke="var(--izgara)" />
            <text x={sol - 8} y={py(t)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="var(--metin-3)">
              {yuvarla(t)}
            </text>
          </g>
        ))}
        {hepsi.map((p, i) =>
          i === hepsi.length - 1 ||
          (i % etiketAdim === 0 && px(hepsi[hepsi.length - 1].no) - px(p.no) > 64) ? (
            <text
              key={p.no}
              x={px(p.no)}
              y={H - 10}
              textAnchor={i === hepsi.length - 1 ? "end" : i === 0 ? "start" : "middle"}
              fontSize={11}
              fill="var(--metin-3)"
            >
              {p.etiket}
            </text>
          ) : null,
        )}
        <path d={bant("alt95", "ust95")} fill="var(--vurgu)" opacity={0.12} />
        <path d={bant("alt80", "ust80")} fill="var(--vurgu)" opacity={0.22} />
        <line x1={px(son.no)} x2={px(son.no)} y1={ust} y2={H - alt} stroke="var(--eksen)" strokeDasharray="3 4" />
        <text x={px(son.no) + 6} y={ust + 8} fontSize={11} fill="var(--metin-2)">
          Tahmin
        </text>
        <path d={yol(gecmis)} fill="none" stroke="var(--egri)" strokeWidth={2} strokeLinejoin="round" />
        <path
          d={yol([son, ...g.tahmin.map((t) => ({ no: t.no, y: t.orta }))])}
          fill="none"
          stroke="var(--vurgu)"
          strokeWidth={2.2}
          strokeDasharray="6 5"
        />
        {g.tahmin.map((t) => (
          <circle key={t.no} cx={px(t.no)} cy={py(t.orta)} r={3.5} fill="var(--vurgu)" />
        ))}
        {sec && (
          <>
            <line x1={px(sec.no)} x2={px(sec.no)} y1={ust} y2={H - alt} stroke="var(--metin-3)" />
            <circle cx={px(sec.no)} cy={py(sec.y)} r={5} fill={sec.tahmin ? "var(--vurgu)" : "var(--egri)"} />
          </>
        )}
      </svg>
      {sec && (
        <div
          className="pointer-events-none absolute top-2 rounded-[6px] bg-yuzey px-3 py-2 text-[13px] shadow-kart ring-1 ring-ayrac"
          style={{ left: Math.min(Math.max(0, px(sec.no) + 10), gen - 220) }}
          data-rapor-gizle
        >
          <div className="font-semibold">{sec.etiket}</div>
          {sec.tahmin ? (
            <>
              <div>En olası: {birimli(sec.tahmin.orta, birim)}</div>
              <div className="text-metin-2">
                Büyük ihtimalle {yuvarla(sec.tahmin.alt80)} ile {yuvarla(sec.tahmin.ust80)}
              </div>
            </>
          ) : (
            <div>Gerçekleşen: {birimli(sec.y, birim)}</div>
          )}
        </div>
      )}
      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 px-1 text-[12px] text-metin-2">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-[2px] w-4 bg-[var(--egri)]" /> Gerçekleşen
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-[2px] w-4 border-t-2 border-dashed border-[var(--vurgu)]" /> Tahmin
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-[2px] bg-[var(--vurgu)] opacity-40" /> 10 dönemden 8&apos;inde bu bantta
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-[2px] bg-[var(--vurgu)] opacity-15" /> 20 dönemden 19&apos;unda
        </span>
      </div>
    </div>
  );
}

function Rakam({ etiket, deger, alt }: { etiket: string; deger: string; alt: string }) {
  return (
    <div data-rapor-satir className="rounded-[8px] bg-dolgu-2 px-4 py-3">
      <div className="text-[13px] text-metin-2">{etiket}</div>
      <div className="sayi mt-0.5 text-[24px] font-semibold tracking-tight">{deger}</div>
      <div className="mt-0.5 text-[13px] leading-snug text-metin-2">{alt}</div>
    </div>
  );
}

export default function GelecekTahmini({ sonuc }: { sonuc: GelecekSonuc }) {
  if (sonuc.durum === "yok") return null;
  if (sonuc.durum === "yetersiz")
    return (
      <Belir className="rounded-[12px] bg-yuzey p-4 shadow-kart sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-[17px] font-semibold tracking-tight">Gelecek tahmini</h2>
          <HyzerImza />
        </div>
        <p className="mt-2 px-1 text-[15px] text-metin-2">{sonuc.neden}</p>
      </Belir>
    );
  const g = sonuc;
  const m = tahminMetinleri(g);
  const ilk = g.tahmin[0];
  const s = g.senaryo;
  return (
    <Belir className="rounded-[12px] bg-yuzey p-4 shadow-kart sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h2 className="text-[17px] font-semibold tracking-tight">Gelecek tahmini</h2>
          <span className="text-[13px] text-metin-2">
            {m.ad}, {g.zamanAdi.toLocaleLowerCase("tr")} sütununa göre, {g.seri.length} {m.adi} veri
          </span>
        </div>
        <HyzerImza />
      </div>
      <p data-rapor-ara className="mt-3 px-1 text-[20px] font-semibold leading-snug tracking-tight sm:text-[22px]">
        {m.baslik}.
      </p>
      <p className="mt-1 px-1 text-[15px] leading-snug text-metin-2">{m.ozet}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Rakam
          etiket={`${GELECEK_ADI[g.donem]} (${ilk.etiket})`}
          deger={birimli(ilk.orta, m.birim)}
          alt={`Büyük ihtimalle ${yuvarla(ilk.alt80)} ile ${yuvarla(ilk.ust80)} arası`}
        />
        <Rakam
          etiket={`Önümüzdeki ${s.adet} ${m.adi}, ${g.ortalamayla ? "ortalama" : "toplam"}`}
          deger={birimli(s.orta, m.birim)}
          alt={`Kötümser ${yuvarla(s.kotu)}, iyimser ${yuvarla(s.iyi)}`}
        />
        {g.sonKontrol ? (
          <Rakam
            etiket={`Geçen tahmin tuttu mu? (${g.sonKontrol.etiket})`}
            deger={`${yuzde((g.sonKontrol.gercek / g.sonKontrol.tahmin - 1) * 100, 1)} ${g.sonKontrol.gercek >= g.sonKontrol.tahmin ? "fazla" : "az"}`}
            alt={`Tahmin ${yuvarla(g.sonKontrol.tahmin)}, gerçek ${yuvarla(g.sonKontrol.gercek)}. ${
              g.sonKontrol.gercek >= g.sonKontrol.alt && g.sonKontrol.gercek <= g.sonKontrol.ust
                ? "Aralığın içinde."
                : "Aralığın dışında."
            }`}
          />
        ) : (
          <Rakam
            etiket="Geçmişte ne kadar yanıldı?"
            deger={g.deneme ? yuzde(Math.min(g.deneme.modelHata, g.deneme.safHata), 1) : "-"}
            alt={g.deneme ? `Son ${g.deneme.k} ${DONEM_EK[g.donem].bulunma} ortalama hata` : "Denemek için veri az"}
          />
        )}
      </div>

      <div className="mt-5">
        <Grafik g={g} birim={m.birim} />
      </div>

      <div className="mt-4 grid gap-3 px-1 text-[15px] leading-snug lg:grid-cols-2">
        <div>
          <h3 className="text-[15px] font-semibold">Gidişat</h3>
          <p className="mt-0.5 text-metin-2">{m.egilim}</p>
        </div>
        <div>
          <h3 className="text-[15px] font-semibold">Ne kadar güvenebiliriz?</h3>
          <p className="mt-0.5 text-metin-2">{m.guven}</p>
        </div>
      </div>
      {m.uyarilar.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-6 pr-1 text-[13px] leading-snug text-metin-2">
          {m.uyarilar.map((u) => (
            <li key={u}>{u}</li>
          ))}
        </ul>
      )}

      {(g.donem === "ay" || g.donem === "ceyrek") && <PiyasaGundemi g={g} adK={m.adK} />}

      {m.hafiza && (
        <div className="mt-4 px-1 text-[15px] leading-snug">
          <h3 className="text-[15px] font-semibold">Geçmişte buna benzeyen dönemler</h3>
          <p className="mt-0.5 text-metin-2">{m.hafiza}</p>
        </div>
      )}

      {(m.etkenler.length > 0 || m.elenen) && (
        <div className="mt-4 px-1 text-[15px] leading-snug">
          <h3 className="text-[15px] font-semibold">Neler etkiliyor?</h3>
          {m.etkenler.length > 0 ? (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-metin-2">
              {m.etkenler.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-0.5 text-metin-2">
              Tatil, iş günü ve tablodaki diğer sütunlar denendi; hiçbiri tahmini iyileştirmedi, bu yüzden tahmin
              yalnızca geçmişteki desene dayanıyor.
            </p>
          )}
          {m.etkenler.length > 0 && m.elenen && <p className="mt-1 text-[13px] text-metin-2">{m.elenen}</p>}
        </div>
      )}

      {g.yarisma.length > 1 && (
        <div className="mt-4 px-1">
          <h3 className="text-[15px] font-semibold">Hangi yöntem daha az yanıldı?</h3>
          <p className="mt-0.5 text-[13px] text-metin-2">
            Aynı geçmiş aylarda, her yöntem yalnızca o güne kadarki veriyi görerek tahmin yaptı. Ortalama yanılma:
          </p>
          <div className="mt-2 grid gap-1.5">
            {g.yarisma.map((y) => {
              const enCok = Math.max(...g.yarisma.map((x) => x.hata)) || 1;
              return (
                <div key={y.ad} data-rapor-satir className="grid grid-cols-[150px_1fr_64px] items-center gap-3 text-[13px] lg:grid-cols-[170px_minmax(0,480px)_64px]">
                  <span className={y.secildi ? "font-semibold" : "text-metin-2"}>
                    {yontemAdi(y.ad, g.mevsimli)}
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-dolgu-2">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.max(3, (y.hata / enCok) * 100)}%`,
                        background: y.secildi ? "var(--vurgu)" : "var(--metin-3)",
                      }}
                    />
                  </span>
                  <span className={`sayi text-right ${y.secildi ? "font-semibold" : "text-metin-2"}`}>
                    {yuzde(y.hata, 1)}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-1.5 text-[13px] text-metin-2">
            Tahmin, {KAZANAN[g.modelAdi]} yapıldı. Daha karmaşık bir
            yöntem ancak bir öncekinden belirgin biçimde (en az %5) daha az yanılıyorsa seçilir.
          </p>
        </div>
      )}

      <div className="mt-4 grid gap-2 px-1 text-[13px] leading-snug">
        <details className="group">
          <summary className="cursor-pointer text-metin-2 hover:text-metin">Bu tahmin neyi bilemez?</summary>
          <p className="mt-1 text-metin-2">
            Tahmin yalnızca geçmişteki desene dayanır. Yeni şube açılışı, fiyat değişikliği, büyük bir kampanya,
            rakip hamlesi ya da ekonomideki ani bir değişiklik gibi veride olmayan olayları bilemez. Böyle bir
            değişiklik biliniyorsa rakamlar ona göre okunmalı. Excel&apos;e kampanya, reklam, hava ya da fiyat gibi bir
            sütun eklerseniz Hyzer onu da dener ve işe yarıyorsa tahmine katar. Aralık, “büyük ihtimalle” demektir: 10 dönemden
            8&apos;inde gerçek bu aralıkta kalır, 2&apos;sinde dışına çıkabilir.
          </p>
        </details>
        <details className="group">
          <summary className="cursor-pointer text-metin-2 hover:text-metin">Nasıl hesaplandı?</summary>
          <p className="mt-1 text-metin-2">
            {g.modelAdi === "saf"
              ? `Basit tahmin kullanıldı: ${g.safAd}. Aralık, aynı basit tahminin geçmişte yaptığı hatalardan hesaplandı ve ileriye gittikçe genişler.`
              : g.modelAdi === "agac"
                ? `Öğrenen model: LightGBM tarzı gradyan artırmalı karar ağaçları (120 küçük ağaç, her biri öncekilerin hatasını düzeltir). Hedef, ${g.mevsimli ? "geçen yılın aynı dönemine" : "bir önceki döneme"} göre değişimdir; girdiler son iki dönemin değişimi, dönemin yıl içindeki yeri, zaman${g.etkenler.length ? ", dış etkenler" : ""} ve takvimdir. Birden çok dönem ileriye, her adımın tahmini bir sonrakine girdi olarak verilerek gidilir. Aralıklar, modelin geriye dönük denemedeki hatalarından hesaplandı.`
                : `Geçmiş ${g.seri.length} ${DONEM_EK[g.donem].yonelme} ${g.mevsimli ? `bir eğilim çizgisi ve her ${m.adi} için ayrı mevsim etkisi` : "bir eğilim çizgisi"}${g.modelAdi === "etkenli" ? " ile dış etkenler" : ""} oturtuldu (logaritmik ölçekte en küçük kareler; büyüme yüzdeyle ölçülür). Aralıklar bu çizginin geçmişteki sapmalarından, t dağılımıyla hesaplandı (%80 ve %95 tahmin aralığı).`}{" "}
            Dış etken adayları: resmî tatil ve bayram günleri, iş günü sayısı (Türkiye takvimi), seçili girdi sütunu ve
            adı kampanya, indirim, reklam, hava, sıcaklık, fiyat gibi olan sütunlar; her biri tek tek eklenip geriye
            dönük denemede hatayı en az %5 azaltırsa tutuldu. Doğruluk, zamana göre kayan pencereyle ölçüldü: son
            dönemlerin her biri için yalnızca o güne kadarki veriyle ileriye tahmin yapıldı (ortalama mutlak yüzde
            hata) ve basit tahminle, eğilimle, dış etkenli modelle ve öğrenen modelle aynı denemede karşılaştırıldı.{" "}
            Hesap tarayıcınızda yapıldı.
          </p>
        </details>
      </div>
    </Belir>
  );
}
