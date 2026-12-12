"use client";

import { useState } from "react";
import type { Tablo } from "@/lib/veri";
import VeriGirisi from "./VeriGirisi";
import Analiz from "./Analiz";

function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden>
      <rect width="28" height="28" rx="7" fill="var(--vurgu)" />
      <circle cx="8" cy="19" r="2.2" fill="#ffffff" />
      <circle cx="13" cy="14.5" r="2.2" fill="#ffffff" />
      <circle cx="18" cy="15.5" r="2.2" fill="#ffffff" fillOpacity="0.75" />
      <circle cx="21" cy="8" r="2.2" fill="#ffffff" />
      <path d="M5 22L23 6" stroke="#ffffff" strokeWidth="1.3" strokeOpacity="0.55" strokeLinecap="round" />
    </svg>
  );
}

export default function Uygulama() {
  const [veri, setVeri] = useState<{ tablo: Tablo; kaynak: string; anahtar: number } | null>(null);

  return (
    <>
      {/* Yarı saydam gezinme çubuğu */}
      <nav className="sticky top-0 z-20 border-b border-ayrac/60 bg-[var(--yuzey-ust)] backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-12 max-w-6xl items-center gap-2 px-4 sm:px-6">
          <button onClick={() => setVeri(null)} className="flex items-center gap-2" aria-label="Ana sayfa">
            <Logo />
            <span className="text-[17px] font-semibold tracking-tight">SP4</span>
          </button>
          {veri && (
            <span className="ml-2 hidden truncate text-[13px] text-metin-2 sm:inline">{veri.kaynak}</span>
          )}
          {veri && (
            <button
              onClick={() => setVeri(null)}
              className="ml-auto rounded-full px-3 py-1 text-[15px] text-vurgu hover:bg-vurgu-zemin"
            >
              Yeni veri
            </button>
          )}
        </div>
      </nav>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <header className="mb-6 sm:mb-8">
          <h1 className="text-[34px] font-bold leading-tight tracking-[-0.02em] sm:text-[40px]">Saçılım Grafiği Analizi</h1>
          <p className="mt-2 max-w-2xl text-[17px] leading-snug text-metin-2">
            Verinizi yükleyin ya da girin; iki gösterge arasındaki ilişkiyi, gidişatı, olağandışı kayıtları ve kimin kaynağını en iyi kullandığını saniyeler içinde görün.
          </p>
        </header>

        {veri ? (
          <Analiz key={veri.anahtar} tablo={veri.tablo} kaynak={veri.kaynak} onYeni={() => setVeri(null)} />
        ) : (
          <VeriGirisi onYukle={(tablo, kaynak) => setVeri({ tablo, kaynak, anahtar: Date.now() })} />
        )}

        <footer className="mt-12 flex items-center justify-center gap-1.5 text-[12px] text-metin-3">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 018 0v4" />
          </svg>
          Tüm hesaplamalar tarayıcınızda yapılır; verileriniz hiçbir sunucuya gönderilmez.
        </footer>
      </main>
    </>
  );
}
