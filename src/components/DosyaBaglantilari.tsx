"use client";

import { useMemo } from "react";
import { LinkSimpleIcon, QuestionIcon } from "@phosphor-icons/react";
import { dosyaBaglari, type CaprazBag, type Dosya, type Oneri } from "@/lib/baglanti";
import { iliskiGucu } from "@/lib/istatistik";
import { KANIT_ADI, type Kanit } from "@/lib/icgoru";

/** Kanıt gücü: tesadüf ihtimali ve kayıt sayısına göre (öne çıkanlardaki ile aynı ölçü). */
function kanit(p: number, n: number): Kanit {
  const k: Kanit = p < 0.01 ? "guclu" : p < 0.05 ? "orta" : "isaret";
  if (n >= 15) return k;
  return k === "guclu" ? "orta" : "isaret";
}
import { adSade } from "./EkBirim";
import HyzerImza, { HyzerGoz } from "./Hyzer";
import Baloncuk from "./Baloncuk";

const ARTI = "#6b8ff0";
const EKSI = "#e07b00";

const ad = (k: string) => adSade(k);
const kucuk = (k: string) => ad(k).toLocaleLowerCase("tr");
const buyukBas = (t: string) => t.charAt(0).toLocaleUpperCase("tr") + t.slice(1);

/** Kaldıraç sütununa göre somut bir ipucu; tanımadığı sütunda ipucu vermez (uydurmaz). */
function ipucu(o: Oneri): string {
  const k = o.kaldirac.toLocaleLowerCase("tr");
  if (/kıdem|deneyim/.test(k))
    return o.yon === 1 ? "Kıdemli çalışanlar bu yerlere kaydırılabilir." : "";
  if (/devr|devir|devamsızlık/.test(k))
    return o.yon === -1 ? "Bu yerlerde çalışanların ayrılma sebepleri konuşulup önlem alınabilir." : "";
  if (/personel sayısı|çalışan|temsilci|garson|doktor|hemşire|araç|vardiya/.test(k))
    return o.yon === 1 ? "Bu yerlere ek kaynak verilebilir." : "";
  if (/bütçe|kampanya|harcama/.test(k))
    return o.yon === 1 ? "Bütçenin bir kısmı bu yerlere kaydırılabilir." : "";
  if (/eğitim|bakım|otomasyon/.test(k)) return o.yon === 1 ? "İşe önce bu yerlerden başlanabilir." : "";
  return "";
}

const UNLU = /[aeıioöuü]/i;
/** Son ünlüye göre "da" ya da "de". */
function deDa(t: string) {
  const u = t.match(/[aeıioöuü](?=[^aeıioöuü]*$)/i)?.[0] ?? "e";
  return /[aıou]/i.test(u) ? "da" : "de";
}

// Sayının okunuşunun sonu: "3" üç, "40" kırk... (bulunma ekinin uyumu için)
const BIRLER = ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const ONLAR = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
function sayiOkunusu(n: string): string {
  const d = n.replace(/^0+(?=\d)/, "");
  if (/0{6}$/.test(d)) return "milyon";
  if (/000$/.test(d)) return "bin";
  if (/00$/.test(d)) return "yüz";
  const son = d.slice(-2).padStart(2, "0");
  if (son[1] !== "0") return BIRLER[+son[1]];
  if (son[0] !== "0") return ONLAR[+son[0]];
  return "sıfır";
}

/** Özel ada bulunma eki: Buca'da, Kepez'de, Şube 3'te, Merkez'de (kesmeyle, TDK). */
function bulunma(ad: string): string {
  const t = ad.trim();
  const sayi = t.match(/(\d+)$/)?.[1];
  const okunus = sayi ? sayiOkunusu(sayi) : t;
  const sert = /[fstkçşhp]$/i.test(okunus) && !UNLU.test(okunus.slice(-1));
  const ek = deDa(okunus).replace("d", sert ? "t" : "d");
  return `${t}'${ek}`;
}

function liste(yerler: string[]) {
  return yerler.length === 1
    ? yerler[0]
    : `${yerler.slice(0, -1).join(", ")} ve ${yerler[yerler.length - 1]}`;
}

/** Yer listesinin sonuna bulunma eki: "Yıldırım, Kepez ve Buca'da". */
function yerlerde(yerler: string[]) {
  const son = yerler.length - 1;
  return liste(yerler.map((y, i) => (i === son ? bulunma(y) : y)));
}

/** Doğrudan yapılacak iş: önce ne olduğu, sonra ne yapılmalı. Soru sorulmaz, açıklama yapılmaz. */
function OneriSatiri({ o }: { o: Oneri }) {
  const sonuc = kucuk(o.sonuc);
  const kal = kucuk(o.kaldirac);
  const ip = ipucu(o);
  return (
    <div className="mt-2 flex gap-2 rounded-[8px] bg-vurgu/10 px-3 py-2.5 text-[13px] leading-snug">
      <HyzerGoz boyut={16} className="mt-px shrink-0 text-metin" />
      <p>
        {yerlerde(o.yerler)} {sonuc} {o.sonucIyi === 1 ? "düşük" : "yüksek"}.{" "}
        <span className="font-medium">
          Bu yerlerde {kal} {o.yon === 1 ? "yükseltilmeli" : "düşürülmeli"}.
        </span>
        {ip && ` ${ip}`}
      </p>
    </div>
  );
}

