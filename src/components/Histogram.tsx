"use client";

import { useEffect, useRef, useState } from "react";
import type { FrekansSatiri } from "@/lib/istatistik";
import { guzelAraliklar } from "./SacilimGrafigi";

export default function Histogram({ satirlar, renk = "var(--seri-1)", yukseklik = 220 }: { satirlar: FrekansSatiri[]; renk?: string; yukseklik?: number }) {
  const kapRef = useRef<HTMLDivElement>(null);
  const [genislik, setGenislik] = useState(480);
  const [secili, setSecili] = useState<number | null>(null);

  useEffect(() => {
    const el = kapRef.current;
    if (!el) return;
    const g = new ResizeObserver((e) => setGenislik(Math.max(240, e[0].contentRect.width)));
    g.observe(el);
    return () => g.disconnect();
  }, []);

  const kenar = { sol: 36, sag: 8, ust: 12, alt: 40 };
  const cw = genislik - kenar.sol - kenar.sag;
  const ch = yukseklik - kenar.ust - kenar.alt;
  const maks = Math.max(1, ...satirlar.map((s) => s.sayi));
  const tikler = guzelAraliklar(0, maks, 4).filter((t) => Number.isInteger(t));
  const ust = Math.max(maks, tikler[tikler.length - 1] ?? maks);
  const bw = cw / satirlar.length;
  const py = (v: number) => kenar.ust + ch - (v / ust) * ch;
  const etiketGoster = (i: number) => bw > 56 || i % Math.ceil(56 / bw) === 0;

  return (
    <div ref={kapRef} className="relative w-full">
      <svg width={genislik} height={yukseklik} role="img" aria-label="Dağılım grafiği" className="block" fontFamily="-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif" onPointerLeave={() => setSecili(null)}>
        {tikler.map((t) => (
          <g key={t}>
            <line x1={kenar.sol} x2={kenar.sol + cw} y1={py(t)} y2={py(t)} stroke="var(--izgara)" />
            <text x={kenar.sol - 6} y={py(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--metin-2)">
              {t}
            </text>
          </g>
        ))}
        {satirlar.map((s, i) => {
          const x = kenar.sol + i * bw + Math.min(3, bw * 0.08);
          const w = Math.max(1, bw - 2 * Math.min(3, bw * 0.08));
          const y = py(s.sayi);
          const h = kenar.ust + ch - y;
          const r = Math.min(6, w / 2, h);
          return (
            <g key={i} onPointerEnter={() => setSecili(i)} onPointerDown={() => setSecili(i)}>
              <rect x={kenar.sol + i * bw} y={kenar.ust} width={bw} height={ch} fill="transparent" />
              {h > 0 && (
                <path
                  className="cubuk-buyu"
                  style={{ animationDelay: `${i * 40}ms` }}
                  d={`M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`}
                  fill={renk}
                  opacity={secili === null || secili === i ? 1 : 0.55}
                />
              )}
              {etiketGoster(i) && (
                <text
                  x={kenar.sol + i * bw + bw / 2}
                  y={kenar.ust + ch + 14}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--metin-2)"
                >
                  {s.etiket.length > 14 ? s.etiket.slice(0, 13) + "…" : s.etiket.split(" - ")[0]}
                </text>
              )}
            </g>
          );
        })}
        <line x1={kenar.sol} x2={kenar.sol + cw} y1={kenar.ust + ch} y2={kenar.ust + ch} stroke="var(--eksen)" />
      </svg>
      {secili !== null && satirlar[secili] && (
        <div
          className="pointer-events-none absolute rounded-[12px] bg-yuzey/90 px-3 py-2 text-[12px] shadow-[0_8px_30px_rgba(0,0,0,0.16)] ring-1 ring-ayrac/60 backdrop-blur-xl"
          style={{ left: Math.min(kenar.sol + secili * bw + bw / 2, genislik - 150), top: 0 }}
        >
          <div className="font-semibold">{satirlar[secili].etiket}</div>
          <div className="sayi">
            {satirlar[secili].sayi} kayıt, %{satirlar[secili].yuzde.toFixed(1).replace(".", ",")}
          </div>
        </div>
      )}
    </div>
  );
}
