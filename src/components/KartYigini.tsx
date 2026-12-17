"use client";

import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { motion, useAnimate } from "motion/react";

/*
 * İki grafik kartı, karosel düzeninde. Hareket ve gezinme, kullanıcının
 * verdiği Figma "Simple Image Carousel" örneğinden (Carousel, node 1:297):
 * ortadaki kart tam boy, diğeri yanda küçülmüş olarak arkasından görünür.
 * Değişimde ikisi aynı anda kayar (Smart Animate, 0,3 sn, ease-out):
 * yandaki büyüyerek ortaya gelir, ortadaki küçülerek öbür yana çekilir.
 * Ayrı tuş yok (kullanıcı kararı): yandan taşan karta tıklayınca kayar,
 * altta hangi grafikte olunduğunu gösteren iki nokta var. 3B yok.
 * "Animasyonları azalt" açık olsa da oynar (kullanıcı isteği).
 */

const OLCEK = 0.86;
const SURE = 0.3;
const CIKIS = [0, 0, 0.58, 1] as const; // ease-out

export default function KartYigini({
  on,
  arka,
  arkaBaslik,
  onBaslik,
  sira,
  onDegistir,
}: {
  on: React.ReactNode;
  /** Diğer kartın içeriği; yoksa karosel kurulmaz. */
  arka: React.ReactNode | null;
  arkaBaslik: string;
  onBaslik: string;
  /** Öndeki kartın sırası (0 ya da 1). Diğeri 0'da sağda, 1'de solda durur. */
  sira: number;
  /** Asıl veri değişimi (öndeki ile diğeri yer değiştirir). */
  onDegistir: () => void;
}) {
  const [kapsam, animate] = useAnimate<HTMLDivElement>();
  const mesgul = useRef(false);
  const genislik = useRef(0);
  const yon = sira === 0 ? 1 : -1; // diğer kart hangi yanda
  const arkaVar = !!arka;

  useEffect(() => {
    const k = kapsam.current;
    if (!k || !arkaVar) return;
    const yerlestir = () => {
      const onK = k.querySelector<HTMLElement>("[data-yigin-on]");
      const arkaK = k.querySelector<HTMLElement>("[data-yigin-arka]");
      if (!onK || !arkaK || mesgul.current) return;
      genislik.current = onK.offsetWidth;
      animate(
        arkaK,
        { x: yanX(genislik.current, yon), scale: OLCEK },
        { duration: 0 },
      );
    };
    yerlestir();
    const g = new ResizeObserver(yerlestir);
    g.observe(k);
    return () => g.disconnect();
  }, [yon, arkaVar, animate, kapsam]);

  async function degistir(hedef?: number) {
    if (mesgul.current || !arka) return;
    if (hedef !== undefined && hedef === sira) return;
    mesgul.current = true;
    const k = kapsam.current;
    const w = genislik.current;
    const onK = k.querySelector<HTMLElement>("[data-yigin-on]")!;
    const arkaK = k.querySelector<HTMLElement>("[data-yigin-arka]")!;
    const golge = k.querySelector<HTMLElement>("[data-yigin-golge]")!;
    const onGolge = k.querySelector<HTMLElement>("[data-yigin-on-golge]")!;
    try {
      // Veri tıklandığı an değişir: alttaki bölümler kayma ile aynı anda
      // yenilenir. Ortadaki kart artık yeni grafiği taşır ama yandaki yerden
      // başlar; yandaki kart eski grafikle ortada başlar. Göz bir şey
      // değişmiş görmez, sonra ikisi birlikte kayar.
      flushSync(onDegistir);
      arkaK.style.zIndex = "20";
      await Promise.all([
        animate(onK, { x: yanX(w, yon), scale: OLCEK }, { duration: 0 }),
        animate(onGolge, { opacity: 1 }, { duration: 0 }),
        animate(arkaK, { x: 0, scale: 1 }, { duration: 0 }),
        animate(golge, { opacity: 0 }, { duration: 0 }),
      ]);
      // Yarı yolda eski kart geriye geçer, yeni kart üste çıkar.
      const z = setTimeout(() => (arkaK.style.zIndex = ""), (SURE * 1000) / 2);
      await Promise.all([
        animate(onK, { x: 0, scale: 1 }, { duration: SURE, ease: CIKIS }),
        animate(onGolge, { opacity: 0 }, { duration: SURE, ease: CIKIS }),
        animate(
          arkaK,
          { x: yanX(w, -yon), scale: OLCEK },
          { duration: SURE, ease: CIKIS },
        ),
        animate(golge, { opacity: 1 }, { duration: SURE, ease: CIKIS }),
      ]);
      clearTimeout(z);
      arkaK.style.zIndex = "";
    } finally {
      mesgul.current = false;
    }
  }

  if (!arka) return <>{on}</>;

  return (
    <div className="px-[18px] sm:px-9">
      <div ref={kapsam} className="relative">
        {/* Yandaki kart */}
        <motion.div
          data-yigin-arka
          initial={false}
          onClick={() => degistir()}
          title={`Bu grafiği öne getir: ${arkaBaslik}`}
          className="absolute inset-0 cursor-pointer overflow-hidden rounded-[12px] bg-yuzey shadow-kart ring-1 ring-white/10 transition-shadow will-change-transform hover:ring-white/35"
          style={{ scale: OLCEK }}
          aria-hidden
        >
          <div className="pointer-events-none select-none">{arka}</div>
          <div
            data-yigin-golge
            className="pointer-events-none absolute inset-0 bg-[#0c0c14]/55"
          />
        </motion.div>

        {/* Ortadaki kart */}
        <motion.div
          data-yigin-on
          initial={false}
          className="relative z-10 will-change-transform"
        >
          {on}
          <div
            data-yigin-on-golge
            className="pointer-events-none absolute inset-0 rounded-[12px] bg-[#0c0c14]/55 opacity-0"
          />
        </motion.div>
      </div>

      {/* Hangi grafikte olduğunu gösteren noktalar (Figma karoseldeki gibi) */}
      <div
        data-rapor-gizle
        className="mt-3 flex h-6 items-center justify-center gap-1"
      >
        {[0, 1].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => degistir(i)}
            aria-label={`${i + 1}. grafik: ${i === sira ? onBaslik : arkaBaslik}`}
            aria-current={i === sira}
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
      </div>
    </div>
  );
}

/** Yandaki kartın yeri: küçülünce kalan boşluk + kenardan taşma payı. */
function yanX(w: number, y: number) {
  const pay = w >= 560 ? 32 : 14;
  return y * ((w * (1 - OLCEK)) / 2 + pay);
}