/** Soru işaretinin üzerine gelince açılan uzun açıklama: neden ve nereden başlanır. */
function BagAciklamasi({ b }: { b: CaprazBag }) {
  const o = b.oneri;
  const guc = buyukBas(iliskiGucu(b.r));
  const kanitAdi = KANIT_ADI[kanit(b.p, b.n)];
  if (!o)
    return (
      <span className="block space-y-1.5">
        <span className="block">
          {buyukBas(kucuk(b.aKolon))} yüksek olan yerlerde {kucuk(b.bKolon)} genellikle{" "}
          {b.r >= 0 ? "yüksek" : "düşük"}.
        </span>
        <span className="block text-metin-2">
          {guc} bağ, {b.n} kayıtta. {kanitAdi}
        </span>
      </span>
    );
  const sonuc = kucuk(o.sonuc);
  const kal = kucuk(o.kaldirac);
  const ip = ipucu(o);
  return (
    <span className="block space-y-1.5">
      <span className="block">
        Buralarda {kal} çoğu yerden daha {o.yon === 1 ? "düşük" : "yüksek"}. Bu yerlerde {kal}{" "}
        {o.yon === 1 ? "yükseltilirse" : "düşürülürse"} {sonuc} {o.sonucIyi === 1 ? "artabilir" : "azalabilir"}.
      </span>
      {o.etkenler.length > 0 && (
        <span className="block">
          {buyukBas(kal)} genellikle{" "}
          {liste(o.etkenler.map((e) => `${kucuk(e.ad)} ${Math.sign(e.r) * o.yon > 0 ? "yüksek" : "düşük"}`))}{" "}
          olan yerlerde daha {o.yon === 1 ? "yüksek" : "düşük"}. İşe buradan başlanabilir.
        </span>
      )}
      {ip && <span className="block">Örneğin {ip.charAt(0).toLocaleLowerCase("tr") + ip.slice(1)}</span>}
      <span className="block text-metin-2">
        Birlikte değişmek kesin kanıt değil. Önce bir yerde deneyip sonucu ölçün. {guc} bağ, {b.n} kayıtta.{" "}
        {kanitAdi}
      </span>
    </span>
  );
}

/** Barın en sağındaki küçük soru işareti. */
function SoruIsareti({ icerik }: { icerik: React.ReactNode }) {
  return (
    <Baloncuk icerik={icerik} className="inline-flex rounded-full">
      <QuestionIcon
        size={15}
        weight="bold"
        className="text-metin-3 hover:text-vurgu"
        aria-label="Açıklama"
      />
    </Baloncuk>
  );
}

const dosyaAdi = (d: Dosya) => d.kaynak.replace(/\.[^.]+$/, "");

/** Yüklenen dosyaların birbirine nasıl bağlandığını sade dille gösterir. */
export default function DosyaBaglantilari({
  dosyalar,
  onSec,
  doldur = false,
}: {
  dosyalar: Dosya[];
  onSec: (i: number) => void;
  /** Geniş ekranda yanındaki sütunun boyunu doldurur, fazlası kutu içinde kayar. */
  doldur?: boolean;
}) {
  const tumCiftler = useMemo(() => dosyaBaglari(dosyalar), [dosyalar]);
  if (dosyalar.length < 2) return null;
  // En az bir çift eşleştiyse eşleşmeyenler tek satırda anılır, kutu kutu tekrarlanmaz.
  const eslesenVar = tumCiftler.some((c) => c.anahtar);
  const ciftler = eslesenVar ? tumCiftler.filter((c) => c.anahtar) : tumCiftler;
  const eslesmeyen = eslesenVar ? tumCiftler.filter((c) => !c.anahtar) : [];

  return (
    <section
      className={`rounded-[12px] bg-yuzey p-4 shadow-kart sm:p-6 ${
        doldur ? "2xl:flex 2xl:h-full 2xl:flex-col" : ""
      }`}
    >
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

      <div
        className={`mt-5 grid gap-4 xl:grid-cols-2 ${
          doldur
            ? "2xl:-mr-2 2xl:min-h-0 2xl:flex-1 2xl:grid-cols-1 2xl:content-start 2xl:overflow-y-auto 2xl:pr-2"
            : ""
        }`}
      >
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
                  “{c.anahtar.a}” sütununa göre %
                  {Math.round((c.eslesen / Math.max(c.aToplam, c.bToplam, 1)) * 100)}{" "}
                  örtüşüyor (
                  {c.aToplam === c.bToplam
                    ? `ikisinde de ${c.aToplam} kayıt`
                    : `${c.aToplam} ve ${c.bToplam} kayıt`}
                  ).
                </p>
              ) : (
                <p className="mt-1 text-[13px] text-metin-2">
                  Kayıtları eşleştirecek ortak bir sütun bulunamadı (ör. iki
                  dosyada da aynı şube adları). Bu yüzden sayılar
                  karşılaştırılamadı.
                </p>
              )}
              {c.ortakSutunlar.some((k) => k !== c.anahtar?.a) && (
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
                          <span className="font-medium">{kucuk(b.bKolon)}</span>{" "}
                          {b.r >= 0 ? "de artıyor" : "azalıyor"}.
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1.5 w-32 overflow-hidden rounded-full bg-dolgu">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${Math.abs(b.r) * 100}%`, background: renk }}
                            />
                          </div>
                          <SoruIsareti icerik={<BagAciklamasi b={b} />} />
                        </div>
                        {b.oneri && <OneriSatiri o={b.oneri} />}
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
