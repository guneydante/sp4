"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
 * Verinin üzerine gelince açılan küçük açıklama baloncuğu.
 * Fareyle üzerine gelince, klavyeyle odaklanınca ya da dokununca açılır.
 * Sayfanın kenarından taşmaz; tablo kaydırma alanlarında kesilmesin diye body'ye çizilir.
 */
export default function Baloncuk({
  icerik,
  children,
  className = "",
  cizgi = false,
  blok = false,
}: {
  icerik: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Metnin altına noktalı çizgi çeker; açıklaması olduğunu belli eder. */
  cizgi?: boolean;
  /** Kart gibi blok öğeleri sarmak için div kullanır. */
  blok?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const id = useId();
  const [konum, setKonum] = useState<{
    x: number;
    y: number;
    alta: boolean;
  } | null>(null);

  function goster() {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const alta = r.top < 120;
    const yari = Math.min(140, window.innerWidth / 2 - 8);
    const x = Math.min(
      Math.max(r.left + r.width / 2, yari + 8),
      window.innerWidth - yari - 8,
    );
    setKonum({ x, y: alta ? r.bottom + 8 : r.top - 8, alta });
  }
  const kapat = () => setKonum(null);

  useEffect(() => {
    if (!konum) return;
    const disari = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) kapat();
    };
    const tus = (e: KeyboardEvent) => e.key === "Escape" && kapat();
    window.addEventListener("scroll", kapat, { passive: true, capture: true });
    window.addEventListener("resize", kapat);
    document.addEventListener("pointerdown", disari);
    document.addEventListener("keydown", tus);
    return () => {
      window.removeEventListener("scroll", kapat, { capture: true });
      window.removeEventListener("resize", kapat);
      document.removeEventListener("pointerdown", disari);
      document.removeEventListener("keydown", tus);
    };
  }, [konum]);

  const ortak = {
    tabIndex: 0,
    "aria-describedby": konum ? id : undefined,
    className: `${cizgi ? "underline decoration-metin-3 decoration-dotted underline-offset-[3px]" : ""} cursor-help outline-none focus-visible:rounded-[6px] focus-visible:ring-2 focus-visible:ring-vurgu ${className}`,
    onPointerEnter: (e: React.PointerEvent) =>
      e.pointerType === "mouse" && goster(),
    onPointerLeave: (e: React.PointerEvent) =>
      e.pointerType === "mouse" && kapat(),
    onFocus: goster,
    onBlur: kapat,
    onClick: (e: React.MouseEvent) => {
      // Dokunmatikte dokununca açılır; dışarı dokununca kapanır.
      if ((e.nativeEvent as PointerEvent).pointerType !== "mouse") goster();
    },
  };

  return (
    <>
      {blok ? (
        <div ref={ref as React.RefObject<HTMLDivElement>} {...ortak}>
          {children}
        </div>
      ) : (
        <span ref={ref as React.RefObject<HTMLSpanElement>} {...ortak}>
          {children}
        </span>
      )}
      {konum &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            className="baloncuk pointer-events-none fixed z-50 w-max max-w-[280px] rounded-[12px] bg-yuzey/95 px-3 py-2 text-left text-[13px] font-normal leading-snug text-metin shadow-[0_8px_30px_rgba(0,0,0,0.16)] ring-1 ring-ayrac/70 backdrop-blur-xl"
            style={{
              left: konum.x,
              top: konum.y,
              transform: `translate(-50%, ${konum.alta ? "0" : "-100%"})`,
            }}
          >
            {icerik}
          </div>,
          document.body,
        )}
    </>
  );
}
