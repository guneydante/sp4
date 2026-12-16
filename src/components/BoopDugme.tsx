"use client";

import type { PointerEvent, ReactNode } from "react";
import "./BoopDugme.css";

/*
 * Vitrin düğmesi denemesi: Figma Community "Glassboopism" düğmesi (node 26:7,
 * durumlar 5:44 / 5:47). Yuvarlak köşeli şeffaf cam, ince beyaz kenar, sağda
 * ok, üstüne gelince cam beyazlaşır. Kullanıcı isteğiyle şeffaflık Figma'dan
 * yüksek: arkadaki sıvı metal net görünsün, sütlü dolgu olmasın.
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

export default function BoopDugme(oz: DugmeOz | BaglantiOz) {
  const sinif = `boop ${oz.className ?? ""}`;
  const ic = (
    <>
      <span className="boop-yazi">{oz.children}</span>
      <Ok />
    </>
  );
  if (oz.href !== undefined) {
    return (
      <a href={oz.href} onClick={oz.onClick} onPointerDown={dalga} className={sinif}>
        {ic}
      </a>
    );
  }
  return (
    <button type="button" onClick={oz.onClick} onPointerDown={dalga} className={sinif}>
      {ic}
    </button>
  );
}
