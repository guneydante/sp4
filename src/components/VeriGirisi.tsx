"use client";

import { useRef, useState } from "react";
import { FileArrowUpIcon } from "@phosphor-icons/react";
import { Belir, SegmentliKontrol, SekmeGecisi } from "./Hareket";
import {
  dosyaOku,
  metinOku,
  ORNEK_VERI,
  tablolariBirlestir,
  type Tablo,
} from "@/lib/veri";

type Sekme = "dosya" | "elle";

const BOS_TABLO: Tablo = {
  kolonlar: ["Ad", "X", "Y"],
  satirlar: Array.from({ length: 6 }, () => ["", "", ""]),
};

export default function VeriGirisi({
  onYukle,
}: {
  onYukle: (t: Tablo, kaynak: string) => void;
}) {
  const [sekme, setSekme] = useState<Sekme>("dosya");
  const [hata, setHata] = useState<string | null>(null);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [elle, setElle] = useState<Tablo>(BOS_TABLO);
  const dosyaRef = useRef<HTMLInputElement>(null);

  async function dosyaIsle(liste: FileList | null | undefined) {
    const dosyalar = Array.from(liste ?? []);
    if (!dosyalar.length) return;
    setHata(null);
    try {
      const tablolar = await Promise.all(
        dosyalar.map(async (d) => {
          try {
            return await dosyaOku(d);
          } catch {
            throw new Error(`${d.name} okunamadı.`);
          }
        }),
      );
      const t =
        tablolar.length === 1
          ? tablolar[0]
          : tablolariBirlestir(
              tablolar,
              dosyalar.map((d) => d.name.replace(/\.[^.]+$/, "")),
            );
      if (t.satirlar.length < 3)
        throw new Error("Dosyada en az 3 satır veri olmalı.");
      onYukle(
        t,
        dosyalar.length === 1 ? dosyalar[0].name : `${dosyalar.length} dosya`,
      );
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Dosya okunamadı.");
    }
  }

  function hucreDegistir(s: number, k: number, deger: string) {
    setElle((t) => {
      const satirlar = t.satirlar.map((r) => [...r]);
      satirlar[s][k] = deger;
      // Son satıra yazılınca yeni boş satır ekle
      if (s === satirlar.length - 1 && deger)
        satirlar.push(t.kolonlar.map(() => ""));
      return { ...t, satirlar };
    });
  }

  function baslikDegistir(k: number, deger: string) {
    setElle((t) => ({
      ...t,
      kolonlar: t.kolonlar.map((c, i) => (i === k ? deger : c)),
    }));
  }

  /** Excel'den kopyalanan bloğu tıklanan hücreden başlayarak yerleştirir. */
  function yapistir(e: React.ClipboardEvent, s0: number, k0: number) {
    const metin = e.clipboardData.getData("text");
    if (!metin.includes("\t") && !metin.includes("\n")) return;
    e.preventDefault();
    const bloklar = metin
      .replace(/\r/g, "")
      .replace(/\n$/, "")
      .split("\n")
      .map((r) => r.split("\t"));
    setElle((t) => {
      const genislik = Math.max(
        t.kolonlar.length,
        k0 + Math.max(...bloklar.map((b) => b.length)),
      );
      const kolonlar = Array.from(
        { length: genislik },
        (_, i) => t.kolonlar[i] ?? `Kolon ${i + 1}`,
      );
      const satirlar = t.satirlar.map((r) =>
        Array.from({ length: genislik }, (_, i) => r[i] ?? ""),
      );
      bloklar.forEach((b, i) => {
        const s = s0 + i;
        while (satirlar.length <= s)
          satirlar.push(new Array(genislik).fill(""));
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
    onYukle(
      {
        kolonlar: elle.kolonlar.map((k, i) => k.trim() || `Sütun ${i + 1}`),
        satirlar,
      },
      "Elle girilen veri",
    );
  }

  return (
    <Belir className="rounded-[20px] bg-yuzey p-4 shadow-kart sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentliKontrol<Sekme>
          secenekler={[
            { id: "dosya", ad: "Dosya yükle" },
            { id: "elle", ad: "Elle gir" },
          ]}
          deger={sekme}
          onChange={setSekme}
        />
        <button
          className="ml-auto rounded-full px-3 py-1.5 text-[15px] text-vurgu hover:bg-vurgu-zemin"
          onClick={() =>
            onYukle(metinOku(ORNEK_VERI), "Örnek veri: şube satışları")
          }
        >
          Örnek veriyle dene
        </button>
      </div>

      <SekmeGecisi anahtar={sekme}>
        {sekme === "dosya" ? (
          <div
            className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-6 py-14 text-center transition ${
              surukleniyor
                ? "border-vurgu bg-vurgu-zemin"
                : "border-ayrac hover:bg-dolgu-2"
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
              dosyaIsle(e.dataTransfer.files);
            }}
          >
            <FileArrowUpIcon
              size={34}
              weight="light"
              className="text-metin-2"
              aria-hidden
            />
            <p className="mt-3 text-[17px] font-semibold">
              Dosyaları buraya sürükleyin
            </p>
            <p className="mt-1 text-[15px] text-metin-2">
              ya da{" "}
              <span className="text-vurgu underline-offset-2 hover:underline">
                bilgisayardan seçin
              </span>
            </p>
            <p className="mt-3 text-[13px] text-metin-3">
              Excel (.xlsx), CSV ya da TXT. Birden fazla dosya seçebilirsiniz,
              aynı sütunlar alt alta birleşir. İlk satırda sütun adları olmalı.
            </p>
            <input
              ref={dosyaRef}
              type="file"
              accept=".xlsx,.csv,.txt,.tsv"
              multiple
              className="hidden"
              onChange={(e) => {
                dosyaIsle(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
        ) : (
          <div className="mt-4">
            <p className="mb-3 text-[13px] text-metin-2">
              Hücrelere yazın ya da Excel&apos;den bir bloğu kopyalayıp ilk
              hücreye yapıştırın. Başlıkları değiştirebilirsiniz.
            </p>
            <div className="max-h-80 overflow-auto rounded-[12px] ring-1 ring-ayrac">
              <table className="w-full border-collapse text-[15px]">
                <thead className="sticky top-0 bg-yuzey">
                  <tr>
                    <th className="w-10 border-b border-ayrac px-2 text-[12px] font-normal text-metin-3">
                      #
                    </th>
                    {elle.kolonlar.map((k, i) => (
                      <th
                        key={i}
                        className="border-b border-l border-ayrac p-0"
                      >
                        <input
                          aria-label={`Sütun ${i + 1} adı`}
                          value={k}
                          onChange={(e) => baslikDegistir(i, e.target.value)}
                          className="w-full min-w-24 bg-transparent px-2 py-2 font-semibold outline-none focus:bg-vurgu-zemin"
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {elle.satirlar.map((r, s) => (
                    <tr key={s}>
                      <td className="border-b border-ayrac/60 px-2 text-center text-[12px] text-metin-3">
                        {s + 1}
                      </td>
                      {r.map((h, k) => (
                        <td
                          key={k}
                          className="border-b border-l border-ayrac/60 p-0"
                        >
                          <input
                            aria-label={`Satır ${s + 1}, ${elle.kolonlar[k]}`}
                            value={h}
                            onChange={(e) =>
                              hucreDegistir(s, k, e.target.value)
                            }
                            onPaste={(e) => yapistir(e, s, k)}
                            className="sayi w-full min-w-24 bg-transparent px-2 py-1.5 outline-none focus:bg-vurgu-zemin"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                className="rounded-full bg-dolgu px-4 py-1.5 text-[15px] text-vurgu hover:brightness-95"
                onClick={() =>
                  setElle((t) => ({
                    kolonlar: [...t.kolonlar, `Sütun ${t.kolonlar.length + 1}`],
                    satirlar: t.satirlar.map((r) => [...r, ""]),
                  }))
                }
              >
                + Sütun ekle
              </button>
              <button
                className="rounded-full bg-dolgu px-4 py-1.5 text-[15px] text-vurgu hover:brightness-95"
                onClick={() => setElle(BOS_TABLO)}
              >
                Temizle
              </button>
              <button
                className="bas ml-auto rounded-full bg-vurgu px-6 py-2 text-[15px] font-semibold text-white hover:brightness-110"
                onClick={elleAnalizEt}
              >
                Analiz et
              </button>
            </div>
          </div>
        )}
      </SekmeGecisi>

      {hata && (
        <p
          role="alert"
          className="mt-3 rounded-[12px] bg-kritik-zemin px-3 py-2 text-[15px] text-kritik"
        >
          {hata}
        </p>
      )}
    </Belir>
  );
}
