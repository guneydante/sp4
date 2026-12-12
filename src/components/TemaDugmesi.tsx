"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";

type Tema = "acik" | "koyu";

function oku(): Tema {
  return document.documentElement.dataset.tema === "koyu" ? "koyu" : "acik";
}

const dinleyiciler = new Set<() => void>();

function uygula(t: Tema) {
  if (t === "koyu") document.documentElement.dataset.tema = "koyu";
  else delete document.documentElement.dataset.tema;
  try {
    localStorage.setItem("sp4-tema", t);
  } catch {}
  dinleyiciler.forEach((d) => d());
}

/** Üst çubuktaki açık/koyu tema anahtarı. Varsayılan açık (beyaz) tema. */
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
      aria-label="Koyu tema"
      onClick={() => uygula(koyu ? "acik" : "koyu")}
      className="flex items-center gap-2 rounded-full border border-ayrac bg-yuzey py-1 pl-2.5 pr-1 text-[13px] text-metin-2 transition hover:text-metin"
    >
      {koyu ? <MoonIcon size={14} weight="fill" /> : <SunIcon size={14} weight="bold" />}
      <span className="hidden sm:inline">{koyu ? "Koyu" : "Açık"}</span>
      <span className={`relative block h-[18px] w-[30px] shrink-0 rounded-full transition-colors ${koyu ? "bg-vurgu" : "bg-dolgu"}`}>
        <span
          className={`absolute left-0 top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-transform ${koyu ? "translate-x-[14px]" : "translate-x-[2px]"}`}
        />
      </span>
    </button>
  );
}
