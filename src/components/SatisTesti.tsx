"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  DownloadSimpleIcon,
  LinkedinLogoIcon,
} from "@phosphor-icons/react";
import {
  SEKTORLER,
  SORULAR,
  baslikCumlesi,
  degerlendir,
  sorularFor,
  type Sektor,
  type SoruId,
  type Sonuc,
} from "@/lib/satisKiyas";
import { sayiOku } from "@/lib/veri";
import { Belir } from "./Hareket";
import { SP4_YOL } from "./SP4Logo";

const EGRI = [0.16, 1, 0.3, 1] as const;
const SITE = "https://sp4.live/test";

export default function SatisTesti() {
  const [sektor, setSektor] = useState<Sektor | null>(null);
  const [adim, setAdim] = useState(0); // 0 = sektör, 1..n = sorular, n+1 = sonuç
  const [cevap, setCevap] = useState<Partial<Record<SoruId, number>>>({});
  const [taslak, setTaslak] = useState("");
  const azHareket = useReducedMotion();

  const sorular = sektor ? sorularFor(sektor) : [];
  const n = sorular.length;
  const sonucAdimi = sektor !== null && adim > n;
  const soru = adim >= 1 && adim <= n ? SORULAR[sorular[adim - 1]] : null;

  function ileri(deger?: number) {
    if (soru) {
      const v = deger ?? sayiOku(taslak);
      if (v === null || v < soru.min || v > soru.max) return;
      setCevap((c) => ({ ...c, [soru.id]: v }));
    }
    const sonraki = adim + 1;
    setAdim(sonraki);
    const sId = sorular[sonraki - 1];
    setTaslak(sId && cevap[sId] !== undefined ? String(cevap[sId]) : "");
  }

  function geri() {
    const onceki = adim - 1;
    setAdim(onceki);
    const sId = sorular[onceki - 1];
    setTaslak(sId && cevap[sId] !== undefined ? String(cevap[sId]) : "");
  }

  function yeniden() {
    setSektor(null);
    setCevap({});
    setTaslak("");
    setAdim(0);
  }

  const gecerli = (() => {
    if (!soru) return false;
    const v = sayiOku(taslak);
    return v !== null && v >= soru.min && v <= soru.max;
  })();

  const sonuclar = sonucAdimi && sektor ? degerlendir(sektor, cevap) : [];

  return (
    <div className="mx-auto w-full max-w-2xl">
      {!sonucAdimi && (
        <div className="mb-5 h-1 overflow-hidden rounded-full bg-dolgu">
          <motion.div
            className="h-full rounded-full bg-vurgu"
            animate={{ width: `${(adim / Math.max(1, n + 1)) * 100}%` }}
            transition={{ duration: 0.5, ease: EGRI }}
          />
        </div>
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={sonucAdimi ? "sonuc" : adim}
          initial={azHareket ? { opacity: 0 } : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={azHareket ? { opacity: 0 } : { opacity: 0, x: -24 }}
          transition={{ duration: 0.35, ease: EGRI }}
        >
          {adim === 0 && (
            <div className="rounded-[22px] bg-yuzey p-6 shadow-kart sm:p-8">
              <h2 className="text-[24px] font-semibold tracking-tight">
                Hangi sektörde satış yapıyorsun?
              </h2>
              <div className="mt-5 grid gap-2.5">
                {SEKTORLER.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSektor(s.id);
                      setCevap({});
                      setTaslak("");
                      setAdim(1);
                    }}
                    className={`bas flex items-center justify-between rounded-[14px] px-4 py-3.5 text-left text-[16px] font-medium transition-colors ${
                      sektor === s.id
                        ? "bg-vurgu-zemin text-vurgu"
                        : "bg-dolgu-2 hover:bg-dolgu"
                    }`}
                  >
                    {s.ad}
                    <ArrowRightIcon size={16} className="text-metin-3" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {soru && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ileri();
              }}
              className="rounded-[22px] bg-yuzey p-6 shadow-kart sm:p-8"
            >
              <div className="text-[13px] font-medium text-metin-3">
                Soru {adim} / {n}
              </div>
              <h2 className="mt-1 text-[24px] font-semibold leading-tight tracking-tight">
                {soru.soru}
              </h2>
              <p className="mt-1.5 text-[15px] text-metin-2">{soru.aciklama}</p>
              <div className="mt-5 flex items-center gap-3">
                <input
                  autoFocus
                  inputMode="decimal"
                  value={taslak}
                  onChange={(e) => setTaslak(e.target.value)}
                  aria-label={soru.soru}
                  className="sayi w-36 rounded-[12px] bg-dolgu px-4 py-3 text-[24px] font-semibold outline-none"
                />
                <span className="text-[17px] text-metin-2">{soru.birim}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {soru.oneriler.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => ileri(o)}
                    className="bas rounded-full bg-dolgu-2 px-3.5 py-1.5 text-[14px] hover:bg-dolgu"
                  >
                    {soru.birim === "%" ? `%${o}` : `${o} ${soru.birim}`}
                  </button>
                ))}
              </div>
              <div className="mt-7 flex items-center justify-between">
                <button
                  type="button"
                  onClick={geri}
                  className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[15px] text-metin-2 hover:bg-dolgu-2"
                >
                  <ArrowLeftIcon size={15} /> Geri
                </button>
                <button
                  type="submit"
                  disabled={!gecerli}
                  className="bas flex items-center gap-1.5 rounded-full bg-vurgu px-5 py-2.5 text-[15px] font-semibold text-white disabled:opacity-40"
                >
                  {adim === n ? "Sonucu gör" : "Devam"}
                  <ArrowRightIcon size={15} weight="bold" />
                </button>
              </div>
            </form>
          )}

          {sonucAdimi && sektor && (
            <SonucEkrani
              sonuclar={sonuclar}
              sektorAdi={SEKTORLER.find((s) => s.id === sektor)!.ad}
              sektorNotu={SEKTORLER.find((s) => s.id === sektor)!.not}
              onYeniden={yeniden}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Cubuk({ s, sira }: { s: Sonuc; sira: number }) {
  const oran = (v: number) => `${Math.min(100, (v / s.ust) * 100)}%`;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-semibold">{s.baslik}</span>
        <span className="sayi text-[20px] font-semibold tracking-tight">
          {s.senYazi}
        </span>
      </div>
      <div className="relative mt-2 h-3 rounded-full bg-dolgu">
        <div
          className="cubuk-yatay absolute inset-y-0 left-0 rounded-full"
          style={{
            width: oran(s.sen),
            background: s.ustunde ? "var(--vurgu)" : "var(--seri-2)",
            animationDelay: `${200 + sira * 120}ms`,
          }}
        />
        <div
          className="absolute -inset-y-1.5 w-[2px] rounded bg-metin"
          style={{ left: oran(s.ortalama) }}
          aria-hidden
        />
        {s.enIyi && (
          <div
            className="absolute -inset-y-1.5 w-[2px] rounded bg-metin-3"
            style={{ left: oran(s.enIyi.deger) }}
            aria-hidden
          />
        )}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-4 text-[12px] text-metin-2">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-[2px] bg-metin" />
          {s.ortalamaYazi}
        </span>
        {s.enIyi && (
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-[2px] bg-metin-3" />
            {s.enIyi.yazi}
          </span>
        )}
        {s.azIyi && <span>Kısa olan daha iyi</span>}
      </div>
      <p className="mt-2 text-[15px] leading-snug">{s.cumle}</p>
      {s.not && <p className="mt-0.5 text-[12px] text-metin-3">{s.not}</p>}
    </div>
  );
}

function SonucEkrani({
  sonuclar,
  sektorAdi,
  sektorNotu,
  onYeniden,
}: {
  sonuclar: Sonuc[];
  sektorAdi: string;
  sektorNotu?: string;
  onYeniden: () => void;
}) {
  const baslik = baslikCumlesi(sonuclar);
  const kaynaklar = [
    ...new Map(sonuclar.map((s) => [s.kaynak.url, s.kaynak])).values(),
  ];
  const paylasimMetni = `SP4 satışçı testinde ${baslik.toLocaleLowerCase("tr")}. Sen neredesin? ${SITE}`;

  return (
    <div className="rounded-[22px] bg-yuzey p-6 shadow-kart sm:p-8">
      <div className="text-[13px] font-medium text-metin-3">{sektorAdi}</div>
      <h2 className="mt-1 text-[28px] font-bold leading-tight tracking-tight">
        {baslik}
      </h2>
      {sektorNotu && (
        <p className="mt-1.5 text-[13px] text-metin-2">{sektorNotu}</p>
      )}

      <div className="mt-6 space-y-7">
        {sonuclar.map((s, i) => (
          <Belir key={s.id} sira={i + 1}>
            <Cubuk s={s} sira={i} />
          </Belir>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => gorselIndir(sonuclar, baslik, sektorAdi)}
          className="bas flex items-center gap-2 rounded-full bg-vurgu px-5 py-2.5 text-[15px] font-semibold text-white"
        >
          <DownloadSimpleIcon size={16} weight="bold" />
          Sonuç görselini indir
        </button>
        <a
          href={`https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(paylasimMetni)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="bas flex items-center gap-2 rounded-full bg-vurgu-zemin px-5 py-2.5 text-[15px] font-semibold text-vurgu"
        >
          <LinkedinLogoIcon size={17} weight="fill" />
          LinkedIn&apos;de paylaş
        </a>
        <button
          type="button"
          onClick={onYeniden}
          className="rounded-full px-4 py-2.5 text-[15px] text-metin-2 hover:bg-dolgu-2"
        >
          Yeniden başla
        </button>
      </div>
      <p className="mt-2 text-[12px] text-metin-3">
        LinkedIn&apos;de paylaşırken indirdiğin görseli gönderine
        ekleyebilirsin.
      </p>

      <div className="mt-8 border-t border-ayrac pt-4">
        <h3 className="text-[13px] font-semibold text-metin-2">Kaynaklar</h3>
        <ul className="mt-1.5 space-y-1 text-[12px] leading-snug text-metin-3">
          {kaynaklar.map((k) => (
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
        <p className="mt-2 text-[12px] text-metin-3">
          Cevapların sadece tarayıcında işlenir, hiçbir yere gönderilmez.
        </p>
      </div>
    </div>
  );
}

/** LinkedIn gönderisine uygun (1200x627) SP4 logolu sonuç görseli üretir. */
function gorselIndir(sonuclar: Sonuc[], baslik: string, sektorAdi: string) {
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

  // Logo
  const yol = new Path2D(SP4_YOL);
  g.save();
  g.translate(80, 74);
  g.scale(0.3, 0.3);
  g.fillStyle = "#1d1d1f";
  g.fill(yol, "evenodd");
  g.restore();

  g.fillStyle = "#8e8e93";
  g.font = font(500, 20);
  g.textAlign = "right";
  g.fillText(sektorAdi, W - 80, 104);
  g.textAlign = "left";

  g.fillStyle = "#1d1d1f";
  g.font = font(700, 40);
  satirlaraBol(g, baslik, W - 160).forEach((s, i) =>
    g.fillText(s, 80, 180 + i * 48),
  );

  const bas = 250;
  const satirH = Math.min(115, (H - bas - 95) / Math.max(1, sonuclar.length));
  sonuclar.forEach((s, i) => {
    const y = bas + i * satirH;
    g.fillStyle = "#1d1d1f";
    g.font = font(600, 22);
    g.fillText(s.baslik, 80, y);
    g.textAlign = "right";
    g.font = font(700, 26);
    g.fillText(s.senYazi, W - 80, y);
    g.textAlign = "left";
    const bx = 80;
    const bw = W - 160;
    const by = y + 16;
    g.fillStyle = "rgba(118,118,128,0.14)";
    g.beginPath();
    g.roundRect(bx, by, bw, 14, 7);
    g.fill();
    g.fillStyle = s.ustunde ? "#007aff" : "#ff9500";
    g.beginPath();
    g.roundRect(bx, by, Math.max(14, Math.min(1, s.sen / s.ust) * bw), 14, 7);
    g.fill();
    const ox = bx + Math.min(1, s.ortalama / s.ust) * bw;
    g.fillStyle = "#1d1d1f";
    g.fillRect(ox - 1.5, by - 6, 3, 26);
    g.fillStyle = "#6e6e73";
    g.font = font(400, 16);
    g.fillText(s.ortalamaYazi, bx, by + 40);
  });

  g.fillStyle = "#8e8e93";
  g.font = font(500, 18);
  g.fillText("Sen neredesin? sp4.live/test", 80, H - 66);

  c.toBlob((b) => {
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "sp4-satisci-sonucum.png";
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
  return satirlar.slice(0, 2);
}
