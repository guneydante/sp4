"use client";

import { motion, useReducedMotion } from "motion/react";
import { EGRI } from "./Hareket";
import { adSade, birimAyikla } from "./EkBirim";

/**
 * Analiz ekranındaki küçük pano: saçılım grafiğinin altında, aynı veriden
 * dört özet grafik (halka, aralık çubukları, iki yüzde halkası).
 * Renkler mavinin tonları ve gri; CSS değişkenlerinden gelir.
 */

type Satir = { x: number; y: number; grup: string; etiket: string };

const TON = [
  "var(--seri-1)",
  "color-mix(in srgb, var(--seri-1) 72%, var(--yuzey))",
  "color-mix(in srgb, var(--seri-1) 48%, var(--yuzey))",
  "color-mix(in srgb, var(--seri-1) 28%, var(--yuzey))",
];
const GRI = "var(--dolgu)";
const GRI_KOYU = "color-mix(in srgb, var(--metin-3) 55%, var(--yuzey))";

const yaz = (v: number, b = 1) =>
  isFinite(v) ? v.toLocaleString("tr-TR", { maximumFractionDigits: b }) : "-";

/** Büyük sayıları kısaltır: 8.295 -> 8,3 bin */
function kisa(v: number) {
  const a = Math.abs(v);
  if (a >= 1e9) return `${yaz(v / 1e9)} milyar`;
  if (a >= 1e6) return `${yaz(v / 1e6)} milyon`;
  if (a >= 1e4) return `${yaz(v / 1e3)} bin`;
  return yaz(v, a < 10 ? 2 : 0);
}

function PanoKart({
  baslik,
  alt,
  children,
  sira,
}: {
  baslik: string;
  alt: string;
  children: React.ReactNode;
  sira: number;
}) {
  const az = useReducedMotion();
  return (
    <motion.section
      initial={az ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.8, ease: EGRI, delay: sira * 0.08 }}
      className="flex flex-col rounded-[12px] bg-yuzey p-5 shadow-kart sm:p-6"
    >
      <h3 className="text-[17px] font-semibold tracking-[-0.01em]">{baslik}</h3>
      <p className="mt-0.5 text-[13px] leading-snug text-metin-2 2xl:min-h-[36px]">{alt}</p>
      <div className="mt-4 flex flex-1 flex-col justify-center">{children}</div>
    </motion.section>
  );
}

function Efsane({
  satirlar,
}: {
  satirlar: { ad: string; renk: string; deger: string }[];
}) {
  return (
    <ul className="mt-auto space-y-1.5 pt-4 text-[13px]">
      {satirlar.map((s) => (
        <li key={s.ad} className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ background: s.renk }}
          />
          <span className="min-w-0 flex-1 truncate text-metin-2">{s.ad}</span>
          <span className="sayi font-medium text-metin">{s.deger}</span>
        </li>
      ))}
    </ul>
  );
}

