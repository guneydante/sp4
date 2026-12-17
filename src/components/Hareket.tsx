"use client";

import { createContext, useContext, useId, useRef } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";

/*
 * Regards. sitesindeki hareket dili: aynı yumuşak eğri (0.16, 1, 0.3, 1),
 * 0.9 sn süre, öğeler arasında yaklaşık 90 ms gecikme.
 * Hareket azaltma tercihi açıksa her şey yerinde, hareketsiz gösterilir.
 */
export const EGRI = [0.16, 1, 0.3, 1] as const;

/**
 * Grafik kartları yer değiştirdikten sonra yeniden kurulan bölümler
 * aşağıdan süzülerek tekrar gelmesin; içerik yerinde değişsin.
 */
export const GirisSessiz = createContext(false);

/** Ekrana girerken aşağıdan süzülerek belirir. */
export function Belir({
  children,
  sira = 0,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  sira?: number;
  className?: string;
  as?: "div" | "section";
}) {
  // Bilgisayarda "animasyonları azalt" açık olsa da bölümler süzülerek gelsin (kullanıcı isteği)
  const azalt = useContext(GirisSessiz);
  const Bilesen = as === "section" ? motion.section : motion.div;
  return (
    <Bilesen
      className={className}
      initial={azalt ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.9, ease: EGRI, delay: sira * 0.09 }}
    >
      {children}
    </Bilesen>
  );
}

function Kelime({
  kelime,
  i,
  n,
  ilerleme,
}: {
  kelime: string;
  i: number;
  n: number;
  ilerleme: MotionValue<number>;
}) {
  const bas = i / n;
  const opacity = useTransform(ilerleme, [bas, bas + 1 / n], [0.18, 1]);
  return (
    <motion.span style={{ opacity }} className="inline-block">
      {kelime}
    </motion.span>
  );
}

function Kinetik({ metin }: { metin: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 85%", "end 45%"],
  });
  const kelimeler = metin.split(/\s+/).filter(Boolean);
  return (
    <span ref={ref}>
      {kelimeler.map((k, i) => (
        <span key={i}>
          <Kelime
            kelime={k}
            i={i}
            n={kelimeler.length}
            ilerleme={scrollYProgress}
          />
          {i < kelimeler.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

/** Kaydırdıkça kelimeleri sırayla koyulaştırır (Regards. ana sayfasındaki cümle). */
export function AkisYazi({ children }: { children: string }) {
  const azalt = useReducedMotion();
  if (azalt) return <>{children}</>;
  return <Kinetik metin={children} />;
}

/** Apple tarzı bölmeli seçici; seçili zemin seçenekler arasında kayar. */
export function SegmentliKontrol<T extends string>({
  secenekler,
  deger,
  onChange,
}: {
  secenekler: { id: T; ad: string }[];
  deger: T;
  onChange: (v: T) => void;
}) {
  const kimlik = useId();
  const azalt = useReducedMotion();
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div
        className="inline-flex rounded-[6px] bg-dolgu p-[3px]"
        role="tablist"
      >
        {secenekler.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={deger === s.id}
            onClick={() => onChange(s.id)}
            className={`relative whitespace-nowrap rounded-[4px] px-3.5 py-1.5 text-[13px] font-medium transition-opacity sm:px-5 ${
              deger === s.id ? "text-metin" : "text-metin hover:opacity-70"
            }`}
          >
            {deger === s.id && (
              <motion.span
                layoutId={`secili-${kimlik}`}
                className="absolute inset-0 rounded-[4px] bg-secili shadow-secili"
                transition={
                  azalt
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 420, damping: 34 }
                }
              />
            )}
            <span className="relative">{s.ad}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Sekme değişince eski içerik solup çıkar, yenisi hafifçe yükselerek gelir. */
export function SekmeGecisi({
  anahtar,
  children,
}: {
  anahtar: string;
  children: React.ReactNode;
}) {
  const azalt = useReducedMotion();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={anahtar}
        initial={azalt ? { opacity: 0 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={azalt ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, y: -6, transition: { duration: 0.12 } }}
        transition={{ duration: azalt ? 0.15 : 0.35, ease: EGRI }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
