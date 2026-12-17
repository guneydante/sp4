"use client";

import { useImperativeHandle, useRef } from "react";
import { flushSync } from "react-dom";
import { motion, useAnimate } from "motion/react";

/*
 * Üst üste iki grafik kartı. Hareket, kullanıcının verdiği Figma örneğinden
 * ("Modern Card Animation", Frame 1): arkadaki kart hafif yana dönük ve
 * yarı saydam durur. Değiştirince öndeki kart aşağı kayarak solar, arkadaki
 * dönüp düzelerek ve netleşerek öne gelir (Figma'da 1 sn, ease-in-out).
 * Sonra eski kart arkaya, dönük yerine solarak yerleşir. Biz bunun üstüne
 * yeni kartın yüzeyinden çapraz bir ışık yansıması geçiriyoruz.
 * 3B yok; yalnızca düzlemde dönme, kayma ve saydamlık.
 * "Animasyonları azalt" açık olsa da oynar (kullanıcı isteği).
 */

const ARKA = { y: -18, rotate: -2, scale: 0.97, opacity: 0.55 } as const;
const SURE = 0.9;
const KAYMA = 120;

export type YiginKontrol = { degistir: () => void };

export default function KartYigini({
  on,
  arka,
  onDegistir,
  kontrolRef,
}: {
  on: React.ReactNode;
  /** Arkadaki kartın içeriği; yoksa yığın kurulmaz. */
  arka: React.ReactNode | null;
  /** Asıl veri değişimi (öndeki ile arkadaki yer değiştirir). */
  onDegistir: () => void;
  kontrolRef?: React.Ref<YiginKontrol>;
}) {
  const [kapsam, animate] = useAnimate<HTMLDivElement>();
  const mesgul = useRef(false);

  async function degistir() {
    if (mesgul.current || !arka) return;
    mesgul.current = true;
    const k = kapsam.current;
    const bul = (s: string) => k.querySelector<HTMLElement>(`[${s}]`)!;
    const onK = bul("data-yigin-on");
    const arkaK = bul("data-yigin-arka");
    const isikArka = bul("data-yigin-isik-arka");
    const isikOn = bul("data-yigin-isik-on");
    try {
      // 1) Öndeki kart aşağı kayıp solar; arkadaki dönüp düzelerek öne gelir.
      animate(
        isikArka,
        { x: ["-130%", "130%"], opacity: [0, 1, 0] },
        { duration: SURE, ease: "easeInOut" },
      );
      await Promise.all([
        animate(
          onK,
          { y: KAYMA, opacity: 0 },
          { duration: SURE, ease: "easeInOut" },
        ),
        animate(
          arkaK,
          { y: 0, rotate: 0, scale: 1, opacity: 1 },
          { duration: SURE, ease: "easeInOut" },
        ),
      ]);

      // 2) Veri yer değiştirir: öndeki kart yeni grafiği taşıyarak arkadakinin
      //    tam üstüne oturur, arkadaki eski grafiğe döner ve gizlenir.
      flushSync(onDegistir);
      await Promise.all([
        animate(onK, { y: 0, opacity: 1 }, { duration: 0 }),
        animate(arkaK, { ...ARKA, opacity: 0 }, { duration: 0 }),
      ]);

      // 3) Yeni kartın üstünden ışık geçer, eski kart arkada belirir.
      animate(
        isikOn,
        { x: ["-130%", "130%"], opacity: [0, 0.9, 0] },
        { duration: 1, ease: "easeInOut" },
      );
      await animate(
        arkaK,
        { opacity: ARKA.opacity },
        { duration: 0.8, ease: "easeInOut", delay: 0.15 },
      );
    } finally {
      mesgul.current = false;
    }
  }

  useImperativeHandle(kontrolRef, () => ({ degistir }));

  if (!arka) return <>{on}</>;

  return (
    <div ref={kapsam} className="relative">
      {/* Arkadaki kart */}
      <motion.div
        data-yigin-arka
        initial={false}
        style={ARKA}
        onClick={degistir}
        title="Bu grafiği öne getir"
        className="absolute inset-0 cursor-pointer overflow-hidden rounded-[12px] bg-yuzey shadow-kart ring-1 ring-white/10 transition-[filter] hover:brightness-125"
        aria-hidden
      >
        <div className="pointer-events-none select-none">{arka}</div>
        <Isik veri="data-yigin-isik-arka" />
      </motion.div>

      {/* Öndeki kart */}
      <motion.div data-yigin-on initial={false} className="relative z-10">
        {on}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[12px]">
          <Isik veri="data-yigin-isik-on" />
        </div>
      </motion.div>
    </div>
  );
}

/** Kartın üstünden çapraz geçen ışık yansıması. */
function Isik({ veri }: { veri: string }) {
  return (
    <div
      {...{ [veri]: "" }}
      className="pointer-events-none absolute -inset-y-10 left-0 w-full opacity-0"
      style={{
        transform: "translateX(-130%)",
        background:
          "linear-gradient(105deg, transparent 20%, rgba(170,190,255,0.06) 38%, rgba(235,240,255,0.2) 48%, rgba(255,255,255,0.3) 50%, rgba(235,240,255,0.2) 52%, rgba(170,190,255,0.06) 62%, transparent 80%)",
        mixBlendMode: "screen",
      }}
    />
  );
}
