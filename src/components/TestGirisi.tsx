"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { EGRI } from "./Hareket";
import SiviMetal, { METAL_GECE } from "./SiviMetal";
import { useYumusakGecis } from "./Perde";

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
  const git = useYumusakGecis();
  return (
    <MotionLink
      href="/test"
      onClick={(e: React.MouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        git("/test");
      }}
      initial={az ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={az ? undefined : "ust"}
      whileTap={az ? undefined : { scale: 0.99 }}
      transition={{ duration: 0.8, ease: EGRI }}
      variants={{ ust: { y: -4 } }}
      className="group relative isolate block overflow-hidden rounded-[12px] bg-[#10131f] px-6 py-8 text-white sm:px-12 sm:py-14"
    >
      <SiviMetal renkler={METAL_GECE} olcek={0.7} tohum={512} />
      <div className="relative z-10 max-w-[600px]">
        <p className="mb-3 text-[13px] font-medium uppercase tracking-[0.16em] text-white/60">
          Çalışan karnesi
        </p>
        <div className="text-[32px] font-medium leading-tight tracking-[-0.02em] sm:text-[48px]">
          İşinde ne kadar iyisin?
        </div>
        <p className="mt-2 text-[16px] leading-snug text-white/85 sm:text-[18px]">
          Durumlar, iş becerileri ve bugüne kadar yaptığın işlerle karneni çıkar.
          Güçlü yanlarını ve dünyadaki yerini gör.
        </p>
        <span className="mt-7 inline-flex items-center gap-2 rounded-[4px] bg-white px-6 py-3 text-[15px] font-medium text-[#171a20]">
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
