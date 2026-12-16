"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import "./BoopDugme.css";

/*
 * Vitrin düğmesi: iOS "Liquid Glass" gibi neredeyse görünmez cam. Biçim
 * Figma Community "Glassboopism" düğmesinden (yuvarlak köşe, sağda ok).
 * Kullanıcı isteği: beyaz çerçeve ve sütlü dolgu yok. Kenar, camın kırılmasından
 * gelen ince ışıkla belli olur (üstte parlama, altta koyuluk). Arka plan net,
 * kenarlarda büyüteç gibi bükülür: düğme boyunda bir kırılma haritası (SVG
 * feDisplacementMap) backdrop-filter ile uygulanır. Bunu desteklemeyen
 * tarayıcılarda (Safari, Firefox) cam yine şeffaf, sadece bükülme olmaz.
 * Basınca bir tık içeri iner ve ışık dalgası yayılır ("animasyonları azalt"
 * açık olsa da).
 */

type Ortak = { children: ReactNode; className?: string };
type DugmeOz = Ortak & { onClick: () => void; href?: undefined };
type BaglantiOz = Ortak & {
  href: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
};

function dalga(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const boy = Math.hypot(r.width, r.height) * 2.2;
  const d = document.createElement("span");
  d.className = "boop-dalga";
  d.setAttribute("aria-hidden", "true");
  d.style.width = d.style.height = `${boy}px`;
  d.style.left = `${e.clientX - r.left - boy / 2}px`;
  d.style.top = `${e.clientY - r.top - boy / 2}px`;
  d.addEventListener("animationend", () => d.remove());
  el.appendChild(d);
}

/* Iconly "Arrow Right" (bulk): gövde soluk, uç dolu */
function Ok() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden className="boop-ok">
      <rect x="3" y="11.1" width="11" height="1.8" rx="0.9" fill="currentColor" opacity="0.4" />
      <path d="M13.4 5.9c0-.7.8-1.1 1.4-.7l6.1 5.3c.6.5.6 1.4 0 1.9l-6.1 5.3c-.6.4-1.4 0-1.4-.7V5.9z" fill="currentColor" />
    </svg>
  );
}

const KENAR = 10; // bükülmenin olduğu kenar şeridi (px)
const KOSE = 16;

/** Düğme boyunda kırılma haritası: kırmızı yatay, mavi dikey kayma; orta nötr. */
function harita(w: number, h: number) {
  const r = Math.min(KOSE, h / 2);
  const ic = Math.max(0, r - KENAR / 2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="r" x1="0" x2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient><linearGradient id="b" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#00f"/></linearGradient><filter id="y"><feGaussianBlur stdDeviation="${KENAR / 3}"/></filter></defs><rect width="${w}" height="${h}" fill="#000"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#r)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#b)" style="mix-blend-mode:screen"/><rect x="${KENAR / 2}" y="${KENAR / 2}" width="${w - KENAR}" height="${h - KENAR}" rx="${ic}" fill="#808080" filter="url(#y)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export default function BoopDugme(oz: DugmeOz | BaglantiOz) {
  const ref = useRef<HTMLElement>(null);
  const id = `boop-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  const [boy, setBoy] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const olc = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      setBoy((o) => (o && o.w === w && o.h === h ? o : { w, h }));
    };
    olc();
    const g = new ResizeObserver(olc);
    g.observe(el);
    return () => g.disconnect();
  }, []);
  const sinif = `boop ${oz.className ?? ""}`;
  const stil = boy
    ? {
        backdropFilter: `url(#${id}) blur(0.4px) saturate(1.7) brightness(1.08)`,
        WebkitBackdropFilter: `url(#${id}) blur(0.4px) saturate(1.7) brightness(1.08)`,
      }
    : undefined;
  const ic = (
    <>
      {boy && (
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter
            id={id}
            x="0"
            y="0"
            width={boy.w}
            height={boy.h}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={harita(boy.w, boy.h)} x="0" y="0" width={boy.w} height={boy.h} result="m" />
            <feDisplacementMap in="SourceGraphic" in2="m" scale="-16" xChannelSelector="R" yChannelSelector="B" />
          </filter>
        </svg>
      )}
      <span className="boop-yazi">{oz.children}</span>
      <Ok />
    </>
  );
  if (oz.href !== undefined) {
    return (
      <a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={oz.href}
        onClick={oz.onClick}
        onPointerDown={dalga}
        className={sinif}
        style={stil}
      >
        {ic}
      </a>
    );
  }
  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type="button"
      onClick={oz.onClick}
      onPointerDown={dalga}
      className={sinif}
      style={stil}
    >
      {ic}
    </button>
  );
}
