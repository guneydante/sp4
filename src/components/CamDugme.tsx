"use client";

import type { PointerEvent, ReactNode } from "react";

/*
 * Vitrindeki sıvı cam düğme. Figma "Liquid Glass Button (Community)" dosyasındaki
 * koyu düğmenin katmanları 282 px yükseklikten bizim boyumuza (yaklaşık 0,17)
 * ölçeklendi: arkayı bulanıklaştıran cam, kenara doğru artan bulanıklık
 * (mercek halkaları), sol üstte hafif parlama ve içe gölgeler (cam.* globals.css).
 * Basınca bir tık içeri iner, basılan yerden camın üstüne yumuşak bir ışık
 * dalgası yayılır. "Animasyonları azalt" açık olsa da çalışır (kullanıcı isteği).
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
  d.className = "cam-dalga";
  d.style.width = d.style.height = `${boy}px`;
  d.style.left = `${e.clientX - r.left - boy / 2}px`;
  d.style.top = `${e.clientY - r.top - boy / 2}px`;
  d.addEventListener("animationend", () => d.remove());
  el.querySelector(".cam-dalgalar")?.appendChild(d);
}

function Ic({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden className="cam-mercek">
        <span />
        <span />
        <span />
        <span />
      </span>
      <span aria-hidden className="cam-dalgalar" />
      <span className="relative z-10">{children}</span>
      <span aria-hidden className="cam-golge" />
    </>
  );
}

export default function CamDugme(oz: DugmeOz | BaglantiOz) {
  const sinif = `cam ${oz.className ?? ""}`;
  if (oz.href !== undefined) {
    return (
      <a
        href={oz.href}
        onClick={oz.onClick}
        onPointerDown={dalga}
        className={sinif}
      >
        <Ic>{oz.children}</Ic>
      </a>
    );
  }
  return (
    <button
      type="button"
      onClick={oz.onClick}
      onPointerDown={dalga}
      className={sinif}
    >
      <Ic>{oz.children}</Ic>
    </button>
  );
}
