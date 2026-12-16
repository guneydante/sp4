"use client";

import { useId } from "react";

/*
 * Cam ikonlar. Figma Community "Glassmorphism Glass Icon set" tarzında:
 * arkada canlı renk geçişli bir şekil, önünde onu buzlu gösteren yarı saydam cam
 * ve camın üstünde beyaz bir işaret. Setin kendisi kopyalanmadı; aynı tarz
 * SVG ile çizildi, böylece her boyutta keskin kalır ve ek dosya istemez.
 *
 * Buzlanma: arka şeklin bulanık bir kopyası camın şekliyle kırpılıp camın
 * altına konur. CSS backdrop-filter kullanılmadığı için cihazı yormaz.
 */

export type CamIkonTuru =
  | "yildiz"
  | "getiri"
  | "konum"
  | "dikkat"
  | "sira"
  | "esik"
  | "soru"
  | "dogru"
  | "yanlis"
  | "dosya";

type Tanim = {
  renk: [string, string];
  /** Arka, renkli şekil (dolgu verilmez; bileşen verir). */
  arka: React.ReactNode;
  /** Ön, cam şekil (dolgu verilmez; bileşen verir). */
  on: React.ReactNode;
  /** Camın üstündeki beyaz işaret. */
  isaret: React.ReactNode;
};

