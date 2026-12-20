"use client";

import { CaretRightIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import {
  artisEtkisi,
  enKarliSayi,
  guvenilirlik,
  marjinalGetiri,
  regresyon,
  yuzdelik,
  type Aralik,
} from "@/lib/istatistik";
import { sayiOku } from "@/lib/veri";
import { Belir } from "./Hareket";

/** "Aylık satış (bin ₺)" -> "bin ₺" */
export function birimAyikla(ad: string): string {
  const m = ad.match(/\(([^)]+)\)\s*$/);
  return m ? m[1].trim() : "";
}

/** Kolon adından birimi çıkarır: "Aylık satış (bin ₺)" -> "Aylık satış" */
export function adSade(ad: string): string {
  return ad.replace(/\s*\([^)]*\)\s*$/, "").trim() || ad;
}

function yaz(v: number, basamak = 1): string {
  if (!isFinite(v)) return "-";
  return v.toLocaleString("tr-TR", { maximumFractionDigits: basamak });
}

function isaretli(v: number, basamak = 1): string {
  if (!isFinite(v)) return "-";
  return (v > 0 ? "+" : v < 0 ? "-" : "") + yaz(Math.abs(v), basamak);
}

function AralikYazi({ a, birim }: { a: Aralik; birim: string }) {
  return (
    <>
      büyük ihtimalle {isaretli(a.alt)} ile {isaretli(a.ust)}
      {birim ? ` ${birim}` : ""} arası
    </>
  );
}

/** Para tutarı okur: "90.000" -> 90000 (Türkçe binlik nokta), "90000", "1.250,50". */
function tutarOku(ham: string): number | null {
  const t = ham.trim().replace(/\s|₺|TL/gi, "");
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ""));
  return sayiOku(t);
}

/** "bin ₺" -> { carpan: 1000, para: "₺" }; birim çarpansızsa carpan 1. */
function birimCoz(birim: string): { carpan: number; para: string } {
  const m = birim.match(/^(bin|milyon)\s+(.+)$/i);
  if (!m) return { carpan: 1, para: birim };
  return {
    carpan: m[1].toLocaleLowerCase("tr") === "bin" ? 1000 : 1_000_000,
    para: m[2],
  };
}

function SayiKutusu({
  etiket,
  deger,
  onChange,
  ipucu,
}: {
  etiket: string;
  deger: string;
  onChange: (v: string) => void;
  ipucu?: string;
}) {
  return (
    <label data-rapor-satir className="flex min-w-0 flex-col gap-1.5">
      <span className="px-1 text-[13px] text-metin-2">{etiket}</span>
      <input
        inputMode="decimal"
        value={deger}
        placeholder={ipucu}
        onChange={(e) => onChange(e.target.value)}
        className="sayi w-full rounded-[10px] bg-dolgu px-3 py-2 text-[15px] text-metin outline-none placeholder:text-metin-3"
      />
    </label>
  );
}

/**
 * Asıl soru: girdiyi (ör. personel) 1 artırınca sonuç (ör. ciro) ne kadar artar?
 * Ortalama etki, seviyeye göre değişimi (azalan getiri) ve maliyetle karşılaştırma.
 */
