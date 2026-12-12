"use client";

import { useEffect, useRef, useState } from "react";
import type { FrekansSatiri } from "@/lib/istatistik";
import { guzelAraliklar } from "./SacilimGrafigi";

export default function Histogram({ satirlar, renk = "#257de0", yukseklik = 220 }: { satirlar: FrekansSatiri[]; renk?: string; yukseklik?: number }) {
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
      <svg width={genislik} height={yukseklik} role="img" aria-label="Frekans histogramı" className="block" onPointerLeave={() => setSecili(null)}>
        {tikler.map((t) => (
          <g key={t}>
            <line x1={kenar.sol} x2={kenar.sol + cw} y1={py(t)} y2={py(t)} stroke="#e7e7e7" />
            <text x={kenar.sol - 6} y={py(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="#666666">
              {t}
            </text>
          </g>
        ))}
        {satirlar.map((s, i) => {
          const x = kenar.sol + i * bw + 1;
          const w = Math.max(1, bw - 2);
          const y = py(s.sayi);
          const h = kenar.ust + ch - y;
          const r = Math.min(4, w / 2, h);
          return (
            <g key={i} onPointerEnter={() => setSecili(i)} onPointerDown={() => setSecili(i)}>
              <rect x={kenar.sol + i * bw} y={kenar.ust} width={bw} height={ch} fill="transparent" />
              {h > 0 && (
                <path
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
                  fill="#666666"
                >
                  {s.etiket.length > 14 ? s.etiket.slice(0, 13) + "…" : s.etiket.split(" – ")[0]}
                </text>
              )}
            </g>
          );
        })}
        <line x1={kenar.sol} x2={kenar.sol + cw} y1={kenar.ust + ch} y2={kenar.ust + ch} stroke="#c2c2c2" />
      </svg>
      {secili !== null && satirlar[secili] && (
        <div
          className="pointer-events-none absolute rounded-lg bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-black/10"
          style={{ left: Math.min(kenar.sol + secili * bw + bw / 2, genislik - 150), top: 0 }}
        >
          <div className="font-semibold">{satirlar[secili].etiket}</div>
          <div className="sayi">
            {satirlar[secili].sayi} kayıt · %{satirlar[secili].yuzde.toFixed(1).replace(".", ",")}
          </div>
        </div>
      )}
    </div>
  );
}
