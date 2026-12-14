"use client";

/*
 * "Raporu indir" tıklanınca açılan küçük pencere: marka adı, marka logosu ve dönem.
 * Kapakta "<Marka> için Haftalık SP4 Analizi" yazar, logo kapağın sağ altına konur.
 * Bilgiler yalnızca bu tarayıcıda (yerel depolama) saklanır, hiçbir yere gönderilmez.
 */
import { useEffect, useRef, useState } from "react";
import { DownloadSimpleIcon, XIcon } from "@phosphor-icons/react";

export type Donem = "Haftalık" | "Aylık" | "Çeyreklik" | "Yıllık";
export const DONEMLER: Donem[] = ["Haftalık", "Aylık", "Çeyreklik", "Yıllık"];

export type MarkaBilgi = {
  ad: string;
  /** PNG veri adresi, en fazla 600 px. */
  logo: string | null;
  donem: Donem;
};

const SAKLA = "sp4-marka";

function oku(): MarkaBilgi {
  try {
    const v = JSON.parse(localStorage.getItem(SAKLA) ?? "null");
    if (v && typeof v.ad === "string")
      return {
        ad: v.ad,
        logo: typeof v.logo === "string" ? v.logo : null,
        donem: DONEMLER.includes(v.donem) ? v.donem : "Haftalık",
      };
  } catch {}
  return { ad: "", logo: null, donem: "Haftalık" };
}

/** Yüklenen logoyu (png, jpg, svg) en fazla 600 px'lik PNG'ye çevirir. */
async function logoHazirla(dosya: File): Promise<string> {
  const url = URL.createObjectURL(dosya);
  try {
    const img = await new Promise<HTMLImageElement>((ok, hata) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = hata;
      i.src = url;
    });
    const w = img.naturalWidth || 600;
    const h = img.naturalHeight || 200;
    const o = Math.min(1, 600 / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.round(w * o);
    c.height = Math.round(h * o);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function RaporAyarlari({
  hazirlaniyor,
  onIndir,
}: {
  hazirlaniyor: boolean;
  onIndir: (m: MarkaBilgi) => void;
}) {
  const [acik, setAcik] = useState(false);
  const [m, setM] = useState<MarkaBilgi>({ ad: "", logo: null, donem: "Haftalık" });
  const [hata, setHata] = useState("");
  const kutu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!acik) return;
    const dis = (e: MouseEvent) => {
      if (kutu.current && !kutu.current.contains(e.target as Node)) setAcik(false);
    };
    const tus = (e: KeyboardEvent) => e.key === "Escape" && setAcik(false);
    document.addEventListener("mousedown", dis);
    document.addEventListener("keydown", tus);
    return () => {
      document.removeEventListener("mousedown", dis);
      document.removeEventListener("keydown", tus);
    };
  }, [acik]);

  function indir() {
    const temiz = { ...m, ad: m.ad.trim() };
    try {
      localStorage.setItem(SAKLA, JSON.stringify(temiz));
    } catch {
      // Logo çok büyükse saklanamaz; indirme yine de yapılır.
    }
    setAcik(false);
    onIndir(temiz);
  }

  return (
    <div ref={kutu} className="relative">
      <button
        type="button"
        onClick={() => {
          if (!acik) setM(oku());
          setAcik(!acik);
        }}
        aria-expanded={acik}
        className="bas flex items-center gap-1.5 rounded-[4px] bg-vurgu px-3.5 py-1.5 text-[13px] font-semibold text-white hover:opacity-90"
      >
        <DownloadSimpleIcon size={14} weight="bold" aria-hidden />
        {hazirlaniyor ? "Hazırlanıyor" : "Raporu indir"}
      </button>
      {acik && (
        <div className="absolute right-0 top-full z-30 mt-2 w-[320px] rounded-[12px] border border-ayrac bg-yuzey p-4 text-left shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[15px] font-semibold">Sunumun kapağı</p>
              <p className="text-[12px] text-metin-2">
                Bu bilgiler yalnızca bu tarayıcıda saklanır.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAcik(false)}
              className="rounded-[4px] p-1 text-metin-2 hover:bg-dolgu"
            >
              <XIcon size={14} weight="bold" aria-hidden />
              <span className="sr-only">Kapat</span>
            </button>
          </div>

          <label className="block text-[12px] font-medium text-metin-2">
            Marka adı
            <input
              value={m.ad}
              onChange={(e) => setM({ ...m, ad: e.target.value })}
              placeholder="ör. Güney Mağazaları"
              maxLength={60}
              className="mt-1 block w-full rounded-[4px] border border-ayrac bg-yuzey px-2.5 py-1.5 text-[14px] text-metin outline-none focus:border-vurgu"
            />
          </label>

          <p className="mt-3 text-[12px] font-medium text-metin-2">Dönem</p>
          <div className="mt-1 grid grid-cols-4 gap-1 rounded-[6px] bg-dolgu-2 p-1">
            {DONEMLER.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setM({ ...m, donem: d })}
                className={`rounded-[4px] py-1 text-[12px] font-medium ${
                  m.donem === d ? "bg-secili text-metin shadow-[var(--secili-golge)]" : "text-metin-2"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <p className="mt-3 text-[12px] font-medium text-metin-2">
            Marka logosu (isteğe bağlı)
          </p>
          <div className="mt-1 flex items-center gap-2">
            {m.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={m.logo}
                alt="Marka logosu"
                className="h-9 max-w-[110px] rounded-[4px] border border-ayrac bg-white object-contain p-1"
              />
            )}
            <label className="bas cursor-pointer rounded-[4px] bg-vurgu-zemin px-3 py-1.5 text-[12px] font-medium text-vurgu">
              {m.logo ? "Değiştir" : "Logo seç"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    setHata("");
                    setM({ ...m, logo: await logoHazirla(f) });
                  } catch {
                    setHata("Bu dosya okunamadı. PNG ya da JPG deneyin.");
                  }
                }}
              />
            </label>
            {m.logo && (
              <button
                type="button"
                onClick={() => setM({ ...m, logo: null })}
                className="text-[12px] text-metin-2 underline"
              >
                Kaldır
              </button>
            )}
          </div>
          {hata && <p className="mt-1 text-[12px] text-kritik">{hata}</p>}

          <button
            type="button"
            onClick={indir}
            className="bas mt-4 flex w-full items-center justify-center gap-1.5 rounded-[4px] bg-vurgu py-2 text-[13px] font-semibold text-white hover:opacity-90"
          >
            <DownloadSimpleIcon size={14} weight="bold" aria-hidden />
            Sunumu indir
          </button>
        </div>
      )}
    </div>
  );
}
