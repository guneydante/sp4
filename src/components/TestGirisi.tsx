"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { EGRI } from "./Hareket";

const MotionLink = motion.create(Link);

/** Ana sayfadaki büyük test girişi. Üstüne gelince noktalar dağılır, "Sen" öne çıkar. */
const NOKTALAR = [
  [18, 70],
  [30, 58],
  [40, 66],
  [52, 46],
  [60, 54],
  [70, 38],
  [80, 44],
];

export default function TestGirisi() {
  const az = useReducedMotion();
  return (
    <MotionLink
      href="/test"
      initial={az ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={az ? undefined : "ust"}
      whileTap={az ? undefined : { scale: 0.99 }}
      transition={{ duration: 0.8, ease: EGRI }}
      variants={{ ust: { y: -4 } }}
      className="group relative mb-5 block overflow-hidden rounded-[24px] bg-[#0b2a63] px-6 py-6 text-white shadow-kart sm:mb-6 sm:px-9 sm:py-8"
    >
      <div className="relative z-10 max-w-[560px]">
        <div className="text-[30px] font-bold leading-tight tracking-[-0.02em] sm:text-[40px]">
          İşinde ne kadar iyisin?
        </div>
        <p className="mt-2 text-[16px] leading-snug text-white/85 sm:text-[18px]">
          17 kısa soru, 3 dakika. Çalışma profilini, güçlü yanlarını ve
          dünyadaki yerini gör.
        </p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-[16px] font-semibold text-[#0b2a63]">
          Teste başla
          <motion.span
            variants={{ ust: { x: 5 } }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="inline-flex"
          >
            <ArrowRightIcon size={18} weight="bold" />
          </motion.span>
        </span>
      </div>

      <svg
        viewBox="0 0 100 100"
        aria-hidden
        className="pointer-events-none absolute right-6 top-1/2 hidden h-[130%] -translate-y-1/2 sm:block"
      >
        {NOKTALAR.map(([x, y], i) => (
          <motion.circle
            key={i}
            cx={x}
            cy={y}
            r={2.6}
            fill="rgba(255,255,255,0.45)"
            variants={{
              ust: {
                cx: x + (i % 2 ? 3 : -3),
                cy: y + (i % 3 ? -4 : 3),
              },
            }}
            transition={{
              type: "spring",
              stiffness: 120,
              damping: 14,
              delay: i * 0.02,
            }}
          />
        ))}
        <motion.circle
          cx={78}
          cy={26}
          r={5}
          fill="#fff"
          variants={{ ust: { r: 7, cx: 82, cy: 20 } }}
          transition={{ type: "spring", stiffness: 200, damping: 14 }}
        />
        <motion.text
          x={70}
          y={20}
          textAnchor="end"
          fontSize={7}
          fontWeight={700}
          fill="#fff"
          variants={{ ust: { x: 73, y: 14 } }}
          transition={{ type: "spring", stiffness: 200, damping: 14 }}
        >
          Sen
        </motion.text>
      </svg>
    </MotionLink>
  );
}
