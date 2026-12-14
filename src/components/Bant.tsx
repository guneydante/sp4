"use client";

import { motion } from "motion/react";
import { EGRI } from "./Hareket";
import SiviMetal from "./SiviMetal";

/** Alt sayfaların üstündeki sıvı metal bant: başlık ve kısa açıklama. */
export default function Bant({
  ust,
  baslik,
  aciklama,
}: {
  ust?: string;
  baslik: string;
  aciklama: string;
}) {
  // Giriş hareketi "hareketi azalt" açıkken de oynar (kullanıcı isteği)
  const az = false;
  const giris = (sira: number) => ({
    initial: az ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, ease: EGRI, delay: 0.2 + sira * 0.12 },
  });
  return (
    <section
      id="vitrin"
      className="relative isolate overflow-hidden bg-[#1c1c28] text-white"
    >
      <SiviMetal />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(28,28,40,0.5),rgba(28,28,40,0)_40%,rgba(28,28,40,0.35))]" />
      {/* Bandın alt kenarı sayfa zeminine yumuşakça karışır */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(to_bottom,transparent,color-mix(in_srgb,var(--zemin)_55%,transparent)_60%,var(--zemin))] sm:h-36" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-28 text-center sm:px-6 sm:pb-32 sm:pt-36">
        {ust && (
          <motion.p {...giris(0)} className="text-[13px] font-medium uppercase tracking-[0.16em] text-white/60">
            {ust}
          </motion.p>
        )}
        <motion.h1 {...giris(1)} className="mt-3 text-[34px] font-medium leading-tight tracking-[-0.02em] sm:text-[52px]">
          {baslik}
        </motion.h1>
        <motion.p {...giris(2)} className="mx-auto mt-3 max-w-xl text-[17px] leading-snug text-white/80">
          {aciklama}
        </motion.p>
      </div>
    </section>
  );
}