const cizgi = {
  fill: "none",
  stroke: "#fff",
  strokeWidth: 3,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const TANIMLAR: Record<CamIkonTuru, Tanim> = {
  // Setteki madalya: turuncu kurdele, cam daire, beyaz yıldız.
  yildiz: {
    renk: ["#ffd84a", "#ff9500"],
    arka: <path d="M14 22 H34 V45 L24 38.5 L14 45 Z" />,
    on: <circle cx="24" cy="19" r="14" />,
    isaret: (
      <path
        fill="#fff"
        d="M24 11.2 L26.3 16 L31.4 16.6 L27.6 20.1 L28.6 25.2 L24 22.6 L19.4 25.2 L20.4 20.1 L16.6 16.6 L21.7 16 Z"
      />
    ),
  },
  getiri: {
    renk: ["#6ff08a", "#1fbf4a"],
    arka: <rect x="17" y="4" width="27" height="27" rx="7" />,
    on: <rect x="4" y="15" width="30" height="29" rx="8" />,
    isaret: (
      <g {...cizgi}>
        <path d="M10.5 36 L16.5 29.5 L20.5 33 L27.5 24.5" />
        <path d="M22.5 24 H27.8 V29.3" />
      </g>
    ),
  },
  konum: {
    renk: ["#76b4ff", "#2f63ff"],
    arka: (
      <path d="M28 3 C35.7 3 42 9 42 16.6 C42 26.4 28 40 28 40 C28 40 14 26.4 14 16.6 C14 9 20.3 3 28 3 Z" />
    ),
    on: <circle cx="18" cy="31" r="13" />,
    isaret: <circle cx="18" cy="31" r="4.2" fill="#fff" />,
  },
  dikkat: {
    renk: ["#ff8a7a", "#ff2d55"],
    arka: (
      <path d="M21.4 5.6 C23.2 2.6 27.6 2.6 29.4 5.6 L45 32 C46.8 35 44.6 38.8 41.1 38.8 H9.7 C6.2 38.8 4 35 5.8 32 Z" />
    ),
    on: <circle cx="20" cy="30" r="14" />,
    isaret: (
      <g fill="#fff">
        <rect x="18.4" y="21.5" width="3.2" height="10.5" rx="1.6" />
        <circle cx="20" cy="36.6" r="2" />
      </g>
    ),
  },
  sira: {
    renk: ["#d07bff", "#7a3cff"],
    arka: (
      <g>
        <rect x="4" y="22" width="11" height="22" rx="3.5" />
        <rect x="18.5" y="8" width="11" height="36" rx="3.5" />
        <rect x="33" y="28" width="11" height="16" rx="3.5" />
      </g>
    ),
    on: <circle cx="31" cy="28" r="13" />,
    isaret: (
      <g {...cizgi}>
        <path d="M28.5 24 L31.8 21.8 V34.5" />
      </g>
    ),
  },
  esik: {
    renk: ["#ffc14a", "#ff7a00"],
    arka: <rect x="4" y="4" width="27" height="27" rx="7" />,
    on: <rect x="14" y="15" width="30" height="29" rx="8" />,
    isaret: (
      <g {...cizgi}>
        <path d="M20 23 L26.5 30 L30.5 26.5 L37.5 35" />
        <path d="M32.3 35.4 H37.6 V30.1" />
      </g>
    ),
  },
  soru: {
    renk: ["#8aa6ff", "#4a5cf5"],
    arka: <circle cx="31" cy="17" r="14" />,
    on: <circle cx="21" cy="27" r="17" />,
    isaret: (
      <g>
        <path
          {...cizgi}
          strokeWidth={3.4}
          d="M15.8 22.2 C15.8 18.9 18.2 16.6 21.2 16.6 C24.3 16.6 26.6 18.8 26.6 21.6 C26.6 25.8 21.2 25.6 21.2 29.6"
        />
        <circle cx="21.2" cy="35.4" r="2.2" fill="#fff" />
      </g>
    ),
  },
  // Setteki kalkan: yeşil kalkan, cam daire, beyaz onay.
  dogru: {
    renk: ["#6ff08a", "#1fbf4a"],
    arka: (
      <path d="M27 3 L43 8.5 V21 C43 32 36 40.5 27 45 C18 40.5 11 32 11 21 V8.5 Z" />
    ),
    on: <circle cx="17" cy="27" r="13" />,
    isaret: (
      <path {...cizgi} d="M11.6 27.4 L15.4 31 L22.6 23.4" />
    ),
  },
  yanlis: {
    renk: ["#ffc14a", "#ff6a00"],
    arka: (
      <path d="M27 3 L43 8.5 V21 C43 32 36 40.5 27 45 C18 40.5 11 32 11 21 V8.5 Z" />
    ),
    on: <circle cx="17" cy="27" r="13" />,
    isaret: (
      <g {...cizgi}>
        <path d="M12.8 22.8 L21.2 31.2" />
        <path d="M21.2 22.8 L12.8 31.2" />
      </g>
    ),
  },
  // Setteki belge: arkada mavi sayfa, önde cam sayfa.
  dosya: {
    renk: ["#76b4ff", "#2f63ff"],
    arka: <rect x="18" y="3" width="25" height="31" rx="6" />,
    on: <rect x="6" y="11" width="27" height="34" rx="6" />,
    isaret: (
      <g {...cizgi}>
        <path d="M19.5 37 V22" />
        <path d="M13.8 27.5 L19.5 21.8 L25.2 27.5" />
      </g>
    ),
  },
};

export default function CamIkon({
  tur,
  boyut = 28,
  className = "",
  etiket,
}: {
  tur: CamIkonTuru;
  boyut?: number;
  className?: string;
  /** Verilirse ekran okuyucu okur; verilmezse ikon süs sayılır. */
  etiket?: string;
}) {
  const ham = useId().replace(/:/g, "");
  const t = TANIMLAR[tur];
  const renk = `ci-r-${ham}`;
  const kirp = `ci-k-${ham}`;
  const bulanik = `ci-b-${ham}`;
  const isik = `ci-i-${ham}`;
  const golge = `ci-g-${ham}`;

  return (
    <svg
      width={boyut}
      height={boyut}
      viewBox="0 0 48 48"
      className={`shrink-0 overflow-visible ${className}`}
      role={etiket ? "img" : undefined}
      aria-label={etiket}
      aria-hidden={etiket ? undefined : true}
    >
      {etiket && <title>{etiket}</title>}
      <defs>
        <linearGradient id={renk} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.renk[0]} />
          <stop offset="1" stopColor={t.renk[1]} />
        </linearGradient>
        <linearGradient id={isik} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.62" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.36" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.26" />
        </linearGradient>
        <clipPath id={kirp}>{t.on}</clipPath>
        <filter id={bulanik} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={golge} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* Arka şeklin renkli ışıması */}
      <g
        fill={t.renk[1]}
        opacity={0.55}
        filter={`url(#${golge})`}
        transform="translate(0 2)"
      >
        {t.arka}
      </g>
      {/* Arka şekil */}
      <g fill={`url(#${renk})`}>{t.arka}</g>

      {/* Cam: arkadaki rengin bulanık hali, camın şekliyle kırpılmış */}
      <g clipPath={`url(#${kirp})`}>
        <g fill={`url(#${renk})`} filter={`url(#${bulanik})`}>
          {t.arka}
        </g>
      </g>
      <g fill={`url(#${isik})`}>{t.on}</g>
      <g
        fill="none"
        stroke="#fff"
        strokeOpacity={0.7}
        strokeWidth={0.9}
      >
        {t.on}
      </g>

      {/* Beyaz işaret */}
      <g style={{ filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,0.18))" }}>
        {t.isaret}
      </g>
    </svg>
  );
}
