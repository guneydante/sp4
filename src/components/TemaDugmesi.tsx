"use client";

import { useSyncExternalStore } from "react";
import { EyeIcon } from "@phosphor-icons/react";

type Tema = "acik" | "koyu";

function oku(): Tema {
  return document.documentElement.dataset.tema === "koyu" ? "koyu" : "acik";
}

const dinleyiciler = new Set<() => void>();

let gecisZamanlayici: ReturnType<typeof setTimeout> | undefined;

function uygula(t: Tema) {
  const kok = document.documentElement;
  // Renkler bir anda değil, Regards. yazılarındaki gibi yavaşça değişsin.
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    kok.classList.add("tema-gecis");
    clearTimeout(gecisZamanlayici);
    gecisZamanlayici = setTimeout(
      () => kok.classList.remove("tema-gecis"),
      1600,
    );
  }
  if (t === "koyu") document.documentElement.dataset.tema = "koyu";
  else delete document.documentElement.dataset.tema;
  try {
    localStorage.setItem("sp4-tema", t);
  } catch {}
  dinleyiciler.forEach((d) => d());
}

/** Üst çubuktaki odak modu anahtarı. Açılınca sayfa yavaşça koyulaşır; varsayılan kapalı (beyaz). */
export default function TemaDugmesi() {
  const tema = useSyncExternalStore(
    (d) => {
      dinleyiciler.add(d);
      return () => dinleyiciler.delete(d);
    },
    oku,
    () => "acik" as Tema,
  );
  const koyu = tema === "koyu";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={koyu}
      aria-label="Odak modu"
      onClick={() => uygula(koyu ? "acik" : "koyu")}
      className="flex items-center gap-2 whitespace-nowrap rounded-full border border-ayrac bg-yuzey py-1 pl-2.5 pr-1 text-[13px] text-metin-2 transition hover:text-metin"
    >
      <EyeIcon size={14} weight={koyu ? "fill" : "bold"} />
      <span className="hidden sm:inline">Odak modu</span>
      <span
        className={`relative block h-[18px] w-[30px] shrink-0 rounded-full transition-colors duration-500 ${koyu ? "bg-vurgu" : "bg-dolgu"}`}
      >
        <span
          className={`absolute left-0 top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${koyu ? "translate-x-[14px]" : "translate-x-[2px]"}`}
        />
      </span>
    </button>
  );
}
