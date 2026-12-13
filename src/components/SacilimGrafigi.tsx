"use client";

import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { sayiBicim } from "@/lib/istatistik";

export type Nokta = {
  id: number;
  x: number;
  y: number;
  renk: string;
  etiket: string;
  grup?: string;
  /** Kırmızı halka ile işaretlenir (aykırı değer). */
  isaretli?: boolean;
  /** "Öne çıkanlar"dan seçilince öne çıkar, adı yazılır. */
  vurgu?: boolean;
  /** Filtre dışında kalan nokta: yeri korunur ama görünmez. */
  gizli?: boolean;
  ekBilgi?: string[];
};

type Props = {
  noktalar: Nokta[];
  xAdi: string;
  yAdi: string;
  egri?: (x: number) => number;
  sinir?: { x: number; y: number }[];
  ortalamaCizgileri?: { x: number; y: number };
  sifirCizgisi?: boolean;
  yukseklik?: number;
  baslik?: string;
};

/** "Güzel" eksen aralıkları üretir (1, 2, 2.5, 5 × 10^n). */
export function guzelAraliklar(min: number, max: number, hedef = 6): number[] {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const ham = (max - min) / hedef;
  const us = Math.pow(10, Math.floor(Math.log10(ham)));
  const adim =
    [1, 2, 2.5, 5, 10].map((k) => k * us).find((a) => a >= ham) ?? 10 * us;
  const bas = Math.ceil(min / adim) * adim;
  const sonuc: number[] = [];
  for (let v = bas; v <= max + adim * 1e-9; v += adim)
    sonuc.push(Number(v.toPrecision(12)));
  return sonuc;
}

function genislet(min: number, max: number): [number, number] {
  const pay = (max - min || Math.abs(max) || 1) * 0.06;
  return [min - pay, max + pay];
}

