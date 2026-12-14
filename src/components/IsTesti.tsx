"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowClockwiseIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  DownloadSimpleIcon,
  LinkIcon,
  LinkedinLogoIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import {
  ALANLAR,
  BOYUT,
  BOYUTLAR,
  KAYNAKLAR,
  LIKERT_ETIKET,
  SORULAR,
  soruyuUyarla,
  gucluVeGelisim,
  karsilastirmaOnerisi,
  konum,
  profilHesapla,
  referanslar,
  tipBul,
  kalibre,
  tahminiYuzdelik,
  siraCumlesi,
  TIP_DETAY,
  ARKETIPLER,
  SORU_TURU,
  tipAdi,
  kodla,
  profilSirasi,
  bilgiSonuclari,
  bilgiDegeri,
  birikimDegeri,
  beceriGucluVeGelisim,
  YETKINLIK,
  YETKINLIKLER,
  type TipId,
  type Alan,
  type Cevaplar,
  type Profil,
  type Tip,
} from "@/lib/isTesti";
import { Belir } from "./Hareket";
import { logoTuvaleCiz } from "./SP4Logo";
import { paylasilanSonuc } from "@/lib/paylasim";

/** Son test sonucu, sayfa yenilense de kalsın diye yalnızca bu tarayıcıda saklanır. */
const SAKLA = "sp4-son-sonuc";
/** c: cevaplar (bilgi sorularının cevap anahtarını yeniden göstermek için). */
type Saklanan = { p: string; a: string; c?: Cevaplar };

function sonSonucuOku() {
  try {
    const x = JSON.parse(
      localStorage.getItem(SAKLA) ?? "null",
    ) as Saklanan | null;
    const s = x ? paylasilanSonuc(x.p, x.a) : null;
    return s ? { ...s, cevaplar: x?.c } : null;
  } catch {
    return null;
  }
}

const EGRI = [0.16, 1, 0.3, 1] as const;
const KOK = "https://sp4.live";
const N = SORULAR.length;

