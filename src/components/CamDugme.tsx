"use client";

import { useEffect, type ReactNode } from "react";

/*
 * Sıvı cam düğme. Görünüm globals.css'teki .cam sınıflarında; sitedeki tüm
 * düğmeler o sınıfı kullanır. Bu dosyada iki şey var:
 * - CamDalga: sayfaya bir kez konur; herhangi bir .cam düğmeye basılınca
 *   basılan yerden camın üstüne yumuşak bir ışık dalgası yayar.
 * - CamDugme: vitrindeki büyük düğme (button ya da bağlantı).
 * "Animasyonları azalt" açık olsa da çalışır (kullanıcı isteği).
 */

export function CamDalga() {
  useEffect(() => {
    const bas = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(".cam");
      if (!(el instanceof HTMLElement)) return;
      const r = el.getBoundingClientRect();
      const boy = Math.hypot(r.width, r.height) * 2.2;
      const d = document.createElement("span");
      d.className = "cam-dalga";
      d.setAttribute("aria-hidden", "true");
      d.style.width = d.style.height = `${boy}px`;
      d.style.left = `${e.clientX - r.left - boy / 2}px`;
      d.style.top = `${e.clientY - r.top - boy / 2}px`;
      d.addEventListener("animationend", () => d.remove());
      el.appendChild(d);
    };
    document.addEventListener("pointerdown", bas, { passive: true });
    return () => document.removeEventListener("pointerdown", bas);
  }, []);
  return null;
}

type Ortak = { children: ReactNode; className?: string };
type DugmeOz = Ortak & { onClick: () => void; href?: undefined };
type BaglantiOz = Ortak & {
  href: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
};

export default function CamDugme(oz: DugmeOz | BaglantiOz) {
  const sinif = `cam cam-buyuk ${oz.className ?? ""}`;
  if (oz.href !== undefined) {
    return (
      <a href={oz.href} onClick={oz.onClick} className={sinif}>
        {oz.children}
      </a>
    );
  }
  return (
    <button type="button" onClick={oz.onClick} className={sinif}>
      {oz.children}
    </button>
  );
}