const SacilimGrafigi = forwardRef<SVGSVGElement, Props>(function SacilimGrafigi(
  {
    noktalar,
    xAdi,
    yAdi,
    egri,
    sinir,
    ortalamaCizgileri,
    sifirCizgisi,
    yukseklik = 420,
    baslik,
  },
  svgRef,
) {
  const kapRef = useRef<HTMLDivElement>(null);
  const [genislik, setGenislik] = useState(640);
  const [uzerinde, setUzerinde] = useState<Nokta | null>(null);

  useEffect(() => {
    const el = kapRef.current;
    if (!el) return;
    const g = new ResizeObserver((e) =>
      setGenislik(Math.max(280, e[0].contentRect.width)),
    );
    g.observe(el);
    return () => g.disconnect();
  }, []);

  const dar = genislik < 520;
  const kenar = { sol: dar ? 52 : 68, sag: 16, ust: 16, alt: dar ? 48 : 56 };
  const cw = genislik - kenar.sol - kenar.sag;
  const vurgulular = noktalar.filter((n) => n.vurgu);
  const vurguVar = vurgulular.length > 0;
  const etiketYaz = vurgulular.length <= 8;
  const ch = yukseklik - kenar.ust - kenar.alt;

  const { xAlan, yAlan, xTik, yTik } = useMemo(() => {
    const xs = noktalar.map((n) => n.x);
    const ys = noktalar.map((n) => n.y);
    if (sifirCizgisi) ys.push(0);
    const xa = genislet(Math.min(...xs), Math.max(...xs));
    const ya = genislet(Math.min(...ys), Math.max(...ys));
    return {
      xAlan: xa,
      yAlan: ya,
      xTik: guzelAraliklar(xa[0], xa[1], dar ? 4 : 7),
      yTik: guzelAraliklar(ya[0], ya[1], 6),
    };
  }, [noktalar, sifirCizgisi, dar]);

  const px = (v: number) =>
    kenar.sol + ((v - xAlan[0]) / (xAlan[1] - xAlan[0])) * cw;
  const py = (v: number) =>
    kenar.ust + ch - ((v - yAlan[0]) / (yAlan[1] - yAlan[0])) * ch;

  // Eğri değişince (yeni model ya da kolon) çizim animasyonu baştan oynar; yeniden boyutlanınca oynamaz.
  const [egriAnahtari, setEgriAnahtari] = useState(0);
  const [oncekiEgri, setOncekiEgri] = useState({ f: egri });
  if (oncekiEgri.f !== egri) {
    setOncekiEgri({ f: egri });
    setEgriAnahtari((k) => k + 1);
  }
  const egriYolu = useMemo(() => {
    if (!egri) return "";
    const parca: string[] = [];
    let ciziliyor = false;
    const adim = 120;
    for (let i = 0; i <= adim; i++) {
      const xv = xAlan[0] + ((xAlan[1] - xAlan[0]) * i) / adim;
      const yv = egri(xv);
      // Grafik alanının çok dışına taşan kısmı çizme
      const span = yAlan[1] - yAlan[0];
      if (!isFinite(yv) || yv < yAlan[0] - span || yv > yAlan[1] + span) {
        ciziliyor = false;
        continue;
      }
      parca.push(
        `${ciziliyor ? "L" : "M"}${px(xv).toFixed(1)},${py(yv).toFixed(1)}`,
      );
      ciziliyor = true;
    }
    return parca.join("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [egri, xAlan, yAlan, genislik, yukseklik]);

  const sinirYolu = sinir?.length
    ? sinir
        .map((n, i) => {
          const a = `${px(n.x).toFixed(1)},${py(n.y).toFixed(1)}`;
          if (i === 0) return `M${a}`;
          // Basamak: önce yatay, sonra dikey (aynı girdide daha fazla çıktı olmadığını gösterir)
          return `L${px(n.x).toFixed(1)},${py(sinir[i - 1].y).toFixed(1)}L${a}`;
        })
        .join("")
    : "";

  function fareHareket(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * genislik;
    const my = ((e.clientY - r.top) / r.height) * yukseklik;
    let en: Nokta | null = null;
    let enMesafe = 24 * 24;
    for (const n of noktalar) {
      if (n.gizli && !n.vurgu) continue;
      const d = (px(n.x) - mx) ** 2 + (py(n.y) - my) ** 2;
      if (d < enMesafe) {
        enMesafe = d;
        en = n;
      }
    }
    setUzerinde(en);
  }

  const tikYaz = (v: number) => sayiBicim(v, 2);

  return (
    <div ref={kapRef} className="relative w-full">
      <svg
        data-ana-grafik
        ref={svgRef}
        width={genislik}
        height={yukseklik}
        viewBox={`0 0 ${genislik} ${yukseklik}`}
        role="img"
        aria-label={baslik ?? `${xAdi} ile ${yAdi} saçılım grafiği`}
        className="block touch-none select-none"
        onPointerMove={fareHareket}
        onPointerDown={fareHareket}
        onPointerLeave={() => setUzerinde(null)}
        fontFamily="-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
      >
        {/* Izgara */}
        {yTik.map((t) => (
          <g key={`y${t}`}>
            <line
              x1={kenar.sol}
              x2={kenar.sol + cw}
              y1={py(t)}
              y2={py(t)}
              stroke="var(--izgara)"
            />
            <text
              x={kenar.sol - 8}
              y={py(t)}
              dy="0.32em"
              textAnchor="end"
              fontSize={11}
              fill="var(--metin-2)"
              className="sayi"
            >
              {tikYaz(t)}
            </text>
          </g>
        ))}
        {xTik.map((t) => (
          <g key={`x${t}`}>
            <text
              x={px(t)}
              y={kenar.ust + ch + 16}
              textAnchor="middle"
              fontSize={11}
              fill="var(--metin-2)"
              className="sayi"
            >
              {tikYaz(t)}
            </text>
          </g>
        ))}
        <line
          x1={kenar.sol}
          x2={kenar.sol + cw}
          y1={kenar.ust + ch}
          y2={kenar.ust + ch}
          stroke="var(--eksen)"
        />

        {/* Eksen adları */}
        <text
          x={kenar.sol + cw / 2}
          y={yukseklik - 8}
          textAnchor="middle"
          fontSize={12}
          fontWeight={500}
          fill="var(--metin-2)"
        >
          {xAdi}
        </text>
        <text
          transform={`translate(14 ${kenar.ust + ch / 2}) rotate(-90)`}
          textAnchor="middle"
          fontSize={12}
          fill="var(--metin-2)"
        >
          {yAdi}
        </text>

        <defs>
          <clipPath id="cizim-alani">
            <rect x={kenar.sol} y={kenar.ust} width={cw} height={ch} />
          </clipPath>
        </defs>

        <g clipPath="url(#cizim-alani)">
          {sifirCizgisi && (
            <line
              x1={kenar.sol}
              x2={kenar.sol + cw}
              y1={py(0)}
              y2={py(0)}
              stroke="var(--metin-3)"
              strokeDasharray="4 4"
            />
          )}
          {ortalamaCizgileri && (
            <g stroke="var(--metin-3)" strokeDasharray="2 4">
              <line
                x1={px(ortalamaCizgileri.x)}
                x2={px(ortalamaCizgileri.x)}
                y1={kenar.ust}
                y2={kenar.ust + ch}
              />
              <line
                x1={kenar.sol}
                x2={kenar.sol + cw}
                y1={py(ortalamaCizgileri.y)}
                y2={py(ortalamaCizgileri.y)}
              />
            </g>
          )}
          {sinirYolu && (
            <path
              d={sinirYolu}
              fill="none"
              stroke="var(--seri-3)"
              strokeWidth={2}
              strokeDasharray="6 4"
              strokeLinejoin="round"
            />
          )}
          {egriYolu && (
            <path
              key={egriAnahtari}
              d={egriYolu}
              pathLength={1}
              className="cizgi-ciz"
              fill="none"
              stroke="var(--egri)"
              strokeWidth={2}
              strokeLinecap="round"
            />
          )}

          {noktalar.map((n, i) => (
            <g
              key={n.id}
              className="nokta-gir"
              style={{ animationDelay: `${Math.min(i * 18, 700)}ms` }}
            >
              <g
                style={{
                  opacity:
                    n.gizli && !n.vurgu ? 0 : vurguVar && !n.vurgu ? 0.18 : 1,
                  transition: "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              >
                {n.isaretli && (
                  <circle
                    cx={px(n.x)}
                    cy={py(n.y)}
                    r={9}
                    fill="none"
                    stroke="var(--kritik)"
                    strokeWidth={2}
                  />
                )}
                <circle
                  cx={px(n.x)}
                  cy={py(n.y)}
                  r={uzerinde?.id === n.id ? 7 : 5}
                  fill={n.renk}
                  fillOpacity={0.85}
                  stroke="var(--yuzey)"
                  strokeWidth={1.5}
                />
              </g>
            </g>
          ))}
          {vurgulular.map((n) => {
            const sag = px(n.x) < kenar.sol + cw - 110;
            return (
              <g key={`v-${n.id}`} className="vurgu-gir" pointerEvents="none">
                <circle
                  cx={px(n.x)}
                  cy={py(n.y)}
                  r={9}
                  className="vurgu-nabiz"
                  fill="none"
                  stroke={n.renk}
                  strokeWidth={2}
                />
                <circle
                  cx={px(n.x)}
                  cy={py(n.y)}
                  r={7}
                  fill={n.renk}
                  stroke="var(--yuzey)"
                  strokeWidth={2}
                />
                {etiketYaz && (
                  <text
                    x={px(n.x) + (sag ? 13 : -13)}
                    y={py(n.y) + 4}
                    textAnchor={sag ? "start" : "end"}
                    fontSize={12.5}
                    fontWeight={600}
                    fill="var(--metin)"
                    stroke="var(--yuzey)"
                    strokeWidth={4}
                    paintOrder="stroke"
                  >
                    {n.etiket}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {uzerinde && (
        <div
          className="pointer-events-none absolute z-10 min-w-44 rounded-[12px] bg-yuzey/90 px-3 py-2 text-[12px] shadow-[0_8px_30px_rgba(0,0,0,0.16)] ring-1 ring-ayrac/60 backdrop-blur-xl"
          style={{
            left: Math.min(px(uzerinde.x) + 12, genislik - 190),
            top: Math.max(py(uzerinde.y) - 70, 0),
          }}
        >
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-metin">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: uzerinde.renk }}
            />
            {uzerinde.etiket}
          </div>
          {uzerinde.grup && <div className="text-metin-2">{uzerinde.grup}</div>}
          <div className="sayi text-metin">
            {xAdi}: <b>{sayiBicim(uzerinde.x)}</b>
          </div>
          <div className="sayi text-metin">
            {yAdi}: <b>{sayiBicim(uzerinde.y)}</b>
          </div>
          {uzerinde.ekBilgi?.map((b) => (
            <div key={b} className="text-metin-2">
              {b}
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export default SacilimGrafigi;
