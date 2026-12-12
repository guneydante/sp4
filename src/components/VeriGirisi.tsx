"use client";

import { useRef, useState } from "react";
import { dosyaOku, metinOku, ORNEK_VERI, type Tablo } from "@/lib/veri";

type Sekme = "dosya" | "elle";

const BOS_TABLO: Tablo = {
  kolonlar: ["Ad", "X", "Y"],
  satirlar: Array.from({ length: 6 }, () => ["", "", ""]),
};

export default function VeriGirisi({ onYukle }: { onYukle: (t: Tablo, kaynak: string) => void }) {
  const [sekme, setSekme] = useState<Sekme>("dosya");
  const [hata, setHata] = useState<string | null>(null);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [elle, setElle] = useState<Tablo>(BOS_TABLO);
  const dosyaRef = useRef<HTMLInputElement>(null);

  async function dosyaIsle(dosya: File | undefined) {
    if (!dosya) return;
    setHata(null);
    try {
      const t = await dosyaOku(dosya);
      if (t.satirlar.length < 3) throw new Error("Dosyada en az 3 satır veri olmalı.");
      onYukle(t, dosya.name);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Dosya okunamadı.");
    }
  }

  function hucreDegistir(s: number, k: number, deger: string) {
    setElle((t) => {
      const satirlar = t.satirlar.map((r) => [...r]);
      satirlar[s][k] = deger;
      // Son satıra yazılınca yeni boş satır ekle
      if (s === satirlar.length - 1 && deger) satirlar.push(t.kolonlar.map(() => ""));
      return { ...t, satirlar };
    });
  }

  function baslikDegistir(k: number, deger: string) {
    setElle((t) => ({ ...t, kolonlar: t.kolonlar.map((c, i) => (i === k ? deger : c)) }));
  }

  /** Excel'den kopyalanan bloğu tıklanan hücreden başlayarak yerleştirir. */
  function yapistir(e: React.ClipboardEvent, s0: number, k0: number) {
    const metin = e.clipboardData.getData("text");
    if (!metin.includes("\t") && !metin.includes("\n")) return;
    e.preventDefault();
    const bloklar = metin.replace(/\r/g, "").replace(/\n$/, "").split("\n").map((r) => r.split("\t"));
    setElle((t) => {
      const genislik = Math.max(t.kolonlar.length, k0 + Math.max(...bloklar.map((b) => b.length)));
      const kolonlar = Array.from({ length: genislik }, (_, i) => t.kolonlar[i] ?? `Kolon ${i + 1}`);
      const satirlar = t.satirlar.map((r) => Array.from({ length: genislik }, (_, i) => r[i] ?? ""));
      bloklar.forEach((b, i) => {
        const s = s0 + i;
        while (satirlar.length <= s) satirlar.push(new Array(genislik).fill(""));
        b.forEach((h, j) => (satirlar[s][k0 + j] = h.trim()));
      });
      satirlar.push(new Array(genislik).fill(""));
      return { kolonlar, satirlar };
    });
  }

  function elleAnalizEt() {
    setHata(null);
    const satirlar = elle.satirlar.filter((r) => r.some((h) => h.trim()));
    if (satirlar.length < 3) {
      setHata("Analiz için en az 3 satır doldurun.");
      return;
    }
    onYukle({ kolonlar: elle.kolonlar.map((k, i) => k.trim() || `Kolon ${i + 1}`), satirlar }, "Elle girilen veri");
  }

  const sekmeSinif = (s: Sekme) =>
    `px-4 py-2 rounded-lg text-sm font-medium transition ${
      sekme === s ? "bg-metin text-white" : "text-metin-2 hover:bg-black/5"
    }`;

  return (
    <div className="rounded-2xl bg-yuzey p-5 shadow-sm ring-1 ring-black/5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <button className={sekmeSinif("dosya")} onClick={() => setSekme("dosya")}>
          Dosya yükle
        </button>
        <button className={sekmeSinif("elle")} onClick={() => setSekme("elle")}>
          Elle gir
        </button>
        <button
          className="ml-auto px-3 py-2 text-sm text-vurgu hover:underline"
          onClick={() => onYukle(metinOku(ORNEK_VERI), "Örnek veri: şube satışları")}
        >
          Örnek veriyle dene
        </button>
      </div>

      {sekme === "dosya" ? (
        <div
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition ${
            surukleniyor ? "border-vurgu bg-blue-50" : "border-black/15 hover:border-black/30"
          }`}
          onClick={() => dosyaRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setSurukleniyor(true);
          }}
          onDragLeave={() => setSurukleniyor(false)}
          onDrop={(e) => {
            e.preventDefault();
            setSurukleniyor(false);
            dosyaIsle(e.dataTransfer.files[0]);
          }}
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-metin-2">
            <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="mt-3 font-medium">Dosyanızı buraya sürükleyin ya da tıklayıp seçin</p>
          <p className="mt-1 text-sm text-metin-2">Excel (.xlsx), CSV veya TXT. İlk satır kolon adları olmalı.</p>
          <p className="mt-1 text-xs text-metin-2">Dosyanız hiçbir sunucuya gönderilmez, yalnızca tarayıcınızda işlenir.</p>
          <input
            ref={dosyaRef}
            type="file"
            accept=".xlsx,.csv,.txt,.tsv"
            className="hidden"
            onChange={(e) => {
              dosyaIsle(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      ) : (
        <div className="mt-4">
          <p className="mb-3 text-sm text-metin-2">
            Hücrelere yazın ya da Excel&apos;den bir bloğu kopyalayıp ilk hücreye yapıştırın. Başlıkları değiştirebilirsiniz.
          </p>
          <div className="max-h-80 overflow-auto rounded-lg ring-1 ring-black/10">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 bg-zemin">
                <tr>
                  <th className="w-10 border-b border-black/10 px-2 text-xs font-normal text-metin-2">#</th>
                  {elle.kolonlar.map((k, i) => (
                    <th key={i} className="border-b border-l border-black/10 p-0">
                      <input
                        aria-label={`Kolon ${i + 1} adı`}
                        value={k}
                        onChange={(e) => baslikDegistir(i, e.target.value)}
                        className="w-full min-w-24 bg-transparent px-2 py-2 font-semibold outline-none focus:bg-blue-50"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {elle.satirlar.map((r, s) => (
                  <tr key={s}>
                    <td className="border-b border-black/5 px-2 text-center text-xs text-metin-2">{s + 1}</td>
                    {r.map((h, k) => (
                      <td key={k} className="border-b border-l border-black/5 p-0">
                        <input
                          aria-label={`Satır ${s + 1}, ${elle.kolonlar[k]}`}
                          value={h}
                          onChange={(e) => hucreDegistir(s, k, e.target.value)}
                          onPaste={(e) => yapistir(e, s, k)}
                          className="sayi w-full min-w-24 bg-transparent px-2 py-1.5 outline-none focus:bg-blue-50"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              className="rounded-lg px-3 py-2 text-sm ring-1 ring-black/10 hover:bg-black/5"
              onClick={() =>
                setElle((t) => ({
                  kolonlar: [...t.kolonlar, `Kolon ${t.kolonlar.length + 1}`],
                  satirlar: t.satirlar.map((r) => [...r, ""]),
                }))
              }
            >
              + Kolon ekle
            </button>
            <button
              className="rounded-lg px-3 py-2 text-sm ring-1 ring-black/10 hover:bg-black/5"
              onClick={() => setElle(BOS_TABLO)}
            >
              Temizle
            </button>
            <button
              className="ml-auto rounded-lg bg-vurgu px-5 py-2 text-sm font-semibold text-white hover:brightness-110"
              onClick={elleAnalizEt}
            >
              Analiz et
            </button>
          </div>
        </div>
      )}

      {hata && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          ⚠ {hata}
        </p>
      )}
    </div>
  );
}