export default function IsTesti() {
  const [alan, setAlan] = useState<Alan | null>(null);
  const [digerAcik, setDigerAcik] = useState(false);
  const [digerMetin, setDigerMetin] = useState("");
  const [adim, setAdim] = useState(0); // 0 = alan, 1..N = sorular, N+1 = sonuç
  const [cevap, setCevap] = useState<Cevaplar>({});
  const azHareket = useReducedMotion();

  const alanAdi = alan ? alan.ad : digerMetin.trim();
  const soru =
    adim >= 1 && adim <= N ? soruyuUyarla(SORULAR[adim - 1], alan?.id) : null;
  const sonucAdimi = adim > N;

  function sec(deger: number | null) {
    if (!soru) return;
    setCevap((c) => ({ ...c, [soru.id]: deger }));
    setTimeout(() => setAdim((a) => a + 1), azHareket ? 0 : 220);
  }

  function alanSec(a: Alan | null) {
    setAlan(a);
    setAdim(1);
  }

  // Kayıtlı son sonuç: yenilenince sonuç ekranı geri gelsin.
  const [kayitli, setKayitli] = useState<ReturnType<typeof sonSonucuOku>>(null);
  useEffect(() => {
    const k = sonSonucuOku();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- yalnızca ilk açılışta tarayıcıdan okunur
    if (k) setKayitli(k);
  }, []);

  // Test bitince sonucu sakla (yeni çözüm eskisinin yerine geçer).
  useEffect(() => {
    if (!sonucAdimi) return;
    const p = profilHesapla(cevap, alan?.id);
    try {
      localStorage.setItem(
        SAKLA,
        JSON.stringify({
          p: kodla(alan?.id ?? "diger", p),
          a: alan ? "" : alanAdi,
          c: cevap,
        } satisfies Saklanan),
      );
    } catch {}
  }, [sonucAdimi, cevap, alan, alanAdi]);

  const eskiSonuc = !!kayitli && adim === 0;

  function yeniden() {
    try {
      localStorage.removeItem(SAKLA);
    } catch {}
    setKayitli(null);
    setAlan(null);
    setDigerAcik(false);
    setDigerMetin("");
    setCevap({});
    setAdim(0);
  }

  return (
    <div
      className={`mx-auto w-full ${sonucAdimi || eskiSonuc ? "max-w-5xl" : "max-w-2xl"}`}
    >
      {!sonucAdimi && !eskiSonuc && (
        <div className="mb-5 h-1 overflow-hidden rounded-full bg-dolgu">
          <motion.div
            className="h-full rounded-full bg-vurgu"
            animate={{ width: `${(adim / (N + 1)) * 100}%` }}
            transition={{ duration: 0.5, ease: EGRI }}
          />
        </div>
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={sonucAdimi ? "sonuc" : eskiSonuc ? "kayitli" : adim}
          initial={azHareket ? { opacity: 0 } : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={azHareket ? { opacity: 0 } : { opacity: 0, x: -24 }}
          transition={{ duration: 0.3, ease: EGRI }}
        >
          {adim === 0 && !eskiSonuc && (
            <div className="rounded-[12px] bg-yuzey p-6 shadow-kart sm:p-8">
              <h2 className="text-[24px] font-semibold tracking-tight">
                Hangi alanda çalışıyorsun?
              </h2>
              <p className="mt-1.5 text-[15px] leading-snug text-metin-2">
                {N} soru: alanına özel durumlar ve teknik sorular, 10 iş
                becerisini ölçen karar soruları ve bugüne kadar yaptığın işler.
                Sonunda karneni, profilini ve dünyadaki yerini görürsün.
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {ALANLAR.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => alanSec(a)}
                    className={`bas flex items-center justify-between rounded-[8px] px-4 py-3 text-left text-[15px] font-medium transition-colors ${
                      alan?.id === a.id
                        ? "bg-vurgu-zemin text-vurgu"
                        : "bg-dolgu-2 hover:bg-dolgu"
                    }`}
                  >
                    {a.ad}
                    <ArrowRightIcon size={15} className="text-metin-3" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setDigerAcik(true)}
                  className={`bas flex items-center justify-between rounded-[8px] px-4 py-3 text-left text-[15px] font-medium transition-colors ${
                    digerAcik
                      ? "bg-vurgu-zemin text-vurgu"
                      : "bg-dolgu-2 hover:bg-dolgu"
                  }`}
                >
                  Diğer
                  <ArrowRightIcon size={15} className="text-metin-3" />
                </button>
              </div>
              {digerAcik && (
                <form
                  className="mt-4 flex flex-wrap items-center gap-2.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (digerMetin.trim()) alanSec(null);
                  }}
                >
                  <input
                    autoFocus
                    value={digerMetin}
                    onChange={(e) => setDigerMetin(e.target.value)}
                    placeholder="Alanını yaz, örneğin gazetecilik"
                    aria-label="Alanını yaz"
                    maxLength={40}
                    className="min-w-0 flex-1 rounded-[12px] bg-dolgu px-4 py-3 text-[16px] outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!digerMetin.trim()}
                    className="bas flex items-center gap-1.5 rounded-[4px] bg-vurgu px-5 py-3 text-[15px] font-semibold text-white disabled:opacity-40"
                  >
                    Başla <ArrowRightIcon size={15} weight="bold" />
                  </button>
                </form>
              )}
            </div>
          )}

          {soru && (
            <div className="rounded-[12px] bg-yuzey p-6 shadow-kart sm:p-9">
              <div className="flex items-center gap-2 text-[13px] font-medium text-metin-3">
                {adim} / {N}
                <span className="rounded-full bg-vurgu-zemin px-2 py-0.5 text-[12px] text-vurgu">
                  {soru.tur === "bilgi" && "alana" in soru && soru.alana && alan
                    ? `Bilgi sorusu, ${alan.ad.toLocaleLowerCase("tr")}`
                    : soru.tur === "senaryo" && soru.yetkinlik
                      ? "Beceri sorusu"
                      : SORU_TURU[soru.tur]}
                </span>
              </div>
              <h2 className="mt-2 text-[24px] font-semibold leading-tight tracking-tight sm:text-[27px]">
                {soru.metin}
              </h2>
              {soru.tur === "secim" && soru.aciklama && (
                <p className="mt-1.5 text-[15px] text-metin-2">
                  {soru.aciklama}
                </p>
              )}

              {soru.tur === "likert" ? (
                <Likert secili={cevap[soru.id] ?? null} onSec={sec} />
              ) : soru.tur === "bilgi" ? (
                <div className="mt-6 grid gap-2">
                  {[...soru.secenekler, "Emin değilim"].map((s, i, d) => {
                    const deger = i === d.length - 1 ? -1 : i;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => sec(deger)}
                        className={`bas rounded-[8px] px-4 py-3 text-left text-[16px] leading-snug transition-colors ${
                          cevap[soru.id] === deger
                            ? "bg-vurgu text-white"
                            : deger === -1
                              ? "text-metin-2 hover:bg-dolgu-2"
                              : "bg-dolgu-2 hover:bg-dolgu"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              ) : soru.tur === "senaryo" ? (
                <div className="mt-6 grid gap-2">
                  {soru.secenekler.map((s, i) => (
                    <button
                      key={s.ad}
                      type="button"
                      onClick={() => sec(i)}
                      className={`bas rounded-[8px] px-4 py-3 text-left text-[16px] leading-snug transition-colors ${
                        cevap[soru.id] === i
                          ? "bg-vurgu text-white"
                          : "bg-dolgu-2 hover:bg-dolgu"
                      }`}
                    >
                      {s.ad}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-6 grid gap-2">
                  {soru.secenekler.map((s) => (
                    <button
                      key={s.ad}
                      type="button"
                      onClick={() => sec(s.puan)}
                      className={`bas rounded-[8px] px-4 py-3 text-left text-[16px] font-medium transition-colors ${
                        soru.id in cevap && cevap[soru.id] === s.puan
                          ? "bg-vurgu text-white"
                          : "bg-dolgu-2 hover:bg-dolgu"
                      }`}
                    >
                      {s.ad}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-7 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setAdim((a) => a - 1)}
                  className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[15px] text-metin-2 hover:bg-dolgu-2"
                >
                  <ArrowLeftIcon size={15} /> Geri
                </button>
                {soru.id in cevap && (
                  <button
                    type="button"
                    onClick={() => setAdim((a) => a + 1)}
                    className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[15px] text-vurgu hover:bg-vurgu-zemin"
                  >
                    İleri <ArrowRightIcon size={15} />
                  </button>
                )}
              </div>
            </div>
          )}

          {eskiSonuc && kayitli && (
            <SonucEkrani
              profil={kayitli.profil}
              alan={kayitli.alan}
              alanAdi={kayitli.alanAdi}
              cevaplar={kayitli.cevaplar}
              onYeniden={yeniden}
            />
          )}

          {sonucAdimi && (
            <SonucEkrani
              profil={profilHesapla(cevap, alan?.id)}
              alan={alan}
              alanAdi={alanAdi}
              cevaplar={cevap}
              onYeniden={yeniden}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Likert({
  secili,
  onSec,
}: {
  secili: number | null;
  onSec: (v: number) => void;
}) {
  const boy = [46, 38, 30, 38, 46];
  return (
    <div className="mt-8">
      <div
        role="radiogroup"
        aria-label="Ne kadar uyuyor?"
        className="flex items-center justify-between gap-2 px-1 sm:px-6"
      >
        {boy.map((b, i) => {
          const v = i + 1;
          const aktif = secili === v;
          const renk =
            i < 2 ? "var(--seri-2)" : i > 2 ? "var(--vurgu)" : "var(--metin-3)";
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={aktif}
              aria-label={LIKERT_ETIKET[i]}
              title={LIKERT_ETIKET[i]}
              onClick={() => onSec(v)}
              className="grid h-12 w-12 place-items-center rounded-full"
            >
              <span
                className="block rounded-full border-2 transition-[transform,background-color] duration-200 hover:scale-110"
                style={{
                  width: b,
                  height: b,
                  borderColor: renk,
                  background: aktif ? renk : "transparent",
                }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[13px] font-medium">
        <span style={{ color: "var(--seri-2)" }}>Bana hiç uymuyor</span>
        <span className="text-vurgu">Tam olarak ben</span>
      </div>
    </div>
  );
}

export function SonucEkrani({
  profil,
  alan,
  alanAdi,
  onYeniden,
  paylasim = false,
  cevaplar,
}: {
  profil: Profil;
  alan: Alan | null;
  alanAdi: string;
  onYeniden?: () => void;
  /** Paylaşılan linkten açıldıysa: düğmeler yerine "Sen de dene" */
  paylasim?: boolean;
  /** Varsa bilgi sorularının cevap anahtarı gösterilir (paylaşım linkinde yok). */
  cevaplar?: Cevaplar;
}) {
  const tip = tipBul(profil);
  const detay = TIP_DETAY[tip.id];
  const { guclu, gelisim } = gucluVeGelisim(profil);
  const beceri = beceriGucluVeGelisim(profil);
  const gucluListe = beceri
    ? beceri.guclu.map((y) => ({
        ad: YETKINLIK[y].ad,
        metin: YETKINLIK[y].guclu,
      }))
    : guclu.map((b) => ({ ad: BOYUT[b].ad, metin: BOYUT[b].guclu }));
  const gelisimListe = beceri
    ? beceri.gelisim.map((y) => ({
        ad: YETKINLIK[y].ad,
        metin: YETKINLIK[y].gelisim,
      }))
    : gelisim.map((b) => ({ ad: BOYUT[b].ad, metin: BOYUT[b].gelisim }));
  const [kopyalandi, setKopyalandi] = useState(false);
  const alanId = alan?.id ?? "diger";
  const paylasimLinki = `${KOK}/sonuc?p=${encodeURIComponent(kodla(alanId, profil))}${
    alan ? "" : `&a=${encodeURIComponent(alanAdi)}`
  }`;
  const sira = profilSirasi(profil).filter((id) => id !== tip.id);
  const yakinlar: { id: TipId; neden: string }[] = [
    {
      id: sira[0],
      neden: "Puanların bu profile de çok yakın.",
    },
    {
      id: sira[1],
      neden: "Zaman zaman bu profil gibi çalışırsın.",
    },
    {
      id: detay.iyiAnlasir,
      neden:
        "En iyi birlikte çalıştığın profil. Senin eksik bıraktığını tamamlar.",
    },
  ].filter(
    (y, i, d) => y.id !== tip.id && d.findIndex((z) => z.id === y.id) === i,
  );
  const bilgiler = cevaplar ? bilgiSonuclari(cevaplar, alan?.id) : null;
  const karne = karneSatirlari(profil);
  const genel = karne.reduce((t, k) => t + k.puan, 0) / karne.length;

  return (
    <div className="grid gap-4 lg:gap-5">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-5">
        <Belir className="rounded-[12px] bg-yuzey p-6 shadow-kart sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <div className="text-[13px] font-medium text-metin-3">
              Profilin, {alanAdi}
            </div>
            {onYeniden && (
              <button
                type="button"
                onClick={onYeniden}
                className="-mr-2 -mt-1.5 flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-medium text-vurgu hover:bg-vurgu-zemin"
              >
                <ArrowClockwiseIcon size={15} weight="bold" /> Tekrar çöz
              </button>
            )}
          </div>
          <h2 className="mt-1 text-[38px] font-bold leading-tight tracking-tight text-vurgu">
            {tip.ad}
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed">{detay.uzun}</p>

          <div className="mt-6 rounded-[8px] border border-ayrac p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[17px] font-semibold">Karnen</h3>
              <span className="text-[14px] text-metin-2">
                Genel not:{" "}
                <b className="sayi text-metin">
                  {notVer(genel).not} ({notVer(genel).ad})
                </b>
              </span>
            </div>
            <div className="mt-3 space-y-3">
              {karne.map((k, i) => (
                <div key={k.ad}>
                  <div className="flex items-baseline justify-between gap-3 text-[14px]">
                    <span className="font-medium">
                      {k.ad}
                      {k.ek && (
                        <span className="ml-1.5 font-normal text-metin-3">
                          {k.ek}
                        </span>
                      )}
                    </span>
                    <span className="sayi shrink-0 text-metin-2">
                      <b className="text-metin">{notVer(k.puan).not}</b>{" "}
                      {notVer(k.puan).ad}
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-dolgu">
                    <div
                      className="cubuk-yatay h-full rounded-full"
                      style={{
                        width: `${Math.max(3, k.puan)}%`,
                        background:
                          k.puan < 55 ? "var(--seri-2)" : "var(--vurgu)",
                        animationDelay: `${250 + i * 100}ms`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[12px] leading-snug text-metin-3">
              Notlar 5 üzerinden: 5 Pekiyi, 4 İyi, 3 Orta, 2 Geçer, 1
              Geliştirilmeli. Her beceri, kendi karar sorusundaki seçimin ve
              ilgili diğer cevapların birlikte değerlendirilmesiyle hesaplanır.
            </p>
          </div>

          <h3 className="mt-7 text-[17px] font-semibold">Çok iyi yaptığın</h3>
          <ul className="mt-2 space-y-2">
            {gucluListe.map((b) => (
              <li key={b.ad} className="rounded-[8px] bg-vurgu-zemin px-4 py-3">
                <div className="text-[14px] font-semibold text-vurgu">
                  {b.ad}
                </div>
                <div className="text-[15px] leading-snug">{b.metin}</div>
              </li>
            ))}
          </ul>

          <h3 className="mt-6 text-[17px] font-semibold">Geliştirebileceğin</h3>
          <ul className="mt-2 space-y-2">
            {gelisimListe.map((b) => (
              <li key={b.ad} className="rounded-[8px] bg-dolgu-2 px-4 py-3">
                <div className="text-[14px] font-semibold">{b.ad}</div>
                <div className="text-[15px] leading-snug text-metin-2">
                  {b.metin}
                </div>
              </li>
            ))}
          </ul>
        </Belir>

        <div className="flex flex-col gap-4 lg:gap-5">
          <Belir
            sira={1}
            className="rounded-[12px] bg-yuzey p-5 shadow-kart sm:p-7"
          >
            <h3 className="text-[20px] font-semibold tracking-tight">
              Dünyada neredesin?
            </h3>
            <p className="mt-1 text-[14px] text-metin-2">
              Gri noktaların üstüne gel ya da dokun: o gruba yetişmek için neyi
              geliştirmen gerektiğini gör.
            </p>
            <KonumGrafigi profil={profil} alan={alan} alanAdi={alanAdi} />
            <p className="mt-3 text-[12px] leading-snug text-metin-3">
              Açık gri noktalar grup ortalamaları, koyu noktalar o grubun en iyi
              %10&apos;u. Hepsi temsilidir, gerçek ölçüm değildir. İnsanlar
              kendini iyimser değerlendirdiği için karşılaştırmada cevapların
              biraz aşağı çekildi. Sıran, her grubun etrafındaki tahmini
              dağılıma göre hesaplandı. Grup noktalarında teknik bilgi ve iş
              geçmişi, çalışma tarzından tahmin edildi. Puanlama SP4&apos;ün
              kendi modelidir, bilimsel bir kişilik testi değildir.
            </p>
          </Belir>

          <Belir
            sira={2}
            className="rounded-[12px] bg-yuzey p-5 shadow-kart sm:p-7"
          >
            {paylasim ? (
              <>
                <h3 className="text-[20px] font-semibold tracking-tight">
                  Sen hangi profilsin?
                </h3>
                <p className="mt-1 text-[15px] text-metin-2">
                  Kendi karneni çıkar. Güçlü yanlarını ve dünyadaki yerini gör.
                </p>
                <Link
                  href="/test"
                  className="bas mt-4 inline-flex items-center gap-2 rounded-[4px] bg-vurgu px-5 py-2.5 text-[15px] font-semibold text-white"
                >
                  Sen de dene <ArrowRightIcon size={15} weight="bold" />
                </Link>
              </>
            ) : (
              <>
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(paylasimLinki)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bas flex items-center gap-2 rounded-[4px] bg-vurgu px-5 py-2.5 text-[15px] font-semibold text-white"
                  >
                    <LinkedinLogoIcon size={17} weight="fill" />
                    LinkedIn&apos;de paylaş
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(paylasimLinki);
                      setKopyalandi(true);
                      setTimeout(() => setKopyalandi(false), 2000);
                    }}
                    className="bas flex items-center gap-2 rounded-[4px] bg-vurgu-zemin px-5 py-2.5 text-[15px] font-semibold text-vurgu"
                  >
                    <LinkIcon size={16} weight="bold" />
                    {kopyalandi ? "Kopyalandı" : "Linki kopyala"}
                  </button>
                  <button
                    type="button"
                    onClick={() => gorselIndir(profil, tip, alanAdi)}
                    className="bas flex items-center gap-2 rounded-full bg-dolgu-2 px-5 py-2.5 text-[15px] font-semibold hover:bg-dolgu"
                  >
                    <DownloadSimpleIcon size={16} weight="bold" />
                    Görseli indir
                  </button>
                </div>
                <p className="mt-2 text-[12px] leading-snug text-metin-3">
                  LinkedIn gönderinde sonucunun görseli (profilin ve grafiğin)
                  önizleme olarak çıkar. Linke tıklayan herkes senin sonuç
                  sayfanı görür.
                </p>
                {onYeniden && (
                  <button
                    type="button"
                    onClick={onYeniden}
                    className="mt-3 rounded-full px-3 py-1.5 text-[14px] text-metin-2 hover:bg-dolgu-2"
                  >
                    Tekrar çöz
                  </button>
                )}
              </>
            )}
            {alan?.satis && (
              <div className="mt-5 border-t border-ayrac pt-3">
                <h4 className="text-[13px] font-semibold text-metin-2">
                  Satış noktalarında dikkate alınan kaynaklar
                </h4>
                <ul className="mt-1 space-y-1 text-[12px] leading-snug text-metin-3">
                  {KAYNAKLAR.map((k) => (
                    <li key={k.url}>
                      <a
                        href={k.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-vurgu hover:underline"
                      >
                        {k.ad}
                      </a>
                      . {k.aciklama}.
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-3 text-[12px] text-metin-3">
              Cevaplar tarayıcıda işlenir, hiçbir yere kaydedilmez. Paylaşım
              linkinde sadece puanlar bulunur, isim yoktur.
            </p>
          </Belir>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:gap-5 xl:grid-cols-3">
        <Belir sira={3} className="rounded-[12px] bg-yuzey p-6 shadow-kart">
          <h3 className="text-[19px] font-semibold tracking-tight">
            Şimdi yapabileceklerin
          </h3>
          <ol className="mt-3 space-y-3">
            {detay.simdi.map((m, i) => (
              <li key={m} className="flex gap-3 text-[15px] leading-snug">
                <span className="sayi grid h-6 w-6 shrink-0 place-items-center rounded-full bg-vurgu-zemin text-[13px] font-semibold text-vurgu">
                  {i + 1}
                </span>
                {m}
              </li>
            ))}
          </ol>
        </Belir>

        <Belir sira={4} className="rounded-[12px] bg-yuzey p-6 shadow-kart">
          <h3 className="text-[19px] font-semibold tracking-tight">
            Gelecekte sana yakışan yollar
          </h3>
          <ul className="mt-3 space-y-3">
            {detay.gelecek.map((g) => (
              <li key={g.ad}>
                <div className="text-[15px] font-semibold">{g.ad}</div>
                <div className="text-[14px] leading-snug text-metin-2">
                  {g.neden}
                </div>
              </li>
            ))}
          </ul>
        </Belir>

        <Belir sira={5} className="rounded-[12px] bg-yuzey p-6 shadow-kart">
          <h3 className="text-[19px] font-semibold tracking-tight">
            Başkalarıyla çalışırken
          </h3>
          <p className="mt-3 text-[15px] leading-relaxed">{detay.ekip}</p>
        </Belir>

        <Belir sira={6} className="rounded-[12px] bg-yuzey p-6 shadow-kart">
          <h3 className="text-[19px] font-semibold tracking-tight">
            Dikkat etmen gerekenler
          </h3>
          <ul className="mt-3 space-y-2.5">
            {detay.dikkat.map((d) => (
              <li
                key={d}
                className="rounded-[12px] bg-dolgu-2 px-3.5 py-2.5 text-[15px] leading-snug"
              >
                {d}
              </li>
            ))}
          </ul>
        </Belir>

        <Belir
          sira={7}
          className="rounded-[12px] bg-yuzey p-6 shadow-kart md:col-span-2 xl:col-span-2"
        >
          <h3 className="text-[19px] font-semibold tracking-tight">
            Sana yakın profiller
          </h3>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {yakinlar.map((y) => (
              <div key={y.id} className="rounded-[8px] bg-dolgu-2 px-4 py-3">
                <div className="text-[17px] font-semibold text-vurgu">
                  {tipAdi(y.id)}
                </div>
                <div className="mt-0.5 text-[14px] leading-snug text-metin-2">
                  {y.neden}
                </div>
                <div className="mt-1.5 text-[13px] leading-snug">
                  {ARKETIPLER.find((a) => a.id === y.id)?.aciklama}
                </div>
              </div>
            ))}
          </div>
        </Belir>

        {bilgiler && (
          <Belir
            sira={8}
            className="rounded-[12px] bg-yuzey p-6 shadow-kart md:col-span-2 xl:col-span-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[19px] font-semibold tracking-tight">
                Bilgi soruların
              </h3>
              <span className="text-[14px] text-metin-2">
                {bilgiler.length} sorudan{" "}
                <b className="text-metin">
                  {bilgiler.filter((b) => b.dogruMu).length}
                </b>{" "}
                doğru
              </span>
            </div>
            <ul className="mt-3 grid gap-2.5 lg:grid-cols-2">
              {bilgiler.map(({ soru, cevap, dogruMu }) => (
                <li
                  key={soru.id}
                  className="rounded-[8px] bg-dolgu-2 px-4 py-3 text-[14px] leading-snug"
                >
                  <div className="flex gap-2">
                    {dogruMu ? (
                      <CheckCircleIcon
                        size={18}
                        weight="fill"
                        className="mt-px shrink-0 text-vurgu"
                      />
                    ) : (
                      <XCircleIcon
                        size={18}
                        weight="fill"
                        className="mt-px shrink-0"
                        style={{ color: "var(--seri-2)" }}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-medium">{soru.metin}</div>
                      {!dogruMu && (
                        <div className="mt-1 text-metin-2">
                          Senin cevabın:{" "}
                          {cevap === null || cevap < 0
                            ? "Emin değilim"
                            : soru.secenekler[cevap]}
                        </div>
                      )}
                      <div className="mt-1">
                        Doğru cevap: <b>{soru.secenekler[soru.dogru]}</b>
                      </div>
                      <div className="mt-1 text-metin-2">{soru.aciklama}</div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Belir>
        )}

        <Belir
          sira={9}
          className="rounded-[12px] bg-yuzey p-6 shadow-kart md:col-span-2 xl:col-span-3"
        >
          <h3 className="text-[19px] font-semibold tracking-tight">
            12 profilin hepsi
          </h3>
          <p className="mt-1 text-[14px] text-metin-2">
            Her alanda aynı 12 profil var. Seninki mavi.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {ARKETIPLER.map((a) => (
              <div
                key={a.id}
                className={`rounded-[8px] px-4 py-3 ${
                  a.id === tip.id ? "bg-vurgu text-white" : "bg-dolgu-2"
                }`}
              >
                <div className="text-[15px] font-semibold">{a.ad}</div>
                <div
                  className={`mt-0.5 text-[13px] leading-snug ${
                    a.id === tip.id ? "text-white/85" : "text-metin-2"
                  }`}
                >
                  {a.aciklama}
                </div>
              </div>
            ))}
          </div>
        </Belir>
      </div>
    </div>
  );
}

/** Karne notu, 5 üzerinden. */
function notVer(puan: number): { not: number; ad: string } {
  if (puan >= 85) return { not: 5, ad: "Pekiyi" };
  if (puan >= 70) return { not: 4, ad: "İyi" };
  if (puan >= 55) return { not: 3, ad: "Orta" };
  if (puan >= 40) return { not: 2, ad: "Geçer" };
  return { not: 1, ad: "Geliştirilmeli" };
}

/**
 * Karnedeki satırlar: 10 iş becerisi ve iş geçmişi. Eski paylaşım linklerinde
 * beceri puanı yok; onlarda beş çalışma boyutu ve iş bilgisi gösterilir.
 */
function karneSatirlari(
  p: Profil,
): { ad: string; puan: number; ek?: string }[] {
  const y = p.yetkinlik;
  const satirlar: { ad: string; puan: number; ek?: string }[] = y
    ? YETKINLIKLER.map((t) => ({ ad: t.ad, puan: y[t.id] }))
    : BOYUTLAR.map((b) => ({ ad: BOYUT[b].ad, puan: p.boyut[b] }));
  if (!y && p.bilgi !== null)
    satirlar.push({ ad: "İş bilgisi", puan: bilgiDegeri(p) });
  if (p.birikim !== null)
    satirlar.push({
      ad: "İş geçmişi",
      puan: birikimDegeri(p),
      ek: "liderlik, rol, yürüttüğün işler",
    });
  return satirlar;
}

const MAX = 100;

type Etiket = { x: number; y: number; hiza: "start" | "end" | "middle" };
type Kutu = { x1: number; y1: number; x2: number; y2: number };

/** Etiketleri sağ, sol, üst, alt sırasıyla dener; çakışan yerleşimi atlar. */
function etiketYerlestir(
  sen: { x: number; y: number; genislik: number },
  noktalar: { x: number; y: number; genislik: number }[],
  sagSinir: number,
  solSinir: number,
): (Etiket | null)[] {
  const dolu: Kutu[] = [
    {
      x1: sen.x - 11,
      y1: sen.y - 11,
      x2: sen.x + 14 + sen.genislik,
      y2: sen.y + 11,
    },
    ...noktalar.map((n) => ({
      x1: n.x - 7,
      y1: n.y - 7,
      x2: n.x + 7,
      y2: n.y + 7,
    })),
  ];
  const cakisir = (k: Kutu) =>
    k.x1 < solSinir ||
    k.x2 > sagSinir ||
    dolu.some((d) => k.x1 < d.x2 && k.x2 > d.x1 && k.y1 < d.y2 && k.y2 > d.y1);
  return noktalar.map((n) => {
    const g = n.genislik;
    if (g <= 0) return null;
    const adaylar: [Etiket, Kutu][] = [
      [
        { x: n.x + 10, y: n.y + 4, hiza: "start" },
        { x1: n.x + 9, y1: n.y - 7, x2: n.x + 10 + g, y2: n.y + 7 },
      ],
      [
        { x: n.x - 10, y: n.y + 4, hiza: "end" },
        { x1: n.x - 10 - g, y1: n.y - 7, x2: n.x - 9, y2: n.y + 7 },
      ],
      [
        { x: n.x, y: n.y - 12, hiza: "middle" },
        { x1: n.x - g / 2, y1: n.y - 23, x2: n.x + g / 2, y2: n.y - 9 },
      ],
      [
        { x: n.x, y: n.y + 21, hiza: "middle" },
        { x1: n.x - g / 2, y1: n.y + 9, x2: n.x + g / 2, y2: n.y + 23 },
      ],
    ];
    for (const [e, k] of adaylar)
      if (!cakisir(k)) {
        dolu.push(k);
        return e;
      }
    return null;
  });
}

function KonumGrafigi({
  profil,
  alan,
  alanAdi,
}: {
  profil: Profil;
  alan: Alan | null;
  alanAdi: string;
}) {
  const [secili, setSecili] = useState<number | null>(null);
  const [bolge, setBolge] = useState<string | null>(null);
  const tumu = referanslar(alan, alanAdi || "Alanın");
  const bolgeler = [
    ...new Set(tumu.filter((r) => !r.ozel).map((r) => r.bolge)),
  ];
  const refs = tumu.filter((r) => r.ozel || !bolge || r.bolge === bolge);
  const senP = kalibre(profil);
  const sen = konum(senP);
  const toplam = (k: { x: number; y: number }) => k.x + k.y;
  const ortalamalar = refs.filter((r) => !r.ozel && !r.ust);
  const enIyiGruplar = refs.filter((r) => r.ust);
  const onundeOrt = ortalamalar.filter(
    (r) => toplam(konum(r.profil)) < toplam(sen),
  ).length;
  const onundeUst = enIyiGruplar.filter(
    (r) => toplam(konum(r.profil)) < toplam(sen),
  ).length;
  const yuzdelik = tahminiYuzdelik(senP, refs);
  const enYakin = refs.reduce(
    (en, r, i) => {
      if (r.ozel) return en;
      const k = konum(r.profil);
      const d = Math.hypot(k.x - sen.x, k.y - sen.y);
      return d < en.d ? { i, d } : en;
    },
    { i: -1, d: Infinity },
  ).i;
  const W = 560;
  const H = 400;
  const sol = 44;
  const alt = 40;
  const ust = 14;
  const sag = 14;
  const hepsi = [sen, ...refs.map((r) => konum(r.profil))];
  const altSinir = (d: number[]) =>
    Math.max(0, Math.floor((Math.min(...d) - 6) / 10) * 10);
  const xMin = altSinir(hepsi.map((k) => k.x));
  const yMin = altSinir(hepsi.map((k) => k.y));
  const sx = (v: number) =>
    sol +
    ((Math.min(MAX, Math.max(xMin, v)) - xMin) / (MAX - xMin)) *
      (W - sol - sag);
  const sy = (v: number) =>
    H -
    alt -
    ((Math.min(MAX, Math.max(yMin, v)) - yMin) / (MAX - yMin)) *
      (H - alt - ust);
  const xIzgara = Array.from(
    { length: (MAX - xMin) / 10 + 1 },
    (_, i) => xMin + i * 10,
  );
  const yIzgara = Array.from(
    { length: (MAX - yMin) / 10 + 1 },
    (_, i) => yMin + i * 10,
  );
  const etiketler = etiketYerlestir(
    { x: sx(sen.x), y: sy(sen.y), genislik: 30 },
    refs.map((r) => {
      const k = konum(r.profil);
      const yazili = r.ozel || refs.indexOf(r) === enYakin;
      return {
        x: sx(k.x),
        y: sy(k.y),
        genislik: yazili ? r.kisa.length * 6.3 : 0,
      };
    }),
    W - sag,
    sol,
  );
  const sec = secili !== null ? refs[secili] : null;
  const secK = sec ? konum(sec.profil) : null;

  return (
    <div className="mt-4">
      <p className="text-[17px] leading-snug">
        <b>{siraCumlesi(yuzdelik)}</b>
      </p>
      <p className="mt-1 text-[14px] leading-snug text-metin-2">
        {ortalamalar.length} ortalama grubun {onundeOrt} tanesinin,{" "}
        {enIyiGruplar.length} en iyiler grubunun {onundeUst} tanesinin
        önündesin.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[null, ...bolgeler].map((b) => (
          <button
            key={b ?? "hepsi"}
            type="button"
            aria-pressed={bolge === b}
            onClick={() => {
              setSecili(null);
              setBolge(b);
            }}
            className={`rounded-full px-3 py-1 text-[13px] font-medium transition-colors ${
              bolge === b
                ? "bg-metin text-yuzey"
                : "bg-dolgu-2 text-metin-2 hover:bg-dolgu"
            }`}
          >
            {b ?? "Tüm dünya"}
          </button>
        ))}
      </div>
      <div className="relative mt-3" onMouseLeave={() => setSecili(null)}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full select-none"
          role="img"
          aria-label="Senin konumun ve referans grupları"
          fontFamily="-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
        >
          {yIzgara.map((g) => (
            <g key={`y${g}`}>
              <line
                x1={sol}
                x2={W - sag}
                y1={sy(g)}
                y2={sy(g)}
                stroke="var(--ayrac)"
              />
              <text
                x={sol - 8}
                y={sy(g) + 4}
                textAnchor="end"
                fontSize={11}
                fill="var(--metin-3)"
              >
                {g}
              </text>
            </g>
          ))}
          {xIzgara.map((g) => (
            <g key={`x${g}`}>
              <line
                x1={sx(g)}
                x2={sx(g)}
                y1={ust}
                y2={H - alt}
                stroke="var(--ayrac)"
              />
              <text
                x={sx(g)}
                y={H - alt + 16}
                textAnchor="middle"
                fontSize={11}
                fill="var(--metin-3)"
              >
                {g}
              </text>
            </g>
          ))}
          <text
            x={(sol + W - sag) / 2}
            y={H - 6}
            textAnchor="middle"
            fontSize={12}
            fill="var(--metin-2)"
          >
            Sonuçların (hedef, iş geçmişi, teknik bilgi, deneyim) →
          </text>
          <text
            transform={`translate(13 ${(ust + H - alt) / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize={12}
            fill="var(--metin-2)"
          >
            Çalışma tarzın (ilişki, düzen, öğrenme, dayanıklılık) →
          </text>

          {refs.map((r, i) => {
            const k = konum(r.profil);
            const aktif = secili === i;
            return (
              <g
                key={r.ad}
                className="nokta-gir cursor-pointer"
                style={{ animationDelay: `${250 + Math.min(i * 25, 900)}ms` }}
                onMouseEnter={() => setSecili(i)}
                onClick={() => setSecili(aktif ? null : i)}
                tabIndex={0}
                onFocus={() => setSecili(i)}
                onBlur={() => setSecili(null)}
                role="button"
                aria-label={r.ad}
              >
                <circle cx={sx(k.x)} cy={sy(k.y)} r={9} fill="transparent" />
                {etiketler[i] && (
                  <text
                    x={etiketler[i]!.x}
                    y={etiketler[i]!.y}
                    textAnchor={etiketler[i]!.hiza}
                    fontSize={11.5}
                    fontWeight={aktif ? 600 : 400}
                    fill={aktif ? "var(--metin)" : "var(--metin-2)"}
                  >
                    {r.kisa}
                  </text>
                )}
                <circle
                  cx={sx(k.x)}
                  cy={sy(k.y)}
                  r={aktif ? 7.5 : r.ozel ? 6.5 : 5}
                  fill={
                    aktif
                      ? "var(--metin)"
                      : r.ust
                        ? "var(--metin-2)"
                        : "var(--metin-3)"
                  }
                  fillOpacity={r.ust && !aktif && !r.ozel ? 0.55 : 1}
                  stroke="var(--yuzey)"
                  strokeWidth={2}
                />
              </g>
            );
          })}

          <g className="nokta-gir" style={{ animationDelay: "800ms" }}>
            <circle
              cx={sx(sen.x)}
              cy={sy(sen.y)}
              r={10}
              fill="var(--vurgu)"
              className="vurgu-nabiz"
            />
            <circle
              cx={sx(sen.x)}
              cy={sy(sen.y)}
              r={9}
              fill="var(--vurgu)"
              stroke="var(--yuzey)"
              strokeWidth={2.5}
            />
            <text
              x={sx(sen.x) + (sen.x > 85 ? -14 : 14)}
              y={sy(sen.y) + 5}
              textAnchor={sen.x > 85 ? "end" : "start"}
              fontSize={15}
              fontWeight={700}
              fill="var(--vurgu)"
            >
              Sen
            </text>
          </g>
        </svg>

        {sec && secK && (
          <div
            className="pointer-events-none absolute z-10 w-[240px] rounded-[8px] bg-yuzey p-3 text-[13px] leading-snug shadow-[0_8px_30px_rgba(0,0,0,0.16)] ring-1 ring-ayrac"
            style={{
              left: `clamp(0px, calc(${(sx(secK.x) / W) * 100}% - 120px), calc(100% - 240px))`,
              top:
                sy(secK.y) < H / 2
                  ? `calc(${(sy(secK.y) / H) * 100}% + 16px)`
                  : undefined,
              bottom:
                sy(secK.y) >= H / 2
                  ? `calc(${100 - (sy(secK.y) / H) * 100}% + 16px)`
                  : undefined,
            }}
          >
            <div className="font-semibold">{sec.ad}</div>
            <div className="text-[11px] text-metin-3">
              {sec.ust ? "En iyiler, temsili konum" : "Temsili konum"}
            </div>
            <div className="mt-1.5">
              {karsilastirmaOnerisi(senP, sec.profil)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** LinkedIn gönderisine uygun (1200x627) SP4 logolu sonuç görseli üretir. */
function gorselIndir(profil: Profil, tip: Tip, alanAdi: string) {
  const W = 1200;
  const H = 627;
  const c = document.createElement("canvas");
  c.width = W * 2;
  c.height = H * 2;
  const g = c.getContext("2d");
  if (!g) return;
  g.scale(2, 2);
  const font = (w: number, px: number) =>
    `${w} ${px}px -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;

  g.fillStyle = "#f7f7f8";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.roundRect(40, 40, W - 80, H - 80, 28);
  g.fill();

  logoTuvaleCiz(g, 80, 74, 34, "#1d1d1f");

  g.fillStyle = "#8e8e93";
  g.font = font(500, 20);
  g.textAlign = "right";
  g.fillText(alanAdi, W - 80, 104);
  g.textAlign = "left";

  g.fillStyle = "#6e6e73";
  g.font = font(500, 22);
  g.fillText("İşinde ne kadar iyisin? Profilim:", 80, 170);
  g.fillStyle = "#007aff";
  g.font = font(800, 58);
  g.fillText(tip.ad, 80, 232);
  g.fillStyle = "#1d1d1f";
  g.font = font(400, 20);
  satirlaraBol(g, tip.aciklama, 470).forEach((s, i) =>
    g.fillText(s, 80, 280 + i * 28),
  );

  const bx = 620;
  const bw = W - 80 - bx;
  BOYUTLAR.forEach((b, i) => {
    const y = 160 + i * 72;
    g.fillStyle = "#1d1d1f";
    g.font = font(600, 20);
    g.fillText(BOYUT[b].ad, bx, y);
    g.textAlign = "right";
    g.font = font(700, 20);
    g.fillText(String(Math.round(profil.boyut[b])), W - 80, y);
    g.textAlign = "left";
    g.fillStyle = "rgba(118,118,128,0.14)";
    g.beginPath();
    g.roundRect(bx, y + 14, bw, 12, 6);
    g.fill();
    g.fillStyle = "#007aff";
    g.beginPath();
    g.roundRect(bx, y + 14, Math.max(12, (profil.boyut[b] / 100) * bw), 12, 6);
    g.fill();
  });

  g.fillStyle = "#8e8e93";
  g.font = font(500, 18);
  g.fillText("Sen hangisisin? sp4.live/test", 80, H - 66);

  c.toBlob((bl) => {
    if (!bl) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(bl);
    a.download = "sp4-profilim.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "image/png");
}

function satirlaraBol(
  g: CanvasRenderingContext2D,
  metin: string,
  genislik: number,
): string[] {
  const kelimeler = metin.split(" ");
  const satirlar: string[] = [];
  let s = "";
  for (const k of kelimeler) {
    const deneme = s ? `${s} ${k}` : k;
    if (g.measureText(deneme).width > genislik && s) {
      satirlar.push(s);
      s = k;
    } else s = deneme;
  }
  if (s) satirlar.push(s);
  return satirlar.slice(0, 4);
}
