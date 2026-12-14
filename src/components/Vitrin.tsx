"use client";

import { useRef } from "react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from "motion/react";
import { CaretDownIcon } from "@phosphor-icons/react";
import { useYumusakGecis } from "./Perde";
import SiviMetal from "./SiviMetal";
import { EGRI } from "./Hareket";

/*
 * Ana sayfanın en üstündeki tam ekran vitrin: sıvı metal zemin, üstünde
 * soluk bir saçılım grafiği ve kendini çizen eğilim çizgisi.
 * Veri yüklenince vitrin kısa bir banda iner.
 */

// Sabit (her açılışta aynı) örnek noktalar: azalan getirili bir ilişki
const NOKTALAR = Array.from({ length: 46 }, (_, i) => {
  const x = 4 + ((i * 37) % 92);
  const s = Math.sin(i * 12.9898) * 43758.5453;
  const sapma = (s - Math.floor(s) - 0.5) * 16;
  const y = 88 - 26 * Math.log(1 + x / 9) + sapma;
  return [x, Math.max(6, Math.min(94, y))] as const;
});
const EGRI_YOLU = Array.from({ length: 49 }, (_, i) => {
  const x = 2 + i * 2;
  return `${i ? "L" : "M"}${(x * 1.6).toFixed(2)} ${((88 - 26 * Math.log(1 + x / 9)) * 0.9).toFixed(2)}`;
}).join(" ");

function Grafik({ az }: { az: boolean }) {
  return (
    <svg
      viewBox="0 0 160 90"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_55%_48%_at_50%_42%,transparent_35%,black_85%)]"
    >
      {[20, 40, 60, 80].map((y) => (
        <line
          key={y}
          x1="0"
          x2="160"
          y1={y * 0.9}
          y2={y * 0.9}
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {NOKTALAR.map(([x, y], i) => (
        <motion.circle
          key={i}
          cx={x * 1.6}
          cy={y * 0.9}
          r="0.38"
          fill="rgba(255,255,255,0.5)"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          initial={az ? false : { opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: EGRI, delay: 0.6 + i * 0.025 }}
        />
      ))}
      <motion.path
        d={EGRI_YOLU}
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        initial={az ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2.2, ease: EGRI, delay: 1.2 }}
      />
    </svg>
  );
}

export default function Vitrin({
  kompakt,
  kaynak,
  onDosya,
  onOrnek,
  onYeni,
}: {
  kompakt: boolean;
  kaynak?: string;
  onDosya: () => void;
  onOrnek: () => void;
  onYeni: () => void;
}) {
  // Vitrin hareketleri, bilgisayarda "animasyonları azalt" ayarı açık olsa da
  // oynar (kullanıcı isteği: masaüstünde de mobildeki gibi hareket etsin).
  const az = false;
  const git = useYumusakGecis();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  // Aşağı kaydırdıkça yazı yavaşça yukarı kayıp solar
  const y = useTransform(scrollYProgress, [0, 1], [0, az ? 0 : -120]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, az ? 1 : 0]);

  const giris = (sira: number) => ({
    initial: az ? false : { opacity: 0, y: 28 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 1, ease: EGRI, delay: 0.15 + sira * 0.12 },
  });

  return (
    <section
      id="vitrin"
      ref={ref}
      className={`relative isolate overflow-hidden bg-[#1c1c28] text-white transition-[height] duration-[1000ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        kompakt ? "h-[300px]" : "h-[100svh] max-h-[1080px] min-h-[600px]"
      }`}
    >
      <SiviMetal />
      {/* Üst çubuk ve yazı okunsun diye hafif karartma */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(28,28,40,0.55)_0%,rgba(28,28,40,0)_30%,rgba(28,28,40,0)_70%,rgba(28,28,40,0.6)_100%)]" />
      {!kompakt && <Grafik az={az} />}
      {/* Alt kenar sayfa zeminine yumuşakça erisin, sert çizgi kalmasın */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(to_bottom,transparent,color-mix(in_srgb,var(--zemin)_55%,transparent)_60%,var(--zemin))] transition-[height] duration-[1000ms] ${
          kompakt ? "h-16" : "h-48"
        }`}
      />

      <motion.div
        style={{ y, opacity }}
        className={`relative z-10 mx-auto flex h-full max-w-6xl flex-col items-center px-4 text-center sm:px-6 ${
          kompakt ? "justify-end pb-10" : "pt-[18svh]"
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {kompakt ? (
            <motion.div
              key="kompakt"
              initial={az ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: EGRI, delay: 0.25 }}
              className="flex flex-col items-center"
            >
              <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-white/60">
                Analiz
              </p>
              <h1 className="mt-2 text-[30px] font-medium leading-tight tracking-[-0.01em] sm:text-[40px]">
                {kaynak ?? "Verileriniz"}
              </h1>
              <button
                onClick={onYeni}
                className="mt-4 rounded-[4px] bg-white/12 px-6 py-2 text-[14px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/22"
              >
                Yeni veri yükle
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="tam"
              exit={{ opacity: 0, y: -12, transition: { duration: 0.3 } }}
              className="flex flex-col items-center"
            >
              <motion.p
                {...giris(0)}
                className="text-[13px] font-medium uppercase tracking-[0.18em] text-white/65"
              >
                Personel verimlilik ve büyüme analizi
              </motion.p>
              <motion.h1
                {...giris(1)}
                className="mt-4 max-w-4xl text-[40px] font-medium leading-[1.05] tracking-[-0.02em] sm:text-[64px] 2xl:text-[76px]"
              >
                Tablonuz size ne anlatıyor?
              </motion.h1>
              <motion.p
                {...giris(2)}
                className="mt-5 max-w-xl text-[17px] leading-snug text-white/80 sm:text-[19px]"
              >
                Excel&apos;inizi yükleyin. Bir kişi daha almanın satışa ne
                katacağını, en verimli şubeyi ve geride kalanı hemen görün.
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>

        {!kompakt && (
          <motion.div
            {...giris(3)}
            className="mt-auto mb-[12svh] flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:gap-5"
          >
            <button
              onClick={onDosya}
              className="w-full rounded-[4px] bg-[#3e6ae1] px-6 py-3 text-[15px] font-medium text-white transition-colors hover:bg-[#3457b1] sm:w-[264px]"
            >
              Dosya yükle
            </button>
            <button
              onClick={onOrnek}
              className="w-full rounded-[4px] bg-white/90 px-6 py-3 text-[15px] font-medium text-[#171a20] transition-colors hover:bg-white sm:w-[264px]"
            >
              Örnek veriyle dene
            </button>
            <a
              href="/test"
              onClick={(e) => {
                e.preventDefault();
                git("/test");
              }}
              className="w-full rounded-[4px] border border-white/60 bg-white/[0.06] px-6 py-3 text-center text-[15px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/15 sm:w-[264px]"
            >
              İşinde ne kadar iyisin?
            </a>
          </motion.div>
        )}
      </motion.div>

      {!kompakt && (
        <motion.button
          onClick={onDosya}
          aria-label="Aşağı kaydır"
          initial={az ? false : { opacity: 0 }}
          animate={az ? { opacity: 1 } : { opacity: 1, y: [0, 6, 0] }}
          transition={
            az
              ? undefined
              : {
                  opacity: { delay: 1.4, duration: 0.8 },
                  y: { delay: 1.4, duration: 2.2, repeat: Infinity, ease: "easeInOut" },
                }
          }
          className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-white/70 hover:text-white"
        >
          <CaretDownIcon size={26} />
        </motion.button>
      )}
    </section>
  );
}
