"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PlusIcon } from "@phosphor-icons/react";

/*
 * Yüklenen her dosya için bir grafik kartı, karosel düzeninde. Hareket ve
 * düzen kullanıcının verdiği Figma "Simple Image Carousel" örneğinden
 * (Carousel, node 1:297): ortadaki kart tam boy, önceki ve sonraki kart
 * küçülmüş ve karartılmış olarak iki yandan taşar. Taşan karta tıklayınca
 * hepsi aynı anda kayar (Smart Animate, 0,3 sn, ease-out). Ayrı tuş yok
 * (kullanıcı kararı); en sonda "Excel ekle" kartı durur. Altta noktalar.
 * Veri tıklandığı an değişir, alttaki bilgiler kayma ile birlikte yenilenir.
 * 3B yok. "Animasyonları azalt" açık olsa da oynar (kullanıcı isteği).
 */

const OLCEK = 0.86;
const SURE = 0.3;
const CIKIS = [0, 0, 0.58, 1] as const; // ease-out

export default function KartYigini({
  adet,
  sira,
  onSec,
  onEkle,
  basliklar,
  kart,
}: {
  adet: number;
  /** Ortadaki kartın sırası */
  sira: number;
  onSec: (i: number) => void;
  onEkle: () => void;
  basliklar: string[];
  /** i. kartın içeriği; aktif değilse yanda duran kopyası çizilir. */
  kart: (i: number, aktif: boolean) => React.ReactNode;
}) {
  const kapRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = kapRef.current;
    if (!el) return;
    const g = new ResizeObserver((e) => setW(e[0].contentRect.width));
    g.observe(el);
    return () => g.disconnect();
  }, []);

  const pay = w >= 560 ? 32 : 14;
  const yan = (w * (1 - OLCEK)) / 2 + pay;
  // Kartın ortadan uzaklığına göre yeri: 0 ortada, 1 yanda, 2 ve ötesi görünmez
  const yer = (o: number) => {
    const a = Math.abs(o);
    const y = Math.sign(o);
    if (a === 0) return { x: 0, scale: 1, opacity: 1 };
    if (a === 1) return { x: y * yan, scale: OLCEK, opacity: 1 };
    return { x: y * (yan + pay * 3), scale: 0.74, opacity: 0 };
  };

  // Ortadaki, önceki, sonraki ve en sonda "Excel ekle" kartı
  const gorunen = [sira - 1, sira, sira + 1].filter((i) => i >= 0 && i <= adet);

  return (
    <div className="px-[18px] sm:px-9">
      <div ref={kapRef} className="relative">
        <AnimatePresence initial={false}>
          {gorunen.map((i) => {
            const o = i - sira;
            const aktif = o === 0;
            const ekle = i === adet;
            return (
              <motion.div
                key={i}
                initial={{ ...yer(o * 2), zIndex: 1 }}
                animate={{ ...yer(o), zIndex: aktif ? 10 : 5 }}
                exit={{ ...yer(o * 2), zIndex: 1 }}
                transition={{
                  duration: SURE,
                  ease: CIKIS,
                  zIndex: { duration: 0 },
                }}
                onClick={
                  aktif ? undefined : () => (ekle ? onEkle() : onSec(i))
                }
                title={
                  aktif
                    ? undefined
                    : ekle
                      ? "Başka bir Excel ekle"
                      : `Bu grafiğe geç: ${basliklar[i]}`
                }
                className={`will-change-transform ${
                  aktif
                    ? "relative"
                    : "absolute inset-0 cursor-pointer overflow-hidden rounded-[12px] ring-1 ring-white/10 transition-shadow hover:ring-white/35"
                }`}
              >
                {ekle ? (
                  <EkleKarti />
                ) : (
                  <div
                    className={aktif ? "" : "pointer-events-none select-none"}
                    aria-hidden={!aktif}
                  >
                    {kart(i, aktif)}
                  </div>
                )}
                {/* Yandaki kartı karartan perde */}
                <motion.div
                  className="pointer-events-none absolute inset-0 rounded-[12px] bg-[#0c0c14]"
                  initial={false}
                  animate={{ opacity: aktif || ekle ? 0 : 0.55 }}
                  transition={{ duration: SURE, ease: CIKIS }}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Hangi kartta olunduğunu gösteren noktalar ve dosya ekleme */}
      <div
        data-rapor-gizle
        className="mt-3 flex h-7 items-center justify-center gap-1"
      >
        {adet > 1 &&
          Array.from({ length: adet }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onSec(i)}
              aria-label={`${i + 1}. dosya: ${basliklar[i]}`}
              aria-current={i === sira}
              title={basliklar[i]}
              className="flex h-6 w-6 items-center justify-center"
            >
              <motion.span
                className="block rounded-full"
                initial={false}
                animate={{
                  width: i === sira ? 12 : 8,
                  height: i === sira ? 12 : 8,
                  backgroundColor:
                    i === sira ? "#6b8ff0" : "rgba(160,170,220,0.32)",
                }}
                transition={{ duration: SURE, ease: CIKIS }}
              />
            </button>
          ))}
        <button
          type="button"
          onClick={onEkle}
          className="ml-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] text-metin-2 transition-colors hover:bg-dolgu hover:text-metin"
        >
          <PlusIcon size={12} weight="bold" aria-hidden />
          Excel ekle
        </button>
      </div>
    </div>
  );
}

/** Karoselin sonunda duran, yeni dosya eklemeye çağıran kart. */
function EkleKarti() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 rounded-[12px] border-2 border-dashed border-ayrac bg-yuzey p-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-vurgu-zemin text-vurgu">
        <PlusIcon size={22} weight="bold" aria-hidden />
      </span>
      <p className="text-[17px] font-semibold">Başka bir Excel ekle</p>
      <p className="max-w-xs text-[14px] text-metin-2">
        Her dosya ayrı bir kart olur. Dosyalar arasındaki bağlar aşağıda
        gösterilir.
      </p>
    </div>
  );
}
