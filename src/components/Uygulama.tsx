"use client";

import { useState } from "react";
import type { Tablo } from "@/lib/veri";
import VeriGirisi from "./VeriGirisi";
import Analiz from "./Analiz";
import TemaDugmesi from "./TemaDugmesi";
import { Belir } from "./Hareket";

function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <rect width="22" height="22" rx="6" fill="var(--metin)" />
      <circle cx="6.5" cy="15" r="1.8" fill="var(--yuzey)" />
      <circle cx="10.5" cy="11.5" r="1.8" fill="var(--yuzey)" />
      <circle cx="16" cy="6.5" r="1.8" fill="var(--yuzey)" />
    </svg>
  );
}

export default function Uygulama() {
  const [veri, setVeri] = useState<{ tablo: Tablo; kaynak: string; anahtar: number } | null>(null);

  return (
    <>
      <nav className="sticky top-0 z-20 border-b border-ayrac/70 bg-[var(--yuzey-ust)] backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-12 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <button onClick={() => setVeri(null)} className="flex items-center gap-2" aria-label="Başa dön">
            <Logo />
            <span className="text-[15px] font-semibold tracking-tight">SP4</span>
          </button>
          <div className="ml-auto flex items-center gap-2">
            {veri && (
              <button onClick={() => setVeri(null)} className="rounded-full px-3 py-1 text-[14px] text-vurgu hover:bg-vurgu-zemin">
                Yeni veri
              </button>
            )}
            <TemaDugmesi />
          </div>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <Belir className="mb-6 sm:mb-8">
          <h1 className="text-[30px] font-bold leading-tight tracking-[-0.02em] sm:text-[36px]">Saçılım grafiği analizi</h1>
          <p className="mt-1.5 max-w-xl text-[16px] leading-snug text-metin-2">
            Excel ya da CSV dosyanızı yükleyin, iki kolonu seçin; ilişkiyi, eğilimi ve verimliliği görün.
          </p>
        </Belir>

        {veri ? (
          <Analiz key={veri.anahtar} tablo={veri.tablo} kaynak={veri.kaynak} onYeni={() => setVeri(null)} />
        ) : (
          <VeriGirisi onYukle={(tablo, kaynak) => setVeri({ tablo, kaynak, anahtar: Date.now() })} />
        )}

        <footer className="mt-12 text-[12px] text-metin-3">Veriler tarayıcınızda işlenir, hiçbir sunucuya gönderilmez.</footer>
      </main>
    </>
  );
}
