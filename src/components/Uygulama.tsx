"use client";

import { useState } from "react";
import type { Tablo } from "@/lib/veri";
import VeriGirisi from "./VeriGirisi";
import Analiz from "./Analiz";
import TemaDugmesi from "./TemaDugmesi";
import { Belir } from "./Hareket";
import SP4Logo from "./SP4Logo";
import KvkkMetni from "./KvkkMetni";
import Link from "next/link";

export default function Uygulama() {
  const [veri, setVeri] = useState<{
    tablo: Tablo;
    kaynak: string;
    anahtar: number;
  } | null>(null);

  function basaDon() {
    setVeri(null);
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <nav className="sticky top-0 z-20 border-b border-ayrac/70 bg-[var(--yuzey-ust)] backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6 2xl:max-w-[1840px] 2xl:px-10">
          <button
            onClick={basaDon}
            className="flex items-center gap-2"
            aria-label="Başa dön"
          >
            <SP4Logo yukseklik={28} />
          </button>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link
              href="/test"
              className="whitespace-nowrap rounded-full px-2.5 py-1 text-[14px] text-metin-2 hover:bg-dolgu-2 hover:text-metin sm:px-3"
            >
              <span className="sm:hidden">Test</span>
              <span className="hidden sm:inline">Satışçı testi</span>
            </Link>
            <KvkkMetni />
            {veri && (
              <button
                onClick={basaDon}
                className="whitespace-nowrap rounded-full px-2.5 py-1 text-[14px] text-vurgu hover:bg-vurgu-zemin sm:px-3"
              >
                Yeni veri
              </button>
            )}
            <TemaDugmesi />
          </div>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6 sm:px-6 sm:pt-10 2xl:max-w-[1840px] 2xl:px-10 2xl:pt-6">
        <Belir className="mb-6 sm:mb-8 2xl:mb-5 2xl:flex 2xl:items-baseline 2xl:gap-6">
          <h1 className="text-[30px] font-bold leading-tight tracking-[-0.02em] sm:text-[36px]">
            Rakamlarınız ne anlatıyor?
          </h1>
          <p className="mt-1.5 max-w-xl 2xl:mt-0 2xl:max-w-3xl text-[16px] leading-snug text-metin-2">
            Excel dosyanızı yükleyin, iki sütun seçin. Örneğin çalışan sayısı
            arttıkça ciro ne kadar artıyor, bir kişi daha almak kazandırır mı,
            hemen görün.
          </p>
        </Belir>

        {veri ? (
          <Analiz
            key={veri.anahtar}
            tablo={veri.tablo}
            kaynak={veri.kaynak}
            onYeni={() => setVeri(null)}
          />
        ) : (
          <VeriGirisi
            onYukle={(tablo, kaynak) =>
              setVeri({ tablo, kaynak, anahtar: Date.now() })
            }
          />
        )}

        <footer className="mt-12 text-[12px] text-metin-3">
          Veriler tarayıcınızda işlenir, hiçbir sunucuya gönderilmez.
        </footer>
      </main>
    </>
  );
}
