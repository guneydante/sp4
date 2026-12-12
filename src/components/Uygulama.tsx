"use client";

import { useState } from "react";
import type { Tablo } from "@/lib/veri";
import VeriGirisi from "./VeriGirisi";
import Analiz from "./Analiz";

export default function Uygulama() {
  const [veri, setVeri] = useState<{ tablo: Tablo; kaynak: string; anahtar: number } | null>(null);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6">
        <div className="flex items-center gap-2">
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
            <rect width="28" height="28" rx="7" fill="#191919" />
            <circle cx="8" cy="19" r="2.2" fill="#257de0" />
            <circle cx="13" cy="14" r="2.2" fill="#257de0" />
            <circle cx="18" cy="15" r="2.2" fill="#f47230" />
            <circle cx="21" cy="8" r="2.2" fill="#00b894" />
            <path d="M5 22L23 6" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.6" />
          </svg>
          <span className="text-lg font-semibold tracking-tight">SP4</span>
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Saçılım grafiği analizi</h1>
        <p className="mt-1 max-w-2xl text-metin-2">
          Verinizi yükleyin ya da girin; korelasyon, regresyon, frekans, aykırı değer ve verimlilik analizini anında görün.
        </p>
      </header>

      {veri ? (
        <Analiz key={veri.anahtar} tablo={veri.tablo} kaynak={veri.kaynak} onYeni={() => setVeri(null)} />
      ) : (
        <VeriGirisi onYukle={(tablo, kaynak) => setVeri({ tablo, kaynak, anahtar: Date.now() })} />
      )}

      <footer className="mt-10 text-xs text-metin-2">
        Tüm hesaplamalar tarayıcınızda yapılır; verileriniz hiçbir sunucuya gönderilmez.
      </footer>
    </main>
  );
}
