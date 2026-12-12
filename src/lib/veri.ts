import Papa from "papaparse";

export type Tablo = {
  kolonlar: string[];
  satirlar: string[][];
};

/**
 * Türkçe ve İngilizce sayı biçimlerini okur:
 * "3,5" → 3.5, "1.234,5" → 1234.5, "1,234.5" → 1234.5, "%12" → 12.
 */
export function sayiOku(ham: string | number | null | undefined): number | null {
  if (ham === null || ham === undefined) return null;
  if (typeof ham === "number") return isFinite(ham) ? ham : null;
  let s = ham.trim().replace(/\s|%|₺|\$|€/g, "");
  if (!s) return null;
  const sonNokta = s.lastIndexOf(".");
  const sonVirgul = s.lastIndexOf(",");
  if (sonNokta >= 0 && sonVirgul >= 0) {
    if (sonVirgul > sonNokta) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (sonVirgul >= 0) {
    // Tek virgül ondalık ayracıdır; birden çok virgül binlik ayracıdır
    s = (s.match(/,/g)!.length === 1) ? s.replace(",", ".") : s.replace(/,/g, "");
  } else if (sonNokta >= 0 && (s.match(/\./g)!.length > 1)) {
    s = s.replace(/\./g, "");
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  const v = Number(s);
  return isFinite(v) ? v : null;
}

/** Bir kolonun sayısal sayılması için dolu hücrelerin en az %80'i sayı olmalı. */
export function sayisalMi(t: Tablo, kolon: number): boolean {
  let dolu = 0;
  let sayi = 0;
  for (const s of t.satirlar) {
    const h = (s[kolon] ?? "").trim();
    if (!h) continue;
    dolu++;
    if (sayiOku(h) !== null) sayi++;
  }
  return dolu > 0 && sayi / dolu >= 0.8;
}

function temizle(satirlar: string[][]): Tablo {
  const dolu = satirlar.filter((s) => s.some((h) => String(h ?? "").trim() !== ""));
  if (!dolu.length) return { kolonlar: [], satirlar: [] };
  const genislik = Math.max(...dolu.map((s) => s.length));
  const normal = dolu.map((s) =>
    Array.from({ length: genislik }, (_, i) => String(s[i] ?? "").trim()),
  );
  const baslik = normal[0];
  // İlk satır tamamen sayıysa başlık yok kabul et
  const baslikVar = baslik.some((h) => h !== "" && sayiOku(h) === null);
  const kolonlar = baslikVar
    ? baslik.map((h, i) => h || `Kolon ${i + 1}`)
    : baslik.map((_, i) => `Kolon ${i + 1}`);
  // Aynı adlı kolonları ayırt et
  const gorulen = new Map<string, number>();
  const tekil = kolonlar.map((k) => {
    const c = gorulen.get(k) ?? 0;
    gorulen.set(k, c + 1);
    return c ? `${k} (${c + 1})` : k;
  });
  return { kolonlar: tekil, satirlar: baslikVar ? normal.slice(1) : normal };
}

export function metinOku(metin: string): Tablo {
  const sonuc = Papa.parse<string[]>(metin.replace(/^﻿/, ""), {
    skipEmptyLines: "greedy",
    delimitersToGuess: ["\t", ";", ",", "|"],
  });
  return temizle(sonuc.data);
}

export async function dosyaOku(dosya: File): Promise<Tablo> {
  const ad = dosya.name.toLowerCase();
  if (ad.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/browser");
    const satirlar = await readSheet(dosya);
    return temizle(
      satirlar.map((s) =>
        s.map((h) => (h === null ? "" : h instanceof Date ? h.toISOString().slice(0, 10) : String(h))),
      ),
    );
  }
  if (ad.endsWith(".xls")) {
    throw new Error("Eski .xls biçimi desteklenmiyor. Dosyayı Excel'de .xlsx veya .csv olarak kaydedin.");
  }
  return metinOku(await dosya.text());
}

export const ORNEK_VERI = `Şube;Personel sayısı;Aylık satış (bin ₺);Bölge
Kadıköy;12;410;İstanbul
Beşiktaş;15;455;İstanbul
Üsküdar;9;300;İstanbul
Bakırköy;14;470;İstanbul
Şişli;18;520;İstanbul
Ataşehir;11;395;İstanbul
Çankaya;10;330;Ankara
Keçiören;8;240;Ankara
Yenimahalle;13;350;Ankara
Etimesgut;7;225;Ankara
Mamak;6;160;Ankara
Konak;11;345;İzmir
Karşıyaka;10;365;İzmir
Bornova;12;390;İzmir
Buca;9;250;İzmir
Bayraklı;7;235;İzmir
Nilüfer;13;420;Bursa
Osmangazi;16;430;Bursa
Yıldırım;8;210;Bursa
Gemlik;5;190;Bursa
Muratpaşa;14;600;Antalya
Kepez;17;390;Antalya
Seyhan;12;285;Adana
Çukurova;10;330;Adana`;
