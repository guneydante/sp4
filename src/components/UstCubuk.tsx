"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import SP4Logo from "./SP4Logo";
import KvkkMetni from "./KvkkMetni";
import TemaDugmesi from "./TemaDugmesi";

/* Koyu vitrinin üstündeyken çubuk saydamdır ve yazılar beyazdır. */
const BEYAZ_YAZI = {
  "--metin": "#ffffff",
  "--metin-2": "rgba(255,255,255,0.82)",
  "--ayrac": "rgba(255,255,255,0.28)",
  "--yuzey": "rgba(255,255,255,0.08)",
  "--dolgu": "rgba(255,255,255,0.22)",
  "--dolgu-2": "rgba(255,255,255,0.14)",
  "--vurgu": "#ffffff",
  "--vurgu-zemin": "rgba(255,255,255,0.14)",
} as React.CSSProperties;

// Kullanıcı isteğiyle (2026-12-14) ortadaki "Analiz" bağlantısı kaldırıldı;
// yapı yeni bağlantılar için duruyor.
const BAGLANTILAR: { href: string; ad: string }[] = [];

/**
 * Sabit üst çubuk. Ortada bağlantılar; üstüne gelince arkadaki yumuşak kutu
 * bir bağlantıdan diğerine kayar. Sayfa vitrinin altına inince çubuk
 * buzlu zemine geçer.
 */
export default function UstCubuk({
  vitrinUstunde = false,
  onLogo,
  sag,
}: {
  vitrinUstunde?: boolean;
  onLogo?: () => void;
  sag?: React.ReactNode;
}) {
  const [asagida, setAsagida] = useState(false);
  const [uzerinde, setUzerinde] = useState<string | null>(null);
  const azalt = useReducedMotion();

  useEffect(() => {
    if (!vitrinUstunde) return;
    const vitrin = document.getElementById("vitrin");
    const bak = () => {
      const alt = vitrin ? vitrin.getBoundingClientRect().bottom : 0;
      setAsagida(alt < 64);
    };
    bak();
    window.addEventListener("scroll", bak, { passive: true });
    window.addEventListener("resize", bak);
    return () => {
      window.removeEventListener("scroll", bak);
      window.removeEventListener("resize", bak);
    };
  }, [vitrinUstunde]);

  const saydam = vitrinUstunde && !asagida;

  const logo = <SP4Logo yukseklik={26} />;

  return (
    <nav
      style={saydam ? BEYAZ_YAZI : undefined}
      className={`fixed inset-x-0 top-0 z-30 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        saydam
          ? "border-b border-transparent bg-transparent"
          : "border-b border-ayrac/60 bg-[var(--yuzey-ust)] backdrop-blur-xl backdrop-saturate-150"
      }`}
    >
      <div className="mx-auto grid h-14 max-w-6xl grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:px-6 2xl:max-w-[1840px] 2xl:px-10">
        {onLogo ? (
          <button onClick={onLogo} aria-label="Başa dön" className="flex items-center">
            {logo}
          </button>
        ) : (
          <Link href="/" aria-label="Ana sayfa" className="flex items-center">
            {logo}
          </Link>
        )}

        <div
          className="hidden justify-center md:flex"
          onMouseLeave={() => setUzerinde(null)}
        >
          {BAGLANTILAR.map((b) => (
            <Link
              key={b.href}
              href={b.href}
              onMouseEnter={() => setUzerinde(b.href)}
              onFocus={() => setUzerinde(b.href)}
              className="relative px-3.5 py-1.5 text-[14px] font-medium text-metin"
            >
              {uzerinde === b.href && (
                <motion.span
                  layoutId="ust-baglanti"
                  className="absolute inset-0 rounded-[4px] bg-dolgu"
                  transition={
                    azalt
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 380, damping: 32 }
                  }
                />
              )}
              <span className="relative">{b.ad}</span>
            </Link>
          ))}
        </div>

        <div className="col-start-3 flex items-center gap-1 sm:gap-2">
          {sag}
          <KvkkMetni />
          <TemaDugmesi />
        </div>
      </div>
    </nav>
  );
}
