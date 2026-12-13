"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CaretUpDownIcon, CheckIcon } from "@phosphor-icons/react";

/*
 * Tarayıcının kendi açılır listesi yerine site tarzında liste.
 * Fare, dokunma ve klavye ile kullanılır: oklar, Enter, Esc, Home/End, harfle atlama.
 * Kart kenarlarında kesilmesin diye body'ye çizilir.
 */
export default function AcilirListe({
  deger,
  secenekler,
  onChange,
  etiketId,
}: {
  deger: number;
  secenekler: { deger: number; ad: string }[];
  onChange: (v: number) => void;
  etiketId?: string;
}) {
  const dugme = useRef<HTMLButtonElement>(null);
  const liste = useRef<HTMLUListElement>(null);
  const id = useId();
  const azHareket = useReducedMotion();
  const [acik, setAcik] = useState(false);
  const [aktif, setAktif] = useState(0);
  const [konum, setKonum] = useState<{
    x: number;
    y: number;
    w: number;
    alta: boolean;
    max: number;
  } | null>(null);
  const arama = useRef({ metin: "", zaman: 0 });

  const seciliIndeks = Math.max(
    0,
    secenekler.findIndex((s) => s.deger === deger),
  );
  const secili = secenekler[seciliIndeks];

  function konumla() {
    const el = dugme.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const altBosluk = window.innerHeight - r.bottom - 12;
    const ustBosluk = r.top - 12;
    const istenen = Math.min(320, secenekler.length * 40 + 12);
    const alta = altBosluk >= istenen || altBosluk >= ustBosluk;
    setKonum({
      x: r.left,
      y: alta ? r.bottom + 6 : r.top - 6,
      w: r.width,
      alta,
      max: Math.max(140, Math.min(320, alta ? altBosluk : ustBosluk)),
    });
  }

  function ac() {
    konumla();
    setAktif(seciliIndeks);
    setAcik(true);
  }

  function kapat(odakGeri = true) {
    setAcik(false);
    if (odakGeri) dugme.current?.focus();
  }

  function sec(i: number) {
    const s = secenekler[i];
    if (s) onChange(s.deger);
    kapat();
  }

  // Dışarı tıklayınca, kaydırınca ya da pencere boyutu değişince kapan.
  useEffect(() => {
    if (!acik) return;
    const disari = (e: PointerEvent) => {
      const t = e.target as Node;
      if (dugme.current?.contains(t) || liste.current?.contains(t)) return;
      kapat(false);
    };
    const kaydir = (e: Event) => {
      if (liste.current?.contains(e.target as Node)) return;
      kapat(false);
    };
    const boyut = () => kapat(false);
    document.addEventListener("pointerdown", disari);
    window.addEventListener("scroll", kaydir, true);
    window.addEventListener("resize", boyut);
    return () => {
      document.removeEventListener("pointerdown", disari);
      window.removeEventListener("scroll", kaydir, true);
      window.removeEventListener("resize", boyut);
    };
  }, [acik]);

  // Açılınca listeye odaklan, aktif satırı görünür tut.
  useLayoutEffect(() => {
    if (!acik) return;
    liste.current?.focus({ preventScroll: true });
  }, [acik]);
  useEffect(() => {
    if (!acik) return;
    const el = liste.current?.querySelector<HTMLElement>(
      `[data-indeks="${aktif}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [aktif, acik]);

  function harfleAtla(tus: string, simdi: number) {
    const a = arama.current;
    a.metin =
      (simdi - a.zaman > 700 ? "" : a.metin) + tus.toLocaleLowerCase("tr");
    a.zaman = simdi;
    const i = secenekler.findIndex((s) =>
      s.ad.toLocaleLowerCase("tr").startsWith(a.metin),
    );
    if (i >= 0) setAktif(i);
  }

  function listeTusu(e: React.KeyboardEvent) {
    const son = secenekler.length - 1;
    if (e.key === "ArrowDown") setAktif((i) => Math.min(son, i + 1));
    else if (e.key === "ArrowUp") setAktif((i) => Math.max(0, i - 1));
    else if (e.key === "Home") setAktif(0);
    else if (e.key === "End") setAktif(son);
    else if (e.key === "Enter" || e.key === " ") sec(aktif);
    else if (e.key === "Escape") kapat();
    else if (e.key === "Tab") kapat(false);
    else if (e.key.length === 1) harfleAtla(e.key, e.timeStamp);
    else return;
    if (e.key !== "Tab") e.preventDefault();
  }

  function dugmeTusu(e: React.KeyboardEvent) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      ac();
    }
  }

  return (
    <>
      <button
        ref={dugme}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={acik}
        aria-controls={acik ? id : undefined}
        aria-labelledby={etiketId}
        onClick={() => (acik ? kapat() : ac())}
        onKeyDown={dugmeTusu}
        className="flex w-full items-center gap-2 rounded-[10px] bg-dolgu px-3 py-2 text-left text-[15px] text-metin outline-none transition-colors hover:bg-dolgu-2 focus-visible:ring-2 focus-visible:ring-vurgu/50"
      >
        <span className="min-w-0 flex-1 truncate">{secili?.ad ?? ""}</span>
        <CaretUpDownIcon
          size={14}
          weight="bold"
          className="shrink-0 text-metin-3"
        />
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {acik && konum && (
              <motion.ul
                ref={liste}
                id={id}
                role="listbox"
                tabIndex={-1}
                aria-labelledby={etiketId}
                aria-activedescendant={`${id}-${aktif}`}
                onKeyDown={listeTusu}
                initial={
                  azHareket
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96, y: konum.alta ? -4 : 4 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  azHareket
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        scale: 0.97,
                        transition: { duration: 0.12 },
                      }
                }
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: "fixed",
                  left: konum.x,
                  width: Math.max(konum.w, 200),
                  maxHeight: konum.max,
                  ...(konum.alta
                    ? { top: konum.y, transformOrigin: "top" }
                    : {
                        bottom: window.innerHeight - konum.y,
                        transformOrigin: "bottom",
                      }),
                }}
                className="z-50 overflow-y-auto rounded-[14px] border border-ayrac/70 bg-yuzey p-1.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.22),0_2px_6px_rgba(0,0,0,0.06)] outline-none"
              >
                {secenekler.map((s, i) => {
                  const seciliMi = s.deger === deger;
                  return (
                    <li
                      key={s.deger}
                      id={`${id}-${i}`}
                      data-indeks={i}
                      role="option"
                      aria-selected={seciliMi}
                      onPointerEnter={() => setAktif(i)}
                      onClick={() => sec(i)}
                      className={`flex cursor-default items-center gap-2 rounded-[9px] px-2.5 py-2 text-[15px] ${
                        i === aktif ? "bg-vurgu-zemin text-vurgu" : "text-metin"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{s.ad}</span>
                      {seciliMi && (
                        <CheckIcon
                          size={15}
                          weight="bold"
                          className="shrink-0"
                        />
                      )}
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
