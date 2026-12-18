"use client";

import { useEffect, useRef, useState } from "react";
import {
  DONEM_ADI,
  DONEM_EK,
  GELECEK_ADI,
  donemEtiketi,
  type GelecekSonuc,
} from "@/lib/gelecek";
import { adSade, birimAyikla } from "./EkBirim";
import { Belir } from "./Hareket";
import HyzerImza from "./Hyzer";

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
      ? `Son ${g.deneme.k} ${adi} saklanıp öncesiyle tahmin edildi: ortalama ${yuzde(g.deneme.modelHata, 1)} yanıldı. Basit tahmin (${g.safAd}) ${yuzde(g.deneme.safHata, 1)} yanılıyordu. ${g.deneme.k} ${DONEM_EK[g.donem].tamlayan} ${g.deneme.icinde} tanesinde gerçek, verilen aralığın içinde kaldı.`
      : `Bu veride eğilim ve mevsim çizgisi, basit tahminden (${g.safAd}) iyi sonuç vermedi (son ${g.deneme.k} ${adi}: ${yuzde(g.deneme.modelHata, 1)} ile ${yuzde(g.deneme.safHata, 1)} hata). Bu yüzden tahmin olarak basit tahmin gösteriliyor ve aralık geniş tutuldu.`
    : "Geçmişte deneyecek kadar veri yok; aralıklar kaba bir ölçü.";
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
  return { birim, ad, adK, adi, ilkUzun, baslik, ozet, egilim, guven, kontrol, uyarilar };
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

      <div className="mt-4 grid gap-2 px-1 text-[13px] leading-snug">
        <details className="group">
          <summary className="cursor-pointer text-metin-2 hover:text-metin">Bu tahmin neyi bilemez?</summary>
          <p className="mt-1 text-metin-2">
            Tahmin yalnızca geçmişteki desene dayanır. Yeni şube açılışı, fiyat değişikliği, büyük bir kampanya,
            rakip hamlesi ya da ekonomideki ani bir değişiklik gibi veride olmayan olayları bilemez. Böyle bir
            değişiklik biliniyorsa rakamlar ona göre okunmalı. Aralık, “büyük ihtimalle” demektir: 10 dönemden
            8&apos;inde gerçek bu aralıkta kalır, 2&apos;sinde dışına çıkabilir.
          </p>
        </details>
        <details className="group">
          <summary className="cursor-pointer text-metin-2 hover:text-metin">Nasıl hesaplandı?</summary>
          <p className="mt-1 text-metin-2">
            {g.yontem === "model"
              ? `Geçmiş ${g.seri.length} ${DONEM_EK[g.donem].yonelme} ${g.mevsimli ? `bir eğilim çizgisi ve her ${m.adi} için ayrı mevsim etkisi` : "bir eğilim çizgisi"} oturtuldu (logaritmik ölçekte en küçük kareler; büyüme yüzdeyle ölçülür). Aralıklar bu çizginin geçmişteki sapmalarından, t dağılımıyla hesaplandı (%80 ve %95 tahmin aralığı).`
              : `Basit tahmin kullanıldı: ${g.safAd}. Aralık, aynı basit tahminin geçmişte yaptığı hatalardan hesaplandı ve ileriye gittikçe genişler.`}{" "}
            Doğruluk, son dönemler saklanıp öncesiyle tahmin edilerek ölçüldü (ortalama mutlak yüzde hata) ve basit
            tahminle karşılaştırıldı. Hesap tarayıcınızda yapıldı.
          </p>
        </details>
      </div>
    </Belir>
  );
}