export default function EkBirim({
  xs,
  ys,
  xAdi,
  yAdi,
}: {
  xs: number[];
  ys: number[];
  xAdi: string;
  yAdi: string;
}) {
  const m = useMemo(() => marjinalGetiri(xs, ys), [xs, ys]);
  const ortanca = useMemo(() => yuzdelik(xs, 0.5), [xs]);
  const [suAn, setSuAn] = useState(() => yaz(Math.round(ortanca), 2));
  const [ek, setEk] = useState("1");
  const [maliyet, setMaliyet] = useState("");
  const [enIyiIstendi, setEnIyiIstendi] = useState(false);

  const birim = birimAyikla(yAdi);
  const xSade = adSade(xAdi);
  const ySade = adSade(yAdi);

  const bas = sayiOku(suAn);
  const artis = sayiOku(ek);
  const { carpan, para } = birimCoz(birim);
  // Maliyet tam tutar olarak girilir (ör. 90.000 ₺); hesap verinin birimine çevrilir.
  const girilenMaliyet = tutarOku(maliyet);
  // Bir birimin kendini ödemesi için gereken ek sonuç (verinin biriminde).
  const birimMaliyet =
    girilenMaliyet !== null && girilenMaliyet > 0
      ? girilenMaliyet / carpan
      : null;
  const tamYaz = (v: number) =>
    `${yaz(v * carpan, carpan > 1 ? 0 : 1)}${para ? ` ${para}` : ""}`;
  const etki =
    m && bas !== null && artis !== null && artis !== 0
      ? artisEtkisi(xs, ys, bas, artis, m.egilim)
      : null;
  const toplamMaliyet =
    birimMaliyet !== null && artis !== null ? birimMaliyet * artis : null;
  // Şu anki ekip büyüklüğünde verideki tipik satış (eğri üzerindeki değer).
  const simdikiSatis = (() => {
    if (bas === null || !m) return null;
    const r = regresyon(xs, ys, m.egilim === "sabit" ? "dogrusal" : "polinom2");
    const v = r.hata ? null : r.tahmin(bas);
    return v !== null && isFinite(v) ? v : null;
  })();
  const disarida =
    m &&
    bas !== null &&
    artis !== null &&
    (bas + artis > m.xMax || bas < m.xMin);

  if (!m) return null;
  const guv = guvenilirlik(m.p);
  const egilimCumle =
    m.egilim === "azalan"
      ? `Getiri azalıyor: ${xSade} yükseldikçe her ek birimin katkısı düşüyor.`
      : m.egilim === "artan"
        ? `Getiri artıyor: ${xSade} yükseldikçe her ek birimin katkısı büyüyor.`
        : m.kademeler.length &&
            Math.abs(m.kademeler[0].deger - m.kademeler[2].deger) >
              Math.abs(m.ortalama.deger) * 0.15
          ? "Rakamlar seviyeye göre değişiyor gibi görünse de bu fark tesadüf olabilir. Şimdilik ortalama etkiyi esas almak daha doğru."
          : "Her ek birimin katkısı seviyeden bağımsız olarak benzer görünüyor.";

  let karar: { metin: string; ton: "iyi" | "kotu" | "notr" } | null = null;
  if (etki && toplamMaliyet !== null && toplamMaliyet > 0) {
    if (etki.alt > toplamMaliyet)
      karar = {
        metin: "Ekleyin. Büyük ihtimalle kendini öder ve kâra geçer.",
        ton: "iyi",
      };
    else if (etki.ust < toplamMaliyet)
      karar = {
        metin: "Eklemeyin. Büyük ihtimalle kendini ödemez, zarar ettirir.",
        ton: "kotu",
      };
    else
      karar = {
        metin:
          "Önce küçük bir denemeyle başlayın. Kendini ödeyip ödemeyeceği bu veriyle kesin değil.",
        ton: "notr",
      };
  }

  return (
    <Belir className="flex h-full flex-col rounded-[12px] bg-yuzey p-4 shadow-kart sm:p-6">
      <h2 className="text-[20px] font-semibold leading-snug tracking-tight">
        Bir birim daha ne getirir?
      </h2>
      <p className="mt-1 text-[15px] text-metin-2">
        {xSade} 1 arttığında {ySade} ne kadar değişiyor?
      </p>

      <div className="mt-5 grid flex-1 gap-6 lg:grid-cols-[1fr_1.15fr] 2xl:grid-cols-1 2xl:grid-rows-[auto_1fr]">
        <div>
          <div className="sayi text-[44px] font-semibold leading-none tracking-tight sm:text-[52px]">
            {isaretli(m.ortalama.deger)}
            {birim && (
              <span className="ml-2 text-[22px] font-medium text-metin-2 sm:text-[26px]">
                {birim}
              </span>
            )}
          </div>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed">
            Ortalama etki bu. <AralikYazi a={m.ortalama} birim={birim} />.{" "}
            <b>{guv.etiket}.</b>
          </p>

          {m.kademeler.length > 0 && (
            <details className="group mt-4">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[15px] font-medium text-vurgu">
                <CaretRightIcon
                  size={12}
                  weight="bold"
                  className="transition group-open:rotate-90"
                  aria-hidden
                />
                Küçük ve büyük yerlerde fark var mı?
              </summary>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {m.kademeler.map((k, i) => (
                  <Belir
                    key={k.ad}
                    sira={i + 1}
                    className="rounded-[8px] bg-dolgu-2 px-3 py-3"
                  >
                    <div data-rapor-satir>
                      <div className="text-[12px] text-metin-2">
                        {k.ad} seviyede
                        <span className="sayi"> ({yaz(k.x)})</span>
                      </div>
                      <div className="sayi mt-1 text-[20px] font-semibold tracking-tight">
                        {isaretli(k.deger)}
                      </div>
                      <div className="sayi mt-0.5 text-[11px] leading-snug text-metin-3">
                        {isaretli(k.alt)} ile {isaretli(k.ust)}
                      </div>
                    </div>
                  </Belir>
                ))}
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-metin-2">
                {egilimCumle}
              </p>
            </details>
          )}
        </div>

        <div className="rounded-[8px] bg-dolgu-2 p-4 sm:p-5">
          <h3 className="text-[17px] font-semibold tracking-tight">Tahmin</h3>
          <div className="mt-3 grid grid-cols-2 items-end gap-3">
            <SayiKutusu
              etiket={`Şu anki ${xSade.toLocaleLowerCase("tr")}`}
              deger={suAn}
              onChange={setSuAn}
            />
            <SayiKutusu etiket="Eklenecek" deger={ek} onChange={setEk} />
            <div className="col-span-2">
              <SayiKutusu
                etiket={`Kişi başı aylık maliyet, maaş ve primler dâhil${para ? ` (${para})` : ""}`}
                deger={maliyet}
                onChange={(v) => {
                  setMaliyet(v);
                  setEnIyiIstendi(false);
                }}
                ipucu={carpan > 1 ? "ör. 90.000" : "İsteğe bağlı"}
              />
            </div>
          </div>

          {etki ? (
            <div className="mt-4">
              {toplamMaliyet !== null &&
              toplamMaliyet > 0 &&
              simdikiSatis !== null ? (
                <>
                  <div className="rounded-[8px] bg-yuzey px-4 py-3.5">
                    <div className="text-[14px] leading-snug text-metin-2">
                      {yaz(artis ?? 1, 0)} kişiyi ekleyebilmeniz için ekibin{" "}
                      {ySade.toLocaleLowerCase("tr")} en az
                    </div>
                    <div className="sayi mt-1 text-[32px] font-semibold leading-tight tracking-tight">
                      {tamYaz(simdikiSatis + toplamMaliyet)}
                    </div>
                    <p className="mt-1 text-[13px] leading-snug text-metin-2">
                      olmalı. Yani şimdikinden{" "}
                      <b className="font-semibold text-metin">
                        {tamYaz(toplamMaliyet)} fazla
                      </b>
                      .
                    </p>
                  </div>
                  <div className="mt-3 space-y-0.5 text-[13px] leading-relaxed">
                    <div className="flex justify-between gap-3">
                      <span className="text-metin-2">
                        Şu an ({yaz(bas ?? 0)} kişi) tipik{" "}
                        {ySade.toLocaleLowerCase("tr")}
                      </span>
                      <span className="sayi shrink-0">
                        {tamYaz(simdikiSatis)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-metin-2">
                        Eklenecek kişilerin aylık maliyeti
                      </span>
                      <span className="sayi shrink-0">
                        +{tamYaz(toplamMaliyet)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-metin-2">
                        Verinize göre bu kişilerin getirmesi beklenen
                      </span>
                      <span className="sayi shrink-0">
                        +{tamYaz(etki.deger)}
                      </span>
                    </div>
                    {karar && (
                      <p
                        className={`pt-1 font-medium ${karar.ton === "iyi" ? "text-vurgu" : karar.ton === "kotu" ? "text-kritik" : "text-metin"}`}
                      >
                        {karar.metin}
                      </p>
                    )}
                    <p className="pt-1 text-[12px] text-metin-3">
                      “Tipik satış”, verinizde bu büyüklükteki
                      ekiplerin ortalamasıdır.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-[13px] text-metin-2">
                    Beklenen ek {ySade.toLocaleLowerCase("tr")}
                  </div>
                  <div className="sayi mt-0.5 text-[30px] font-semibold tracking-tight">
                    {isaretli(etki.deger)}
                    {birim && (
                      <span className="ml-1.5 text-[17px] font-medium text-metin-2">
                        {birim}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-metin-2">
                    <AralikYazi a={etki} birim={birim} />.
                  </p>
                  <p className="mt-2 text-[13px] text-metin-2">
                    Ekibin satışının ne kadar olması gerektiğini görmek için
                    kişi başı maliyeti yazın.
                  </p>
                </>
              )}
              {disarida && (
                <p className="mt-3 text-[13px] text-metin-2">
                  Verideki aralığın ({yaz(m.xMin)} ile {yaz(m.xMax)}) dışına
                  çıkıyorsunuz; tahmin daha belirsiz.
                </p>
              )}
            </div>
          ) : (
            <p className="mt-4 text-[13px] text-metin-2">
              Hesaplamak için şu anki değeri ve eklenecek miktarı girin.
            </p>
          )}

          <div className="mt-4 border-t border-ayrac pt-4">
            <button
              data-rapor-gizle
              onClick={() => setEnIyiIstendi(true)}
              className="bas rounded-[4px] bg-vurgu px-5 py-2 text-[15px] font-semibold text-white hover:brightness-110"
            >
              En kârlı sayıyı bul
            </button>
            {enIyiIstendi && (
              <EnKarliSonucu
                xs={xs}
                ys={ys}
                maliyet={birimMaliyet}
                suAn={bas}
                xSade={xSade}
                ySade={ySade}
                tamYaz={tamYaz}
              />
            )}
          </div>
        </div>
      </div>

      <p className="mt-4 text-[12px] leading-relaxed text-metin-3">
        Bu rakamlar mevcut kayıtlar arasındaki farklardan çıkarılır. Yeni bir
        ekleme, konum ve talep gibi diğer koşullar benzerse aynı etkiyi yaratır;
        kesin bir garanti değildir.
      </p>
    </Belir>
  );
}

function EnKarliSonucu({
  xs,
  ys,
  maliyet,
  suAn,
  xSade,
  ySade,
  tamYaz,
}: {
  xs: number[];
  ys: number[];
  maliyet: number | null;
  suAn: number | null;
  xSade: string;
  ySade: string;
  tamYaz: (v: number) => string;
}) {
  const sonuc = useMemo(
    () =>
      maliyet !== null && maliyet > 0 ? enKarliSayi(xs, ys, maliyet) : null,
    [xs, ys, maliyet],
  );
  const m = useMemo(() => marjinalGetiri(xs, ys), [xs, ys]);
  const x = xSade.toLocaleLowerCase("tr");
  const y = ySade.toLocaleLowerCase("tr");
  const tekil = x.replace(/\s+(sayısı|adedi|miktarı)$/, "");

  if (maliyet === null || maliyet <= 0 || !m) {
    return (
      <p
        className="mt-3 text-[13px] leading-relaxed text-metin-2"
        role="status"
      >
        Önce yukarıya kişi başı aylık maliyeti yazın (ör. maaş ve sigorta
        primleri dâhil 90.000).
      </p>
    );
  }
  if (!sonuc) {
    return (
      <p className="mt-3 text-[13px] text-metin-2" role="status">
        Bu veriyle hesaplanamadı.
      </p>
    );
  }

  const simdi = suAn ?? Math.round(yuzdelik(xs, 0.5));
  let ek = 0;
  let aciklama = "";
  if (sonuc.tur === "bulundu") {
    ek = Math.max(0, sonuc.sayi - simdi);
    aciklama =
      ek > 0
        ? `${ek} kişi daha alın. ${yaz(sonuc.sayi, 0)} ${tekil} sayısına kadar her yeni kişi kendini ödüyor. Bundan sonrakiler getirdiğinden fazlasına mal oluyor.`
        : `Yeni kişi almayın. Verinize göre ${yaz(sonuc.sayi, 0)} ${tekil} sonrasında yeni kişi kendini ödemiyor. Şu an ${yaz(simdi, 0)} kişisiniz.`;
  } else if (sonuc.tur === "hepsi") {
    ek = Math.max(0, sonuc.ust - simdi);
    aciklama =
      ek > 0
        ? `${ek} kişi daha alabilirsiniz. Verideki en büyük kadroya (${yaz(sonuc.ust, 0)}) kadar her yeni kişi kendini ödüyor. Daha büyük kadrolar için veri yok, o yüzden daha fazlası önerilmiyor.`
        : `Kadroyu şimdilik büyütmeyin. Zaten verideki en büyük kadrodasınız, daha ötesi için veri yok.`;
  } else if (sonuc.tur === "hic") {
    aciklama = `Yeni kişi almayın. Bir kişinin getirdiği ${y}, kendini ödemesi için gerekenin altında kalıyor.`;
  } else {
    aciklama = `Önce bir kişiyle deneyip sonucu ölçün. Bir kişinin getirdiği ${y}, gerekene çok yakın. Kâr da edebilirsiniz, zarar da. Bu veri ayırt etmeye yetmiyor.`;
  }
  const getiri = m.ortalama.deger;

  return (
    <div className="mt-3 space-y-3" role="status">
      <div className="rounded-[12px] bg-yuzey px-3 py-2.5">
        <div className="text-[13px] text-metin-2">Önerilen ek {tekil}</div>
        <div className="sayi text-[30px] font-semibold leading-tight tracking-tight">
          {ek}
          <span className="ml-1.5 text-[15px] font-medium text-metin-2">
            kişi
          </span>
        </div>
        <p className="mt-0.5 text-[13px] leading-snug text-metin-2">
          {ek === 0 ? "Şu an ek kişi almak önerilmez. " : ""}
          {aciklama}
        </p>
      </div>
      <div className="text-[13px] leading-relaxed">
        <div className="flex justify-between gap-3">
          <span className="text-metin-2">
            1 kişinin kendini ödemesi için {y} her ay en az
          </span>
          <span className="sayi shrink-0 font-semibold">
            {tamYaz(maliyet)} artmalı
          </span>
        </div>
        {ek > 1 && (
          <div className="flex justify-between gap-3">
            <span className="text-metin-2">{ek} kişi için toplam</span>
            <span className="sayi shrink-0 font-semibold">
              {tamYaz(maliyet * ek)} artmalı
            </span>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <span className="text-metin-2">Verinize göre 1 kişi ortalama</span>
          <span className="sayi shrink-0">{tamYaz(getiri)} getiriyor</span>
        </div>
      </div>
    </div>
  );
}
