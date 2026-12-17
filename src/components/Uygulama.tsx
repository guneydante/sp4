"use client";

import { useState } from "react";
import type { Dosya } from "@/lib/baglanti";
import VeriGirisi, { ornekDosyalar } from "./VeriGirisi";
import TestGirisi from "./TestGirisi";
import Analiz from "./Analiz";
import { Belir } from "./Hareket";
import UstCubuk from "./UstCubuk";
import Vitrin from "./Vitrin";

export default function Uygulama() {
  const [veri, setVeri] = useState<{
    dosyalar: Dosya[];
    anahtar: number;
  } | null>(null);
  const kaynak = veri
    ? veri.dosyalar.length === 1
      ? veri.dosyalar[0].kaynak
      : `${veri.dosyalar.length} dosya`
    : undefined;

  function yukle(dosyalar: Dosya[]) {
    setVeri({ dosyalar, anahtar: Date.now() });
    // Vitrin kısalırken analiz yukarıdan başlasın
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function basaDon() {
    setVeri(null);
    window.scrollTo({ top: 0 });
  }

  function veriyeKay() {
    document
      .getElementById("veri")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <UstCubuk vitrinUstunde onLogo={basaDon} />

      <Vitrin
        kompakt={!!veri}
        kaynak={kaynak}
        onDosya={veriyeKay}
        onOrnek={() => yukle(ornekDosyalar())}
        onYeni={basaDon}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-10 sm:px-6 sm:pt-16 2xl:max-w-[1840px] 2xl:px-10 2xl:pt-10">
        {veri ? (
          <>
            <Analiz
              key={veri.anahtar}
              dosyalar={veri.dosyalar}
              onDosyaEkle={(yeni) =>
                setVeri((v) => v && { ...v, dosyalar: [...v.dosyalar, ...yeni] })
              }
              onYeni={() => setVeri(null)}
            />
            <div className="mt-10">
              <TestGirisi />
            </div>
          </>
        ) : (
          <>
            <section id="veri" className="scroll-mt-20">
              <Belir className="mb-6 sm:mb-8">
                <h2 className="text-[28px] font-medium leading-tight tracking-[-0.01em] sm:text-[34px]">
                  Verinizi ekleyin
                </h2>
                <p className="mt-1.5 max-w-2xl text-[16px] leading-snug text-metin-2">
                  İki sütun seçin, grafik ve öne çıkanlar kendiliğinden
                  oluşsun. Dosyanız bilgisayarınızdan çıkmaz.
                </p>
              </Belir>
              <Belir sira={1}>
                <VeriGirisi onYukle={yukle} />
              </Belir>
            </section>
            <div className="mt-6 sm:mt-8">
              <TestGirisi />
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-ayrac/60 py-8 text-center text-[12px] text-metin-3">
        <p>Veriler tarayıcınızda işlenir, hiçbir sunucuya gönderilmez.</p>
        <p className="mt-1">SP4 © 2026</p>
      </footer>
    </>
  );
}