/** Çember üzerinde bir yay (derece, 0 = tepe) */
function yay(cx: number, cy: number, r: number, a0: number, a1: number) {
  const n = (a: number) => ((a - 90) * Math.PI) / 180;
  const x0 = cx + r * Math.cos(n(a0));
  const y0 = cy + r * Math.sin(n(a0));
  const x1 = cx + r * Math.cos(n(a1));
  const y1 = cy + r * Math.sin(n(a1));
  const buyuk = a1 - a0 > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${buyuk} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function Halka({
  dilimler,
  merkez,
  merkezAlt,
}: {
  dilimler: { deger: number; renk: string }[];
  merkez: string;
  merkezAlt: string;
}) {
  const az = useReducedMotion();
  const top = dilimler.reduce((a, d) => a + d.deger, 0) || 1;
  const bosluk = dilimler.length > 1 ? 7 : 0;
  const acilar = dilimler.map((d, i) => {
    const bas = dilimler
      .slice(0, i)
      .reduce((t, e) => t + (e.deger / top) * 360, 0);
    const pay = (d.deger / top) * 360;
    const a0 = bas + bosluk / 2;
    return { pay, a0, a1: Math.max(a0 + 0.5, bas + pay - bosluk / 2) };
  });
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[200px]">
      <svg viewBox="0 0 200 200" className="h-full w-full">
        {dilimler.map((d, i) => {
          const { pay, a0, a1 } = acilar[i];
          if (pay <= 0) return null;
          return (
            <motion.path
              key={i}
              d={yay(100, 100, 78, a0, Math.min(a1, a0 + 359.9))}
              fill="none"
              stroke={d.renk}
              strokeWidth={16}
              strokeLinecap="round"
              initial={az ? false : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: EGRI, delay: 0.15 + i * 0.1 }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="sayi text-[30px] font-semibold leading-none tracking-[-0.02em]">
          {merkez}
        </span>
        <span className="mt-1.5 max-w-[110px] text-[12px] leading-tight text-metin-2">
          {merkezAlt}
        </span>
      </div>
    </div>
  );
}

function YuzdeHalkasi({ oran, alt }: { oran: number; alt: string }) {
  const az = useReducedMotion();
  const o = Math.max(0, Math.min(1, oran));
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[200px]">
      <svg viewBox="0 0 200 200" className="h-full w-full">
        <circle cx={100} cy={100} r={78} fill="none" stroke={GRI} strokeWidth={16} />
        {o > 0 && (
          <motion.path
            d={yay(100, 100, 78, 0, Math.min(o * 360, 359.9))}
            fill="none"
            stroke="var(--seri-1)"
            strokeWidth={16}
            strokeLinecap="round"
            initial={az ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: EGRI, delay: 0.2 }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="sayi text-[30px] font-semibold leading-none tracking-[-0.02em]">
          %{Math.round(o * 100)}
        </span>
        <span className="mt-1.5 max-w-[110px] text-[12px] leading-tight text-metin-2">
          {alt}
        </span>
      </div>
    </div>
  );
}

function AralikCubuklari({
  araliklar,
}: {
  araliklar: { ad: string; ust: number; alt: number }[];
}) {
  const az = useReducedMotion();
  const enCok = Math.max(1, ...araliklar.map((a) => Math.max(a.ust, a.alt)));
  const adim = Math.max(1, Math.ceil(enCok / 3));
  const tavan = adim * 3;
  const G = 300;
  const H = 170;
  const sol = 24;
  const alt = 22;
  const cizH = H - alt - 6;
  const sutun = (G - sol) / araliklar.length;
  const yy = (v: number) => 6 + cizH - (v / tavan) * cizH;
  return (
    <svg viewBox={`0 0 ${G} ${H}`} className="w-full" role="img">
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line
            x1={sol}
            x2={G}
            y1={yy(i * adim)}
            y2={yy(i * adim)}
            stroke="var(--izgara)"
          />
          <text
            x={sol - 6}
            y={yy(i * adim) + 3.5}
            textAnchor="end"
            fontSize={10}
            fill="var(--metin-3)"
          >
            {i * adim}
          </text>
        </g>
      ))}
      {araliklar.map((a, i) => {
        const orta = sol + sutun * i + sutun / 2;
        const cubuk = (v: number, x: number, renk: string, gecik: number) =>
          v > 0 ? (
            <motion.rect
              x={x}
              y={yy(v)}
              width={11}
              height={yy(0) - yy(v)}
              rx={3}
              fill={renk}
              style={{ transformBox: "fill-box", transformOrigin: "bottom" }}
              initial={az ? false : { scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: EGRI, delay: gecik }}
            />
          ) : null;
        return (
          <g key={a.ad}>
            {cubuk(a.ust, orta - 12.5, "var(--seri-1)", 0.15 + i * 0.06)}
            {cubuk(a.alt, orta + 1.5, GRI_KOYU, 0.2 + i * 0.06)}
            <text
              x={orta}
              y={H - 6}
              textAnchor="middle"
              fontSize={10}
              fill="var(--metin-3)"
            >
              {a.ad}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Pano({
  veri,
  xAdi,
  yAdi,
  grupAdi,
  tahmin,
  ikiSutun = false,
}: {
  veri: Satir[];
  xAdi: string;
  yAdi: string;
  grupAdi: string | null;
  tahmin: (x: number) => number;
  /** Geniş ekranda yanında başka kart varsa 2x2 dizilir. */
  ikiSutun?: boolean;
}) {
  if (veri.length < 3) return null;
  const birim = birimAyikla(yAdi);
  const ySade = adSade(yAdi);
  const xSade = adSade(xAdi);
  const toplam = veri.reduce((a, v) => a + v.y, 0);
  const pozitif = veri.every((v) => v.y >= 0);

  // 1) Toplamın gruplara (yoksa en büyük kayıtlara) dağılımı
  let paylar: { ad: string; deger: number }[];
  if (grupAdi) {
    const m = new Map<string, number>();
    for (const v of veri) m.set(v.grup, (m.get(v.grup) ?? 0) + v.y);
    paylar = [...m.entries()]
      .map(([ad, deger]) => ({ ad, deger }))
      .sort((a, b) => b.deger - a.deger);
  } else {
    paylar = [...veri]
      .sort((a, b) => b.y - a.y)
      .map((v) => ({ ad: v.etiket, deger: v.y }));
  }
  const ilk = paylar.slice(0, 4);
  const geri = paylar.slice(4).reduce((a, p) => a + p.deger, 0);
  const dilimler = [
    ...ilk.map((p, i) => ({ ...p, renk: TON[i] })),
    ...(paylar.length > 4
      ? [{ ad: `Diğer (${paylar.length - 4})`, deger: geri, renk: GRI_KOYU }]
      : []),
  ];

  // 2-3) Beklenenin (eğilim çizgisinin) üstünde ve altında kalanlar
  const ustte = veri.map((v) => v.y - tahmin(v.x) > 0);
  const ustSay = ustte.filter(Boolean).length;
  const xMin = Math.min(...veri.map((v) => v.x));
  const xMax = Math.max(...veri.map((v) => v.x));
  const parca = Math.min(5, Math.max(2, new Set(veri.map((v) => v.x)).size));
  const gen = (xMax - xMin) / parca || 1;
  const araliklar = Array.from({ length: parca }, (_, i) => {
    const a0 = xMin + gen * i;
    const a1 = i === parca - 1 ? xMax : xMin + gen * (i + 1);
    let ust = 0;
    let alt = 0;
    veri.forEach((v, j) => {
      const icinde =
        v.x >= a0 && (i === parca - 1 ? v.x <= a1 : v.x < a1);
      if (!icinde) return;
      if (ustte[j]) ust++;
      else alt++;
    });
    return { ad: `${yaz(a0, 0)}-${yaz(a1, 0)}`, ust, alt };
  });

  // 4) En iyi %20'nin toplamdaki payı
  const sirali = [...veri].sort((a, b) => b.y - a.y);
  const enIyiSay = Math.max(1, Math.round(veri.length * 0.2));
  const enIyiToplam = sirali.slice(0, enIyiSay).reduce((a, v) => a + v.y, 0);

  const birimli = (v: number) => `${kisa(v)}${birim ? ` ${birim}` : ""}`;

  return (
    <div
      className={`grid h-full gap-4 sm:grid-cols-2 sm:gap-5 sm:[&>*:last-child:nth-child(odd)]:col-span-2 ${
        ikiSutun ? "" : "2xl:grid-cols-4 2xl:[&>*:last-child:nth-child(odd)]:col-span-1"
      }`}
    >
      {pozitif && (
        <PanoKart
          sira={0}
          baslik={grupAdi ? `${grupAdi} payları` : "En büyük kayıtlar"}
          alt={`Toplam ${ySade.toLocaleLowerCase("tr")} içinde kimin ne kadar payı var.`}
        >
          <Halka
            dilimler={dilimler}
            merkez={kisa(toplam)}
            merkezAlt={birim ? `toplam (${birim})` : "toplam"}
          />
          <Efsane
            satirlar={dilimler.map((d) => ({
              ad: d.ad,
              renk: d.renk,
              deger: `%${yaz((d.deger / toplam) * 100, 0)}`,
            }))}
          />
        </PanoKart>
      )}

      <PanoKart
        sira={1}
        baslik={`${xSade} aralıklarına göre`}
        alt="Her aralıkta kaç kayıt beklenenin üstünde, kaçı altında."
      >
        <AralikCubuklari araliklar={araliklar} />
        <Efsane
          satirlar={[
            { ad: "Beklenenin üstünde", renk: "var(--seri-1)", deger: String(ustSay) },
            {
              ad: "Beklenenin altında",
              renk: GRI_KOYU,
              deger: String(veri.length - ustSay),
            },
          ]}
        />
      </PanoKart>

      <PanoKart
        sira={2}
        baslik="Beklenenin üstünde olanlar"
        alt={`${xSade} düşünüldüğünde beklenenden fazla ${ySade.toLocaleLowerCase("tr")} yapanların oranı.`}
      >
        <YuzdeHalkasi oran={ustSay / veri.length} alt="beklenenin üstünde" />
        <Efsane
          satirlar={[
            { ad: "Üstünde", renk: "var(--seri-1)", deger: String(ustSay) },
            { ad: "Altında", renk: GRI, deger: String(veri.length - ustSay) },
          ]}
        />
      </PanoKart>

      {pozitif && toplam > 0 && (
        <PanoKart
          sira={3}
          baslik="En iyilerin payı"
          alt={`En yüksek ${enIyiSay} kayıt (yaklaşık her 5 kayıttan 1'i) toplamın ne kadarını yapıyor.`}
        >
          <YuzdeHalkasi
            oran={enIyiToplam / toplam}
            alt={`en iyi ${enIyiSay} kaydın payı`}
          />
          <Efsane
            satirlar={[
              { ad: `En iyi ${enIyiSay}`, renk: "var(--seri-1)", deger: birimli(enIyiToplam) },
              {
                ad: `Diğer ${veri.length - enIyiSay}`,
                renk: GRI,
                deger: birimli(toplam - enIyiToplam),
              },
            ]}
          />
        </PanoKart>
      )}
    </div>
  );
}
