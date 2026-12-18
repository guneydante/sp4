"use client";

import { useMemo } from "react";
import { LinkSimpleIcon } from "@phosphor-icons/react";
import { dosyaBaglari, type Dosya } from "@/lib/baglanti";
import { iliskiGucu } from "@/lib/istatistik";
import { KANIT_ADI, type Kanit } from "@/lib/icgoru";

/** Kanıt gücü: tesadüf ihtimali ve kayıt sayısına göre (öne çıkanlardaki ile aynı ölçü). */
function kanit(p: number, n: number): Kanit {
  const k: Kanit = p < 0.01 ? "guclu" : p < 0.05 ? "orta" : "isaret";
  if (n >= 15) return k;
  return k === "guclu" ? "orta" : "isaret";
}
import { adSade } from "./EkBirim";
import HyzerImza from "./Hyzer";

const ARTI = "#6b8ff0";
const EKSI = "#e07b00";

const ad = (k: string) => adSade(k);
const dosyaAdi = (d: Dosya) => d.kaynak.replace(/\.[^.]+$/, "");

/** Yüklenen dosyaların birbirine nasıl bağlandığını sade dille gösterir. */
export default function DosyaBaglantilari({
  dosyalar,
  onSec,
}: {
  dosyalar: Dosya[];
  onSec: (i: number) => void;
}) {
  const tumCiftler = useMemo(() => dosyaBaglari(dosyalar), [dosyalar]);
  if (dosyalar.length < 2) return null;
  // En az bir çift eşleştiyse eşleşmeyenler tek satırda anılır, kutu kutu tekrarlanmaz.
  const eslesenVar = tumCiftler.some((c) => c.anahtar);
  const ciftler = eslesenVar ? tumCiftler.filter((c) => c.anahtar) : tumCiftler;
  const eslesmeyen = eslesenVar ? tumCiftler.filter((c) => !c.anahtar) : [];

  return (
    <section className="rounded-[12px] bg-yuzey p-4 shadow-kart sm:p-6">
      <div className="flex flex-wrap items-start gap-3">
        <LinkSimpleIcon size={20} weight="bold" className="mt-1 text-vurgu" aria-hidden />
        <div className="min-w-[min(100%,18rem)] flex-1">
          <h2 className="text-[20px] font-semibold tracking-tight">
            Dosyalar arası bağlar
          </h2>
          <p className="mt-1 max-w-3xl text-[14px] text-metin-2">
            Dosyalar aynı kayıtlar üzerinden (ör. aynı şube) eşleştirildi. Bir
            dosyadaki sayı artarken öbür dosyadakinin de artması ya da azalması
            burada görünür. Birlikte değişmek, birinin ötekine yol açtığını
            kanıtlamaz.
          </p>
        </div>
        <HyzerImza className="mt-1" />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        {ciftler.map((c) => {
          const A = dosyalar[c.a];
          const B = dosyalar[c.b];
          const anlamli = c.baglar.filter((b) => b.p < 0.1).slice(0, 5);
          return (
            <div
              key={`${c.a}-${c.b}`}
              className="rounded-[10px] bg-dolgu-2 p-4 ring-1 ring-ayrac/60"
            >
              <p className="text-[15px] font-semibold">
                <button type="button" onClick={() => onSec(c.a)} className="hover:text-vurgu">
                  {dosyaAdi(A)}
                </button>
                <span className="font-normal text-metin-2"> ile </span>
                <button type="button" onClick={() => onSec(c.b)} className="hover:text-vurgu">
                  {dosyaAdi(B)}
                </button>
              </p>

              {c.anahtar ? (
                <p className="mt-1 text-[13px] text-metin-2">
                  “{c.anahtar.a}” sütunuyla eşleşti: {c.eslesen} kayıt iki
                  dosyada da var ({dosyaAdi(A)} içinde {c.aToplam},{" "}
                  {dosyaAdi(B)} içinde {c.bToplam}).
                </p>
              ) : (
                <p className="mt-1 text-[13px] text-metin-2">
                  Kayıtları eşleştirecek ortak bir sütun bulunamadı (ör. iki
                  dosyada da aynı şube adları). Bu yüzden sayılar
                  karşılaştırılamadı.
                </p>
              )}
              {c.ortakSutunlar.length > 0 && (
                <p className="mt-1 text-[13px] text-metin-3">
                  Aynı adlı sütunlar: {c.ortakSutunlar.join(", ")}
                </p>
              )}

              {c.anahtar && c.eslesen < 5 && (
                <p className="mt-3 text-[14px]">
                  Eşleşen kayıt sayısı karşılaştırma için az (en az 5 gerekir).
                </p>
              )}
              {c.anahtar && c.eslesen >= 5 && anlamli.length === 0 && (
                <p className="mt-3 text-[14px]">
                  İki dosyanın sayıları arasında belirgin bir birlikte değişme
                  bulunamadı.
                </p>
              )}
              {anlamli.length > 0 && (
                <ul className="mt-3 space-y-2.5">
                  {anlamli.map((b) => {
                    const renk = b.r >= 0 ? ARTI : EKSI;
                    return (
                      <li key={`${b.aKolon}|${b.bKolon}`}>
                        <p className="text-[14px] leading-snug">
                          <span className="font-medium">{ad(b.aKolon)}</span>{" "}
                          arttıkça{" "}
                          <span className="font-medium">{ad(b.bKolon)}</span>{" "}
                          {b.r >= 0 ? "de artıyor" : "azalıyor"}.
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1.5 w-32 overflow-hidden rounded-full bg-dolgu">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${Math.abs(b.r) * 100}%`, background: renk }}
                            />
                          </div>
                          <span className="text-[12px] text-metin-2">
                            {iliskiGucu(b.r)} bağ, {b.n} kayıtta.{" "}
                            {KANIT_ADI[kanit(b.p, b.n)]}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {anlamli.length > 0 && (
                <details className="mt-3 text-[12px] text-metin-3">
                  <summary className="cursor-pointer select-none hover:text-metin-2">
                    Nasıl hesaplandı?
                  </summary>
                  <p className="mt-1.5">
                    Eşleşen kayıtlarda iki sayının birlikte değişimi Pearson
                    korelasyonuyla ölçüldü; yalnızca rastlantı olma ihtimali
                    %10&apos;un altında olanlar gösterildi.
                  </p>
                  <ul className="mt-1 space-y-0.5">
                    {anlamli.map((b) => (
                      <li key={`${b.aKolon}|${b.bKolon}`}>
                        {ad(b.aKolon)} ve {ad(b.bKolon)}: r ={" "}
                        {b.r.toFixed(2).replace(".", ",")}, p ={" "}
                        {b.p < 0.001
                          ? "0,001'den küçük"
                          : b.p.toFixed(3).replace(".", ",")}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          );
        })}
      </div>
      {eslesmeyen.length > 0 && (
        <p className="mt-4 text-[13px] text-metin-3">
          Ortak kayıt bulunamadığı için karşılaştırılamayan dosyalar:{" "}
          {eslesmeyen.map((c) => `${dosyaAdi(dosyalar[c.a])} ile ${dosyaAdi(dosyalar[c.b])}`).join(", ")}.
        </p>
      )}
    </section>
  );
}
